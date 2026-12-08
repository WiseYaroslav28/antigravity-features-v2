import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { isPathExcluded } from '../config.js';
import { upsertProject } from '../db.js';
import { extractSignalsFromText, upsertSessionSignals } from '../graph.js';
import { resolveProjectKey } from '../project_key.js';
import { redactText, sanitizeGitRemote } from '../redactor.js';

function walkJsonlFiles(dir, out = []) {
  if (!dir || !fs.existsSync(dir)) return out;
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkJsonlFiles(full, out);
    else if (ent.isFile() && ent.name.endsWith('.jsonl')) out.push(full);
  }
  return out;
}

function findLatestNumberedSqlite(dir, pattern) {
  if (!dir || !fs.existsSync(dir)) return '';
  let bestNum = -1;
  let bestPath = '';
  try {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!ent.isFile()) continue;
      const m = ent.name.match(pattern);
      if (m) {
        const num = Number(m[1]);
        if (num > bestNum) {
          bestNum = num;
          bestPath = path.join(dir, ent.name);
        }
      }
    }
  } catch {}
  return bestPath;
}

function loadSessionIndexTitles(indexPath) {
  const map = new Map();
  if (!indexPath || !fs.existsSync(indexPath)) return map;
  try {
    const raw = fs.readFileSync(indexPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      if (!line.trim()) continue;
      try {
        const o = JSON.parse(line);
        if (o.id && o.thread_name) {
          map.set(String(o.id), {
            title: String(o.thread_name).trim(),
            updatedAt: o.updated_at ? String(o.updated_at) : '',
          });
        }
      } catch {}
    }
  } catch {}
  return map;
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
      const tailStr = slice.toString('utf8').trim();
      if (tailStr.startsWith('{') && tailStr.endsWith('}')) {
        return { lines: [tailStr], nextOffset: offset + bytesRead, fileSize: stat.size, mtimeMs: Math.round(stat.mtimeMs), reset };
      }
      return { lines: [], nextOffset: offset, fileSize: stat.size, mtimeMs: Math.round(stat.mtimeMs), reset };
    }
    const lines = slice.subarray(0, lastNl + 1).toString('utf8').split(/\r?\n/).filter((l) => l.length > 0);
    return { lines, nextOffset: offset + lastNl + 1, fileSize: stat.size, mtimeMs: Math.round(stat.mtimeMs), reset };
  } finally {
    fs.closeSync(fd);
  }
}

function extractContentText(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  const parts = [];
  for (const item of content) {
    if (!item) continue;
    if (typeof item === 'string') {
      parts.push(item);
    } else if (typeof item.text === 'string' && item.text.trim()) {
      parts.push(item.text);
    } else if (item.type === 'input_image' || item.type === 'image' || item.type === 'localImage' || item.image_url) {
      parts.push('[MEDIA_IMAGE]');
    }
  }
  return parts.join('\n').trim();
}

function inferNativeIdFromFilename(filePath) {
  const base = path.basename(filePath, '.jsonl');
  const uuidMatch = base.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i);
  return uuidMatch ? uuidMatch[1] : base;
}

function extractToolPaths(rawArgs) {
  if (!rawArgs) return [];
  const s = typeof rawArgs === 'string' ? rawArgs : JSON.stringify(rawArgs);
  const out = [];
  const re = /"(?:path|file_path|target_file|filename|cwd)"\s*:\s*"([^"]{2,260})"/gi;
  let m;
  while ((m = re.exec(s)) !== null) {
    out.push(m[1]);
    if (out.length >= 12) break;
  }
  return out;
}

function toIsoFromMsOrSec(ms, sec) {
  const n = Number(ms || 0);
  if (n > 1e11) return new Date(n).toISOString();
  const s = Number(sec || 0);
  if (s > 1e8) return new Date(s * 1000).toISOString();
  return '';
}

function resolveCodexProjectInfo(cwd, gitOriginUrl, skipGit) {
  if (gitOriginUrl) {
    const cleanRemote = sanitizeGitRemote(gitOriginUrl);
    if (cleanRemote) {
      const base = resolveProjectKey(cwd || cleanRemote, { skipGit: true });
      const withRemote = resolveProjectKey(cwd || cleanRemote, { skipGit: true });
      // Align projectKey seed with resolveProjectKey's git remote convention without spawning git!
      const label = cwd ? (cwd.replace(/\\/g, '/').replace(/\/+$/, '').split('/').pop() || cleanRemote.split('/').pop() || base.label) : (cleanRemote.split('/').pop() || 'repo');
      return {
        ...withRemote,
        label,
        gitRemoteNorm: cleanRemote,
        // Use exact remote-seeded resolution when cwd exists or fallback via resolveProjectKey
        projectKey: skipGit ? base.projectKey : resolveProjectKey(cwd, { skipGit: false }).projectKey,
      };
    }
  }
  return resolveProjectKey(cwd, { skipGit });
}

