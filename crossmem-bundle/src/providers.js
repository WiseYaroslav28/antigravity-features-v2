import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getPaths, isSourceDisabledForProject, loadConfig, loadProvidersSafe, resolveChronicleMemoryPolicy, saveConfig, saveProviders } from './config.js';
import {
  autoCoolStaleCards,
  buildHierarchicalToc,
  CLOSED_STATES,
  expandLinkedTopics,
  filterRowsByChroniclePolicy,
  formatStepSuffix,
  nextProjectTurnSeq,
  normalizeCanonFacts,
  saveChronicleCard,
  setEphemeralRadarState,
  touchTopicIndirectly,
} from './chronicle.js';
import { registerMedia } from './media.js';
import { redactText } from './redactor.js';

/**
 * Pluggable Chronicle, Multimodal & Rerank provider layer (Golden Middle architecture):
 * - `off`           : 100% offline, zero external calls, zero fake regex cards
 * - `byok-gemini`   : Google AI Studio key pool (Failover/Round-robin) + Pacific Time RPD
 *                     + 60s sliding-window RPM/TPM guard
 *                     (`gemini-2.5-flash-lite` / `gemini-2.5-flash` for JSON diff & vision/PDF/audio
 *                      + `gemini-decision-1` for 0-output-token gate, filter & rerank)
 * - `openai-compat` : Any OpenAI-compatible chat completions endpoint (OpenRouter, DeepSeek, GPT-mini, etc.)
 * - `ollama`        : 100% local generative LLM (4B-9B+, NOT 90MB ONNX embeddings!)
 * - `native-light`  : Cheap model inside user's existing subscription (`Hydrogen` / `Luna` / `Haiku`) with anti-recursion guard
 */

export const DECISIONS_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/decisions';
export const DECISIONS_MODEL = 'gemini-decision-1';
export const DEFAULT_SOFT_RPD = 9500;
export const DEFAULT_RPM_LIMIT = 180;
export const DEFAULT_TPM_LIMIT = 45000;
export const MAX_MULTIMODAL_BYTES = 15 * 1024 * 1024;
export const MAX_QUESTIONS_PER_CALL = 1000;
export const MAX_RECENT_CALLS = 80;

/**
 * Google AI Studio Free-Tier per-key limits (verified Dec 2026 via AI Studio table + /v1beta/models).
 * Every model has its OWN independent RPM / TPM / RPD bucket per API key!
 */
export const GEMINI_MODEL_CATALOG = Object.freeze({
  'gemini-3.5-flash-lite': Object.freeze({
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash Lite',
    category: 'text-multimodal',
    rpm: 15,
    tpm: 250_000,
    rpd: 500,
    supportsVision: true,
    supportsJsonMode: true,
    supportsSystemInstruction: true,
    maxSafePromptChars: 24_000,
    selectable: true,
  }),
  'gemini-3.1-flash-lite': Object.freeze({
    id: 'gemini-3.1-flash-lite',
    label: 'Gemini 3.1 Flash Lite',
    category: 'text-multimodal',
    rpm: 15,
    tpm: 250_000,
    rpd: 500,
    supportsVision: true,
    supportsJsonMode: true,
    supportsSystemInstruction: true,
    maxSafePromptChars: 24_000,
    selectable: true,
  }),
  'gemma-4-31b-it': Object.freeze({
    id: 'gemma-4-31b-it',
    label: 'Gemma 4 31B',
    category: 'text-high-volume',
    rpm: 30,
    tpm: 16_000,
    rpd: 14_400,
    supportsVision: false,
    supportsJsonMode: false,
    supportsSystemInstruction: false,
    // TPM is 16K/min (Russian averages ~2.2-2.6 chars/token), keep prompt comfortably <= ~6K tokens
    maxSafePromptChars: 12_500,
    selectable: true,
  }),
  'gemma-4-26b-a4b-it': Object.freeze({
    id: 'gemma-4-26b-a4b-it',
    label: 'Gemma 4 26B A4B',
    category: 'text-high-volume',
    rpm: 30,
    tpm: 16_000,
    rpd: 14_400,
    supportsVision: false,
    supportsJsonMode: false,
    supportsSystemInstruction: false,
    maxSafePromptChars: 12_500,
    selectable: true,
  }),
  'gemini-2.5-flash-lite': Object.freeze({
    id: 'gemini-2.5-flash-lite',
    label: 'Gemini 2.5 Flash Lite',
    category: 'text-low-rpd',
    rpm: 10,
    tpm: 250_000,
    rpd: 20,
    supportsVision: true,
    supportsJsonMode: true,
    supportsSystemInstruction: true,
    maxSafePromptChars: 24_000,
    selectable: false,
  }),
  'gemini-decision-1': Object.freeze({
    id: 'gemini-decision-1',
    label: 'Gemini Decision 1',
    category: 'decisions',
    rpm: 200,
    tpm: 50_000,
    rpd: 10_000,
    supportsVision: false,
    supportsJsonMode: false,
    supportsSystemInstruction: false,
    maxSafePromptChars: 24_000,
    selectable: false,
  }),
});

export const DEFAULT_TEXT_CASCADE = Object.freeze([
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemma-4-31b-it',
  'gemma-4-26b-a4b-it',
]);

// High-volume background work (Chronicle card crystallization, batch summaries):
// Gemma 4 31B [MINIMAL] gives 100% factual accuracy (verified live A/B) with 14,400 RPD/key!
export const DEFAULT_BACKGROUND_CASCADE = Object.freeze([
  'gemma-4-31b-it',
  'gemma-4-26b-a4b-it',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
]);

export const DEFAULT_VISION_CASCADE = Object.freeze([
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash-lite',
]);

export function getModelSpec(modelId) {
  const id = String(modelId || '').trim();
  if (GEMINI_MODEL_CATALOG[id]) return GEMINI_MODEL_CATALOG[id];
  const isGemma = /^gemma-/i.test(id);
  return {
    id: id || 'gemini-3.5-flash-lite',
    label: id || 'Gemini 3.5 Flash Lite',
    category: 'custom',
    rpm: isGemma ? 30 : 15,
    tpm: isGemma ? 16_000 : 250_000,
    rpd: isGemma ? 14_400 : 500,
    supportsVision: !isGemma,
    supportsJsonMode: !isGemma,
    supportsSystemInstruction: !isGemma,
    maxSafePromptChars: isGemma ? 12_500 : 24_000,
    selectable: false,
  };
}

export function buildModelCascade(requestedModel, kind = 'text', allowFallback = true) {
  const base = kind === 'vision'
    ? [...DEFAULT_VISION_CASCADE]
    : (kind === 'background' ? [...DEFAULT_BACKGROUND_CASCADE] : [...DEFAULT_TEXT_CASCADE]);
  const req = String(requestedModel || '').trim();
  if (!req || req === 'auto') return base;
  if (kind === 'vision' && !getModelSpec(req).supportsVision) {
    return base;
  }
  if (!allowFallback) return [req];
  return [req, ...base.filter((m) => m !== req)];
}

const SUPPORTED_MULTIMODAL_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'audio/mpeg',
  'audio/wav',
  'audio/mp4',
  'audio/ogg',
  'audio/flac',
]);

// Sliding 60-second window per key id/slot: slotKey -> [{ ts, tokens }]
const minuteLedger = new Map();

export function resetMinuteLedgerForTests() {
  minuteLedger.clear();
}

export function maskApiKey(rawKey) {
  const s = String(rawKey || '').trim();
  if (s.length <= 8) return '••••';
  return `${s.slice(0, 6)}••••${s.slice(-4)}`;
}

export function sanitizeErrorMessage(rawMsg, secretKey = '') {
  let s = String(rawMsg || 'Unknown error');
  if (secretKey && secretKey.length >= 6) {
    s = s.split(secretKey).join('[REDACTED]');
  }
  s = s.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]');
  s = s.replace(/sk-[A-Za-z0-9_-]{16,}/g, '[REDACTED]');
  return s.slice(0, 260);
}

export function getPacificDateKey(dateObj = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(dateObj);
  } catch {
    return dateObj.toISOString().slice(0, 10);
  }
}

export function getPacificResetInfo(dateObj = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles',
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
    }).formatToParts(dateObj);
    let h = 0;
    let m = 0;
    for (const p of parts) {
      if (p.type === 'hour') h = parseInt(p.value, 10) % 24;
      if (p.type === 'minute') m = parseInt(p.value, 10) % 60;
    }
    const minsLeft = Math.max(1, (24 * 60) - (h * 60 + m));
    return {
      ptDate: getPacificDateKey(dateObj),
      resetInMinutes: minsLeft,
      resetInLabel: `${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m`,
    };
  } catch {
    return { ptDate: getPacificDateKey(dateObj), resetInMinutes: 720, resetInLabel: '12h 0m' };
  }
}

function getMinuteWindowStats(slotKey, now = Date.now()) {
  const cutoff = now - 60_000;
  const arr = minuteLedger.get(slotKey);
  if (!arr || arr.length === 0) return { rpmUsed: 0, tpmUsed: 0 };
  const fresh = arr.filter((e) => e.ts > cutoff);
  if (fresh.length === 0) {
    minuteLedger.delete(slotKey);
    return { rpmUsed: 0, tpmUsed: 0 };
  }
  minuteLedger.set(slotKey, fresh);
  let tpmUsed = 0;
  for (const e of fresh) tpmUsed += Number(e.tokens || 0);
  return { rpmUsed: fresh.length, tpmUsed };
}

function recordMinuteWindowEvent(slotKey, tokens = 0, now = Date.now()) {
  const cutoff = now - 60_000;
  const prev = (minuteLedger.get(slotKey) || []).filter((e) => e.ts > cutoff);
  prev.push({ ts: now, tokens: Math.max(1, Math.round(Number(tokens) || 1)) });
  minuteLedger.set(slotKey, prev);
}

function estimateDecisionTokens(input, questions) {
  let chars = 0;
  if (typeof input === 'string') {
    chars += input.length;
  } else if (Array.isArray(input)) {
    for (const part of input) {
      if (!part || typeof part !== 'object') continue;
      if (part.type === 'text') chars += String(part.text || '').length;
      else if (part.type === 'image') chars += 4400;
      else if (part.type === 'document') chars += 8000;
      else chars += 6000;
    }
  }
  try { chars += JSON.stringify(questions || {}).length; } catch {}
  return Math.max(30, Math.ceil(chars / 4));
}

function validateQuestionsMap(questions) {
  if (!questions || typeof questions !== 'object' || Array.isArray(questions)) {
    throw new Error('questions must be a non-empty object map');
  }
  const names = Object.keys(questions);
  if (names.length === 0) throw new Error('questions must contain at least 1 question');
  if (names.length > MAX_QUESTIONS_PER_CALL) {
    throw new Error(`Too many questions (${names.length}); max ${MAX_QUESTIONS_PER_CALL}`);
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
        throw new Error(`Choice question "${name}" requires criteria object`);
      }
      const keys = Object.keys(q.criteria);
      if (keys.length < 2 || keys.length > 255) {
        throw new Error(`Choice question "${name}" must have 2..255 options`);
      }
      clean[name] = { type: 'choice', instructions, criteria: q.criteria };
    } else if (type === 'score') {
      if (!Array.isArray(q.criteria) || q.criteria.length < 2 || q.criteria.length > 255) {
        throw new Error(`Score question "${name}" requires criteria array (2..255 levels)`);
      }
      clean[name] = { type: 'score', instructions, criteria: q.criteria.map(String) };
    } else {
      throw new Error(`Unsupported question type "${type}"`);
    }
  }
  return clean;
}

function defaultModelForMode(mode) {
  if (mode === 'byok-gemini') return 'gemini-3.5-flash-lite';
  if (mode === 'openrouter') return 'google/gemini-2.5-flash-lite';
  if (mode === 'ollama') return 'qwen2.5:7b';
  if (mode === 'openai-compat') return 'gpt-4.1-mini';
  if (mode === 'anthropic') return 'claude-3-5-haiku-latest';
  if (mode === 'native-light') return 'auto-light';
  return '';
}

function isRealSecretVal(s) {
  return typeof s === 'string' && s.trim().length > 0 && !s.includes('•') && !s.includes('...');
}

function sanitizeCustomHeadersInput(raw) {
  if (!raw) return {};
  if (typeof raw === 'string') {
    const out = {};
    for (const line of raw.split(/\r?\n/)) {
      const idx = line.indexOf(':');
      if (idx <= 0) continue;
      const k = line.slice(0, idx).trim();
      const v = line.slice(idx + 1).trim();
      if (/^[A-Za-z0-9-]+$/.test(k) && v) out[k.slice(0, 64)] = v.slice(0, 512);
    }
    return out;
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) return {};
  const clean = {};
  for (const [k, v] of Object.entries(raw)) {
    const key = String(k || '').trim();
    const val = String(v || '').trim();
    if (/^[A-Za-z0-9-]+$/.test(key) && val) clean[key.slice(0, 64)] = val.slice(0, 512);
  }
  return clean;
}

function maskConnectionForUi(conn) {
  const hdrs = conn?.customHeaders && typeof conn.customHeaders === 'object' ? conn.customHeaders : {};
  const headerKeys = Object.keys(hdrs);
  const rawKey = String(conn?.apiKey || '').trim();
  return {
    id: String(conn.id || ''),
    label: String(conn.label || conn.protocol || 'API').slice(0, 48),
    protocol: String(conn.protocol || 'openai-compat'),
    baseUrl: String(conn.baseUrl || ''),
    hasKey: Boolean(rawKey),
    apiKeyMasked: rawKey ? maskApiKey(rawKey) : '',
    headerKeys,
    hasCustomHeaders: headerKeys.length > 0,
    liveModel: String(conn.liveModel || ''),
    backgroundModel: String(conn.backgroundModel || ''),
    visionModel: String(conn.visionModel || ''),
    contextWindow: Number(conn.contextWindow || 0),
    tpmLimit: Number(conn.tpmLimit || 0),
    discoveredContextWindow: Number(conn.discoveredContextWindow || 0),
    createdAt: Number(conn.createdAt || 0),
  };
}

/**
 * Estimates safe prompt character budget per batch for ANY model (known catalog,
 * auto-discovered `num_ctx`/`context_length`, user overrides, or conservative default),
 * accounting for BOTH context window AND per-minute TPM + Cyrillic token density.
 */
export function estimateModelChunkBudget(opts = {}) {
  const rawModel = String(opts.model || '').trim().toLowerCase();
  const sampleText = String(opts.sampleText || '');
  const cyrCount = sampleText ? (sampleText.match(/[а-яё]/gi) || []).length : 0;
  const letterCount = sampleText ? (sampleText.match(/[a-zа-яё]/gi) || []).length : 0;
  const cyrRatio = letterCount > 20 ? (cyrCount / letterCount) : (opts.lang === 'en' ? 0.05 : 0.65);
  const charsPerToken = 3.8 - cyrRatio * 1.5; // ~2.3 RU, ~3.8 EN

  const userCtx = Number(opts.contextWindow || 0);
  const userTpm = Number(opts.tpmLimit || 0);
  const discCtx = Number(opts.discoveredContextWindow || 0);

  let knownCtx = 0;
  let knownTpm = 0;
  let estSecPerChunk = 6;
  let source = 'default_aimd';

  const catHit = Object.values(GEMINI_MODEL_CATALOG).find((s) => s.id.toLowerCase() === rawModel);
  if (catHit) {
    knownCtx = rawModel.startsWith('gemma-') ? 128_000 : 1_000_000;
    knownTpm = catHit.tpm;
    estSecPerChunk = rawModel.startsWith('gemma-') ? 11 : 4.5;
    source = 'catalog';
  } else if (/gemma[-_:/ ]*4/.test(rawModel)) {
    knownCtx = 128_000; knownTpm = opts.protocol === 'byok-gemini' ? 16_000 : 0; estSecPerChunk = 12; source = 'catalog';
  } else if (/gemini-/.test(rawModel)) {
    knownCtx = 1_000_000; knownTpm = opts.protocol === 'byok-gemini' ? 250_000 : 0; estSecPerChunk = 5; source = 'catalog';
  } else if (/claude-/.test(rawModel)) {
    knownCtx = 200_000; estSecPerChunk = 5.5; source = 'catalog';
  } else if (/gpt-4\.1|gpt-4o|gpt-5|o[134]-/.test(rawModel)) {
    knownCtx = 128_000; estSecPerChunk = 5; source = 'catalog';
  } else if (/deepseek/.test(rawModel)) {
    knownCtx = 64_000; estSecPerChunk = 7; source = 'catalog';
  } else if (/qwen|llama|mistral|phi|yi/.test(rawModel)) {
    knownCtx = 32_000; estSecPerChunk = 14; source = 'heuristic';
  }

  const effCtx = userCtx > 1000 ? userCtx : (discCtx > 1000 ? discCtx : (knownCtx || 16_000));
  const effTpm = userTpm > 1000 ? userTpm : knownTpm;
  if (userCtx > 1000 || userTpm > 1000) source = 'user_override';
  else if (discCtx > 1000 && !knownCtx) source = 'api_discovered';

  const byCtxTokens = Math.floor(effCtx * 0.42);
  const byTpmTokens = effTpm > 0 ? Math.floor(effTpm * 0.30) : Infinity;
  const qualityCapTokens = 14_000;
  const targetTokens = Math.max(1_600, Math.min(byCtxTokens, byTpmTokens, qualityCapTokens));
  const chunkChars = Math.max(4_000, Math.min(38_000, Math.round(targetTokens * charsPerToken)));

  const minDelayMs = effTpm > 0 && effTpm <= 32_000
    ? Math.max(2_500, Math.ceil(((targetTokens + 1200) / effTpm) * 60_000))
    : 350;

  return {
    model: opts.model || 'auto',
    contextWindow: effCtx,
    tpmLimit: effTpm,
    charsPerToken: Number(charsPerToken.toFixed(2)),
    targetTokens,
    chunkChars,
    minDelayMs,
    estSecPerChunk: Math.max(estSecPerChunk, Number((minDelayMs / 1000).toFixed(1))),
    source,
  };
}

/**
 * Universal protocol-neutral model discovery:
 * - `openai-compat`: checks `/models` (reads `context_length` / `max_model_len`),
 *   and falls back to `/api/tags` + `/api/show` (`num_ctx`) for local Ollama-style servers.
 * - `anthropic`: checks `/v1/models` with `x-api-key` + `anthropic-version`.
 * - `byok-gemini`: returns known Gemini API catalog models.
 */
export async function discoverEndpointModels(opts = {}, fetchImpl = fetch) {
  const protocol = String(opts.protocol || 'openai-compat').trim();
  if (protocol === 'byok-gemini') {
    return {
      ok: true,
      protocol,
      models: Object.values(GEMINI_MODEL_CATALOG)
        .filter((m) => m.selectable)
        .map((m) => ({
          name: m.id,
          label: m.label,
          contextWindow: m.id.startsWith('gemma-') ? 128_000 : 1_000_000,
          tpmLimit: m.tpm,
          rpdLimit: m.rpd,
        })),
    };
  }

  const p = loadProvidersSafe();
  const savedConn = opts.connectionId
    ? (Array.isArray(p.connections) ? p.connections.find((c) => c.id === opts.connectionId) : null)
    : null;
  const rawBase = String(opts.baseUrl || savedConn?.baseUrl || (protocol === 'anthropic' ? 'https://api.anthropic.com' : (p.openaiBaseUrl || 'http://127.0.0.1:11434/v1'))).trim().replace(/\/+$/, '');
  const apiKey = isRealSecretVal(opts.apiKey)
    ? String(opts.apiKey).trim()
    : String(savedConn?.apiKey || (protocol === 'anthropic' ? (p.anthropicApiKey || process.env.ANTHROPIC_API_KEY || '') : (p.openaiApiKey || ''))).trim();
  const extraHdrs = {
    ...(savedConn?.customHeaders || {}),
    ...sanitizeCustomHeadersInput(opts.customHeaders),
  };

  if (protocol === 'anthropic') {
    const base = rawBase.replace(/\/v1$/i, '');
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), 5000);
    try {
      const headers = { 'anthropic-version': '2023-06-01', ...extraHdrs };
      if (apiKey) headers['x-api-key'] = apiKey;
      const res = await fetchImpl(`${base}/v1/models`, { headers, signal: ctrl.signal });
      if (res.ok) {
        const data = await res.json();
        const models = (Array.isArray(data?.data) ? data.data : []).map((m) => ({
          name: String(m.id || ''),
          label: String(m.display_name || m.id || ''),
          contextWindow: Number(m.max_input_tokens || m.context_length || 200_000),
        })).filter((m) => m.name);
        return { ok: true, protocol, url: base, models };
      }
      return { ok: false, protocol, url: base, error: `HTTP ${res.status}`, models: [] };
    } catch (err) {
      return { ok: false, protocol, url: base, error: err?.name === 'AbortError' ? 'Таймаут подключения' : sanitizeErrorMessage(err?.message || err, apiKey), models: [] };
    } finally {
      clearTimeout(tm);
    }
  }

  const ctrl = new AbortController();
  const tm = setTimeout(() => ctrl.abort(), 4500);
  try {
    const headers = { ...extraHdrs };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    const modelsUrl = /\/v1$/i.test(rawBase) ? `${rawBase}/models` : `${rawBase}/v1/models`;
    let models = [];
    let lastErr = '';
    try {
      const res = await fetchImpl(modelsUrl, { headers, signal: ctrl.signal });
      if (res.ok) {
        const data = await res.json();
        const arr = Array.isArray(data?.data) ? data.data : (Array.isArray(data?.models) ? data.models : []);
        models = arr.slice(0, 80).map((m) => ({
          name: String(m.id || m.name || ''),
          label: String(m.name || m.id || ''),
          contextWindow: Number(m.context_length || m.context_window || m.max_model_len || m.top_provider?.context_length || 0),
        })).filter((m) => m.name);
      } else {
        lastErr = `HTTP ${res.status}`;
      }
    } catch (e) {
      lastErr = e?.name === 'AbortError' ? 'Таймаут' : sanitizeErrorMessage(e?.message || e, apiKey);
    }

    const rootBase = rawBase.replace(/\/v1$/i, '');
    const isLocal = /^https?:\/\/(127\.0\.0\.1|localhost|0\.0\.0\.0|\[::1\])/i.test(rootBase);
    if (!models.length || (isLocal && models.every((m) => !m.contextWindow))) {
      try {
        const tagRes = await fetchImpl(`${rootBase}/api/tags`, { signal: ctrl.signal });
        if (tagRes.ok) {
          const td = await tagRes.json();
          const tModels = (Array.isArray(td?.models) ? td.models : []).map((m) => ({
            name: String(m.name || m.model || ''),
            label: String(m.name || m.model || ''),
            sizeGb: m.size ? Number((Number(m.size) / 1e9).toFixed(1)) : 0,
            contextWindow: 0,
          })).filter((m) => m.name);
          for (const tmItem of tModels.slice(0, 5)) {
            try {
              const sr = await fetchImpl(`${rootBase}/api/show`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: tmItem.name }),
                signal: ctrl.signal,
              });
              if (sr.ok) {
                const sd = await sr.json();
                const paramMatch = String(sd?.parameters || '').match(/num_ctx\s+(\d+)/i);
                const infoCtx = sd?.model_info && typeof sd.model_info === 'object'
                  ? Object.entries(sd.model_info).find(([k]) => k.endsWith('.context_length'))?.[1]
                  : 0;
                tmItem.contextWindow = Number(paramMatch?.[1] || infoCtx || 0);
              }
            } catch {}
          }
          if (tModels.length) models = tModels;
        }
      } catch {}
    }

    if (models.length) return { ok: true, protocol, url: rawBase, models };
    return { ok: false, protocol, url: rawBase, error: lastErr || 'Не удалось получить список моделей', models: [] };
  } finally {
    clearTimeout(tm);
  }
}

function parseJsonLoose(raw) {
  let s = String(raw || '').trim();
  if (!s) return {};
  // Strip <think>...</think> reasoning blocks emitted by local Qwen/DeepSeek/Gemma models
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  // Strip markdown code fences if present
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence && fence[1]) s = fence[1].trim();
  try { return JSON.parse(s); } catch {}
  const first = s.indexOf('{');
  const last = s.lastIndexOf('}');
  if (first >= 0 && last > first) {
    return JSON.parse(s.slice(first, last + 1));
  }
  throw new Error('Model response did not contain valid JSON object');
}

