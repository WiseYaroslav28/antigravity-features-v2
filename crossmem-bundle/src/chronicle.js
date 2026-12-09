import crypto from 'node:crypto';
import { KNOWN_CHRONICLE_SOURCES, resolveChronicleMemoryPolicy } from './config.js';
import { upsertProject } from './db.js';
import { resolveProjectKey } from './project_key.js';
import { redactText } from './redactor.js';

export const TOPIC_KINDS = Object.freeze(['topic', 'decision', 'fact', 'handoff', 'exploration']);

export const OPEN_STATES = new Set([
  'foreground_active',
  'active_defect_subtask',
  'parked_needs_return',
  'disputed_awaiting_proof',
  'deferred_backlog',
]);

export const CLOSED_STATES = new Set([
  'completed_archived',
  'superseded_archived',
  'frozen',
  'rejected_obsolete',
]);

export const ALL_STATES = Object.freeze([...OPEN_STATES, ...CLOSED_STATES]);

export const EPISTEMIC_STATUSES = Object.freeze([
  'user_canon',
  'verified',
  'unverified',
  'disputed',
  'refuted',
]);

export const LINK_RELATIONS = Object.freeze([
  'subtopic_of',
  'interacts',
  'refines',
  'clarifies',
  'confirms',
  'parks_for_acute',
  'supersedes',
  'contradicts_parallel',
  'cancels',
]);

export const DEFECT_STATUSES = Object.freeze([
  'open',       // OPEN_REQUIRES_RESOLUTION
  'resolved',   // RESOLVED_IN_NEW_VERSION
  'workaround', // WORKAROUND_TEMP_PATCH_APPROVED (requires approvedByOperator)
  'deferred',   // ACCEPTED_DEFERRED_BY_OPERATOR (requires approvedByOperator)
]);

const PRESET_CHAR_BUDGETS = Object.freeze({
  compact: 7200,   // ~2,200 real Cyrillic-aware tokens soft budget for WHOLE lossless L3 bin-packing (hard cap ~3.2k tok)
  balanced: 14000, // ~3,500-5,000 tokens (default — full Plane 1 depth, zero amnesia!)
  deep: 28000,     // ~7,000-10,000 tokens
});

const PROMPT_WRAPPER_TAG_RE = /<\s*(\/?)\s*(SYSTEM_MESSAGE|USER_REQUEST|ADDITIONAL_METADATA|CONTEXT_SUMMARY)\b[^>]*>/gi;

export function sanitizePromptTags(text) {
  const s = String(text || '');
  if (!s || !s.includes('<')) return s;
  return s.replace(PROMPT_WRAPPER_TAG_RE, (_, slash, tag) => `[${slash}${tag}]`);
}

const MAX_FACT_SLOT_CHARS = 400;
const MAX_LINEAGE_CHARS = 220;
const MAX_LATERAL_LINKS = 4;
const MAX_ADOPTED_PROS = 5;
const MAX_ADOPTED_CONS = 3;

const TRANSIENT_FACT_RE = /\b(временно\s+припарков|припаркован|отложен[аоы]?\s+до|рассматрива(ют|ем)ся\s+вариант|на\s+согласовании|temporarily\s+parked|deferred\s+until|considering\s+options|pending\s+decision|tbd)\b/i;
const REAL_FILE_EXT_RE = /\.[a-z0-9]{1,8}$/i;

function estimateTokens(text) {
  const s = String(text || '');
  if (!s) return 0;
  // Realistic BPE estimate: Cyrillic ~1.9 chars/tok, ASCII/code ~3.8 chars/tok, other non-ASCII/emoji ~1.3 chars/tok
  let cyr = 0;
  let ascii = 0;
  let other = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0x0400 && c <= 0x04FF) cyr++;
    else if (c < 128) ascii++;
    else other++;
  }
  return Math.ceil(cyr / 1.9 + ascii / 3.8 + other / 1.3);
}

export function buildCardMaterialHash(c) {
  const card = (c && typeof c === 'object') ? c : {};
  const activeLinks = Array.isArray(card.links)
    ? card.links
        .filter((l) => l && l.relation !== 'supersedes' && l.relation !== 'superseded_by')
        .map((l) => `${l.relation || ''}:${l.topicId || ''}`)
        .sort()
    : [];
  const payload = JSON.stringify({
    k: card.kind || '',
    t: card.title || '',
    s: card.state || '',
    e: card.epistemicStatus || '',
    m: card.moduleTag || '',
    p: card.parentTopicId || '',
    pin: Boolean(card.pinned),
    g: card.layer3?.goal || '',
    l2: card.layer2Summary || '',
    r: card.layer3?.rationale || '',
    f: (card.layer3?.canonFacts || []).map((x) => x?.text || x),
    b: card.layer3?.optionBranches || [],
    d: card.layer3?.knownDefects || [],
    ns: card.layer3?.nextSteps || [],
    sf: card.layer3?.sycophancyFlip || null,
    ln: activeLinks,
    fl: card.linkedFiles || [],
    md: card.linkedMedia || [],
  });
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

function decodeLabelSafe(raw) {
  const s = String(raw || '');
  if (!s.includes('%')) return s;
  try { return decodeURIComponent(s); } catch { return s; }
}

function makeTopicId(kind) {
  const prefix = kind === 'decision' ? 'DEC'
    : kind === 'handoff' ? 'HND'
    : kind === 'fact' ? 'FCT'
    : kind === 'exploration' ? 'EXP'
    : 'TOP';
  return `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export function makeDeterministicHandoffId(sessionUid) {
  const clean = String(sessionUid || '').trim();
  if (!clean) return makeTopicId('handoff');
  const hash = crypto.createHash('sha256').update(clean).digest('hex').slice(0, 8).toUpperCase();
  return `HND-${hash}`;
}

function normalizeTitleL1(title) {
  const clean = sanitizePromptTags(redactText(String(title || '').replace(/\s+/g, ' ').replace(/[.]+$/, '').trim(), { maxLen: 140 }));
  const words = clean.split(' ').filter(Boolean);
  if (words.length <= 14) return clean;
  return words.slice(0, 14).join(' ') + '…';
}

function safeJsonParse(raw, fallback) {
  if (!raw || typeof raw !== 'string') return fallback;
  try { return JSON.parse(raw); } catch { return fallback; }
}

function ensureProject(db, cfg, workspaceOrKey) {
  if (!workspaceOrKey) {
    return upsertProject(db, { projectKey: 'global-unassigned', label: 'Global / No Workspace' }, cfg);
  }
  const direct = db.prepare(
    'SELECT project_key FROM projects WHERE project_key = ? OR LOWER(label) = LOWER(?) LIMIT 1'
  ).get(workspaceOrKey, workspaceOrKey);
  if (direct) return direct.project_key;
  const info = resolveProjectKey(workspaceOrKey, { skipGit: false });
  return upsertProject(db, info, cfg);
}

export function nextProjectTurnSeq(db, projectKey) {
  const row = db.prepare(
    'SELECT COALESCE(MAX(last_touched_turn), 0) AS mx FROM chronicle_topics WHERE project_key = ?'
  ).get(projectKey);
  return Number(row?.mx || 0) + 1;
}

/**
 * Sanitizes `linkedFiles` entries so `[object Object]`, raw URLs, audio timestamps,
 * and duplicate full-vs-relative paths never pollute Chronicle cards.
 */
export function normalizeLinkedFiles(prevList, incomingList, maxCount = 32) {
  const extractStr = (item) => {
    if (!item) return '';
    if (typeof item === 'string') return item.trim();
    if (typeof item === 'object') {
      const candidate = item.path || item.filePath || item.file_path || item.file || item.name || '';
      return typeof candidate === 'string' ? candidate.trim() : '';
    }
    return '';
  };

  const combined = [
    ...(Array.isArray(prevList) ? prevList : []),
    ...(Array.isArray(incomingList) ? incomingList : []),
  ];

  const cleaned = [];
  for (const raw of combined) {
    let s = extractStr(raw);
    if (!s || s === '[object Object]' || s.length > 220) continue;
    if (/^https?:\/\//i.test(s) || /^conversation:\/\//i.test(s)) continue;
    if (/^file:\/\//i.test(s)) {
      s = decodeLabelSafe(s.replace(/^file:\/\/\/?/i, ''));
    }
    s = s.replace(/^\\\\\?\\/, '').replace(/\\/g, '/').replace(/^`+|`+$/g, '').trim();
    // Skip prose notes without slash or valid file extension (e.g. "3-я аудиозапись (00:58-02:05)")
    const hasSlash = s.includes('/');
    const hasExt = REAL_FILE_EXT_RE.test(s.replace(/#L?\d+(-\d+)?$/i, ''));
    if (!hasExt && !(hasSlash && !/\s{2,}/.test(s) && s.split(' ').length <= 3)) continue;
    if (/\(\d{1,2}:\d{2}/.test(s)) continue;
    // Strip trailing #L10-20 line anchor for dedup consistency while keeping clean path
    s = s.replace(/:\d+(?::\d+)?$/, '').replace(/#L?\d+(?:-L?\d+)?$/i, '').replace(/^\.\//, '');
    if (!s || s.length < 2) continue;
    cleaned.push(s);
  }

  // Deduplicate case-insensitively and fold full paths onto matching relative suffixes (prefer relative path!)
  const uniq = [];
  const lowerSet = new Set();
  for (const p of cleaned) {
    const lo = p.toLowerCase();
    if (lowerSet.has(lo)) continue;
    lowerSet.add(lo);
    uniq.push(p);
  }
  const result = [];
  for (const p of uniq) {
    const lo = p.toLowerCase();
    const isAbs = /^[a-z]:\//i.test(p) || p.startsWith('/');
    if (isAbs) {
      const hasRelativeMatch = uniq.some((other) => {
        if (other === p) return false;
        const oLo = other.toLowerCase();
        return !/^[a-z]:\//i.test(other) && !other.startsWith('/') && (lo.endsWith('/' + oLo) || lo === oLo);
      });
      if (hasRelativeMatch) continue;
    }
    result.push(p);
    if (result.length >= maxCount) break;
  }
  return result;
}

/**
 * Formats step list suffix `[шаг #10]` / `[шаги #10, #12]` (M05 v1.29 convention).
 */
export function formatStepSuffix(steps = []) {
  const uniq = [...new Set((steps || []).map((n) => Math.trunc(Number(n))).filter((n) => Number.isFinite(n) && n > 0))].sort((a, b) => a - b);
  if (!uniq.length) return '';
  if (uniq.length === 1) return `[шаг #${uniq[0]}]`;
  return `[шаги #${uniq.slice(-8).join(', #')}]`;
}

function parseInlineStepTags(text) {
  const steps = [];
  const clean = String(text || '').replace(/\[(?:шаги?|шаг\s+чата|шаги\s+чата|steps?|turn)\s*#?([0-9,\s#]+)\]/gi, (_, nums) => {
    for (const m of nums.matchAll(/\d+/g)) {
      const v = Number(m[0]);
      if (Number.isFinite(v) && v > 0) steps.push(v);
    }
    return '';
  }).replace(/\s+/g, ' ').trim();
  return { clean, steps };
}

function parseFactSlotIndex(token, total) {
  if (typeof token === 'number' && Number.isInteger(token)) {
    return token >= 1 && token <= total ? token - 1 : -1;
  }
  const m = String(token || '').trim().match(/^\s*\[?\s*(?:Ф|F|f|ф)?\s*(\d+)\s*\]?\s*$/);
  if (!m) return -1;
  const idx = Number(m[1]) - 1;
  return idx >= 0 && idx < total ? idx : -1;
}

function normalizeFactText(rawText, steps, maxAllowedStep = 0) {
  const { clean, steps: parsed } = parseInlineStepTags(rawText);
  const safeParsed = maxAllowedStep > 0
    ? parsed.filter((n) => n > 0 && n <= maxAllowedStep + 5)
    : parsed;
  const mergedSteps = [...new Set([...(steps || []), ...safeParsed].map((n) => Math.trunc(Number(n))).filter((n) => Number.isFinite(n) && n > 0))].sort((a, b) => a - b);
  const suffix = formatStepSuffix(mergedSteps);
  const maxBody = Math.max(80, MAX_FACT_SLOT_CHARS - (suffix ? suffix.length + 1 : 0));
  const body = sanitizePromptTags(redactText(clean.replace(/^\[\s*(?:Ф|F)\d+\s*\]\s*/i, '').trim(), { maxLen: maxBody }));
  return { text: body, steps: mergedSteps, isTransient: TRANSIENT_FACT_RE.test(body) };
}

/**
 * Normalizes existing or incoming `canonFacts` into clean atomic slots `[F1]..[FN]`.
 * Automatically splits top-level `'; '`-glued facts into separate slots (never truncates tails!).
 */
function splitTopLevelSemicolons(str) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '(' || ch === '[' || ch === '{' || ch === '«') depth++;
    else if ((ch === ')' || ch === ']' || ch === '}' || ch === '»') && depth > 0) depth--;
    else if (depth === 0 && ch === ';' && i + 1 < str.length && /\s/.test(str[i + 1])) {
      const seg = str.slice(start, i).trim();
      if (seg) out.push(seg);
      start = i + 1;
    }
  }
  const tail = str.slice(start).trim();
  if (tail) out.push(tail);
  return out;
}

export function normalizeCanonFacts(rawFacts, fallbackStep = 0) {
  const out = [];
  const seen = new Set();
  const pushOne = (rawText, steps) => {
    const str = String(rawText || '').trim();
    if (!str) return;
    // Split glued TOP-LEVEL multi-facts separated by "; " (never inside parentheses/brackets!)
    const pieces = str.includes('; ') && str.length > 140
      ? splitTopLevelSemicolons(str).filter((x) => x.length >= 12)
      : [str];
    const parts = pieces.length > 1 ? pieces : [str];
    for (const part of parts) {
      const norm = normalizeFactText(part, steps?.length ? steps : (fallbackStep > 0 ? [fallbackStep] : []), fallbackStep);
      if (!norm.text || norm.text.length < 4) continue;
      const sig = norm.text.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').slice(0, 90);
      if (!sig || seen.has(sig)) continue;
      seen.add(sig);
      out.push({ id: `F${out.length + 1}`, text: norm.text, steps: norm.steps, isTransient: norm.isTransient });
    }
  };

  for (const item of (Array.isArray(rawFacts) ? rawFacts : [])) {
    if (!item) continue;
    if (typeof item === 'string') {
      pushOne(item, fallbackStep > 0 ? [fallbackStep] : []);
    } else if (typeof item === 'object') {
      const txt = item.text || item.fact || item.fact_text_ru || item.summary || '';
      const steps = Array.isArray(item.steps) ? item.steps : (item.step ? [item.step] : []);
      pushOne(txt, steps);
    }
  }
  return out;
}

/**
 * Applies M05 v1.29/v1.30 addressable fact operations (`ADD`, `UPDATE`/`MODIFY_FACT`,
 * `MERGE`, `SUPERSEDE`/`SUPERSEDE_FACT`) with automatic step-number union merging
 * and optional cleanup of superseded transient procedural facts.
 */
