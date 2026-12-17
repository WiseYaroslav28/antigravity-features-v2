import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DECISIONS_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/decisions';
const DECISIONS_MODEL = 'gemini-decision-2';
const DECISIONS_FALLBACK_MODEL = 'gemini-decision-1';
const DECISIONS_CASCADE = [DECISIONS_MODEL, DECISIONS_FALLBACK_MODEL];
const DEFAULT_SOFT_RPD = 9500;   // Safety margin under Google AI Studio free tier 10,000 RPD per model (20K total across Decision 2 + Decision 1)
const DEFAULT_RPM_LIMIT = 180;   // Safety margin under 200 RPM
const DEFAULT_TPM_LIMIT = 45000; // Safety margin under 50,000 TPM
const MAX_LOCAL_FILE_BYTES = 15 * 1024 * 1024; // 15 MB safety cap for local multimodal files
const MAX_QUESTIONS_PER_CALL = 1000;

const MIME_BY_EXT = {
  '.png':  { mime: 'image/png', type: 'image' },
  '.jpg':  { mime: 'image/jpeg', type: 'image' },
  '.jpeg': { mime: 'image/jpeg', type: 'image' },
  '.webp': { mime: 'image/webp', type: 'image' },
  '.gif':  { mime: 'image/gif', type: 'image' },
  '.pdf':  { mime: 'application/pdf', type: 'document' },
  '.mp3':  { mime: 'audio/mpeg', type: 'audio' },
  '.wav':  { mime: 'audio/wav', type: 'audio' },
  '.ogg':  { mime: 'audio/ogg', type: 'audio' },
  '.m4a':  { mime: 'audio/mp4', type: 'audio' },
  '.mp4':  { mime: 'video/mp4', type: 'video' },
  '.webm': { mime: 'video/webm', type: 'video' }
};

// Sliding 60-second window per keyId (in memory): keyId -> [{ ts, tokens }]
const minuteLedger = new Map();

export function maskApiKey(rawKey) {
  const s = String(rawKey || '').trim();
  if (s.length <= 8) return '••••';
  return `${s.slice(0, 6)}••••${s.slice(-4)}`;
}

export function getPacificDateKey(dateObj = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(dateObj);
  } catch (e) {
    return dateObj.toISOString().slice(0, 10);
  }
}

export function getPacificResetInfo(dateObj = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles',
      hour12: false,
      hour: '2-digit',
      minute: '2-digit'
    }).formatToParts(dateObj);
    let h = 0;
    let m = 0;
    for (const p of parts) {
      if (p.type === 'hour') h = parseInt(p.value, 10) % 24;
      if (p.type === 'minute') m = parseInt(p.value, 10) % 60;
    }
    const minsLeft = Math.max(1, (24 * 60) - (h * 60 + m));
    const rh = Math.floor(minsLeft / 60);
    const rm = minsLeft % 60;
    return {
      ptDate: getPacificDateKey(dateObj),
      resetInMinutes: minsLeft,
      resetInLabel: `${rh}h ${rm}m`
    };
  } catch (e) {
    return { ptDate: getPacificDateKey(dateObj), resetInMinutes: 720, resetInLabel: '12h 0m' };
  }
}

function defaultSecretsDoc() {
  return {
    version: 1,
    rotationMode: 'failover', // 'failover' | 'round-robin'
    softRpdLimit: DEFAULT_SOFT_RPD,
    rpmLimit: DEFAULT_RPM_LIMIT,
    tpmLimit: DEFAULT_TPM_LIMIT,
    keys: []
  };
}