function resolveModelForTask(cfg, mode, opts = {}) {
  const explicit = String(opts.model || '').trim();
  if (explicit && explicit !== 'auto') return explicit;
  const kind = opts.cascadeKind || 'text';
  const ch = cfg?.chronicle || {};
  if (kind === 'vision') {
    const vm = String(ch.visionModel || ch.liveModel || ch.model || '').trim();
    if (vm && vm !== 'auto') return vm;
  } else if (kind === 'background') {
    const bm = String(ch.backgroundModel || ch.model || '').trim();
    if (bm && bm !== 'auto') return bm;
  } else {
    const lm = String(ch.liveModel || ch.model || '').trim();
    if (lm && lm !== 'auto') return lm;
  }
  return defaultModelForMode(mode);
}

/**
 * Lists locally installed Ollama models from `/api/tags` (read-only, 3s timeout).
 */
export async function listOllamaModels(customUrl = '', fetchImpl = fetch) {
  const p = loadProvidersSafe();
  const base = String(customUrl || p.ollamaUrl || process.env.OLLAMA_HOST || 'http://127.0.0.1:11434').trim().replace(/\/+$/, '');
  const ctrl = new AbortController();
  const tm = setTimeout(() => ctrl.abort(), 3000);
  try {
    const res = await fetchImpl(`${base}/api/tags`, { signal: ctrl.signal });
    if (!res.ok) return { ok: false, url: base, error: `HTTP ${res.status}`, models: [] };
    const data = await res.json();
    const models = (Array.isArray(data?.models) ? data.models : []).map((m) => ({
      name: String(m.name || m.model || ''),
      sizeGb: m.size ? Number((Number(m.size) / 1e9).toFixed(1)) : 0,
      family: String(m.details?.family || ''),
      params: String(m.details?.parameter_size || ''),
    })).filter((m) => m.name);
    return { ok: true, url: base, models };
  } catch (err) {
    return {
      ok: false,
      url: base,
      error: err?.name === 'AbortError' ? 'Таймаут подключения к Ollama' : sanitizeErrorMessage(err?.message || err),
      models: [],
    };
  } finally {
    clearTimeout(tm);
  }
}

/**
 * Returns safe, masked provider configuration for GUI panels (NEVER returns raw API keys!).
 */
export function getCustomProviderSettings(cfg = null, providersOverride = null) {
  const c = cfg || loadConfig();
  const p = providersOverride || loadProvidersSafe();
  const ch = c?.chronicle || {};
  const orKey = p.openrouterApiKey || process.env.OPENROUTER_API_KEY || '';
  const oaKey = p.openaiApiKey || process.env.CROSSMEM_OPENAI_API_KEY || '';
  const antKey = p.anthropicApiKey || process.env.ANTHROPIC_API_KEY || '';
  const gemKeys = (Array.isArray(p.geminiKeys) ? p.geminiKeys : []).filter((k) => k?.key && !k.disabled);
  const rawConns = Array.isArray(p.connections) ? p.connections : [];
  const connections = rawConns.map(maskConnectionForUi);
  const activeConnectionId = String(ch.activeConnectionId || '');
  const activeConn = activeConnectionId ? connections.find((x) => x.id === activeConnectionId) || null : null;
  const hasAnyConfiguredProvider = Boolean(
    gemKeys.length > 0
    || (process.env.GEMINI_API_KEY || '').trim()
    || connections.length > 0
    || Boolean(orKey)
    || Boolean(antKey)
    || Boolean(String(p.openaiBaseUrl || '').trim())
    || String(ch.provider || 'off') === 'ollama'
  );
  return {
    ok: true,
    provider: String(ch.provider || 'off'),
    activeConnectionId,
    activeConnection: activeConn,
    connections,
    hasAnyConfiguredProvider,
    model: String(ch.model || 'auto'),
    liveModel: String(ch.liveModel || ''),
    backgroundModel: String(ch.backgroundModel || ''),
    visionModel: String(ch.visionModel || ''),
    recordEnabled: ch.recordEnabled !== false,
    injectMode: ['on_demand', 'session_start', 'every_turn'].includes(ch.injectMode) ? ch.injectMode : 'on_demand',
    twoPhase: ch.twoPhase !== false,
    radarEnabled: ch.radarEnabled !== false,
    geminiKeyCount: gemKeys.length + (!gemKeys.length && process.env.GEMINI_API_KEY ? 1 : 0),
    openrouterBaseUrl: String(p.openrouterBaseUrl || 'https://openrouter.ai/api/v1'),
    openrouterHasKey: Boolean(orKey),
    openrouterKeyMasked: orKey ? maskApiKey(orKey) : '',
    openaiBaseUrl: String(p.openaiBaseUrl || process.env.CROSSMEM_OPENAI_BASE_URL || ''),
    openaiHasKey: Boolean(oaKey),
    openaiKeyMasked: oaKey ? maskApiKey(oaKey) : '',
    anthropicBaseUrl: String(p.anthropicBaseUrl || 'https://api.anthropic.com'),
    anthropicHasKey: Boolean(antKey),
    anthropicKeyMasked: antKey ? maskApiKey(antKey) : '',
    ollamaUrl: String(p.ollamaUrl || process.env.OLLAMA_HOST || 'http://127.0.0.1:11434'),
    nativeLightRunner: String(p.nativeLightRunner || 'agy'),
    recentCalls: (Array.isArray(p.recentCalls) ? p.recentCalls : []).slice(0, 12),
  };
}

/**
 * Create or update a user-labeled provider connection (`openai-compat` | `anthropic`).
 * Secrets (`apiKey`, `customHeaders`) are persisted strictly inside `0600 providers.json`.
 */
export function saveNamedConnection(patch = {}) {
  const protocol = String(patch.protocol || 'openai-compat').trim();
  if (!['openai-compat', 'anthropic'].includes(protocol)) {
    return { ok: false, error: `Unsupported connection protocol: ${protocol}` };
  }
  const label = String(patch.label || '').trim().slice(0, 48);
  if (!label) return { ok: false, error: 'Укажите название (метку) подключения.' };
  const baseUrl = String(patch.baseUrl || (protocol === 'anthropic' ? 'https://api.anthropic.com' : '')).trim().replace(/\/+$/, '');
  if (!baseUrl) return { ok: false, error: 'Укажите адрес сервера (Base URL).' };
  if (!/^https?:\/\//i.test(baseUrl)) return { ok: false, error: 'Base URL должен начинаться с http:// или https://' };

  const p = loadProvidersSafe();
  if (!Array.isArray(p.connections)) p.connections = [];
  const reqId = String(patch.id || '').trim();
  const existingIdx = reqId ? p.connections.findIndex((c) => c.id === reqId) : -1;
  const prev = existingIdx >= 0 ? p.connections[existingIdx] : null;

  const nextId = prev?.id || `conn_${crypto.randomBytes(4).toString('hex')}`;
  const apiKey = patch.clearApiKey
    ? ''
    : (isRealSecretVal(patch.apiKey) ? String(patch.apiKey).trim() : String(prev?.apiKey || ''));
  const customHeaders = patch.clearCustomHeaders
    ? {}
    : (patch.customHeaders !== undefined
      ? (Object.keys(sanitizeCustomHeadersInput(patch.customHeaders)).length ? sanitizeCustomHeadersInput(patch.customHeaders) : (prev?.customHeaders || {}))
      : (prev?.customHeaders || {}));

  const rec = {
    id: nextId,
    label,
    protocol,
    baseUrl,
    apiKey,
    customHeaders,
    liveModel: String(patch.liveModel ?? prev?.liveModel ?? '').trim().slice(0, 120),
    backgroundModel: String(patch.backgroundModel ?? prev?.backgroundModel ?? '').trim().slice(0, 120),
    visionModel: String(patch.visionModel ?? prev?.visionModel ?? '').trim().slice(0, 120),
    contextWindow: Math.max(0, Math.min(4_000_000, Math.round(Number(patch.contextWindow ?? prev?.contextWindow ?? 0) || 0))),
    tpmLimit: Math.max(0, Math.min(20_000_000, Math.round(Number(patch.tpmLimit ?? prev?.tpmLimit ?? 0) || 0))),
    discoveredContextWindow: Math.max(0, Math.round(Number(patch.discoveredContextWindow ?? prev?.discoveredContextWindow ?? 0) || 0)),
    createdAt: prev?.createdAt || Date.now(),
  };

  if (existingIdx >= 0) p.connections[existingIdx] = rec;
  else p.connections.push(rec);
  saveProviders(p);

  const cfg = loadConfig();
  if (patch.activate !== false) {
    cfg.chronicle = cfg.chronicle || {};
    cfg.chronicle.provider = protocol;
    cfg.chronicle.activeConnectionId = nextId;
    if (rec.liveModel) cfg.chronicle.liveModel = rec.liveModel;
    if (rec.backgroundModel) cfg.chronicle.backgroundModel = rec.backgroundModel;
    saveConfig(cfg);
  }
  return { ok: true, connection: maskConnectionForUi(rec), settings: getCustomProviderSettings(cfg, p) };
}

export function deleteNamedConnection(id) {
  const cleanId = String(id || '').trim();
  if (!cleanId) return { ok: false, error: 'id is required.' };
  const p = loadProvidersSafe();
  const before = Array.isArray(p.connections) ? p.connections.length : 0;
  p.connections = (Array.isArray(p.connections) ? p.connections : []).filter((c) => c.id !== cleanId);
  if (p.connections.length === before) return { ok: false, error: `Connection not found: ${cleanId}` };
  saveProviders(p);
  const cfg = loadConfig();
  if (cfg?.chronicle?.activeConnectionId === cleanId) {
    cfg.chronicle.activeConnectionId = '';
    const hasGem = (Array.isArray(p.geminiKeys) && p.geminiKeys.some((k) => k?.key && !k.disabled));
    cfg.chronicle.provider = hasGem ? 'byok-gemini' : (p.connections[0]?.protocol || 'off');
    if (!hasGem && p.connections[0]) cfg.chronicle.activeConnectionId = p.connections[0].id;
    saveConfig(cfg);
  }
  return { ok: true, removedId: cleanId, settings: getCustomProviderSettings(cfg, p) };
}

/**
 * Saves non-secret provider settings to `config.json` and API keys strictly to `0600` `providers.json`.
 * Never echoes raw secrets. Ignores masked placeholder strings containing `•` / `...`.
 */
export function saveCustomProviderSettings(patch = {}) {
  const allowedProviders = new Set(['off', 'byok-gemini', 'openrouter', 'openai-compat', 'anthropic', 'ollama', 'native-light']);
  const cfg = loadConfig();
  cfg.chronicle = cfg.chronicle || {};

  if (patch.provider !== undefined) {
    const pv = String(patch.provider).trim();
    if (!allowedProviders.has(pv)) return { ok: false, error: `Unsupported provider: ${pv}` };
    cfg.chronicle.provider = pv;
    if (pv === 'byok-gemini' || pv === 'off') cfg.chronicle.activeConnectionId = '';
  }
  if (patch.activeConnectionId !== undefined) {
    const cid = String(patch.activeConnectionId || '').trim();
    cfg.chronicle.activeConnectionId = cid;
    if (cid) {
      const pTmp = loadProvidersSafe();
      const found = Array.isArray(pTmp.connections) ? pTmp.connections.find((c) => c.id === cid) : null;
      if (found) {
        cfg.chronicle.provider = found.protocol;
        if (found.liveModel && patch.liveModel === undefined) cfg.chronicle.liveModel = found.liveModel;
        if (found.backgroundModel && patch.backgroundModel === undefined) cfg.chronicle.backgroundModel = found.backgroundModel;
      }
    }
  }
  if (patch.model !== undefined) cfg.chronicle.model = String(patch.model || '').trim().slice(0, 120);
  if (patch.liveModel !== undefined) cfg.chronicle.liveModel = String(patch.liveModel || '').trim().slice(0, 120);
  if (patch.backgroundModel !== undefined) cfg.chronicle.backgroundModel = String(patch.backgroundModel || '').trim().slice(0, 120);
  if (patch.visionModel !== undefined) cfg.chronicle.visionModel = String(patch.visionModel || '').trim().slice(0, 120);
  if (typeof patch.recordEnabled === 'boolean') cfg.chronicle.recordEnabled = patch.recordEnabled;
  if (typeof patch.twoPhase === 'boolean') cfg.chronicle.twoPhase = patch.twoPhase;
  if (typeof patch.radarEnabled === 'boolean') cfg.chronicle.radarEnabled = patch.radarEnabled;
  if (patch.injectMode !== undefined) {
    const im = String(patch.injectMode).trim();
    if (['on_demand', 'session_start', 'every_turn'].includes(im)) {
      cfg.chronicle.injectMode = im;
    }
  }
  saveConfig(cfg);

  const p = loadProvidersSafe();
  let dirtyP = false;
  const isRealSecret = (s) => typeof s === 'string' && s.trim().length > 0 && !s.includes('•') && !s.includes('...');
  if (patch.openrouterBaseUrl !== undefined) {
    p.openrouterBaseUrl = String(patch.openrouterBaseUrl || 'https://openrouter.ai/api/v1').trim().replace(/\/+$/, '');
    dirtyP = true;
  }
  if (patch.clearOpenrouterKey) {
    p.openrouterApiKey = '';
    dirtyP = true;
  } else if (isRealSecret(patch.openrouterApiKey)) {
    p.openrouterApiKey = patch.openrouterApiKey.trim();
    dirtyP = true;
  }
  if (patch.openaiBaseUrl !== undefined) {
    p.openaiBaseUrl = String(patch.openaiBaseUrl || '').trim().replace(/\/+$/, '');
    dirtyP = true;
  }
  if (patch.clearOpenaiKey) {
    p.openaiApiKey = '';
    dirtyP = true;
  } else if (isRealSecret(patch.openaiApiKey)) {
    p.openaiApiKey = patch.openaiApiKey.trim();
    dirtyP = true;
  }
  if (patch.ollamaUrl !== undefined) {
    p.ollamaUrl = String(patch.ollamaUrl || 'http://127.0.0.1:11434').trim().replace(/\/+$/, '');
    dirtyP = true;
  }
  if (patch.anthropicBaseUrl !== undefined) {
    p.anthropicBaseUrl = String(patch.anthropicBaseUrl || 'https://api.anthropic.com').trim().replace(/\/+$/, '');
    dirtyP = true;
  }
  if (patch.clearAnthropicKey) {
    p.anthropicApiKey = '';
    dirtyP = true;
  } else if (isRealSecret(patch.anthropicApiKey)) {
    p.anthropicApiKey = patch.anthropicApiKey.trim();
    dirtyP = true;
  }
  if (patch.nativeLightRunner !== undefined && ['agy', 'codex', 'claude'].includes(String(patch.nativeLightRunner))) {
    p.nativeLightRunner = String(patch.nativeLightRunner);
    dirtyP = true;
  }
  if (dirtyP) saveProviders(p);

  return getCustomProviderSettings(cfg, p);
}

/**
 * Fast real connection test for the currently selected (or supplied) provider.
 */
export async function testProviderConnection(cfg = null, opts = {}) {
  const c = cfg || loadConfig();
  const mode = String(opts.provider || c?.chronicle?.provider || 'off');
  if (mode === 'off') return { ok: false, error: 'Провайдер выключен (off).' };
  const t0 = Date.now();
  if (mode === 'ollama') {
    const list = await listOllamaModels(opts.ollamaUrl || '', opts.fetchImpl || fetch);
    if (!list.ok) return { ok: false, provider: 'ollama', error: list.error, elapsedMs: Date.now() - t0 };
    return { ok: true, provider: 'ollama', modelCount: list.models.length, models: list.models.slice(0, 12), elapsedMs: Date.now() - t0 };
  }
  const testCfg = structuredClone(c);
  testCfg.chronicle = { ...(testCfg.chronicle || {}), provider: mode };
  if (opts.connectionId !== undefined) testCfg.chronicle.activeConnectionId = String(opts.connectionId || '');
  if (opts.model) testCfg.chronicle.liveModel = String(opts.model);
  const res = await callJsonLlm(
    testCfg,
    'Return strict JSON: {"pong": true}',
    'ping',
    12_000,
    {
      task: 'connection-test',
      cascadeKind: 'text',
      connectionId: opts.connectionId || undefined,
      fetchImpl: opts.fetchImpl,
      providersOverride: opts.providersOverride,
    }
  );
  return res.ok
    ? { ok: true, provider: res.provider, elapsedMs: Date.now() - t0 }
    : { ok: false, provider: mode, error: res.detail || res.reason || 'connection_failed', elapsedMs: Date.now() - t0 };
}

function appendRecentCall(providers, entry) {
  if (!providers || typeof providers !== 'object') return;
  if (!Array.isArray(providers.recentCalls)) providers.recentCalls = [];
  providers.recentCalls.unshift({
    ts: Date.now(),
    model: String(entry.model || ''),
    keyLabel: String(entry.keyLabel || ''),
    ...(entry.slotKey ? { slotKey: String(entry.slotKey) } : {}),
    task: String(entry.task || 'llm'),
    ok: Boolean(entry.ok),
    status: Number(entry.status || (entry.ok ? 200 : 0)),
    tokens: Number.isFinite(Number(entry.tokens)) ? Math.max(0, Math.round(Number(entry.tokens))) : 0,
    ms: Number.isFinite(Number(entry.ms)) ? Math.max(0, Math.round(Number(entry.ms))) : 0,
    ...(entry.error ? { error: sanitizeErrorMessage(entry.error, entry.secretKey || '') } : {}),
  });
  if (providers.recentCalls.length > MAX_RECENT_CALLS) {
    providers.recentCalls.length = MAX_RECENT_CALLS;
  }
}

function getOrResetModelBucket(keyObj, modelId, ptDay) {
  if (!keyObj.models || typeof keyObj.models !== 'object') keyObj.models = {};
  let b = keyObj.models[modelId];
  if (!b || typeof b !== 'object') {
    b = { usageDay: ptDay, rpdUsed: 0, tokensUsedToday: 0, cooldownUntil: 0, lastUsedAt: 0, lastError: '' };
    keyObj.models[modelId] = b;
  }
  if (b.usageDay !== ptDay) {
    b.usageDay = ptDay;
    b.rpdUsed = 0;
    b.tokensUsedToday = 0;
    if (b.exhaustedPtDate && b.exhaustedPtDate !== ptDay) delete b.exhaustedPtDate;
  }
  return b;
}

function getPersistedMinuteWindowStats(providers, modelId, slotKey = '', keyLabel = '', allowLabelFallback = true, now = Date.now()) {
  const cutoff = now - 60_000;
  const maxFuture = now + 60_000;
  const calls = Array.isArray(providers?.recentCalls) ? providers.recentCalls : [];
  let rpmUsed = 0;
  let tpmUsed = 0;
  for (const c of calls) {
    if (!c || typeof c !== 'object') continue;
    const ts = Number(c.ts);
    if (!Number.isFinite(ts) || ts <= cutoff || ts > maxFuture) continue;
    if (String(c.model || '') !== modelId) continue;
    if (!c.ok && Number(c.status) !== 200) continue;
    if (slotKey || keyLabel) {
      const cSlot = String(c.slotKey || '');
      if (cSlot) {
        if (slotKey && cSlot !== slotKey) continue;
      } else {
        if (!allowLabelFallback) continue;
        if (keyLabel && String(c.keyLabel || '') !== keyLabel) continue;
      }
    }
    const rawTok = Number(c.tokens);
    rpmUsed++;
    tpmUsed += Number.isFinite(rawTok) && rawTok > 0 ? Math.round(rawTok) : 1;
  }
  return { rpmUsed, tpmUsed };
}

function getEffectiveMinuteStats(providers, winKey, modelId, opts = {}) {
  const now = Number.isFinite(Number(opts.now)) ? Number(opts.now) : Date.now();
  const slotKey = String(opts.slotKey || '');
  const keyLabel = String(opts.keyLabel || '');
  const allowLabelFallback = opts.allowLabelFallback !== false;
  const mem = getMinuteWindowStats(winKey, now);
  const pers = getPersistedMinuteWindowStats(providers, modelId, slotKey, keyLabel, allowLabelFallback, now);
  return {
    rpmUsed: Math.max(mem.rpmUsed, pers.rpmUsed),
    tpmUsed: Math.max(mem.tpmUsed, pers.tpmUsed),
  };
}

function countKeyLabels(keys = []) {
  const map = new Map();
  keys.forEach((k, idx) => {
    if (!k?.key || k.disabled) return;
    const lbl = String(k.label || `key#${idx + 1}`);
    map.set(lbl, (map.get(lbl) || 0) + 1);
  });
  return map;
}

function pickGeminiKeyForModel(providers, modelId, estTokens = 100, triedSlots = new Set(), now = Date.now(), diagOut = null) {
  const ptDay = getPacificDateKey();
  const spec = getModelSpec(modelId);
  const rpdLimit = Number(spec.rpd || 500);
  const rpmLimit = Number(spec.rpm || 15);
  const tpmLimit = Number(spec.tpm || 250_000);
  const keys = Array.isArray(providers.geminiKeys) ? providers.geminiKeys : [];

  if (keys.length === 0) {
    const envK = (process.env.GEMINI_API_KEY || '').trim();
    if (!envK || triedSlots.has('env:gemini')) {
      if (diagOut && triedSlots.has('env:gemini')) diagOut.reason = 'tried';
      return null;
    }
    const winKey = modelId === DECISIONS_MODEL ? 'env:gemini' : `env:gemini::${modelId}`;
    const win = getEffectiveMinuteStats(providers, winKey, modelId, { slotKey: 'env:gemini', keyLabel: 'env', now });
    if (win.rpmUsed >= rpmLimit || (win.tpmUsed > 0 && win.tpmUsed + estTokens > tpmLimit)) {
      if (diagOut) diagOut.reason = win.rpmUsed >= rpmLimit ? 'rpm' : 'tpm';
      return null;
    }
    return { apiKey: envK, label: 'env', index: -1, slotKey: 'env:gemini', winKey, masked: maskApiKey(envK) };
  }

  const start = providers.rotation === 'round-robin'
    ? (Number(providers.rrCursor || 0) % keys.length)
    : 0;
  const labelCounts = countKeyLabels(keys);

  let skippedRpm = 0;
  let skippedTpm = 0;
  let skippedCooldown = 0;
  let skippedRpd = 0;
  let skippedTried = 0;
  for (let i = 0; i < keys.length; i++) {
    const idx = (start + i) % keys.length;
    const item = keys[idx];
    if (!item?.key || item.disabled) continue;
    const slotKey = getSlotKey(item, idx);
    if (triedSlots.has(slotKey)) { skippedTried++; continue; }
    const label = item.label || `key#${idx + 1}`;
    const bucket = getOrResetModelBucket(item, modelId, ptDay);
    if (bucket.exhaustedPtDate === ptDay || Number(bucket.rpdUsed || 0) >= rpdLimit) { skippedRpd++; continue; }
    if (bucket.cooldownUntil && now < bucket.cooldownUntil) { skippedCooldown++; continue; }
    const winKey = `${slotKey}::${modelId}`;
    const win = getEffectiveMinuteStats(providers, winKey, modelId, {
      slotKey,
      keyLabel: label,
      allowLabelFallback: (labelCounts.get(label) || 0) <= 1,
      now,
    });
    if (win.rpmUsed >= rpmLimit) { skippedRpm++; continue; }
    if (win.tpmUsed > 0 && win.tpmUsed + estTokens > tpmLimit) { skippedTpm++; continue; }
    if (providers.rotation === 'round-robin') {
      providers.rrCursor = (idx + 1) % keys.length;
    }
    return {
      apiKey: item.key,
      label,
      index: idx,
      slotKey,
      winKey,
      masked: maskApiKey(item.key),
    };
  }
  if (diagOut) {
    if (skippedRpm > 0) diagOut.reason = 'rpm';
    else if (skippedTpm > 0) diagOut.reason = 'tpm';
    else if (skippedCooldown > 0) diagOut.reason = 'cooldown';
    else if (skippedRpd > 0) diagOut.reason = 'rpd';
    else if (skippedTried > 0) diagOut.reason = 'tried';
  }
  return null;
}

function recordModelUsage(providers, picked, modelId, opts = {}) {
  const {
    tokens = 100,
    isRateLimited = false,
    isDailyLimit = false,
    isAuthError = false,
    status = 200,
    task = 'llm',
    ms = 0,
    error = '',
    persist = true,
  } = opts;
  const now = Date.now();
  const ptDay = getPacificDateKey();
  const spec = getModelSpec(modelId);
  const rpdLimit = Number(spec.rpd || 500);
  const winKey = picked.winKey || `${picked.slotKey}::${modelId}`;

  if (!isRateLimited && !isAuthError && !error) {
    recordMinuteWindowEvent(winKey, tokens, now);
  }

  appendRecentCall(providers, {
    model: modelId,
    keyLabel: picked.label,
    slotKey: picked.slotKey || '',
    task,
    ok: !isRateLimited && !isAuthError && !error,
    status,
    tokens,
    ms,
    error,
    secretKey: picked.apiKey,
  });

  if (picked.index < 0 || !Array.isArray(providers.geminiKeys) || !providers.geminiKeys[picked.index]) {
    if (persist) {
      try { saveProviders(providers); } catch {}
    }
    return { used: 1, limit: rpdLimit, remaining: Math.max(0, rpdLimit - 1) };
  }
  const k = providers.geminiKeys[picked.index];
  const b = getOrResetModelBucket(k, modelId, ptDay);
  if (isDailyLimit) {
    b.exhaustedPtDate = ptDay;
    b.rpdUsed = Math.max(Number(b.rpdUsed || 0), rpdLimit);
  } else if (isRateLimited) {
    b.cooldownUntil = now + 62_000;
  } else if (isAuthError) {
    b.cooldownUntil = now + 5 * 60_000;
  } else if (!error) {
    b.rpdUsed = Number(b.rpdUsed || 0) + 1;
    b.tokensUsedToday = Number(b.tokensUsedToday || 0) + Math.max(0, Math.round(Number(tokens) || 0));
    b.cooldownUntil = 0;
  }
  b.lastUsedAt = now;
  b.lastError = error ? sanitizeErrorMessage(error, picked.apiKey) : '';
  k.lastUsedAt = now;
  if (persist) {
    try { saveProviders(providers); } catch {}
  }
  return {
    used: Number(b.rpdUsed || 0),
    limit: rpdLimit,
    remaining: b.exhaustedPtDate === ptDay ? 0 : Math.max(0, rpdLimit - Number(b.rpdUsed || 0)),
  };
}

export function getGeminiUsageReport(cfg, providersOverride = null) {
  const p = providersOverride || loadProvidersSafe();
  const resetInfo = getPacificResetInfo();
  const ptDay = resetInfo.ptDate;
  const now = Date.now();
  const keys = Array.isArray(p.geminiKeys) ? p.geminiKeys : [];
  const enabledEntries = [];
  keys.forEach((k, origIdx) => {
    if (k?.key && !k.disabled) enabledEntries.push({ k, origIdx });
  });
  const enabledKeys = enabledEntries.map((e) => e.k);
  const labelCounts = countKeyLabels(keys);
  const envKey = Boolean((process.env.GEMINI_API_KEY || '').trim());
  const keyCount = enabledKeys.length || (envKey ? 1 : 0);

  const models = Object.values(GEMINI_MODEL_CATALOG).map((spec) => {
    let usedToday = 0;
    let tokensToday = 0;
    let rpmUsed = 0;
    let tpmUsed = 0;
    let healthyKeys = 0;
    let minCooldownMs = 0;
    let lastError = '';
    const totalLimit = spec.rpd * Math.max(1, keyCount);
    const totalRpmLimit = spec.rpm * Math.max(1, keyCount);
    const totalTpmLimit = spec.tpm * Math.max(1, keyCount);

    enabledEntries.forEach(({ k, origIdx }) => {
      const b = k.models && k.models[spec.id] && k.models[spec.id].usageDay === ptDay ? k.models[spec.id] : null;
      const isDec = spec.id === DECISIONS_MODEL;
      const dUsed = b
        ? Number(b.rpdUsed || 0)
        : (isDec && k.usageDay === ptDay ? Number(k.rpdUsed || 0) : 0);
      const dTok = b
        ? Number(b.tokensUsedToday || 0)
        : (isDec && k.usageDay === ptDay ? Number(k.tokensUsedToday || 0) : 0);
      const exhausted = Boolean((b && b.exhaustedPtDate === ptDay) || dUsed >= spec.rpd || (isDec && k.exhaustedPtDate === ptDay));
      const cdUntil = isDec ? Math.max(Number(b?.cooldownUntil || 0), Number(k.cooldownUntil || 0)) : Number(b?.cooldownUntil || 0);
      const inCd = cdUntil > now;
      if (inCd) {
        const rem = cdUntil - now;
        minCooldownMs = minCooldownMs === 0 ? rem : Math.min(minCooldownMs, rem);
      }
      const lbl = k.label || `key#${origIdx + 1}`;
      const slotKey = getSlotKey(k, origIdx);
      const winKey = isDec ? slotKey : `${slotKey}::${spec.id}`;
      const win = getEffectiveMinuteStats(p, winKey, spec.id, {
        slotKey,
        keyLabel: lbl,
        allowLabelFallback: (labelCounts.get(lbl) || 0) <= 1,
        now,
      });
      usedToday += dUsed;
      tokensToday += dTok;
      rpmUsed += win.rpmUsed;
      tpmUsed += win.tpmUsed;
      if (!exhausted && !inCd && win.rpmUsed < spec.rpm) healthyKeys++;
      if (b?.lastError && !lastError) lastError = b.lastError;
    });

    if (enabledKeys.length === 0 && envKey) {
      const envWinKey = spec.id === DECISIONS_MODEL ? 'env:gemini' : `env:gemini::${spec.id}`;
      const envWin = getEffectiveMinuteStats(p, envWinKey, spec.id, { slotKey: 'env:gemini', keyLabel: 'env', now });
      rpmUsed = envWin.rpmUsed;
      tpmUsed = envWin.tpmUsed;
      healthyKeys = envWin.rpmUsed < spec.rpm ? 1 : 0;
    }

    return {
      id: spec.id,
      label: spec.label,
      category: spec.category,
      selectable: Boolean(spec.selectable),
      supportsVision: Boolean(spec.supportsVision),
      rpm: spec.rpm,
      rpmPerKey: spec.rpm,
      rpmLimit: totalRpmLimit,
      tpm: spec.tpm,
      tpmPerKey: spec.tpm,
      tpmLimit: totalTpmLimit,
      rpdPerKey: spec.rpd,
      rpdLimit: keyCount > 0 ? totalLimit : spec.rpd,
      usedToday,
      remaining: keyCount > 0 ? Math.max(0, totalLimit - usedToday) : 0,
      tokensToday,
      rpmUsed,
      tpmUsed,
      cooldownSec: healthyKeys === 0 && minCooldownMs > 0 ? Math.ceil(minCooldownMs / 1000) : 0,
      healthyKeys,
      exhausted: keyCount > 0 && healthyKeys === 0 && usedToday >= totalLimit,
      lastError,
    };
  });

  // Include any non-catalog Gemini models tracked on keys today (e.g. custom liveModel / backgroundModel)
  const knownIds = new Set(models.map((m) => m.id));
  const extraMap = new Map();
  for (const k of enabledKeys) {
    if (!k?.models || typeof k.models !== 'object') continue;
    for (const [mid, b] of Object.entries(k.models)) {
      if (knownIds.has(mid) || !b || b.usageDay !== ptDay) continue;
      const u = Number(b.rpdUsed || 0);
      if (u <= 0) continue;
      const cur = extraMap.get(mid) || { usedToday: 0, tokensToday: 0, lastError: '' };
      cur.usedToday += u;
      cur.tokensToday += Number(b.tokensUsedToday || 0);
      if (b.lastError && !cur.lastError) cur.lastError = b.lastError;
      extraMap.set(mid, cur);
    }
  }
  for (const [mid, agg] of extraMap) {
    models.push({
      id: mid,
      label: mid,
      category: 'custom',
      selectable: true,
      supportsVision: false,
      rpm: 0,
      tpm: 0,
      rpdPerKey: 0,
      rpdLimit: 0,
      usedToday: agg.usedToday,
      remaining: 0,
      tokensToday: agg.tokensToday,
      rpmUsed: 0,
      tpmUsed: 0,
      healthyKeys: keyCount,
      exhausted: false,
      lastError: agg.lastError,
    });
  }

  const totalRequestsToday = models.reduce((s, m) => s + m.usedToday, 0);
  const configuredModel = String(cfg?.chronicle?.model || 'auto').trim() || 'auto';
  return {
    ok: true,
    providerMode: String(cfg?.chronicle?.provider || 'off'),
    configuredModel,
    pacificDay: ptDay,
    resetInLabel: resetInfo.resetInLabel,
    keyCount,
    keys: keys.map((k, idx) => {
      let keyUsedToday = 0;
      if (k?.models && typeof k.models === 'object') {
        for (const [mid, b] of Object.entries(k.models)) {
          if (b && b.usageDay === ptDay) {
            keyUsedToday += Number(b.rpdUsed || 0);
          }
          if (mid === DECISIONS_MODEL && b && b.usageDay === ptDay) {
            // already counted via models bucket
          }
        }
      }
      if (!(k?.models && k.models[DECISIONS_MODEL]?.usageDay === ptDay) && k?.usageDay === ptDay) {
        keyUsedToday += Number(k.rpdUsed || 0);
      }
      return {
        id: k.id || `k_${idx + 1}`,
        label: k.label || `Key #${idx + 1}`,
        masked: maskApiKey(k.key),
        disabled: Boolean(k.disabled),
        usedToday: keyUsedToday,
      };
    }),
    totalRequestsToday,
    models,
    recentCalls: (Array.isArray(p.recentCalls) ? p.recentCalls : []).slice(0, 20),
  };
}

function getSlotKey(item, index) {
  if (index < 0) return 'env:gemini';
  return item?.id || `slot:${index}:${maskApiKey(item?.key)}`;
}

export function getProviderStatus(cfg, providersOverride = null) {
  const mode = String(cfg?.chronicle?.provider || 'off');
  const p = providersOverride || loadProvidersSafe();
  const resetInfo = getPacificResetInfo();
  const ptDay = resetInfo.ptDate;
  const softRpdLimit = Number(p.softRpdLimit || DEFAULT_SOFT_RPD);
  const rpmLimit = Number(p.rpmLimit || DEFAULT_RPM_LIMIT);
  const tpmLimit = Number(p.tpmLimit || DEFAULT_TPM_LIMIT);
  const keys = Array.isArray(p.geminiKeys) ? p.geminiKeys : [];
  const envKey = Boolean((process.env.GEMINI_API_KEY || '').trim());
  const now = Date.now();

  let usedToday = 0;
  let rpmUsed = 0;
  let tpmUsed = 0;
  let healthyKeys = 0;

  keys.forEach((k, idx) => {
    if (!k?.key || k.disabled) return;
    const dayUsed = k.usageDay === ptDay ? Number(k.rpdUsed || 0) : 0;
    const dayExhausted = k.exhaustedPtDate === ptDay || dayUsed >= softRpdLimit;
    const inCooldown = Number(k.cooldownUntil || 0) > now;
    const win = getMinuteWindowStats(getSlotKey(k, idx), now);
    usedToday += dayUsed;
    rpmUsed += win.rpmUsed;
    tpmUsed += win.tpmUsed;
    if (!dayExhausted && !inCooldown && win.rpmUsed < rpmLimit && win.tpmUsed < tpmLimit) {
      healthyKeys++;
    }
  });

  if (keys.length === 0 && envKey) {
    const win = getMinuteWindowStats('env:gemini', now);
    rpmUsed = win.rpmUsed;
    tpmUsed = win.tpmUsed;
    if (win.rpmUsed < rpmLimit && win.tpmUsed < tpmLimit) healthyKeys = 1;
  }

  return {
    mode,
    model: cfg?.chronicle?.model || defaultModelForMode(mode),
    decisionsModel: DECISIONS_MODEL,
    decisionGateEnabled: cfg?.chronicle?.decisionGate !== false,
    radarEnabled: Boolean(cfg?.chronicle?.radarEnabled),
    geminiKeyCount: keys.filter((k) => k?.key && !k.disabled).length + (envKey && keys.length === 0 ? 1 : 0),
    healthyGeminiKeys: healthyKeys,
    rotation: p.rotation || 'failover',
    softRpdLimit,
    rpmLimit,
    tpmLimit,
    pacificDay: ptDay,
    resetInLabel: resetInfo.resetInLabel,
    rpdUsedToday: usedToday,
    rpmUsed,
    tpmUsed,
    hasOpenAiCompat: Boolean(p.openaiBaseUrl || process.env.CROSSMEM_OPENAI_BASE_URL),
    ollamaUrl: p.ollamaUrl || process.env.OLLAMA_HOST || 'http://127.0.0.1:11434',
  };
}

/**
 * Safely import enabled Gemini API keys from an existing AntiGravity Features
 * `backups/byok-secrets.json` into `~/.crossmem/providers.json` (mode 0600).
 * NEVER returns or logs raw key values.
 */
export function importKeysFromToolkit(opts = {}) {
  const sourcePath = String(opts.sourcePath || '').trim();
  if (!sourcePath) return { ok: false, error: 'sourcePath is required.' };
  const absPath = path.resolve(sourcePath);
  if (!fs.existsSync(absPath)) {
    return { ok: false, error: `File not found: ${absPath}` };
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(absPath, 'utf8'));
  } catch {
    return { ok: false, error: 'Invalid JSON in toolkit secrets file.' };
  }

  const incoming = Array.isArray(parsed?.keys) ? parsed.keys : [];
  const providers = loadProvidersSafe();
  if (!Array.isArray(providers.geminiKeys)) providers.geminiKeys = [];
  const existingSet = new Set(providers.geminiKeys.map((k) => String(k?.key || '').trim()).filter(Boolean));

  let imported = 0;
  let skippedDuplicates = 0;
  let skippedDisabled = 0;
  const maskedLabels = [];

  for (const item of incoming) {
    const rawKey = String(item?.key || '').trim();
    if (!rawKey) continue;
    if (item.enabled === false) {
      skippedDisabled++;
      continue;
    }
    if (existingSet.has(rawKey)) {
      skippedDuplicates++;
      continue;
    }
    existingSet.add(rawKey);
    const label = String(item.label || `Imported #${providers.geminiKeys.length + 1}`).slice(0, 32);
    providers.geminiKeys.push({
      id: String(item.id || `imp_${providers.geminiKeys.length + 1}`),
      label,
      key: rawKey,
      disabled: false,
      usageDay: getPacificDateKey(),
      rpdUsed: 0,
      addedAt: Date.now(),
    });
    maskedLabels.push({ label, masked: maskApiKey(rawKey) });
    imported++;
  }

  if (parsed?.rotationMode === 'failover' || parsed?.rotationMode === 'round-robin') {
    providers.rotation = parsed.rotationMode;
  }
  if (Number.isFinite(Number(parsed?.softRpdLimit))) {
    providers.softRpdLimit = Math.min(100000, Math.max(100, Math.round(Number(parsed.softRpdLimit))));
  }
  if (Number.isFinite(Number(parsed?.rpmLimit))) {
    providers.rpmLimit = Math.min(2000, Math.max(10, Math.round(Number(parsed.rpmLimit))));
  }
  if (Number.isFinite(Number(parsed?.tpmLimit))) {
    providers.tpmLimit = Math.min(2000000, Math.max(5000, Math.round(Number(parsed.tpmLimit))));
  }

  if (!opts.dryRun && imported > 0) {
    saveProviders(providers);
  }

  return {
    ok: true,
    dryRun: Boolean(opts.dryRun),
    imported,
    skippedDuplicates,
    skippedDisabled,
    totalKeys: providers.geminiKeys.length,
    maskedLabels,
  };
}

