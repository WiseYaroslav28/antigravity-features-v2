import fs from 'node:fs';
import path from 'node:path';
import { isPathExcluded } from '../config.js';
import { upsertProject } from '../db.js';
import { extractSignalsFromText, upsertSessionSignals } from '../graph.js';
import { resolveProjectKey } from '../project_key.js';
import { redactText } from '../redactor.js';

function walkJsonlFiles(dir, out = []) {
  if (!dir || !fs.existsSync(dir)) return out;
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walkJsonlFiles(full, out);
    } else if (ent.isFile() && ent.name.endsWith('.jsonl')) {
      out.push(full);
    }
  }
  return out;
}

function readNewLinesIncremental(filePath, startOffset) {
  const stat = fs.statSync(filePath);
  let offset = startOffset;
  let reset = false;
  if (stat.size < offset) {
    offset = 0;
    reset = true;
  }
  if (stat.size === offset) {
    return { lines: [], nextOffset: offset, fileSize: stat.size, mtimeMs: Math.round(stat.mtimeMs), reset };
  }
  const len = stat.size - offset;
  const buf = Buffer.allocUnsafe(len);
  const fd = fs.openSync(filePath, 'r');
  try {
    const bytesRead = fs.readSync(fd, buf, 0, len, offset);
    const slice = buf.subarray(0, bytesRead);
    const lastNl = slice.lastIndexOf(0x0a);
    if (lastNl === -1) {
      const tail = slice.toString('utf8').trim();
      if (tail.startsWith('{') && tail.endsWith('}')) {
        return { lines: [tail], nextOffset: offset + bytesRead, fileSize: stat.size, mtimeMs: Math.round(stat.mtimeMs), reset };
      }
      return { lines: [], nextOffset: offset, fileSize: stat.size, mtimeMs: Math.round(stat.mtimeMs), reset };
    }
    const lines = slice.subarray(0, lastNl + 1).toString('utf8').split(/\r?\n/).filter((l) => l.length > 0);
    return { lines, nextOffset: offset + lastNl + 1, fileSize: stat.size, mtimeMs: Math.round(stat.mtimeMs), reset };
  } finally {
    fs.closeSync(fd);
  }
}

function extractClaudeBlocks(content) {
  if (typeof content === 'string') {
    return { text: content.trim(), tools: [], files: [] };
  }
  if (!Array.isArray(content)) return { text: '', tools: [], files: [] };
  const parts = [];
  const tools = [];
  const files = [];
  for (const blk of content) {
    if (!blk || typeof blk !== 'object') continue;
    if (blk.type === 'text' && typeof blk.text === 'string' && blk.text.trim()) {
      parts.push(blk.text);
    } else if (blk.type === 'image') {
      parts.push('[MEDIA_IMAGE]');
    } else if (blk.type === 'document') {
      parts.push(`[MEDIA_DOC:${blk.source?.media_type || 'document'}]`);
    } else if (blk.type === 'tool_use') {
      if (blk.name && tools.length < 16) tools.push(String(blk.name));
      const inp = blk.input;
      if (inp && typeof inp === 'object') {
        for (const key of ['file_path', 'path', 'notebook_path', 'pattern']) {
          if (typeof inp[key] === 'string' && files.length < 24) files.push(inp[key]);
        }
      }
    }
    // Intentionally skip `thinking` and giant `tool_result` blocks to keep index clean & fast
  }
  return { text: parts.join('\n').trim(), tools, files };
}

/**
 * Incremental read-only indexer for Claude Code & Claude Desktop Code tab
 * (`CLAUDE_CONFIG_DIR/projects/<slug>/<session>.jsonl`).
 */