function readSecretsDoc(secretsPath) {
  try {
    if (fs.existsSync(secretsPath)) {
      const parsed = JSON.parse(fs.readFileSync(secretsPath, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        const mode = parsed.rotationMode === 'round-robin' ? 'round-robin' : 'failover';
        const softRpd = Number(parsed.softRpdLimit);
        const rpmLim = Number(parsed.rpmLimit);
        const tpmLim = Number(parsed.tpmLimit);
        const keys = Array.isArray(parsed.keys)
          ? parsed.keys
              .filter((k) => k && typeof k === 'object' && typeof k.key === 'string' && k.key.trim().length >= 10)
              .map((k, idx) => ({
                id: String(k.id || `k_${idx}`),
                label: String(k.label || `Key #${idx + 1}`).trim().slice(0, 32),
                key: String(k.key).trim(),
                enabled: k.enabled !== false,
                addedAt: Number(k.addedAt || Date.now())
              }))
          : [];
        return {
          version: 1,
          rotationMode: mode,
          softRpdLimit: Number.isFinite(softRpd) ? Math.min(100000, Math.max(100, Math.round(softRpd))) : DEFAULT_SOFT_RPD,
          rpmLimit: Number.isFinite(rpmLim) ? Math.min(2000, Math.max(10, Math.round(rpmLim))) : DEFAULT_RPM_LIMIT,
          tpmLimit: Number.isFinite(tpmLim) ? Math.min(2000000, Math.max(5000, Math.round(tpmLim))) : DEFAULT_TPM_LIMIT,
          keys
        };
      }
    }
  } catch (e) {}
  return defaultSecretsDoc();
}

function writeSecretsDoc(secretsPath, doc) {
  fs.mkdirSync(path.dirname(secretsPath), { recursive: true });
  fs.writeFileSync(secretsPath, JSON.stringify(doc, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
  if (process.platform !== 'win32') {
    try { fs.chmodSync(secretsPath, 0o600); } catch (e) {}
  }
}

function readUsageDoc(usagePath) {
  const ptDate = getPacificDateKey();
  try {
    if (fs.existsSync(usagePath)) {
      const parsed = JSON.parse(fs.readFileSync(usagePath, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        const perKey = (parsed.perKey && typeof parsed.perKey === 'object') ? parsed.perKey : {};
        if (parsed.ptDate !== ptDate) {
          // New Pacific Time day -> reset daily RPD counters cleanly while keeping rrCursor
          const resetPerKey = {};
          for (const id of Object.keys(perKey)) {
            resetPerKey[id] = {
              rpdUsed: 0,
              tokensUsedToday: 0,
              lastUsedAt: Number(perKey[id]?.lastUsedAt || 0),
              lastError: '',
              cooldownUntil: 0,
              exhaustedPtDate: ''
            };
          }
          const fresh = { ptDate, perKey: resetPerKey, rrCursor: Number(parsed.rrCursor || 0) };
          writeUsageDoc(usagePath, fresh);
          return fresh;
        }
        return {
          ptDate,
          perKey,
          rrCursor: Number(parsed.rrCursor || 0)
        };
      }
    }
  } catch (e) {}
  return { ptDate, perKey: {}, rrCursor: 0 };
}

function writeUsageDoc(usagePath, doc) {
  try {
    fs.mkdirSync(path.dirname(usagePath), { recursive: true });
    fs.writeFileSync(usagePath, JSON.stringify(doc, null, 2) + '\n', 'utf8');
  } catch (e) {}
}

function getKeyUsageEntry(usageDoc, keyId) {
  if (!usageDoc.perKey[keyId]) {
    usageDoc.perKey[keyId] = {
      rpdUsed: 0,
      tokensUsedToday: 0,
      lastUsedAt: 0,
      lastError: '',
      cooldownUntil: 0,
      exhaustedPtDate: ''
    };
  }
  return usageDoc.perKey[keyId];
}

function getMinuteWindowStats(keyId, now = Date.now()) {
  const cutoff = now - 60000;
  const arr = minuteLedger.get(keyId);
  if (!arr || !arr.length) return { rpmUsed: 0, tpmUsed: 0 };
  let writeIdx = 0;
  let tpm = 0;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i].ts > cutoff) {
      arr[writeIdx++] = arr[i];
      tpm += arr[i].tokens;
    }
  }
  arr.length = writeIdx;
  return { rpmUsed: writeIdx, tpmUsed: tpm };
}

function recordMinuteWindowEvent(keyId, tokens, now = Date.now()) {
  let arr = minuteLedger.get(keyId);
  if (!arr) {
    arr = [];
    minuteLedger.set(keyId, arr);
  }
  arr.push({ ts: now, tokens: Math.max(0, Number(tokens || 0)) });
}

function estimateInputTokens(input, questions) {
  let chars = 0;
  if (typeof input === 'string') {
    chars += input.length;
  } else if (Array.isArray(input)) {
    for (const p of input) {
      if (!p || typeof p !== 'object') continue;
      if (p.type === 'text') chars += String(p.text || '').length;
      else if (p.type === 'image') chars += 4400;     // ~1,100 tokens
      else if (p.type === 'document') chars += 8000;  // ~2,000 tokens conservative
      else chars += 6000;
    }
  }
  try {
    chars += JSON.stringify(questions || {}).length;
  } catch (e) {}
  return Math.max(30, Math.ceil(chars / 4));
}

function normalizeDecisionInput(rawInput) {
  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();
    if (!trimmed) throw new Error('Input text cannot be empty');
    return trimmed;
  }
  if (!Array.isArray(rawInput) || rawInput.length === 0) {
    throw new Error('Input must be a non-empty string or an array of content parts');
  }
  const parts = [];
  for (const item of rawInput) {
    if (typeof item === 'string') {
      if (item.trim()) parts.push({ type: 'text', text: item });
      continue;
    }
    if (!item || typeof item !== 'object') continue;
    if (item.type === 'text') {
      if (typeof item.text === 'string' && item.text.trim()) {
        parts.push({ type: 'text', text: item.text });
      }
      continue;
    }
    if (item.type === 'file' && typeof item.path === 'string') {
      const absPath = path.resolve(item.path);
      if (!fs.existsSync(absPath)) {
        throw new Error(`Input file not found: ${absPath}`);
      }
      const st = fs.statSync(absPath);
      if (!st.isFile()) throw new Error(`Path is not a file: ${absPath}`);
      if (st.size > MAX_LOCAL_FILE_BYTES) {
        throw new Error(`File exceeds 15 MB limit (${Math.round(st.size / 1048576)} MB): ${path.basename(absPath)}`);
      }
      const ext = path.extname(absPath).toLowerCase();
      const mimeInfo = MIME_BY_EXT[ext];
      if (mimeInfo) {
        const b64 = fs.readFileSync(absPath).toString('base64');
        parts.push({ type: mimeInfo.type, data: b64, mime_type: mimeInfo.mime });
      } else {
        const textContent = fs.readFileSync(absPath, 'utf8');
        parts.push({ type: 'text', text: `File (${path.basename(absPath)}):\n${textContent}` });
      }
      continue;
    }
    if (['image', 'audio', 'video', 'document'].includes(item.type) && typeof item.data === 'string' && typeof item.mime_type === 'string') {
      parts.push({ type: item.type, data: item.data, mime_type: item.mime_type });
    }
  }
  if (!parts.length) throw new Error('Normalized input contains no valid content parts');
  return parts;
}