function computeRemainingRpd(providers) {
  const ptDay = getPacificDateKey();
  const softLimit = Number(providers.softRpdLimit || DEFAULT_SOFT_RPD);
  const keys = Array.isArray(providers.geminiKeys) ? providers.geminiKeys : [];
  if (keys.length === 0) {
    return (process.env.GEMINI_API_KEY || '').trim() ? softLimit : 0;
  }
  let total = 0;
  for (const k of keys) {
    if (!k?.key || k.disabled) continue;
    if (k.exhaustedPtDate === ptDay) continue;
    const used = k.usageDay === ptDay ? Number(k.rpdUsed || 0) : 0;
    total += Math.max(0, softLimit - used);
  }
  return total;
}

function pickGeminiKey(providers, estTokens = 100, triedSlots = new Set(), now = Date.now()) {
  const ptDay = getPacificDateKey();
  const softLimit = Number(providers.softRpdLimit || DEFAULT_SOFT_RPD);
  const rpmLimit = Number(providers.rpmLimit || DEFAULT_RPM_LIMIT);
  const tpmLimit = Number(providers.tpmLimit || DEFAULT_TPM_LIMIT);
  const keys = Array.isArray(providers.geminiKeys) ? providers.geminiKeys : [];

  if (keys.length === 0) {
    const envK = (process.env.GEMINI_API_KEY || '').trim();
    if (!envK || triedSlots.has('env:gemini')) return null;
    const win = getEffectiveMinuteStats(providers, 'env:gemini', DECISIONS_MODEL, { slotKey: 'env:gemini', keyLabel: 'env', now });
    if (win.rpmUsed >= rpmLimit || (win.tpmUsed > 0 && win.tpmUsed + estTokens > tpmLimit)) {
      return null;
    }
    return { apiKey: envK, label: 'env', index: -1, slotKey: 'env:gemini', masked: maskApiKey(envK) };
  }

  for (const k of keys) {
    if (k.usageDay !== ptDay) {
      k.usageDay = ptDay;
      k.rpdUsed = 0;
      if (k.exhaustedPtDate && k.exhaustedPtDate !== ptDay) delete k.exhaustedPtDate;
    }
  }

  const start = providers.rotation === 'round-robin'
    ? (Number(providers.rrCursor || 0) % keys.length)
    : 0;

  const decLabelCounts = countKeyLabels(keys);
  for (let i = 0; i < keys.length; i++) {
    const idx = (start + i) % keys.length;
    const item = keys[idx];
    if (!item?.key || item.disabled) continue;
    const slotKey = getSlotKey(item, idx);
    if (triedSlots.has(slotKey)) continue;
    if (item.exhaustedPtDate === ptDay || Number(item.rpdUsed || 0) >= softLimit) continue;
    if (item.cooldownUntil && now < item.cooldownUntil) continue;
    const lbl = item.label || `key#${idx + 1}`;
    const win = getEffectiveMinuteStats(providers, slotKey, DECISIONS_MODEL, {
      slotKey,
      keyLabel: lbl,
      allowLabelFallback: (decLabelCounts.get(lbl) || 0) <= 1,
      now,
    });
    if (win.rpmUsed >= rpmLimit) continue;
    if (win.tpmUsed > 0 && win.tpmUsed + estTokens > tpmLimit) continue;
    if (providers.rotation === 'round-robin') {
      providers.rrCursor = (idx + 1) % keys.length;
    }
    return {
      apiKey: item.key,
      label: lbl,
      index: idx,
      slotKey,
      masked: maskApiKey(item.key),
    };
  }
  return null;
}

function recordGeminiUsage(providers, picked, opts = {}) {
  const {
    tokens = 100,
    isRateLimited = false,
    isDailyLimit = false,
    isAuthError = false,
    error = '',
    persist = true,
  } = opts;
  const now = Date.now();
  const ptDay = getPacificDateKey();
  const softLimit = Number(providers.softRpdLimit || DEFAULT_SOFT_RPD);

  if (!isRateLimited && !isAuthError) {
    recordMinuteWindowEvent(picked.slotKey, tokens, now);
  }

  if (picked.index < 0 || !Array.isArray(providers.geminiKeys) || !providers.geminiKeys[picked.index]) return;
  const k = providers.geminiKeys[picked.index];
  k.usageDay = ptDay;
  if (isDailyLimit) {
    k.exhaustedPtDate = ptDay;
    k.rpdUsed = Math.max(Number(k.rpdUsed || 0), softLimit);
  } else if (isRateLimited) {
    k.cooldownUntil = now + 65_000;
  } else if (isAuthError) {
    k.cooldownUntil = now + 5 * 60_000;
  } else {
    k.rpdUsed = Number(k.rpdUsed || 0) + 1;
    k.tokensUsedToday = Number(k.tokensUsedToday || 0) + Math.max(0, Math.round(Number(tokens) || 0));
    k.cooldownUntil = 0;
  }
  k.lastUsedAt = now;
  k.lastError = error ? sanitizeErrorMessage(error, picked.apiKey) : '';
  if (persist) {
    try { saveProviders(providers); } catch {}
  }
}

/**
 * Direct zero-output-token structured classification & scoring via Google's
 * `gemini-decision-1` endpoint (`POST /v1beta/decisions`).
 * Multi-key pool failover + Pacific Time RPD + 60s sliding-window RPM/TPM guard.
 */
