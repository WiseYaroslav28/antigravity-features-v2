import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveChronicleMemoryPolicy } from './config.js';
import {
  buildHierarchicalToc,
  CLOSED_STATES,
  filterRowsByChroniclePolicy,
  listChronicleCardsByPlanes,
  makeDeterministicHandoffId,
  normalizeLinkedFiles,
  OPEN_STATES,
} from './chronicle.js';
import { enrichMediaItemsParallel } from './media_indexer.js';
import { resolveProjectKey } from './project_key.js';
import { applyChronicleDiffOps, callGeminiDecisions, callJsonLlm, filterGroundedLinkedFiles } from './providers.js';
import { redactText } from './redactor.js';

const SMALL_TALK_RE = /^(ok|okay|ок|окей|да|нет|yes|no|yep|nope|ага|угу|спс|спасибо|thanks|thank you|thx|cool|great|супер|отлично|круто|ясно|понял|поняла|понятно|ладно|готово|done|good|nice|got it|lgtm|👍|✅|\+1)[\s.!?,]*$/i;

const VALID_TAGS = new Set(['active', 'rule', 'decision', 'todo', 'done', 'dead_end', 'media', 'note']);
const VALID_MODES = new Set(['keep', 'brief', 'drop']);

const MIDDLE_SIGNAL_RULES = [
  { re: /(?:^|[^a-zа-яё0-9_])(?:никогда|ни\s+в\s+коем\s+случае|запрет\w*|не\s+удаляй\w*|не\s+трогай\w*|не\s+пушить|never|must\s+not|do\s+not|forbidden)(?=$|[^a-zа-яё0-9_])/iu, w: 4.0 },
  { re: /(?:^|[^a-zа-яё0-9_])(?:отмен[аеуыия]\w*|решени[еяй]\w*|критическ\w*|ограничени\w*|утвержд\w*|осторожн\w*|decision\w*|revers\w*|rollback|cancel(?:led|ed)?|breaking|topic_[a-z0-9_]+)/iu, w: 3.5 },
  { re: /(?:[a-zA-Z0-9_.-]+\.(?:js|mjs|cjs|ts|tsx|py|sql|json|go|rs|sh|ps1):[0-9]{1,5})(?=$|[^0-9])/, w: 3.0 },
  { re: /(?:^|[^a-zа-яё0-9_])(?:typeerror|referenceerror|syntaxerror|rangeerror|err_[a-z_]+|eperm|enoent|http\s+[45]\d\d|stack\s*trace|стектрейс\w*)/iu, w: 2.8 },
  { re: /(?:--[a-z][a-z0-9-]{2,}|(?:^|[^a-zа-яё0-9_])(?:port|порт)\s*[:=]?\s*\d{2,5}\b|(?:^|[^a-zа-яё0-9_])(?:batch|limit|timeout|ttl)\s*[:=]?\s*\d+)/iu, w: 2.2 },
];

function scoreMiddleTurnSignal(msg) {
  const txt = String(msg?.text || '');
  if (!txt || txt.length < 18) return 0;
  // Penalize repetitive giant log dumps so they never crowd out concise rules
  if (txt.length > 6000) return 0.2;
  let score = 0;
  for (const r of MIDDLE_SIGNAL_RULES) {
    if (r.re.test(txt)) score += r.w;
  }
  if (score > 0 && msg.role === 'user') score += 1.2;
  return score;
}

function estimateTokens(text) {
  const s = String(text || '');
  if (!s) return 0;
  let cyr = 0;
  let ascii = 0;
  let other = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0x0400 && c <= 0x04FF) cyr++;
    else if (c < 128) ascii++;
    else other++;
  }
  return Math.max(1, Math.ceil(cyr / 1.9 + ascii / 3.8 + other / 1.3));
}

function estimateRawMediaTokens(row) {
  const kind = String(row?.kind || 'doc');
  if (kind === 'image') return 1150;
  if (kind === 'pdf') return Math.max(1800, Math.min(28_000, Math.round(Number(row?.file_size || 0) / 140)));
  if (kind === 'audio') return Math.max(900, Math.min(18_000, Math.round(Number(row?.file_size || 0) / 180)));
  return Math.max(250, Math.min(6000, Math.round(Number(row?.file_size || 0) / 4)));
}

function safeJsonParse(raw, fallback) {
  try { return JSON.parse(raw || ''); } catch { return fallback; }
}

function safeFileUri(filePath) {
  try { return filePath ? pathToFileURL(filePath).href : ''; } catch { return ''; }
}

function resolveProjectKeyForCompact(db, workspace, sessionRow) {
  if (sessionRow?.project_key) return sessionRow.project_key;
  const raw = String(workspace || '').trim();
  if (!raw) return '';
  const hit = db.prepare(`
    SELECT project_key FROM projects
    WHERE project_key = ? OR LOWER(label) = LOWER(?)
    LIMIT 1
  `).get(raw, raw);
  if (hit) return hit.project_key;
  return resolveProjectKey(raw, { skipGit: true }).projectKey;
}

function isLowSignalTurn(row) {
  const text = String(row?.text || '').replace(/\s+/g, ' ').trim();
  if (!text) return true;
  if (text.length <= 42 && SMALL_TALK_RE.test(text)) return true;
  if (text.length <= 16 && !/[\\/.:_-]/.test(text) && !/\d{3,}/.test(text)) return true;
  return false;
}

