import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { isPathExcluded } from '../config.js';
import { upsertProject } from '../db.js';
import { extractSignalsFromText, upsertSessionSignals } from '../graph.js';
import { resolveProjectKey } from '../project_key.js';
import { redactText } from '../redactor.js';

const UUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const NOISY_MEDIA_FILE_RE = /^(?:media_|step_|final_step_|screen_|image|img_|screenshot)/i;

function loadSummariesMap(summariesDbPath) {
  const map = new Map();
  if (!summariesDbPath || !fs.existsSync(summariesDbPath)) return map;
  let src = null;
  try {
    src = new DatabaseSync(summariesDbPath, { readOnly: true });
    const rows = src.prepare(`
      SELECT conversation_id, title, workspace_uris, last_modified_time,
             COALESCE(parent_conversation_id, '') AS parent_id
      FROM conversation_summaries
    `).all();
    for (const r of rows) {
      const cid = String(r.conversation_id || '');
      if (!UUID_RE.test(cid)) continue;
      let wsPath = '';
      if (r.workspace_uris) {
        try {
          const arr = typeof r.workspace_uris === 'string' ? JSON.parse(r.workspace_uris) : r.workspace_uris;
          if (Array.isArray(arr) && arr[0]) wsPath = String(arr[0]);
        } catch {
          const s = String(r.workspace_uris).trim();
          if (s && !s.startsWith('[')) wsPath = s;
        }
      }
      const rawLm = r.last_modified_time ? String(r.last_modified_time).trim().replace(' ', 'T') : '';
      const lastModified = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(rawLm) ? `${rawLm}Z` : rawLm;
      map.set(cid, {
        title: String(r.title || '').trim(),
        workspaceUri: wsPath,
        lastModified,
        isSubagent: Boolean(r.parent_id && String(r.parent_id).trim() !== ''),
      });
    }
  } catch {
    // Graceful fallback when running outside desktop IDE or locked DB
  } finally {
    try { src?.close(); } catch {}
  }
  return map;
}

function cleanUserRequest(raw) {
  if (typeof raw !== 'string' || !raw) return '';
  let t = raw;
  const m = t.match(/<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/i);
  if (m) {
    t = m[1];
  } else {
    t = t.replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/gi, '');
    t = t.replace(/<CONTEXT_SUMMARY>[\s\S]*?<\/CONTEXT_SUMMARY>/gi, '');
    t = t.replace(/<SYSTEM_MESSAGE>[\s\S]*?<\/SYSTEM_MESSAGE>/gi, '');
  }
  return t.trim();
}

function extractAgyText(val) {
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) {
    return val.map((x) => (typeof x === 'string' ? x : (typeof x?.text === 'string' ? x.text : ''))).filter(Boolean).join('\n');
  }
  if (val && typeof val === 'object') {
    for (const k of ['text', 'response', 'message', 'summary', 'content']) {
      if (typeof val[k] === 'string' && val[k].trim()) return val[k];
    }
  }
  return '';
}

function extractToolCallsInfo(toolCalls) {
  const names = [];
  const files = [];
  if (!Array.isArray(toolCalls)) return { names, files };
  for (const tc of toolCalls) {
    if (!tc || typeof tc !== 'object') continue;
    const nm = tc.name || tc.tool || tc.tool_name;
    if (nm && names.length < 16) names.push(String(nm));
    const args = tc.arguments || tc.args || tc.input;
    const argStr = typeof args === 'string' ? args : (args && typeof args === 'object' ? JSON.stringify(args) : '');
    if (argStr) {
      const re = /"(?:Path|path|file_path|AbsolutePath|TargetFile|ScriptPath|Cwd)"\s*:\s*"([^"]{2,260})"/g;
      let m;
      while ((m = re.exec(argStr)) !== null) {
        const base = m[1].replace(/\\/g, '/').split('/').pop() || '';
        if (base && !NOISY_MEDIA_FILE_RE.test(base) && files.length < 24) files.push(m[1]);
      }
    }
  }
  return { names: [...new Set(names)], files };
}

function readNewLinesIncremental(filePath, startOffset, maxChunkBytes = 32 * 1024 * 1024) {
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
  const len = Math.min(stat.size - offset, maxChunkBytes);
  const buf = Buffer.allocUnsafe(len);
  const fd = fs.openSync(filePath, 'r');
  try {
    const bytesRead = fs.readSync(fd, buf, 0, len, offset);
    const slice = buf.subarray(0, bytesRead);
    const lastNl = slice.lastIndexOf(0x0a);
    if (lastNl === -1) {
      if (offset + bytesRead >= stat.size) {
        const tail = slice.toString('utf8').trim();
        if (tail.startsWith('{') && tail.endsWith('}')) {
          return { lines: [tail], nextOffset: offset + bytesRead, fileSize: stat.size, mtimeMs: Math.round(stat.mtimeMs), reset };
        }
      }
      return { lines: [], nextOffset: offset, fileSize: stat.size, mtimeMs: Math.round(stat.mtimeMs), reset };
    }
    const lines = slice.subarray(0, lastNl + 1).toString('utf8').split(/\r?\n/).filter((l) => l.length > 0);
    return { lines, nextOffset: offset + lastNl + 1, fileSize: stat.size, mtimeMs: Math.round(stat.mtimeMs), reset };
  } finally {
    fs.closeSync(fd);
  }
}