/**
 * Primary Codex Desktop SQLite reader (`CODEX_HOME/state_*.sqlite` + `thread_history_*.sqlite`).
 * Modern Codex Desktop migrates rollout .jsonl files into SQLite, so reading ONLY `sessions/`
 * would miss the vast majority of historical threads (e.g. 46 vs 1,524!).
 */
function indexCodexSqlite(db, codexHome, titleIndex, cfg, opts, stmts, stats) {
  const statePath = findLatestNumberedSqlite(codexHome, /^state_(\d+)\.sqlite$/i);
  const histPath = findLatestNumberedSqlite(codexHome, /^thread_history_(\d+)\.sqlite$/i);
  const seenSqliteUpdatedMs = new Map();
  if (!statePath || !histPath) return seenSqliteUpdatedMs;

  let sDb = null;
  let hDb = null;
  try {
    sDb = new DatabaseSync(statePath, { readOnly: true });
    hDb = new DatabaseSync(histPath, { readOnly: true });

    const threads = sDb.prepare(`
      SELECT id, rollout_path, created_at, updated_at, created_at_ms, updated_at_ms,
             source, thread_source, originator, model, cwd, title, name, first_user_message,
             git_branch, git_origin_url, attached_thread_parent_id, archived
      FROM threads
      ORDER BY COALESCE(updated_at_ms, updated_at * 1000, 0) DESC
    `).all();

    const getItemsStmt = hDb.prepare(`
      SELECT rollout_ordinal, created_at_ms, item_type, item_json
      FROM thread_items
      WHERE thread_id = ?
        AND rollout_ordinal > ?
        AND item_type IN ('userMessage', 'agentMessage', 'fileChange', 'imageView', 'contextCompaction')
      ORDER BY rollout_ordinal ASC
    `);

    for (const th of threads) {
      const nativeId = String(th.id || '').trim();
      if (!nativeId) continue;
      const cwd = String(th.cwd || '').trim();
      if (cwd && isPathExcluded(cwd, cfg)) { stats.skipped++; continue; }

      stats.scanned++;
      const updatedMs = Number(th.updated_at_ms || (th.updated_at ? Number(th.updated_at) * 1000 : 0) || 0);
      const sessionUid = `codex:${nativeId}`;
      seenSqliteUpdatedMs.set(nativeId, updatedMs);

      const prev = stmts.getByUid.get(sessionUid);
      if (!opts.force && prev && prev.file_path.startsWith('sqlite:') && prev.mtime_ms === updatedMs) {
        stats.skipped++;
        continue;
      }

      const isSubagent = (
        String(th.source || '').includes('subagent') ||
        String(th.thread_source || '').includes('subagent') ||
        Boolean(th.attached_thread_parent_id)
      ) ? 1 : 0;

      const prevMaxOrdinal = (!opts.force && prev && prev.file_path.startsWith('sqlite:'))
        ? Number(prev.byte_offset || -1)
        : -1;
      const needReset = Boolean(opts.force || !prev || !prev.file_path.startsWith('sqlite:'));
      let turnIdx = needReset ? 0 : Number(prev?.turn_count || 0);

      let items;
      try {
        items = getItemsStmt.all(nativeId, needReset ? -1 : prevMaxOrdinal);
      } catch {
        stats.errors++;
        continue;
      }

      const newMessages = [];
      const extraFiles = [];
      let maxOrd = needReset ? -1 : prevMaxOrdinal;

      for (const it of items) {
        const ord = Number(it.rollout_ordinal ?? 0);
        if (ord > maxOrd) maxOrd = ord;
        let obj;
        try { obj = JSON.parse(it.item_json || '{}'); } catch { continue; }
        const ts = toIsoFromMsOrSec(it.created_at_ms, 0) || toIsoFromMsOrSec(th.updated_at_ms, th.updated_at);

        if (it.item_type === 'fileChange') {
          if (Array.isArray(obj.changes)) {
            for (const ch of obj.changes) {
              const fp = ch?.path || ch?.file_path || ch?.newPath;
              if (typeof fp === 'string' && extraFiles.length < 60) extraFiles.push(fp);
            }
          }
          continue;
        }
        if (it.item_type === 'imageView') {
          if (typeof obj.path === 'string' && extraFiles.length < 60) extraFiles.push(obj.path);
          continue;
        }
        if (it.item_type === 'contextCompaction') {
          continue;
        }
        if (it.item_type === 'userMessage') {
          const text = extractContentText(obj.content);
          if (!text) continue;
          if (/^<environment_context>[\s\S]*<\/environment_context>$/.test(text.trim())) continue;
          newMessages.push({
            turnIndex: turnIdx++,
            nativeStep: ord,
            role: 'user',
            text: redactText(text, { maxLen: 14000 }),
            toolSummary: '',
            createdAt: ts,
          });
        } else if (it.item_type === 'agentMessage') {
          const text = typeof obj.text === 'string' ? obj.text.trim() : extractContentText(obj.content);
          if (!text) continue;
          newMessages.push({
            turnIndex: turnIdx++,
            nativeStep: ord,
            role: 'assistant',
            text: redactText(text, { maxLen: 14000 }),
            toolSummary: '',
            createdAt: ts,
          });
        }
      }

      // Skip totally empty threads unless previously tracked
      if (needReset && newMessages.length === 0 && !th.first_user_message) {
        stats.skipped++;
        continue;
      }
      if (needReset && newMessages.length === 0 && th.first_user_message) {
        newMessages.push({
          turnIndex: turnIdx++,
          nativeStep: 0,
          role: 'user',
          text: redactText(String(th.first_user_message), { maxLen: 8000 }),
          toolSummary: '',
          createdAt: toIsoFromMsOrSec(th.created_at_ms, th.created_at),
        });
      }

      const idxEntry = titleIndex.get(nativeId);
      const rawTitle = idxEntry?.title || th.name || th.title || th.first_user_message || newMessages[0]?.text || `Codex ${nativeId.slice(0, 8)}`;
      const title = redactText(String(rawTitle).replace(/\s+/g, ' ').trim(), { maxLen: 140 });

      const projInfo = resolveCodexProjectInfo(cwd, th.git_origin_url, Boolean(opts.skipGit));
      const projectKey = upsertProject(db, projInfo, cfg);
      const startedAt = toIsoFromMsOrSec(th.created_at_ms, th.created_at);
      const lastActivityAt = toIsoFromMsOrSec(th.updated_at_ms, th.updated_at) || startedAt;
      const originator = String(th.originator || (th.source === 'vscode' ? 'Codex Desktop' : `Codex (${th.source || 'local'})`));

      if (needReset) {
        stmts.deleteMsgs.run(sessionUid);
        stmts.deleteSigs.run(sessionUid);
      }

      stmts.upsertSess.run(
        sessionUid, nativeId, projectKey, title, cwd, String(th.git_branch || projInfo.branch || ''),
        originator, String(th.model || ''), `sqlite:${path.basename(histPath)}#${nativeId}`,
        items.length, updatedMs, maxOrd, turnIdx, isSubagent, startedAt, lastActivityAt
      );

      const aggFiles = new Set();
      const aggEntities = new Set();
      const aggCitations = new Set();
      for (const m of newMessages) {
        stmts.insertMsg.run(sessionUid, m.turnIndex, m.nativeStep, m.role, m.text, title, m.toolSummary, m.createdAt);
        const sig = extractSignalsFromText(m.text);
        for (const f of sig.files) aggFiles.add(f);
        for (const e of sig.entities) aggEntities.add(e);
        for (const c of sig.citations) aggCitations.add(c);
      }
      if (extraFiles.length) {
        const sig = extractSignalsFromText('', extraFiles);
        for (const f of sig.files) aggFiles.add(f);
      }
      if (aggFiles.size || aggEntities.size || aggCitations.size) {
        upsertSessionSignals(db, sessionUid, { files: aggFiles, entities: aggEntities, citations: aggCitations });
      }

      stats.updated++;
      stats.newTurns += newMessages.length;
    }
    stats.sqliteThreads = threads.length;
  } catch {
    stats.errors++;
  } finally {
    try { sDb?.close(); } catch {}
    try { hDb?.close(); } catch {}
  }
  return seenSqliteUpdatedMs;
}