function validateQuestionsMap(questions) {
  if (!questions || typeof questions !== 'object' || Array.isArray(questions)) {
    throw new Error('questions must be a non-empty object map');
  }
  const names = Object.keys(questions);
  if (names.length === 0) throw new Error('questions must contain at least 1 question');
  if (names.length > MAX_QUESTIONS_PER_CALL) {
    throw new Error(`Too many questions (${names.length}); max ${MAX_QUESTIONS_PER_CALL} per call`);
  }
  const clean = {};
  for (const name of names) {
    const q = questions[name];
    if (!q || typeof q !== 'object') throw new Error(`Invalid question "${name}"`);
    const type = String(q.type || '').trim().toLowerCase();
    const instructions = String(q.instructions || '').trim();
    if (!instructions) throw new Error(`Question "${name}" requires non-empty instructions`);
    if (type === 'noul') {
      clean[name] = { type: 'noul', instructions };
    } else if (type === 'choice') {
      if (!q.criteria || typeof q.criteria !== 'object' || Array.isArray(q.criteria)) {
        throw new Error(`Choice question "${name}" requires criteria object { optionKey: "description" }`);
      }
      const optKeys = Object.keys(q.criteria);
      if (optKeys.length < 2 || optKeys.length > 255) {
        throw new Error(`Choice question "${name}" must have 2..255 criteria options`);
      }
      clean[name] = { type: 'choice', instructions, criteria: q.criteria };
    } else if (type === 'score') {
      if (!Array.isArray(q.criteria) || q.criteria.length < 2 || q.criteria.length > 255) {
        throw new Error(`Score question "${name}" requires criteria array of 2..255 ordered levels`);
      }
      clean[name] = { type: 'score', instructions, criteria: q.criteria.map((c) => String(c)) };
    } else {
      throw new Error(`Question "${name}" has unsupported type "${type}" (use "noul", "choice", or "score")`);
    }
  }
  return clean;
}

function sanitizeErrorMessage(rawMsg, secretKey) {
  let s = String(rawMsg || 'Unknown error');
  if (secretKey && secretKey.length >= 6) {
    s = s.split(secretKey).join('[REDACTED]');
  }
  s = s.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]');
  return s.slice(0, 260);
}