export async function callGeminiDecisions(cfg, opts = {}) {
  const t0 = Date.now();
  const fetchImpl = typeof opts.fetchImpl === 'function' ? opts.fetchImpl : fetch;
  const timeoutMs = Math.max(1000, Math.min(30_000, Number(opts.timeoutMs || 8000)));
  const minReserveRpd = Math.max(0, Number(opts.minReserveRpd || 0));
  const persistUsage = !opts.providersOverride;

  let cleanQuestions;
  try {
    cleanQuestions = validateQuestionsMap(opts.questions);
  } catch (err) {
    return { ok: false, code: 'INVALID_REQUEST', error: err.message, elapsedMs: Date.now() - t0 };
  }

  const rawInput = opts.input;
  const safeInput = typeof rawInput === 'string'
    ? redactText(rawInput.trim(), { maxLen: 24_000 })
    : rawInput;
  if (!safeInput || (Array.isArray(safeInput) && safeInput.length === 0)) {
    return { ok: false, code: 'INVALID_REQUEST', error: 'input must be non-empty', elapsedMs: Date.now() - t0 };
  }

  const providers = opts.providersOverride || loadProvidersSafe();
  const hasAnyKey = (Array.isArray(providers.geminiKeys) && providers.geminiKeys.some((k) => k?.key && !k.disabled))
    || Boolean((process.env.GEMINI_API_KEY || '').trim());
  if (!hasAnyKey) {
    return { ok: false, code: 'NO_API_KEY', error: 'No Gemini API key configured.', elapsedMs: Date.now() - t0 };
  }

  if (minReserveRpd > 0) {
    const remaining = computeRemainingRpd(providers);
    if (remaining <= minReserveRpd) {
      return {
        ok: false,
        code: 'RESERVE_THRESHOLD',
        error: `Remaining RPD (${remaining}) is within safety reserve (${minReserveRpd}).`,
        elapsedMs: Date.now() - t0,
      };
    }
  }

  const estTokens = estimateDecisionTokens(safeInput, cleanQuestions);
  const softRpdLimit = Number(providers.softRpdLimit || DEFAULT_SOFT_RPD);
  const rpmLimit = Number(providers.rpmLimit || DEFAULT_RPM_LIMIT);
  const tpmLimit = Number(providers.tpmLimit || DEFAULT_TPM_LIMIT);
  const payload = {
    model: DECISIONS_MODEL,
    input: safeInput,
    questions: cleanQuestions,
  };

  const triedSlots = new Set();
  const maxAttempts = Math.min(Math.max(1, providers.geminiKeys?.length || 1), 5);
  let lastCode = 'QUOTA_EXHAUSTED';
  let lastError = 'All configured Gemini keys reached RPD, RPM, TPM, or cooldown limits.';

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const picked = pickGeminiKey(providers, estTokens, triedSlots);
    if (!picked) break;
    triedSlots.add(picked.slotKey);

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const resp = await fetchImpl(DECISIONS_ENDPOINT, {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': picked.apiKey,
        },
        body: JSON.stringify(payload),
      });
      const text = await resp.text();
      let json = null;
      try { json = JSON.parse(text); } catch {}

      if (resp.ok && json && json.answers) {
        const realTokens = Number(json?.usage?.total_input_tokens || estTokens);
        recordGeminiUsage(providers, picked, { tokens: realTokens, persist: false });
        if (picked.index >= 0 && providers.geminiKeys?.[picked.index]) {
          const mb = getOrResetModelBucket(providers.geminiKeys[picked.index], DECISIONS_MODEL, getPacificDateKey());
          mb.rpdUsed = Number(mb.rpdUsed || 0) + 1;
          mb.tokensUsedToday = Number(mb.tokensUsedToday || 0) + realTokens;
          mb.lastUsedAt = Date.now();
          mb.lastError = '';
        }
        appendRecentCall(providers, { model: DECISIONS_MODEL, keyLabel: picked.label, slotKey: picked.slotKey || '', task: opts.task || 'decision', ok: true, status: 200, tokens: realTokens, ms: Date.now() - t0 });
        if (persistUsage) { try { saveProviders(providers); } catch {} }
        const win = getMinuteWindowStats(picked.slotKey);
        const resetInfo = getPacificResetInfo();
        const usedRpd = picked.index >= 0 ? Number(providers.geminiKeys[picked.index]?.rpdUsed || 0) : 1;
        return {
          ok: true,
          model: DECISIONS_MODEL,
          answers: json.answers,
          usage: json.usage || { total_input_tokens: realTokens, total_output_tokens: 0 },
          elapsedMs: Date.now() - t0,
          keyUsed: {
            label: picked.label,
            masked: picked.masked,
            rpdUsed: usedRpd,
            rpdLimit: softRpdLimit,
            rpmUsed: win.rpmUsed,
            rpmLimit,
            tpmUsed: win.tpmUsed,
            tpmLimit,
            resetInLabel: resetInfo.resetInLabel,
          },
        };
      }

      const rawErr = json?.error?.message || `HTTP ${resp.status}`;
      const safeErr = sanitizeErrorMessage(rawErr, picked.apiKey);

      if (resp.status === 429) {
        const isDaily = /per\s*day|daily|rpd|requestsperday/i.test(rawErr);
        recordGeminiUsage(providers, picked, {
          isRateLimited: true,
          isDailyLimit: isDaily,
          error: safeErr,
          persist: persistUsage,
        });
        lastCode = 'RATE_LIMITED';
        lastError = `Key "${picked.label}" hit 429 (${safeErr})`;
        continue;
      }

      if (resp.status === 401 || resp.status === 403) {
        recordGeminiUsage(providers, picked, {
          isAuthError: true,
          error: safeErr,
          persist: persistUsage,
        });
        lastCode = 'AUTH_ERROR';
        lastError = `Key "${picked.label}" auth error (${safeErr})`;
        continue;
      }

      recordGeminiUsage(providers, picked, { tokens: estTokens, error: safeErr, persist: persistUsage });
      return { ok: false, code: `HTTP_${resp.status}`, error: safeErr, elapsedMs: Date.now() - t0 };
    } catch (err) {
      const safeErr = sanitizeErrorMessage(err?.message || err, picked.apiKey);
      lastCode = err?.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR';
      lastError = safeErr;
      break;
    } finally {
      clearTimeout(timer);
    }
  }

  const resetInfo = getPacificResetInfo();
  return {
    ok: false,
    code: lastCode,
    error: `${lastError} (Resets at 00:00 PT in ${resetInfo.resetInLabel})`,
    elapsedMs: Date.now() - t0,
  };
}

function hasValidNoulAnswer(ans) {
  if (!ans || typeof ans !== 'object') return false;
  if (typeof ans.noul === 'number' && Number.isFinite(ans.noul)) return true;
  if (typeof ans.probability === 'number' && Number.isFinite(ans.probability)) return true;
  if (typeof ans.yes_probability === 'number' && Number.isFinite(ans.yes_probability)) return true;
  if (typeof ans.score === 'number' && Number.isFinite(ans.score)) return true;
  if (typeof ans.answer === 'boolean') return true;
  const low = String(ans.answer || '').trim().toLowerCase();
  return low === 'yes' || low === 'no';
}

function extractNoulConfidence(ans) {
  if (!ans || typeof ans !== 'object') return 0;
  // Live Google POST /v1beta/decisions returns `{ type: "noul", noul: 0.0..1.0, confidence: ... }`
  if (typeof ans.noul === 'number' && Number.isFinite(ans.noul)) return Math.max(0, Math.min(1, ans.noul));
  if (typeof ans.probability === 'number' && Number.isFinite(ans.probability)) return Math.max(0, Math.min(1, ans.probability));
  if (typeof ans.yes_probability === 'number' && Number.isFinite(ans.yes_probability)) return Math.max(0, Math.min(1, ans.yes_probability));
  if (typeof ans.score === 'number' && Number.isFinite(ans.score)) {
    return ans.score > 1 ? Math.max(0, Math.min(1, ans.score / 3)) : Math.max(0, Math.min(1, ans.score));
  }
  if (ans.answer === true || String(ans.answer || '').toLowerCase() === 'yes') return 0.9;
  if (ans.answer === false || String(ans.answer || '').toLowerCase() === 'no') return 0.1;
  return 0;
}

/**
 * 0-output-token gate before the Flash Crystallizer:
 * skips expensive LLM diffs on trivial acks / small-talk ("ok", "thanks", pure pings).
 */
export async function callGeminiDecisionGate(cfg, opts = {}) {
  const userText = redactText(String(opts.userText || '').trim(), { maxLen: 2000 });
  const assistantText = redactText(String(opts.assistantText || '').trim(), { maxLen: 2000 });
  const toc = String(opts.toc || '').slice(0, 2000);

  if (!userText && !assistantText) {
    return { ok: true, meaningful: false, gateScore: 0, reason: 'empty_turn' };
  }

  const input = [
    toc ? `Active topics TOC:\n${toc}\n` : '',
    `USER:\n${userText || '(empty)'}`,
    '',
    `ASSISTANT:\n${assistantText || '(empty)'}`,
  ].filter(Boolean).join('\n');

  const res = await callGeminiDecisions(cfg, {
    input,
    questions: {
      meaningful_delta: {
        type: 'score',
        instructions: 'Does this dialogue turn introduce, confirm, change, resolve, or park a project topic, technical decision, architecture choice, bug/defect, or concrete next step?',
        criteria: [
          'Pure small-talk, greeting, or empty acknowledgment with no topic change',
          'Minor status chatter without changing plans or facts',
          'Useful refinement, confirmation of an active topic, or factual discovery',
          'Major new topic, explicit decision, bug finding, or handoff milestone',
        ],
      },
      confirms_existing_topic: {
        type: 'noul',
        instructions: 'Does the user reply confirm or choose an option for an existing topic in the TOC (e.g. "yes", "let us go with B")?',
      },
    },
    timeoutMs: Number(opts.timeoutMs || 4500),
    minReserveRpd: Number(opts.minReserveRpd ?? 25),
    fetchImpl: opts.fetchImpl,
    providersOverride: opts.providersOverride,
  });

  if (!res.ok) {
    return { ok: false, skipped: res.code || 'gate_unavailable', error: res.error };
  }

  const score = Number(res.answers?.meaningful_delta?.score ?? 0);
  const confirms = extractNoulConfidence(res.answers?.confirms_existing_topic);
  const meaningful = score >= 1.4 || confirms >= 0.65;

  return {
    ok: true,
    meaningful,
    gateScore: Number(score.toFixed(2)),
    confirmsExistingConfidence: Number(confirms.toFixed(2)),
    elapsedMs: res.elapsedMs,
    tokensUsed: Number(res.usage?.total_input_tokens || 0),
    keyUsed: res.keyUsed,
  };
}

/**
 * 0-output-token calibrated search reranking via `gemini-decision-1`.
 */
export async function rerankSearchHitsWithDecisions(cfg, opts = {}) {
  const query = String(opts.query || '').trim();
  const hits = Array.isArray(opts.hits) ? opts.hits : [];
  const maxCandidates = Math.max(2, Math.min(16, Number(opts.maxCandidates || 12)));
  const limit = Math.max(1, Math.min(50, Number(opts.limit || hits.length)));

  if (!query || hits.length < 2) {
    return { ok: false, skipped: 'too_few_candidates', hits };
  }

  const head = hits.slice(0, maxCandidates);
  const tail = hits.slice(maxCandidates);

  const lines = [`User search query: ${query}`, '', 'Candidate memories:'];
  const questions = {};
  for (let i = 0; i < head.length; i++) {
    const h = head[i];
    const snip = String(h.snippet || '').replace(/\s+/g, ' ').trim().slice(0, 240);
    const proj = h.projectLabel ? ` | project: ${h.projectLabel}` : '';
    const dt = h.createdAt ? ` | ${String(h.createdAt).slice(0, 10)}` : '';
    lines.push(`[${i}] [${h.source || 'mem'}] ${String(h.title || '').slice(0, 80)}${proj}${dt}`);
    lines.push(`    Snippet: ${snip}`);
    questions[`c${i}`] = {
      type: 'score',
      instructions: `How relevant is Candidate [${i}] to answering the user search query?`,
      criteria: [
        'Irrelevant to the query',
        'Tangentially related topic',
        'Partially relevant or mentions related details',
        'Directly answers or matches the user query',
      ],
    };
  }

  const dec = await callGeminiDecisions(cfg, {
    input: lines.join('\n'),
    questions,
    timeoutMs: Number(opts.timeoutMs || 5500),
    minReserveRpd: Number(opts.minReserveRpd ?? 50),
    fetchImpl: opts.fetchImpl,
    providersOverride: opts.providersOverride,
  });

  if (!dec.ok || !dec.answers) {
    return { ok: false, skipped: dec.code || 'api_error', error: dec.error, hits };
  }

  const scored = head.map((item, idx) => {
    const rawScore = Number(dec.answers[`c${idx}`]?.score ?? 0);
    const tiebreak = (1 - idx / (head.length + 5)) * 0.14;
    return {
      item: { ...item, rerankScore: Number(rawScore.toFixed(2)) },
      blended: rawScore + tiebreak,
    };
  });
  scored.sort((a, b) => b.blended - a.blended);

  return {
    ok: true,
    hits: scored.map((s) => s.item).concat(tail).slice(0, limit),
    elapsedMs: dec.elapsedMs,
    tokensUsed: Number(dec.usage?.total_input_tokens || 0),
    keyUsed: dec.keyUsed,
  };
}

/**
 * Returns a `decideFilter(hits, question, minConfidence)` callback for `memory_pipeline`.
 * Runs a single batched 0-output-token `gemini-decision-1` call when `byok-gemini` is configured;
 * safely returns hits unchanged when offline (`provider: "off"` or no key).
 */
export function createPipelineDecideFilter(cfg, opts = {}) {
  return async (hits, question, minConfidence = 0.55) => {
    if (!Array.isArray(hits) || hits.length === 0 || !String(question || '').trim()) return hits;
    if (String(cfg?.chronicle?.provider || 'off') !== 'byok-gemini' && !opts.forceDecisions) {
      return hits;
    }
    const maxBatch = Math.min(16, hits.length);
    const head = hits.slice(0, maxBatch);
    const lines = [`Filter criterion: ${String(question).trim()}`, '', 'Candidate conversation matches:'];
    const questions = {};
    for (let i = 0; i < head.length; i++) {
      const h = head[i];
      const snip = String(h.snippet || '').replace(/\s+/g, ' ').trim().slice(0, 260);
      lines.push(`[${i}] [${h.source || 'mem'}] ${String(h.title || '').slice(0, 80)}`);
      lines.push(`    ${snip}`);
      questions[`h${i}`] = {
        type: 'noul',
        instructions: `Does Candidate [${i}] satisfy this filter criterion: "${String(question).trim()}"?`,
      };
    }

    const dec = await callGeminiDecisions(cfg, {
      input: lines.join('\n'),
      questions,
      timeoutMs: Number(opts.timeoutMs || 6000),
      minReserveRpd: Number(opts.minReserveRpd ?? 25),
      fetchImpl: opts.fetchImpl,
      providersOverride: opts.providersOverride,
    });

    if (!dec.ok || !dec.answers) return hits;

    const cutoff = Math.max(0, Math.min(1, Number(minConfidence ?? 0.55)));
    return head
      .map((item, idx) => ({
        ...item,
        decisionConfidence: Number(extractNoulConfidence(dec.answers[`h${idx}`]).toFixed(3)),
      }))
      .filter((item) => item.decisionConfidence >= cutoff)
      .sort((a, b) => b.decisionConfidence - a.decisionConfidence);
  };
}

/**
 * Multimodal L0/L1 file description (screenshots, PDFs, audio recordings <= 15 MB).
 * Redacts any secrets extracted from OCR/transcripts before saving to `media_index`.
 */