/**
 * Incremental read-only indexer for OpenAI Codex Desktop & CLI (`CODEX_HOME`).
 * Reads BOTH modern SQLite history (`state_*.sqlite` + `thread_history_*.sqlite`)
 * AND `sessions/<yyyy>/<mm>/<dd>/*.jsonl` rollout files (for older Codex versions or unprojected tails).
 */
export function indexCodexSessions(db, location, cfg, opts = {}) {
  const stats = { source: 'codex', scanned: 0, updated: 0, skipped: 0, newTurns: 0, errors: 0, sqliteThreads: 0, jsonlFiles: 0 };
  if (!location?.home && !location?.sessionsDir) return stats;

  const titleIndex = loadSessionIndexTitles(location.sessionIndex);

  const stmts = {
    getByPath: db.prepare(
      'SELECT session_uid, native_id, project_key, title, cwd, git_branch, originator, model_hint, file_path, file_size, mtime_ms, byte_offset, turn_count, is_subagent, started_at, last_activity_at FROM sessions WHERE file_path = ?'
    ),
    getByUid: db.prepare(
      'SELECT session_uid, native_id, project_key, title, cwd, git_branch, originator, model_hint, file_path, file_size, mtime_ms, byte_offset, turn_count, is_subagent, started_at, last_activity_at FROM sessions WHERE session_uid = ?'
    ),
    deleteMsgs: db.prepare('DELETE FROM messages WHERE session_uid = ?'),
    deleteSigs: db.prepare('DELETE FROM session_signals WHERE session_uid = ?'),
    upsertSess: db.prepare(`
      INSERT INTO sessions(
        session_uid, source, native_id, project_key, title, cwd, git_branch, originator,
        model_hint, file_path, file_size, mtime_ms, byte_offset, turn_count, is_subagent,
        started_at, last_activity_at
      ) VALUES (?, 'codex', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(session_uid) DO UPDATE SET
        project_key = excluded.project_key,
        title = excluded.title,
        cwd = excluded.cwd,
        git_branch = excluded.git_branch,
        originator = excluded.originator,
        model_hint = excluded.model_hint,
        file_path = excluded.file_path,
        file_size = excluded.file_size,
        mtime_ms = excluded.mtime_ms,
        byte_offset = excluded.byte_offset,
        turn_count = excluded.turn_count,
        is_subagent = excluded.is_subagent,
        started_at = CASE WHEN sessions.started_at != '' THEN sessions.started_at ELSE excluded.started_at END,
        last_activity_at = excluded.last_activity_at
    `),
    insertMsg: db.prepare(`
      INSERT OR IGNORE INTO messages(session_uid, turn_index, native_step, role, text, session_title, tool_summary, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `),
  };

  // 1. Modern Codex Desktop SQLite databases (all historical + active threads!)
  const seenSqlite = location.home
    ? indexCodexSqlite(db, location.home, titleIndex, cfg, opts, stmts, stats)
    : new Map();

  // 2. Rollout .jsonl files (covers older Codex installs, CLI-only, and active files not yet flushed to SQLite)
  if (!location.sessionsDir || !fs.existsSync(location.sessionsDir)) return stats;
  const files = walkJsonlFiles(location.sessionsDir);
  stats.jsonlFiles = files.length;

  for (const filePath of files) {
    if (isPathExcluded(filePath, cfg)) { stats.skipped++; continue; }
    const fileRolloutId = inferNativeIdFromFilename(filePath);
    try {
      const fstat = fs.statSync(filePath);
      const mtimeMs = Math.round(fstat.mtimeMs);

      // If SQLite already holds this exact thread at the same or newer timestamp, skip duplicate work!
      if (seenSqlite.has(fileRolloutId) && seenSqlite.get(fileRolloutId) >= mtimeMs - 2000) {
        continue;
      }

      stats.scanned++;
      const prev = stmts.getByPath.get(filePath);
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

      let nativeId = prev?.native_id || fileRolloutId;
      let parentThreadId = '';
      let cwd = prev?.cwd || '';
      let originator = prev?.originator || 'Codex Desktop';
      let modelHint = prev?.model_hint || '';
      let startedAt = prev?.started_at || '';
      let lastActivityAt = prev?.last_activity_at || new Date(mtimeMs).toISOString();
      let gitBranch = prev?.git_branch || '';
      let isSubagent = Number(prev?.is_subagent || 0);
      let turnIdx = (chunk.reset || opts.force) ? 0 : Number(prev?.turn_count || 0);

      const newMessages = [];
      const pendingTools = [];
      const pendingFiles = [];

      for (const rawLine of chunk.lines) {
        let o;
        try { o = JSON.parse(rawLine); } catch { continue; }
        const ts = typeof o.timestamp === 'string' ? o.timestamp : '';
        if (ts) {
          if (!startedAt) startedAt = ts;
          if (ts > lastActivityAt) lastActivityAt = ts;
        }
        const p = o.payload;
        if (!p || typeof p !== 'object') continue;

        if (o.type === 'session_meta') {
          if (p.session_id) parentThreadId = String(p.session_id);
          if (!fileRolloutId && p.id) nativeId = String(p.id);
          if (typeof p.source === 'object' && p.source?.subagent) isSubagent = 1;
          else if (String(p.thread_source || p.source || '').toLowerCase().includes('subagent')) isSubagent = 1;
          if (p.cwd) cwd = String(p.cwd);
          else if (Array.isArray(p.runtime_workspace_roots) && p.runtime_workspace_roots[0]) {
            cwd = String(p.runtime_workspace_roots[0]);
          }
          if (p.originator) originator = String(p.originator);
          if (p.timestamp && !startedAt) startedAt = String(p.timestamp);
          continue;
        }

        if (o.type === 'turn_context') {
          if (p.cwd && !cwd) cwd = String(p.cwd);
          if (p.model) modelHint = String(p.model);
          continue;
        }

        if (o.type !== 'response_item') continue;

        if (p.type === 'function_call' || p.type === 'custom_tool_call') {
          if (p.name && pendingTools.length < 16) pendingTools.push(String(p.name));
          for (const fp of extractToolPaths(p.arguments || p.input)) {
            if (pendingFiles.length < 24) pendingFiles.push(fp);
          }
          continue;
        }

        if (p.type === 'message' && (p.role === 'user' || p.role === 'assistant')) {
          const text = extractContentText(p.content);
          if (!text) continue;
          if (p.role === 'user' && /^<environment_context>[\s\S]*<\/environment_context>$/.test(text.trim())) {
            continue;
          }
          newMessages.push({
            turnIndex: turnIdx++,
            nativeStep: typeof o.ordinal === 'number' ? o.ordinal : null,
            role: p.role,
            text: redactText(text, { maxLen: 16000 }),
            toolSummary: p.role === 'assistant' && pendingTools.length ? [...new Set(pendingTools)].join(', ') : '',
            extraFiles: pendingFiles.splice(0),
            createdAt: ts || lastActivityAt,
          });
          pendingTools.length = 0;
          continue;
        }

        if (p.type === 'agent_message') {
          const text = extractContentText(p.content);
          if (!text) continue;
          newMessages.push({
            turnIndex: turnIdx++,
            nativeStep: typeof o.ordinal === 'number' ? o.ordinal : null,
            role: 'assistant',
            text: redactText(text, { maxLen: 16000 }),
            toolSummary: pendingTools.length ? [...new Set(pendingTools)].join(', ') : '',
            extraFiles: pendingFiles.splice(0),
            createdAt: ts || lastActivityAt,
          });
          pendingTools.length = 0;
        }
      }

      if (cwd && isPathExcluded(cwd, cfg)) { stats.skipped++; continue; }

      const sessionUid = `codex:${nativeId}`;
      const idxEntry = titleIndex.get(nativeId) || (parentThreadId ? titleIndex.get(parentThreadId) : null);
      let title = idxEntry?.title || prev?.title || '';
      if (!title) {
        const firstUser = newMessages.find((m) => m.role === 'user');
        if (firstUser) title = firstUser.text.replace(/\s+/g, ' ').slice(0, 88);
      }
      title = redactText(title || `Codex ${nativeId.slice(0, 8)}`, { maxLen: 140 });
      if (idxEntry?.updatedAt && idxEntry.updatedAt > lastActivityAt) lastActivityAt = idxEntry.updatedAt;

      const projInfo = resolveProjectKey(cwd, { skipGit: Boolean(opts.skipGit) });
      if (!gitBranch && projInfo.branch) gitBranch = projInfo.branch;
      const projectKey = upsertProject(db, projInfo, cfg);

      if (chunk.reset || opts.force || !prev) {
        stmts.deleteMsgs.run(sessionUid);
        stmts.deleteSigs.run(sessionUid);
      }

      stmts.upsertSess.run(
        sessionUid, nativeId, projectKey, title, cwd, gitBranch, originator,
        modelHint, filePath, chunk.fileSize, chunk.mtimeMs, chunk.nextOffset,
        turnIdx, isSubagent, startedAt || lastActivityAt, lastActivityAt
      );

      const aggFiles = new Set();
      const aggEntities = new Set();
      const aggCitations = new Set();
      for (const m of newMessages) {
        stmts.insertMsg.run(sessionUid, m.turnIndex, m.nativeStep, m.role, m.text, title, m.toolSummary, m.createdAt);
        const sig = extractSignalsFromText(m.text, m.extraFiles);
        for (const f of sig.files) aggFiles.add(f);
        for (const e of sig.entities) aggEntities.add(e);
        for (const c of sig.citations) aggCitations.add(c);
      }
      if (pendingFiles.length) {
        const sig = extractSignalsFromText('', pendingFiles);
        for (const f of sig.files) aggFiles.add(f);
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