async function rawDecisionsHttpCall(apiKey, payload, timeoutMs = 20000, fetchImpl = fetch) {
  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetchImpl(DECISIONS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    });
    const text = await resp.text();
    let json = null;
    try { json = JSON.parse(text); } catch (e) {}
    return { status: resp.status, ok: resp.ok, json, rawText: text };
  } finally {
    clearTimeout(tid);
  }
}

export function getByokStatus(secretsPath, usagePath) {
  const sec = readSecretsDoc(secretsPath);
  const usage = readUsageDoc(usagePath);
  const resetInfo = getPacificResetInfo();
  const now = Date.now();

  let totalRpdUsed = 0;
  let totalRpdCapacity = 0;
  let totalRpmUsed = 0;
  let totalTpmUsed = 0;
  let healthyKeysCount = 0;

  const keysView = sec.keys.map((k) => {
    const u = getKeyUsageEntry(usage, k.id);
    const win = getMinuteWindowStats(k.id, now);
    const inCooldown = Number(u.cooldownUntil || 0) > now;
    const isDayExhausted = u.exhaustedPtDate === usage.ptDate || Number(u.rpdUsed || 0) >= sec.softRpdLimit;
    const isHealthy = k.enabled && !inCooldown && !isDayExhausted && win.rpmUsed < sec.rpmLimit;

    if (k.enabled) {
      totalRpdUsed += Number(u.rpdUsed || 0);
      totalRpdCapacity += sec.softRpdLimit;
      totalRpmUsed += win.rpmUsed;
      totalTpmUsed += win.tpmUsed;
      if (isHealthy) healthyKeysCount++;
    }

    let state = 'ready';
    if (!k.enabled) state = 'disabled';
    else if (isDayExhausted) state = 'limit';
    else if (inCooldown) state = 'cooldown';
    else if (win.rpmUsed >= sec.rpmLimit) state = 'rpm_wait';

    return {
      id: k.id,
      label: k.label,
      masked: maskApiKey(k.key),
      enabled: k.enabled,
      state,
      rpdUsed: Number(u.rpdUsed || 0),
      rpdLimit: sec.softRpdLimit,
      tokensUsedToday: Number(u.tokensUsedToday || 0),
      rpmUsed: win.rpmUsed,
      rpmLimit: sec.rpmLimit,
      tpmUsed: win.tpmUsed,
      tpmLimit: sec.tpmLimit,
      cooldownSec: inCooldown ? Math.ceil((Number(u.cooldownUntil) - now) / 1000) : 0,
      lastError: u.lastError || ''
    };
  });

  return {
    ok: true,
    configured: sec.keys.some((k) => k.enabled),
    keysCount: sec.keys.length,
    enabledKeysCount: sec.keys.filter((k) => k.enabled).length,
    healthyKeysCount,
    rotationMode: sec.rotationMode,
    softRpdLimit: sec.softRpdLimit,
    rpmLimit: sec.rpmLimit,
    tpmLimit: sec.tpmLimit,
    totalRpdUsed,
    totalRpdCapacity,
    totalRpmUsed,
    totalTpmUsed,
    ptDate: resetInfo.ptDate,
    resetInMinutes: resetInfo.resetInMinutes,
    resetInLabel: resetInfo.resetInLabel,
    keys: keysView
  };
}