export async function describeMediaWithProvider(cfg, opts = {}) {
  const mode = String(cfg?.chronicle?.provider || 'off');
  if (mode === 'off') return { ok: false, code: 'PROVIDER_OFF', error: 'Chronicle provider is off.' };

  const absPath = path.resolve(String(opts.filePath || ''));
  if (!fs.existsSync(absPath)) return { ok: false, code: 'MISSING_FILE', error: `File not found: ${absPath}` };
  const stat = fs.statSync(absPath);
  if (!stat.isFile()) return { ok: false, code: 'NOT_A_FILE', error: 'Path is not a file.' };
  const maxBytes = Number(opts.maxBytes || MAX_MULTIMODAL_BYTES);
  if (stat.size > maxBytes) {
    return {
      ok: false,
      code: 'FILE_TOO_LARGE',
      error: `File exceeds ${Math.round(maxBytes / 1048576)} MB limit (${Math.round(stat.size / 1048576)} MB).`,
    };
  }

  const mime = String(opts.mime || '').toLowerCase();
  const kind = String(opts.kind || 'image').toLowerCase();
  if (!SUPPORTED_MULTIMODAL_MIMES.has(mime)) {
    return { ok: false, code: 'UNSUPPORTED_MIME', error: `Unsupported multimodal MIME: ${mime || 'unknown'}` };
  }

  const fetchImpl = typeof opts.fetchImpl === 'function' ? opts.fetchImpl : fetch;
  const timeoutMs = Math.max(3000, Math.min(60_000, Number(opts.timeoutMs || 25_000)));
  const model = opts.model || cfg?.chronicle?.model || defaultModelForMode(mode);
  const b64 = fs.readFileSync(absPath).toString('base64');
  const fileName = path.basename(absPath);

  const lang = String(opts.lang || '').toLowerCase();
  const prompt = lang.startsWith('ru')
    ? [
        `Проанализируй этот файл (${kind === 'audio' ? 'аудиозапись' : kind === 'pdf' ? 'PDF-документ' : 'скриншот/изображение'}, "${fileName}") для компактной памяти разработчика.`,
        'Верни СТРОГО JSON без markdown-обёрток. ВСЕ описания пиши строго на русском языке:',
        '{',
        '  "l0_summary": "2-3 ёмких предложения на русском: что показано/сказано/написано, ключевые заголовки, цифры, кнопки, ошибки или решения (до 360 символов).",',
        '  "l1_structure": {',
        '    "keywords": ["короткие", "ключевые", "слова"],',
        kind === 'pdf'
          ? '    "sections": [{ "title": "...", "pages": "1-2" }]'
          : kind === 'audio'
            ? '    "segments": [{ "time": "00:00", "topic": "..." }]'
            : '    "visibleText": ["главные надписи, ошибки, кнопки или числа"]',
        '  }',
        '}',
        'Никогда не пиши полные API-ключи, пароли или токены — заменяй их на [REDACTED].',
      ].join('\n')
    : [
        `Analyze this ${kind} file ("${fileName}") for lazy cross-IDE developer memory.`,
        'Return STRICT JSON without markdown fences:',
        '{',
        '  "l0_summary": "2-4 concise sentences describing what is shown/written/spoken, key UI elements, error messages, or decisions (<= 400 chars). Keep the exact language of visible text/speech (if Russian -> write strictly in Russian).",',
        '  "l1_structure": {',
        '    "keywords": ["short", "search", "terms"],',
        kind === 'pdf'
          ? '    "sections": [{ "title": "...", "pages": "1-2" }]'
          : kind === 'audio'
            ? '    "segments": [{ "time": "00:00", "topic": "..." }]'
            : '    "visibleText": ["key error, heading, button, or metric strings"]',
        '  }',
        '}',
        'Never output full API keys, passwords, or private tokens; write [REDACTED] if visible.',
      ].join('\n');

  if (mode === 'byok-gemini') {
    const providers = opts.providersOverride || loadProvidersSafe();
    const persistUsage = !opts.providersOverride;
    const estTokens = kind === 'pdf' ? 2200 : (kind === 'audio' ? 1800 : 1200);
    const cascade = buildModelCascade(opts.model || cfg?.chronicle?.model, 'vision', opts.allowFallback !== false);
    const attempts = [];

    for (const modelId of cascade) {
      const spec = getModelSpec(modelId);
      const triedSlots = new Set();
      const maxTries = Math.min(Math.max(1, providers.geminiKeys?.length || 1), 3);

      for (let attempt = 0; attempt < maxTries; attempt++) {
        const picked = pickGeminiKeyForModel(providers, modelId, estTokens, triedSlots);
        if (!picked) {
          attempts.push(`${spec.label}: квота исчерпана`);
          break;
        }
        triedSlots.add(picked.slotKey);
        const callStart = Date.now();
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), timeoutMs);
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`;
          const res = await fetchImpl(url, {
            method: 'POST',
            signal: ctrl.signal,
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': picked.apiKey,
            },
            body: JSON.stringify({
              contents: [{
                role: 'user',
                parts: [
                  { inlineData: { mimeType: mime, data: b64 } },
                  { text: prompt },
                ],
              }],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.1,
                maxOutputTokens: 1024,
              },
            }),
          });

          const textBody = typeof res.text === 'function' ? await res.text() : JSON.stringify(await res.json());
          let data = null;
          try { data = JSON.parse(textBody); } catch {}
          const callMs = Date.now() - callStart;

          if (res.status === 429) {
            const rawErr = data?.error?.message || 'HTTP 429';
            const isDaily = /per\s*day|daily|rpd|requestsperday/i.test(rawErr);
            recordModelUsage(providers, picked, modelId, {
              isRateLimited: true,
              isDailyLimit: isDaily,
              status: 429,
              task: `media:${kind}`,
              ms: callMs,
              error: rawErr,
              persist: persistUsage,
            });
            attempts.push(`${spec.label} (${picked.label}): 429 ${isDaily ? `лимит ${spec.rpd}/д` : 'RPM/TPM'}`);
            continue;
          }
          if (res.status === 401 || res.status === 403) {
            recordModelUsage(providers, picked, modelId, { isAuthError: true, status: res.status, task: `media:${kind}`, ms: callMs, error: `HTTP ${res.status}`, persist: persistUsage });
            attempts.push(`${spec.label} (${picked.label}): HTTP ${res.status}`);
            continue;
          }
          if (!res.ok) {
            const safeErr = sanitizeErrorMessage(data?.error?.message || `HTTP ${res.status}`, picked.apiKey);
            recordModelUsage(providers, picked, modelId, { tokens: estTokens, status: res.status, task: `media:${kind}`, ms: callMs, error: safeErr, persist: persistUsage });
            attempts.push(`${spec.label} (${picked.label}): HTTP ${res.status}`);
            if (res.status === 404 || res.status >= 500) break;
            return { ok: false, code: `HTTP_${res.status}`, error: `${spec.label}: ${safeErr}` };
          }

          const totalTokens = Number(data?.usageMetadata?.promptTokenCount || estTokens);
          const quota = recordModelUsage(providers, picked, modelId, { tokens: totalTokens, status: 200, task: `media:${kind}`, ms: callMs, persist: persistUsage });
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
          const match = rawText.match(/\{[\s\S]*\}/);
          const parsed = JSON.parse(match ? match[0] : rawText);
          const l0 = redactText(String(parsed.l0_summary || parsed.summary || '').trim(), { maxLen: 1200 });
          if (!l0) return { ok: false, code: 'EMPTY_SUMMARY', error: 'Provider returned empty l0_summary.' };
          const l1Raw = parsed.l1_structure && typeof parsed.l1_structure === 'object' ? parsed.l1_structure : {};
          const l1Safe = JSON.parse(redactText(JSON.stringify(l1Raw), { maxLen: 4000 }));
          return {
            ok: true,
            l0Summary: l0,
            l1Structure: l1Safe,
            providerUsed: `byok-gemini:${modelId}`,
            modelUsed: modelId,
            modelLabel: spec.label,
            keyLabel: picked.label,
            tokensUsed: totalTokens,
            quota,
          };
        } catch (err) {
          const safeErr = sanitizeErrorMessage(err?.message || err, picked.apiKey);
          attempts.push(`${spec.label} (${picked.label}): ${err?.name === 'AbortError' ? 'timeout' : safeErr}`);
          if (err?.name === 'AbortError') break;
          return { ok: false, code: 'NETWORK_ERROR', error: safeErr };
        } finally {
          clearTimeout(timer);
        }
      }
    }
    return {
      ok: false,
      code: 'QUOTA_EXHAUSTED',
      error: attempts.length ? attempts.join(' · ') : 'No healthy Gemini key available.',
      attempts,
    };
  }

  if ((mode === 'openai-compat' || mode === 'openrouter') && kind === 'image') {
    const p = opts.providersOverride || loadProvidersSafe();
    const isOR = mode === 'openrouter';
    const base = (isOR
      ? (p.openrouterBaseUrl || 'https://openrouter.ai/api/v1')
      : (p.openaiBaseUrl || process.env.CROSSMEM_OPENAI_BASE_URL || '')).replace(/\/+$/, '');
    const key = isOR
      ? (p.openrouterApiKey || process.env.OPENROUTER_API_KEY || '')
      : (p.openaiApiKey || process.env.CROSSMEM_OPENAI_API_KEY || '');
    if (!base) return { ok: false, code: 'MISSING_CONFIG', error: 'missing_openai_base_url' };
    if (isOR && !key) return { ok: false, code: 'MISSING_KEY', error: 'OpenRouter API key не добавлен.' };
    const visModel = resolveModelForTask(cfg, mode, { ...opts, cascadeKind: 'vision' });
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (key) headers.Authorization = `Bearer ${key}`;
      if (isOR) {
        headers['HTTP-Referer'] = 'https://github.com/WiseYaroslav28/crossmem';
        headers['X-Title'] = 'CrossMem';
      }
      const makeBody = (withFmt) => JSON.stringify({
        model: visModel,
        temperature: 0.1,
        ...(withFmt ? { response_format: { type: 'json_object' } } : {}),
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: `data:${mime};base64,${b64}` } },
          ],
        }],
      });
      let res = await fetchImpl(`${base}/chat/completions`, { method: 'POST', signal: ctrl.signal, headers, body: makeBody(true) });
      if (res.status === 400) {
        res = await fetchImpl(`${base}/chat/completions`, { method: 'POST', signal: ctrl.signal, headers, body: makeBody(false) });
      }
      if (!res.ok) return { ok: false, code: `HTTP_${res.status}`, error: `${mode}_http_${res.status}` };
      const data = await res.json();
      const parsed = parseJsonLoose(data?.choices?.[0]?.message?.content || '{}');
      const l0 = redactText(String(parsed.l0_summary || parsed.summary || '').trim(), { maxLen: 1200 });
      if (!l0) return { ok: false, code: 'EMPTY_SUMMARY', error: 'Provider returned empty l0_summary.' };
      const l1Safe = JSON.parse(redactText(JSON.stringify(parsed.l1_structure || {}), { maxLen: 4000 }));
      return { ok: true, l0Summary: l0, l1Structure: l1Safe, providerUsed: `${mode}:${visModel}` };
    } catch (err) {
      return { ok: false, code: err?.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR', error: sanitizeErrorMessage(err?.message || err, key) };
    } finally {
      clearTimeout(timer);
    }
  }

  if (mode === 'ollama' && kind === 'image') {
    const p = opts.providersOverride || loadProvidersSafe();
    const base = (p.ollamaUrl || process.env.OLLAMA_HOST || 'http://127.0.0.1:11434').replace(/\/+$/, '');
    const visModel = resolveModelForTask(cfg, 'ollama', { ...opts, cascadeKind: 'vision' });
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetchImpl(`${base}/api/chat`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: visModel,
          stream: false,
          format: 'json',
          options: { temperature: 0.1 },
          messages: [{ role: 'user', content: prompt, images: [b64] }],
        }),
      });
      if (!res.ok) return { ok: false, code: `HTTP_${res.status}`, error: `ollama_vision_http_${res.status}` };
      const data = await res.json();
      const parsed = parseJsonLoose(data?.message?.content || '{}');
      const l0 = redactText(String(parsed.l0_summary || parsed.summary || '').trim(), { maxLen: 1200 });
      if (!l0) return { ok: false, code: 'EMPTY_SUMMARY', error: 'Ollama returned empty l0_summary (is the selected model multimodal?).' };
      const l1Safe = JSON.parse(redactText(JSON.stringify(parsed.l1_structure || {}), { maxLen: 4000 }));
      return { ok: true, l0Summary: l0, l1Structure: l1Safe, providerUsed: `ollama:${visModel}` };
    } catch (err) {
      return { ok: false, code: err?.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR', error: sanitizeErrorMessage(err?.message || err) };
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    ok: false,
    code: 'UNSUPPORTED_PROVIDER_FOR_MEDIA',
    error: `Provider "${mode}" does not support direct ${kind} enrichment (use byok-gemini for images/PDFs/audio, or openrouter/openai-compat/ollama for images).`,
  };
}

/**
 * Batched multimodal description: summarizes up to 4 images/audio/PDF files in ONE single Gemini API call
 * (1 RPD instead of 4 RPD!). Falls back smoothly across vision-capable free-tier models.
 */
export function hasVisionQuotaReserve(cfg, minReserveRpd = 50, providersOverride = null) {
  if (String(cfg?.chronicle?.provider || 'off') !== 'byok-gemini') return false;
  try {
    const providers = providersOverride || loadProvidersSafe();
    const keys = (Array.isArray(providers?.geminiKeys) ? providers.geminiKeys : []).filter((k) => k?.key && !k.disabled);
    if (!keys.length && !(process.env.GEMINI_API_KEY || '').trim()) return false;
    if (!keys.length) return true; // env key has untracked quota
    const today = getPacificDateKey();
    let totalRemaining = 0;
    for (const modelId of ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']) {
      const spec = getModelSpec(modelId);
      for (const k of keys) {
        const mb = k.models && k.models[modelId];
        if (mb && mb.usageDay === today) {
          if (mb.exhaustedPtDate === today) continue;
          totalRemaining += Math.max(0, spec.rpd - Number(mb.rpdUsed || 0));
        } else {
          totalRemaining += spec.rpd;
        }
      }
    }
    return totalRemaining >= Math.max(0, Number(minReserveRpd || 0));
  } catch {
    return false;
  }
}

export async function describeMediaBatchWithProvider(cfg, items = [], opts = {}) {
  const mode = String(cfg?.chronicle?.provider || 'off');
  if (mode !== 'byok-gemini') {
    return { ok: false, code: 'UNSUPPORTED_BATCH', error: 'Batch multimodal enrichment requires byok-gemini.' };
  }
  const maxBatch = Math.max(1, Math.min(8, Number(opts.batchSize || 6)));
  const list = (Array.isArray(items) ? items : []).slice(0, maxBatch).filter((it) => {
    if (!it?.filePath || !SUPPORTED_MULTIMODAL_MIMES.has(String(it.mime || '').toLowerCase())) return false;
    try {
      const st = fs.statSync(path.resolve(it.filePath));
      return st.isFile() && st.size > 0 && st.size <= MAX_MULTIMODAL_BYTES;
    } catch { return false; }
  });
  if (list.length === 0) return { ok: false, code: 'EMPTY_BATCH', error: 'No valid media files in batch.' };
  if (list.length === 1) {
    const one = list[0];
    const r = await describeMediaWithProvider(cfg, { ...opts, filePath: one.filePath, kind: one.kind, mime: one.mime });
    if (!r.ok) return r;
    return {
      ok: true,
      requestsMade: 1,
      modelUsed: r.modelUsed,
      modelLabel: r.modelLabel,
      keyLabel: r.keyLabel,
      tokensUsed: r.tokensUsed,
      quota: r.quota,
      results: [{ sha256: one.sha256, filePath: one.filePath, l0Summary: r.l0Summary, l1Structure: r.l1Structure, providerUsed: r.providerUsed }],
    };
  }

  const parts = [];
  let totalBytes = 0;
  const loaded = [];
  for (let i = 0; i < list.length; i++) {
    const it = list[i];
    const abs = path.resolve(it.filePath);
    const buf = fs.readFileSync(abs);
    if (totalBytes + buf.length > 18 * 1024 * 1024 && loaded.length > 0) break;
    totalBytes += buf.length;
    const idx = loaded.length;
    loaded.push({ ...it, abs, idx });
    parts.push({ text: `--- FILE #${idx} (${it.kind || 'image'}: "${path.basename(abs)}") ---` });
    parts.push({ inlineData: { mimeType: String(it.mime).toLowerCase(), data: buf.toString('base64') } });
  }

  const lang = String(opts.lang || '').toLowerCase();
  const batchPrompt = lang.startsWith('ru')
    ? [
        `Проанализируй ВСЕ ${loaded.length} файла выше за один проход для компактной памяти разработчика.`,
        'Верни СТРОГО JSON без markdown-обёрток. ВСЕ описания пиши строго на русском языке:',
        '{ "items": [ { "index": 0, "l0_summary": "2-3 ёмких предложения на русском: что показано/сказано, главные заголовки, цифры, кнопки, ошибки или решения (до 340 символов)", "l1_structure": { "keywords": ["..."], "visibleText": ["..."] } } ] }',
        `Обязательно верни объект для каждого индекса 0..${loaded.length - 1}. Любые API-ключи/пароли/токены заменяй на [REDACTED].`,
      ].join('\n')
    : [
        `Analyze ALL ${loaded.length} files above in one pass for compact developer memory.`,
        'Return STRICT JSON without markdown fences:',
        '{ "items": [ { "index": 0, "l0_summary": "2-3 concise sentences describing what is shown/spoken, key UI elements, errors, numbers, or decisions (<= 360 chars)", "l1_structure": { "keywords": ["..."], "visibleText": ["..."] } } ] }',
        `Include every index 0..${loaded.length - 1}. Replace any API keys, passwords, or tokens with [REDACTED].`,
      ].join('\n');
  parts.push({ text: batchPrompt });

  const providers = opts.providersOverride || loadProvidersSafe();
  const persistUsage = !opts.providersOverride;
  const fetchImpl = typeof opts.fetchImpl === 'function' ? opts.fetchImpl : fetch;
  const timeoutMs = Math.max(8000, Math.min(60_000, Number(opts.timeoutMs || 38_000)));
  const estTokens = loaded.length * 1300;
  const cascade = buildModelCascade(opts.model || cfg?.chronicle?.model, 'vision', opts.allowFallback !== false);
  const attempts = [];

  for (const modelId of cascade) {
    const spec = getModelSpec(modelId);
    const triedSlots = new Set();
    const maxTries = Math.min(Math.max(1, providers.geminiKeys?.length || 1), 3);
    for (let attempt = 0; attempt < maxTries; attempt++) {
      const picked = pickGeminiKeyForModel(providers, modelId, estTokens, triedSlots);
      if (!picked) { attempts.push(`${spec.label}: квота исчерпана`); break; }
      triedSlots.add(picked.slotKey);
      const callStart = Date.now();
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`;
        const res = await fetchImpl(url, {
          method: 'POST',
          signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': picked.apiKey },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.1, maxOutputTokens: 3200 },
          }),
        });
        const textBody = typeof res.text === 'function' ? await res.text() : JSON.stringify(await res.json());
        let data = null;
        try { data = JSON.parse(textBody); } catch {}
        const callMs = Date.now() - callStart;

        if (res.status === 429) {
          const rawErr = data?.error?.message || 'HTTP 429';
          const isDaily = /per\s*day|daily|rpd|requestsperday/i.test(rawErr);
          recordModelUsage(providers, picked, modelId, { isRateLimited: true, isDailyLimit: isDaily, status: 429, task: `media-batch:${loaded.length}`, ms: callMs, error: rawErr, persist: persistUsage });
          attempts.push(`${spec.label} (${picked.label}): 429 ${isDaily ? `лимит ${spec.rpd}/д` : 'RPM/TPM'}`);
          continue;
        }
        if (res.status === 401 || res.status === 403) {
          recordModelUsage(providers, picked, modelId, { isAuthError: true, status: res.status, task: `media-batch:${loaded.length}`, ms: callMs, error: `HTTP ${res.status}`, persist: persistUsage });
          attempts.push(`${spec.label} (${picked.label}): HTTP ${res.status}`);
          continue;
        }
        if (!res.ok) {
          const safeErr = sanitizeErrorMessage(data?.error?.message || `HTTP ${res.status}`, picked.apiKey);
          recordModelUsage(providers, picked, modelId, { tokens: estTokens, status: res.status, task: `media-batch:${loaded.length}`, ms: callMs, error: safeErr, persist: persistUsage });
          attempts.push(`${spec.label} (${picked.label}): HTTP ${res.status}`);
          break;
        }

        const totalTokens = Number(data?.usageMetadata?.promptTokenCount || estTokens);
        const quota = recordModelUsage(providers, picked, modelId, { tokens: totalTokens, status: 200, task: `media-batch:${loaded.length}`, ms: callMs, persist: persistUsage });
        const rawText = String(data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
        const m = rawText.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(m ? m[0] : rawText);
        const arr = Array.isArray(parsed?.items) ? parsed.items : [];
        const results = [];
        for (const it of loaded) {
          const found = arr.find((x) => Number(x?.index) === it.idx) || arr[it.idx];
          const l0 = redactText(String(found?.l0_summary || found?.summary || '').trim(), { maxLen: 1200 });
          if (!l0) continue;
          const l1Safe = JSON.parse(redactText(JSON.stringify(found?.l1_structure && typeof found.l1_structure === 'object' ? found.l1_structure : {}), { maxLen: 4000 }));
          results.push({ sha256: it.sha256, filePath: it.filePath, l0Summary: l0, l1Structure: l1Safe, providerUsed: `byok-gemini:${modelId}` });
        }
        if (results.length > 0) {
          return { ok: true, requestsMade: 1, modelUsed: modelId, modelLabel: spec.label, keyLabel: picked.label, tokensUsed: totalTokens, quota, results };
        }
        attempts.push(`${spec.label}: empty batch JSON`);
        break;
      } catch (err) {
        attempts.push(`${spec.label}: ${err?.name === 'AbortError' ? 'timeout' : sanitizeErrorMessage(err?.message || err, picked.apiKey)}`);
        break;
      } finally {
        clearTimeout(timer);
      }
    }
  }
  return { ok: false, code: 'QUOTA_EXHAUSTED', error: attempts.join(' · ') || 'Batch media enrichment failed.', attempts };
}

export async function callJsonLlm(cfg, systemPrompt, userPrompt, timeoutMs = 18_000, opts = {}) {
  const mode = String(cfg?.chronicle?.provider || 'off');
  const cascadeKind = opts.cascadeKind === 'background' ? 'background' : (opts.cascadeKind === 'vision' ? 'vision' : 'text');
  const explicitOrRole = String(
    opts.model
    || (cascadeKind === 'background' ? cfg?.chronicle?.backgroundModel : cfg?.chronicle?.liveModel)
    || cfg?.chronicle?.model
    || ''
  ).trim();
  const requestedModel = explicitOrRole;
  const model = resolveModelForTask(cfg, mode, { ...opts, cascadeKind });
  const safeUserFull = redactText(userPrompt, { maxLen: 46_000 });
  const fetchImpl = typeof opts.fetchImpl === 'function' ? opts.fetchImpl : fetch;
  const taskName = String(opts.task || 'compact');

  if (mode === 'off') return { ok: false, reason: 'provider_off' };

  try {
    if (mode === 'byok-gemini') {
      const providers = opts.providersOverride || loadProvidersSafe();
      const hasAnyKey = (Array.isArray(providers.geminiKeys) && providers.geminiKeys.some((k) => k?.key && !k.disabled))
        || Boolean((process.env.GEMINI_API_KEY || '').trim());
      if (!hasAnyKey) {
        return { ok: false, reason: 'no_api_key', detail: 'Ключ Gemini API не добавлен.' };
      }

      const persistUsage = !opts.providersOverride;
      const cascadeKind = opts.cascadeKind === 'background' ? 'background' : 'text';
      const cascade = buildModelCascade(requestedModel || 'auto', cascadeKind, opts.allowFallback !== false);
      const attempts = [];

      for (const modelId of cascade) {
        const spec = getModelSpec(modelId);
        // Respect per-model TPM (especially Gemma 4 31B/26B which have 16K TPM!)
        const safeUser = safeUserFull.length > spec.maxSafePromptChars
          ? `${safeUserFull.slice(0, Math.floor(spec.maxSafePromptChars * 0.42))}\n\n[…middle trimmed to fit ${spec.label} ${Math.round(spec.tpm / 1000)}K TPM budget…]\n\n${safeUserFull.slice(-Math.floor(spec.maxSafePromptChars * 0.54))}`
          : safeUserFull;
        // Conservative Cyrillic-aware token estimate (~2.6 chars/token)
        const estTokens = Math.max(100, Math.ceil((systemPrompt.length + safeUser.length) / 2.6));
        const triedSlots = new Set();
        const maxTries = Math.max(1, Math.min(4, providers.geminiKeys?.length || 1));

        for (let attempt = 0; attempt < maxTries; attempt++) {
          const skipDiag = {};
          const picked = pickGeminiKeyForModel(providers, modelId, estTokens, triedSlots, Date.now(), skipDiag);
          if (!picked) {
            const skipReason = skipDiag.reason === 'rpm'
              ? `минутный лимит ${spec.rpm} RPM — превентивный переход`
              : skipDiag.reason === 'tpm'
                ? `минутный лимит ${Math.round(spec.tpm / 1000)}K TPM — превентивный переход`
                : skipDiag.reason === 'cooldown'
                  ? 'охлаждение после 429 — превентивный переход'
                  : skipDiag.reason === 'tried'
                    ? 'все доступные ключи уже опробованы'
                    : `дневная квота исчерпана (${spec.rpd}/д)`;
            attempts.push(`${spec.label}: ${skipReason}`);
            break;
          }
          triedSlots.add(picked.slotKey);
          const callStart = Date.now();
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), timeoutMs);
          try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`;
            const bodyPayload = spec.supportsSystemInstruction
              ? {
                  systemInstruction: { parts: [{ text: systemPrompt }] },
                  contents: [{ role: 'user', parts: [{ text: safeUser }] }],
                  generationConfig: {
                    ...(spec.supportsJsonMode ? { responseMimeType: 'application/json' } : {}),
                    temperature: 0.1,
                    maxOutputTokens: 3200,
                  },
                }
              : {
                  contents: [{
                    role: 'user',
                    parts: [{ text: `${systemPrompt}\n\nCRITICAL: Return ONLY valid raw JSON matching the schema above. No markdown code fences, no extra prose.\n\n${safeUser}` }],
                  }],
                  generationConfig: {
                    temperature: 0.1,
                    maxOutputTokens: 2800,
                    // Gemma 4 defaults to heavy hidden thinking unless MINIMAL is set (prevents truncation & 30s+ timeouts)
                    ...(/^gemma-4/i.test(modelId) ? { thinkingConfig: { thinkingLevel: 'MINIMAL' } } : {}),
                  },
                };

            const res = await fetchImpl(url, {
              method: 'POST',
              signal: ctrl.signal,
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': picked.apiKey,
              },
              body: JSON.stringify(bodyPayload),
            });
            const textBody = typeof res.text === 'function' ? await res.text() : JSON.stringify(await res.json());
            let data = null;
            try { data = JSON.parse(textBody); } catch {}
            const callMs = Date.now() - callStart;

            if (res.status === 429) {
              const rawErr = data?.error?.message || 'HTTP 429';
              const isDaily = /per\s*day|daily|rpd|requestsperday/i.test(rawErr);
              recordModelUsage(providers, picked, modelId, {
                isRateLimited: true,
                isDailyLimit: isDaily,
                status: 429,
                task: taskName,
                ms: callMs,
                error: rawErr,
                persist: persistUsage,
              });
              attempts.push(`${spec.label} (${picked.label}): 429 ${isDaily ? `дневной лимит ${spec.rpd}/д` : 'минутный лимит RPM/TPM'}`);
              continue;
            }
            if (res.status === 401 || res.status === 403) {
              recordModelUsage(providers, picked, modelId, { isAuthError: true, status: res.status, task: taskName, ms: callMs, error: `HTTP ${res.status}`, persist: persistUsage });
              attempts.push(`${spec.label} (${picked.label}): ошибка ключа HTTP ${res.status}`);
              continue;
            }
            if (!res.ok) {
              const safeErr = sanitizeErrorMessage(data?.error?.message || `HTTP ${res.status}`, picked.apiKey);
              recordModelUsage(providers, picked, modelId, { tokens: estTokens, status: res.status, task: taskName, ms: callMs, error: safeErr, persist: persistUsage });
              attempts.push(`${spec.label} (${picked.label}): HTTP ${res.status}`);
              break;
            }

            const usageMeta = data?.usageMetadata || {};
            const realTokens = Number(usageMeta.promptTokenCount || estTokens)
              + Number(usageMeta.candidatesTokenCount || 0)
              + Number(usageMeta.thoughtsTokenCount || 0);
            const respParts = Array.isArray(data?.candidates?.[0]?.content?.parts) ? data.candidates[0].content.parts : [];
            const rawText = respParts
              .filter((p) => p && !p.thought && typeof p.text === 'string')
              .map((p) => p.text)
              .join('')
              .trim();
            const m = rawText.match(/\{[\s\S]*\}/);
            let parsedJson;
            try {
              parsedJson = JSON.parse(m ? m[0] : rawText);
            } catch (parseErr) {
              recordModelUsage(providers, picked, modelId, { tokens: realTokens, status: 200, task: taskName, ms: callMs, error: 'bad_json', persist: persistUsage });
              attempts.push(`${spec.label} (${picked.label}): некорректный JSON`);
              break;
            }
            const quota = recordModelUsage(providers, picked, modelId, { tokens: realTokens, status: 200, task: taskName, ms: callMs, persist: persistUsage });
            return {
              ok: true,
              json: parsedJson,
              provider: `byok-gemini:${modelId}`,
              modelUsed: modelId,
              modelLabel: spec.label,
              keyLabel: picked.label,
              tokensUsed: realTokens,
              quota,
              elapsedMs: callMs,
              attempts,
            };
          } catch (err) {
            const isAbort = err?.name === 'AbortError';
            const errTxt = isAbort ? 'timeout' : sanitizeErrorMessage(err?.message || err, picked.apiKey);
            recordModelUsage(providers, picked, modelId, {
              tokens: 0,
              status: isAbort ? 408 : 0,
              task: taskName,
              ms: Date.now() - callStart,
              error: errTxt,
              persist: persistUsage,
            });
            attempts.push(`${spec.label} (${picked.label}): ${isAbort ? 'таймаут' : errTxt}`);
            break;
          } finally {
            clearTimeout(timer);
          }
        }
      }
      return {
        ok: false,
        reason: attempts.some((a) => a.includes('429') || a.includes('квота')) ? 'gemini_rate_limited_all_models' : 'gemini_all_models_failed',
        detail: attempts.join(' · '),
        attempts,
      };
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const safeUser = safeUserFull;
    try {

    if (mode === 'ollama') {
      const p = opts.providersOverride || loadProvidersSafe();
      const base = (p.ollamaUrl || process.env.OLLAMA_HOST || 'http://127.0.0.1:11434').replace(/\/+$/, '');
      const tCall = Date.now();
      const res = await fetchImpl(`${base}/api/chat`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          stream: false,
          format: 'json',
          options: { temperature: 0.1 },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: safeUser },
          ],
        }),
      });
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        if (!opts.providersOverride) {
          appendRecentCall(p, { model: `ollama:${model}`, keyLabel: 'local', task: taskName, ok: false, status: res.status, latencyMs: Date.now() - tCall, error: errBody.slice(0, 120) });
          try { saveProviders(p); } catch {}
        }
        return { ok: false, reason: `ollama_http_${res.status}`, detail: `Ollama HTTP ${res.status}: ${sanitizeErrorMessage(errBody.slice(0, 180))}` };
      }
      const data = await res.json();
      const parsed = parseJsonLoose(data?.message?.content || '{}');
      if (!opts.providersOverride) {
        appendRecentCall(p, { model: `ollama:${model}`, keyLabel: 'local', task: taskName, ok: true, status: 200, tokens: Number(data?.prompt_eval_count || 0) + Number(data?.eval_count || 0), latencyMs: Date.now() - tCall });
        try { saveProviders(p); } catch {}
      }
      return { ok: true, json: parsed, provider: `ollama:${model}`, modelUsed: model, modelLabel: `Ollama · ${model}` };
    }

    if (mode === 'openai-compat' || mode === 'openrouter') {
      const p = opts.providersOverride || loadProvidersSafe();
      const connId = String(opts.connectionId || cfg?.chronicle?.activeConnectionId || '').trim();
      const activeConn = connId && Array.isArray(p.connections)
        ? p.connections.find((c) => c.id === connId && c.protocol === 'openai-compat')
        : null;
      const isOR = mode === 'openrouter' && !activeConn;
      const base = (activeConn
        ? activeConn.baseUrl
        : (isOR
          ? (p.openrouterBaseUrl || 'https://openrouter.ai/api/v1')
          : (p.openaiBaseUrl || process.env.CROSSMEM_OPENAI_BASE_URL || ''))).replace(/\/+$/, '');
      const key = activeConn
        ? String(activeConn.apiKey || '')
        : (isOR
          ? (p.openrouterApiKey || process.env.OPENROUTER_API_KEY || '')
          : (p.openaiApiKey || process.env.CROSSMEM_OPENAI_API_KEY || ''));
      const effModel = String(
        opts.model
        || (activeConn ? (cascadeKind === 'background' ? (activeConn.backgroundModel || activeConn.liveModel) : activeConn.liveModel) : '')
        || model
      ).trim() || defaultModelForMode(mode);
      if (!base) return { ok: false, reason: 'missing_openai_base_url', detail: 'Укажите Base URL для OpenAI-совместимого API.' };
      if (isOR && !key) return { ok: false, reason: 'missing_openrouter_key', detail: 'Добавьте API-ключ.' };
      const headers = { 'Content-Type': 'application/json', ...(activeConn?.customHeaders || {}) };
      if (key && !headers.Authorization) headers.Authorization = `Bearer ${key}`;
      if (isOR || /openrouter\.ai/i.test(base)) {
        headers['HTTP-Referer'] = 'https://github.com/WiseYaroslav28/crossmem';
        headers['X-Title'] = 'CrossMem';
      }
      const endpoint = /\/chat\/completions$/i.test(base) ? base : `${base}/chat/completions`;
      const tCall = Date.now();
      const buildBody = (withFormat) => JSON.stringify({
        model: effModel,
        temperature: 0.1,
        ...(withFormat ? { response_format: { type: 'json_object' } } : {}),
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: safeUser },
        ],
      });
      let res = await fetchImpl(endpoint, { method: 'POST', signal: ctrl.signal, headers, body: buildBody(true) });
      if (res.status === 400) {
        res = await fetchImpl(endpoint, { method: 'POST', signal: ctrl.signal, headers, body: buildBody(false) });
      }
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        const cleanErr = sanitizeErrorMessage(errBody.slice(0, 240), key);
        const retryHdr = Number(res.headers?.get?.('retry-after') || 0);
        const isCtx = res.status === 413 || /context.{0,20}(length|limit|window)|too many tokens|maximum context/i.test(errBody);
        const isRl = res.status === 429 || /rate.?limit|tokens per min|tpm/i.test(errBody);
        const labelTag = activeConn?.label || (isOR ? 'openrouter' : 'custom');
        if (!opts.providersOverride) {
          appendRecentCall(p, { model: `${mode}:${effModel}`, keyLabel: labelTag, task: taskName, ok: false, status: res.status, latencyMs: Date.now() - tCall, error: cleanErr.slice(0, 120) });
          try { saveProviders(p); } catch {}
        }
        return {
          ok: false,
          status: res.status,
          isContextLengthError: isCtx,
          isRateLimit: isRl,
          retryAfterSec: Number.isFinite(retryHdr) && retryHdr > 0 ? Math.min(120, Math.ceil(retryHdr)) : 0,
          reason: `${mode}_http_${res.status}`,
          detail: `${labelTag} HTTP ${res.status}: ${cleanErr}`,
        };
      }
      const data = await res.json();
      const txt = data?.choices?.[0]?.message?.content || '{}';
      const parsed = parseJsonLoose(txt);
      const labelTag = activeConn?.label || (isOR ? 'OpenRouter' : 'OpenAI-compat');
      if (!opts.providersOverride) {
        const usedTok = Number(data?.usage?.total_tokens || 0);
        appendRecentCall(p, { model: `${mode}:${effModel}`, keyLabel: labelTag, task: taskName, ok: true, status: 200, tokens: usedTok, latencyMs: Date.now() - tCall });
        try { saveProviders(p); } catch {}
      }
      return {
        ok: true,
        json: parsed,
        provider: `${mode}:${effModel}`,
        modelUsed: effModel,
        modelLabel: `${labelTag} · ${effModel}`,
        elapsedMs: Date.now() - tCall,
      };
    }

    if (mode === 'anthropic') {
      const p = opts.providersOverride || loadProvidersSafe();
      const connId = String(opts.connectionId || cfg?.chronicle?.activeConnectionId || '').trim();
      const activeConn = connId && Array.isArray(p.connections)
        ? p.connections.find((c) => c.id === connId && c.protocol === 'anthropic')
        : null;
      const rawBase = String(activeConn?.baseUrl || p.anthropicBaseUrl || 'https://api.anthropic.com').trim().replace(/\/+$/, '');
      const endpoint = /\/v1\/messages$/i.test(rawBase) ? rawBase : `${rawBase.replace(/\/v1$/i, '')}/v1/messages`;
      const key = String(activeConn?.apiKey || p.anthropicApiKey || process.env.ANTHROPIC_API_KEY || '').trim();
      if (!key) return { ok: false, reason: 'missing_anthropic_key', detail: 'Добавьте API-ключ Anthropic (x-api-key).' };
      const effModel = String(
        opts.model
        || (activeConn ? (cascadeKind === 'background' ? (activeConn.backgroundModel || activeConn.liveModel) : activeConn.liveModel) : '')
        || model
      ).trim() || defaultModelForMode('anthropic');
      const headers = {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        ...(activeConn?.customHeaders || {}),
      };
      const tCall = Date.now();
      const res = await fetchImpl(endpoint, {
        method: 'POST',
        signal: ctrl.signal,
        headers,
        body: JSON.stringify({
          model: effModel,
          max_tokens: 4096,
          temperature: 0.1,
          system: `${systemPrompt}\n\nReturn ONLY a valid JSON object without markdown fences or prose.`,
          messages: [{ role: 'user', content: safeUser }],
        }),
      });
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        const cleanErr = sanitizeErrorMessage(errBody.slice(0, 240), key);
        const retryHdr = Number(res.headers?.get?.('retry-after') || 0);
        const isCtx = res.status === 413 || /prompt is too long|context.{0,20}(length|limit)|too many tokens/i.test(errBody);
        const isRl = res.status === 429 || /rate_limit/i.test(errBody);
        const labelTag = activeConn?.label || 'Anthropic';
        if (!opts.providersOverride) {
          appendRecentCall(p, { model: `anthropic:${effModel}`, keyLabel: labelTag, task: taskName, ok: false, status: res.status, latencyMs: Date.now() - tCall, error: cleanErr.slice(0, 120) });
          try { saveProviders(p); } catch {}
        }
        return {
          ok: false,
          status: res.status,
          isContextLengthError: isCtx,
          isRateLimit: isRl,
          retryAfterSec: Number.isFinite(retryHdr) && retryHdr > 0 ? Math.min(120, Math.ceil(retryHdr)) : 0,
          reason: `anthropic_http_${res.status}`,
          detail: `${labelTag} HTTP ${res.status}: ${cleanErr}`,
        };
      }
      const data = await res.json();
      const blocks = Array.isArray(data?.content) ? data.content : [];
      const txt = blocks.filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('') || '{}';
      const parsed = parseJsonLoose(txt);
      const labelTag = activeConn?.label || 'Anthropic';
      const usedTok = Number(data?.usage?.input_tokens || 0) + Number(data?.usage?.output_tokens || 0);
      if (!opts.providersOverride) {
        appendRecentCall(p, { model: `anthropic:${effModel}`, keyLabel: labelTag, task: taskName, ok: true, status: 200, tokens: usedTok, latencyMs: Date.now() - tCall });
        try { saveProviders(p); } catch {}
      }
      return {
        ok: true,
        json: parsed,
        provider: `anthropic:${effModel}`,
        modelUsed: effModel,
        modelLabel: `${labelTag} · ${effModel}`,
        tokensUsed: usedTok,
        elapsedMs: Date.now() - tCall,
      };
    }

    if (mode === 'native-light') {
      if (process.env.CROSSMEM_INTERNAL_CALL === '1') {
        return { ok: false, reason: 'anti_recursion_guard' };
      }
      const p = opts.providersOverride || loadProvidersSafe();
      const runner = String(p.nativeLightRunner || 'agy');
      const prompt = `${systemPrompt}\n\nReturn ONLY raw JSON without markdown fences.\n\n${safeUser}`;
      const bin = runner === 'codex' ? 'codex' : (runner === 'claude' ? 'claude' : 'agy');
      const args = runner === 'agy'
        ? ['-p', prompt, '--model', model === 'auto-light' ? 'hydrogen' : model, '--effort', 'low', '--output-format', 'json']
        : runner === 'codex'
          ? ['exec', '--model', model === 'auto-light' ? 'luna' : model, prompt]
          : ['-p', prompt, '--model', model === 'auto-light' ? 'haiku' : model, '--output-format', 'json'];

      const raw = await new Promise((resolve, reject) => {
        execFile(bin, args, {
          shell: false,
          windowsHide: true,
          timeout: timeoutMs,
          maxBuffer: 2 * 1024 * 1024,
          env: {
            ...process.env,
            CROSSMEM_INTERNAL_CALL: '1',
            VITC_INTERNAL_CLI_CALL: '1',
          },
        }, (err, stdout) => {
          if (err) reject(err);
          else resolve(String(stdout || ''));
        });
      });

      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) return { ok: false, reason: 'native_light_no_json' };
      const parsed = JSON.parse(match[0]);
      const inner = typeof parsed.response === 'string'
        ? JSON.parse((parsed.response.match(/\{[\s\S]*\}/) || ['{}'])[0])
        : parsed;
      return { ok: true, json: inner, provider: `native-light:${runner}` };
    }

    return { ok: false, reason: `unknown_provider_${mode}` };
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    return { ok: false, reason: err?.name === 'AbortError' ? 'timeout' : sanitizeErrorMessage(err?.message || err) };
  }
}