function previewLine(text, maxLen = 140) {
  const clean = redactText(String(text || '').replace(/\s+/g, ' ').trim(), { maxLen });
  return clean.length >= maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

function computeSavedPct(currentTokens, afterTokens) {
  if (currentTokens <= 0) return 0;
  const saved = Math.max(0, currentTokens - afterTokens);
  const raw = Math.round((saved / currentTokens) * 100);
  return afterTokens > 0 ? Math.min(99, raw) : raw;
}

function ensureCompactCacheTable(db) {
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS compact_plan_cache (
        cache_key TEXT PRIMARY KEY,
        fingerprint TEXT NOT NULL,
        plan_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
  } catch {}
}

/**
 * Tail-reads sibling `transcript_full.jsonl` in expanding chunks (never loads
 * multi-tens-of-MB logs into RAM) to recover the latest UNTRUNCATED CHECKPOINT
 * content for AntiGravity sessions (compact `transcript.jsonl` truncates content).
 */
export function loadFullCheckpointText(sessionRow, fallbackText = '') {
  const fb = String(fallbackText || '');
  try {
    if (!sessionRow || sessionRow.source !== 'agy') {
      return { text: fb, recovered: false, rawChars: fb.length, stepIndex: null };
    }
    const fp = String(sessionRow.file_path || '');
    if (!fp || !/transcript\.jsonl$/i.test(fp)) {
      return { text: fb, recovered: false, rawChars: fb.length, stepIndex: null };
    }
    const fullPath = path.join(path.dirname(fp), 'transcript_full.jsonl');
    if (!fs.existsSync(fullPath)) {
      return { text: fb, recovered: false, rawChars: fb.length, stepIndex: null };
    }
    const stat = fs.statSync(fullPath);
    if (!stat.isFile() || stat.size <= 0) {
      return { text: fb, recovered: false, rawChars: fb.length, stepIndex: null };
    }
    const windows = [2 * 1024 * 1024, 6 * 1024 * 1024, 16 * 1024 * 1024];
    let triedFull = false;
    for (const winSize of windows) {
      const readLen = Math.min(stat.size, winSize);
      if (readLen === stat.size && triedFull) break;
      if (readLen === stat.size) triedFull = true;
      const offset = stat.size - readLen;
      const fd = fs.openSync(fullPath, 'r');
      let raw = '';
      try {
        const buf = Buffer.allocUnsafe(readLen);
        const bytesRead = fs.readSync(fd, buf, 0, readLen, offset);
        raw = buf.toString('utf8', 0, bytesRead);
      } finally {
        fs.closeSync(fd);
      }
      const lines = raw.split(/\r?\n/);
      // If we started mid-file, drop the first possibly partial line
      const startIdx = offset > 0 ? 1 : 0;
      for (let i = lines.length - 1; i >= startIdx; i--) {
        const line = lines[i];
        if (!line || !line.includes('"CHECKPOINT"')) continue;
        try {
          const obj = JSON.parse(line);
          if (obj && obj.type === 'CHECKPOINT' && typeof obj.content === 'string' && obj.content.length > 0) {
            return {
              text: obj.content,
              recovered: obj.content.length > fb.length,
              rawChars: obj.content.length,
              stepIndex: Number.isFinite(Number(obj.step_index)) ? Number(obj.step_index) : null,
            };
          }
        } catch {}
      }
    }
  } catch {}
  return { text: fb, recovered: false, rawChars: fb.length, stepIndex: null };
}

/**
 * Extracts the dense semantic core of a compaction checkpoint, prioritizing
 * `<summary>...</summary>` (balancing EVERY `## ` section so Next Steps & Constraints
 * are never chopped off!) and stripping `# Artifacts` / `# Subagents` boilerplate.
 */
export function extractCheckpointCore(rawContent, maxChars = 12_000) {
  const limit = Math.max(400, Number(maxChars || 12_000));
  const raw = String(rawContent || '').trim();
  if (!raw) return '';

  const sStart = raw.indexOf('<summary>');
  const sEnd = raw.indexOf('</summary>');
  if (sStart >= 0 && sEnd > sStart) {
    const summaryBody = raw.slice(sStart + 9, sEnd).trim();
    const beforeSummary = raw.slice(0, sStart);
    let userReqSnippet = '';
    const reqIdx = beforeSummary.indexOf('# User Requests');
    if (reqIdx >= 0 && limit >= 3000) {
      const reqBody = beforeSummary.slice(reqIdx).replace(/\r\n/g, '\n').trim();
      const reqCap = Math.min(1800, Math.floor(limit * 0.16));
      if (summaryBody.length + reqCap + 32 <= limit) {
        userReqSnippet = reqBody.slice(0, reqCap).trim();
      }
    }
    const sumBudget = userReqSnippet ? (limit - userReqSnippet.length - 24) : limit;
    let balancedSummary = summaryBody;
    if (summaryBody.length > sumBudget) {
      // Split by top-level `## ` headings so EVERY section survives proportionally
      const parts = summaryBody.split(/\n(?=##\s+)/).map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 2) {
        const weightOf = (sec) => {
          const head = sec.slice(0, 64).toLowerCase();
          if (/task overview|active context|next steps|commitments|constraint/.test(head)) return 1.35;
          if (/key findings|progress/.test(head)) return 1.25;
          if (/errors/.test(head)) return 0.7;
          return 1.0;
        };
        const weights = parts.map((p) => Math.max(220, Math.min(p.length, p.length * weightOf(p))));
        const totalW = weights.reduce((a, b) => a + b, 0) || 1;
        const overhead = parts.length * 16;
        const avail = Math.max(400, sumBudget - overhead);
        balancedSummary = parts.map((p, idx) => {
          const share = Math.max(200, Math.floor((weights[idx] / totalW) * avail));
          if (p.length <= share) return p;
          return `${p.slice(0, share - 1).trimEnd()}…`;
        }).join('\n\n');
      } else {
        balancedSummary = `${summaryBody.slice(0, sumBudget - 1).trimEnd()}…`;
      }
    }
    const combined = userReqSnippet
      ? `${balancedSummary}\n\n${userReqSnippet}`
      : balancedSummary;
    return redactText(combined, { maxLen: limit });
  }

  // Fallback for non-`<summary>` checkpoints: strip boilerplate header + trailing artifact/subagent dumps
  let cleaned = raw
    .replace(/^# Resuming from a compaction[\s\S]*?(?=^#\s)/m, '')
    .replace(/^\{\{\s*CHECKPOINT\s+\d+\s*\}\}[\s\S]*?\*\*\s*/i, '');
  const cutMarkers = ['\n# Artifacts\n', '\n# Subagents ', '\n# Conversation Logs\n'];
  let cutPos = cleaned.length;
  for (const mk of cutMarkers) {
    const pos = cleaned.indexOf(mk);
    if (pos >= 0 && pos < cutPos) cutPos = pos;
  }
  cleaned = cleaned.slice(0, cutPos).trim();
  return redactText(cleaned || raw, { maxLen: limit });
}

/**
 * Fast tail inspection of AntiGravity `transcript.jsonl` (~5-15ms, 0 API calls)
 * to report what REALLY occupies the active context window (user text vs agent text
 * vs hidden thinking vs tool call payloads vs tool outputs).
 */
export function analyzeActiveWindowTranscript(sessionRow) {
  try {
    if (!sessionRow || sessionRow.source !== 'agy') return null;
    const fp = String(sessionRow.file_path || '');
    if (!fp || !fs.existsSync(fp)) return null;
    const stat = fs.statSync(fp);
    if (!stat.isFile() || stat.size <= 0) return null;

    const readLen = Math.min(stat.size, 6 * 1024 * 1024);
    const offset = stat.size - readLen;
    const fd = fs.openSync(fp, 'r');
    let raw = '';
    try {
      const buf = Buffer.allocUnsafe(readLen);
      const n = fs.readSync(fd, buf, 0, readLen, offset);
      raw = buf.toString('utf8', 0, n);
    } finally {
      fs.closeSync(fd);
    }
    const lines = raw.split(/\r?\n/);
    const startIdx = offset > 0 ? 1 : 0;

    let cpLineIdx = -1;
    for (let i = lines.length - 1; i >= startIdx; i--) {
      if (!lines[i] || !lines[i].includes('"CHECKPOINT"')) continue;
      try {
        const o = JSON.parse(lines[i]);
        if (o && o.type === 'CHECKPOINT') { cpLineIdx = i; break; }
      } catch {}
    }

    const from = cpLineIdx >= 0 ? cpLineIdx + 1 : startIdx;
    let userMsgs = 0;
    let userChars = 0;
    let assistantSteps = 0;
    let assistantChars = 0;
    let thinkingChars = 0;
    let toolCallCount = 0;
    let toolCallChars = 0;
    let toolResultCount = 0;
    let toolResultChars = 0;
    let lastTelemetryTokens = 0;

    for (let i = from; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      let o;
      try { o = JSON.parse(line); } catch { continue; }
      const inTok = Number(o.input_tokens || 0);
      const cacheTok = Number(o.cache_read_tokens || 0);
      if (inTok + cacheTok > 0) lastTelemetryTokens = inTok + cacheTok;

      if (o.type === 'USER_INPUT') {
        userMsgs++;
        userChars += String(o.content || '').length;
      } else if (o.type === 'PLANNER_RESPONSE') {
        assistantSteps++;
        assistantChars += String(o.content || o.response || '').length;
        thinkingChars += String(o.thinking || '').length;
        if (Array.isArray(o.tool_calls) && o.tool_calls.length) {
          toolCallCount += o.tool_calls.length;
          toolCallChars += JSON.stringify(o.tool_calls).length;
        }
      } else if (o.type === 'GENERIC' || o.type === 'TOOL_RESULT') {
        toolResultCount++;
        toolResultChars += String(o.content || line).length;
      }
    }

    const noiseChars = thinkingChars + toolCallChars + toolResultChars;
    const totalChars = userChars + assistantChars + noiseChars;
    const toolAndThinkingPct = totalChars > 0 ? Math.min(99, Math.round((noiseChars / totalChars) * 100)) : 0;
    return {
      userMsgs,
      userChars,
      assistantSteps,
      assistantChars,
      thinkingChars,
      toolCallCount,
      toolCallChars,
      toolResultCount,
      toolResultChars,
      lastTelemetryTokens,
      toolAndThinkingPct,
      hasCheckpointInTail: cpLineIdx >= 0,
    };
  } catch {
    return null;
  }
}

function shortIsoDate(raw) {
  const s = String(raw || '').trim();
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : '';
}

function sampleEvenly(arr, maxCount) {
  if (arr.length <= maxCount) return arr.slice();
  if (maxCount <= 1) return [arr[arr.length - 1]];
  const out = [];
  const used = new Set();
  for (let i = 0; i < maxCount; i++) {
    const idx = Math.round((i * (arr.length - 1)) / (maxCount - 1));
    if (!used.has(idx)) {
      used.add(idx);
      out.push(arr[idx]);
    }
  }
  return out;
}

/**
 * Node.js active-window preprocessor (~5-15 ms, 0 API calls):
 * - Active mode (`!fullSession`): recovers the FULL untruncated latest `checkpoint`
 *   summary (up to 13-18K chars balanced across every `## ` section — never chopped
 *   to 900 chars!) plus every fresh turn after it (= what REALLY lives inside the
 *   IDE's live context window).
 * - Archive mode (`fullSession`): evenly samples compaction checkpoints across the
 *   ENTIRE timeline (day 1 -> today) instead of silently dropping middle turns, and
 *   reports honest `coverage` metadata.
 */
export function buildActiveWindowSkeleton(db, sessionUid, opts = {}) {
  const fullSession = Boolean(opts.fullSession);
  const maxSkeletonChars = Math.max(4000, Math.min(44_000, Number(opts.maxSkeletonChars || 28_000)));
  const maxTurnsInSkeleton = Math.max(10, Math.min(180, Number(opts.maxTurnsInSkeleton || 80)));

  const sessionRow = opts.sessionRow || db.prepare(
    'SELECT session_uid, source, file_path FROM sessions WHERE session_uid = ? LIMIT 1'
  ).get(sessionUid) || null;

  const allMsgs = db.prepare(`
    SELECT turn_index, role, text, tool_summary, created_at
    FROM messages
    WHERE session_uid = ?
    ORDER BY turn_index ASC
  `).all(sessionUid);

  const firstDate = shortIsoDate(allMsgs[0]?.created_at);
  const lastDate = shortIsoDate(allMsgs[allMsgs.length - 1]?.created_at);
  const allCheckpoints = [];
  for (let i = 0; i < allMsgs.length; i++) {
    if (allMsgs[i].role === 'checkpoint') allCheckpoints.push({ idx: i, order: allCheckpoints.length + 1, row: allMsgs[i] });
  }
  const totalCheckpoints = allCheckpoints.length;

  // --- ARCHIVE TIMELINE MODE (`fullSession: true` with >= 2 checkpoints) ---
  if (fullSession && totalCheckpoints >= 2) {
    const lastCp = allCheckpoints[totalCheckpoints - 1];
    const fullLatest = loadFullCheckpointText(sessionRow, lastCp.row.text);
    const sampledCps = sampleEvenly(allCheckpoints, Math.min(20, totalCheckpoints));

    const lines = [];
    let usedChars = 0;

    // Include first 2 non-checkpoint opening turns so day-1 origin is preserved
    const opening = allMsgs.filter((m) => m.role !== 'checkpoint').slice(0, 2);
    for (const om of opening) {
      const dt = shortIsoDate(om.created_at);
      const txt = redactText(String(om.text || '').replace(/\s+/g, ' ').trim(), { maxLen: 420 });
      const ln = `[ORIGIN #${om.turn_index} ${om.role}${dt ? ` · ${dt}` : ''}] ${txt}`;
      lines.push(ln);
      usedChars += ln.length + 1;
    }

    const latestCpBudget = Math.min(5200, Math.floor(maxSkeletonChars * 0.22));
    const tailMsgs = allMsgs.slice(lastCp.idx + 1).filter((m) => m.role !== 'checkpoint').slice(-8);
    const tailReserve = Math.min(3400, tailMsgs.length * 420);
    const midCps = sampledCps.slice(0, -1);
    const midAvail = Math.max(1200, maxSkeletonChars - usedChars - latestCpBudget - tailReserve - 200);
    const perMidBudget = Math.max(260, Math.min(1100, Math.floor(midAvail / Math.max(1, midCps.length))));

    for (const cp of midCps) {
      const dt = shortIsoDate(cp.row.created_at);
      const core = extractCheckpointCore(cp.row.text, perMidBudget).replace(/\s+/g, ' ').trim();
      const ln = `[MILESTONE ${cp.order}/${totalCheckpoints} · turn #${cp.row.turn_index}${dt ? ` · ${dt}` : ''}] ${core}`;
      if (usedChars + ln.length > maxSkeletonChars - latestCpBudget - tailReserve) break;
      lines.push(ln);
      usedChars += ln.length + 1;
    }

    const lastDt = shortIsoDate(lastCp.row.created_at);
    const lastCore = extractCheckpointCore(fullLatest.text, latestCpBudget);
    const lastLn = `[LATEST MILESTONE ${lastCp.order}/${totalCheckpoints} · turn #${lastCp.row.turn_index}${lastDt ? ` · ${lastDt}` : ''}]\n${lastCore}`;
    lines.push(lastLn);
    usedChars += lastLn.length + 1;

    const remForTail = Math.max(400, maxSkeletonChars - usedChars);
    const perTail = Math.max(200, Math.min(600, Math.floor(remForTail / Math.max(1, tailMsgs.length))));
    for (const tm of tailMsgs) {
      const txt = redactText(String(tm.text || '').replace(/\s+/g, ' ').trim(), { maxLen: perTail });
      const ln = `[#${tm.turn_index} ${tm.role}] ${txt}`;
      lines.push(ln);
      usedChars += ln.length + 1;
    }

    let windowTokens = 0;
    for (const m of allMsgs) {
      windowTokens += estimateTokens(m.text) + estimateTokens(m.tool_summary);
    }
    const skeletonText = lines.join('\n');
    return {
      totalSessionTurns: allMsgs.length,
      windowTurnCount: allMsgs.length,
      windowStartTurn: allMsgs[0]?.turn_index ?? 0,
      windowEndTurn: allMsgs[allMsgs.length - 1]?.turn_index ?? 0,
      lastCheckpointTurn: lastCp.row.turn_index,
      checkpointRawChars: fullLatest.rawChars,
      checkpointRecoveredFromFull: fullLatest.recovered,
      totalCheckpoints,
      windowTokens,
      omittedMiddle: 0,
      coverage: {
        kind: 'checkpoints_timeline',
        totalCheckpoints,
        sampledCheckpoints: sampledCps.length,
        totalTurns: allMsgs.length,
        firstDate,
        lastDate,
      },
      windowMsgs: allMsgs,
      skeletonText,
      skeletonTokens: estimateTokens(skeletonText),
    };
  }

  // --- ACTIVE WINDOW MODE (`!fullSession`) OR UNCOMPACTED FULL SESSION ---
  const lastCheckpointIdx = (!fullSession && totalCheckpoints > 0)
    ? allCheckpoints[totalCheckpoints - 1].idx
    : -1;

  const windowStart = lastCheckpointIdx >= 0 ? lastCheckpointIdx : 0;
  const windowMsgs = allMsgs.slice(windowStart);
  const lastCheckpointTurn = lastCheckpointIdx >= 0 ? allMsgs[lastCheckpointIdx].turn_index : null;

  let cpRow = null;
  let fullCp = { text: '', recovered: false, rawChars: 0, stepIndex: null };
  let restMsgs = windowMsgs;
  if (lastCheckpointIdx >= 0) {
    cpRow = windowMsgs[0];
    fullCp = loadFullCheckpointText(sessionRow, cpRow.text);
    restMsgs = windowMsgs.slice(1);
  }

  let windowTokens = 0;
  if (cpRow) {
    windowTokens += estimateTokens(fullCp.text);
  }
  for (const m of restMsgs) {
    windowTokens += estimateTokens(m.text) + estimateTokens(m.tool_summary);
  }

  // Preserve FULL checkpoint (balanced across every `## ` section), NEVER clip to 900 chars!
  const lines = [];
  let usedChars = 0;
  let checkpointUsedChars = 0;
  if (cpRow) {
    const isFreshCompaction = restMsgs.length <= 4;
    const cpBudget = isFreshCompaction
      ? Math.min(22_000, Math.floor(maxSkeletonChars * 0.78))
      : Math.min(18_500, Math.floor(maxSkeletonChars * 0.58));
    const cpCore = extractCheckpointCore(fullCp.text, cpBudget);
    checkpointUsedChars = cpCore.length;
    const cpDt = shortIsoDate(cpRow.created_at);
    const cpHeader = `[#${cpRow.turn_index} checkpoint${cpDt ? ` · ${cpDt}` : ''} · CARRIED-OVER MEMORY SUMMARY FROM PREVIOUS COMPACTION]`;
    const cpBlock = `${cpHeader}\n${cpCore}\n[END CHECKPOINT SUMMARY]`;
    lines.push(cpBlock);
    usedChars += cpBlock.length + 1;
  }

  // Sample non-checkpoint turns while rescuing high-signal middle turns (hard constraints, reversals, stack traces)!
  let chosenRest = restMsgs;
  let omittedMiddle = 0;
  let rescuedMiddleCount = 0;
  const restTurnCap = Math.max(8, maxTurnsInSkeleton - (cpRow ? 1 : 0));
  if (restMsgs.length > restTurnCap) {
    if (fullSession) {
      chosenRest = sampleEvenly(restMsgs, restTurnCap);
      omittedMiddle = restMsgs.length - chosenRest.length;
    } else {
      const keepHead = Math.min(8, Math.floor(restTurnCap * 0.14));
      const middleSlots = Math.min(16, Math.floor(restTurnCap * 0.25));
      const keepTail = Math.max(8, restTurnCap - keepHead - middleSlots);
      const midSlice = restMsgs.slice(keepHead, restMsgs.length - keepTail);
      const scoredMid = midSlice
        .map((m, idx) => ({ m, idx, s: scoreMiddleTurnSignal(m) }))
        .filter((x) => x.s >= 2.0)
        .sort((a, b) => b.s - a.s)
        .slice(0, middleSlots)
        .sort((a, b) => a.idx - b.idx)
        .map((x) => x.m);
      rescuedMiddleCount = scoredMid.length;
      const unusedMidSlots = middleSlots - rescuedMiddleCount;
      const finalTail = Math.min(restMsgs.length - keepHead, keepTail + unusedMidSlots);
      const tailStartIdx = restMsgs.length - finalTail;
      const rescuedDedup = scoredMid.filter((m) => m.turn_index < (restMsgs[tailStartIdx]?.turn_index ?? Infinity));
      rescuedMiddleCount = rescuedDedup.length;
      chosenRest = [...restMsgs.slice(0, keepHead), ...rescuedDedup, ...restMsgs.slice(tailStartIdx)];
      omittedMiddle = Math.max(0, restMsgs.length - chosenRest.length);
    }
  }

  const remainingChars = Math.max(1600, maxSkeletonChars - usedChars);
  const perTurnBudget = Math.max(240, Math.min(2000, Math.floor(remainingChars / Math.max(1, chosenRest.length))));
  let emittedOmitMarker = false;

  for (let i = 0; i < chosenRest.length; i++) {
    const m = chosenRest[i];
    if (!fullSession && omittedMiddle > 0 && !emittedOmitMarker && i > 0 && (m.turn_index - chosenRest[i - 1].turn_index) > 1) {
      lines.push(`... [${omittedMiddle} routine middle turns omitted (${rescuedMiddleCount} high-signal turns rescued); retrievable via memory_read_turns] ...`);
      emittedOmitMarker = true;
    }
    const cleanText = redactText(String(m.text || '').replace(/\s+/g, ' ').trim(), { maxLen: perTurnBudget });
    const tools = m.tool_summary ? ` [tools: ${String(m.tool_summary).slice(0, 80)}]` : '';
    const line = `[#${m.turn_index} ${m.role}]${tools} ${cleanText}`;
    if (usedChars + line.length > maxSkeletonChars && i < chosenRest.length - 4) {
      omittedMiddle++;
      continue;
    }
    lines.push(line);
    usedChars += line.length + 1;
  }

  const skeletonText = lines.join('\n');
  return {
    totalSessionTurns: allMsgs.length,
    windowTurnCount: windowMsgs.length,
    windowStartTurn: windowMsgs[0]?.turn_index ?? 0,
    windowEndTurn: windowMsgs[windowMsgs.length - 1]?.turn_index ?? 0,
    lastCheckpointTurn,
    checkpointRawChars: fullCp.rawChars,
    checkpointRecoveredFromFull: fullCp.recovered,
    totalCheckpoints,
    windowTokens,
    omittedMiddle,
    coverage: {
      kind: fullSession
        ? (omittedMiddle > 0 ? 'sampled_turns' : 'full_verbatim')
        : 'active_window',
      totalCheckpoints,
      hasCheckpoint: Boolean(cpRow),
      checkpointRecoveredFromFull: fullCp.recovered,
      checkpointRawChars: fullCp.rawChars,
      checkpointUsedChars,
      newTurnsAfterCheckpoint: restMsgs.length,
      omittedMiddle,
      totalTurns: allMsgs.length,
      firstDate,
      lastDate,
    },
    windowMsgs,
    skeletonText,
    skeletonTokens: estimateTokens(skeletonText),
  };
}

function loadSessionMediaRows(db, sessionUid, projectKey, limit = 16) {
  const bySession = sessionUid
    ? db.prepare(`
        SELECT sha256, kind, mime, file_name, file_path, file_size, l0_summary, l1_structure_json, status, provider_used, project_key, updated_at
        FROM media_index
        WHERE source_anchors_json LIKE ?
        ORDER BY updated_at DESC
        LIMIT 80
      `).all(`%${sessionUid}%`)
    : [];

  if (bySession.length > 0) {
    // Prefer most recently modified files on disk so active-window attachments appear first
    return bySession
      .map((r) => {
        let mtime = 0;
        try { mtime = fs.statSync(r.file_path).mtimeMs; } catch {}
        return { r, mtime };
      })
      .sort((a, b) => b.mtime - a.mtime)
      .slice(0, limit)
      .map((x) => x.r);
  }
  if (!projectKey) return [];

  return db.prepare(`
    SELECT sha256, kind, mime, file_name, file_path, file_size, l0_summary, l1_structure_json, status, provider_used, project_key, updated_at
    FROM media_index
    WHERE project_key = ?
    ORDER BY updated_at DESC
    LIMIT ?
  `).all(projectKey, Math.min(limit, 8));
}

function countSessionMediaRows(db, sessionUid, projectKey) {
  try {
    if (sessionUid) {
      const r = db.prepare('SELECT COUNT(*) AS n FROM media_index WHERE source_anchors_json LIKE ?').get(`%${sessionUid}%`);
      if (Number(r?.n || 0) > 0) return Number(r.n);
    }
    if (projectKey) {
      const r = db.prepare('SELECT COUNT(*) AS n FROM media_index WHERE project_key = ?').get(projectKey);
      return Number(r?.n || 0);
    }
  } catch {}
  return 0;
}

const COMPACT_THESIS_SYSTEM = `You are CrossMem's Smart Compact Analyst.
Your job is to give the user a GRANULAR, HONEST, STRUCTURED breakdown of EVERYTHING currently inside the active context window so they can decide what native /compact MUST keep, shorten, or drop.

Extract **8 to 16** distinct, concrete, non-overlapping THESES when summarizing a rich session or a carried-over checkpoint (only return fewer than 8 if the entire conversation truly has just 1–3 tiny messages!). NEVER lazily merge distinct topics, rules, commits, or bugs into 4–5 vague catch-all bullets!

CRITICAL: The active window often begins with a \`[#N checkpoint · CARRIED-OVER MEMORY SUMMARY]\` block containing sections like Task Overview, Progress, Key Findings, Errors & Fixes, Active Context, Next Steps, and Commitments & Constraints, followed by fresh turns after it. Extract separate cards across ALL of these categories present in the input:
- \`active\`: each distinct ongoing task / feature currently in progress (with exact paths & branches)
- \`rule\`: hard user constraints, bans, privacy/release rules (e.g. do NOT push/publish, keep specific files untouched, never leak secrets)
- \`decision\`: confirmed architectural choices, naming/version decisions, promises/credits to contributors
- \`todo\`: open unresolved bugs, deferred pre-release tasks, or pending follow-ups
- \`done\`: verified completed milestones (commits, passing tests, shipped fixes worth keeping as reference)
- \`dead_end\`: abandoned approaches, resolved root-cause traps, or superseded attempts safe to drop

Return ONLY strict JSON (no markdown fences):
{
  "summary_headline": "1 concise sentence stating the main goal/state of this window",
  "theses": [
    {
      "id": "t1",
      "title": "Short crisp title (<= 10 words)",
      "tag": "active | rule | decision | todo | done | dead_end",
      "recommended_mode": "keep | brief | drop",
      "detail": "2-4 dense, concrete sentences preserving exact file:line paths, commits, IDs, CLI flags, numbers, AND ALWAYS the causal 'why' (reason behind every ban/rule/choice) PLUS what was cancelled or replaced (e.g., 'replaced X with Y', 'never delete Z because W reads it'). NEVER strip the 'why' or the rejected alternative!",
      "brief_line": "1 crisp anchor sentence for lazy drill-down when user selects brief mode.",
      "turn_refs": [12, 13, 14],
      "linked_files": ["src/example.js"],
      "weight_pct": 8,
      "reason": "Brief 1-line explanation why keep/brief/drop is recommended"
    }
  ]
}

Rules:
1. Write ALL text in the SAME language as the user's conversation!
2. Separate rules/constraints, repo/branch state, completed fixes, open bugs, and pending work into their OWN distinct cards so the user can toggle each one independently!
3. Mark active unfinished work, explicit hard rules/constraints, confirmed decisions, and open bugs as "keep".
4. Mark verified completed milestones and reference facts as "brief".
5. Mark frozen, postponed, abandoned, or superseded side-branches/experiments as tag "dead_end" with recommended_mode "drop". Also mark repetitive mechanical formatting/lint chatter, resolved debugging noise, and routine small-talk as "drop" (NEVER "keep"!).
6. Do NOT create separate theses for raw image/PDF/audio files — media files are rendered automatically in dedicated compressed L0 description + file:// link rows.
7. "weight_pct" values across theses should roughly sum to 100.
8. Be strictly factual — never invent file paths, numbers, or commits not present in the input.
9. NEVER drop causal rationale ("why") or cancelled/replaced alternatives on rules, decisions, or active tasks — always state BOTH what was chosen AND what was rejected/replaced, and BOTH what is forbidden AND why it is forbidden.`;

const COMPACT_ARCHIVE_SYSTEM = `You are CrossMem's Full-Chat Timeline Archivist.
You are given evenly sampled compaction MILESTONES spanning the ENTIRE lifetime of a long AI coding conversation (from day-1 opening through early, middle, and latest eras). Extract 8 to 16 crisp, distinct thematic/chronological THESES covering the WHOLE timeline so nothing from early, middle, or current stages is silently skipped.

Return ONLY strict JSON (no markdown fences):
{
  "summary_headline": "1 concise sentence summarizing the full arc of this conversation from day 1 to today",
  "theses": [
    {
      "id": "t1",
      "title": "Short crisp milestone title with era/date if helpful (<= 11 words)",
      "tag": "active | rule | decision | todo | done | dead_end",
      "recommended_mode": "keep | brief | drop",
      "detail": "2-4 dense, concrete sentences preserving exact deliverables, versions, decisions, paths, numbers, or rules from that era.",
      "brief_line": "1 crisp anchor sentence with date/era for lazy drill-down.",
      "turn_refs": [12],
      "linked_files": ["src/example.js"],
      "weight_pct": 8,
      "reason": "Brief 1-line explanation why keep/brief/drop is recommended for handoff"
    }
  ]
}

Rules:
1. Write ALL text in the SAME language as the user's conversation!
2. Cover EARLY, MIDDLE, and LATEST milestones proportionally — do not spend all theses on only the last day.
3. Mark currently active goals, hard rules/constraints, and open bugs as "keep"; shipped/completed eras as "brief"; abandoned experiments as "drop".
4. Be strictly factual — never invent commits, dates, or versions not present in the milestones.`;

/**
 * Build a full Smart Compact interactive plan:
 * - Slices the active context window (after latest checkpoint, or full session if requested)
 * - Auto-describes `pending` media files from the session into L0 summary + file:// link
 *   (when provider supports multimodal & `autoDescribeMedia !== false`, cached forever by SHA-256!)
 * - Runs the configured LLM (`byok-gemini` / `openai-compat` / `ollama` / `native-light`)
 *   to extract 5-10 concise, editable theses with recommended `[✓ keep | ~ brief | × drop]`
 * - Optionally refines `keep/brief/drop` confidence via 0-output-token `gemini-decision-1`
 * - Falls back gracefully to an honest offline preview when `provider === 'off'`
 */
export async function extractSmartCompactPlan(db, cfg, opts = {}) {
  const t0 = Date.now();
  const sessionUid = String(opts.sessionUid || '').trim();
  const autoDescribeMedia = opts.autoDescribeMedia !== false;
  const mediaEnrichLimit = Math.max(0, Math.min(48, Number(opts.mediaEnrichLimit ?? 24)));
  const useDecisionTriage = opts.useDecisionTriage !== false;
  const mode = String(cfg?.chronicle?.provider || 'off');

  let sessionRow = null;
  if (sessionUid) {
    sessionRow = db.prepare(`
      SELECT s.*, p.label AS project_label
      FROM sessions s
      LEFT JOIN projects p ON p.project_key = s.project_key
      WHERE s.session_uid = ?
      LIMIT 1
    `).get(sessionUid);
    if (!sessionRow) return { ok: false, error: `Session not found: ${sessionUid}` };
  }

  const projectKey = resolveProjectKeyForCompact(db, opts.workspace || opts.projectKey, sessionRow);
  const projRow = projectKey
    ? db.prepare('SELECT project_key, label FROM projects WHERE project_key = ?').get(projectKey)
    : null;

  if (!sessionRow && !projectKey) {
    return { ok: false, error: 'Provide sessionUid or workspace to build a Smart Compact plan.' };
  }

  // 1. Slice active context window skeleton (aligned strictly BELOW callJsonLlm's safe cap so zero double-chopping occurs!)
  const configuredModel = String(opts.model || cfg?.chronicle?.model || 'auto').trim() || 'auto';
  const isGemmaDirect = configuredModel.startsWith('gemma-4');
  const defaultChars = isGemmaDirect ? 11_000 : (opts.fullSession ? 20_500 : 21_500);
  const skeleton = sessionRow
    ? buildActiveWindowSkeleton(db, sessionRow.session_uid, {
        sessionRow,
        fullSession: Boolean(opts.fullSession),
        maxSkeletonChars: opts.maxSkeletonChars || defaultChars,
        maxTurnsInSkeleton: opts.fullSession ? 64 : 80,
      })
    : {
        totalSessionTurns: 0,
        windowTurnCount: 0,
        windowStartTurn: 0,
        windowEndTurn: 0,
        lastCheckpointTurn: null,
        checkpointRawChars: 0,
        checkpointRecoveredFromFull: false,
        totalCheckpoints: 0,
        windowTokens: 0,
        omittedMiddle: 0,
        coverage: { kind: 'project_cards', totalCheckpoints: 0, totalTurns: 0 },
        windowMsgs: [],
        skeletonText: '',
        skeletonTokens: 0,
      };
  const breakdown = (!opts.fullSession && sessionRow) ? analyzeActiveWindowTranscript(sessionRow) : null;

  // 2. Load linked Chronicle cards (respecting project/chat memory scope policy!)
  const compactPolicy = resolveChronicleMemoryPolicy(cfg, {
    projectKey,
    sessionUid: sessionRow?.session_uid || sessionUid,
    hostSource: sessionRow?.source || opts.hostSource,
  });
  const rawCards = projectKey
    ? db.prepare(`
        SELECT topic_id, kind, module_tag, title, state, epistemic_status, pinned, version,
               layer2_summary, layer3_json, linked_files_json, last_source, last_session_uid,
               scope_session_uid, source_anchors_json, last_touched_turn
        FROM chronicle_topics
        WHERE project_key = ?
        ORDER BY pinned DESC, last_touched_turn DESC
        LIMIT 80
      `).all(projectKey)
    : [];
  const cards = filterRowsByChroniclePolicy(rawCards, compactPolicy).slice(0, 40);

  // 3. Load session media rows & total count (pending files auto-describe in PARALLEL below!)
  const rawMedia = loadSessionMediaRows(db, sessionRow?.session_uid || '', projectKey, Number(opts.maxMedia || 20));
  const totalSessionMedia = Math.max(rawMedia.length, countSessionMediaRows(db, sessionRow?.session_uid || '', projectKey));

  // Determine active window start timestamp so ONLY media from the active window default to 'brief'
  // (preventing 9+ KB of week-old screenshots from polluting /compact and New-Chat handoff!).
  let windowStartMs = 0;
  if (sessionRow?.session_uid && skeleton.lastCheckpointTurn >= 0) {
    try {
      const cpRow = db.prepare(
        'SELECT created_at FROM messages WHERE session_uid = ? AND turn_index = ? LIMIT 1'
      ).get(sessionRow.session_uid, skeleton.lastCheckpointTurn);
      if (cpRow?.created_at) windowStartMs = Date.parse(cpRow.created_at) || 0;
    } catch {}
  }
  const activeMediaCutoffMs = windowStartMs > 0 ? (windowStartMs - 15 * 60_000) : 0;
  const activeBriefBudget = 5;

  const formatMediaItems = (rows) => {
    let usedBrief = 0;
    return rows.map((m, idx) => {
      const uri = safeFileUri(m.file_path);
      let existsOnDisk = false;
      let mtimeMs = 0;
      try {
        const st = m.file_path ? fs.statSync(m.file_path) : null;
        if (st && st.isFile()) { existsOnDisk = true; mtimeMs = Math.round(st.mtimeMs); }
      } catch {}
      const origTokens = estimateRawMediaTokens(m);
      const hasSummary = Boolean(m.l0_summary && m.l0_summary.trim());
      const briefText = hasSummary
        ? `${m.l0_summary.trim()} (${uri || m.file_path})`
        : `${m.file_name} (${uri || m.file_path})`;
      const briefTokens = estimateTokens(`[${m.kind}] ${m.file_name}: ${briefText}`);
      const inActiveWindow = activeMediaCutoffMs <= 0
        ? (usedBrief < activeBriefBudget)
        : ((mtimeMs || Date.parse(m.updated_at || '') || 0) >= activeMediaCutoffMs && usedBrief < activeBriefBudget);
      if (inActiveWindow) usedBrief++;
      return {
        id: `m_${m.sha256.slice(0, 10)}_${idx}`,
        sha256: m.sha256,
        shaPrefix: m.sha256.slice(0, 12),
        kind: m.kind,
        mime: m.mime,
        fileName: m.file_name,
        filePath: m.file_path,
        fileUri: uri,
        existsOnDisk,
        mtimeMs,
        inActiveWindow,
        fileSize: Number(m.file_size || 0),
        status: existsOnDisk ? m.status : 'missing_file',
        hasSummary,
        needsDescription: !hasSummary && existsOnDisk && ['image', 'pdf', 'audio'].includes(m.kind),
        l0Summary: m.l0_summary || '',
        l1Structure: safeJsonParse(m.l1_structure_json, {}),
        tag: 'media',
        // Only active-window media default to 'brief'; older archived files default to 'drop' (still toggleable in UI!).
        recommendedMode: inActiveWindow ? 'brief' : 'drop',
        origTokens,
        keepTokens: origTokens,
        briefTokens,
      };
    });
  };

  // Snapshot active project Chronicle rules & open defects (0 API calls!) + concrete commit SHAs/repo paths
  const loadChronicleSnapshot = () => {
    try {
      const grouped = listChronicleCardsByPlanes(db, { projectKey, sessionUid: sessionRow?.session_uid || '', cfg });
      const pinnedRules = grouped.plane1.filter((c) => c.pinned && c.kind !== 'handoff').slice(0, 5).map((c) => ({
        topicId: c.topicId, title: c.title, summary: previewLine(c.layer2Summary, 160),
      }));
      const openDefects = [];
      for (const c of [...grouped.plane1, ...grouped.plane2]) {
        for (const d of (c.layer3?.knownDefects || [])) {
          if (d && d.status !== 'resolved') {
            openDefects.push(`[${c.topicId}] ${d.title} (${d.status})`);
            if (openDefects.length >= 6) break;
          }
        }
        if (openDefects.length >= 6) break;
      }
      const nextSteps = [];
      for (const c of grouped.plane1) {
        if (c.kind === 'handoff') continue;
        for (const ns of (c.layer3?.nextSteps || [])) {
          if (ns && !nextSteps.includes(ns)) nextSteps.push(ns);
          if (nextSteps.length >= 5) break;
        }
      }
      const filesFromChr = grouped.plane1.flatMap((c) => c.linkedFiles || []);
      return {
        plane1Count: grouped.counts.plane1,
        plane2Count: grouped.counts.plane2,
        plane3Count: grouped.counts.plane3,
        pinnedRules,
        openDefects,
        nextSteps,
        linkedFiles: normalizeLinkedFiles(filesFromChr, [], 10),
      };
    } catch {
      return null;
    }
  };
  const extractConcreteRefs = (txt) => {
    const src = String(txt || '');
    const shas = [...new Set([...src.matchAll(/\b(?:commit|коммит|SHA|HEAD|->|\.\.)[\s:`=#"']*([0-9a-f]{7,10})\b/gi)].map((m) => m[1].toLowerCase()))].slice(0, 8);
    const fileLineRefs = [...new Set([...src.matchAll(/\b(?:(?:src|scripts|bin|test|docs)\/)?[a-zA-Z0-9._-]+\.(?:js|mjs|cjs|ts|tsx|py|sql|json|go|rs|html|css):[0-9]{1,5}\b/g)].map((m) => m[0]))].slice(0, 8);
    const paths = [...new Set([...src.matchAll(/(?:[A-Z]:\\[^\s`"'<>|,;)]+|(?:src|scripts|bin|test|docs)\/[a-zA-Z0-9._/-]+\.[a-z0-9]{1,6})/g)].map((m) => m[0].replace(/[.,;:]+$/, '')))].slice(0, 10);
    const branches = [...new Set([...src.matchAll(/\b(?:next\/[a-z0-9._/-]+|feat\/[a-z0-9._/-]+|fix\/[a-z0-9._/-]+)\b/gi)].map((m) => m[0]))].slice(0, 4);
    return { shas, paths: normalizeLinkedFiles(paths, [], 10), fileLineRefs, branches };
  };
  const chronicleSnapshot = loadChronicleSnapshot();
  const concreteRefs = extractConcreteRefs(skeleton.skeletonText);

  const cyrCount = (skeleton.skeletonText.match(/[а-яА-ЯёЁ]/g) || []).length;
  const latCount = (skeleton.skeletonText.match(/[a-zA-Z]/g) || []).length;
  const wantRu = String(opts.lang || '').toLowerCase().startsWith('ru')
    || (cyrCount > 60 && cyrCount >= latCount * 0.2);
  const cacheLang = wantRu ? 'ru' : (String(opts.lang || 'auto').toLowerCase().slice(0, 8) || 'auto');

  // Launch invisible parallel batch enrichment (groups of up to 6, concurrency 2) right away!
  // Cached SHA-256 files are skipped instantly (0 API calls). Runs concurrently with LLM thesis call!
  const startMediaEnrich = () => (
    autoDescribeMedia && mediaEnrichLimit > 0 && ['byok-gemini', 'openrouter', 'openai-compat', 'ollama'].includes(mode)
      ? enrichMediaItemsParallel(db, cfg, rawMedia, {
          projectKey,
          lang: cacheLang === 'auto' ? String(opts.lang || '') : cacheLang,
          limit: mediaEnrichLimit,
          batchSize: Math.max(1, Math.min(8, Number(opts.mediaBatchSize ?? 6))),
          concurrency: Math.max(1, Math.min(3, Number(opts.mediaConcurrency ?? 2))),
          fetchImpl: opts.fetchImpl,
          providersOverride: opts.providersOverride,
          timeoutMs: opts.mediaTimeoutMs || 32_000,
        })
      : Promise.resolve({ enriched: 0, failed: 0, requestsMade: 0, enrichedShas: [], items: [], errors: [], stopReason: '' })
  );

  const cardsText = cards.length
    ? cards.slice(0, 20).map((c) => `- [${c.topic_id}] (${c.kind}, ${c.state}, ${c.epistemic_status}${c.pinned ? ', PINNED' : ''}) ${c.title}: ${previewLine(c.layer2_summary, 160)}`).join('\n')
    : '(none)';
  const mediaHintText = rawMedia.length
    ? rawMedia.map((m) => `- [${m.kind}] ${m.file_name}: ${m.l0_summary ? previewLine(m.l0_summary, 140) : '(attached media — auto-summarized in dedicated row)'}`).join('\n')
    : '(none)';

  // 3b. Persistent SQLite plan cache (0 text LLM calls & <10ms when nothing in the chat changed!)
  // Any brand-new undescribed screenshots still enrich automatically without re-running text theses.
  const isArchiveMode = Boolean(opts.fullSession);
  const isTimelineArchive = isArchiveMode && skeleton.coverage?.kind === 'checkpoints_timeline';
  const cacheKey = `${sessionRow ? sessionRow.session_uid : `proj:${projectKey}`}::${isArchiveMode ? 'archive' : 'active'}::${cacheLang}`;
  const lastMsg = skeleton.windowMsgs[skeleton.windowMsgs.length - 1];
  const cardsSig = cards.length
    ? crypto.createHash('sha1').update(cards.map((c) => `${c.topic_id}:${c.version || 1}:${c.last_touched_turn || 0}`).join(',')).digest('hex').slice(0, 12)
    : '0';
  const fingerprint = crypto.createHash('sha256').update([
    'v4',
    skeleton.totalSessionTurns,
    skeleton.windowEndTurn,
    String(lastMsg?.text || '').length,
    skeleton.lastCheckpointTurn ?? -1,
    skeleton.checkpointRawChars || 0,
    skeleton.totalCheckpoints || 0,
    configuredModel,
    cardsSig,
    useDecisionTriage ? 'dt1' : 'dt0',
  ].join('|')).digest('hex').slice(0, 24);

  const mediaPromise = startMediaEnrich();

  const allowCache = opts.useCache !== false && !opts.forceRefresh && mode !== 'off';
  if (allowCache) {
    ensureCompactCacheTable(db);
    try {
      const hit = db.prepare(
        'SELECT fingerprint, plan_json, created_at FROM compact_plan_cache WHERE cache_key = ? LIMIT 1'
      ).get(cacheKey);
      if (hit && hit.fingerprint === fingerprint && hit.plan_json) {
        const cachedBase = safeJsonParse(hit.plan_json, null);
        if (cachedBase && cachedBase.ok && cachedBase.usedLlm && Array.isArray(cachedBase.theses) && cachedBase.theses.length > 0) {
          const mediaRun = await mediaPromise;
          const mediaItems = formatMediaItems(rawMedia);
          const mediaOrigTotal = mediaItems.reduce((acc, m) => acc + m.origTokens, 0);
          const freshWindow = {
            ...(cachedBase.window || {}),
            totalSessionTurns: skeleton.totalSessionTurns,
            windowTurnCount: skeleton.windowTurnCount,
            lastCheckpointTurn: skeleton.lastCheckpointTurn,
            totalCheckpoints: skeleton.totalCheckpoints || 0,
            totalSessionMedia,
            mediaOrigTokens: mediaOrigTotal,
            totalOrigTokens: Number(cachedBase.window?.windowTextTokens || skeleton.windowTokens) + mediaOrigTotal,
            coverage: skeleton.coverage,
            ...(breakdown ? { breakdown } : {}),
          };
          const hydrated = {
            ...cachedBase,
            cached: true,
            cachedAt: hit.created_at,
            requestsMade: mediaRun.requestsMade,
            elapsedMs: Date.now() - t0,
            mediaAutoEnriched: mediaRun.enriched,
            mediaEnrichErrors: mediaRun.errors,
            mediaItems,
            chronicleSnapshot,
            concreteRefs,
            window: freshWindow,
          };
          const compiled = compileCompactInstructions(hydrated, opts.overrides || {});
          return {
            ...hydrated,
            stats: compiled.stats,
            compactPrompt: compiled.compactPrompt,
            handoffMarkdown: compiled.handoffMarkdown,
            mcpRelayPrompt: compiled.mcpRelayPrompt,
            handoffDraft: compiled.handoffDraft,
            rendered: compiled.rendered,
            approxTokens: compiled.approxTokens,
          };
        }
      }
    } catch {}
  }

  const langHint = wantRu
    ? 'CRITICAL: The conversation is in Russian — write summary_headline, title, detail, brief_line, and reason STRICTLY in natural Russian (кириллицей)!'
    : 'CRITICAL: Write summary_headline, title, detail, brief_line, and reason strictly in the SAME language as the user messages below.';

  const scopeDesc = isTimelineArchive
    ? `Full-chat timeline archive: sampled ${skeleton.coverage.sampledCheckpoints} of ${skeleton.coverage.totalCheckpoints} compaction milestones spanning ${skeleton.coverage.firstDate || '?'} .. ${skeleton.coverage.lastDate || '?'} (${skeleton.totalSessionTurns} total turns).`
    : `Active context window: ${skeleton.windowTurnCount} turns (#${skeleton.windowStartTurn}..#${skeleton.windowEndTurn}, ${skeleton.coverage?.hasCheckpoint ? `includes carried-over checkpoint summary [${skeleton.coverage.checkpointUsedChars} chars] + ${skeleton.coverage.newTurnsAfterCheckpoint} fresh turns` : 'no prior compaction'}, total session turns: ${skeleton.totalSessionTurns}, approx ~${skeleton.windowTokens} text tokens).`;

  const userPrompt = [
    langHint,
    `Session: ${sessionRow ? `[${sessionRow.source}] (${sessionRow.session_uid}, branch: ${sessionRow.git_branch || '-'}) — note: ignore old day-1 chat title unless discussed below.` : `Project ${projRow?.label || projectKey}`}`,
    scopeDesc,
    '',
    '## Existing Project Chronicle Cards',
    cardsText,
    '',
    '## Attached / Linked Media in This Session',
    mediaHintText,
    '',
    isTimelineArchive ? '## Full-Chat Sampled Milestones Skeleton' : '## Active Context Window Transcript Skeleton',
    skeleton.skeletonText || '(no transcript turns — summarize Chronicle cards above)',
  ].join('\n');

  const systemPrompt = isTimelineArchive ? COMPACT_ARCHIVE_SYSTEM : COMPACT_THESIS_SYSTEM;

  let theses = [];
  let headline = '';
  let usedLlm = false;
  let engine = 'offline-fallback';
  let modelUsed = '';
  let modelLabel = '';
  let keyLabel = '';
  let modelQuota = null;
  let requestsMade = 0;
  let providerError = '';
  let providerErrorDetail = '';
  let providerAttempts = [];
  let decisionTriaged = false;

  // 4. Primary mode: run LLM thesis extraction & parallel batch media recognition TOGETHER!
  const llmPromise = (mode !== 'off' && (skeleton.skeletonText || cards.length > 0))
    ? callJsonLlm(cfg, systemPrompt, userPrompt, Number(opts.timeoutMs || 38_000), {
        model: opts.model || undefined,
        allowFallback: opts.allowFallback !== false,
        task: isArchiveMode ? 'compact:archive' : 'compact:window',
        fetchImpl: opts.fetchImpl,
        providersOverride: opts.providersOverride,
      })
    : Promise.resolve(null);

  const [llmRes, mediaRun] = await Promise.all([llmPromise, mediaPromise]);
  const mediaEnrichedNow = mediaRun.enrichedShas;
  const mediaEnrichErrors = mediaRun.errors;
  const mediaItems = formatMediaItems(rawMedia);
  const mediaOrigTotal = mediaItems.reduce((acc, m) => acc + m.origTokens, 0);
  requestsMade += mediaRun.requestsMade;

  if (llmRes) {
    requestsMade += Math.max(1, (llmRes.attempts?.length || 0) + (llmRes.ok ? 1 : 0));

    if (llmRes.ok && llmRes.json && Array.isArray(llmRes.json.theses) && llmRes.json.theses.length > 0) {
      usedLlm = true;
      engine = llmRes.provider || mode;
      modelUsed = llmRes.modelUsed || '';
      modelLabel = llmRes.modelLabel || modelUsed || mode;
      keyLabel = llmRes.keyLabel || '';
      modelQuota = llmRes.quota || null;
      providerAttempts = Array.isArray(llmRes.attempts) ? llmRes.attempts : [];
      headline = redactText(String(llmRes.json.summary_headline || '').trim(), { maxLen: 260 });

      const rawList = llmRes.json.theses.slice(0, isTimelineArchive ? 18 : 18);
      const sumWeight = rawList.reduce((acc, t) => acc + Math.max(1, Number(t?.weight_pct || 10)), 0) || 100;
      const baseTextTokens = Math.max(200, skeleton.windowTokens || cards.reduce((s, c) => s + estimateTokens(c.layer2_summary), 0));

      theses = rawList.map((t, i) => {
        const title = redactText(String(t?.title || `Тезис #${i + 1}`).trim(), { maxLen: 120 });
        const detail = redactText(String(t?.detail || title).trim(), { maxLen: 1200 });
        const briefLine = redactText(String(t?.brief_line || previewLine(detail, 140)).trim(), { maxLen: 220 });
        const tag = VALID_TAGS.has(String(t?.tag || '').toLowerCase()) ? String(t.tag).toLowerCase() : 'active';
        const recRaw = String(t?.recommended_mode || '').toLowerCase();
        const recommendedMode = VALID_MODES.has(recRaw)
          ? recRaw
          : (tag === 'dead_end' || tag === 'done' ? 'drop' : (tag === 'active' || tag === 'rule' || tag === 'decision' ? 'keep' : 'brief'));
        const w = Math.max(1, Number(t?.weight_pct || 10));
        const origTokens = Math.max(estimateTokens(detail), Math.round((w / sumWeight) * baseTextTokens));
        const rawKeepEst = estimateTokens(`${title}\n${detail}`);
        const keepTokens = Math.min(origTokens, Math.max(Math.round(rawKeepEst * 2.2), Math.round(origTokens * 0.45)));
        const briefTokens = estimateTokens(`${title}: ${briefLine}`);
        const maxTurnBound = Math.max(0, (skeleton.totalSessionTurns || 1) - 1);
        const turnRefs = Array.isArray(t?.turn_refs)
          ? t.turn_refs.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && (!skeleton.totalSessionTurns || n <= maxTurnBound)).slice(0, 12)
          : [];
        const rawThesisFiles = Array.isArray(t?.linked_files)
          ? t.linked_files.map(String).filter(Boolean).slice(0, 8)
          : [];
        const linkedFiles = rawThesisFiles.length
          ? filterGroundedLinkedFiles(db, projectKey, rawThesisFiles, `${skeleton.skeletonText}\n${cardsText}`, [])
          : [];
        return {
          id: String(t?.id || `t${i + 1}`).replace(/[^a-zA-Z0-9_-]/g, '') || `t${i + 1}`,
          title,
          tag,
          recommendedMode,
          detail,
          briefLine,
          turnRefs,
          linkedFiles,
          reason: redactText(String(t?.reason || '').trim(), { maxLen: 200 }),
          origTokens,
          keepTokens,
          briefTokens,
          confidence: null,
        };
      });

      // Optional 0-output-token confidence scoring via gemini-decision-1
      if (mode === 'byok-gemini' && useDecisionTriage && theses.length >= 2) {
        const qLines = [
          `Session headline: ${headline || sessionRow?.title || projectKey}`,
          '',
          'Candidate compaction theses:',
        ];
        const questions = {};
        theses.forEach((th, idx) => {
          qLines.push(`[${idx}] (${th.tag}, model=${th.recommendedMode}) ${th.title}: ${th.briefLine}`);
          questions[`th${idx}`] = {
            type: 'score',
            instructions: `How essential is Thesis [${idx}] to keep in full inside the active context window right now?`,
            criteria: [
              'Safe to drop completely (dead-end, obsolete, resolved noise)',
              'Keep only as 1-line brief lazy anchor',
              'Important reference context or secondary open task',
              'Critical to keep in full (active task, hard user rule, confirmed decision, or open bug)',
            ],
          };
        });
        const dec = await callGeminiDecisions(cfg, {
          input: qLines.join('\n'),
          questions,
          task: 'compact:triage',
          timeoutMs: 5000,
          minReserveRpd: 25,
          fetchImpl: opts.fetchImpl,
          providersOverride: opts.providersOverride,
        });
        if (dec.ok && dec.answers) {
          requestsMade++;
          decisionTriaged = true;
          theses.forEach((th, idx) => {
            const sc = dec.answers[`th${idx}`]?.score;
            if (typeof sc === 'number') {
              th.decisionScore = Number(sc.toFixed(2));
              // Calibrate only strong overrides (never drop rules/pinned items blindly)
              if (sc >= 2.25) th.recommendedMode = 'keep';
              else if (sc <= 0.65 && th.tag !== 'rule' && th.tag !== 'active') th.recommendedMode = 'drop';
              else if (sc > 0.65 && sc < 2.25 && th.tag !== 'rule' && th.tag !== 'dead_end') th.recommendedMode = 'brief';
            }
          });
        }
      }
    } else if (!llmRes.ok) {
      providerError = String(llmRes.reason || 'llm_failed');
      providerErrorDetail = String(llmRes.detail || '');
      providerAttempts = Array.isArray(llmRes.attempts) ? llmRes.attempts : [];
    }
  }

  // 5. Honest offline fallback (groups Chronicle cards + active-window highlights without pretending to be an LLM)
  if (theses.length === 0) {
    headline = sessionRow
      ? `Офлайн-разбор окна (${skeleton.windowTurnCount} реплик): подключи провайдер для умных формулировок тезисов.`
      : `Офлайн-разбор карточек проекта ${projRow?.label || projectKey}.`;

    for (const c of cards.slice(0, 8)) {
      const closed = CLOSED_STATES.has(c.state);
      const isKeep = !closed && (c.pinned || c.state === 'foreground_active' || c.state === 'active_defect_subtask' || c.kind === 'handoff' || (c.kind === 'decision' && (c.epistemic_status === 'user_canon' || c.epistemic_status === 'verified')));
      const detail = c.layer2_summary || c.title;
      theses.push({
        id: `card_${c.topic_id}`,
        title: c.title,
        tag: closed ? 'done' : (c.kind === 'decision' ? 'decision' : 'active'),
        recommendedMode: closed ? 'drop' : (isKeep ? 'keep' : 'brief'),
        detail,
        briefLine: previewLine(detail, 130),
        turnRefs: [],
        linkedFiles: safeJsonParse(c.linked_files_json, []).slice(0, 6),
        reason: closed ? `Закрытая карточка (${c.state})` : (isKeep ? 'Активная/закреплённая карточка Хроники' : 'Отложенная открытая тема'),
        origTokens: Math.max(40, estimateTokens(`${c.title} ${detail} ${c.layer3_json}`)),
        keepTokens: estimateTokens(`${c.title}\n${detail}`),
        briefTokens: estimateTokens(`${c.title}: ${previewLine(detail, 130)}`),
        sourceTopicId: c.topic_id,
      });
    }

    // Group active-window turns into a few clean chunks so the user still gets editable rows
    const meaningful = skeleton.windowMsgs.filter((m) => m.role !== 'checkpoint' && !isLowSignalTurn(m));
    const smallTalk = skeleton.windowMsgs.filter((m) => m.role !== 'checkpoint' && isLowSignalTurn(m));

    if (meaningful.length > 0) {
      const tailCount = Math.min(4, meaningful.length);
      const earlier = meaningful.slice(0, meaningful.length - tailCount);
      const recent = meaningful.slice(meaningful.length - tailCount);

      const recentDetail = recent.map((m) => `[#${m.turn_index} ${m.role}] ${previewLine(m.text, 220)}`).join('\n');
      const recentOrig = recent.reduce((s, m) => s + estimateTokens(m.text), 0);
      const rWord = (n) => {
        const m10 = n % 10, m100 = n % 100;
        if (m10 === 1 && m100 !== 11) return 'реплика';
        if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'реплики';
        return 'реплик';
      };
      theses.push({
        id: 'win_recent',
        title: `Последние ${recent.length} ${rWord(recent.length)} активного окна`,
        tag: 'active',
        recommendedMode: 'keep',
        detail: recentDetail,
        briefLine: previewLine(recent[recent.length - 1].text, 130),
        turnRefs: recent.map((m) => m.turn_index),
        linkedFiles: [],
        reason: 'Свежий хвост диалога — рекомендуется оставить целиком',
        origTokens: Math.max(50, recentOrig),
        keepTokens: estimateTokens(recentDetail),
        briefTokens: 35,
      });

      if (earlier.length > 0) {
        const chunkCount = Math.min(3, Math.ceil(earlier.length / 8));
        const perChunk = Math.ceil(earlier.length / chunkCount);
        for (let ci = 0; ci < chunkCount; ci++) {
          const slice = earlier.slice(ci * perChunk, (ci + 1) * perChunk);
          if (!slice.length) continue;
          const firstUser = slice.find((m) => m.role === 'user') || slice[0];
          const orig = slice.reduce((s, m) => s + estimateTokens(m.text), 0);
          const detail = slice.slice(0, 4).map((m) => `[#${m.turn_index} ${m.role}] ${previewLine(m.text, 160)}`).join('\n');
          theses.push({
            id: `win_chunk_${ci + 1}`,
            title: `Фрагмент #${slice[0].turn_index}–#${slice[slice.length - 1].turn_index}: ${previewLine(firstUser.text, 55)}`,
            tag: 'todo',
            recommendedMode: 'brief',
            detail,
            briefLine: `Реплики #${slice[0].turn_index}–#${slice[slice.length - 1].turn_index}: ${previewLine(firstUser.text, 110)}`,
            turnRefs: slice.map((m) => m.turn_index).slice(0, 10),
            linkedFiles: [],
            reason: 'Более ранние реплики — достаточно 1 строки-якоря (оригинал в CrossMem)',
            origTokens: Math.max(40, orig),
            keepTokens: estimateTokens(detail),
            briefTokens: 35,
          });
        }
      }
    }

    if (smallTalk.length > 0) {
      const stOrig = smallTalk.reduce((s, m) => s + estimateTokens(m.text), 0);
      theses.push({
        id: 'win_smalltalk',
        title: `Короткие подтверждения и шум (${smallTalk.length} реплик)`,
        tag: 'done',
        recommendedMode: 'drop',
        detail: smallTalk.slice(0, 8).map((m) => `#${m.turn_index}: "${previewLine(m.text, 40)}"`).join(', '),
        briefLine: `${smallTalk.length} коротких реплик (ок/да/спасибо)`,
        turnRefs: smallTalk.map((m) => m.turn_index).slice(0, 12),
        linkedFiles: [],
        reason: 'Не несёт новых фактов, безопасно убрать из окна',
        origTokens: Math.max(15, stOrig),
        keepTokens: Math.max(15, stOrig),
        briefTokens: 12,
      });
    }
  }

  const basePlan = {
    ok: true,
    mode: 'smart_compact_plan',
    scope: isArchiveMode ? 'archive' : 'active',
    cached: false,
    usedLlm,
    providerMode: mode,
    configuredModel,
    engine,
    modelUsed,
    modelLabel,
    keyLabel,
    modelQuota,
    requestsMade,
    decisionTriaged,
    ...(providerError ? { providerError } : {}),
    ...(providerErrorDetail ? { providerErrorDetail } : {}),
    ...(providerAttempts.length ? { providerAttempts } : {}),
    elapsedMs: Date.now() - t0,
    sessionUid: sessionRow?.session_uid || '',
    sessionSource: sessionRow?.source || '',
    sessionTitle: sessionRow?.title || '',
    gitBranch: sessionRow?.git_branch || '',
    projectKey,
    projectLabel: projRow?.label || projectKey,
    headline,
    window: {
      totalSessionTurns: skeleton.totalSessionTurns,
      windowTurnCount: skeleton.windowTurnCount,
      windowStartTurn: skeleton.windowStartTurn,
      windowEndTurn: skeleton.windowEndTurn,
      lastCheckpointTurn: skeleton.lastCheckpointTurn,
      totalCheckpoints: skeleton.totalCheckpoints || 0,
      totalSessionMedia,
      windowTextTokens: skeleton.windowTokens,
      mediaOrigTokens: mediaOrigTotal,
      totalOrigTokens: skeleton.windowTokens + mediaOrigTotal,
      skeletonTokens: skeleton.skeletonTokens,
      coverage: skeleton.coverage,
      ...(breakdown ? { breakdown } : {}),
    },
    mediaAutoEnriched: mediaEnrichedNow.length,
    mediaEnrichErrors,
    theses,
    mediaItems,
    chronicleSnapshot,
    concreteRefs,
    // Zero-setup fallback prompt if user has no BYOK key and wants their active IDE chat model to extract theses
    subagentPrompt: !usedLlm && skeleton.skeletonText
      ? `${systemPrompt}\n\n${userPrompt.slice(0, 12_000)}`
      : '',
  };

  // Persist successful LLM plan in SQLite so switching tabs/reopening spends 0 API calls!
  if (usedLlm && opts.useCache !== false) {
    ensureCompactCacheTable(db);
    try {
      const toStore = { ...basePlan, mediaItems: [], mediaEnrichErrors: [], chronicleSnapshot: null };
      db.prepare(`
        INSERT OR REPLACE INTO compact_plan_cache(cache_key, fingerprint, plan_json, created_at)
        VALUES (?, ?, ?, ?)
      `).run(cacheKey, fingerprint, JSON.stringify(toStore), new Date().toISOString());
    } catch {}
  }

  const compiled = compileCompactInstructions(basePlan, opts.overrides || {});
  return {
    ...basePlan,
    stats: compiled.stats,
    compactPrompt: compiled.compactPrompt,
    handoffMarkdown: compiled.handoffMarkdown,
    mcpRelayPrompt: compiled.mcpRelayPrompt,
    handoffDraft: compiled.handoffDraft,
    rendered: compiled.rendered,
    approxTokens: compiled.approxTokens,
  };
}

/**
 * Compiles the user's edited Smart Compact selections (`keep | brief | drop`,
 * inline title/detail edits, deleted rows, AND custom user-written lines) into:
 * - live token forecast (`totalOrigTokens -> afterTokens`, `savedTokens`, `savedPct`)
 * - ready `/compact` instruction prompt (always embedding compressed media L0 + file:// link!)
 * - ready New-Chat Handoff markdown + `handoffDraft` for `memory_save`
 */
export function compileCompactInstructions(plan, overrides = {}) {
  const modes = overrides.modes && typeof overrides.modes === 'object' ? overrides.modes : {};
  const editedTitles = overrides.editedTitles && typeof overrides.editedTitles === 'object' ? overrides.editedTitles : {};
  const editedDetails = overrides.editedDetails && typeof overrides.editedDetails === 'object' ? overrides.editedDetails : {};
  const deletedSet = new Set(Array.isArray(overrides.deletedIds) ? overrides.deletedIds.map(String) : []);
  const customNotes = Array.isArray(overrides.customNotes)
    ? overrides.customNotes
        .map((n) => (typeof n === 'string'
          ? { text: n.trim(), mode: 'keep' }
          : { text: String(n?.text || '').trim(), mode: VALID_MODES.has(n?.mode) ? n.mode : 'keep' }))
        .filter((n) => n.text.length > 0 && n.mode !== 'drop')
    : [];

  const keepTheses = [];
  const briefTheses = [];
  const dropTheses = [];

  let origTokensSum = 0;
  let afterTokensSum = 0;

  for (const th of Array.isArray(plan?.theses) ? plan.theses : []) {
    origTokensSum += Number(th.origTokens || 0);
    if (deletedSet.has(th.id)) {
      dropTheses.push({ ...th, title: editedTitles[th.id] || th.title, mode: 'drop', userDeleted: true });
      continue;
    }
    const chosenMode = VALID_MODES.has(modes[th.id]) ? modes[th.id] : (th.recommendedMode || 'brief');
    const title = redactText(String(editedTitles[th.id] ?? th.title).trim(), { maxLen: 160 }) || th.title;
    const detail = redactText(String(editedDetails[th.id] ?? th.detail).trim(), { maxLen: 1400 }) || th.detail;
    const briefLine = th.briefLine || previewLine(detail, 140);
    const briefTokens = estimateTokens(`${title}: ${briefLine}`);
    const rawOrig = Math.max(briefTokens, Number(th.origTokens || 0));
    // Honest compacted retention cost: `keep` retains full key facts (~45% of original turn span, floored at 2.2x detail summary)
    const keepTokens = Math.min(rawOrig, Math.max(Math.round(estimateTokens(`${title}\n${detail}`) * 2.2), Math.round(rawOrig * 0.45)));
    const entry = { ...th, title, detail, briefLine, mode: chosenMode, keepTokens, briefTokens };

    if (chosenMode === 'keep') {
      keepTheses.push(entry);
      afterTokensSum += keepTokens;
    } else if (chosenMode === 'brief') {
      briefTheses.push(entry);
      afterTokensSum += briefTokens;
    } else {
      dropTheses.push(entry);
    }
  }

  const keepMedia = [];
  const briefMedia = [];
  const dropMedia = [];

  for (const m of Array.isArray(plan?.mediaItems) ? plan.mediaItems : []) {
    origTokensSum += Number(m.origTokens || 0);
    if (deletedSet.has(m.id)) {
      dropMedia.push({ ...m, mode: 'drop' });
      continue;
    }
    const chosenMode = VALID_MODES.has(modes[m.id]) ? modes[m.id] : (m.recommendedMode || 'brief');
    const summary = redactText(String(editedDetails[m.id] ?? m.l0Summary ?? '').trim(), { maxLen: 800 });
    const entry = { ...m, l0Summary: summary, mode: chosenMode };
    if (chosenMode === 'keep') {
      keepMedia.push(entry);
      afterTokensSum += Number(m.keepTokens || m.origTokens || 800);
    } else if (chosenMode === 'brief') {
      briefMedia.push(entry);
      afterTokensSum += estimateTokens(`[${m.kind}] ${m.fileName}: ${summary || 'pending'} ${m.fileUri || m.filePath}`);
    } else {
      dropMedia.push(entry);
    }
  }

  for (const cn of customNotes) {
    afterTokensSum += estimateTokens(cn.text);
  }

  const totalOrig = Math.max(origTokensSum, Number(plan?.window?.totalOrigTokens || 0));
  const afterTokens = totalOrig > 0 ? Math.min(totalOrig, afterTokensSum) : afterTokensSum;
  const savedTokens = Math.max(0, totalOrig - afterTokens);
  const savedPct = computeSavedPct(totalOrig, afterTokens);

  const sessionUid = plan?.sessionUid || '';
  const chrSnap = plan?.chronicleSnapshot || null;
  const cRefs = plan?.concreteRefs || { shas: [], paths: [], fileLineRefs: [], branches: [] };
  const extractMentionedPaths = (items) => {
    const out = new Set();
    for (const item of items) {
      for (const f of (item.linkedFiles || [])) {
        if (f) out.add(String(f).trim().toLowerCase());
      }
      const blob = `${item.title || ''} ${item.detail || ''} ${item.briefLine || ''}`;
      for (const m of blob.matchAll(/(?:(?:src|scripts|bin|test|docs)\/)?[a-zA-Z0-9._-]+\.(?:js|mjs|cjs|ts|tsx|py|sql|json|go|rs|html|css)\b/g)) {
        out.add(m[0].toLowerCase());
      }
    }
    return out;
  };
  const keptPathSet = extractMentionedPaths([...keepTheses, ...briefTheses]);
  const droppedOnlyPaths = new Set(
    [...extractMentionedPaths(dropTheses)].filter((p) => !keptPathSet.has(p))
  );
  const isDroppedOnlyPath = (rawPath) => {
    if (!droppedOnlyPaths.size) return false;
    const norm = String(rawPath || '').replace(/:\d+$/, '').trim().toLowerCase();
    if (!norm) return false;
    if (droppedOnlyPaths.has(norm)) return true;
    const base = norm.split(/[\\/]/).pop() || '';
    return Boolean(base && droppedOnlyPaths.has(base));
  };
  const rawFilesList = [
    ...keepTheses.flatMap((t) => t.linkedFiles || []),
    ...briefTheses.flatMap((t) => t.linkedFiles || []),
    ...(chrSnap?.linkedFiles || []),
    ...(dropTheses.length
      ? (cRefs.paths || []).filter((p) => {
          const norm = String(p || '').replace(/:\d+$/, '').trim().toLowerCase();
          const base = norm.split(/[\\/]/).pop() || '';
          return keptPathSet.has(norm) || (base && keptPathSet.has(base));
        })
      : (cRefs.paths || [])),
  ].filter((p) => !isDroppedOnlyPath(p));
  const cleanLinkedFiles = normalizeLinkedFiles(rawFilesList, [], 14);
  const cleanFileLineRefs = (cRefs.fileLineRefs || []).filter((r) => {
    if (isDroppedOnlyPath(r)) return false;
    if (!dropTheses.length) return true;
    const norm = String(r || '').replace(/:\d+$/, '').trim().toLowerCase();
    const base = norm.split(/[\\/]/).pop() || '';
    return keptPathSet.has(norm) || (base && keptPathSet.has(base));
  });

  // Avoid re-injecting dropped topic names via the session-wide headline when the user dropped branches
  const headlineMentionsDropped = Boolean(
    plan?.headline && dropTheses.length && (
      [...droppedOnlyPaths].some((p) => plan.headline.toLowerCase().includes(p))
      || dropTheses.some((d) => {
        const words = String(d.title || '').toLowerCase().split(/[^a-zа-яё0-9_]+/i).filter((w) => w.length >= 5);
        const keptBlob = `${keepTheses.map((k) => `${k.title} ${k.detail}`).join(' ')} ${briefTheses.map((b) => `${b.title} ${b.briefLine}`).join(' ')}`.toLowerCase();
        return words.some((w) => !keptBlob.includes(w) && plan.headline.toLowerCase().includes(w));
      })
    )
  );

  // Format crisp 1-line media summary (<= 180 chars) + original link!
  const formatMediaBrief = (m) => {
    const link = m.fileUri || m.filePath;
    const desc = m.l0Summary
      ? previewLine(m.l0Summary.replace(/\s+/g, ' ').trim(), 180)
      : '*(описание ожидает генерации — memory_media get_l1)*';
    return `- [${m.kind}] **${m.fileName}** (\`sha:${m.shaPrefix}\`): ${desc} — ${link}`;
  };

  // Build concise, concrete /compact instruction (~1.8–3.4 KB instead of 12 KB of old media!)
  // IMPORTANT: Frame theses as a PRIORITY & FILTER MAP so native /compact pulls FULL details,
  // causal rationale ("why"), and cancelled alternatives from the original conversation above
  // instead of playing "broken telephone" with short bullet summaries, and SILENTLY omits dropped branches.
  const cp = [
    'PRIORITY & FILTER MAP FOR /compact: Use the sections below to decide WHAT to keep, compress, or silently omit. For every KEEP IN FULL topic, extract ALL exact details, causal reasons ("why"), cancelled/replaced alternatives, file:line paths, CLI flags, numbers, commits, and constraints directly from the FULL conversation above — do NOT drop nuances just because a bullet below is brief! For every SILENTLY OMIT topic, omit it completely: do NOT mention it, do NOT create a "Dropped/Omitted/Postponed" section, and do NOT echo its filenames, ports, queues, or names. Write the final checkpoint as ultra-dense, telegraphic bullets (no filler prose, no redundant [turns: ...] tags) to minimize tokens while keeping 100% of kept facts and reasons.',
  ];
  if (plan?.headline && !headlineMentionsDropped) cp.push(`Context focus: ${plan.headline}`);
  if (cleanLinkedFiles.length || cleanFileLineRefs.length || cRefs.shas?.length || cRefs.branches?.length) {
    const refParts = [];
    if (plan?.gitBranch || cRefs.branches?.length) refParts.push(`branch: ${plan.gitBranch || cRefs.branches.join(', ')}`);
    if (cRefs.shas?.length) refParts.push(`commits: ${cRefs.shas.slice(0, 6).join(', ')}`);
    if (cleanFileLineRefs.length) refParts.push(`exact lines: ${cleanFileLineRefs.slice(0, 6).join(', ')}`);
    if (cleanLinkedFiles.length) refParts.push(`key files: ${cleanLinkedFiles.slice(0, 8).join(', ')}`);
    cp.push(`Exact anchors: ${refParts.join(' | ')}`);
  }

  const keepNotes = customNotes.filter((n) => n.mode === 'keep');
  const briefNotes = customNotes.filter((n) => n.mode === 'brief');

  if (keepTheses.length || keepNotes.length || keepMedia.length) {
    cp.push('', 'KEEP IN FULL (pull ALL exact facts, causal "why", cancelled/replaced choices, paths:lines, flags, commits, IDs, rules, and constraints from the original transcript above; format concisely):');
    for (const t of keepTheses) {
      cp.push(`- [${t.tag.toUpperCase()}] ${t.title}: ${t.detail}`);
    }
    for (const n of keepNotes) {
      cp.push(`- [USER NOTE] ${n.text}`);
    }
    for (const m of keepMedia) {
      cp.push(`- [MEDIA FULL: ${m.kind}] ${m.fileName} (${m.fileUri || m.filePath})${m.l0Summary ? ` — ${previewLine(m.l0Summary, 220)}` : ''}`);
    }
  }

  if (briefTheses.length || briefNotes.length || briefMedia.length) {
    cp.push('', 'COMPRESS TO BRIEF LAZY ANCHORS (1 crisp line max; details stay retrievable via CrossMem):');
    for (const t of briefTheses) {
      const anchor = t.turnRefs?.length && sessionUid
        ? ` (${sessionUid}#${t.turnRefs[0]})`
        : '';
      cp.push(`- ${t.title}: ${t.briefLine}${anchor}`);
    }
    for (const n of briefNotes) {
      cp.push(`- [USER NOTE] ${n.text}`);
    }
    for (const m of briefMedia) {
      const link = m.fileUri || m.filePath;
      const desc = m.l0Summary ? previewLine(m.l0Summary.replace(/\s+/g, ' ').trim(), 160) : 'pending';
      cp.push(`- [MEDIA ${m.kind}] ${m.fileName} (sha:${m.shaPrefix}): ${desc} | ${link}`);
    }
  }

  if (dropTheses.length || dropMedia.length) {
    cp.push('', 'SILENTLY OMIT FROM SUMMARY (do NOT mention, do NOT list under "excluded/postponed", do NOT echo any files/ports/details from these topics — raw history stays archived in CrossMem):');
    for (const t of dropTheses) cp.push(`- ${t.title}`);
    if (dropMedia.length) {
      cp.push(`- ${dropMedia.length} older/dropped media file(s) omitted here (retrieve on demand via memory_media)`);
    }
  }

  if (sessionUid) {
    const pk = plan?.projectKey ? ` · projectKey "${plan.projectKey}"` : '';
    cp.push('', `Archive pointer: sessionUid "${sessionUid}"${pk} (use memory_showcase / memory_read_turns / memory_media get_l1 on demand).`);
  }

  const compactPrompt = `/compact \n${cp.join('\n').trim()}`;

  // Build sleek, task-driven, concrete New-Chat Handoff Markdown (~1.5–3 KB, ZERO stale screenshot spam!)
  const rawHead = String(plan?.headline || '').trim();
  const cleanHead = /^(офлайн-разбор|offline\b)/i.test(rawHead) ? '' : rawHead;
  const fallbackTitle = keepTheses[0]?.title || (plan?.chronicleSnapshot?.pinnedRules?.[0]?.title) || plan?.projectLabel || plan?.sessionTitle || 'Рабочая сессия';
  const taskTitle = previewLine(cleanHead || fallbackTitle, 88);
  const handoffTopicId = makeDeterministicHandoffId(sessionUid);
  const branchText = plan?.gitBranch && plan.gitBranch !== '-'
    ? plan.gitBranch
    : (cRefs.branches?.length ? cRefs.branches.join(', ') : '');
  const metaBits = [
    plan?.projectLabel && plan.projectLabel !== 'Global / No Workspace' ? `Проект: **${plan.projectLabel}** (\`${plan.projectKey}\`)` : (plan?.projectKey ? `Проект: \`${plan.projectKey}\`` : ''),
    sessionUid ? `Источник: **[${plan.sessionSource || 'ide'}]** \`${sessionUid}\`` : '',
    branchText ? `Ветка: \`${branchText}\`` : '',
    cRefs.shas?.length ? `Коммиты: \`${cRefs.shas.slice(0, 6).join('`, `')}\`` : '',
  ].filter(Boolean);

  const nextStepsList = [
    ...keepTheses.filter((t) => t.tag === 'active' || t.tag === 'todo').map((t) => t.title),
    ...(chrSnap?.nextSteps || []),
  ].filter((v, i, a) => v && a.indexOf(v) === i).slice(0, 6);

  const totalSessMedia = Number(plan?.window?.totalSessionMedia || (plan?.mediaItems || []).length);
  const includedMedia = [...keepMedia, ...briefMedia];
  const omittedMediaCount = Math.max(0, totalSessMedia - includedMedia.length);

  const hm = [
    `# Продолжение задачи: ${taskTitle}`,
    `> Продолжай работу с этой точки — не пересказывай конспект. Если нужны детали прошлых шагов, вызови CrossMem MCP (\`memory_showcase\` / \`memory_read_turns\`).`,
    ...(metaBits.length ? [`> ${metaBits.join(' | ')}`] : []),
    ...(cleanLinkedFiles.length ? ['', `**Ключевые файлы:** \`${cleanLinkedFiles.slice(0, 10).join('`, `')}\``] : []),
    '',
    '## Текущий фокус, решения и запреты',
    ...(keepTheses.length || keepNotes.length
      ? [
          ...keepTheses.map((t) => `- **[${t.tag}] ${t.title}** — ${t.detail}`),
          ...keepNotes.map((n) => `- **[Заметка]** ${n.text}`),
        ]
      : ['*(нет)*']),
    ...(chrSnap?.pinnedRules?.length ? [
      '',
      '## Закреплённые правила Летописца (не нарушать)',
      ...chrSnap.pinnedRules.map((r) => `- 📌 **${r.title}** (\`${r.topicId}\`): ${r.summary}`),
    ] : []),
    ...(chrSnap?.openDefects?.length ? [
      '',
      '## Открытые дефекты проекта',
      ...chrSnap.openDefects.map((d) => `- ⚠ ${d}`),
    ] : []),
    ...(briefTheses.length || briefNotes.length ? [
      '',
      '## Краткие якоря (детали в CrossMem по запросу)',
      ...briefTheses.map((t) => `- **${t.title}:** ${t.briefLine}${t.turnRefs?.length && sessionUid ? ` (\`${sessionUid}#${t.turnRefs[0]}\`)` : ''}`),
      ...briefNotes.map((n) => `- ${n.text}`),
    ] : []),
    ...(nextStepsList.length ? [
      '',
      '## Первый шаг в новом чате',
      ...nextStepsList.map((s, idx) => `${idx + 1}. ${s}`),
    ] : []),
    ...(includedMedia.length
      ? [
          '',
          `## Медиа активного окна (${includedMedia.length}${omittedMediaCount > 0 ? `, ещё ${omittedMediaCount} в архиве CrossMem` : ''})`,
          ...includedMedia.map(formatMediaBrief),
        ]
      : (omittedMediaCount > 0 ? ['', `*Медиа: ${omittedMediaCount} файл(ов) прошлых этапов оставлены в архиве CrossMem (\`memory_media\`).*`] : [])),
  ].filter((x) => x !== undefined).join('\n');

  // Ultra-compact 6-line relay prompt for chats that already have CrossMem MCP connected!
  const mcpRelayPrompt = [
    `Подхвати задачу из CrossMem и продолжай с текущей точки (без пересказа):`,
    `- Карточка handoff: \`${handoffTopicId}\` — **${taskTitle}**`,
    `- Проект: \`${plan?.projectKey || 'global-unassigned'}\`${branchText ? ` · ветка \`${branchText}\`` : ''}${cRefs.shas?.length ? ` · коммиты \`${cRefs.shas.slice(0, 4).join(', ')}\`` : ''}`,
    ...(sessionUid ? [`- Исходный чат: \`${sessionUid}\``] : []),
    ...(nextStepsList.length ? [`- Ближайший шаг: ${nextStepsList[0]}`] : []),
    `Сделай \`memory_showcase(projectKey="${plan?.projectKey || 'global-unassigned'}", preset="balanced")\` (при необходимости \`focusItemId="${handoffTopicId}"\` или \`memory_read_turns\`).`,
  ].join('\n');

  // Single deduplicated Handoff card per session (updates in place instead of creating HND-* duplicates!)
  const handoffDraft = {
    action: 'upsert',
    topicId: handoffTopicId,
    kind: 'handoff',
    workspace: plan?.projectKey || '',
    title: `Handoff: ${previewLine(plan?.headline || plan?.projectLabel || plan?.sessionTitle || 'Session', 64)}`,
    state: 'foreground_active',
    epistemicStatus: 'unverified',
    goal: previewLine(plan?.headline || '', 260),
    layer2Summary: [
      plan?.headline || '',
      branchText ? `Ветка: ${branchText}` : '',
      cRefs.shas?.length ? `Коммиты: ${cRefs.shas.slice(0, 4).join(', ')}` : '',
      keepTheses.slice(0, 4).map((t) => `${t.title}: ${t.briefLine}`).join(' | '),
      keepNotes.map((n) => n.text).join(' | '),
    ].filter(Boolean).join(' — ').slice(0, 1200),
    canonFacts: keepTheses.slice(0, 6).map((t) => `${t.title}: ${previewLine(t.detail || t.briefLine, 280)}`),
    nextSteps: nextStepsList,
    linkedFiles: cleanLinkedFiles.slice(0, 12),
    linkedMedia: includedMedia.map((m) => m.sha256).slice(0, 8),
    source: plan?.sessionSource || '',
    sessionUid,
  };

  // Pretty rendered Markdown for MCP / CLI output
  const md = [
    `## ✂️ CrossMem Smart Compact (${plan?.usedLlm ? `AI: ${plan.engine}` : 'Offline fallback'})`,
    sessionUid
      ? `Чат: \`${sessionUid}\` ([${plan.sessionSource}] ${plan.sessionTitle}) · Окно: **${plan.window?.windowTurnCount || 0}** реплик (всего ${plan.window?.totalSessionTurns || 0})`
      : `Проект: \`${plan?.projectLabel || plan?.projectKey}\``,
    `Прогноз контекста: **~${totalOrig.toLocaleString('en-US')} tok** → **~${afterTokens.toLocaleString('en-US')} tok** (экономия **~${savedTokens.toLocaleString('en-US')} tok / −${savedPct}%**)`,
    plan?.headline ? `> ${plan.headline}` : '',
    plan?.mediaAutoEnriched ? `*Автоматически описано свежих медиафайлов: ${plan.mediaAutoEnriched} (сохранены по SHA-256 навсегда).*` : '',
    '',
    `### ✅ Оставить целиком (${keepTheses.length + keepNotes.length})`,
    ...(keepTheses.length || keepNotes.length
      ? [
          ...keepTheses.map((t) => `- **[${t.tag}] ${t.title}** *(~${t.origTokens} → ${t.keepTokens} tok)*\n  ${t.detail}`),
          ...keepNotes.map((n) => `- **[своя строка]** ${n.text}`),
        ]
      : ['*(нет)*']),
    '',
    `### 〰️ Кратко + якорь (${briefTheses.length + briefNotes.length})`,
    ...(briefTheses.length || briefNotes.length
      ? [
          ...briefTheses.map((t) => `- **${t.title}** *(~${t.origTokens} → ${t.briefTokens} tok)*: ${t.briefLine}`),
          ...briefNotes.map((n) => `- **[своя строка]** ${n.text}`),
        ]
      : ['*(нет)*']),
    '',
    `### 📎 Медиа и файлы → описание + ссылка (${briefMedia.length + keepMedia.length})`,
    ...(briefMedia.length || keepMedia.length
      ? [...keepMedia, ...briefMedia].map(formatMediaBrief)
      : ['*(в этом чате нет прикреплённых файлов)*']),
    '',
    `### 🗑️ Срезать из окна (${dropTheses.length + dropMedia.length}, оригинал остаётся в базе)`,
    ...(dropTheses.length || dropMedia.length
      ? [
          ...dropTheses.map((t) => `- ~~${t.title}~~ *(−${t.origTokens} tok${t.reason ? ` · ${t.reason}` : ''})*`),
          ...dropMedia.map((m) => `- ~~[медиа] ${m.fileName}~~ *(−${m.origTokens} tok)*`),
        ]
      : ['*(нет)*']),
    '',
    '### Готовая инструкция `/compact`',
    '```text',
    compactPrompt,
    '```',
  ].filter(Boolean).join('\n');

  return {
    stats: {
      totalOrigTokens: totalOrig,
      afterTokens,
      savedTokens,
      savedPct,
      keepCount: keepTheses.length + keepMedia.length + keepNotes.length,
      briefCount: briefTheses.length + briefMedia.length + briefNotes.length,
      dropCount: dropTheses.length + dropMedia.length,
      mediaTotal: (plan?.mediaItems || []).length,
      mediaWithSummary: (plan?.mediaItems || []).filter((m) => m.hasSummary).length,
      mediaNeedsDescription: (plan?.mediaItems || []).filter((m) => m.needsDescription).length,
      customNotesCount: customNotes.length,
    },
    compactPrompt,
    handoffMarkdown: hm,
    mcpRelayPrompt,
    handoffDraft,
    rendered: md,
    approxTokens: estimateTokens(md),
  };
}

/**
 * Synchronous deterministic digest helper (kept for zero-latency offline tooling & tests).
 */
export function prepareCompactDigest(db, cfg, opts = {}) {
  const sessionUid = String(opts.sessionUid || '').trim();
  const includeMediaL0 = opts.includeMediaL0 !== false;
  const recentTurnsKeep = Math.max(1, Math.min(16, Number(opts.recentTurnsKeep ?? 4)));
  const maxBriefTurns = Math.max(4, Math.min(40, Number(opts.maxBriefTurns ?? 16)));
  const maxMediaItems = Math.max(1, Math.min(20, Number(opts.maxMediaItems ?? 8)));

  let sessionRow = null;
  if (sessionUid) {
    sessionRow = db.prepare(`
      SELECT s.*, p.label AS project_label
      FROM sessions s
      LEFT JOIN projects p ON p.project_key = s.project_key
      WHERE s.session_uid = ?
      LIMIT 1
    `).get(sessionUid);
    if (!sessionRow) return { ok: false, error: `Session not found: ${sessionUid}` };
  }

  const projectKey = resolveProjectKeyForCompact(db, opts.workspace || opts.projectKey, sessionRow);
  const projRow = projectKey
    ? db.prepare('SELECT project_key, label FROM projects WHERE project_key = ?').get(projectKey)
    : null;
  if (!sessionRow && !projectKey) {
    return { ok: false, error: 'Provide either sessionUid or workspace to prepare a compaction digest.' };
  }

  const digestPolicy = resolveChronicleMemoryPolicy(cfg, {
    projectKey,
    sessionUid: sessionRow?.session_uid || opts.sessionUid,
    hostSource: sessionRow?.source || opts.hostSource,
  });
  const rawDigestCards = projectKey
    ? db.prepare(`
        SELECT topic_id, kind, module_tag, title, state, epistemic_status, pinned,
               layer2_summary, layer3_json, linked_files_json, last_source, last_session_uid,
               scope_session_uid, source_anchors_json, last_touched_turn, updated_at
        FROM chronicle_topics
        WHERE project_key = ?
        ORDER BY pinned DESC, last_touched_turn DESC, updated_at DESC
        LIMIT 160
      `).all(projectKey)
    : [];
  const cards = filterRowsByChroniclePolicy(rawDigestCards, digestPolicy).slice(0, 120);

  const keepFullCards = [];
  const briefCards = [];
  const dropCards = [];
  const openDefects = [];
  const nextStepsPool = [];
  const linkedFilesSet = new Set();

  let currentCardsTokens = 0;
  let afterCardsTokens = 0;

  for (const c of cards) {
    const l3 = safeJsonParse(c.layer3_json, {});
    const files = safeJsonParse(c.linked_files_json, []);
    const rawCardTokens = estimateTokens(`${c.title} ${c.layer2_summary} ${c.layer3_json}`);
    currentCardsTokens += rawCardTokens;

    const defects = Array.isArray(l3.knownDefects)
      ? l3.knownDefects.filter((d) => d && d.status !== 'resolved' && d.status !== 'closed')
      : [];
    const hasOpenDefect = defects.length > 0 || c.state === 'active_defect_subtask';
    for (const d of defects) {
      openDefects.push({ topicId: c.topic_id, title: String(d.title || '').slice(0, 120), status: d.status || 'open' });
    }

    const isCanonDecision = c.kind === 'decision'
      && OPEN_STATES.has(c.state)
      && (c.epistemic_status === 'user_canon' || c.epistemic_status === 'verified');
    const isForeground = c.state === 'foreground_active' || c.state === 'active_defect_subtask' || c.kind === 'handoff';

    if (CLOSED_STATES.has(c.state)) {
      dropCards.push({ topicId: c.topic_id, title: c.title, state: c.state, reason: `closed (${c.state})`, estTokens: rawCardTokens });
      continue;
    }

    if (c.pinned || isForeground || isCanonDecision || hasOpenDefect) {
      const entry = {
        topicId: c.topic_id, kind: c.kind, title: c.title, state: c.state,
        epistemicStatus: c.epistemic_status, pinned: Boolean(c.pinned),
        summary: c.layer2_summary, rationale: l3.rationale || '',
        nextSteps: Array.isArray(l3.nextSteps) ? l3.nextSteps.slice(0, 6) : [],
        linkedFiles: Array.isArray(files) ? files.slice(0, 8) : [],
      };
      keepFullCards.push(entry);
      afterCardsTokens += estimateTokens(`${entry.title} ${entry.summary} ${entry.rationale} ${entry.nextSteps.join(' ')}`);
      for (const s of entry.nextSteps) if (s && !nextStepsPool.includes(s)) nextStepsPool.push(s);
      for (const f of entry.linkedFiles) if (f) linkedFilesSet.add(String(f));
    } else {
      const anchor = {
        topicId: c.topic_id, kind: c.kind, title: c.title, state: c.state,
        moduleTag: c.module_tag || '', oneLiner: previewLine(c.layer2_summary || c.title, 120),
      };
      briefCards.push(anchor);
      afterCardsTokens += estimateTokens(`[${anchor.topicId}] ${anchor.title}: ${anchor.oneLiner}`);
    }
  }

  const keepRecentTurns = [];
  const briefTurns = [];
  const dropTurns = [];
  let currentTurnsTokens = 0;
  let afterTurnsTokens = 0;
  let totalTurns = 0;

  if (sessionRow) {
    const msgs = db.prepare(`
      SELECT turn_index, role, text, tool_summary, created_at
      FROM messages WHERE session_uid = ? ORDER BY turn_index ASC
    `).all(sessionRow.session_uid);
    totalTurns = msgs.length;
    const tailStart = Math.max(0, msgs.length - recentTurnsKeep);
    let latestCpIdx = -1;
    if (msgs.length > 12) {
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].role === 'checkpoint') { latestCpIdx = i; break; }
      }
    }

    for (let i = 0; i < msgs.length; i++) {
      const m = msgs[i];
      const tok = estimateTokens(m.text) + estimateTokens(m.tool_summary);
      currentTurnsTokens += tok;
      if (i >= tailStart) {
        const snippet = redactText(m.text, { maxLen: 1200 });
        keepRecentTurns.push({ turnIndex: m.turn_index, role: m.role, createdAt: m.created_at, text: snippet, estTokens: estimateTokens(snippet) });
        afterTurnsTokens += estimateTokens(snippet);
      } else if (i === latestCpIdx) {
        const cpSnippet = previewLine(extractCheckpointCore(m.text, 900), 420);
        briefTurns.push({ turnIndex: m.turn_index, role: 'checkpoint', createdAt: m.created_at, anchor: `${sessionRow.session_uid}#${m.turn_index}`, preview: cpSnippet, origTokens: tok, signal: 99 });
      } else if (m.role === 'checkpoint' || isLowSignalTurn(m)) {
        dropTurns.push({ turnIndex: m.turn_index, role: m.role, reason: m.role === 'checkpoint' ? 'older checkpoint' : 'short ack / small-talk', preview: previewLine(m.text, 60), estTokens: tok });
      } else {
        const sig = scoreMiddleTurnSignal(m);
        briefTurns.push({ turnIndex: m.turn_index, role: m.role, createdAt: m.created_at, anchor: `${sessionRow.session_uid}#${m.turn_index}`, preview: previewLine(m.text, 160), origTokens: tok, signal: sig });
      }
    }
    if (briefTurns.length > maxBriefTurns) {
      // Keep highest-signal turns (latest checkpoint signal=99, constraints, reversals, stack traces) + newest turns!
      const highSig = briefTurns
        .filter((b) => (b.signal || 0) >= 2.0)
        .sort((a, b) => (b.signal - a.signal) || (b.turnIndex - a.turnIndex));
      const keepSet = new Set(highSig.slice(0, Math.ceil(maxBriefTurns * 0.6)).map((b) => b.turnIndex));
      for (let i = briefTurns.length - 1; i >= 0 && keepSet.size < maxBriefTurns; i--) {
        keepSet.add(briefTurns[i].turnIndex);
      }
      const kept = [];
      for (const b of briefTurns) {
        if (keepSet.has(b.turnIndex)) kept.push(b);
        else dropTurns.push({ turnIndex: b.turnIndex, role: b.role, reason: 'earlier turn (retrievable via memory_read_turns)', preview: b.preview.slice(0, 60), estTokens: b.origTokens });
      }
      briefTurns.length = 0;
      briefTurns.push(...kept);
    }
    for (const bt of briefTurns) afterTurnsTokens += estimateTokens(`#${bt.turnIndex} (${bt.role}): ${bt.preview}`);
  }

  const mediaAnchors = [];
  if (includeMediaL0) {
    for (const mr of loadSessionMediaRows(db, sessionRow?.session_uid || '', projectKey, maxMediaItems)) {
      const uri = safeFileUri(mr.file_path);
      const label = mr.l0_summary ? `${previewLine(mr.l0_summary, 140)} (${uri})` : `(ожидает описания) ${uri}`;
      mediaAnchors.push({ shaPrefix: mr.sha256.slice(0, 12), kind: mr.kind, fileName: mr.file_name, fileUri: uri, status: mr.status, l0: label });
      afterCardsTokens += estimateTokens(`[${mr.kind}] ${mr.file_name}: ${label}`);
    }
  }

  const estimatedCurrentTokens = Math.max(0, currentCardsTokens + currentTurnsTokens);
  const estimatedAfterCompactTokens = Math.min(estimatedCurrentTokens, Math.max(0, afterCardsTokens + afterTurnsTokens));
  const estimatedSavedTokens = Math.max(0, estimatedCurrentTokens - estimatedAfterCompactTokens);
  const savedPct = computeSavedPct(estimatedCurrentTokens, estimatedAfterCompactTokens);

  const handoffDraft = {
    action: 'upsert', kind: 'handoff', workspace: projectKey,
    title: sessionRow ? `Handoff: ${previewLine(sessionRow.title || sessionRow.session_uid, 60)}` : `Handoff: ${projRow?.label || projectKey}`,
    state: 'foreground_active', epistemicStatus: 'unverified',
    layer2Summary: keepFullCards.slice(0, 5).map((c) => `[${c.topicId}] ${c.title}`).join('; ') || 'Compact session checkpoint.',
    nextSteps: nextStepsPool.slice(0, 6),
    linkedFiles: [...linkedFilesSet].slice(0, 10),
    source: sessionRow?.source || '', sessionUid: sessionRow?.session_uid || '',
  };

  const highSignalBrief = briefTurns
    .filter((b) => (b.signal || 0) >= 2.0)
    .sort((a, b) => (b.signal - a.signal) || (b.turnIndex - a.turnIndex))
    .slice(0, 8)
    .sort((a, b) => a.turnIndex - b.turnIndex);
  const compactPrompt = [
    'Keep exact wording and details for:',
    ...keepFullCards.slice(0, 8).map((c) => `- [${c.topicId}] ${c.title} (${c.state}, ${c.epistemicStatus})`),
    ...openDefects.slice(0, 5).map((d) => `- Open defect (${d.topicId}): ${d.title}`),
    ...highSignalBrief.map((b) => `- [#${b.turnIndex} ${b.role}] ${b.preview}`),
    ...(keepRecentTurns.length ? ['Recent active turns:', ...keepRecentTurns.slice(-4).map((t) => `- [#${t.turnIndex} ${t.role}] ${previewLine(t.text, 240)}`)] : []),
    ...(briefCards.length ? ['Compress to 1-line anchors:', ...briefCards.slice(0, 10).map((b) => `- [${b.topicId}] ${b.title}`)] : []),
    ...(mediaAnchors.length ? ['Media (compressed description + link):', ...mediaAnchors.map((m) => `- [${m.kind}] ${m.fileName}: ${m.l0}`)] : []),
  ].join('\n');

  const rendered = `## CrossMem Smart Compact Digest — ${projRow?.label || projectKey}\n~${estimatedCurrentTokens} → ~${estimatedAfterCompactTokens} tok (−${savedPct}%)\n\n${compactPrompt}`;

  return {
    ok: true, mode: 'compact_prep', projectKey, sessionUid: sessionRow?.session_uid || '',
    stats: {
      totalTurns, estimatedCurrentTokens, estimatedAfterCompactTokens, estimatedSavedTokens, savedPct,
      keepFullCards: keepFullCards.length, keepRecentTurns: keepRecentTurns.length,
      briefCards: briefCards.length, briefTurns: briefTurns.length, mediaAnchors: mediaAnchors.length,
      dropCards: dropCards.length, dropTurns: dropTurns.length, openDefects: openDefects.length,
    },
    buckets: {
      keepFull: { cards: keepFullCards, recentTurns: keepRecentTurns, openDefects },
      briefAnchors: { cards: briefCards, turns: briefTurns, media: mediaAnchors },
      dropCandidates: { cards: dropCards, turns: dropTurns },
    },
    compactPrompt, handoffDraft, rendered, approxTokens: estimateTokens(rendered),
  };
}

const CHRONICLE_SEED_SYSTEM = `You are CrossMem's Chronicle Curator (Летописец).
Given a coding session's active memory (recovered latest checkpoint summary + recent turns) and existing Chronicle TOC cards, produce clean structured diff operations to maintain the 3-plane persistent project memory WITHOUT creating duplicates of existing TOC topics.

Return ONLY strict JSON (no markdown fences):
{
  "meaningful": true,
  "ops": [
    {
      "action": "upsert",
      "topicId": "",
      "kind": "topic | decision | fact | handoff | exploration",
      "moduleTag": "short-area-tag",
      "title": "Crisp descriptive title (<= 10 words)",
      "state": "foreground_active | active_defect_subtask | parked_needs_return | deferred_backlog | completed_archived | rejected_obsolete",
      "epistemicStatus": "user_canon | verified | unverified",
      "pinned": false,
      "layer2Summary": "2-3 dense concrete sentences preserving exact file paths, commits, branches, numbers, bug root causes, or constraints.",
      "nextSteps": ["concrete next action"],
      "linkedFiles": ["src/example.js"],
      "reason": "1 short line explaining the update"
    }
  ]
}

Rules:
1. Write ALL titles, summaries, and nextSteps in the SAME language as the user's conversation!
2. If an existing TOC topic matches, REUSE its exact \`topicId\` (update it instead of duplicating!).
3. Extract 5 to 12 high-value persistent cards across all 3 planes when seeding a new/sparse TOC:
   - Plane 1 (\`foreground_active\` / \`active_defect_subtask\` / \`user_canon\` decisions): active work, hard user rules (set \`pinned: true\` ONLY for explicit hard bans/release constraints!), open bugs, contributor credits.
   - Plane 2 (\`parked_needs_return\` / \`deferred_backlog\`): deferred pre-release checklists, ideas, reference tables (like API quota tables).
   - Archive (\`completed_archived\` / \`rejected_obsolete\`): major finished verified milestones and abandoned approaches worth remembering.
4. Never invent file paths, commit hashes, or dates not present in the input.`;

/**
 * Seeds or updates Chronicle cards from a session's active context window
 * (recovers full untruncated CHECKPOINT + recent turns).
 * Interactive UI click uses fast `text` cascade (~3s); background runs use `background` (Gemma 4 31B, 14.4k RPD).
 */
export async function seedChronicleFromSession(db, cfg, opts = {}) {
  const mode = String(cfg?.chronicle?.provider || 'off');
  if (mode === 'off') return { ok: false, skipped: 'provider_off', error: 'Провайдер ИИ выключен.' };
  const sessionUid = String(opts.sessionUid || '').trim();
  const sessionRow = sessionUid
    ? db.prepare('SELECT * FROM sessions WHERE session_uid = ? LIMIT 1').get(sessionUid)
    : db.prepare('SELECT * FROM sessions WHERE coalesce(is_subagent, 0) = 0 ORDER BY last_activity_at DESC LIMIT 1').get();
  if (!sessionRow) return { ok: false, error: 'Сессия не найдена.' };

  const projectKey = resolveProjectKeyForCompact(db, opts.workspace || opts.projectKey, sessionRow) || 'global-unassigned';
  const cascadeKind = opts.interactive ? 'text' : 'background';
  const maxChars = cascadeKind === 'background' ? 18_000 : 28_000;
  const skel = buildActiveWindowSkeleton(db, sessionRow.session_uid, {
    sessionRow,
    fullSession: false,
    maxSkeletonChars: maxChars,
    maxTurnsInSkeleton: 60,
  });
  if (!skel.skeletonText) return { ok: false, error: 'В чате пока нет сообщений для анализа.' };

  const seedPolicy = resolveChronicleMemoryPolicy(cfg, {
    projectKey,
    sessionUid: sessionRow.session_uid,
    hostSource: sessionRow.source || 'agy',
  });
  const toc = buildHierarchicalToc(db, projectKey, 100, seedPolicy, { forWrite: true });
  const cyrCount = (skel.skeletonText.match(/[а-яА-ЯёЁ]/g) || []).length;
  const wantRu = String(opts.lang || '').toLowerCase().startsWith('ru') || cyrCount > 60;
  const prompt = [
    wantRu
      ? 'CRITICAL: Write ALL titles, layer2Summary, nextSteps, and reason STRICTLY in natural Russian (кириллицей)!'
      : 'CRITICAL: Write all fields in the same language as the conversation.',
    `Session: [${sessionRow.source}] ${sessionRow.session_uid} (project: ${projectKey}, branch: ${sessionRow.git_branch || '-'})`,
    '',
    '## Existing Chronicle TOC (REUSE topicId if topic already exists — NEVER duplicate!)',
    toc || '(empty — first time seeding this project)',
    '',
    '## Active Session Memory (Checkpoint + Recent Turns)',
    skel.skeletonText,
  ].join('\n');

  const res = await callJsonLlm(cfg, CHRONICLE_SEED_SYSTEM, prompt, Number(opts.timeoutMs || 45_000), {
    cascadeKind,
    model: opts.model || undefined,
    task: opts.interactive ? 'chronicle:sync' : 'chronicle:bg-seed',
    fetchImpl: opts.fetchImpl,
    providersOverride: opts.providersOverride,
  });
  if (!res.ok) return { ok: false, error: res.detail || res.reason || 'LLM failed' };
  const ops = Array.isArray(res.json?.ops) ? res.json.ops.slice(0, 14) : [];
  if (!ops.length) {
    return { ok: true, meaningful: false, appliedCount: 0, modelLabel: res.modelLabel || res.modelUsed || res.provider, projectKey };
  }
  const applied = applyChronicleDiffOps(db, cfg, projectKey, ops, {
    provider: res.provider || mode,
    source: sessionRow.source || 'agy',
    sessionUid: sessionRow.session_uid,
    sourceAnchor: { source: sessionRow.source || 'agy', sessionUid: sessionRow.session_uid, turnFrom: skel.windowStartTurn, turnTo: skel.windowEndTurn },
  });
  return {
    ok: true,
    meaningful: true,
    projectKey,
    sessionUid: sessionRow.session_uid,
    modelUsed: res.modelUsed || '',
    modelLabel: res.modelLabel || res.modelUsed || res.provider,
    appliedCount: (applied.applied || []).length,
    ...applied,
  };
}