export async function addByokKey(secretsPath, usagePath, { apiKey, label = '', skipVerify = false, fetchImpl = fetch } = {}) {
  const cleanKey = String(apiKey || '').trim();
  if (cleanKey.length < 16 || /\s/.test(cleanKey)) {
    return { ok: false, error: 'Invalid API key format (expected Google AI Studio key without spaces)' };
  }

  let verifyTokens = 0;
  let verifyMs = 0;
  if (!skipVerify) {
    const t0 = Date.now();
    try {
      const ping = await rawDecisionsHttpCall(cleanKey, {
        model: DECISIONS_MODEL,
        input: 'Verification ping.',
        questions: {
          ok: { type: 'noul', instructions: 'Is this a short verification message?' }
        }
      }, 12000, fetchImpl);
      verifyMs = Date.now() - t0;
      if (!ping.ok) {
        const errMsg = sanitizeErrorMessage(
          ping.json?.error?.message || `HTTP ${ping.status}`,
          cleanKey
        );
        return { ok: false, status: ping.status, error: errMsg };
      }
      verifyTokens = Number(ping.json?.usage?.total_input_tokens || 25);
    } catch (err) {
      return { ok: false, error: sanitizeErrorMessage(err.message, cleanKey) };
    }
  }

  const sec = readSecretsDoc(secretsPath);
  const usage = readUsageDoc(usagePath);
  const existing = sec.keys.find((k) => k.key === cleanKey);
  let savedId;

  if (existing) {
    if (label && String(label).trim()) existing.label = String(label).trim().slice(0, 32);
    existing.enabled = true;
    savedId = existing.id;
  } else {
    savedId = 'k_' + crypto.randomBytes(4).toString('hex');
    const cleanLabel = String(label || '').trim().slice(0, 32) || (sec.keys.length === 0 ? 'Primary' : `Key #${sec.keys.length + 1}`);
    sec.keys.push({
      id: savedId,
      label: cleanLabel,
      key: cleanKey,
      enabled: true,
      addedAt: Date.now()
    });
  }

  writeSecretsDoc(secretsPath, sec);
  const u = getKeyUsageEntry(usage, savedId);
  if (!skipVerify) {
    u.rpdUsed += 1;
    u.tokensUsedToday += verifyTokens;
    u.lastUsedAt = Date.now();
    u.lastError = '';
    u.cooldownUntil = 0;
    recordMinuteWindowEvent(savedId, verifyTokens);
  }
  writeUsageDoc(usagePath, usage);

  return {
    ok: true,
    verified: !skipVerify,
    verifyMs,
    keyId: savedId,
    masked: maskApiKey(cleanKey),
    status: getByokStatus(secretsPath, usagePath)
  };
}

export function removeByokKey(secretsPath, usagePath, keyId) {
  const id = String(keyId || '').trim();
  const sec = readSecretsDoc(secretsPath);
  const before = sec.keys.length;
  sec.keys = sec.keys.filter((k) => k.id !== id);
  writeSecretsDoc(secretsPath, sec);

  const usage = readUsageDoc(usagePath);
  if (usage.perKey && usage.perKey[id]) {
    delete usage.perKey[id];
    writeUsageDoc(usagePath, usage);
  }
  minuteLedger.delete(id);

  return {
    ok: true,
    removed: sec.keys.length < before,
    status: getByokStatus(secretsPath, usagePath)
  };
}

export function toggleByokKey(secretsPath, usagePath, keyId, enabled) {
  const id = String(keyId || '').trim();
  const sec = readSecretsDoc(secretsPath);
  const target = sec.keys.find((k) => k.id === id);
  if (!target) return { ok: false, error: 'Key not found' };
  target.enabled = typeof enabled === 'boolean' ? enabled : !target.enabled;
  writeSecretsDoc(secretsPath, sec);
  return { ok: true, status: getByokStatus(secretsPath, usagePath) };
}

export function updateByokConfig(secretsPath, usagePath, patch = {}) {
  const sec = readSecretsDoc(secretsPath);
  if (patch.rotationMode === 'failover' || patch.rotationMode === 'round-robin') {
    sec.rotationMode = patch.rotationMode;
  }
  if (patch.softRpdLimit !== undefined) {
    const n = Number(patch.softRpdLimit);
    if (Number.isFinite(n)) sec.softRpdLimit = Math.min(100000, Math.max(100, Math.round(n)));
  }
  if (patch.rpmLimit !== undefined) {
    const n = Number(patch.rpmLimit);
    if (Number.isFinite(n)) sec.rpmLimit = Math.min(2000, Math.max(10, Math.round(n)));
  }
  if (patch.tpmLimit !== undefined) {
    const n = Number(patch.tpmLimit);
    if (Number.isFinite(n)) sec.tpmLimit = Math.min(2000000, Math.max(5000, Math.round(n)));
  }
  writeSecretsDoc(secretsPath, sec);
  return { ok: true, status: getByokStatus(secretsPath, usagePath) };
}

function getModelUsageEntry(usageDoc, keyId, modelId = DECISIONS_MODEL) {
  const u = getKeyUsageEntry(usageDoc, keyId);
  if (!u.models || typeof u.models !== 'object') u.models = {};
  if (!u.models[modelId]) {
    u.models[modelId] = {
      rpdUsed: 0,
      tokensUsedToday: 0,
      lastUsedAt: 0,
      lastError: '',
      cooldownUntil: 0,
      exhaustedPtDate: ''
    };
  }
  return u.models[modelId];
}