/**
 * Validate and apply strict JSON diff operations returned by the async Crystallizer LLM.
 * Protected by `pinned = 1` guard and versioned revisions (full Undo!).
 */
export function applyChronicleDiffOps(db, cfg, projectKey, ops = [], meta = {}) {
  const actor = `crystallizer:${meta.provider || 'llm'}`;
  const policy = meta.policy || resolveChronicleMemoryPolicy(cfg, {
    projectKey,
    sessionUid: meta.sessionUid || '',
    hostSource: meta.source || '',
  });
  const isoSessionUid = policy.isChatIsolated ? policy.sessionUid : '';
  const isTargetAllowed = (tid) => {
    const id = String(tid || '').trim();
    if (!id) return true;
    const row = db.prepare('SELECT topic_id, scope_session_uid FROM chronicle_topics WHERE topic_id = ?').get(id);
    if (!row) return false;
    const rs = String(row.scope_session_uid || '').trim();
    if (isoSessionUid) return rs === isoSessionUid;
    return rs === '';
  };
  const applied = [];
  const skipped = [];

  for (const op of Array.isArray(ops) ? ops.slice(0, 12) : []) {
    if (!op || typeof op !== 'object') continue;
    const type = String(op.op || op.action || '').toLowerCase();
    if (type === 'noop') continue;

    if (type === 'open_topic' || type === 'enrich_topic' || type === 'record_decision' || type === 'update_handoff' || type === 'upsert') {
      const kind = type === 'record_decision' ? 'decision'
        : type === 'update_handoff' ? 'handoff'
        : (op.kind || 'topic');
      const rawTid = op.topicId || op.topic_id;
      const safeTid = (rawTid && isTargetAllowed(rawTid)) ? rawTid : undefined;
      const rawSup = op.supersedesTopicId || op.supersedes_topic_id;
      const safeSup = (rawSup && isTargetAllowed(rawSup)) ? rawSup : undefined;
      const res = saveChronicleCard(db, cfg, {
        action: 'upsert',
        actor,
        projectKey,
        topicId: safeTid,
        ...(isoSessionUid ? { scopeSessionUid: isoSessionUid } : {}),
        kind,
        title: op.title,
        moduleTag: op.moduleTag || op.module_tag,
        state: op.state || 'foreground_active',
        epistemicStatus: op.epistemicStatus || op.epistemic_status || 'unverified',
        ...(typeof op.pinned === 'boolean' ? { pinned: op.pinned } : {}),
        supersedesTopicId: safeSup,
        interruptedBy: (op.interruptedBy || op.interrupted_by) && isTargetAllowed(op.interruptedBy || op.interrupted_by)
          ? (op.interruptedBy || op.interrupted_by)
          : undefined,
        layer2Summary: op.layer2Summary || op.summary,
        goal: op.goal,
        rationale: op.rationale,
        nextSteps: op.nextSteps,
        optionBranches: op.optionBranches,
        knownDefects: op.knownDefects,
        linkedFiles: op.linkedFiles,
        sourceAnchors: meta.sourceAnchor ? [meta.sourceAnchor] : [],
        source: meta.source || '',
        sessionUid: meta.sessionUid || '',
        changeReason: op.reason || type,
        confidence: op.confidence,
      });
      if (res.ok) applied.push({ op: type, topicId: res.card.topicId, action: res.action });
      else skipped.push({ op: type, reason: res.error });
    } else if (type === 'park_for_acute' || type === 'set_state') {
      const rawTid = op.topicId || op.topic_id;
      if (rawTid && !isTargetAllowed(rawTid)) {
        skipped.push({ op: type, reason: 'blocked_by_memory_scope' });
        continue;
      }
      const targetState = type === 'park_for_acute' ? 'parked_needs_return' : op.state;
      const res = saveChronicleCard(db, cfg, {
        action: 'set_state',
        actor,
        topicId: rawTid,
        state: targetState,
        interruptedBy: (op.interruptedBy || op.interrupted_by) && isTargetAllowed(op.interruptedBy || op.interrupted_by)
          ? (op.interruptedBy || op.interrupted_by)
          : undefined,
        reason: op.reason || type,
      });
      if (res.ok) applied.push({ op: type, topicId: res.card.topicId, state: targetState });
      else skipped.push({ op: type, reason: res.error });
    }
  }

  return { ok: true, applied, skipped };
}

const DECOMPOSER_STEP1_SYSTEM = `You are CrossMem's Phase-1 Chronicle Decomposer & Router (M05 v1.30).
Given the project's slim Topic Table of Contents (TOC), the PREVIOUS assistant message, the NEW user message, and the NEW assistant reply, return ONLY strict JSON:
{
  "meaningful": true | false,
  "pending_proposals_from_prev_assistant": ["every concrete proposal/option offered in PREVIOUS assistant message"],
  "thematic_blocks": [
    {
      "module_tag": "short module/area slug (e.g. hud, compact, auth, legal)",
      "target_topic_id": "existing ID from TOC to update, OR '' to create a new card",
      "parent_topic_id": "parent topic ID if this is a subtopic/subsystem/deferred subtask, else ''",
      "lateral_related_topic_ids": ["up to 4 interacting topic IDs from TOC (NOT parent)"],
      "supersedes_topic_ids": ["old contradicting/obsolete ID(s) from TOC replaced by this new decision (else [])"],
      "action_taken": "CONTINUE_OR_REFINE | CONFIRM_PROPOSAL | SWITCH_TO_ACUTE_TOPIC | RETURN_TO_PARKED_TOPIC | RECORD_BTW_ASIDE | SKIP_NOISE",
      "kind": "topic | decision | fact | exploration",
      "claim_nature": "OPERATOR_DIRECTIVE | TECHNICAL_CLAIM",
      "fragment": "dense self-contained summary of all new facts, decisions, pros/cons, rejections & defects for THIS block only"
    }
  ],
  "indirectly_touched_topic_ids": ["IDs mentioned only in passing / comparison without modifying their own state"]
}
RULES:
1. Proposal inventory: ALWAYS list every proposal/option from PREVIOUS assistant message in pending_proposals_from_prev_assistant first.
2. Short replies ("да", "ок запускаем", "утверждаю оба", "option 1", "yes"): expand EVERY confirmed proposal into its own thematic_block with action_taken="CONFIRM_PROPOSAL" and claim_nature="OPERATOR_DIRECTIVE"!
3. Split subtopics early (don't wait for [>=12 SPLIT]!): distinct subsystems, UX fixes, or deferred tasks get their own child card (target_topic_id="", parent_topic_id=<parent>). Never dump subtopic tasks as text inside a parent card.
4. Direct vs Indirect: topics mentioned only as comparison/context go strictly in indirectly_touched_topic_ids (so we never reset their cooling/quarantine clock).
5. ALWAYS link related topics: populate lateral_related_topic_ids (1-4 existing TOC IDs) whenever this block builds on, modifies, fixes, or affects another topic (do NOT leave empty when TOC has related work!). If a new decision explicitly replaces or contradicts an existing TOC topic, list that old ID in supersedes_topic_ids!
6. Clean archival & STT hygiene: normalize obvious speech-to-text typos cleanly into literary wording (never quote raw gibberish as canon). When the dialogue confirms a task/release/bugfix is completely shipped and finished with ZERO open defects, route to it so Packer can mark it completed_archived instead of leaving stale tasks open forever.
7. Same language as user's message. Pure small-talk with zero decisions/facts/proposals -> {"meaningful": false, "pending_proposals_from_prev_assistant": [], "thematic_blocks": [], "indirectly_touched_topic_ids": []}.`;

const PACKER_STEP2_SYSTEM = `You are CrossMem's Phase-2 Isolated Layer-3 Card Packer (M05 v1.30).
You receive ONE thematic block, its existing target card's numbered atomic facts [F1]..[FN] (if updating), and optional parent card summary.
Return ONLY strict JSON:
{
  "wrong_target": false,
  "title": "5-11 crisp words, no trailing period (ONLY used for NEW cards — NEVER rename an unrelated existing card!)",
  "module_tag": "short slug",
  "kind": "topic | decision | fact | exploration",
  "state": "foreground_active | active_defect_subtask | parked_needs_return | disputed_awaiting_proof | deferred_backlog | completed_archived | rejected_obsolete",
  "epistemic_status": "user_canon | verified | unverified | disputed | refuted",
  "goal": "1 concise sentence: why this topic exists / what problem it solves",
  "layer2_summary": "1 dense paragraph (2-3 crisp dry sentences): goal + essence of decision + current status",
  "rationale": "why this approach was chosen over alternatives",
  "fact_operations": [
    { "op": "ADD | UPDATE | MERGE | SUPERSEDE", "target_fact_ids": ["F1"], "fact_text_ru": "ONE atomic fact <= 380 chars (no '; '-glued multi-facts)", "reason": "short why" }
  ],
  "adopted_branch": {
    "title": "short name of chosen approach (omit/null if no decision yet)",
    "summary": "1-2 sentences summarizing adopted approach",
    "pros": ["up to 5 key architectural advantages (do not repeat canon facts)"],
    "cons": ["up to 3 conscious tradeoffs/limits"]
  },
  "rejected_alternatives": [
    { "title": "explicitly rejected fork option ONLY (never prior draft revisions!)", "cons": ["key flaw"], "reason": "why user/evidence rejected it", "status": "rejected_alternative | rejected_verified | refuted_myth", "is_reason_objective_verified": true }
  ],
  "known_defects": [
    { "id": "DEF-1", "title": "short defect title", "description": "details", "status": "open | resolved | workaround | deferred", "resolution_note": "fix/patch note if resolved/workaround", "approved_by_operator": false }
  ],
  "next_steps": ["concrete next action(s) if unfinished"],
  "linked_files": ["ONLY real repo file paths like src/hud.js — NO URLs, NO prose, NO objects!"],
  "superseded_topic_ids": ["old conflicting DEC-/TOP- ID from TOC if replaced"],
  "is_decision_pivot": false,
  "pivot_summary_line": "v1: 'Первичная фиксация: <core>' <= 150 chars | v>=2: 'Было: <old> -> Стало: <new> (Причина: <why>)' <= 180 chars",
  "suspected_sycophancy_flip": false,
  "original_claim": "",
  "flipped_claim": "",
  "operator_doubt_quote": ""
}
RULES:
- CRITICAL ANTI-HIJACK RULE: If updating an existing Target Card whose subject/module is DIFFERENT from the Extracted fragment (e.g. quota UI routed into auth standards, or hourglass bug routed into compaction freeze), set "wrong_target": true and populate all fields for a brand-new dedicated card instead of mixing two unrelated topics!
- CRITICAL ANTI-HALLUCINATION RULE (PLANNED vs IMPLEMENTED): NEVER write "реализовано", "внедрено", "добавлена кнопка", "зеркалируется", "implemented", or "shipped" for ideas, proposals, or features described as planned, optional, deferred, or NOT yet built — prefix such facts explicitly with "[ПЛАН]" / "[PLAN]" or place them only in "next_steps"!
- Every fact slot is ONE atomic thesis (<=380 chars). When a parked/TBD decision becomes adopted, replace old temporary procedural fact slots via UPDATE/SUPERSEDE!
- Update existing defects to status="resolved" whenever the dialogue confirms they were fixed!
- Flag suspected_sycophancy_flip=true ONLY if the assistant reversed a prior technical claim 180 degrees purely after user doubt without physical proof.
- Same language as the user's message.`;

const RADAR_SYSTEM = `You are CrossMem's Pre-Turn Topic Radar.
Given (previous assistant text, new user message) and the project's hierarchical Topic Table of Contents (including closed/archived topics!), select which topic IDs should be temporarily elevated for this turn.
Return STRICT JSON:
{
  "activated": ["ID"],      // direct focus -> Plane 1 full depth (CAN revive closed/archived IDs!)
  "shifted_away": ["ID"],   // previous active topics user switched away from
  "indirect_p2": ["ID"],    // strongly related topics -> Plane 2 medium depth
  "indirect_p3": ["ID"],    // weakly related -> Plane 3 1-line
  "excluded": ["ID"],       // topics user explicitly negated ("not about X")
  "rationale": "brief 1-line reason"
}
Return ONLY IDs present in the TOC. Do not guess weak matches.`;

const SHORT_CONFIRM_RE = /^(да|ок|окей|ага|угу|согласен|утверждаю|подтверждаю|запуска[йе]м?|поехали|дела[йе]м?|оба|вариант\s*\d|yes|ok|okay|confirm|approved|go\s+ahead|proceed|do\s+both|option\s*[a-z0-9])[\s.!?,:;-]*$/i;

const TITLE_DUP_STOP_RE = /^(для|или|при|без|про|как|что|это|над|под|через|система|механизм|модуль|реализация|обновление|проектирование|the|and|for|with|from|system|module|update|design)$/i;

const OPPOSING_TITLE_PAIRS = [
  ['login', 'logout'], ['signin', 'signout'], ['enable', 'disable'], ['enabled', 'disabled'],
  ['add', 'remove'], ['create', 'delete'], ['show', 'hide'], ['open', 'close'], ['start', 'stop'],
  ['вкл', 'выкл'], ['включить', 'выключить'], ['добавить', 'удалить'], ['показать', 'скрыть'],
];

function tokenizeTitleForDedupe(raw) {
  return new Set(
    String(raw || '')
      .toLowerCase()
      .replace(/[^a-zа-яё0-9]+/gi, ' ')
      .split(/\s+/)
      .filter((t) => t && ((/^v?\d+$/.test(t)) || (t.length >= 3 && !TITLE_DUP_STOP_RE.test(t))))
      .map((t) => (/^v?\d+$/.test(t) ? t : (t.length >= 9 ? t.slice(0, 7) : t)))
  );
}

function hasOpposingTitleTerms(setA, setB) {
  for (const [x, y] of OPPOSING_TITLE_PAIRS) {
    const sx = x.length >= 9 ? x.slice(0, 7) : x;
    const sy = y.length >= 9 ? y.slice(0, 7) : y;
    if ((setA.has(sx) && setB.has(sy) && !setA.has(sy) && !setB.has(sx))
      || (setA.has(sy) && setB.has(sx) && !setA.has(sx) && !setB.has(sy))) {
      return true;
    }
  }
  return false;
}

/**
 * Finds an existing open Chronicle card whose title strongly overlaps a newly proposed card
 * so the background crystallizer enriches instead of spawning duplicate clone cards in the same turn.
 */
export function findDuplicateOpenTopic(db, projectKey, candidateTitle, moduleTag = '', parentId = '', policy = null) {
  const candToks = tokenizeTitleForDedupe(candidateTitle);
  if (candToks.size < 2 || !projectKey) return '';
  const candNums = [...candToks].filter((t) => /^v?\d+$/.test(t));
  const closedList = [...CLOSED_STATES];
  const placeholders = closedList.map(() => '?').join(', ');
  const rawRows = db.prepare(
    `SELECT topic_id, title, module_tag, parent_topic_id, state, kind, last_source, last_session_uid, scope_session_uid, source_anchors_json FROM chronicle_topics
     WHERE project_key = ? AND kind != 'handoff' AND state NOT IN (${placeholders})
     ORDER BY updated_at DESC LIMIT 120`
  ).all(projectKey, ...closedList);
  const rows = policy
    ? filterRowsByChroniclePolicy(rawRows, policy, { forWrite: true })
    : rawRows.filter((r) => !String(r.scope_session_uid || '').trim());
  const modLow = String(moduleTag || '').trim().toLowerCase();
  const specificMod = modLow && modLow !== 'general' && modLow !== 'misc';
  const parStr = String(parentId || '').trim();
  let bestId = '';
  let bestScore = 0;
  for (const r of rows) {
    const rowToks = tokenizeTitleForDedupe(r.title);
    if (rowToks.size < 2) continue;
    // Never merge different numbered phases/versions (e.g. "Phase 1" vs "Phase 2", "v1" vs "v2")
    const rowNums = [...rowToks].filter((t) => /^v?\d+$/.test(t));
    if (candNums.length > 0 && rowNums.length > 0 && candNums.join(',') !== rowNums.join(',')) continue;
    if (hasOpposingTitleTerms(candToks, rowToks)) continue;
    let inter = 0;
    for (const t of candToks) if (rowToks.has(t)) inter++;
    if (inter < 2) continue;
    const union = candToks.size + rowToks.size - inter;
    const jaccard = union > 0 ? inter / union : 0;
    const sameScope = (parStr && String(r.parent_topic_id || '') === parStr)
      || (specificMod && String(r.module_tag || '').toLowerCase() === modLow);
    const threshold = sameScope ? 0.58 : 0.72;
    if (jaccard >= threshold && jaccard > bestScore) {
      bestScore = jaccard;
      bestId = r.topic_id;
    }
  }
  return bestId;
}

/**
 * Finds open topics whose title strongly overlaps `candidateTitle` EXCEPT for opposing polarity terms
 * (e.g. "enable X" vs "disable X"), returning them as supersede candidates for Phase-2 Packer.
 */