/**
 * Incremental read-only indexer for Google AntiGravity 2.0 Desktop
 * (`~/.gemini/antigravity/brain/<uuid>/.system_generated/logs/transcript.jsonl` + `conversation_summaries.db`).
 */
export function indexAntigravitySessions(db, location, cfg, opts = {}) {
  const stats = { source: 'agy', scanned: 0, updated: 0, skipped: 0, newTurns: 0, errors: 0 };
  if (!location?.brainDir || !fs.existsSync(location.brainDir)) return stats;

  const summaries = loadSummariesMap(location.summariesDb);
  let dirs;
  try {
    dirs = fs.readdirSync(location.brainDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && UUID_RE.test(d.name));
  } catch {
    return stats;
  }

  const maxChats = opts.maxChats ? Number(opts.maxChats) : 0;
  const getExisting = db.prepare(
    'SELECT session_uid, project_key, title, cwd, file_size, mtime_ms, byte_offset, turn_count, is_subagent, started_at, last_activity_at FROM sessions WHERE session_uid = ?'
  );
  const deleteMsgs = db.prepare('DELETE FROM messages WHERE session_uid = ?');
  const deleteSigs = db.prepare('DELETE FROM session_signals WHERE session_uid = ?');
  const upsertSess = db.prepare(`
    INSERT INTO sessions(
      session_uid, source, native_id, project_key, title, cwd, git_branch, originator,
      model_hint, file_path, file_size, mtime_ms, byte_offset, turn_count, is_subagent,
      started_at, last_activity_at
    ) VALUES (?, 'agy', ?, ?, ?, ?, ?, 'AntiGravity 2.0 Desktop', '', ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(session_uid) DO UPDATE SET
      project_key = excluded.project_key,
      title = excluded.title,
      cwd = excluded.cwd,
      git_branch = excluded.git_branch,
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

  for (const ent of dirs) {
    if (maxChats > 0 && stats.scanned >= maxChats) break;
    const convId = ent.name;
    const filePath = path.join(location.brainDir, convId, '.system_generated', 'logs', 'transcript.jsonl');
    if (!fs.existsSync(filePath)) continue;
    if (isPathExcluded(filePath, cfg)) { stats.skipped++; continue; }

    stats.scanned++;
    try {
      const fstat = fs.statSync(filePath);
      const mtimeMs = Math.round(fstat.mtimeMs);
      const sessionUid = `agy:${convId}`;
      const prev = getExisting.get(sessionUid);
      const meta = summaries.get(convId);

      if (!opts.force && prev && prev.file_size === fstat.size && prev.mtime_ms === mtimeMs) {
        stats.skipped++;
        continue;
      }

      if (meta?.workspaceUri && isPathExcluded(meta.workspaceUri, cfg)) {
        stats.skipped++;
        continue;
      }

      let offset = opts.force ? 0 : Number(prev?.byte_offset || 0);
      let reset = Boolean(opts.force);
      let turnIdx = reset ? 0 : Number(prev?.turn_count || 0);
      let startedAt = prev?.started_at || '';
      let lastActivityAt = meta?.lastModified || prev?.last_activity_at || new Date(mtimeMs).toISOString();

      const newMessages = [];
      const extraGraphFiles = [];

      // Loop in bounded chunks for multi-tens-of-MB transcripts
      let guard = 0;
      while (offset < fstat.size && guard < 16) {
        guard++;
        const chunk = readNewLinesIncremental(filePath, offset);
        if (chunk.reset) {
          reset = true;
          turnIdx = 0;
          newMessages.length = 0;
        }
        if (chunk.nextOffset === offset) break;
        offset = chunk.nextOffset;

        for (const rawLine of chunk.lines) {
          // Fast substring pre-filter before JSON.parse to skip huge irrelevant tool dumps
          if (
            !rawLine.includes('"USER_INPUT"') &&
            !rawLine.includes('"PLANNER_RESPONSE"') &&
            !rawLine.includes('"CHECKPOINT"') &&
            !rawLine.includes('"ERROR_MESSAGE"') &&
            !rawLine.includes('"VIEW_FILE"')
          ) {
            continue;
          }
          let o;
          try { o = JSON.parse(rawLine); } catch { continue; }
          const ts = typeof o.created_at === 'string' ? o.created_at : '';
          if (ts) {
            if (!startedAt) startedAt = ts;
            if (ts > lastActivityAt) lastActivityAt = ts;
          }
          const step = typeof o.step_index === 'number' ? o.step_index : null;
          const typ = String(o.type || '');

          if (typ === 'VIEW_FILE') {
            const fp = o.content?.path || o.content?.file_path || o.path;
            if (typeof fp === 'string' && extraGraphFiles.length < 80) extraGraphFiles.push(fp);
            continue;
          }

          if (typ === 'USER_INPUT') {
            const rawText = extractAgyText(o.content);
            const cleaned = cleanUserRequest(rawText);
            if (!cleaned) continue;
            newMessages.push({
              turnIndex: turnIdx++,
              nativeStep: step,
              role: 'user',
              text: redactText(cleaned, { maxLen: 12000 }),
              toolSummary: '',
              extraFiles: [],
              createdAt: ts || lastActivityAt,
            });
          } else if (typ === 'PLANNER_RESPONSE') {
            const rawText = extractAgyText(o.content);
            const tc = extractToolCallsInfo(o.tool_calls);
            if (!rawText && !tc.names.length) continue;
            if (!rawText) {
              // Tool-only planner step: preserve touched files for Relation Graph without bloating FTS
              for (const f of tc.files) if (extraGraphFiles.length < 80) extraGraphFiles.push(f);
              continue;
            }
            newMessages.push({
              turnIndex: turnIdx++,
              nativeStep: step,
              role: 'assistant',
              text: redactText(rawText, { maxLen: 14000 }),
              toolSummary: tc.names.join(', '),
              extraFiles: tc.files,
              createdAt: ts || lastActivityAt,
            });
          } else if (typ === 'CHECKPOINT') {
            const rawText = extractAgyText(o.content);
            if (!rawText || rawText.length < 20) continue;
            newMessages.push({
              turnIndex: turnIdx++,
              nativeStep: step,
              role: 'checkpoint',
              text: redactText(rawText, { maxLen: 8000 }),
              toolSummary: '',
              extraFiles: [],
              createdAt: ts || lastActivityAt,
            });
          } else if (typ === 'ERROR_MESSAGE') {
            const errTxt = extractAgyText(o.error || o.content);
            if (!errTxt || errTxt.length < 10) continue;
            newMessages.push({
              turnIndex: turnIdx++,
              nativeStep: step,
              role: 'error',
              text: redactText(errTxt, { maxLen: 2000 }),
              toolSummary: '',
              extraFiles: [],
              createdAt: ts || lastActivityAt,
            });
          }
        }
      }

      const cwd = meta?.workspaceUri || prev?.cwd || '';
      const projInfo = resolveProjectKey(cwd, { skipGit: Boolean(opts.skipGit) });
      const projectKey = upsertProject(db, projInfo, cfg);

      let title = meta?.title || prev?.title || '';
      if (!title) {
        const firstUser = newMessages.find((m) => m.role === 'user');
        if (firstUser) title = firstUser.text.replace(/\s+/g, ' ').slice(0, 88);
      }
      title = redactText(title || `Chat ${convId.slice(0, 8)}`, { maxLen: 140 });
      const isSubagent = meta ? (meta.isSubagent ? 1 : 0) : Number(prev?.is_subagent || 0);

      if (reset) {
        deleteMsgs.run(sessionUid);
        deleteSigs.run(sessionUid);
      }

      upsertSess.run(
        sessionUid, convId, projectKey, title, cwd, projInfo.branch || '',
        filePath, fstat.size, mtimeMs, offset, turnIdx, isSubagent,
        startedAt || lastActivityAt, lastActivityAt
      );

      const aggFiles = new Set();
      const aggEntities = new Set();
      const aggCitations = new Set();

      for (const m of newMessages) {
        insertMsg.run(sessionUid, m.turnIndex, m.nativeStep, m.role, m.text, title, m.toolSummary, m.createdAt);
        const sig = extractSignalsFromText(m.text, m.extraFiles);
        for (const f of sig.files) if (!NOISY_MEDIA_FILE_RE.test(f)) aggFiles.add(f);
        for (const e of sig.entities) aggEntities.add(e);
        for (const c of sig.citations) aggCitations.add(c);
      }
      if (extraGraphFiles.length) {
        const sig = extractSignalsFromText('', extraGraphFiles);
        for (const f of sig.files) if (!NOISY_MEDIA_FILE_RE.test(f)) aggFiles.add(f);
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