function buildCandidateKeyOrder(sec, usage, estTokens, triedIds, modelId = DECISIONS_MODEL) {
  const enabledKeys = sec.keys.filter((k) => k.enabled && k.key);
  if (!enabledKeys.length) return [];
  const now = Date.now();
  const n = enabledKeys.length;
  const startIdx = sec.rotationMode === 'round-robin' ? (Math.abs(usage.rrCursor || 0) % n) : 0;
  const isPrimary = modelId === DECISIONS_MODEL;

  const eligible = [];
  for (let offset = 0; offset < n; offset++) {
    const idx = (startIdx + offset) % n;
    const k = enabledKeys[idx];
    const winKey = isPrimary ? k.id : `${k.id}::${modelId}`;
    if (triedIds.has(winKey)) continue;
    const u = getKeyUsageEntry(usage, k.id);
    const m = u.models && u.models[modelId] ? u.models[modelId] : null;
    const hasPrimaryModel = Boolean(u.models && u.models[DECISIONS_MODEL]);
    const usedRpd = m ? Number(m.rpdUsed || 0) : (isPrimary && !hasPrimaryModel ? Number(u.rpdUsed || 0) : 0);
    const exhausted = Boolean((m && m.exhaustedPtDate === usage.ptDate) || usedRpd >= sec.softRpdLimit || (isPrimary && !hasPrimaryModel && u.exhaustedPtDate === usage.ptDate));
    if (exhausted) continue;
    const cd = isPrimary
      ? Math.max(Number(m?.cooldownUntil || 0), !hasPrimaryModel ? Number(u.cooldownUntil || 0) : 0)
      : Math.max(Number(m?.cooldownUntil || 0), Number(u.authCooldownUntil || 0));
    if (cd > now) continue;
    const win = getMinuteWindowStats(winKey, now);
    if (win.rpmUsed >= sec.rpmLimit) continue;
    if (win.tpmUsed > 0 && (win.tpmUsed + estTokens) > sec.tpmLimit) continue;
    eligible.push({ keyObj: k, idx, winKey });
  }
  return eligible;
}