export function indexClaudeSessions(db, location, cfg, opts = {}) {
  const stats = { source: 'claude', scanned: 0, updated: 0, skipped: 0, newTurns: 0, errors: 0 };
  if (!location?.projectsDir || !fs.existsSync(location.projectsDir)) return stats;

  const files = walkJsonlFiles(location.projectsDir);
  const getExisting = db.prepare(
    'SELECT session_uid, native_id, project_key, title, cwd, git_branch, model_hint, file_size, mtime_ms, byte_offset, turn_count, is_subagent, started_at, last_activity_at FROM sessions WHERE file_path = ?'
  );
  const deleteMsgs = db.prepare('DELETE FROM messages WHERE session_uid = ?');
  const deleteSigs = db.prepare('DELETE FROM session_signals WHERE session_uid = ?');
  const upsertSess = db.prepare(`
    INSERT INTO sessions(
      session_uid, source, native_id, project_key, title, cwd, git_branch, originator,
      model_hint, file_path, file_size, mtime_ms, byte_offset, turn_count, is_subagent,
      started_at, last_activity_at
    ) VALUES (?, 'claude', ?, ?, ?, ?, ?, 'Claude Code', ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(session_uid) DO UPDATE SET
      project_key = excluded.project_key,
      title = excluded.title,
      cwd = excluded.cwd,
      git_branch = excluded.git_branch,
      model_hint = excluded.model_hint,
      file_path = excluded.file_path,
      file_size = excluded.file_size,
      mtime_ms = excluded.mtime_ms,
      byte_offset = excluded.byte_offset,
      turn_count = excluded.turn_count,
      is_subagent = excluded.is_subagent,
      started_at = CASE WHEN sessions.started_at != '' THEN sessions.started_at ELSE excluded.started_at END,
      last_activity_at = excluded.last_activity_at
  `);
  const insertMsg = db.prepare(`
    INSERT OR IGNORE INTO messages(session_uid, turn_index, native_step, role, text, session_title, tool_summary, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const filePath of files) {
    if (isPathExcluded(filePath, cfg)) { stats.skipped++; continue; }
    stats.scanned++;
    try {
      const fstat = fs.statSync(filePath);
      const mtimeMs = Math.round(fstat.mtimeMs);
      const prev = getExisting.get(filePath);
      if (!opts.force && prev && prev.file_size === fstat.size && prev.mtime_ms === mtimeMs) {
        stats.skipped++;
        continue;
      }

      const startOffset = opts.force ? 0 : Number(prev?.byte_offset || 0);
      const chunk = readNewLinesIncremental(filePath, startOffset);
      if (!chunk.reset && !opts.force && chunk.lines.length === 0 && prev) {
        stats.skipped++;
        continue;
      }

      let nativeId = prev?.native_id || path.basename(filePath, '.jsonl');
      let cwd = prev?.cwd || '';
      let gitBranch = prev?.git_branch || '';
      let modelHint = prev?.model_hint || '';
      let title = prev?.title || '';
      let isSubagent = prev ? Number(prev.is_subagent || 0) : (path.basename(filePath).startsWith('agent-') ? 1 : 0);
      let startedAt = prev?.started_at || '';
      let lastActivityAt = prev?.last_activity_at || new Date(mtimeMs).toISOString();
      let turnIdx = (chunk.reset || opts.force) ? 0 : Number(prev?.turn_count || 0);

      const newMessages = [];
      let lineNo = 0;

      for (const rawLine of chunk.lines) {
        lineNo++;
        let o;
        try { o = JSON.parse(rawLine); } catch { continue; }
        const ts = typeof o.timestamp === 'string' ? o.timestamp : '';
        if (ts) {
          if (!startedAt) startedAt = ts;
          if (ts > lastActivityAt) lastActivityAt = ts;
        }
        if (o.sessionId && !prev?.native_id) nativeId = String(o.sessionId);
        if (o.cwd && !cwd) cwd = String(o.cwd);
        if (o.gitBranch && !gitBranch) gitBranch = String(o.gitBranch);
        if (o.isSidechain === true) isSubagent = 1;

        if (o.type === 'summary' && typeof o.summary === 'string' && o.summary.trim()) {
          title = o.summary.trim();
          continue;
        }

        if (o.type !== 'user' && o.type !== 'assistant') continue;
        const msg = o.message || {};
        if (msg.model && !modelHint) modelHint = String(msg.model);
        const extracted = extractClaudeBlocks(msg.content);
        if (!extracted.text && !extracted.tools.length) continue;

        const clean = redactText(extracted.text || `[tools: ${extracted.tools.join(', ')}]`, { maxLen: 16000 });
        newMessages.push({
          turnIndex: turnIdx++,
          nativeStep: lineNo,
          role: o.type,
          text: clean,
          toolSummary: extracted.tools.length ? [...new Set(extracted.tools)].join(', ') : '',
          extraFiles: extracted.files,
          createdAt: ts || lastActivityAt,
        });
      }

      if (cwd && isPathExcluded(cwd, cfg)) { stats.skipped++; continue; }

      const fallbackLabel = cwd || path.basename(path.dirname(filePath));
      const projInfo = resolveProjectKey(fallbackLabel, { skipGit: Boolean(opts.skipGit) });
      if (!gitBranch && projInfo.branch) gitBranch = projInfo.branch;
      const projectKey = upsertProject(db, projInfo, cfg);

      if (!title) {
        const firstUser = newMessages.find((m) => m.role === 'user');
        if (firstUser) title = firstUser.text.replace(/\s+/g, ' ').slice(0, 88);
      }
      title = redactText(title || `Claude ${nativeId.slice(0, 8)}`, { maxLen: 140 });

      const sessionUid = `claude:${nativeId}`;
      if (chunk.reset || opts.force) {
        deleteMsgs.run(sessionUid);
        deleteSigs.run(sessionUid);
      }

      upsertSess.run(
        sessionUid, nativeId, projectKey, title, cwd, gitBranch, modelHint,
        filePath, chunk.fileSize, chunk.mtimeMs, chunk.nextOffset, turnIdx,
        isSubagent, startedAt || lastActivityAt, lastActivityAt
      );

      const aggFiles = new Set();
      const aggEntities = new Set();
      const aggCitations = new Set();
      for (const m of newMessages) {
        insertMsg.run(sessionUid, m.turnIndex, m.nativeStep, m.role, m.text, title, m.toolSummary, m.createdAt);
        const sig = extractSignalsFromText(m.text, m.extraFiles);
        for (const f of sig.files) aggFiles.add(f);
        for (const e of sig.entities) aggEntities.add(e);
        for (const c of sig.citations) aggCitations.add(c);
      }
      if (aggFiles.size || aggEntities.size || aggCitations.size) {
        upsertSessionSignals(db, sessionUid, { files: aggFiles, entities: aggEntities, citations: aggCitations });
      }

      stats.updated++;
      stats.newTurns += newMessages.length;
    } catch {
      stats.errors++;
    }
  }

  return stats;
}