export function findOpposingOpenTopics(db, projectKey, candidateTitle, policy = null, limit = 3) {
  const candToks = tokenizeTitleForDedupe(candidateTitle);
  if (candToks.size < 2 || !projectKey) return [];
  const closedList = [...CLOSED_STATES];
  const placeholders = closedList.map(() => '?').join(', ');
  const rawRows = db.prepare(
    `SELECT topic_id, title, state, epistemic_status, layer2_summary, last_source, last_session_uid, scope_session_uid, source_anchors_json FROM chronicle_topics
     WHERE project_key = ? AND kind != 'handoff' AND state NOT IN (${placeholders})
     ORDER BY updated_at DESC LIMIT 120`
  ).all(projectKey, ...closedList);
  const rows = policy
    ? filterRowsByChroniclePolicy(rawRows, policy, { forWrite: true })
    : rawRows.filter((r) => !String(r.scope_session_uid || '').trim());
  const hits = [];
  for (const r of rows) {
    const rowToks = tokenizeTitleForDedupe(r.title);
    if (rowToks.size < 2 || !hasOpposingTitleTerms(candToks, rowToks)) continue;
    let inter = 0;
    for (const t of candToks) if (rowToks.has(t)) inter++;
    const union = candToks.size + rowToks.size - inter;
    const jac = union > 0 ? inter / union : 0;
    if (inter >= 1 && jac >= 0.25) {
      hits.push({ topicId: r.topic_id, title: r.title, state: r.state, epistemicStatus: r.epistemic_status, summary: String(r.layer2_summary || '').slice(0, 180), score: jac });
    }
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

function isPathInsideRoot(candidateAbs, rootAbs) {
  const rel = path.relative(rootAbs, candidateAbs);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

/**
 * Prevents automated crystallizers from attaching hallucinated file paths (e.g. invented
 * `src/audit_engine.js` mentioned nowhere in the dialogue and absent on disk).
 */
export function filterGroundedLinkedFiles(db, projectKey, incomingFiles, evidenceText = '', existingFiles = []) {
  if (!Array.isArray(incomingFiles) || incomingFiles.length === 0) return [];
  const evNorm = `${String(evidenceText || '')}\n${(Array.isArray(existingFiles) ? existingFiles : []).join('\n')}`
    .replace(/\\/g, '/')
    .toLowerCase();
  const roots = [];
  if (db && projectKey) {
    try {
      const pr = db.prepare('SELECT canonical_paths_json FROM projects WHERE project_key = ? LIMIT 1').get(projectKey);
      if (pr?.canonical_paths_json) {
        const parsed = JSON.parse(pr.canonical_paths_json);
        if (Array.isArray(parsed)) {
          for (const p of parsed) if (typeof p === 'string' && p.trim()) roots.push(path.resolve(p.trim()));
        }
      }
    } catch {}
  }
  const hasBoundedToken = (hay, needle) => {
    if (!needle) return false;
    let from = 0;
    while (from <= hay.length - needle.length) {
      const pos = hay.indexOf(needle, from);
      if (pos < 0) return false;
      const before = pos > 0 ? hay[pos - 1] : ' ';
      const after = pos + needle.length < hay.length ? hay[pos + needle.length] : ' ';
      if (!/[a-zа-яё0-9_/\\.-]/i.test(before) && !/[a-zа-яё0-9_/\\.-]/i.test(after)) return true;
      from = pos + 1;
    }
    return false;
  };
  const kept = [];
  for (const raw of incomingFiles) {
    const s = typeof raw === 'string'
      ? raw.trim()
      : (raw && typeof raw === 'object' ? String(raw.path || raw.filePath || raw.file_path || raw.file || '').trim() : '');
    if (!s) continue;
    const norm = s.replace(/\\/g, '/').replace(/^\.\//, '').replace(/:\d+(?::\d+)?$/, '').replace(/#L?\d+(?:-L?\d+)?$/i, '').trim();
    if (!norm || norm === '.' || norm === '..') continue;
    const normLow = norm.toLowerCase();
    const base = normLow.split('/').pop() || '';
    const hasDir = normLow.includes('/');
    // Bare tokens without directory separator MUST have a file extension (blocks bare words like "src", "test")
    if (!hasDir && !base.includes('.')) continue;
    // 1. Exact relative/full path explicitly written in evidence or existing linked files
    if (hasBoundedToken(evNorm, normLow)) { kept.push(raw); continue; }
    // 2. Bare filename (no fake directory prefix!) mentioned in evidence
    if (!hasDir && base.length >= 4 && base.includes('.') && hasBoundedToken(evNorm, base)) { kept.push(raw); continue; }
    // 3. Verified real regular file on disk strictly inside one of the project's canonical roots
    try {
      const isAbs = /^[a-z]:\//i.test(norm) || norm.startsWith('/');
      let existsInRoot = false;
      for (const rt of roots.slice(0, 6)) {
        const resolved = isAbs ? path.resolve(norm) : path.resolve(rt, norm);
        if (!isPathInsideRoot(resolved, rt)) continue;
        if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) { existsInRoot = true; break; }
      }
      if (existsInRoot) { kept.push(raw); continue; }
    } catch {}
  }
  return kept;
}

function buildCardPackerContext(db, targetId, parentId) {
  const parts = [];
  if (targetId) {
    const row = db.prepare('SELECT * FROM chronicle_topics WHERE topic_id = ?').get(targetId);
    if (row) {
      let l3 = {};
      try { l3 = JSON.parse(row.layer3_json || '{}'); } catch {}
      const facts = normalizeCanonFacts(l3.canonFacts || []);
      parts.push(`## Existing Target Card (${row.topic_id} v${row.version} | ${row.state} | ${row.epistemic_status})`);
      parts.push(`Title: ${row.title}`);
      if (l3.goal) parts.push(`Goal: ${l3.goal}`);
      if (row.layer2_summary) parts.push(`Current L2: ${row.layer2_summary}`);
      if (facts.length) {
        parts.push('Numbered atomic facts:');
        for (const f of facts) {
          const suf = formatStepSuffix(f.steps);
          parts.push(`  [${f.id}] ${f.text}${suf ? ' ' + suf : ''}`);
        }
      } else {
        parts.push('Numbered atomic facts: (none yet — extract atomic facts via ADD)');
      }
      if (Array.isArray(l3.knownDefects) && l3.knownDefects.length) {
        parts.push(`Existing defects: ${JSON.stringify(l3.knownDefects.slice(0, 10))}`);
      }
      if (Array.isArray(l3.optionBranches) && l3.optionBranches.length) {
        parts.push(`Existing branches: ${JSON.stringify(l3.optionBranches.slice(0, 8))}`);
      }
      const children = db.prepare(
        `SELECT topic_id, title, state FROM chronicle_topics WHERE parent_topic_id = ? LIMIT 12`
      ).all(targetId);
      if (children.length) {
        parts.push(`Child subtopics (keep parent focused on cross-cutting invariants only): ${children.map((c) => `[${c.topic_id}] ${c.title} (${c.state})`).join('; ')}`);
      }
    }
  }
  if (parentId && parentId !== targetId) {
    const pRow = db.prepare('SELECT topic_id, title, layer2_summary, layer3_json FROM chronicle_topics WHERE topic_id = ?').get(parentId);
    if (pRow) {
      let pl3 = {};
      try { pl3 = JSON.parse(pRow.layer3_json || '{}'); } catch {}
      parts.push(`## Parent Topic Context (${pRow.topic_id})`);
      parts.push(`Title: ${pRow.title}${pl3.goal ? ` | Goal: ${pl3.goal}` : ''}`);
      if (pRow.layer2_summary) parts.push(`Parent L2: ${pRow.layer2_summary.slice(0, 260)}`);
    }
  }
  return parts.join('\n');
}

export async function runAsyncCrystallizer(db, cfg, params = {}) {
  const {
    projectKey,
    sessionUid = '',
    source = '',
    prevAssistantText = '',
    userText = '',
    assistantText = '',
    turnIndex = 0,
    fetchImpl,
    providersOverride,
    skipGate = false,
  } = params;
  if (!projectKey || cfg?.chronicle?.provider === 'off' || cfg?.chronicle?.recordEnabled === false) {
    return { ok: false, skipped: cfg?.chronicle?.recordEnabled === false ? 'record_disabled' : 'provider_off' };
  }

  // Non-overlapping worker lock per project
  const { locksDir } = getPaths();
  fs.mkdirSync(locksDir, { recursive: true });
  const lockPath = path.join(locksDir, `cryst-${projectKey.replace(/[^a-z0-9_-]/gi, '_')}.lock`);
  if (fs.existsSync(lockPath)) {
    const ageMs = Date.now() - fs.statSync(lockPath).mtimeMs;
    if (ageMs < 60_000) return { ok: false, skipped: 'worker_locked' };
  }
  fs.writeFileSync(lockPath, String(process.pid), 'utf8');

  try {
    const effectiveHost = params.policyHostSource || source;
    const crystPolicy = resolveChronicleMemoryPolicy(cfg, {
      projectKey,
      sessionUid,
      hostSource: effectiveHost,
    });
    const normSrc = String(source || '').trim().toLowerCase();
    if (
      !crystPolicy.isChatIsolated
      && normSrc
      && (isSourceDisabledForProject(cfg, projectKey, normSrc)
        || (params.policyHostSource && !crystPolicy.allowedSources.includes(normSrc)))
    ) {
      return { ok: true, meaningful: false, skipped: 'source_disabled_by_policy', applied: [] };
    }
    const isoSessionUid = crystPolicy.isChatIsolated ? crystPolicy.sessionUid : '';
    const toc = buildHierarchicalToc(db, projectKey, 100, crystPolicy, { forWrite: true });
    const hasShortConfirmWithContext = Boolean(prevAssistantText.trim().length > 60 && SHORT_CONFIRM_RE.test(String(userText || '').trim()));

    // 0-output-token gate for byok-gemini: skip LLM diff on pure small-talk,
    // BUT never drop short confirmations ("да / запускаем / оба") when prevAssistantText had proposals!
    if (!skipGate && !hasShortConfirmWithContext && cfg?.chronicle?.provider === 'byok-gemini' && cfg?.chronicle?.decisionGate !== false) {
      const gate = await callGeminiDecisionGate(cfg, {
        userText,
        assistantText,
        toc,
        fetchImpl,
        providersOverride,
      });
      if (gate.ok && !gate.meaningful) {
        return {
          ok: true,
          meaningful: false,
          skippedByGate: true,
          gateScore: gate.gateScore,
          applied: [],
          provider: `byok-gemini:${DECISIONS_MODEL}`,
        };
      }
    }

    const useTwoPhase = cfg?.chronicle?.twoPhase !== false && params.twoPhase !== false;
    const step1Prompt = [
      `## Current Project TOC (${projectKey})`,
      toc || '(empty — create clean structured topic cards)',
      '',
      ...(prevAssistantText.trim() ? [
        '## PREVIOUS Assistant Message (inventory proposals from here!)',
        redactText(prevAssistantText.slice(-2600), { maxLen: 2600 }),
        '',
      ] : []),
      `## Latest Dialogue Turn (source=${source || 'ide'}, session_msg_index=${turnIndex})`,
      `USER:\n${redactText(userText, { maxLen: 3200 })}`,
      '',
      `ASSISTANT:\n${redactText(assistantText, { maxLen: 4000 })}`,
    ].join('\n');

    const res = await callJsonLlm(cfg, DECOMPOSER_STEP1_SYSTEM, step1Prompt, 42_000, {
      cascadeKind: 'background',
      task: 'chronicle:decompose',
      fetchImpl,
      providersOverride,
    });

    if (!res.ok) return res;

    // Quietly auto-describe recent pending media in the background (1 batch of up to 6 files)
    let bgMediaEnriched = 0;
    if (
      !params.skipMediaEnrich
      && cfg?.chronicle?.autoEnrichMedia !== false
      && cfg?.chronicle?.provider === 'byok-gemini'
      && hasVisionQuotaReserve(cfg, Number(params.mediaReserveRpd ?? 50), providersOverride)
    ) {
      try {
        const pendingRows = crystPolicy.isChatIsolated
          ? db.prepare(`
              SELECT sha256, kind, mime, file_path, project_key
              FROM media_index
              WHERE status = 'pending'
                AND (l0_summary IS NULL OR l0_summary = '')
                AND kind IN ('image', 'pdf', 'audio')
                AND source_anchors_json LIKE ?
              ORDER BY updated_at DESC
              LIMIT 12
            `).all(`%${crystPolicy.sessionUid}%`)
          : db.prepare(`
              SELECT sha256, kind, mime, file_path, project_key
              FROM media_index
              WHERE status = 'pending'
                AND (l0_summary IS NULL OR l0_summary = '')
                AND kind IN ('image', 'pdf', 'audio')
                AND (project_key = ? OR (? != '' AND source_anchors_json LIKE ?))
              ORDER BY updated_at DESC
              LIMIT 12
            `).all(projectKey, sessionUid, sessionUid ? `%${sessionUid}%` : '');
        const cutoffMs = Date.now() - 7 * 86400_000;
        const fresh = [];
        for (const r of pendingRows) {
          if (fresh.length >= 6) break;
          try {
            const st = fs.statSync(r.file_path);
            if (st.isFile() && st.size > 0 && st.size <= MAX_MULTIMODAL_BYTES && st.mtimeMs >= cutoffMs) {
              fresh.push(r);
            }
          } catch {}
        }
        if (fresh.length > 0) {
          const wantRuBg = /[а-яА-ЯёЁ]/.test(`${userText} ${assistantText}`);
          const batchRes = await describeMediaBatchWithProvider(cfg, fresh.map((r) => ({
            sha256: r.sha256,
            filePath: r.file_path,
            kind: r.kind,
            mime: r.mime,
          })), {
            lang: wantRuBg ? 'ru' : '',
            batchSize: 6,
            timeoutMs: 28_000,
            fetchImpl,
            providersOverride,
          });
          if (batchRes.ok && Array.isArray(batchRes.results)) {
            for (const item of batchRes.results) {
              registerMedia(db, {
                filePath: item.filePath,
                projectKey: projectKey || '',
                l0Summary: item.l0Summary,
                l1Structure: item.l1Structure,
                providerUsed: item.providerUsed,
              });
              bgMediaEnriched++;
            }
          }
        }
      } catch {}
    }

    if (!res.ok) return { ...res, ...(bgMediaEnriched ? { mediaAutoEnriched: bgMediaEnriched } : {}) };

    // Backward-compatible path: if LLM/test mock emitted single-shot `ops[]` without `thematic_blocks`
    if (Array.isArray(res.json?.ops) && !Array.isArray(res.json?.thematic_blocks)) {
      if (!res.json?.meaningful || res.json.ops.length === 0) {
        return { ok: true, meaningful: false, applied: [], provider: res.provider, ...(bgMediaEnriched ? { mediaAutoEnriched: bgMediaEnriched } : {}) };
      }
      const applied = applyChronicleDiffOps(db, cfg, projectKey, res.json.ops, {
        provider: res.provider,
        source,
        sessionUid,
        sourceAnchor: sessionUid ? { source, sessionUid, turnFrom: turnIndex, turnTo: turnIndex } : null,
      });
      return { ok: true, meaningful: true, mode: 'single_phase', provider: res.provider, ...(bgMediaEnriched ? { mediaAutoEnriched: bgMediaEnriched } : {}), ...applied };
    }

    const rawBlocks = Array.isArray(res.json?.thematic_blocks) ? res.json.thematic_blocks : [];
    const blocks = rawBlocks
      .filter((b) => b && typeof b === 'object' && String(b.action_taken || '').toUpperCase() !== 'SKIP_NOISE' && String(b.fragment || b.fragment_ru || '').trim().length >= 8)
      .slice(0, 4);

    const curProjTurn = nextProjectTurnSeq(db, projectKey);
    const rawTocRows = db.prepare(
      'SELECT topic_id, last_source, last_session_uid, scope_session_uid, source_anchors_json FROM chronicle_topics WHERE project_key = ?'
    ).all(projectKey);
    const validTocIds = new Set(
      filterRowsByChroniclePolicy(rawTocRows, crystPolicy, { forWrite: true }).map((r) => r.topic_id)
    );
    const indirectIds = Array.isArray(res.json?.indirectly_touched_topic_ids) ? res.json.indirectly_touched_topic_ids : [];
    let indirectTouched = 0;
    for (const iid of indirectIds) {
      const cleanIid = String(iid || '').trim();
      if (!cleanIid || !validTocIds.has(cleanIid)) continue;
      if (touchTopicIndirectly(db, cleanIid, curProjTurn, Number(cfg?.planes?.totalWeightWindow ?? 100))) {
        indirectTouched++;
      }
    }

    if (res.json?.meaningful === false || blocks.length === 0) {
      return {
        ok: true,
        meaningful: false,
        mode: 'two_phase',
        indirectTouched,
        applied: [],
        skipped: [],
        provider: res.provider,
        ...(bgMediaEnriched ? { mediaAutoEnriched: bgMediaEnriched } : {}),
      };
    }

    // M05 v1.30 pre-Step-2 structural split guards (duplicate target_topic_id & >=12-fact overflow!)
    const seenTargets = new Set();
    const applied = [];
    const skipped = [];
    const anchor = sessionUid ? { source, sessionUid, turnFrom: turnIndex, turnTo: turnIndex } : null;
    const actor = `crystallizer:${res.provider || 'llm'}`;
    const isShortReply = String(userText || '').trim().length < 400;

    for (const blk of blocks) {
      let targetId = String(blk.target_topic_id || '').trim();
      let parentId = String(blk.parent_topic_id || '').trim();
      if (targetId && !validTocIds.has(targetId)) targetId = '';
      if (parentId && !validTocIds.has(parentId)) parentId = '';
      if (targetId && targetId === parentId) targetId = '';

      // Duplicate target in the same turn -> auto-spawn child subtopic!
      if (targetId && seenTargets.has(targetId)) {
        parentId = targetId;
        targetId = '';
      }
      // 12-fact parent overflow guard -> route new non-trivial block into a child subtopic!
      if (targetId && !isShortReply) {
        const tRow = db.prepare('SELECT parent_topic_id, layer3_json FROM chronicle_topics WHERE topic_id = ?').get(targetId);
        if (tRow) {
          let tl3 = {};
          try { tl3 = JSON.parse(tRow.layer3_json || '{}'); } catch {}
          const fc = Array.isArray(tl3.canonFacts) ? tl3.canonFacts.length : 0;
          if (!tRow.parent_topic_id && fc >= 12) {
            parentId = targetId;
            targetId = '';
          } else if (tRow.parent_topic_id && fc >= 10) {
            parentId = tRow.parent_topic_id;
            targetId = '';
          }
        }
      }
      if (targetId) seenTargets.add(targetId);

      const frag = String(blk.fragment || blk.fragment_ru || '').trim();
      const isOpDir = String(blk.claim_nature || '').toUpperCase() === 'OPERATOR_DIRECTIVE';
      let lateralIds = (Array.isArray(blk.lateral_related_topic_ids) ? blk.lateral_related_topic_ids : [])
        .map((id) => String(id || '').trim())
        .filter((id) => id && validTocIds.has(id) && id !== targetId && id !== parentId)
        .slice(0, 4);

      if (!useTwoPhase) {
        const saved = saveChronicleCard(db, cfg, {
          action: 'upsert',
          topicId: targetId || undefined,
          parentTopicId: parentId || undefined,
          lateralTopicIds: lateralIds,
          workspace: projectKey,
          ...(isoSessionUid ? { scopeSessionUid: isoSessionUid } : {}),
          kind: blk.kind || 'topic',
          moduleTag: blk.module_tag || '',
          title: frag.slice(0, 80),
          layer2Summary: frag,
          canonFacts: [frag],
          epistemicStatus: isOpDir ? 'user_canon' : 'unverified',
          isOperatorDirective: isOpDir,
          source,
          sessionUid,
          turnSeq: curProjTurn,
          sourceAnchors: anchor ? [anchor] : [],
          actor,
        });
        if (saved.ok) applied.push({ op: 'pack_lite', topicId: saved.card.topicId, title: saved.card.title });
        else skipped.push({ op: 'pack_lite', reason: saved.error || saved.blocked });
        continue;
      }

      // Pre-Phase-2 dedupe check: if Decomposer left target_topic_id empty but matches an open topic,
      // route to it BEFORE Packer runs so Packer receives its real existing facts [F1]..[FN]!
      if (!targetId && frag && String(blk.kind || '').toLowerCase() !== 'handoff') {
        const preDup = findDuplicateOpenTopic(db, projectKey, frag.slice(0, 110), blk.module_tag || '', parentId, crystPolicy);
        if (preDup && !seenTargets.has(preDup)) {
          targetId = preDup;
          if (parentId === targetId) parentId = '';
          seenTargets.add(targetId);
        }
      }

      const rejectedTargetIds = new Set();
      let detachedWrongTarget = false;
      // Write-side topic-coherence gate (0 output tokens via gemini-decision-1):
      // compares EXISTING CARD against Decomposer's expanded `frag` so normal <400-char prompts are protected too!
      if (
        targetId
        && frag.length >= 25
        && !hasShortConfirmWithContext
        && cfg?.chronicle?.provider === 'byok-gemini'
        && cfg?.chronicle?.decisionGate !== false
      ) {
        try {
          const tgtRow = db.prepare('SELECT title, module_tag, layer2_summary FROM chronicle_topics WHERE topic_id = ?').get(targetId);
          if (tgtRow?.title) {
            const coh = await callGeminiDecisions(cfg, {
              input: [
                `EXISTING CARD [${targetId}] (mod:${tgtRow.module_tag || 'general'}): ${tgtRow.title}`,
                tgtRow.layer2_summary ? `Summary: ${String(tgtRow.layer2_summary).slice(0, 260)}` : '',
                '',
                `NEW FRAGMENT (mod:${blk.module_tag || 'general'}): ${redactText(frag, { maxLen: 600 })}`,
              ].filter(Boolean).join('\n'),
              questions: {
                same_topic: {
                  type: 'noul',
                  instructions: `Is the NEW FRAGMENT genuinely an update to the EXACT SAME specific topic as EXISTING CARD "${String(tgtRow.title).slice(0, 80)}"? Answer No if they are different subsystems/bugs (even within the same project) so a separate card should be created.`,
                },
              },
              timeoutMs: 2500,
              minReserveRpd: 25,
              task: 'chronicle:coherence_gate',
              fetchImpl,
              providersOverride,
            });
            if (coh.ok && hasValidNoulAnswer(coh.answers?.same_topic)) {
              const prob = extractNoulConfidence(coh.answers.same_topic);
              if (prob < 0.45) {
                rejectedTargetIds.add(targetId);
                seenTargets.delete(targetId);
                targetId = '';
                parentId = '';
                lateralIds = [];
              }
            }
          }
        } catch {}
      }

      // Phase 2 — Isolated Layer-3 Packer for THIS single thematic block!
      const step1SupersedeIds = Array.isArray(blk.supersedes_topic_ids)
        ? blk.supersedes_topic_ids.map((x) => String(x || '').trim()).filter((id) => id && id !== targetId && validTocIds.has(id)).slice(0, 4)
        : [];
      const opposingCands = findOpposingOpenTopics(db, projectKey, frag.slice(0, 140), crystPolicy, 3)
        .filter((c) => c.topicId !== targetId && validTocIds.has(c.topicId));
      const candidateSupIds = [...new Set([...step1SupersedeIds, ...opposingCands.map((c) => c.topicId)])].slice(0, 5);
      const candidateSupRows = candidateSupIds.length
        ? candidateSupIds.map((cid) => db.prepare('SELECT topic_id, title, state, epistemic_status, layer2_summary FROM chronicle_topics WHERE topic_id = ?').get(cid)).filter(Boolean)
        : [];
      const supersedeCandidatesCtx = candidateSupRows.length
        ? [
            '## Candidate Conflicting / Superseded TOC Cards (put any ID replaced by this decision into superseded_topic_ids!)',
            ...candidateSupRows.map((r) => `- [${r.topic_id}] (${r.state}, ${r.epistemic_status}) ${r.title}: ${String(r.layer2_summary || '').slice(0, 180)}`),
          ].join('\n')
        : '';
      const cardCtx = buildCardPackerContext(db, targetId, parentId);
      const step2Prompt = [
        cardCtx || '## Target Card: NEW CARD (no existing facts yet)',
        ...(supersedeCandidatesCtx ? ['', supersedeCandidatesCtx] : []),
        '',
        `## Block Routing`,
        `action=${blk.action_taken || 'CONTINUE_OR_REFINE'} | module=${blk.module_tag || 'general'} | kind=${blk.kind || 'topic'} | claim=${blk.claim_nature || 'TECHNICAL_CLAIM'}${parentId ? ` | parent=${parentId}` : ''}`,
        `Extracted fragment:\n${redactText(frag, { maxLen: 2000 })}`,
        '',
        `## Dialogue Excerpt (session_msg_index=${turnIndex}; do NOT copy this number as [шаг #N]!)`,
        ...(prevAssistantText.trim() ? [`PREV ASSISTANT (tail): ${redactText(prevAssistantText.slice(-900), { maxLen: 900 })}`] : []),
        `USER: ${redactText(userText.slice(-1800), { maxLen: 1800 })}`,
        `ASSISTANT: ${redactText(assistantText.slice(-2200), { maxLen: 2200 })}`,
      ].join('\n');

      const pRes = await callJsonLlm(cfg, PACKER_STEP2_SYSTEM, step2Prompt, 42_000, {
        cascadeKind: 'background',
        task: 'chronicle:pack_l3',
        fetchImpl,
        providersOverride,
      });

      const pj = pRes.ok && pRes.json && typeof pRes.json === 'object' ? pRes.json : null;
      // Honor Packer's explicit wrong_target escape hatch: detach & spawn a clean fresh card!
      if (pj && pj.wrong_target === true && targetId) {
        rejectedTargetIds.add(targetId);
        seenTargets.delete(targetId);
        targetId = '';
        parentId = '';
        lateralIds = [];
        detachedWrongTarget = true;
      }
      const fallbackEp = isOpDir ? 'user_canon' : 'unverified';
      const evidenceBlob = `${prevAssistantText}\n${userText}\n${assistantText}\n${frag}`;
      const proposedTitle = pj ? (pj.title || pj.title_ru || (!targetId ? frag.slice(0, 78) : undefined)) : (!targetId ? frag.slice(0, 78) : undefined);
      const proposedMod = pj ? (pj.module_tag || blk.module_tag || '') : (blk.module_tag || '');
      // Post-Packer dedupe fallback: never re-merge right back into a rejectedTargetId!
      let postMergedDup = false;
      if (!targetId && proposedTitle && String(pj?.kind || blk.kind || '').toLowerCase() !== 'handoff') {
        const dupId = findDuplicateOpenTopic(db, projectKey, proposedTitle, proposedMod, parentId, crystPolicy);
        if (dupId && !rejectedTargetIds.has(dupId)) {
          targetId = dupId;
          postMergedDup = true;
          if (parentId === targetId) parentId = '';
        }
      }
      // Do NOT feed unverified old `existingFiles` as evidence for NEW incoming paths (blocks poisoned files from propagating!)
      const groundedLinkedFiles = pj && Array.isArray(pj.linked_files)
        ? filterGroundedLinkedFiles(db, projectKey, pj.linked_files, evidenceBlob, [])
        : undefined;
      const rewriteOpsToAdd = (ops) => ops
        .filter((op) => {
          if (!op || typeof op !== 'object') return false;
          const kindOp = String(op.op || op.action || '').toUpperCase();
          if (kindOp === 'DELETE' || kindOp === 'REMOVE_FACT' || kindOp === 'RETRACT' || kindOp === 'DELETE_FACT') return false;
          const txt = String(op.fact_text_ru || op.fact_text || op.text || op.new_text || op.content || '').trim();
          return txt.length > 0;
        })
        .map((op) => {
          const txt = String(op.fact_text_ru || op.fact_text || op.text || op.new_text || op.content || '').trim();
          return { ...op, op: 'ADD', target_fact_ids: [], fact_text_ru: txt };
        });
      const safeFactOps = pj && Array.isArray(pj.fact_operations)
        ? ((postMergedDup || detachedWrongTarget) ? rewriteOpsToAdd(pj.fact_operations) : pj.fact_operations)
        : undefined;
      const safeCanonFacts = Array.isArray(pj?.canon_facts) && pj.canon_facts.length
        ? pj.canon_facts
        : ((!safeFactOps || (detachedWrongTarget && safeFactOps.length === 0)) ? [frag] : undefined);
      // Honor Packer's explicit judgment when it ran and returned `superseded_topic_ids` (even `[]`),
      // only falling back to Step-1 `supersedes_topic_ids` if Packer failed or omitted the field.
      const rawSupersededList = Array.isArray(pj?.superseded_topic_ids)
        ? pj.superseded_topic_ids
        : step1SupersedeIds;
      const safeSuperseded = rawSupersededList.length
        ? [...new Set(rawSupersededList.map((id) => String(id || '').trim()).filter((clean) => clean && clean !== targetId && !rejectedTargetIds.has(clean) && validTocIds.has(clean)))]
        : undefined;
      const savePayload = pj ? {
        action: 'upsert',
        topicId: targetId || undefined,
        parentTopicId: postMergedDup ? undefined : (parentId || undefined),
        lateralTopicIds: lateralIds,
        workspace: projectKey,
        ...(isoSessionUid ? { scopeSessionUid: isoSessionUid } : {}),
        kind: postMergedDup ? undefined : (pj.kind || blk.kind || 'topic'),
        moduleTag: postMergedDup ? undefined : proposedMod,
        title: postMergedDup ? undefined : proposedTitle,
        state: postMergedDup ? undefined : (pj.state || undefined),
        epistemicStatus: postMergedDup ? undefined : (pj.epistemic_status || fallbackEp),
        goal: postMergedDup ? undefined : (pj.goal || pj.goal_ru || undefined),
        layer2Summary: postMergedDup ? undefined : (pj.layer2_summary || pj.level_2_summary_ru || frag),
        rationale: postMergedDup ? undefined : (pj.rationale || pj.rationale_ru || undefined),
        factOperations: safeFactOps && safeFactOps.length ? safeFactOps : undefined,
        canonFacts: safeCanonFacts,
        adoptedBranch: postMergedDup ? undefined : (pj.adopted_branch && typeof pj.adopted_branch === 'object' ? pj.adopted_branch : undefined),
        rejectedAlternatives: Array.isArray(pj.rejected_alternatives) ? pj.rejected_alternatives : undefined,
        knownDefects: Array.isArray(pj.known_defects) ? pj.known_defects : undefined,
        nextSteps: postMergedDup ? undefined : (Array.isArray(pj.next_steps) ? pj.next_steps : undefined),
        linkedFiles: groundedLinkedFiles,
        supersededTopicIds: safeSuperseded,
        isDecisionPivot: detachedWrongTarget ? false : Boolean(pj.is_decision_pivot),
        pivotSummaryLine: detachedWrongTarget ? undefined : (pj.pivot_summary_line || undefined),
        suspectedSycophancyFlip: detachedWrongTarget ? false : Boolean(pj.suspected_sycophancy_flip),
        originalClaim: pj.original_claim || '',
        flippedClaim: pj.flipped_claim || '',
        operatorDoubtQuote: pj.operator_doubt_quote || '',
        lockCanonOnDefect: String(pj.state || '') === 'active_defect_subtask',
        isOperatorDirective: isOpDir,
        source,
        sessionUid,
        turnSeq: curProjTurn,
        sourceAnchors: anchor ? [anchor] : [],
        actor,
      } : {
        // Fallback when Step-2 call failed transiently: preserve fragment so coverage stays 100%!
        action: 'upsert',
        topicId: targetId || undefined,
        parentTopicId: parentId || undefined,
        lateralTopicIds: lateralIds,
        workspace: projectKey,
        ...(isoSessionUid ? { scopeSessionUid: isoSessionUid } : {}),
        kind: blk.kind || 'topic',
        moduleTag: blk.module_tag || '',
        title: !targetId ? frag.slice(0, 78) : undefined,
        layer2Summary: frag,
        canonFacts: [frag],
        epistemicStatus: fallbackEp,
        isOperatorDirective: isOpDir,
        source,
        sessionUid,
        turnSeq: curProjTurn,
        sourceAnchors: anchor ? [anchor] : [],
        actor,
      };

      const saved = saveChronicleCard(db, cfg, savePayload);
      if (saved.ok) {
        validTocIds.add(saved.card.topicId);
        // Post-Step-2 16-fact overflow split guard: offload newest excess facts to a child card!
        if (!saved.card.parentTopicId && saved.card.layer3.canonFacts.length > 16) {
          const allF = saved.card.layer3.canonFacts;
          const overflow = allF.slice(12);
          const childSaved = saveChronicleCard(db, cfg, {
            action: 'upsert',
            parentTopicId: saved.card.topicId,
            inheritParentTrust: true,
            workspace: projectKey,
            ...(isoSessionUid ? { scopeSessionUid: isoSessionUid } : {}),
            kind: 'topic',
            moduleTag: saved.card.moduleTag,
            title: `${saved.card.title.slice(0, 48)} — детализация #${curProjTurn}`,
            layer2Summary: overflow.slice(0, 2).map((x) => x.text).join(' '),
            canonFacts: overflow,
            epistemicStatus: saved.card.epistemicStatus,
            source,
            sessionUid,
            turnSeq: curProjTurn,
            actor,
          });
          if (childSaved.ok) {
            const trimmedL3 = db.prepare('SELECT layer3_json FROM chronicle_topics WHERE topic_id = ?').get(saved.card.topicId);
            if (trimmedL3) {
              const parsedL3 = JSON.parse(trimmedL3.layer3_json || '{}');
              parsedL3.canonFacts = allF.slice(0, 12).map((f, idx) => ({ ...f, id: `F${idx + 1}` }));
              db.prepare('UPDATE chronicle_topics SET layer3_json = ? WHERE topic_id = ?').run(JSON.stringify(parsedL3), saved.card.topicId);
            }
          }
        }
        applied.push({
          op: pj ? 'pack_l3' : 'pack_fallback',
          topicId: saved.card.topicId,
          title: saved.card.title,
          factsCount: saved.card.layer3.canonFacts.length,
          directTouch: saved.directTouch,
        });
      } else {
        skipped.push({ op: 'pack_l3', topicId: targetId, reason: saved.error || saved.blocked });
      }
    }

    let autoCooled = 0;
    if (applied.length > 0) {
      try {
        autoCooled = autoCoolStaleCards(db, projectKey, curProjTurn, { maxAgeTurns: Number(cfg?.planes?.autoCoolTurns ?? 35) }).parked;
      } catch {}
    }

    return {
      ok: true,
      meaningful: applied.length > 0 || indirectTouched > 0,
      mode: 'two_phase',
      pendingProposals: Array.isArray(res.json?.pending_proposals_from_prev_assistant) ? res.json.pending_proposals_from_prev_assistant.length : 0,
      blocksDecomposed: blocks.length,
      indirectTouched,
      ...(autoCooled ? { autoCooled } : {}),
      provider: res.provider,
      ...(bgMediaEnriched ? { mediaAutoEnriched: bgMediaEnriched } : {}),
      applied,
      skipped,
    };
  } finally {
    try { fs.unlinkSync(lockPath); } catch {}
  }
}

export async function runPreTurnRadar(db, cfg, params = {}) {
  const { projectKey, sessionUid, queryText = '', prevAssistantText = '', fetchImpl, providersOverride } = params;
  if (!projectKey || !sessionUid || !queryText.trim()) return { ok: false, skipped: 'missing_args' };
  if (cfg?.chronicle?.provider === 'off' || cfg?.chronicle?.radarEnabled === false) {
    return { ok: false, skipped: 'radar_disabled' };
  }

  const radarPol = resolveChronicleMemoryPolicy(cfg, { projectKey, sessionUid, hostSource: params.hostSource });
  const toc = buildHierarchicalToc(db, projectKey, 140, radarPol, { forWrite: false });
  if (!toc) return { ok: true, skipped: 'empty_toc' };

  const prompt = [
    `## Hierarchical Topic TOC (includes archived!)`,
    toc,
    '',
    `## Previous Assistant Message (tail)`,
    redactText(prevAssistantText.slice(-1500), { maxLen: 1500 }) || '(none)',
    '',
    `## New User Query`,
    redactText(queryText, { maxLen: 2000 }),
  ].join('\n');

  const res = await callJsonLlm(cfg, RADAR_SYSTEM, prompt, 8_000, { fetchImpl, providersOverride, task: 'chronicle:radar' });
  if (!res.ok) return res;

  const validIds = new Set(toc.split('\n').map((l) => l.split('|')[0].trim()).filter(Boolean));
  const keepValid = (arr) => Array.isArray(arr) ? arr.map(String).filter((id) => validIds.has(id)).slice(0, 10) : [];

  const activated = keepValid(res.json?.activated);
  const excluded = new Set(keepValid(res.json?.excluded));
  const actSet = new Set(activated);
  const p2Set = new Set(keepValid(res.json?.indirect_p2).filter((id) => !actSet.has(id) && !excluded.has(id)));
  const p3Set = new Set(keepValid(res.json?.indirect_p3).filter((id) => !actSet.has(id) && !p2Set.has(id) && !excluded.has(id)));

  // Deterministic 1-hop graph expansion via chronicle_links (lifts parents & superseding/contradicting cards!)
  if (activated.length) {
    const exp = expandLinkedTopics(db, activated, { allowedKeys: new Set([projectKey]) });
    for (const n of exp.neighbors) {
      if (actSet.has(n.topicId) || excluded.has(n.topicId)) continue;
      if (n.relation === 'subtopic_of' || n.relation === 'supersedes' || n.relation === 'contradicts_parallel' || n.relation === 'parks_for_acute') {
        p2Set.add(n.topicId);
        p3Set.delete(n.topicId);
      } else if (!p2Set.has(n.topicId)) {
        p3Set.add(n.topicId);
      }
    }
  }

  const report = {
    activated,
    shiftedAway: keepValid(res.json?.shifted_away),
    indirectP2: [...p2Set].slice(0, 10),
    indirectP3: [...p3Set].slice(0, 10),
    excluded: [...excluded],
    rationale: String(res.json?.rationale || ''),
  };
  setEphemeralRadarState(db, sessionUid, report);
  return { ok: true, provider: res.provider, report };
}

/**
 * Fast (~200-400ms, 0 output tokens) semantic Pre-Turn Radar refinement via `gemini-decision-1`.
 * - Catches pure semantic synonyms that local FTS5/lexical radar missed.
 * - Drops false keyword matches (especially noisy archive revivals!).
 * - Strict timeout fallback: returns `localReport` unchanged if unavailable or slow.
 */
export async function refinePreTurnRadarWithDecisions(db, cfg, opts = {}) {
  const {
    projectKey = '',
    sessionUid = '',
    queryText = '',
    prevAssistantText = '',
    localReport = null,
    timeoutMs = 1200,
    minReserveRpd = 25,
    maxCandidates = 14,
    persist = true,
    fetchImpl,
    providersOverride,
  } = opts;

  const base = localReport || {
    ok: true,
    activated: [],
    revivedIds: [],
    indirectP2: [],
    indirectP3: [],
    excluded: [],
    revivedCount: 0,
    rationale: 'empty',
  };

  if (!projectKey || !String(queryText || '').trim()) {
    return { ...base, semanticUsed: false, fallbackReason: 'missing_args' };
  }
  if (cfg?.chronicle?.radarEnabled === false || cfg?.chronicle?.radarSemantic === false) {
    return { ...base, semanticUsed: false, fallbackReason: 'disabled' };
  }

  const excludedSet = new Set(Array.isArray(base.excluded) ? base.excluded : []);
  const localActSet = new Set(Array.isArray(base.activated) ? base.activated : []);

  const semPolicy = opts.policy || resolveChronicleMemoryPolicy(cfg, {
    projectKey,
    sessionUid,
    hostSource: opts.hostSource,
  });
  const rawAllRows = db.prepare(`
    SELECT topic_id, title, module_tag, state, layer2_summary, parent_topic_id,
           last_source, last_session_uid, scope_session_uid, source_anchors_json,
           last_direct_touched_turn, updated_at
    FROM chronicle_topics
    WHERE project_key = ?
    ORDER BY last_direct_touched_turn DESC, updated_at DESC
    LIMIT 300
  `).all(projectKey);
  const allRows = filterRowsByChroniclePolicy(rawAllRows, semPolicy).slice(0, 120);

  if (!allRows.length) {
    return { ...base, semanticUsed: false, fallbackReason: 'no_cards' };
  }

  try {
    const rowById = new Map(allRows.map((r) => [r.topic_id, r]));
    // Explicitly fetch any local radar hits older than the top-120 slice (still enforcing memory policy!)
    for (const id of localActSet) {
      if (!rowById.has(id) && !excludedSet.has(id)) {
        const extra = db.prepare(`
          SELECT topic_id, title, module_tag, state, layer2_summary, parent_topic_id,
                 last_source, last_session_uid, scope_session_uid, source_anchors_json,
                 last_direct_touched_turn, updated_at
          FROM chronicle_topics
          WHERE project_key = ? AND topic_id = ?
          LIMIT 1
        `).get(projectKey, id);
        if (extra && filterRowsByChroniclePolicy([extra], semPolicy).length > 0) {
          rowById.set(extra.topic_id, extra);
        }
      }
    }
    const picked = [];
    const pickedIds = new Set();
    const addRow = (r) => {
      if (!r || pickedIds.has(r.topic_id) || excludedSet.has(r.topic_id)) return;
      if (picked.length >= maxCandidates) return;
      pickedIds.add(r.topic_id);
      picked.push(r);
    };

    // 1) Local radar hits first (verify active hits & filter false archive revivals!)
    for (const id of localActSet) addRow(rowById.get(id));
    // 2) Recent open topics (to catch pure semantic synonyms FTS5 missed)
    let openAdded = 0;
    for (const r of allRows) {
      if (openAdded >= 8) break;
      if (!CLOSED_STATES.has(r.state) && !pickedIds.has(r.topic_id) && !excludedSet.has(r.topic_id)) {
        addRow(r);
        openAdded++;
      }
    }
    // 3) Closed/archived topics (to catch genuine semantic return to archived decisions)
    let archAdded = 0;
    for (const r of allRows) {
      if (archAdded >= 4) break;
      if (CLOSED_STATES.has(r.state) && !pickedIds.has(r.topic_id) && !excludedSet.has(r.topic_id)) {
        addRow(r);
        archAdded++;
      }
    }

    if (!picked.length) {
      return { ...base, semanticUsed: false, fallbackReason: 'no_candidates' };
    }

    const qTrim = String(queryText || '').trim();
    const prevSafe = String(prevAssistantText || '').trim();
    const includePrev = qTrim.length < 90 || SHORT_CONFIRM_RE.test(qTrim);
    const inputLines = [
      `USER MESSAGE:\n${redactText(qTrim, { maxLen: 1400 })}`,
      ...(includePrev && prevSafe
        ? ['', `PREVIOUS ASSISTANT CONTEXT (tail):\n${redactText(prevSafe.slice(-450), { maxLen: 450 })}`]
        : []),
      '',
      'CANDIDATE PROJECT MEMORY CARDS:',
      ...picked.map((r, i) => {
        const closedTag = CLOSED_STATES.has(r.state) ? 'ARCHIVED' : 'OPEN';
        const mod = r.module_tag ? ` · mod:${r.module_tag}` : '';
        const safeTitle = redactText(String(r.title || ''), { maxLen: 100 });
        const sum = redactText(String(r.layer2_summary || '').replace(/\s+/g, ' ').trim(), { maxLen: 140 });
        return `C${i} [${r.topic_id}] (${closedTag}${mod}) ${safeTitle}${sum ? ` — ${sum}` : ''}`;
      }),
    ];

    const questions = {};
    picked.forEach((r, i) => {
      const isArch = CLOSED_STATES.has(r.state);
      const qTitle = redactText(String(r.title || ''), { maxLen: 72 });
      questions[`c_${i}`] = {
        type: 'noul',
        instructions: isArch
          ? `Is ARCHIVED card C${i} (${r.topic_id}: "${qTitle}") directly needed right now to answer the USER MESSAGE (same concept/topic/decision, including synonyms)? Answer No for tangential keyword overlap.`
          : `Is card C${i} (${r.topic_id}: "${qTitle}") directly relevant to answering the USER MESSAGE (including synonyms without shared keywords)? Answer No if unrelated.`,
      };
    });

    const decRes = await callGeminiDecisions(cfg, {
      input: inputLines.join('\n'),
      questions,
      timeoutMs: Math.max(1000, Math.min(4000, Number(timeoutMs || 1200))),
      minReserveRpd,
      task: 'chronicle:radar_semantic',
      fetchImpl,
      providersOverride,
    });

    if (!decRes.ok || !decRes.answers) {
      return {
        ...base,
        semanticUsed: false,
        fallbackReason: decRes.code || 'decision_unavailable',
      };
    }

    const accepted = [];
    picked.forEach((r, i) => {
      const ans = decRes.answers[`c_${i}`];
      const isArch = CLOSED_STATES.has(r.state);
      const wasLocal = localActSet.has(r.topic_id);
      if (!ans || typeof ans !== 'object') {
        // Partial response missing this key: preserve verified local open hit instead of wiping it!
        if (wasLocal && !isArch) {
          accepted.push({ topicId: r.topic_id, prob: 0.5, isClosed: false, parentId: String(r.parent_topic_id || '') });
        }
        return;
      }
      const prob = extractNoulConfidence(ans);
      const keepThreshold = isArch ? 0.72 : (wasLocal ? 0.48 : 0.62);
      if (prob >= keepThreshold) {
        accepted.push({ topicId: r.topic_id, prob, isClosed: isArch, parentId: String(r.parent_topic_id || '') });
      }
    });

    accepted.sort((a, b) => b.prob - a.prob);
    const top = accepted.slice(0, 4);
    const activated = top.map((x) => x.topicId);
    const actSet = new Set(activated);
    const revivedIds = top.filter((x) => x.isClosed).map((x) => x.topicId);
    const liftedBySynonym = activated.filter((id) => !localActSet.has(id));
    const droppedIds = [...localActSet].filter((id) => !actSet.has(id));
    const indirectP2 = new Set();
    const indirectP3 = new Set();

    for (const hit of top) {
      if (hit.parentId && !actSet.has(hit.parentId) && !excludedSet.has(hit.parentId)) {
        indirectP2.add(hit.parentId);
      }
    }
    if (activated.length) {
      const exp = expandLinkedTopics(db, activated, { allowedKeys: new Set([projectKey]) });
      for (const n of exp.neighbors) {
        if (actSet.has(n.topicId) || excludedSet.has(n.topicId)) continue;
        if (n.relation === 'subtopic_of' || n.relation === 'supersedes' || n.relation === 'contradicts_parallel' || n.relation === 'parks_for_acute') {
          indirectP2.add(n.topicId);
        } else {
          indirectP3.add(n.topicId);
        }
      }
    }

    const report = {
      activated,
      revivedIds,
      shiftedAway: [],
      indirectP2: [...indirectP2].slice(0, 6),
      indirectP3: [...indirectP3].filter((id) => !indirectP2.has(id)).slice(0, 6),
      excluded: [...excludedSet],
      rationale: `Semantic radar (${DECISIONS_MODEL}, ${decRes.elapsedMs}ms): ${activated.length} active${liftedBySynonym.length ? `, +${liftedBySynonym.length} synonym` : ''}${droppedIds.length ? `, -${droppedIds.length} noise` : ''}`,
    };

    if (sessionUid && persist !== false) {
      setEphemeralRadarState(db, sessionUid, report);
    }

    return {
      ok: true,
      ...report,
      revivedCount: revivedIds.length,
      semanticUsed: true,
      semanticMs: Number(decRes.elapsedMs || 0),
      liftedBySynonym,
      droppedIds,
    };
  } catch (err) {
    return {
      ...base,
      semanticUsed: false,
      fallbackReason: 'exception',
    };
  }
}