export async function callGeminiDecisions(secretsPath, usagePath, opts = {}) {
  const t0 = Date.now();
  const fetchImpl = opts.fetchImpl || fetch;
  const timeoutMs = Number(opts.timeoutMs || 25000);
  const minReserveRpd = Number(opts.minReserveRpd || 0);

  let normInput;
  let cleanQuestions;
  try {
    normInput = normalizeDecisionInput(opts.input);
    cleanQuestions = validateQuestionsMap(opts.questions);
  } catch (valErr) {
    return { ok: false, code: 'INVALID_REQUEST', error: valErr.message, elapsedMs: Date.now() - t0 };
  }

  const sec = readSecretsDoc(secretsPath);
  const enabledKeys = sec.keys.filter((k) => k.enabled && k.key);
  if (!enabledKeys.length) {
    return {
      ok: false,
      code: 'NO_API_KEY',
      error: 'No Gemini API key configured. Open AntiGravity Features (i) menu -> Gemini Decisions (BYOK) and paste your Google AI Studio key.',
      elapsedMs: Date.now() - t0
    };
  }

  const usage = readUsageDoc(usagePath);
  if (minReserveRpd > 0) {
    let remainingTotal = 0;
    for (const k of enabledKeys) {
      const u = getKeyUsageEntry(usage, k.id);
      if (u.exhaustedPtDate !== usage.ptDate) {
        remainingTotal += Math.max(0, sec.softRpdLimit - Number(u.rpdUsed || 0));
      }
    }
    if (remainingTotal <= minReserveRpd) {
      return {
        ok: false,
        code: 'RESERVE_THRESHOLD',
        error: `Remaining RPD (${remainingTotal}) is within safety reserve (${minReserveRpd}).`,
        elapsedMs: Date.now() - t0
      };
    }
  }

  const estTokens = estimateInputTokens(normInput, cleanQuestions);
  const candidateModels = opts.model ? [String(opts.model).trim()] : (opts.allowFallback === false ? [DECISIONS_MODEL] : DECISIONS_CASCADE);

  const triedIds = new Set();
  const maxAttempts = Math.min(enabledKeys.length, 5);
  let lastErr = 'All configured Gemini API keys reached their quota or cooldown limit.';
  let lastCode = 'QUOTA_EXHAUSTED';
  let primaryFailed404 = false;

  for (let mIdx = 0; mIdx < candidateModels.length; mIdx++) {
    const activeModel = candidateModels[mIdx];
    if (mIdx > 0 && !primaryFailed404) {
      const now = Date.now();
      const allPrimaryLimited = enabledKeys.every((k) => {
        const u = getKeyUsageEntry(usage, k.id);
        if (Number(u.authCooldownUntil || 0) > now) return true;
        const m = u.models && u.models[DECISIONS_MODEL];
        const rpd = m ? Number(m.rpdUsed || 0) : Number(u.rpdUsed || 0);
        const exh = Boolean((m && m.exhaustedPtDate === usage.ptDate) || rpd >= sec.softRpdLimit || (!m && u.exhaustedPtDate === usage.ptDate));
        const cd = Math.max(Number(m?.cooldownUntil || 0), !m ? Number(u.cooldownUntil || 0) : 0) > now;
        return exh || cd;
      });
      if (!allPrimaryLimited) break;
    }

    const payload = {
      model: activeModel,
      input: normInput,
      questions: cleanQuestions
    };

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const candidates = buildCandidateKeyOrder(sec, usage, estTokens, triedIds, activeModel);
      if (!candidates.length) break;

      const chosen = candidates[0];
      const k = chosen.keyObj;
      const winKey = chosen.winKey;
      triedIds.add(winKey);

      if (sec.rotationMode === 'round-robin') {
        usage.rrCursor = (chosen.idx + 1) % enabledKeys.length;
      }

      const u = getKeyUsageEntry(usage, k.id);
      const m = getModelUsageEntry(usage, k.id, activeModel);
      try {
        const res = await rawDecisionsHttpCall(k.key, payload, timeoutMs, fetchImpl);
        if (res.ok && res.json && res.json.answers) {
          const realTokens = Number(res.json?.usage?.total_input_tokens || estTokens);
          m.rpdUsed += 1;
          m.tokensUsedToday += realTokens;
          m.lastUsedAt = Date.now();
          m.lastError = '';
          m.cooldownUntil = 0;
          if (activeModel === DECISIONS_MODEL) {
            u.rpdUsed += 1;
            u.tokensUsedToday += realTokens;
            u.lastUsedAt = m.lastUsedAt;
            u.lastError = '';
            u.cooldownUntil = 0;
          }
          recordMinuteWindowEvent(winKey, realTokens);
          writeUsageDoc(usagePath, usage);

          const win = getMinuteWindowStats(winKey);
          const resetInfo = getPacificResetInfo();
          return {
            ok: true,
            model: activeModel,
            fallbackUsed: mIdx > 0,
            answers: res.json.answers,
            usage: res.json.usage || { total_input_tokens: realTokens, total_output_tokens: 0 },
            elapsedMs: Date.now() - t0,
            keyUsed: {
              id: k.id,
              label: k.label,
              masked: maskApiKey(k.key),
              rpdUsed: m.rpdUsed,
              rpdLimit: sec.softRpdLimit,
              rpmUsed: win.rpmUsed,
              rpmLimit: sec.rpmLimit,
              tpmUsed: win.tpmUsed,
              tpmLimit: sec.tpmLimit,
              resetInLabel: resetInfo.resetInLabel
            }
          };
        }

        const rawErrMsg = res.json?.error?.message || `HTTP ${res.status}`;
        const safeErr = sanitizeErrorMessage(rawErrMsg, k.key);
        m.lastError = safeErr;
        if (activeModel === DECISIONS_MODEL) u.lastError = safeErr;

        if (res.status === 404 && mIdx === 0 && candidateModels.length > 1) {
          primaryFailed404 = true;
          lastCode = 'HTTP_404';
          lastErr = safeErr;
          break;
        }

        if (res.status === 429) {
          lastCode = 'RATE_LIMITED';
          const isDaily = /per\s*day|daily|rpd|requestsperday/i.test(rawErrMsg);
          if (isDaily) {
            m.exhaustedPtDate = usage.ptDate;
            m.rpdUsed = Math.max(m.rpdUsed, sec.softRpdLimit);
            if (activeModel === DECISIONS_MODEL) {
              u.exhaustedPtDate = usage.ptDate;
              u.rpdUsed = Math.max(u.rpdUsed, sec.softRpdLimit);
            }
          } else {
            m.cooldownUntil = Date.now() + 65000;
            if (activeModel === DECISIONS_MODEL) u.cooldownUntil = m.cooldownUntil;
          }
          writeUsageDoc(usagePath, usage);
          lastErr = `Key "${k.label}" hit 429 (${safeErr})`;
          continue; // Failover to next healthy key!
        }

        if (res.status === 401 || res.status === 403) {
          lastCode = 'AUTH_ERROR';
          const authCd = Date.now() + 5 * 60 * 1000;
          m.cooldownUntil = authCd;
          u.cooldownUntil = authCd;
          u.authCooldownUntil = authCd;
          writeUsageDoc(usagePath, usage);
          lastErr = `Key "${k.label}" auth error (${safeErr})`;
          continue; // Failover to next healthy key!
        }

        // 400 Bad Request / invalid schema -> retrying on another key won't help
        writeUsageDoc(usagePath, usage);
        return {
          ok: false,
          code: `HTTP_${res.status}`,
          error: safeErr,
          elapsedMs: Date.now() - t0
        };
      } catch (netErr) {
        const safeErr = sanitizeErrorMessage(netErr.message, k.key);
        m.lastError = safeErr;
        if (activeModel === DECISIONS_MODEL) u.lastError = safeErr;
        lastCode = netErr.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR';
        lastErr = safeErr;
        writeUsageDoc(usagePath, usage);
        return {
          ok: false,
          code: lastCode,
          error: safeErr,
          elapsedMs: Date.now() - t0
        };
      }
    }
  }

  const statusSnap = getByokStatus(secretsPath, usagePath);
  return {
    ok: false,
    code: lastCode,
    error: `${lastErr}. Resets at 00:00 PT (in ${statusSnap.resetInLabel}).`,
    elapsedMs: Date.now() - t0,
    status: statusSnap
  };
}