export function applyFactOperations(existingFacts, operations = [], curStep = 1, opts = {}) {
  const slots = normalizeCanonFacts(existingFacts).map((f) => ({ ...f, tombstoned: false }));
  const replacementNotes = [];
  let changed = false;

  for (const opObj of (Array.isArray(operations) ? operations : [])) {
    if (!opObj || typeof opObj !== 'object') continue;
    const rawOp = String(opObj.op || opObj.action || 'ADD').toUpperCase().trim();
    const rawText = sanitizePromptTags(String(opObj.fact_text_ru || opObj.fact_text || opObj.text || opObj.fact || opObj.new_text || opObj.content || '').trim());
    const targetsRaw = Array.isArray(opObj.target_fact_ids)
      ? opObj.target_fact_ids
      : (Array.isArray(opObj.targetFactIds) ? opObj.targetFactIds : (opObj.targetId ? [opObj.targetId] : []));
    const idxs = [...new Set(targetsRaw.map((t) => parseFactSlotIndex(t, slots.length)).filter((i) => i >= 0 && !slots[i].tombstoned))];

    if (rawOp === 'ADD' || (!idxs.length && rawText && (rawOp === 'UPDATE' || rawOp === 'MODIFY_FACT'))) {
      if (!rawText) continue;
      const added = normalizeCanonFacts([rawText], curStep);
      for (const nf of added) {
        const sig = nf.text.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').slice(0, 90);
        const dup = slots.find((s) => !s.tombstoned && s.text.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').slice(0, 90) === sig);
        if (dup) {
          dup.steps = [...new Set([...dup.steps, curStep])].sort((a, b) => a - b);
        } else {
          slots.push({ ...nf, tombstoned: false });
          changed = true;
        }
      }
      continue;
    }

    if (!idxs.length) continue;
    const first = idxs[0];
    const unionSteps = [...new Set([...idxs.flatMap((i) => slots[i].steps || []), curStep])].sort((a, b) => a - b);

    if (rawOp === 'UPDATE' || rawOp === 'MODIFY_FACT' || rawOp === 'MERGE') {
      if (!rawText) continue;
      const norm = normalizeFactText(rawText, unionSteps, curStep);
      if (!norm.text) continue;
      slots[first] = { id: slots[first].id, text: norm.text, steps: norm.steps, isTransient: norm.isTransient, tombstoned: false };
      for (const extra of idxs.slice(1)) slots[extra].tombstoned = true;
      changed = true;
    } else if (rawOp === 'SUPERSEDE' || rawOp === 'SUPERSEDE_FACT' || rawOp === 'DELETE' || rawOp === 'REMOVE') {
      const oldPreview = slots[first].text.slice(0, 64);
      if (!rawText || rawOp === 'DELETE' || rawOp === 'REMOVE') {
        for (const i of idxs) slots[i].tombstoned = true;
        replacementNotes.push(`снят факт «${oldPreview}»`);
        changed = true;
      } else {
        const norm = normalizeFactText(rawText, unionSteps, curStep);
        slots[first] = { id: slots[first].id, text: norm.text, steps: norm.steps, isTransient: norm.isTransient, tombstoned: false };
        for (const extra of idxs.slice(1)) slots[extra].tombstoned = true;
        replacementNotes.push(`заменён факт «${oldPreview}» → «${norm.text.slice(0, 64)}»`);
        changed = true;
      }
    }
  }

  // If topic just became approved/canon and caller passed `pruneTransient`, drop stale parking notes
  // only when non-transient canon facts remain.
  let live = slots.filter((s) => !s.tombstoned);
  if (opts.pruneTransient && live.some((s) => !s.isTransient)) {
    const before = live.length;
    live = live.filter((s) => !s.isTransient);
    if (live.length !== before) changed = true;
  }

  const reindexed = live.map((s, idx) => ({
    id: `F${idx + 1}`,
    text: s.text,
    steps: s.steps,
    ...(s.isTransient ? { isTransient: true } : {}),
  }));
  return { facts: reindexed, changed, replacementNotes };
}

function normalizeBranchStatus(rawStatus, isVerified) {
  const s = String(rawStatus || 'candidate').toLowerCase().trim();
  if (s === 'adopted' || s === 'adopted_primary' || s === 'accepted' || s === 'chosen') return 'adopted';
  if (s === 'rejected_verified') {
    // M05 guard: rejected_verified without objective verification auto-downgrades!
    return isVerified === false ? 'questioned_needs_proof' : 'rejected_verified';
  }
  if (s === 'rejected' || s === 'rejected_alternative' || s === 'declined') return 'rejected_alternative';
  if (s === 'refuted' || s === 'refuted_myth') return 'refuted_myth';
  if (s === 'questioned' || s === 'questioned_needs_proof' || s === 'disputed') return 'questioned_needs_proof';
  return 'candidate';
}

function isRejectedBranchStatus(st) {
  return st === 'rejected_verified' || st === 'rejected_alternative' || st === 'refuted_myth';
}

function dedupeShortStrings(list, cap, excludeSigs = new Set()) {
  const out = [];
  const seen = new Set(excludeSigs);
  for (const item of (Array.isArray(list) ? list : [])) {
    const s = redactText(String(item || '').replace(/\s+/g, ' ').trim(), { maxLen: 200 });
    if (!s || s.length < 3) continue;
    const sig = s.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').slice(0, 72);
    if (!sig || seen.has(sig)) continue;
    seen.add(sig);
    out.push(s);
    if (out.length >= cap) break;
  }
  return out;
}

/**
 * Enforces M05 v1.29/v1.30 single evolving `adopted` branch (pros<=5, cons<=3, absorbing prior
 * adopted & intermediate `candidate` drafts without demoting them to rejected!)
 * and preserves ONLY explicitly rejected fork alternatives ("Директивы отказа").
 */
export function normalizeOptionBranches(prevBranches = [], incomingBranches = [], canonFacts = [], curStep = 0) {
  const factSigs = new Set(
    (canonFacts || []).map((f) => String(f?.text || f || '').toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').slice(0, 72))
  );
  const toNorm = (b) => {
    if (!b) return null;
    if (typeof b === 'string') {
      const t = redactText(b.trim(), { maxLen: 140 });
      return t ? { id: '', title: t, summary: '', status: 'candidate', pros: [], cons: [], reason: '', isReasonVerified: false, step: curStep } : null;
    }
    const title = redactText(String(b.title_ru || b.title || b.name || '').replace(/\s+/g, ' ').trim(), { maxLen: 140 });
    const summary = redactText(String(b.summary_ru || b.summary || '').replace(/\s+/g, ' ').trim(), { maxLen: 360 });
    if (!title && !summary) return null;
    const isVer = b.is_reason_objective_verified !== undefined
      ? Boolean(b.is_reason_objective_verified)
      : (b.isReasonVerified !== undefined ? Boolean(b.isReasonVerified) : true);
    const status = normalizeBranchStatus(b.option_status || b.status, isVer);
    return {
      id: String(b.option_id || b.id || '').trim(),
      title: title || summary.slice(0, 80),
      summary,
      status,
      pros: Array.isArray(b.pros_ru || b.pros) ? (b.pros_ru || b.pros) : [],
      cons: Array.isArray(b.cons_ru || b.cons) ? (b.cons_ru || b.cons) : [],
      reason: redactText(String(b.rejection_or_doubt_reason_ru || b.reason || '').replace(/\s+/g, ' ').trim(), { maxLen: 260 }),
      isReasonVerified: isVer,
      step: Number(b.step || curStep || 0),
    };
  };

  const prev = (Array.isArray(prevBranches) ? prevBranches : []).map(toNorm).filter(Boolean);
  const inc = (Array.isArray(incomingBranches) ? incomingBranches : []).map(toNorm).filter(Boolean);
  const all = [...prev, ...inc];
  if (!all.length) return [];

  const adoptedList = all.filter((x) => x.status === 'adopted');
  const rejectedMap = new Map();
  const otherMap = new Map();

  for (const item of all) {
    const key = item.title.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').slice(0, 64);
    if (!key) continue;
    if (isRejectedBranchStatus(item.status)) {
      rejectedMap.set(key, {
        ...item,
        pros: dedupeShortStrings(item.pros, 3),
        cons: dedupeShortStrings(item.cons, 3),
      });
    } else if (item.status !== 'adopted') {
      otherMap.set(key, item);
    }
  }

  const out = [];
  if (adoptedList.length) {
    // Evolve single adopted branch in place: latest title/summary wins, merge pros/cons & absorb unrejected candidates!
    const latest = adoptedList[adoptedList.length - 1];
    const allPros = [...adoptedList.flatMap((a) => a.pros)];
    const allCons = [...adoptedList.flatMap((a) => a.cons)];
    for (const [k, cand] of [...otherMap.entries()]) {
      if (cand.status === 'candidate') {
        allPros.push(...cand.pros);
        allCons.push(...cand.cons);
        otherMap.delete(k); // absorbed into adopted branch, never demoted to rejected!
      }
    }
    const adoptedKey = latest.title.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').slice(0, 64);
    rejectedMap.delete(adoptedKey);
    out.push({
      id: latest.id || 'OPT-ADOPTED',
      title: latest.title,
      summary: latest.summary,
      status: 'adopted',
      pros: dedupeShortStrings(allPros, MAX_ADOPTED_PROS, factSigs),
      cons: dedupeShortStrings(allCons, MAX_ADOPTED_CONS),
      reason: '',
      step: latest.step || curStep,
    });
  }

  for (const q of otherMap.values()) {
    out.push({
      ...q,
      pros: dedupeShortStrings(q.pros, MAX_ADOPTED_PROS, factSigs),
      cons: dedupeShortStrings(q.cons, MAX_ADOPTED_CONS),
    });
  }
  for (const rej of rejectedMap.values()) {
    out.push(rej);
  }
  return out.slice(0, 16);
}

function normalizeDefectStatus(raw, approvedByOperator) {
  const s = String(raw || 'open').toLowerCase().trim();
  if (s === 'resolved' || s === 'resolved_in_new_version' || s === 'closed' || s === 'fixed') return 'resolved';
  if (s === 'workaround' || s === 'workaround_temp_patch_approved') {
    return approvedByOperator ? 'workaround' : 'open';
  }
  if (s === 'deferred' || s === 'accepted_deferred_by_operator') {
    return approvedByOperator ? 'deferred' : 'open';
  }
  return 'open';
}

/**
 * Normalizes `knownDefects` to the 4-status M05 lifecycle (`open | resolved | workaround | deferred`),
 * gracefully upgrading legacy string arrays and enforcing the `approvedByOperator` guard.
 */
export function normalizeKnownDefects(prevDefects = [], incomingDefects = [], curStep = 0) {
  const toNorm = (d, idx) => {
    if (!d) return null;
    if (typeof d === 'string') {
      const t = redactText(d.replace(/\s+/g, ' ').trim(), { maxLen: 180 });
      if (!t) return null;
      return {
        id: `DEF-${idx + 1}`,
        title: t,
        description: '',
        status: 'open',
        resolutionNote: '',
        approvedByOperator: false,
        targetVersion: '',
        step: curStep || 0,
      };
    }
    const title = redactText(String(d.title_ru || d.title || d.summary || '').replace(/\s+/g, ' ').trim(), { maxLen: 180 });
    const description = redactText(String(d.description_ru || d.description || '').replace(/\s+/g, ' ').trim(), { maxLen: 360 });
    if (!title && !description) return null;
    const approved = Boolean(d.approved_by_operator ?? d.approvedByOperator);
    const status = normalizeDefectStatus(d.defect_status || d.status, approved);
    return {
      id: String(d.defect_id || d.id || '').trim() || `DEF-${idx + 1}`,
      title: title || description.slice(0, 100),
      description,
      status,
      resolutionNote: redactText(String(d.resolution_or_patch_note_ru || d.resolutionNote || '').trim(), { maxLen: 220 }),
      approvedByOperator: approved || status === 'resolved',
      targetVersion: String(d.target_version_or_stage_ru || d.targetVersion || '').trim().slice(0, 48),
      step: Number(d.step || curStep || 0),
    };
  };

  const map = new Map();
  const order = [];
  const ingest = (list) => {
    let i = 0;
    for (const raw of (Array.isArray(list) ? list : [])) {
      const n = toNorm(raw, i++);
      if (!n) continue;
      const key = n.title.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').slice(0, 64);
      if (!key) continue;
      if (map.has(key)) {
        const old = map.get(key);
        map.set(key, {
          ...old,
          ...n,
          id: old.id || n.id,
          description: n.description || old.description,
          resolutionNote: n.resolutionNote || old.resolutionNote,
          targetVersion: n.targetVersion || old.targetVersion,
          step: old.step || n.step || curStep,
        });
      } else {
        map.set(key, n);
        order.push(key);
      }
    }
  };

  ingest(prevDefects);
  ingest(incomingDefects);
  return order.map((k, idx) => ({ ...map.get(k), id: map.get(k).id || `DEF-${idx + 1}` })).slice(0, 20);
}

export function countOpenDefects(cardOrDefects) {
  const list = Array.isArray(cardOrDefects) ? cardOrDefects : (cardOrDefects?.layer3?.knownDefects || []);
  return list.filter((d) => {
    if (!d) return false;
    if (typeof d === 'string') return true;
    return d.status !== 'resolved' && d.status !== 'closed';
  }).length;
}

function formatLineageEntry(version, turnSeq, rawFormula, fallbackCore) {
  const prefix = `[v${version}, шаг #${turnSeq}]: `;
  const maxBody = Math.max(40, MAX_LINEAGE_CHARS - prefix.length);
  let body = String(rawFormula || '').replace(/\s+/g, ' ').trim();
  if (!body) {
    body = version === 1
      ? `Первичная фиксация: ${String(fallbackCore || '').replace(/\s+/g, ' ').replace(/[.]+$/, '').trim()}`
      : String(fallbackCore || 'обновление карточки').replace(/\s+/g, ' ').trim();
  }
  if (version === 1) {
    body = body.replace(/^Было:.*?(?:->|→)\s*Стало:\s*/i, 'Первичная фиксация: ');
  }
  return prefix + redactText(body, { maxLen: maxBody });
}

/**
 * Idempotent link insertion enforcing M05 v1.28/v1.30 graph invariants:
 * - No self-links (`from !== to`)
 * - No reverse `subtopic_of` cycles
 * - Vertical `subtopic_of` supersedes lateral `interacts` (deletes lateral if present)
 * - Lateral `interacts` skips pairs with `subtopic_of`, deduplicates symmetrically `(A,B)==(B,A)`,
 *   and caps `<= 4` lateral links on BOTH endpoints!
 */
export function upsertChronicleLink(db, fromId, toId, relation = 'interacts', opts = {}) {
  const a = String(fromId || '').trim();
  const b = String(toId || '').trim();
  const rel = LINK_RELATIONS.includes(relation) ? relation : 'interacts';
  if (!a || !b || a === b) return { ok: false, skipped: 'invalid_pair' };

  const existsA = db.prepare('SELECT topic_id FROM chronicle_topics WHERE topic_id = ?').get(a);
  const existsB = db.prepare('SELECT topic_id FROM chronicle_topics WHERE topic_id = ?').get(b);
  if (!existsA || !existsB) return { ok: false, skipped: 'missing_topic' };

  const now = new Date().toISOString();
  const weight = Number.isFinite(Number(opts.weight)) ? Number(opts.weight) : 1.0;
  const note = redactText(String(opts.note || '').trim(), { maxLen: 140 });

  if (rel === 'subtopic_of') {
    // Reject reverse cycle (b already descendant of a)
    const rev = db.prepare(
      `SELECT 1 FROM chronicle_links WHERE from_topic_id = ? AND to_topic_id = ? AND relation = 'subtopic_of' LIMIT 1`
    ).get(b, a);
    if (rev) return { ok: false, skipped: 'cycle_blocked' };
    // Remove any superseded lateral `interacts` between same pair in either direction
    db.prepare(
      `DELETE FROM chronicle_links WHERE relation = 'interacts' AND ((from_topic_id = ? AND to_topic_id = ?) OR (from_topic_id = ? AND to_topic_id = ?))`
    ).run(a, b, b, a);
    db.prepare(
      `INSERT OR REPLACE INTO chronicle_links(from_topic_id, to_topic_id, relation, weight, note, created_at) VALUES (?, ?, 'subtopic_of', ?, ?, ?)`
    ).run(a, b, weight, note, now);
    try {
      db.prepare('UPDATE chronicle_topics SET parent_topic_id = ? WHERE topic_id = ?').run(b, a);
    } catch {}
    return { ok: true, relation: rel };
  }

  if (rel === 'interacts') {
    // Skip if already vertically linked
    const vert = db.prepare(
      `SELECT 1 FROM chronicle_links WHERE relation = 'subtopic_of' AND ((from_topic_id = ? AND to_topic_id = ?) OR (from_topic_id = ? AND to_topic_id = ?)) LIMIT 1`
    ).get(a, b, b, a);
    if (vert) return { ok: false, skipped: 'vertical_link_exists' };
    // Symmetric dedupe
    const sym = db.prepare(
      `SELECT 1 FROM chronicle_links WHERE relation = 'interacts' AND ((from_topic_id = ? AND to_topic_id = ?) OR (from_topic_id = ? AND to_topic_id = ?)) LIMIT 1`
    ).get(a, b, b, a);
    if (sym) return { ok: true, relation: rel, existing: true };
    // Symmetric cap <= 4 lateral links on BOTH endpoints!
    const cntA = db.prepare(
      `SELECT COUNT(*) AS n FROM chronicle_links WHERE relation = 'interacts' AND (from_topic_id = ? OR to_topic_id = ?)`
    ).get(a, a);
    const cntB = db.prepare(
      `SELECT COUNT(*) AS n FROM chronicle_links WHERE relation = 'interacts' AND (from_topic_id = ? OR to_topic_id = ?)`
    ).get(b, b);
    if (Number(cntA?.n || 0) >= MAX_LATERAL_LINKS || Number(cntB?.n || 0) >= MAX_LATERAL_LINKS) {
      return { ok: false, skipped: 'lateral_cap_reached' };
    }
  }

  db.prepare(
    `INSERT OR IGNORE INTO chronicle_links(from_topic_id, to_topic_id, relation, weight, note, created_at) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(a, b, rel, weight, note, now);
  return { ok: true, relation: rel };
}

/**
 * Shared 1-hop graph expander over `chronicle_links`.
 * Used by BOTH `searchMemory` (`search.js`) AND Pre-Turn Radar (`buildLocalPreTurnRadar` / `runPreTurnRadar`).
 */
export function expandLinkedTopics(db, topicIds = [], opts = {}) {
  const seeds = [...new Set((topicIds || []).map((x) => String(x || '').trim()).filter(Boolean))];
  if (!seeds.length) return { neighbors: [], bySeed: new Map(), parentByChild: new Map() };
  const placeholders = seeds.map(() => '?').join(',');
  const rows = db.prepare(`
    SELECT l.from_topic_id, l.to_topic_id, l.relation, l.weight,
           tf.title AS from_title, tf.state AS from_state, tf.project_key AS from_proj, tf.last_session_uid AS from_sess,
           tt.title AS to_title, tt.state AS to_state, tt.project_key AS to_proj, tt.last_session_uid AS to_sess
    FROM chronicle_links l
    JOIN chronicle_topics tf ON tf.topic_id = l.from_topic_id
    JOIN chronicle_topics tt ON tt.topic_id = l.to_topic_id
    WHERE l.from_topic_id IN (${placeholders}) OR l.to_topic_id IN (${placeholders})
  `).all(...seeds, ...seeds);

  const seedSet = new Set(seeds);
  const allowedKeys = opts.allowedKeys instanceof Set && opts.allowedKeys.size ? opts.allowedKeys : null;
  const neighbors = [];
  const seenN = new Set();
  const bySeed = new Map();
  const parentByChild = new Map();

  for (const r of rows) {
    if (r.relation === 'subtopic_of') {
      parentByChild.set(r.from_topic_id, r.to_topic_id);
    }
    const checkDir = (seedId, otherId, otherTitle, otherState, otherProj, otherSess, direction) => {
      if (!seedSet.has(seedId)) return;
      if (allowedKeys && !allowedKeys.has(otherProj)) return;
      const entry = {
        topicId: otherId,
        title: otherTitle,
        state: otherState,
        projectKey: otherProj,
        lastSessionUid: otherSess || '',
        relation: r.relation,
        direction, // 'out' | 'in'
        viaTopicId: seedId,
        weight: Number(r.weight || 1.0),
      };
      if (!bySeed.has(seedId)) bySeed.set(seedId, []);
      const list = bySeed.get(seedId);
      if (!list.some((x) => x.topicId === otherId && x.relation === r.relation)) list.push(entry);
      if (!seedSet.has(otherId) && !seenN.has(otherId)) {
        seenN.add(otherId);
        neighbors.push(entry);
      }
    };
    checkDir(r.from_topic_id, r.to_topic_id, r.to_title, r.to_state, r.to_proj, r.to_sess, 'out');
    checkDir(r.to_topic_id, r.from_topic_id, r.from_title, r.from_state, r.from_proj, r.from_sess, 'in');
  }
  return { neighbors, bySeed, parentByChild };
}

/**
 * Relational auto-closure (M05 v1.28): when a `subtopic_of` child completes cleanly
 * (`user_canon`/`verified`, not closed as obsolete/rejected, 0 open defects),
 * earlier non-resolved defects on the parent card automatically close to `resolved`!
 * NEVER resets the parent's `last_direct_touched_turn` quarantine clock!
 */
export function autoCloseParentDefects(db, parentTopicId, childStep, childTitle = '', actor = 'system:auto-close') {
  const pid = String(parentTopicId || '').trim();
  if (!pid) return { closed: 0 };
  const pRow = db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(pid);
  if (!pRow) return { closed: 0 };
  const l3 = safeJsonParse(pRow.layer3_json, {});
  const defs = normalizeKnownDefects(l3.knownDefects || [], [], Number(pRow.last_direct_touched_turn || pRow.last_touched_turn || 0));
  let closed = 0;
  for (const d of defs) {
    if (d.status !== 'resolved' && Number(d.step || 0) <= Number(childStep || 0)) {
      d.status = 'resolved';
      d.approvedByOperator = true;
      d.resolutionNote = d.resolutionNote || `Закрыто завершённой подтемой «${String(childTitle || '').slice(0, 60)}» (шаг #${childStep})`;
      closed++;
    }
  }
  if (!closed) return { closed: 0 };
  l3.knownDefects = defs;
  const lineage = Array.isArray(l3.transformationLineage) ? l3.transformationLineage : [];
  const nextVer = Number(pRow.version || 1) + 1;
  lineage.push(formatLineageEntry(nextVer, childStep || pRow.last_touched_turn || 1, `Авто-закрыто дефектов: ${closed} (подтема «${String(childTitle || '').slice(0, 48)}»)`));
  l3.transformationLineage = lineage.slice(-24);
  const nextState = (pRow.state === 'active_defect_subtask') ? 'foreground_active' : pRow.state;
  const now = new Date().toISOString();
  // Explicitly preserve last_direct_touched_turn so quarantine timer is NEVER reset!
  db.prepare(`
    UPDATE chronicle_topics SET state = ?, layer3_json = ?, version = ?, updated_at = ?
    WHERE topic_id = ?
  `).run(nextState, JSON.stringify(l3), nextVer, now, pid);
  const updated = db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(pid);
  saveRevision(db, updated, `Auto-closed ${closed} defect(s) via completed subtopic`, actor);
  return { closed };
}

/**
 * Indirect touch: updates ONLY `last_touched_turn` (and rolling density history),
 * NEVER resetting `last_direct_touched_turn` or the 10-step completed quarantine clock!
 */
export function touchTopicIndirectly(db, topicId, turnSeq, maxWindow = 100) {
  const tid = String(topicId || '').trim();
  if (!tid || !turnSeq) return false;
  const row = db.prepare('SELECT last_touched_turn, touch_history_json FROM chronicle_topics WHERE topic_id = ?').get(tid);
  if (!row) return false;
  const hist = safeJsonParse(row.touch_history_json, []);
  const cutoff = Math.max(0, Number(turnSeq) - maxWindow);
  const nextHist = [...new Set([...hist.filter((n) => Number(n) >= cutoff), Number(turnSeq)])].sort((a, b) => a - b);
  db.prepare(
    'UPDATE chronicle_topics SET last_touched_turn = MAX(last_touched_turn, ?), touch_history_json = ? WHERE topic_id = ?'
  ).run(Number(turnSeq), JSON.stringify(nextHist), tid);
  return true;
}

function allAnchorsMatchSession(rawAnchors, sessionUid) {
  if (!sessionUid) return false;
  const arr = Array.isArray(rawAnchors) ? rawAnchors : safeJsonParse(rawAnchors, []);
  if (!Array.isArray(arr) || arr.length === 0) return false;
  let sawAny = false;
  for (const a of arr) {
    const su = String(a?.sessionUid || a?.session_uid || '').trim();
    if (!su) return false;
    sawAny = true;
    if (su !== sessionUid) return false;
  }
  return sawAny;
}

/**
 * Filter `chronicle_topics` rows (or mapped cards) according to `resolveChronicleMemoryPolicy`.
 * - `chat` scope (`forWrite: false`): shows cards scoped to `sessionUid`, plus legacy single-session
 *   cards anchored exclusively to `sessionUid` (zero cross-chat leakage).
 * - `chat` scope (`forWrite: true`): strictly `scope_session_uid === sessionUid` so shared project cards
 *   are NEVER mutated while a chat is isolated.
 * - `project` scope: hides cards isolated to *other* sessions, and filters known IDE sources (`agy`/`codex`/`claude`)
 *   against `policy.allowedSources`.
 */
export function filterRowsByChroniclePolicy(rows, policy, opts = {}) {
  if (!Array.isArray(rows) || !rows.length || !policy) return Array.isArray(rows) ? rows : [];
  const forWrite = Boolean(opts.forWrite);
  const sess = String(policy.sessionUid || '').trim();
  if (policy.isChatIsolated && sess) {
    return rows.filter((r) => {
      const rScope = String(r.scope_session_uid ?? r.scopeSessionUid ?? '').trim();
      if (rScope) return rScope === sess;
      if (forWrite) return false;
      const rLast = String(r.last_session_uid ?? r.lastSessionUid ?? '').trim();
      if (rLast !== sess) return false;
      return allAnchorsMatchSession(r.source_anchors_json ?? r.sourceAnchors, sess);
    });
  }
  const allowed = new Set(Array.isArray(policy.allowedSources) ? policy.allowedSources : KNOWN_CHRONICLE_SOURCES);
  const filterSrc = !policy.allSourcesEnabled;
  return rows.filter((r) => {
    const rScope = String(r.scope_session_uid ?? r.scopeSessionUid ?? '').trim();
    if (rScope) {
      // Never let other chats (or project-wide automated writes) touch another chat's private isolated card
      if (forWrite || !sess || rScope !== sess) return false;
    }
    if (!filterSrc) return true;
    const src = String(r.last_source ?? r.lastSource ?? '').trim().toLowerCase();
    if (!src || !KNOWN_CHRONICLE_SOURCES.includes(src)) return true;
    return allowed.has(src);
  });
}

export function buildPolicySignature(policy) {
  if (!policy) return 'project:all';
  if (policy.isChatIsolated) return `chat:${policy.sessionUid}`;
  const srcs = [...(policy.allowedSources || [])].sort().join(',');
  return `project:${policy.hostSource || 'agy'}:${srcs}`;
}

function rowToCard(row) {
  if (!row) return null;
  const l3 = safeJsonParse(row.layer3_json, {});
  const directTurn = Number(row.last_direct_touched_turn || row.last_touched_turn || 0);
  const canonFacts = normalizeCanonFacts(l3.canonFacts || [], 0);
  const optionBranches = normalizeOptionBranches(l3.optionBranches || [], [], canonFacts, 0);
  const knownDefects = normalizeKnownDefects(l3.knownDefects || [], [], 0);
  const adoptedBranch = optionBranches.find((b) => b.status === 'adopted') || null;
  const rejectedAlternatives = optionBranches.filter((b) => isRejectedBranchStatus(b.status));
  const rawFiles = safeJsonParse(row.linked_files_json, []);
  return {
    topicId: row.topic_id,
    projectKey: row.project_key,
    parentTopicId: String(row.parent_topic_id || l3.parentTopicId || '').trim(),
    kind: row.kind,
    moduleTag: row.module_tag || '',
    title: row.title,
    state: row.state,
    epistemicStatus: row.epistemic_status,
    supersededBy: row.superseded_by || null,
    interruptedBy: row.interrupted_by || null,
    pinned: Boolean(row.pinned),
    confidence: Number(row.confidence ?? 0.8),
    layer2Summary: row.layer2_summary || '',
    layer3: {
      goal: l3.goal || '',
      rationale: l3.rationale || '',
      canonFacts,
      adoptedBranch,
      rejectedAlternatives,
      nextSteps: Array.isArray(l3.nextSteps) ? l3.nextSteps : [],
      optionBranches,
      knownDefects,
      disputedPositions: Array.isArray(l3.disputedPositions) ? l3.disputedPositions : [],
      sycophancyFlip: l3.sycophancyFlip || null,
      transformationLineage: Array.isArray(l3.transformationLineage) ? l3.transformationLineage : [],
    },
    linkedFiles: normalizeLinkedFiles(rawFiles, []),
    linkedMedia: safeJsonParse(row.linked_media_json, []),
    sourceAnchors: safeJsonParse(row.source_anchors_json, []),
    lastSource: row.last_source || '',
    lastSessionUid: row.last_session_uid || '',
    scopeSessionUid: row.scope_session_uid || '',
    lastTouchedTurn: Number(row.last_touched_turn || 0),
    lastDirectTouchedTurn: directTurn,
    touchHistory: safeJsonParse(row.touch_history_json, []),
    closedAtTurn: row.closed_at_turn !== null && row.closed_at_turn !== undefined ? Number(row.closed_at_turn) : null,
    version: Number(row.version || 1),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function saveRevision(db, row, reason, actor) {
  db.prepare(`
    INSERT INTO chronicle_revisions(topic_id, version, snapshot_json, change_reason, actor, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    row.topic_id,
    row.version,
    JSON.stringify(row),
    redactText(String(reason || ''), { maxLen: 240 }),
    String(actor || 'agent'),
    new Date().toISOString()
  );
}

function isTopicCompletedAndSettled(c) {
  if (CLOSED_STATES.has(c.state)) return true;
  if (c.pinned) return false;
  if (c.state === 'parked_needs_return' || c.state === 'disputed_awaiting_proof' || c.state === 'deferred_backlog' || c.state === 'active_defect_subtask') {
    return false;
  }
  if (c.kind === 'decision' || c.kind === 'fact') {
    return (c.epistemicStatus === 'user_canon' || c.epistemicStatus === 'verified') && countOpenDefects(c) === 0;
  }
  return false;
}

/**
 * Create, update, pin, change state, resolve defect, link, delete, or undo a 3-layer Chronicle card.
 * Implements M05 v1.29/v1.30 guards:
 * - `pinned = 1` protection against automated overwrites
 * - Atomic fact slot operations (`[F1]..[FN] <= 400 chars`) with step-number merging
 * - Single evolving `adopted` branch (`pros<=5, cons<=3`) + explicit rejected directives
 * - 4-status defect lifecycle + canon core lock + relational parent auto-closure
 * - Anti-sycophancy 180-deg flip gate -> `disputed_awaiting_proof`
 * - Passing-mention quarantine protection (never resets `last_direct_touched_turn` on non-substantive touch)
 * - Single deterministic Handoff card per session (`HND-<sha8>`)
 */
export function saveChronicleCard(db, cfg, params = {}) {
  const action = String(params.action || 'upsert').toLowerCase();
  const actor = String(params.actor || 'agent');
  const isAutomated = actor.startsWith('crystallizer:');
  const now = new Date().toISOString();

  if (action === 'undo') {
    const tid = String(params.topicId || '').trim();
    if (!tid) return { ok: false, error: 'topicId is required for undo.' };
    const current = db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(tid);
    if (!current) return { ok: false, error: `Topic not found: ${tid}` };
    const prevRev = db.prepare(
      'SELECT * FROM chronicle_revisions WHERE topic_id = ? AND version < ? ORDER BY version DESC LIMIT 1'
    ).get(tid, current.version);
    if (!prevRev) return { ok: false, error: `No earlier revision available for ${tid}.` };

    const snap = safeJsonParse(prevRev.snapshot_json, null);
    if (!snap) return { ok: false, error: 'Corrupted revision snapshot.' };

    const restoredVer = current.version + 1;
    db.prepare(`
      UPDATE chronicle_topics SET
        kind = ?, module_tag = ?, title = ?, state = ?, epistemic_status = ?,
        superseded_by = ?, interrupted_by = ?, pinned = ?, confidence = ?,
        layer2_summary = ?, layer3_json = ?, linked_files_json = ?, linked_media_json = ?,
        source_anchors_json = ?, last_source = ?, last_session_uid = ?,
        last_touched_turn = ?, last_direct_touched_turn = ?, parent_topic_id = ?,
        closed_at_turn = ?, version = ?, updated_at = ?
      WHERE topic_id = ?
    `).run(
      snap.kind, snap.module_tag, snap.title, snap.state, snap.epistemic_status,
      snap.superseded_by || null, snap.interrupted_by || null, snap.pinned ? 1 : 0,
      snap.confidence, snap.layer2_summary, snap.layer3_json, snap.linked_files_json,
      snap.linked_media_json, snap.source_anchors_json, snap.last_source || '',
      snap.last_session_uid || '', snap.last_touched_turn,
      snap.last_direct_touched_turn ?? snap.last_touched_turn,
      snap.parent_topic_id || '',
      snap.closed_at_turn ?? null, restoredVer, now, tid
    );
    const after = db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(tid);
    saveRevision(db, after, `Undo to v${prevRev.version}`, actor);
    return { ok: true, action: 'undo', restoredFromVersion: prevRev.version, card: rowToCard(after) };
  }

  if (action === 'pin' || action === 'unpin') {
    const tid = String(params.topicId || '').trim();
    if (!tid) return { ok: false, error: 'topicId is required.' };
    const existing = db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(tid);
    if (!existing) return { ok: false, error: `Topic not found: ${tid}` };
    const val = action === 'pin' ? 1 : 0;
    db.prepare('UPDATE chronicle_topics SET pinned = ?, updated_at = ? WHERE topic_id = ?').run(val, now, tid);
    return { ok: true, action, topicId: tid, pinned: Boolean(val) };
  }

  if (action === 'delete') {
    const tid = String(params.topicId || '').trim();
    if (!tid) return { ok: false, error: 'topicId is required.' };
    const existing = db.prepare('SELECT topic_id, pinned FROM chronicle_topics WHERE topic_id = ?').get(tid);
    if (!existing) return { ok: false, error: `Topic not found: ${tid}` };
    if (isAutomated && existing.pinned === 1) {
      return { ok: false, blocked: 'pinned', error: `Topic ${tid} is pinned.` };
    }
    db.prepare('UPDATE chronicle_topics SET superseded_by = NULL WHERE superseded_by = ?').run(tid);
    db.prepare('UPDATE chronicle_topics SET interrupted_by = NULL WHERE interrupted_by = ?').run(tid);
    db.prepare('DELETE FROM chronicle_topics WHERE topic_id = ?').run(tid);
    return { ok: true, action: 'delete', topicId: tid };
  }

  if (action === 'link') {
    return upsertChronicleLink(db, params.fromTopicId || params.topicId, params.toTopicId || params.targetTopicId, params.relation || 'interacts', {
      weight: params.weight,
      note: params.note,
    });
  }

  if (action === 'set_defect_status' || action === 'resolve_defect') {
    const tid = String(params.topicId || '').trim();
    const defId = String(params.defectId || '').trim();
    const defTitle = String(params.defectTitle || '').trim().toLowerCase();
    const row = db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(tid);
    if (!row) return { ok: false, error: `Topic not found: ${tid}` };
    const l3 = safeJsonParse(row.layer3_json, {});
    const defs = normalizeKnownDefects(l3.knownDefects || [], [], Number(row.last_touched_turn || 0));
    const hit = defs.find((d) => (defId && d.id === defId) || (defTitle && d.title.toLowerCase() === defTitle));
    if (!hit) return { ok: false, error: `Defect not found on ${tid}` };
    const nextStatus = action === 'resolve_defect'
      ? 'resolved'
      : normalizeDefectStatus(params.defectStatus || params.status || 'resolved', params.approvedByOperator !== false);
    hit.status = nextStatus;
    if (nextStatus !== 'open') hit.approvedByOperator = true;
    if (params.resolutionNote) hit.resolutionNote = redactText(String(params.resolutionNote), { maxLen: 220 });
    l3.knownDefects = defs;
    const nextVer = Number(row.version || 1) + 1;
    const turnSeq = nextProjectTurnSeq(db, row.project_key);
    const lineage = Array.isArray(l3.transformationLineage) ? l3.transformationLineage : [];
    lineage.push(formatLineageEntry(nextVer, turnSeq, `Дефект «${hit.title.slice(0, 56)}» → ${nextStatus}`));
    l3.transformationLineage = lineage.slice(-24);
    db.prepare('UPDATE chronicle_topics SET layer3_json = ?, version = ?, updated_at = ? WHERE topic_id = ?')
      .run(JSON.stringify(l3), nextVer, now, tid);
    const updated = db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(tid);
    saveRevision(db, updated, `defect ${hit.id} -> ${nextStatus}`, actor);
    return { ok: true, action, card: rowToCard(updated) };
  }

  if (action === 'set_state') {
    const tid = String(params.topicId || '').trim();
    const state = String(params.state || '').trim();
    if (!tid || !ALL_STATES.includes(state)) {
      return { ok: false, error: `Valid topicId and state (${ALL_STATES.join('|')}) are required.` };
    }
    const existing = db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(tid);
    if (!existing) return { ok: false, error: `Topic not found: ${tid}` };
    if (isAutomated && existing.pinned === 1) {
      return { ok: false, blocked: 'pinned', error: `Topic ${tid} is pinned and protected from automated edits.` };
    }
    const l3 = safeJsonParse(existing.layer3_json, {});
    // Epistemic proof gate (M05 v1.30): automation MUST NOT close a topic while unresolved defects remain!
    const wantHardClose = state === 'completed_archived' || state === 'rejected_obsolete';
    const existingOpenDefects = countOpenDefects(normalizeKnownDefects(l3.knownDefects || [], [], 0));
    if (isAutomated && wantHardClose && existingOpenDefects > 0) {
      return {
        ok: false,
        blocked: 'open_defects',
        openDefectsCount: existingOpenDefects,
        error: `Topic ${tid} has ${existingOpenDefects} open defect(s); automated archival blocked by epistemic proof gate.`,
      };
    }
    const turnSeq = nextProjectTurnSeq(db, existing.project_key);
    const closedAt = CLOSED_STATES.has(state) ? turnSeq : null;
    const nextVer = existing.version + 1;
    const lineage = Array.isArray(l3.transformationLineage) ? l3.transformationLineage : [];
    lineage.push(formatLineageEntry(nextVer, turnSeq, `Статус: ${existing.state} → ${state}${params.reason ? ` (${params.reason})` : ''}`));
    l3.transformationLineage = lineage.slice(-24);

    // Moving manually to Plane 1 (`foreground_active`) updates direct turn so it immediately appears on Plane 1!
    const bumpDirect = state === 'foreground_active' || state === 'active_defect_subtask';
    db.prepare(`
      UPDATE chronicle_topics
      SET state = ?, closed_at_turn = ?, last_touched_turn = ?,
          last_direct_touched_turn = CASE WHEN ? = 1 THEN ? ELSE last_direct_touched_turn END,
          layer3_json = ?, interrupted_by = COALESCE(?, interrupted_by), version = ?, updated_at = ?
      WHERE topic_id = ?
    `).run(state, closedAt, turnSeq, bumpDirect ? 1 : 0, turnSeq, JSON.stringify(l3), params.interruptedBy || null, nextVer, now, tid);

    if (params.interruptedBy && params.interruptedBy !== tid) {
      upsertChronicleLink(db, tid, params.interruptedBy, 'parks_for_acute');
    }

    const updated = db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(tid);
    saveRevision(db, updated, params.reason || `set_state -> ${state}`, actor);
    return { ok: true, action: 'set_state', card: rowToCard(updated) };
  }

  // Default: upsert (create or enrich existing topic/decision/fact/handoff/exploration)
  const rawKind = TOPIC_KINDS.includes(params.kind) ? params.kind : '';
  const isoWriteScope = String(params.scopeSessionUid || '').trim();
  const requestedId = params.topicId
    ? String(params.topicId).trim()
    : (rawKind === 'handoff' && params.sessionUid
        ? makeDeterministicHandoffId(isoWriteScope ? `isolated:${isoWriteScope}` : params.sessionUid)
        : '');

  const existing = requestedId
    ? db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(requestedId)
    : null;

  // Enforce scope isolation on existing cards (prevents cross-session mutation/hijack via memory_save or UI API)
  if (existing && params.enforceScopeSessionUid !== undefined) {
    const wantScope = String(params.enforceScopeSessionUid || '').trim();
    const curScope = String(existing.scope_session_uid || '').trim();
    if (curScope !== wantScope) {
      return { ok: false, blocked: 'scope_mismatch', error: `Topic ${existing.topic_id} belongs to a different memory scope.` };
    }
  }
  if (existing && isAutomated && isoWriteScope && String(existing.scope_session_uid || '').trim() !== isoWriteScope) {
    return { ok: false, blocked: 'scope_mismatch', error: `Topic ${existing.topic_id} is outside isolated chat scope.` };
  }

  if (existing && isAutomated && existing.pinned === 1) {
    return { ok: false, blocked: 'pinned', error: `Topic ${existing.topic_id} is pinned and protected from automated edits.` };
  }

  // Write-side anti-hijack guard: automated background crystallizers MUST NOT mutate `kind`, `title`,
  // or `moduleTag` of an existing card (prevents Frankenstein card hijacking across unrelated topics!).
  const lockIdentity = Boolean(existing && isAutomated && !params.allowAutomatedRename);
  const kind = lockIdentity ? (existing.kind || 'topic') : (rawKind || existing?.kind || 'topic');
  const projectKey = existing
    ? existing.project_key
    : ensureProject(db, cfg, params.workspace || params.projectKey);
  const parsedTurnSeq = Number(params.turnSeq);
  const turnSeq = Number.isFinite(parsedTurnSeq) && parsedTurnSeq > 0 ? Math.trunc(parsedTurnSeq) : nextProjectTurnSeq(db, projectKey);
  const prevL3 = existing ? safeJsonParse(existing.layer3_json, {}) : {};

  // Anti-sycophancy 180-deg flip gate (M05 v1.29)
  const hasSycophancyFlip = Boolean(params.suspectedSycophancyFlip && params.originalClaim && params.flippedClaim);
  let state = ALL_STATES.includes(params.state)
    ? params.state
    : (existing?.state || 'foreground_active');
  let epistemic = EPISTEMIC_STATUSES.includes(params.epistemicStatus)
    ? params.epistemicStatus
    : (existing?.epistemic_status || (actor === 'user' || actor.startsWith('user:') ? 'user_canon' : 'unverified'));
  if (hasSycophancyFlip && isAutomated) {
    state = 'disputed_awaiting_proof';
    epistemic = 'disputed';
  }
  // Epistemic trust integrity (evaluated BEFORE pruneTransient & substantiveChange!):
  // Automated background LLMs must NEVER self-stamp `verified`, promote `exploration` /
  // non-directives to `user_canon`, OR silently downgrade previously confirmed `user_canon`/`verified`
  // trust back to `unverified` (unless explicit `disputed`/`refuted`/sycophancy flip).
  if (isAutomated && !hasSycophancyFlip) {
    let baselineEp = existing?.epistemic_status || 'unverified';
    if (!existing && params.inheritParentTrust && params.parentTopicId) {
      const pRow = db.prepare('SELECT epistemic_status FROM chronicle_topics WHERE topic_id = ?').get(String(params.parentTopicId).trim());
      if (pRow?.epistemic_status === 'user_canon' || pRow?.epistemic_status === 'verified') {
        baselineEp = pRow.epistemic_status;
      }
    }
    const isExplicitDispute = epistemic === 'disputed' || epistemic === 'refuted';
    if (!isExplicitDispute) {
      if (baselineEp === 'user_canon') {
        epistemic = 'user_canon';
      } else if (epistemic === 'user_canon') {
        if (kind === 'exploration' || !params.isOperatorDirective) {
          epistemic = baselineEp === 'verified' ? 'verified' : 'unverified';
        }
      } else if (baselineEp === 'verified') {
        epistemic = 'verified';
      } else if (epistemic === 'verified') {
        epistemic = 'unverified';
      }
    }
  }

  const title = lockIdentity
    ? existing.title
    : (params.title ? normalizeTitleL1(params.title) : (existing?.title || ''));
  if (!title) return { ok: false, error: 'title is required when creating a new card.' };

  const moduleTag = lockIdentity
    ? (existing.module_tag || '')
    : (params.moduleTag !== undefined
      ? redactText(String(params.moduleTag || '').trim(), { maxLen: 60 })
      : (existing?.module_tag || ''));
  const confidence = params.confidence !== undefined
    ? Math.max(0, Math.min(1, Number(params.confidence)))
    : Number(existing?.confidence ?? 0.85);
  const pinned = params.pinned !== undefined ? (params.pinned ? 1 : 0) : Number(existing?.pinned || 0);

  // Check canon-core lock: when reporting a new defect on an already canon/verified card via automation,
  // keep goal, canonFacts & adopted branch untouched — only update defects + lineage!
  const incomingDefects = Array.isArray(params.knownDefects) ? params.knownDefects : [];
  const lockCanon = Boolean(
    existing && isAutomated && params.lockCanonOnDefect
    && (existing.epistemic_status === 'user_canon' || existing.epistemic_status === 'verified')
    && incomingDefects.length > 0
  );

  // Atomic fact slots [F1]..[FN]
  const prevFacts = normalizeCanonFacts(prevL3.canonFacts || [], 0);
  let nextFacts = prevFacts;
  let factChanged = false;
  let factNotes = [];
  if (!lockCanon) {
    const pruneTransient = epistemic === 'user_canon' || epistemic === 'verified';
    if (Array.isArray(params.factOperations) && params.factOperations.length) {
      const applied = applyFactOperations(prevFacts, params.factOperations, turnSeq, { pruneTransient });
      nextFacts = applied.facts;
      factChanged = applied.changed;
      factNotes = applied.replacementNotes;
    } else if (Array.isArray(params.canonFacts) && params.canonFacts.length) {
      const merged = normalizeCanonFacts([...prevFacts, ...params.canonFacts], turnSeq);
      factChanged = merged.length !== prevFacts.length || JSON.stringify(merged) !== JSON.stringify(prevFacts);
      nextFacts = pruneTransient && merged.some((f) => !f.isTransient)
        ? merged.filter((f) => !f.isTransient).map((f, i) => ({ ...f, id: `F${i + 1}` }))
        : merged;
    }
  }

  // Option branches (single evolving `adopted` + explicit rejected directives)
  const incomingBranches = [];
  if (params.adoptedBranch && typeof params.adoptedBranch === 'object') {
    incomingBranches.push({ ...params.adoptedBranch, status: 'adopted' });
  }
  if (Array.isArray(params.rejectedAlternatives)) {
    for (const r of params.rejectedAlternatives) {
      if (!r) continue;
      incomingBranches.push(typeof r === 'string'
        ? { title: r, status: 'rejected_alternative' }
        : { ...r, status: r.status || r.option_status || 'rejected_alternative' });
    }
  }
  if (Array.isArray(params.optionBranches)) {
    incomingBranches.push(...params.optionBranches);
  }
  const prevBranches = normalizeOptionBranches(prevL3.optionBranches || [], [], prevFacts, 0);
  const nextBranches = lockCanon
    ? prevBranches
    : (incomingBranches.length
      ? normalizeOptionBranches(prevBranches, incomingBranches, nextFacts, turnSeq)
      : prevBranches);
  const branchChanged = JSON.stringify(nextBranches) !== JSON.stringify(prevBranches);

  // 4-status defects
  const prevDefects = normalizeKnownDefects(prevL3.knownDefects || [], [], 0);
  const nextDefects = incomingDefects.length
    ? normalizeKnownDefects(prevDefects, incomingDefects, turnSeq)
    : prevDefects;
  const defectChanged = JSON.stringify(nextDefects) !== JSON.stringify(prevDefects);

  // Epistemic proof gate (M05 v1.30):
  // 1) Block automated closing (`completed_archived` / `rejected_obsolete`) while open defects remain!
  const openDefAfter = countOpenDefects(nextDefects);
  let blockedByOpenDefects = false;
  if (isAutomated && (state === 'completed_archived' || state === 'rejected_obsolete') && openDefAfter > 0) {
    blockedByOpenDefects = true;
    state = (existing && OPEN_STATES.has(existing.state)) ? existing.state : 'active_defect_subtask';
  }

  const layer2 = (!lockCanon && params.layer2Summary !== undefined)
    ? sanitizePromptTags(redactText(String(params.layer2Summary || '').trim(), { maxLen: 1200 }))
    : (existing?.layer2_summary || '');
  const goal = (!lockCanon && params.goal !== undefined)
    ? sanitizePromptTags(redactText(String(params.goal || '').trim(), { maxLen: 400 }))
    : (prevL3.goal || '');
  const rationale = (!lockCanon && params.rationale !== undefined)
    ? sanitizePromptTags(redactText(String(params.rationale || '').trim(), { maxLen: 1200 }))
    : (prevL3.rationale || '');
  const nextSteps = Array.isArray(params.nextSteps)
    ? params.nextSteps.slice(0, 12).map((s) => sanitizePromptTags(redactText(String(s || '').trim(), { maxLen: 240 }))).filter(Boolean)
    : (prevL3.nextSteps || []);

  const disputedPositions = Array.isArray(params.disputedPositions) && params.disputedPositions.length
    ? params.disputedPositions.slice(0, 8).map((dp) => ({
        speakerRole: String(dp.speaker_role || dp.speakerRole || 'agent').slice(0, 24),
        claim: redactText(String(dp.claim_text || dp.claim || ''), { maxLen: 300 }),
        rationale: redactText(String(dp.rationale_ru || dp.rationale || ''), { maxLen: 260 }),
      })).filter((dp) => dp.claim)
    : (Array.isArray(prevL3.disputedPositions) ? prevL3.disputedPositions : []);

  const sycophancyFlip = hasSycophancyFlip
    ? {
        originalClaim: redactText(String(params.originalClaim), { maxLen: 260 }),
        flippedClaim: redactText(String(params.flippedClaim), { maxLen: 260 }),
        operatorDoubtQuote: redactText(String(params.operatorDoubtQuote || ''), { maxLen: 220 }),
        step: turnSeq,
      }
    : (prevL3.sycophancyFlip || null);

  // Passing-mention quarantine protection (M05 v1.29): if an already-completed card receives an automated
  // touch with zero substantive changes (facts/branches/defects/pivot/state), do NOT reset direct touch clock!
  const existingWasSettled = Boolean(existing && (
    CLOSED_STATES.has(existing.state)
    || ((existing.epistemic_status === 'user_canon' || existing.epistemic_status === 'verified') && countOpenDefects(prevDefects) === 0)
  ));
  const substantiveChange = !existing || factChanged || branchChanged || defectChanged || hasSycophancyFlip
    || Boolean(params.isDecisionPivot)
    || (params.state && params.state !== existing.state)
    || (epistemic !== existing.epistemic_status)
    || (!isAutomated);
  const directTouch = !params.isIndirectOnly && (!existingWasSettled || substantiveChange);

  const nextVer = existing ? existing.version + 1 : 1;
  const lineage = Array.isArray(prevL3.transformationLineage) ? [...prevL3.transformationLineage] : [];
  const rawFormula = params.pivotSummaryLine || params.changeReason || (factNotes.length ? factNotes.slice(0, 2).join('; ') : '');
  const gateSuffix = blockedByOpenDefects ? ` [ProofGate: закрытие заблокировано — ${openDefAfter} откр. дефект(ов)]` : '';
  const note = formatLineageEntry(nextVer, turnSeq, (rawFormula || (existing ? `обновлено (${state})` : (title || layer2.slice(0, 110)))) + gateSuffix);
  if (!existing || substantiveChange || rawFormula) {
    lineage.push(note);
  }

  const parentTopicId = params.parentTopicId !== undefined
    ? String(params.parentTopicId || '').trim()
    : String(existing?.parent_topic_id || prevL3.parentTopicId || '').trim();

  const mergedL3 = {
    goal,
    rationale,
    parentTopicId,
    canonFacts: nextFacts,
    nextSteps,
    optionBranches: nextBranches,
    knownDefects: nextDefects,
    disputedPositions,
    ...(sycophancyFlip ? { sycophancyFlip } : {}),
    transformationLineage: lineage.slice(-24),
  };

  const linkedFiles = normalizeLinkedFiles(safeJsonParse(existing?.linked_files_json, []), params.linkedFiles);
  const prevMedia = safeJsonParse(existing?.linked_media_json, []);
  const mediaSet = new Set(prevMedia.map((x) => String(x || '').trim()).filter(Boolean));
  if (Array.isArray(params.linkedMedia)) {
    for (const m of params.linkedMedia) if (typeof m === 'string' && m.trim()) mediaSet.add(m.trim());
  }
  const linkedMedia = [...mediaSet].slice(0, 40);

  const prevAnchors = safeJsonParse(existing?.source_anchors_json, []);
  const anchors = [...prevAnchors];
  for (const a of params.sourceAnchors || []) {
    if (!a || typeof a !== 'object') continue;
    const sig = JSON.stringify(a);
    if (!anchors.some((x) => JSON.stringify(x) === sig)) anchors.push(a);
  }

  const maxHistWin = Number(cfg?.planes?.totalWeightWindow ?? 100);
  const prevHist = safeJsonParse(existing?.touch_history_json, []);
  const cutoff = Math.max(0, turnSeq - maxHistWin);
  const nextHist = [...new Set([...prevHist.filter((n) => Number(n) >= cutoff), turnSeq])].sort((a, b) => a - b);

  const topicId = existing ? existing.topic_id : (requestedId || makeTopicId(kind));
  const safeParentId = (parentTopicId && parentTopicId !== topicId) ? parentTopicId : '';
  const closedAt = CLOSED_STATES.has(state) ? (existing?.closed_at_turn ?? turnSeq) : null;
  const lastSource = String(params.source || existing?.last_source || '');
  const lastSessionUid = String(params.sessionUid || existing?.last_session_uid || '');
  // Never silently overwrite an existing card's isolation scope unless explicitly allowed
  const scopeSessionUid = existing
    ? (params.allowScopeChange && params.scopeSessionUid !== undefined
        ? String(params.scopeSessionUid || '').trim()
        : String(existing.scope_session_uid || '').trim())
    : String(params.scopeSessionUid || '').trim();
  const nextDirectTurn = directTouch
    ? turnSeq
    : Number(existing?.last_direct_touched_turn || existing?.last_touched_turn || turnSeq);

  db.prepare(`
    INSERT INTO chronicle_topics(
      topic_id, project_key, parent_topic_id, kind, module_tag, title, state, epistemic_status,
      superseded_by, interrupted_by, pinned, confidence, layer2_summary, layer3_json,
      linked_files_json, linked_media_json, source_anchors_json, last_source,
      last_session_uid, scope_session_uid, last_touched_turn, last_direct_touched_turn, touch_history_json,
      closed_at_turn, version, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(topic_id) DO UPDATE SET
      parent_topic_id = CASE WHEN excluded.parent_topic_id != '' THEN excluded.parent_topic_id ELSE chronicle_topics.parent_topic_id END,
      kind = excluded.kind,
      module_tag = excluded.module_tag,
      title = excluded.title,
      state = excluded.state,
      epistemic_status = excluded.epistemic_status,
      interrupted_by = COALESCE(excluded.interrupted_by, chronicle_topics.interrupted_by),
      pinned = excluded.pinned,
      confidence = excluded.confidence,
      layer2_summary = excluded.layer2_summary,
      layer3_json = excluded.layer3_json,
      linked_files_json = excluded.linked_files_json,
      linked_media_json = excluded.linked_media_json,
      source_anchors_json = excluded.source_anchors_json,
      last_source = CASE WHEN excluded.last_source != '' THEN excluded.last_source ELSE chronicle_topics.last_source END,
      last_session_uid = CASE WHEN excluded.last_session_uid != '' THEN excluded.last_session_uid ELSE chronicle_topics.last_session_uid END,
      scope_session_uid = excluded.scope_session_uid,
      last_touched_turn = MAX(chronicle_topics.last_touched_turn, excluded.last_touched_turn),
      last_direct_touched_turn = CASE WHEN ? = 1 THEN MAX(chronicle_topics.last_direct_touched_turn, excluded.last_direct_touched_turn) ELSE chronicle_topics.last_direct_touched_turn END,
      touch_history_json = excluded.touch_history_json,
      closed_at_turn = excluded.closed_at_turn,
      version = excluded.version,
      updated_at = excluded.updated_at
  `).run(
    topicId, projectKey, safeParentId, kind, moduleTag, title, state, epistemic,
    params.interruptedBy || null, pinned, confidence, layer2, JSON.stringify(mergedL3),
    JSON.stringify(linkedFiles), JSON.stringify(linkedMedia), JSON.stringify(anchors.slice(-24)),
    lastSource, lastSessionUid, scopeSessionUid, turnSeq, nextDirectTurn, JSON.stringify(nextHist),
    closedAt, nextVer, existing?.created_at || now, now,
    directTouch ? 1 : 0
  );

  // Hierarchical parent <-> child link (NEVER resets parent's direct touch clock!)
  if (safeParentId) {
    upsertChronicleLink(db, topicId, safeParentId, 'subtopic_of');
    // Relational auto-closure: if child reached verified/canon with 0 open defects and isn't obsolete
    if (
      state !== 'rejected_obsolete' && state !== 'superseded_archived'
      && (epistemic === 'user_canon' || epistemic === 'verified')
      && countOpenDefects(nextDefects) === 0
    ) {
      autoCloseParentDefects(db, safeParentId, turnSeq, title, actor);
    }
  }

  // Lateral interaction links (idempotent, symmetric dedupe, capped <= 4)
  if (Array.isArray(params.lateralTopicIds)) {
    for (const lid of params.lateralTopicIds) {
      if (lid && lid !== topicId && lid !== safeParentId) {
        upsertChronicleLink(db, topicId, lid, 'interacts');
      }
    }
  }
  if (params.interruptedBy && params.interruptedBy !== topicId) {
    upsertChronicleLink(db, topicId, params.interruptedBy, 'parks_for_acute');
  }
  if (Array.isArray(params.links)) {
    for (const lk of params.links) {
      if (lk && lk.toTopicId) {
        upsertChronicleLink(db, topicId, lk.toTopicId, lk.relation || 'interacts', { note: lk.note });
      }
    }
  }

  // Automatic conflict resolution: mark superseded old decision(s) without deleting history!
  const supersedeList = [
    ...(params.supersedesTopicId ? [params.supersedesTopicId] : []),
    ...(Array.isArray(params.supersededTopicIds) ? params.supersededTopicIds : []),
  ];
  for (const rawOld of supersedeList) {
    const oldId = String(rawOld || '').trim();
    if (!oldId || oldId === topicId) continue;
    const oldRow = db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(oldId);
    if (oldRow && !(isAutomated && oldRow.pinned === 1)) {
      const oVer = oldRow.version + 1;
      db.prepare(`
        UPDATE chronicle_topics
        SET state = 'superseded_archived', superseded_by = ?, closed_at_turn = ?, version = ?, updated_at = ?
        WHERE topic_id = ?
      `).run(topicId, turnSeq, oVer, now, oldId);
      const oldAfter = db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(oldId);
      saveRevision(db, oldAfter, `Superseded by ${topicId}`, actor);
      upsertChronicleLink(db, topicId, oldId, 'supersedes');
    }
  }

  const saved = db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(topicId);
  saveRevision(db, saved, note, actor);
  return {
    ok: true,
    action: existing ? 'updated' : 'created',
    directTouch,
    ...(blockedByOpenDefects ? { blockedByOpenDefects: true, openDefectsCount: openDefAfter } : {}),
    card: rowToCard(saved),
  };
}

/**
 * Reassigns a session (e.g. workspace-less `global-unassigned` chat) to a real project,
 * optionally migrating Chronicle cards created from that session as well.
 */
export function reassignSessionProject(db, cfg, opts = {}) {
  const sessionUid = String(opts.sessionUid || '').trim();
  const targetRaw = String(opts.targetProjectKey || opts.projectLabel || '').trim();
  if (!sessionUid || !targetRaw) return { ok: false, error: 'sessionUid and targetProjectKey are required.' };

  const targetKey = ensureProject(db, cfg, targetRaw);
  const pRow = db.prepare('SELECT label FROM projects WHERE project_key = ? LIMIT 1').get(targetKey);
  const sRes = db.prepare('UPDATE sessions SET project_key = ? WHERE session_uid = ?').run(targetKey, sessionUid);
  let movedCards = 0;
  if (opts.moveSessionCards !== false) {
    const cRes = db.prepare(
      'UPDATE chronicle_topics SET project_key = ? WHERE last_session_uid = ?'
    ).run(targetKey, sessionUid);
    movedCards = Number(cRes?.changes || 0);
  }
  return {
    ok: true,
    sessionUid,
    projectKey: targetKey,
    projectLabel: decodeLabelSafe(pRow?.label || targetKey),
    sessionUpdated: Number(sRes?.changes || 0) > 0,
    movedCards,
  };
}

/**
 * Store ephemeral Pre-Turn Radar promotions for a session WITHOUT mutating `chronicle_topics.state`.
 * Allows closed/archived cards to temporarily revive into Plane 1/2/3 when the user revisits them.
 */
export function setEphemeralRadarState(db, sessionUid, report = {}) {
  const sid = String(sessionUid || '').trim();
  if (!sid) return { ok: false, error: 'sessionUid is required.' };
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO ephemeral_radar_state(
      session_uid, activated_ids_json, shifted_away_ids_json,
      indirect_p2_ids_json, indirect_p3_ids_json, excluded_ids_json, rationale, computed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(session_uid) DO UPDATE SET
      activated_ids_json = excluded.activated_ids_json,
      shifted_away_ids_json = excluded.shifted_away_ids_json,
      indirect_p2_ids_json = excluded.indirect_p2_ids_json,
      indirect_p3_ids_json = excluded.indirect_p3_ids_json,
      excluded_ids_json = excluded.excluded_ids_json,
      rationale = excluded.rationale,
      computed_at = excluded.computed_at
  `).run(
    sid,
    JSON.stringify(report.activated || []),
    JSON.stringify(report.shiftedAway || []),
    JSON.stringify(report.indirectP2 || []),
    JSON.stringify(report.indirectP3 || []),
    JSON.stringify(report.excluded || []),
    redactText(String(report.rationale || ''), { maxLen: 300 }),
    now
  );
  return { ok: true, sessionUid: sid, computedAt: now };
}

/**
 * Fast, synchronous, ZERO-API-CALL local Pre-Turn Radar (`<25ms`) combining:
 * - `chronicle_fts` BM25 + token/file-path overlap over `(prevAssistantText + queryText)`
 * - Negation filter (`не трогай X`, `без X`, `without X`, `ignore X`)
 * - 1-hop `chronicle_links` graph expansion (`subtopic_of` parent -> P2, `supersedes`/`contradicts`/`parks_for_acute` -> P2, `interacts`/`refines` -> P3)
 * - Ephemeral storage (never mutates DB states or resets quarantine timers!)
 */
export function buildLocalPreTurnRadar(db, cfg, opts = {}) {
  const projectKey = String(opts.projectKey || '').trim();
  const sessionUid = String(opts.sessionUid || '').trim();
  const queryText = String(opts.queryText || '').trim();
  const prevAssistantText = String(opts.prevAssistantText || '').trim();
  if (!projectKey || !queryText) {
    return { ok: true, activated: [], revivedIds: [], indirectP2: [], indirectP3: [], excluded: [], revivedCount: 0, rationale: 'empty' };
  }

  const stopRe = /^(как|что|это|для|или|при|без|про|надо|можно|нужно|будет|есть|если|тоже|ещё|еще|там|тут|вот|все|всё|они|она|оно|просто|чтобы|потом|когда|уже|пока|очень|здесь|также|the|and|for|with|that|this|from|have|not|are|was|were|will|can|just|also|about|then|when)$/i;
  const tokenizeRadar = (txt, maxN) => [...new Set((String(txt || '').toLowerCase().match(/[a-zа-яё0-9_./-]{3,}/gi) || [])
    .map((t) => t.replace(/^[-./]+|[-./]+$/g, ''))
    .filter((t) => t.length >= 3 && !stopRe.test(t))
  )].slice(0, maxN);

  const queryTokens = tokenizeRadar(queryText, 20);
  const queryTokSet = new Set(queryTokens);
  // Previous assistant tail is ONLY a soft tie-breaker (for short replies) and must NEVER revive archived cards!
  const isShortFollowUp = queryTokens.length <= 4;
  const prevTokens = prevAssistantText
    ? tokenizeRadar(prevAssistantText.slice(-500), isShortFollowUp ? 12 : 6).filter((t) => !queryTokSet.has(t))
    : [];

  // Detect explicit negation clauses ("не трогай HUD", "without auth", "кроме тестов")
  const negatedTerms = [];
  const negRe = /(?:не\s+трога[йть]*|не\s+меня[йть]*|кроме|без\s+учёта|игнорируй|without\s+touching|don'?t\s+touch|ignore|skip)\s+([a-zа-яё0-9_.-]{3,32})/gi;
  for (const m of queryText.matchAll(negRe)) {
    negatedTerms.push(m[1].toLowerCase());
  }

  const radarPolicy = opts.policy || resolveChronicleMemoryPolicy(cfg, {
    projectKey,
    sessionUid,
    hostSource: opts.hostSource,
    scope: opts.scope,
    includeExternal: opts.includeExternal,
    externalSources: opts.externalSources,
  });
  const rawRows = db.prepare(
    'SELECT topic_id, title, module_tag, state, epistemic_status, layer2_summary, layer3_json, linked_files_json, parent_topic_id, last_source, last_session_uid, scope_session_uid, source_anchors_json FROM chronicle_topics WHERE project_key = ? LIMIT 600'
  ).all(projectKey);
  const allRows = filterRowsByChroniclePolicy(rawRows, radarPolicy);
  if (!allRows.length) {
    return { ok: true, activated: [], revivedIds: [], indirectP2: [], indirectP3: [], excluded: [], revivedCount: 0, rationale: 'no_cards' };
  }
  const allowedRowIdSet = new Set(allRows.map((r) => r.topic_id));

  const scored = [];
  const excluded = new Set();

  // FTS5 BM25 boost driven by the user's actual query tokens (fallback to prevTokens only on short confirmations)
  const ftsScoreMap = new Map();
  const queryFtsHits = new Set();
  const ftsSeed = queryTokens.length ? queryTokens : prevTokens;
  if (ftsSeed.length) {
    try {
      const ftsExpr = ftsSeed
        .slice(0, 10)
        .map((t) => `"${t.replace(/"/g, '')}"*`)
        .join(' OR ');
      const hits = db.prepare(`
        SELECT t.topic_id, bm25(chronicle_fts, 2.5, 1.5, 1.0, 0.8) AS raw_bm25
        FROM chronicle_fts
        JOIN chronicle_topics t ON t.rowid = chronicle_fts.rowid
        WHERE t.project_key = ? AND chronicle_fts MATCH ?
        ORDER BY raw_bm25 ASC LIMIT 40
      `).all(projectKey, ftsExpr).filter((h) => allowedRowIdSet.has(h.topic_id)).slice(0, 12);
      for (const h of hits) {
        const boost = Math.max(0.5, 4.0 / (1 + Math.abs(Number(h.raw_bm25 || 0)) * 0.25));
        ftsScoreMap.set(h.topic_id, queryTokens.length ? boost : boost * 0.45);
        if (queryTokens.length) queryFtsHits.add(h.topic_id);
      }
    } catch {}
  }

  const queryLow = queryText.toLowerCase();
  for (const r of allRows) {
    const titleLow = String(r.title || '').toLowerCase();
    const modLow = String(r.module_tag || '').toLowerCase();
    const idLow = String(r.topic_id || '').toLowerCase();
    if (negatedTerms.some((nt) => titleLow.includes(nt) || (modLow && modLow.includes(nt)))) {
      excluded.add(r.topic_id);
      continue;
    }
    const isClosed = CLOSED_STATES.has(r.state);
    let score = ftsScoreMap.get(r.topic_id) || 0;
    let queryFileHit = false;
    const queryIdHit = Boolean(idLow && queryLow.includes(idLow));
    if (queryIdHit) score += 6.0;
    const files = safeJsonParse(r.linked_files_json, []);
    for (const f of files) {
      const base = String(f || '').split('/').pop()?.toLowerCase() || '';
      if (base.length >= 4 && queryLow.includes(base)) {
        score += 4.5;
        queryFileHit = true;
      }
    }
    const l3 = safeJsonParse(r.layer3_json, {});
    const factBlob = (Array.isArray(l3.canonFacts) ? l3.canonFacts.map((x) => x?.text || x).join(' ') : '').toLowerCase();
    const hay = `${titleLow} ${modLow} ${String(r.layer2_summary || '').toLowerCase()} ${factBlob}`;
    let queryTitleHits = 0;
    let queryTokHits = 0;
    let prevTokHits = 0;
    for (const tok of queryTokens) {
      if (tok.length < 3) continue;
      if (titleLow.includes(tok)) { score += 1.7; queryTitleHits++; queryTokHits++; }
      else if (modLow && modLow === tok) { score += 1.4; queryTokHits++; }
      else if (hay.includes(tok)) { score += 0.65; queryTokHits++; }
    }
    if (!isClosed) {
      for (const tok of prevTokens) {
        if (tok.length < 3) continue;
        if (titleLow.includes(tok)) { score += isShortFollowUp ? 0.9 : 0.4; prevTokHits++; }
        else if (hay.includes(tok)) { score += isShortFollowUp ? 0.35 : 0.15; prevTokHits++; }
      }
    }
    const epMult = r.epistemic_status === 'user_canon' ? 1.18
      : r.epistemic_status === 'verified' ? 1.08
      : r.epistemic_status === 'disputed' || r.epistemic_status === 'refuted' ? 0.65
      : 0.92;
    const weightedScore = score * epMult;
    if (isClosed) {
      // Closed/archived cards require DIRECT match in user's query (never revived by prevAssistantText noise!)
      const hasDirectQuerySignal = queryIdHit || queryFileHit || queryTitleHits >= 1 || (queryTokHits >= 2 && queryFtsHits.has(r.topic_id));
      if (hasDirectQuerySignal && score >= 2.0) {
        scored.push({ topicId: r.topic_id, score: weightedScore, isClosed: true, parentId: String(r.parent_topic_id || '') });
      }
    } else if (score >= 1.8 && (queryTokHits >= 1 || prevTokHits >= 1 || ftsScoreMap.has(r.topic_id))) {
      scored.push({ topicId: r.topic_id, score: weightedScore, isClosed: false, parentId: String(r.parent_topic_id || '') });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const activated = scored.slice(0, 4).map((x) => x.topicId);
  const actSet = new Set(activated);
  const indirectP2 = new Set();
  const indirectP3 = new Set();

  // Direct parent lifting (M05: "откуда ноги растут" -> Plane 2!) — restricted to policy-visible IDs
  for (const hit of scored.slice(0, 4)) {
    if (hit.parentId && allowedRowIdSet.has(hit.parentId) && !actSet.has(hit.parentId) && !excluded.has(hit.parentId)) {
      indirectP2.add(hit.parentId);
    }
  }

  // 1-hop graph expansion via chronicle_links — restricted to policy-visible IDs (no excluded title/ID leak!)
  if (activated.length) {
    const exp = expandLinkedTopics(db, activated, { allowedKeys: new Set([projectKey]) });
    for (const n of exp.neighbors) {
      if (!allowedRowIdSet.has(n.topicId) || actSet.has(n.topicId) || excluded.has(n.topicId)) continue;
      if (n.relation === 'subtopic_of' || n.relation === 'supersedes' || n.relation === 'contradicts_parallel' || n.relation === 'parks_for_acute') {
        indirectP2.add(n.topicId);
      } else {
        indirectP3.add(n.topicId);
      }
    }
  }

  const revivedIds = scored.slice(0, 4).filter((x) => x.isClosed).map((x) => x.topicId);
  const revivedCount = revivedIds.length;
  const report = {
    activated,
    revivedIds,
    shiftedAway: [],
    indirectP2: [...indirectP2].slice(0, 6),
    indirectP3: [...indirectP3].filter((id) => !indirectP2.has(id)).slice(0, 6),
    excluded: [...excluded],
    rationale: activated.length
      ? `Local graph+FTS radar matched ${activated.length} topic(s), +${indirectP2.size} P2 parent/graph link(s)`
      : 'no strong radar match',
  };
  if (sessionUid && opts.persist !== false) {
    setEphemeralRadarState(db, sessionUid, report);
  }
  return { ok: true, ...report, revivedCount };
}

function computeRollingDensities(card, currentTurn, activeWin = 10, totalWin = 100) {
  const hist = Array.isArray(card.touchHistory) && card.touchHistory.length
    ? card.touchHistory
    : (card.lastTouchedTurn > 0 ? [card.lastTouchedTurn] : []);
  const cutA = Math.max(0, currentTurn - activeWin);
  const cutT = Math.max(0, currentTurn - totalWin);
  let d10 = 0;
  let d100 = 0;
  for (const t of hist) {
    const v = Number(t);
    if (v >= cutT) d100++;
    if (v >= cutA) d10++;
  }
  return { activeDensity10: d10, totalWeight100: d100 };
}

/**
 * Shared deterministic M05 v1.29/v1.30 3-plane + quarantine classifier used by BOTH
 * `buildChronicleShowcase` (MCP / hooks) AND `listChronicleCardsByPlanes` (AntiGravity & HUD UI)!
 * Enforces:
 * - Dual step clock (`lastDirectTouchedTurn` vs `lastTouchedTurn`)
 * - Thresholds `3 / 8 / 15`, indirect highlight `2`, completed quarantine `10`
 * - Rolling density tie-breakers (`10 / 100`)
 * - Ephemeral Pre-Turn Radar promotions with honest transparency label
 * - Automatic parent placement on Plane 2 when a child subtopic sits on Plane 1
 */
function classifyCardsIntoPlanes(db, cards, cfg, opts = {}) {
  const planesCfg = cfg?.planes || {};
  const p1Max = Number(planesCfg.plane1MaxSteps ?? 3);
  const p2Max = Number(planesCfg.plane2MaxSteps ?? 8);
  const p3Max = Number(planesCfg.plane3MaxSteps ?? 15);
  const indirectWin = Number(planesCfg.indirectHighlightSteps ?? 2);
  const quarantineSteps = Number(planesCfg.completedQuarantineSteps ?? 10);
  const activeWin = Number(planesCfg.activeDensityWindow ?? 10);
  const totalWin = Number(planesCfg.totalWeightWindow ?? 100);
  const forUi = Boolean(opts.forUi);

  const currentTurn = cards.reduce((mx, c) => Math.max(mx, c.lastTouchedTurn, c.lastDirectTouchedTurn), 0);

  let radar = { activated: new Set(), shiftedAway: new Set(), indirectP2: new Set(), indirectP3: new Set(), excluded: new Set(), hasActive: false };
  if (opts.radarOverride && typeof opts.radarOverride === 'object') {
    const act = Array.isArray(opts.radarOverride.activated) ? opts.radarOverride.activated : [];
    const ip2 = Array.isArray(opts.radarOverride.indirectP2) ? opts.radarOverride.indirectP2 : [];
    const ip3 = Array.isArray(opts.radarOverride.indirectP3) ? opts.radarOverride.indirectP3 : [];
    const sa = Array.isArray(opts.radarOverride.shiftedAway) ? opts.radarOverride.shiftedAway : [];
    const ex = Array.isArray(opts.radarOverride.excluded) ? opts.radarOverride.excluded : [];
    radar = {
      activated: new Set(act),
      shiftedAway: new Set(sa),
      indirectP2: new Set(ip2),
      indirectP3: new Set(ip3),
      excluded: new Set(ex),
      hasActive: act.length + ip2.length + ip3.length > 0,
    };
  } else if (opts.sessionUid) {
    const rRow = db.prepare('SELECT * FROM ephemeral_radar_state WHERE session_uid = ?').get(opts.sessionUid);
    if (rRow) {
      const act = safeJsonParse(rRow.activated_ids_json, []);
      const ip2 = safeJsonParse(rRow.indirect_p2_ids_json, []);
      const ip3 = safeJsonParse(rRow.indirect_p3_ids_json, []);
      const sa = safeJsonParse(rRow.shifted_away_ids_json, []);
      const ex = safeJsonParse(rRow.excluded_ids_json, []);
      radar = {
        activated: new Set(act),
        shiftedAway: new Set(sa),
        indirectP2: new Set(ip2),
        indirectP3: new Set(ip3),
        excluded: new Set(ex),
        hasActive: act.length + ip2.length + ip3.length > 0,
      };
    }
  }

  // Build parent lookup from both `parentTopicId` column & `chronicle_links(subtopic_of)`
  // Restrict links/parents to cards visible under the active memory policy so excluded IDs/titles never leak!
  const visibleIdSet = new Set(cards.map((c) => c.topicId));
  const linkInfo = expandLinkedTopics(db, cards.map((c) => c.topicId));

  const handoffs = [];
  const plane1 = [];
  const plane2 = [];
  const plane3 = [];
  const quarantine = [];
  const archived = [];

  for (const c of cards) {
    if (!forUi && radar.excluded.has(c.topicId)) continue;
    const directDelta = Math.max(0, currentTurn - (c.lastDirectTouchedTurn || c.lastTouchedTurn));
    const touchDelta = Math.max(0, currentTurn - c.lastTouchedTurn);
    const hasRecentIndirect = c.lastTouchedTurn > (c.lastDirectTouchedTurn || 0) && touchDelta <= indirectWin;
    const density = computeRollingDensities(c, currentTurn, activeWin, totalWin);
    const links = (linkInfo.bySeed.get(c.topicId) || []).filter((l) => visibleIdSet.has(l.topicId));
    const rawParentId = c.parentTopicId || linkInfo.parentByChild.get(c.topicId) || '';
    const parentId = (rawParentId && visibleIdSet.has(rawParentId)) ? rawParentId : '';
    const enriched = {
      ...c,
      parentTopicId: parentId,
      directStepsAgo: directDelta,
      stepsAgo: touchDelta,
      activeDensity10: density.activeDensity10,
      totalWeight100: density.totalWeight100,
      links,
      openDefectsCount: countOpenDefects(c),
      factCount: c.layer3.canonFacts.length,
    };

    if (c.kind === 'handoff' && OPEN_STATES.has(c.state)) {
      if (forUi) plane1.push({ card: enriched, revived: '' });
      else handoffs.push(enriched);
      continue;
    }

    const isClosed = CLOSED_STATES.has(c.state);
    const isSettled = isTopicCompletedAndSettled(c);

    // 1. Ephemeral radar promotions (with honest transparency label!)
    if (radar.activated.has(c.topicId)) {
      const revived = isClosed
        ? 'REVIVED_FROM_ARCHIVE'
        : (directDelta > p1Max ? 'RADAR_LIFTED' : 'RADAR_FOCUS');
      plane1.push({ card: { ...enriched, radarNote: revived }, revived });
      continue;
    }
    if (radar.indirectP2.has(c.topicId)) {
      const revived = isClosed ? 'REVIVED_P2' : 'RADAR_P2';
      plane2.push({ card: { ...enriched, radarNote: revived }, revived });
      continue;
    }
    if (radar.indirectP3.has(c.topicId)) {
      const revived = isClosed ? 'REVIVED_P3' : 'RADAR_P3';
      plane3.push({ card: { ...enriched, radarNote: revived }, revived });
      continue;
    }

    // 2. Closed cards -> 10-step quarantine -> deep archive
    if (isClosed) {
      const closedDelta = c.closedAtTurn !== null ? Math.max(0, currentTurn - c.closedAtTurn) : directDelta;
      if (closedDelta <= quarantineSteps) {
        quarantine.push({ ...enriched, inQuarantine: true, quarantineRemaining: quarantineSteps - closedDelta });
      } else {
        archived.push({ ...enriched, inQuarantine: false });
      }
      continue;
    }

    // 3. Pinned active canon/rules stay on Plane 1 — EXCEPT explicit `deferred_backlog` cards
    //    (still locked against automated edits/deletion, staying on Plane 3 until radar lifts them!)
    if (c.pinned && c.state !== 'deferred_backlog' && !radar.shiftedAway.has(c.topicId)) {
      plane1.push({ card: enriched, revived: '' });
      continue;
    }

    // 4. Settled (verified/canon non-pinned) decisions/facts cool faster once directDelta > p1Max
    if (isSettled && directDelta > p1Max) {
      if (directDelta <= p2Max) plane2.push({ card: enriched, revived: '' });
      else plane3.push({ card: enriched, revived: '' });
      continue;
    }

    // 5. Open unfinished cards: NEVER lost until explicitly closed!
    if (c.state === 'deferred_backlog') {
      if (forUi && currentTurn <= p2Max) plane2.push({ card: enriched, revived: '' });
      else plane3.push({ card: enriched, revived: '' });
    } else if (c.state === 'parked_needs_return' || c.state === 'disputed_awaiting_proof') {
      if (directDelta <= p2Max) plane2.push({ card: enriched, revived: '' });
      else plane3.push({ card: enriched, revived: '' });
    } else if (
      !radar.shiftedAway.has(c.topicId)
      && (c.state === 'foreground_active' || c.state === 'active_defect_subtask')
      && (directDelta <= p1Max || (c.openDefectsCount > 0 && directDelta <= p1Max + 2))
    ) {
      plane1.push({ card: enriched, revived: '' });
    } else if (directDelta <= p2Max) {
      plane2.push({ card: enriched, revived: '' });
    } else if (directDelta <= p3Max || (hasRecentIndirect && !radar.hasActive)) {
      plane3.push({ card: enriched, revived: hasRecentIndirect ? 'INDIRECT_TOUCH' : '' });
    } else {
      plane3.push({ card: enriched, revived: '' });
    }
  }

  // Auto parent-on-Plane-2 rule (M05 v1.29): if a child subtopic sits on Plane 1
  // and its parent wasn't directly touched on this exact turn (`directStepsAgo >= 1`),
  // move parent onto Plane 2 ("откуда ноги растут")!
  const p1ParentIds = new Set(
    plane1.map((x) => x.card.parentTopicId).filter(Boolean)
  );
  if (p1ParentIds.size) {
    const moveToP2 = (arr) => {
      for (let i = arr.length - 1; i >= 0; i--) {
        const it = arr[i];
        const card = it.card || it;
        if (p1ParentIds.has(card.topicId) && !card.pinned && card.directStepsAgo >= 1) {
          arr.splice(i, 1);
          if (!plane2.some((x) => x.card.topicId === card.topicId)) {
            plane2.push({ card: { ...card, radarNote: 'PARENT_OF_ACTIVE' }, revived: 'PARENT_CONTEXT' });
          }
        }
      }
    };
    moveToP2(plane1);
    moveToP2(plane3);
  }

  // Strict-weak-order (transitive) sort: pinned -> 6-step recency bucket -> trust (`user_canon > verified > unverified`) -> exact step -> density
  const epistemicRank = (ep) => (
    ep === 'user_canon' ? 0 : ep === 'verified' ? 1 : ep === 'unverified' ? 2 : ep === 'disputed' ? 3 : 4
  );
  const stepBucket = (s) => Math.floor(Math.max(0, Number(s ?? 99)) / 6);
  const byPriority = (a, b) => {
    const ca = a.card || a;
    const cb = b.card || b;
    if (Boolean(cb.pinned) !== Boolean(ca.pinned)) return cb.pinned ? 1 : -1;
    const bDiff = stepBucket(ca.directStepsAgo) - stepBucket(cb.directStepsAgo);
    if (bDiff !== 0) return bDiff;
    const epDiff = epistemicRank(ca.epistemicStatus) - epistemicRank(cb.epistemicStatus);
    if (epDiff !== 0) return epDiff;
    if (ca.directStepsAgo !== cb.directStepsAgo) return ca.directStepsAgo - cb.directStepsAgo;
    if (cb.activeDensity10 !== ca.activeDensity10) return cb.activeDensity10 - ca.activeDensity10;
    if (cb.totalWeight100 !== ca.totalWeight100) return cb.totalWeight100 - ca.totalWeight100;
    return String(cb.updatedAt || '').localeCompare(String(ca.updatedAt || ''));
  };
  plane1.sort(byPriority);
  plane2.sort(byPriority);
  plane3.sort(byPriority);

  return { currentTurn, handoffs, plane1, plane2, plane3, quarantine, archived, radarExcluded: [...radar.excluded] };
}

function formatL1Line(c, revivedTag = '') {
  const factsN = c.layer3.canonFacts.length;
  const rejN = c.layer3.rejectedAlternatives.length;
  const openDef = countOpenDefects(c);
  const meta = [c.state, c.epistemicStatus];
  if (c.moduleTag) meta.push(`mod:${c.moduleTag}`);
  if (factsN) meta.push(`${factsN} facts`);
  if (rejN) meta.push(`${rejN} rejected`);
  if (openDef) meta.push(`!${openDef} defects`);
  if (c.parentTopicId) meta.push(`parent:${c.parentTopicId}`);
  if (c.lastSource) meta.push(c.lastSource);
  if (c.pinned) meta.push('PINNED');
  if (c.interruptedBy) meta.push(`parked_by:${c.interruptedBy}`);
  if (revivedTag) meta.push(revivedTag);
  return `- [${c.topicId}] ${c.title} (${meta.join(' · ')})`;
}

function formatL2Block(c, revivedTag = '') {
  const lines = [formatL1Line(c, revivedTag)];
  if (c.layer2Summary) lines.push(`  Summary: ${c.layer2Summary}`);
  const depthHints = [];
  if (c.layer3.canonFacts.length) depthHints.push(`фактов: ${c.layer3.canonFacts.length}`);
  if (c.layer3.rejectedAlternatives.length) {
    depthHints.push(`отвергнуто: ${c.layer3.rejectedAlternatives.map((r) => `«${r.title.slice(0, 32)}»`).slice(0, 3).join(', ')}`);
  }
  const openDefs = c.layer3.knownDefects.filter((d) => d.status !== 'resolved');
  if (openDefs.length) {
    depthHints.push(`дефекты: ${openDefs.map((d) => `«${d.title.slice(0, 32)}»`).slice(0, 3).join(', ')}`);
  }
  if (depthHints.length) lines.push(`  L3: ${depthHints.join(' | ')}`);
  if (c.layer3.adoptedBranch) {
    lines.push(`  Adopted: ${c.layer3.adoptedBranch.title}${c.layer3.adoptedBranch.summary ? ` — ${c.layer3.adoptedBranch.summary.slice(0, 140)}` : ''}`);
  }
  if (c.linkedFiles.length) lines.push(`  Files: ${c.linkedFiles.slice(0, 6).join(', ')}`);
  return lines.join('\n');
}

function formatL3Block(c, revivedTag = '', titleMap = null) {
  // Whole-card atomicity: NEVER slice canonFacts/PRO/CON/reasons mid-card (prevents illusion of completeness!).
  const liftedBanner = revivedTag === 'REVIVED_FROM_ARCHIVE'
    ? ` [REVIVED_FROM_ARCHIVE · статус: ${c.state} — поднято Быстрым Радаром на 1-й план]`
    : (revivedTag === 'RADAR_LIFTED'
      ? ` [RADAR_LIFTED · статус: ${c.state} — поднято Быстрым Радаром на 1-й план]`
      : (revivedTag ? ` [${revivedTag}]` : ''));
  const lines = [`### [${c.topicId}] ${c.title}${liftedBanner}`];
  lines.push(`State: ${c.state} | Trust: ${c.epistemicStatus} | Kind: ${c.kind}${c.moduleTag ? ` | Module: ${c.moduleTag}` : ''}${c.parentTopicId ? ` | Parent: ${c.parentTopicId}` : ''}${c.pinned ? ' | PINNED' : ''}${c.lastSource ? ` | Source: ${c.lastSource}` : ''}`);
  if (c.layer3.goal) lines.push(`Goal: ${c.layer3.goal}`);
  if (c.layer2Summary) lines.push(`Summary: ${c.layer2Summary}`);
  if (c.layer3.rationale) lines.push(`Rationale: ${c.layer3.rationale}`);
  if (c.layer3.canonFacts.length) {
    lines.push('Canon facts:');
    for (const f of c.layer3.canonFacts) {
      const suf = formatStepSuffix(f.steps);
      lines.push(`  [${f.id}] ${f.text}${suf ? ' ' + suf : ''}`);
    }
  }
  if (c.layer3.adoptedBranch) {
    const ab = c.layer3.adoptedBranch;
    lines.push(`Adopted branch: ${ab.title}${ab.summary ? ` — ${ab.summary}` : ''}`);
    if (ab.pros?.length) lines.push(`  PRO: ${ab.pros.join('; ')}`);
    if (ab.cons?.length) lines.push(`  CON: ${ab.cons.join('; ')}`);
  }
  if (c.layer3.rejectedAlternatives.length) {
    lines.push('Rejected directives (do NOT re-propose without new evidence):');
    for (const r of c.layer3.rejectedAlternatives) {
      const flaw = r.cons?.length ? ` — Изъян: ${r.cons.join(', ')}` : '';
      const why = r.reason ? ` | Причина: ${r.reason}` : '';
      const st = r.step ? ` [шаг #${r.step}]` : '';
      lines.push(`  - Отвергнуто: «${r.title}»${flaw}${why}${st}`);
    }
  }
  if (c.layer3.sycophancyFlip) {
    const sf = c.layer3.sycophancyFlip;
    lines.push(`⚠ DISPUTED 180° FLIP (verify with physical proof!): was "${sf.originalClaim}" -> flipped to "${sf.flippedClaim}"`);
  }
  if (c.layer3.knownDefects.length) {
    lines.push('Defects:');
    for (const d of c.layer3.knownDefects) {
      if (!d) continue;
      lines.push(`  - [${d.status || 'open'}] ${d.title}${d.resolutionNote ? ` (${d.resolutionNote})` : ''}`);
    }
  }
  if (c.layer3.nextSteps.length) {
    lines.push(`Next steps: ${c.layer3.nextSteps.join(' -> ')}`);
  }
  if (c.links?.length) {
    const activeLinks = c.links.filter((l) => l.relation !== 'supersedes' && l.relation !== 'superseded_by');
    if (activeLinks.length) {
      const fmtLink = (l) => {
        const rawT = titleMap?.get(l.topicId);
        const shortT = rawT ? ` «${rawT.length > 36 ? rawT.slice(0, 35) + '…' : rawT}»` : '';
        return `${l.relation}:${l.topicId}${shortT}`;
      };
      const extraLinks = activeLinks.length > 6 ? ` (+${activeLinks.length - 6} more)` : '';
      lines.push(`Links: ${activeLinks.slice(0, 6).map(fmtLink).join(', ')}${extraLinks}`);
    }
  }
  if (c.linkedFiles.length) lines.push(`Files: ${c.linkedFiles.join(', ')}`);
  if (c.linkedMedia.length) lines.push(`Media refs (use memory_media): ${c.linkedMedia.join(', ')}`);
  if (c.layer3.transformationLineage.length) {
    const linCount = (c.directStepsAgo ?? 0) <= 1 ? 2 : 1;
    lines.push(`Lineage: ${c.layer3.transformationLineage.slice(-linCount).join(' | ')}`);
  }
  return lines.join('\n');
}

/**
 * Lists Chronicle cards grouped cleanly by honest M05 v1.29/v1.30 step-based cooling:
 * - `plane1`: active focus (`0..3` direct steps), pinned rules, active handoff & radar-lifted cards
 * - `plane2`: cooled (`4..8` steps), parked/disputed, and auto-lifted parent context cards
 * - `plane3`: open radar (`9..15+` steps & deferred backlog — never forgotten until explicitly closed!)
 * - `archive`: 10-step quarantine (tagged `inQuarantine: true`) + deep archived/superseded cards
 */
export function listChronicleCardsByPlanes(db, opts = {}) {
  const rawProj = String(opts.projectKey || opts.workspace || '').trim();
  const limit = Math.max(10, Math.min(300, Number(opts.limit || 160)));
  let resolvedProj = '';
  if (rawProj && rawProj !== 'all') {
    const hit = db.prepare(
      'SELECT project_key FROM projects WHERE project_key = ? OR LOWER(label) = LOWER(?) LIMIT 1'
    ).get(rawProj, rawProj);
    resolvedProj = hit ? hit.project_key : rawProj;
  }

  const fetchLimit = Math.max(400, limit * 3);
  const rows = resolvedProj
    ? db.prepare(`
        SELECT c.*, p.label AS project_label
        FROM chronicle_topics c
        LEFT JOIN projects p ON p.project_key = c.project_key
        WHERE c.project_key = ?
        ORDER BY c.pinned DESC, c.last_direct_touched_turn DESC, c.updated_at DESC
        LIMIT ?
      `).all(resolvedProj, fetchLimit)
    : db.prepare(`
        SELECT c.*, p.label AS project_label
        FROM chronicle_topics c
        LEFT JOIN projects p ON p.project_key = c.project_key
        ORDER BY c.pinned DESC, c.last_direct_touched_turn DESC, c.updated_at DESC
        LIMIT ?
      `).all(fetchLimit);

  const policy = opts.policy || resolveChronicleMemoryPolicy(opts.cfg || null, {
    projectKey: resolvedProj,
    sessionUid: opts.sessionUid || '',
    hostSource: opts.hostSource,
    scope: opts.scope,
    includeExternal: opts.includeExternal,
    externalSources: opts.externalSources,
  });
  const filteredRows = filterRowsByChroniclePolicy(rows, policy).slice(0, limit);

  const rawCards = filteredRows.map((r) => ({
    ...rowToCard(r),
    projectLabel: decodeLabelSafe(r.project_label || r.project_key),
  }));

  const classified = classifyCardsIntoPlanes(db, rawCards, opts.cfg || null, {
    sessionUid: opts.sessionUid || '',
    forUi: true,
  });

  const plane1 = classified.plane1.map((x) => x.card);
  const plane2 = classified.plane2.map((x) => x.card);
  const plane3 = classified.plane3.map((x) => x.card);
  const quarantine = classified.quarantine;
  const archive = [...classified.quarantine, ...classified.archived];

  const projects = db.prepare(`
    SELECT p.project_key AS projectKey, p.label AS label,
           (SELECT COUNT(*) FROM chronicle_topics c WHERE c.project_key = p.project_key AND coalesce(c.scope_session_uid, '') = '') AS cardCount,
           (SELECT COUNT(*) FROM sessions s WHERE s.project_key = p.project_key AND coalesce(s.is_subagent, 0) = 0) AS sessionCount
    FROM projects p
    WHERE p.project_key IN (SELECT DISTINCT project_key FROM chronicle_topics)
       OR p.project_key IN (SELECT project_key FROM sessions GROUP BY project_key HAVING COUNT(*) >= 1)
    ORDER BY cardCount DESC, sessionCount DESC, label ASC
    LIMIT 60
  `).all().map((pr) => ({ ...pr, label: decodeLabelSafe(pr.label) }));

  let filterProjectLabel = '';
  let siblingChatsCount = 0;
  const sourceCounts = { agy: { sessions: 0, cards: 0 }, codex: { sessions: 0, cards: 0 }, claude: { sessions: 0, cards: 0 } };
  if (resolvedProj) {
    const pRow = db.prepare('SELECT label FROM projects WHERE project_key = ? LIMIT 1').get(resolvedProj);
    filterProjectLabel = decodeLabelSafe(pRow?.label || resolvedProj);
    const bySrcSess = db.prepare(
      'SELECT source, COUNT(*) AS n FROM sessions WHERE project_key = ? AND coalesce(is_subagent, 0) = 0 GROUP BY source'
    ).all(resolvedProj);
    for (const sr of bySrcSess) {
      const k = String(sr.source || '').toLowerCase();
      if (sourceCounts[k]) sourceCounts[k].sessions = Number(sr.n || 0);
    }
    const bySrcCard = db.prepare(
      "SELECT last_source AS source, COUNT(*) AS n FROM chronicle_topics WHERE project_key = ? AND coalesce(scope_session_uid, '') = '' GROUP BY last_source"
    ).all(resolvedProj);
    for (const cr of bySrcCard) {
      const k = String(cr.source || '').toLowerCase();
      if (sourceCounts[k]) sourceCounts[k].cards = Number(cr.n || 0);
    }
    if (policy.isChatIsolated) {
      siblingChatsCount = 1;
    } else {
      const allowSet = new Set(policy.allowedSources);
      siblingChatsCount = bySrcSess
        .filter((sr) => allowSet.has(String(sr.source || '').toLowerCase()))
        .reduce((acc, sr) => acc + Number(sr.n || 0), 0);
    }
  }

  return {
    ok: true,
    filterProjectKey: resolvedProj || 'all',
    filterProjectLabel,
    siblingChatsCount,
    memoryPolicy: policy,
    policySig: buildPolicySignature(policy),
    sourceCounts,
    currentTurn: classified.currentTurn,
    counts: {
      plane1: plane1.length,
      plane2: plane2.length,
      plane3: plane3.length,
      quarantine: quarantine.length,
      archive: archive.length,
      total: plane1.length + plane2.length + plane3.length + archive.length,
    },
    plane1,
    plane2,
    plane3,
    quarantine,
    archive,
    projects,
  };
}

/**
 * Build the 3-plane Chronicle Showcase (`DOC-REV-CHRONICLER-V30`):
 * - Supports lazy single-card L3 drill-down via `focusItemId`
 * - Preserves ALL open topics (at least Layer 1 line — zero accidental forgetting!)
 * - Applies ephemeral Pre-Turn Radar archive revivals with transparency notes & parent-on-P2
 * - Adaptive preset token budgets: compact (~1.4K) | balanced (~3.5K, default) | deep (~7K)
 */
export function buildChronicleShowcase(db, cfg, params = {}) {
  if (params.focusItemId) {
    const row = db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(String(params.focusItemId).trim());
    if (!row) return { ok: false, error: `Topic not found: ${params.focusItemId}` };
    const rowScope = String(row.scope_session_uid || '').trim();
    const callerSess = String(params.sessionUid || '').trim();
    if (rowScope && rowScope !== callerSess) {
      return { ok: false, error: `Topic ${params.focusItemId} is isolated to a different chat session.` };
    }
    const card = rowToCard(row);
    const exp = expandLinkedTopics(db, [card.topicId]);
    const rawLinks = exp.bySeed.get(card.topicId) || [];
    card.links = rawLinks.filter((l) => {
      const lr = db.prepare('SELECT scope_session_uid FROM chronicle_topics WHERE topic_id = ?').get(l.topicId);
      const ls = String(lr?.scope_session_uid || '').trim();
      return !ls || ls === callerSess;
    });
    const revisions = db.prepare(
      'SELECT version, change_reason, actor, created_at FROM chronicle_revisions WHERE topic_id = ? ORDER BY version DESC LIMIT 12'
    ).all(card.topicId);
    const links = db.prepare(
      'SELECT from_topic_id, to_topic_id, relation, note FROM chronicle_links WHERE from_topic_id = ? OR to_topic_id = ?'
    ).all(card.topicId, card.topicId);
    const rendered = sanitizePromptTags(formatL3Block(card));
    return {
      ok: true,
      mode: 'focus_l3',
      card,
      revisions,
      links,
      rendered,
      approxTokens: estimateTokens(rendered),
    };
  }

  const scope = String(params.scope || 'project').toLowerCase();
  const preset = PRESET_CHAR_BUDGETS[params.preset] ? params.preset : (cfg?.showcasePreset || 'balanced');
  const charBudget = PRESET_CHAR_BUDGETS[preset] || PRESET_CHAR_BUDGETS.balanced;
  const planesCfg = cfg?.planes || {};
  const quarantineSteps = Number(planesCfg.completedQuarantineSteps ?? 10);
  const parallelHours = Number(planesCfg.parallelChatHours ?? 24);

  let projectKey = '';
  const rawWs = String(params.workspace || params.projectKey || '').trim();
  if (rawWs && rawWs !== 'all') {
    const direct = db.prepare(
      'SELECT project_key FROM projects WHERE project_key = ? OR LOWER(label) = LOWER(?) LIMIT 1'
    ).get(rawWs, rawWs);
    projectKey = direct ? direct.project_key : resolveProjectKey(rawWs, { skipGit: true }).projectKey;
  } else if (params.sessionUid) {
    const s = db.prepare('SELECT project_key FROM sessions WHERE session_uid = ?').get(params.sessionUid);
    if (s?.project_key) projectKey = s.project_key;
  }

  const policy = params.policy || resolveChronicleMemoryPolicy(cfg, {
    projectKey,
    sessionUid: params.sessionUid || '',
    hostSource: params.hostSource,
    scope: (params.scope === 'chat' || params.scope === 'session') ? 'chat' : undefined,
    forceScope: params.forceScope,
    includeExternal: params.includeExternal,
    externalSources: params.externalSources,
  });
  const allowedSrcSet = new Set(policy.allowedSources);

  const parallelCutoff = new Date(Date.now() - parallelHours * 3600e3).toISOString();
  const rawParallelRows = policy.isChatIsolated
    ? []
    : (projectKey
        ? db.prepare(`
            SELECT session_uid, source, title, git_branch, originator, last_activity_at, turn_count
            FROM sessions
            WHERE project_key = ? AND is_subagent = 0 AND last_activity_at >= ? AND session_uid != ?
            ORDER BY last_activity_at DESC LIMIT 12
          `).all(projectKey, parallelCutoff, params.sessionUid || '')
        : db.prepare(`
            SELECT session_uid, source, title, git_branch, originator, last_activity_at, turn_count
            FROM sessions
            WHERE is_subagent = 0 AND last_activity_at >= ?
            ORDER BY last_activity_at DESC LIMIT 12
          `).all(parallelCutoff));
  const parallelRows = policy.allSourcesEnabled
    ? rawParallelRows
    : rawParallelRows.filter((r) => {
        const s = String(r.source || '').toLowerCase();
        return !KNOWN_CHRONICLE_SOURCES.includes(s) || allowedSrcSet.has(s);
      });

  if (scope === 'active-chats') {
    const lines = parallelRows.length
      ? parallelRows.map((r) => `- [${r.source}] ${r.title || r.session_uid} (${r.turn_count} turns, branch:${r.git_branch || '-'}, updated:${r.last_activity_at.slice(0, 16)}) -> ${r.session_uid}`)
      : ['(No parallel active chats in the last 24h)'];
    const rendered = sanitizePromptTags(`## Parallel Active Chats (${parallelHours}h)\n` + lines.join('\n'));
    return {
      ok: true,
      mode: 'active-chats',
      projectKey,
      parallelChats: parallelRows,
      rendered,
      approxTokens: estimateTokens(rendered),
    };
  }

  const where = [];
  const args = [];
  if (projectKey) { where.push('project_key = ?'); args.push(projectKey); }
  if (params.module) { where.push('LOWER(module_tag) = LOWER(?)'); args.push(String(params.module)); }
  const rawAllRows = db.prepare(`
    SELECT * FROM chronicle_topics
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY last_direct_touched_turn DESC, last_touched_turn DESC, updated_at DESC
    LIMIT 600
  `).all(...args);
  const allRows = filterRowsByChroniclePolicy(rawAllRows, policy).slice(0, 300);

  const cards = allRows.map(rowToCard);
  const titleMap = new Map(cards.map((c) => [c.topicId, c.title]));
  const classifiedPlanes = classifyCardsIntoPlanes(db, cards, cfg, {
    sessionUid: params.sessionUid || '',
    forUi: false,
    radarOverride: params.radarOverride || null,
  });
  const handoffs = policy.isChatIsolated ? [] : classifiedPlanes.handoffs;
  const { plane1, plane2, plane3, quarantine, archived: archivedToc, radarExcluded = [] } = classifiedPlanes;

  const sections = [];
  let usedChars = 0;
  const pushSection = (title, items) => {
    if (!items.length) return;
    const block = `${title}\n${items.join('\n')}`;
    sections.push(block);
    usedChars += block.length;
  };

  const isCompact = preset === 'compact';
  const stablePrefix = Boolean(params.stablePrefix);
  const injectedVersions = {};
  const tocMap = {};
  const recordToc = (c) => { tocMap[c.topicId] = `${c.title}|${c.state}|${c.epistemicStatus}`; };
  for (const h of handoffs) recordToc(h);
  for (const x of plane1) recordToc(x.card);
  for (const x of plane2) recordToc(x.card);
  const epOrder = (ep) => (ep === 'user_canon' ? 0 : ep === 'verified' ? 1 : ep === 'unverified' ? 2 : 3);
  const p3BacklogCount = plane3.filter((x) => x.card.state === 'deferred_backlog').length;
  const collapseBacklogP3 = p3BacklogCount > 35;
  const collapseCompactP3 = isCompact && plane3.length > 20;
  const orderedP3All = [...plane3].sort((a, b) => {
    const rA = a.revived ? 0 : (a.card.pinned ? 1 : (countOpenDefects(a.card) > 0 ? 2 : (a.card.state === 'deferred_backlog' ? 4 : 3)));
    const rB = b.revived ? 0 : (b.card.pinned ? 1 : (countOpenDefects(b.card) > 0 ? 2 : (b.card.state === 'deferred_backlog' ? 4 : 3)));
    if (rA !== rB) return rA - rB;
    const eDiff = epOrder(a.card.epistemicStatus) - epOrder(b.card.epistemicStatus);
    if (eDiff !== 0) return eDiff;
    return (a.card.directStepsAgo ?? 999) - (b.card.directStepsAgo ?? 999);
  });
  const compactP3DirectLimit = 15;
  for (let i = 0; i < orderedP3All.length; i++) {
    const x = orderedP3All[i];
    if (collapseCompactP3) {
      if (i >= compactP3DirectLimit && !x.revived && !x.card.pinned) continue;
    } else if (collapseBacklogP3 && x.card.state === 'deferred_backlog' && !x.revived) {
      continue;
    }
    recordToc(x.card);
  }

  if (handoffs.length) {
    const hBlocks = [];
    if (isCompact) {
      for (const h of handoffs.slice(0, 2)) {
        injectedVersions[h.topicId] = buildCardMaterialHash(h);
        hBlocks.push(formatL3Block(h, 'HANDOFF', titleMap));
      }
      for (const h of handoffs.slice(2)) {
        hBlocks.push(formatL1Line(h, `HANDOFF · focusItemId="${h.topicId}"`));
      }
    } else {
      for (const h of handoffs.slice(0, 3)) {
        hBlocks.push(formatL2Block(h, 'HANDOFF'));
      }
      for (const h of handoffs.slice(3)) {
        hBlocks.push(formatL1Line(h, `HANDOFF · focusItemId="${h.topicId}"`));
      }
    }
    pushSection('## Active Cross-IDE Handoffs', hBlocks);
  }

  if (plane1.length) {
    const p1Blocks = [];
    // 2-Tier Lossless Progressive Disclosure:
    // Every card is rendered EITHER as 100% lossless full L3 OR as an explicit 1-line L1 pointer
    // (NEVER sliced mid-card!). Bin-pack whole L3 cards up to dynamic soft budget (~3.5k tok;
    // hard safety cap ~6k tok; always emit >= 1 top active/revived match completely lossless!).
    const orderedP1 = isCompact
      ? [...plane1].sort((a, b) => {
          const rank = (x) => (x.revived ? 0 : (x.card.pinned && (x.card.directStepsAgo ?? 0) <= 10 ? 1 : ((x.card.directStepsAgo ?? 99) <= 4 ? 2 : 3)));
          const rDiff = rank(a) - rank(b);
          if (rDiff !== 0) return rDiff;
          const eDiff = epOrder(a.card.epistemicStatus) - epOrder(b.card.epistemicStatus);
          if (eDiff !== 0) return eDiff;
          return (a.card.directStepsAgo ?? 999) - (b.card.directStepsAgo ?? 999);
        })
      : plane1;
    const softL3Tok = Number(params.softTokenBudget || 2200);
    const hardL3Tok = Number(params.hardTokenBudget || 3200);
    let l3Count = 0;
    let l3Tokens = 0;
    let p1Chars = 0;
    for (const { card, revived } of orderedP1) {
      let text;
      if (isCompact) {
        const isStalePinned = Boolean(card.pinned && !revived && (card.directStepsAgo ?? 0) > 10);
        const fullL3 = formatL3Block(card, revived, titleMap);
        const cardTok = estimateTokens(fullL3);
        const fitsSoft = (l3Tokens + cardTok) <= softL3Tok;
        const fitsHardMust = Boolean(revived) && (l3Tokens + cardTok) <= hardL3Tok;
        const isFirstTop = l3Count === 0 && (!isStalePinned || orderedP1.length === 1);
        if (isFirstTop || (!isStalePinned && (fitsSoft || fitsHardMust))) {
          text = fullL3;
          l3Count++;
          l3Tokens += cardTok;
          injectedVersions[card.topicId] = buildCardMaterialHash(card);
        } else {
          const hintTag = revived ? `${revived} · HIGH_MATCH -> focusItemId="${card.topicId}"` : `focusItemId="${card.topicId}"`;
          text = formatL1Line(card, hintTag);
        }
      } else {
        const curTotal = usedChars + p1Chars;
        if (curTotal < charBudget * 0.65 || p1Blocks.length < 3) {
          text = formatL3Block(card, revived, titleMap);
          injectedVersions[card.topicId] = buildCardMaterialHash(card);
        } else {
          text = formatL2Block(card, revived);
        }
      }
      p1Blocks.push(text);
      p1Chars += text.length;
    }
    pushSection('## Plane 1 — Foreground Active (Lossless L3 — use focusItemId for L1 pointers)', p1Blocks);
  }

  if (plane2.length) {
    const p2Blocks = [];
    let p2Chars = 0;
    // Full L1 Map invariant: NEVER drop open cards silently!
    for (const { card, revived } of plane2) {
      const text = (!isCompact && (usedChars + p2Chars) < charBudget * 0.80)
        ? formatL2Block(card, revived)
        : formatL1Line(card, revived);
      p2Blocks.push(text);
      p2Chars += text.length;
    }
    pushSection('## Plane 2 — Context & Recent / Parent Cards (All listed · focusItemId for full L3)', p2Blocks);
  }

  if (plane3.length) {
    if (collapseCompactP3) {
      const directLines = [];
      const cooledByMod = new Map();
      for (let i = 0; i < orderedP3All.length; i++) {
        const { card, revived } = orderedP3All[i];
        if (i < compactP3DirectLimit || revived || card.pinned) {
          directLines.push(formatL1Line(card, revived));
        } else {
          const m = card.moduleTag || 'general';
          cooledByMod.set(m, (cooledByMod.get(m) || 0) + 1);
        }
      }
      if (cooledByMod.size) {
        const modParts = [...cooledByMod.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10)
          .map(([m, cnt]) => `${m}:${cnt}`);
        const totalCooled = [...cooledByMod.values()].reduce((a, b) => a + b, 0);
        const extraMods = cooledByMod.size > 10 ? `, +${cooledByMod.size - 10} mods` : '';
        directLines.push(`- (+${totalCooled} cooled open topics [${modParts.join(', ')}${extraMods}] — use memory_search or memory_showcase(module="..."))`);
      }
      pushSection('## Plane 3 — Open Radar (Top active & cooled module index)', directLines);
    } else if (!collapseBacklogP3) {
      pushSection(
        '## Plane 3 — Open Radar (All open topics · never hidden until closed)',
        orderedP3All.map(({ card, revived }) => formatL1Line(card, revived))
      );
    } else {
      const urgent = [];
      const backlogByMod = new Map();
      for (const { card, revived } of orderedP3All) {
        if (card.state === 'deferred_backlog' && !revived) {
          const m = card.moduleTag || 'general';
          backlogByMod.set(m, (backlogByMod.get(m) || 0) + 1);
        } else {
          urgent.push(formatL1Line(card, revived));
        }
      }
      for (const [m, cnt] of backlogByMod) {
        urgent.push(`- [module:${m}] +${cnt} deferred_backlog item(s) -> memory_showcase(module="${m}")`);
      }
      pushSection('## Plane 3 — Open Radar', urgent);
    }
  }

  if (quarantine.length && (!isCompact || usedChars < charBudget)) {
    pushSection(`## Recently Closed (Quarantine <= ${quarantineSteps} turns)`, quarantine.slice(0, isCompact ? 4 : 8).map((c) => formatL1Line(c)));
  }

  if (parallelRows.length) {
    pushSection(
      `## Parallel Active Chats (${parallelHours}h across IDEs)`,
      parallelRows.slice(0, isCompact ? 3 : 6).map((r) => (
        stablePrefix
          ? `- [${r.source}] ${r.title || r.session_uid}`
          : `- [${r.source}] ${r.title || r.session_uid} (${r.turn_count} turns, ${r.last_activity_at.slice(0, 16)})`
      ))
    );
  }

  if (params.includeArchived && archivedToc.length) {
    pushSection('## Archived Topics TOC (Drill down via focusItemId)', archivedToc.slice(0, 30).map((c) => formatL1Line(c)));
  } else if (archivedToc.length) {
    pushSection('## Deep Archive', [`(${archivedToc.length} archived cards — retrieve via memory_search or memory_showcase includeArchived=true)`]);
  }

  const scopeLabel = policy.isChatIsolated
    ? ' · scope=chat-only (isolated)'
    : (!policy.allSourcesEnabled ? ` · sources=${policy.allowedSources.join(',')}` : '');
  const header = `# CrossMem Chronicle Showcase (preset=${preset} · project=${projectKey || 'all'}${scopeLabel} · open=${plane1.length + plane2.length + plane3.length + handoffs.length} · quarantine=${quarantine.length} · archived=${archivedToc.length})\n> Tip: When citing a fact from this project memory, mention the source briefly & naturally (e.g. «из памяти проекта»); skip if irrelevant. Verify unverified cards against live files before editing. Latest turns in THIS live chat always supersede earlier background cards if a task/fix was just completed.`;
  const rendered = sanitizePromptTags(sections.length
    ? `${header}\n\n${sections.join('\n\n')}`
    : `${header}\n\n(No Chronicle cards saved yet for this ${policy.isChatIsolated ? 'isolated chat' : 'project'}.)`);

  return {
    ok: true,
    mode: 'showcase',
    preset,
    projectKey: projectKey || 'all',
    memoryPolicy: policy,
    policySig: buildPolicySignature(policy),
    counts: {
      handoffs: handoffs.length,
      plane1: plane1.length,
      plane2: plane2.length,
      plane3: plane3.length,
      quarantine: quarantine.length,
      archived: archivedToc.length,
      parallelChats: parallelRows.length,
    },
    rendered,
    approxTokens: estimateTokens(rendered),
    injectedVersions,
    tocMap,
    _deltaSource: { handoffs, plane1, plane2, plane3, titleMap, radarExcluded },
  };
}

/**
 * Delta-only PreInvocation showcase: given previously injected card hashes & TOC map in this session,
 * emits ONLY newly radar-activated/revived or materially updated cards in 100% lossless full L3,
 * plus added/closed L1 TOC lines. Returns `{ unchanged: true, rendered: '' }` when nothing changed (0 tokens!).
 */
export function buildDeltaShowcase(fullShowcase, prevInjectedVersions = {}, prevTocMap = {}, opts = {}) {
  const prevVers = (prevInjectedVersions && typeof prevInjectedVersions === 'object' && !Array.isArray(prevInjectedVersions))
    ? prevInjectedVersions : {};
  const prevToc = (prevTocMap && typeof prevTocMap === 'object' && !Array.isArray(prevTocMap))
    ? prevTocMap : {};
  const nextVers = { ...prevVers };
  const nextToc = { ...(fullShowcase?.tocMap || {}) };
  const src = fullShowcase?._deltaSource;
  if (!src) return { ok: true, unchanged: true, rendered: '', approxTokens: 0, injectedVersions: nextVers, tocMap: nextToc };

  const softTok = Number(opts.softTokenBudget || 2000);
  const hardTok = Number(opts.hardTokenBudget || 3200);
  const maxDeltaL3 = Number(opts.maxDeltaL3 || 2);
  const epOrderDelta = (ep) => (ep === 'user_canon' ? 0 : ep === 'verified' ? 1 : ep === 'unverified' ? 2 : 3);
  const l3Blocks = [];
  const overflowPointers = [];
  const emittedThisTurn = new Set();
  let tokUsed = 0;

  // Consider active Plane 1 cards, top-2 active handoffs (plus excess handoffs already injected earlier),
  // AND any previously L3-injected cards that cooled to Plane 2/3 if their material hash changed!
  const cooledUpdates = [...(src.plane2 || []), ...(src.plane3 || [])]
    .filter((x) => prevVers[x.card.topicId] && buildCardMaterialHash(x.card) !== prevVers[x.card.topicId])
    .map((x) => ({ card: x.card, revived: x.revived || 'UPDATED' }));
  const handoffCands = (src.handoffs || [])
    .filter((h, idx) => idx < 2 || Boolean(prevVers[h.topicId]))
    .map((h) => ({ card: h, revived: 'HANDOFF' }));
  const candidates = [
    ...handoffCands,
    ...(src.plane1 || []),
    ...cooledUpdates,
  ].sort((a, b) => {
    const rDiff = (a.revived ? 0 : 1) - (b.revived ? 0 : 1);
    if (rDiff !== 0) return rDiff;
    return epOrderDelta(a.card.epistemicStatus) - epOrderDelta(b.card.epistemicStatus);
  });

  for (const { card, revived } of candidates) {
    if (emittedThisTurn.has(card.topicId)) continue;
    const hash = buildCardMaterialHash(card);
    const alreadySame = prevVers[card.topicId] === hash;
    const isFreshRevival = revived === 'REVIVED_FROM_ARCHIVE' && !alreadySame;
    const isRadarFocus = Boolean(revived) && !alreadySame;
    const isUpdatedPreviouslyInjected = Boolean(prevVers[card.topicId]) && !alreadySame;
    const isBrandNewPlane1 = !prevToc[card.topicId] && !alreadySame && (card.directStepsAgo ?? 99) <= 2;
    if (!isFreshRevival && !isRadarFocus && !isUpdatedPreviouslyInjected && !isBrandNewPlane1) continue;

    const full = formatL3Block(card, revived, src.titleMap);
    const t = estimateTokens(full);
    const underCountCap = l3Blocks.length < maxDeltaL3 || isFreshRevival;
    if (l3Blocks.length === 0 || (underCountCap && ((tokUsed + t) <= softTok || (isFreshRevival && (tokUsed + t) <= hardTok)))) {
      l3Blocks.push(full);
      tokUsed += t;
      nextVers[card.topicId] = hash;
      emittedThisTurn.add(card.topicId);
    } else {
      overflowPointers.push(formatL1Line(card, `${revived || 'UPDATED'} · HIGH_MATCH -> focusItemId="${card.topicId}"`));
      emittedThisTurn.add(card.topicId);
    }
  }

  // Keep ephemerally radar-excluded IDs out of "Closed/archived" (preserve their prior TOC signature!)
  const excludedSet = new Set(Array.isArray(src.radarExcluded) ? src.radarExcluded : []);
  for (const tid of excludedSet) {
    if (prevToc[tid] && !nextToc[tid]) nextToc[tid] = prevToc[tid];
  }

  // Compute minimal L1 TOC diff (gate on emittedThisTurn so Plane 2/3 mutations & reopens are NEVER swallowed!)
  const cardById = new Map();
  for (const h of (src.handoffs || [])) cardById.set(h.topicId, h);
  for (const x of [...(src.plane1 || []), ...(src.plane2 || []), ...(src.plane3 || [])]) cardById.set(x.card.topicId, x.card);
  const addedToc = [];
  for (const [tid, sig] of Object.entries(nextToc)) {
    if (emittedThisTurn.has(tid)) continue;
    if (!prevToc[tid]) {
      const c = cardById.get(tid);
      if (c) addedToc.push(`+ ${formatL1Line(c)}`);
    } else if (prevToc[tid] !== sig) {
      const c = cardById.get(tid);
      if (c) addedToc.push(`~ ${formatL1Line(c)}`);
    }
  }
  // Never report still-open cards (e.g. collapsed into compact Plane 3 module summary) as "Closed/archived"!
  const removedIds = Object.keys(prevToc).filter((tid) => !nextToc[tid] && !excludedSet.has(tid) && !cardById.has(tid));
  for (const tid of removedIds) {
    delete nextVers[tid];
  }

  if (!l3Blocks.length && !overflowPointers.length && !addedToc.length && !removedIds.length) {
    return { ok: true, unchanged: true, rendered: '', approxTokens: 0, injectedVersions: nextVers, tocMap: nextToc };
  }

  const parts = [`# CrossMem Memory Delta (project=${fullShowcase.projectKey || 'all'} · lossless update)\n> Precedence: Latest turns in THIS live chat always supersede earlier background cards if a task/fix was just completed.`];
  if (l3Blocks.length) parts.push(l3Blocks.join('\n\n'));
  if (overflowPointers.length) parts.push(`### Additional High-Match Pointers\n${overflowPointers.join('\n')}`);
  if (addedToc.length || removedIds.length) {
    const tLines = [...addedToc];
    if (removedIds.length) {
      const extraRem = removedIds.length > 12 ? ` (+${removedIds.length - 12} more)` : '';
      tLines.push(`- Closed/archived since last map: ${removedIds.slice(0, 12).join(', ')}${extraRem}`);
    }
    parts.push(`### Map Updates\n${tLines.join('\n')}`);
  }
  const rendered = sanitizePromptTags(parts.join('\n\n'));
  return {
    ok: true,
    unchanged: false,
    mode: 'delta',
    rendered,
    approxTokens: estimateTokens(rendered),
    deltaCardCount: l3Blocks.length,
    injectedVersions: nextVers,
    tocMap: nextToc,
  };
}

/**
 * Deterministic stale-card cooling sweep: parks untouched non-pinned, 0-defect `foreground_active`
 * cards older than `maxAgeTurns` (default 35 project turns) so open card lists never bloat endlessly.
 */
export function autoCoolStaleCards(db, projectKey, currentTurn = 0, opts = {}) {
  if (!projectKey) return { parked: 0, ids: [] };
  const maxAge = Math.max(12, Number(opts.maxAgeTurns ?? 35));
  const curT = Number(currentTurn) || nextProjectTurnSeq(db, projectKey) - 1;
  if (curT <= maxAge) return { parked: 0, ids: [] };
  const cutoff = curT - maxAge;
  const rows = db.prepare(`
    SELECT topic_id, layer3_json, last_direct_touched_turn, last_touched_turn
    FROM chronicle_topics
    WHERE project_key = ?
      AND state = 'foreground_active'
      AND kind != 'handoff'
      AND pinned = 0
      AND COALESCE(NULLIF(last_direct_touched_turn, 0), last_touched_turn, 0) <= ?
    LIMIT 60
  `).all(projectKey, cutoff);
  const now = new Date().toISOString();
  const upd = db.prepare(`UPDATE chronicle_topics SET state = 'parked_needs_return', updated_at = ? WHERE topic_id = ?`);
  const parkedIds = [];
  for (const r of rows) {
    const l3 = safeJsonParse(r.layer3_json, {});
    const openDefs = Array.isArray(l3.knownDefects)
      ? l3.knownDefects.filter((d) => d && d.status !== 'resolved' && d.status !== 'closed').length
      : 0;
    if (openDefs > 0) continue;
    upd.run(now, r.topic_id);
    parkedIds.push(r.topic_id);
  }
  return { parked: parkedIds.length, ids: parkedIds };
}

/**
 * Slim hierarchical Table of Contents (M05 v1.30 style — NEVER sends full Layer 3!)
 * Includes fact counts, `[>=12 SPLIT]` density flag, parent/lateral IDs, L2 preview,
 * and slim `{id, title, status}` defect refs for Phase-1 Decomposer & Pre-Turn Radar.
 */
export function buildHierarchicalToc(db, projectKey, limit = 120, policy = null, opts = {}) {
  const rawRows = db.prepare(`
    SELECT topic_id, parent_topic_id, kind, module_tag, title, state, epistemic_status,
           layer2_summary, layer3_json, last_source, last_session_uid, scope_session_uid, source_anchors_json, pinned
    FROM chronicle_topics
    WHERE project_key = ?
    ORDER BY
      CASE WHEN state IN ('foreground_active','active_defect_subtask','parked_needs_return','disputed_awaiting_proof') THEN 0
           WHEN state = 'deferred_backlog' THEN 1
           ELSE 2 END ASC,
      pinned DESC,
      last_direct_touched_turn DESC,
      last_touched_turn DESC
    LIMIT ?
  `).all(projectKey, policy ? Math.min(400, Math.max(limit * 2, 160)) : limit);
  const rows = (policy ? filterRowsByChroniclePolicy(rawRows, policy, { forWrite: opts.forWrite !== false }) : rawRows).slice(0, limit);
  if (!rows.length) return '';

  const allowedTocIdSet = new Set(rows.map((r) => r.topic_id));
  const exp = expandLinkedTopics(db, rows.map((r) => r.topic_id), { allowedKeys: new Set([projectKey]) });

  return rows.map((r) => {
    const l3 = safeJsonParse(r.layer3_json, {});
    const factCount = Array.isArray(l3.canonFacts) ? l3.canonFacts.length : 0;
    const densityFlag = factCount >= 12 ? ' [>=12 SPLIT]' : '';
    const rawParentId = String(r.parent_topic_id || exp.parentByChild.get(r.topic_id) || '');
    const parentId = (rawParentId && allowedTocIdSet.has(rawParentId)) ? rawParentId : '';
    const links = (exp.bySeed.get(r.topic_id) || []).filter((l) => allowedTocIdSet.has(l.topicId));
    const latIds = links.filter((l) => l.relation === 'interacts').map((l) => l.topicId).slice(0, 4);
    const defs = normalizeKnownDefects(l3.knownDefects || [], []).filter((d) => d.status !== 'resolved');
    const defStr = defs.length
      ? ` | defects:[${defs.slice(0, 3).map((d) => `${d.id}:${d.title.slice(0, 32)}(${d.status})`).join('; ')}]`
      : '';
    const linkStr = `${parentId ? ` | parent:${parentId}` : ''}${latIds.length ? ` | lat:[${latIds.join(',')}]` : ''}`;
    const l2 = r.layer2_summary ? ` — ${String(r.layer2_summary).replace(/\s+/g, ' ').slice(0, 140)}` : '';
    return `${r.topic_id} | ${r.kind} | ${r.state} | ${r.epistemic_status}${r.pinned ? ' | PIN' : ''} | mod:${r.module_tag || '-'} | facts:${factCount}${densityFlag}${linkStr}${defStr} | ${r.title}${l2}`;
  }).join('\n');
}