export async function rerankSearchResultsWithGemini(secretsPath, usagePath, opts = {}) {
  const query = String(opts.query || '').trim();
  const results = Array.isArray(opts.results) ? opts.results : [];
  const maxCandidates = Math.max(2, Math.min(32, Number(opts.maxCandidates || 24)));
  const limit = Math.max(1, Math.min(50, Number(opts.limit || results.length)));

  if (!query || results.length < 2) {
    return { ok: false, skipped: 'too_few_candidates', results };
  }

  const head = results.slice(0, maxCandidates);
  const tail = results.slice(maxCandidates);

  const lines = [`User search query: ${query}`, '', 'Candidate conversations:'];
  const questions = {};
  for (let i = 0; i < head.length; i++) {
    const r = head[i];
    const cleanSnip = String(r.snippet || '').replace(/\[\[|\]\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 240);
    const ws = r.workspace ? ` | project: ${r.workspace}` : '';
    const dt = r.updatedAt ? ` | ${String(r.updatedAt).slice(0, 10)}` : '';
    lines.push(`[${i}] Title: ${String(r.title || '').slice(0, 80)}${ws}${dt}`);
    lines.push(`    Snippet: ${cleanSnip}`);
    questions[`c${i}`] = {
      type: 'score',
      instructions: `How relevant is Candidate [${i}] to answering the user search query?`,
      criteria: [
        'Irrelevant to the query',
        'Tangentially related topic',
        'Partially relevant or mentions related details',
        'Directly answers or matches the user query'
      ]
    };
  }

  const dec = await callGeminiDecisions(secretsPath, usagePath, {
    input: lines.join('\n'),
    questions,
    timeoutMs: Number(opts.timeoutMs || 5500),
    minReserveRpd: Number(opts.minReserveRpd ?? 50),
    fetchImpl: opts.fetchImpl
  });

  if (!dec.ok || !dec.answers) {
    return { ok: false, skipped: dec.code || 'api_error', error: dec.error, results };
  }

  const scored = head.map((item, idx) => {
    const ans = dec.answers[`c${idx}`];
    const rawScore = (ans && typeof ans.score === 'number') ? ans.score : 0;
    const rankTiebreak = (1 - idx / (head.length + 5)) * 0.14;
    return {
      item: {
        ...item,
        rerankScore: Number(rawScore.toFixed(2)),
        matchSource: rawScore >= 1.5 ? 'reranked' : (item.matchSource || 'fts5')
      },
      blended: rawScore + rankTiebreak,
      rawScore
    };
  });

  scored.sort((a, b) => b.blended - a.blended);
  const reranked = scored.map((s) => s.item).concat(tail).slice(0, limit);

  return {
    ok: true,
    results: reranked,
    elapsedMs: dec.elapsedMs,
    tokensUsed: Number(dec.usage?.total_input_tokens || 0),
    keyUsed: dec.keyUsed
  };
}
