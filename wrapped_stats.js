// ---------------------------------------------------------------------------
// AntiGravity Wrapped — Lazy, 100% Local Year-in-Review Analytics Engine
// Reads ~/.gemini/antigravity/brain/*/transcript.jsonl (streaming, skipping
// giant GENERIC tool-output lines) + backups/memory-graph.db (read-only),
// with incremental per-file caching in backups/wrapped-cache-v1.json.
// Zero network requests. Zero private data leaves the user's machine.
// ---------------------------------------------------------------------------
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import readline from 'node:readline';

const CACHE_SCHEMA_VERSION = 2;
const SESSION_GAP_MS = 12 * 60 * 1000;
const MAX_LINE_PARSE_CHARS = 350_000;
const WAR_AND_PEACE_WORDS = 587_287;

// Secret-like patterns never surfaced in firstPrompt or topWords
const SECRET_RE = /(?:AIza[0-9A-Za-z_-]{20,}|sk-[0-9A-Za-z_-]{16,}|gh[pousr]_[0-9A-Za-z]{20,}|xox[baprs]-[0-9A-Za-z-]{10,}|Bearer\s+[0-9A-Za-z._-]{20,}|-----BEGIN\s+[A-Z ]+KEY-----)/gi;

const STOP_WORDS = new Set([
  // RU
  'что', 'как', 'это', 'все', 'всё', 'для', 'или', 'так', 'уже', 'вот', 'еще', 'ещё',
  'если', 'надо', 'есть', 'нет', 'при', 'про', 'без', 'под', 'над', 'чтобы', 'тоже',
  'только', 'меня', 'мне', 'мой', 'моя', 'моё', 'мои', 'тебя', 'тебе', 'твой', 'его',
  'её', 'она', 'они', 'оно', 'нам', 'нас', 'наш', 'наша', 'наши', 'вам', 'вас', 'ваш',
  'там', 'тут', 'где', 'куда', 'когда', 'почему', 'зачем', 'потом', 'сейчас', 'здесь',
  'будет', 'будут', 'было', 'была', 'были', 'быть', 'можно', 'нужно', 'просто', 'очень',
  'давай', 'сделай', 'сделать', 'можешь', 'хочу', 'надо', 'пока', 'через', 'после',
  'перед', 'между', 'который', 'которая', 'которые', 'которое', 'этого', 'этой', 'этом',
  'этих', 'этот', 'эту', 'эти', 'весь', 'вся', 'всех', 'всем', 'себя', 'себе', 'свой',
  'него', 'неё', 'них', 'ним', 'ней', 'тому', 'того', 'тем', 'чем', 'кто', 'кого',
  'какой', 'какая', 'какие', 'какое', 'раз', 'два', 'три', 'один', 'одна', 'одно',
  'даже', 'ведь', 'лишь', 'либо', 'нибудь', 'такой', 'такая', 'такие', 'такое',
  'тогда', 'опять', 'снова', 'вообще', 'кстати', 'ладно', 'короче', 'типа', 'вроде',
  'прямо', 'сразу', 'теперь', 'всегда', 'никогда', 'почти', 'чуть', 'более', 'менее',
  'больше', 'меньше', 'лучше', 'хуже', 'хорошо', 'ок', 'окей', 'привет', 'слушай',
  'смотри', 'скажи', 'подскажи', 'помоги', 'проверь', 'посмотри', 'напиши', 'добавь',
  'убери', 'удали', 'поменяй', 'измени', 'обнови', 'исправь', 'запусти', 'открой',
  'понял', 'понятно', 'знаю', 'думаю', 'кажется', 'вижу', 'точно', 'именно', 'значит',
  'потому', 'поэтому', 'хотя', 'разве', 'неужели', 'сколько', 'много', 'мало', 'пара',
  'штук', 'туда', 'сюда', 'оттуда', 'отсюда', 'иди', 'жми', 'бери', 'дело', 'будем',
  'нужен', 'нужна', 'нужны', 'должен', 'должна', 'может', 'могут', 'хочет', 'делай',
  'делаем', 'делает', 'сделал', 'сделано', 'работает', 'работать', 'стал', 'стало',
  // EN
  'the', 'and', 'for', 'that', 'this', 'with', 'you', 'your', 'are', 'was', 'were',
  'have', 'has', 'had', 'not', 'but', 'from', 'they', 'them', 'their', 'what', 'when',
  'where', 'which', 'who', 'why', 'how', 'all', 'any', 'can', 'could', 'would', 'should',
  'will', 'just', 'like', 'into', 'out', 'about', 'then', 'than', 'also', 'more', 'some',
  'only', 'now', 'here', 'there', 'very', 'well', 'use', 'using', 'used', 'make', 'made',
  'need', 'want', 'please', 'thanks', 'thank', 'yes', 'yeah', 'okay', 'sure', 'hello',
  'hey', 'let', 'get', 'got', 'set', 'add', 'fix', 'run', 'check', 'look', 'see', 'try',
  'file', 'files', 'code', 'line', 'lines', 'one', 'two', 'new', 'old', 'still', 'same',
  'each', 'both', 'been', 'being', 'does', 'did', 'done', 'dont', 'cant', 'wont', 'its',
  'our', 'his', 'her', 'she', 'him', 'way', 'may', 'might', 'must', 'too', 'much', 'many',
  'most', 'other', 'after', 'before', 'over', 'under', 'again', 'back', 'down', 'off',
  'because', 'while', 'without', 'within', 'between', 'through', 'during', 'should',
  // UK / DE / FR / ES / PT / TR common glue
  'що', 'але', 'або', 'якщо', 'вона', 'вони', 'мене', 'мені', 'треба', 'можна', 'дуже',
  'der', 'die', 'das', 'und', 'ist', 'ein', 'eine', 'mit', 'für', 'auf', 'nicht', 'auch',
  'les', 'des', 'une', 'est', 'pour', 'que', 'qui', 'dans', 'pas', 'sur', 'avec', 'plus',
  'los', 'las', 'una', 'por', 'para', 'con', 'que', 'como', 'pero', 'más', 'está', 'esto',
  'não', 'com', 'uma', 'para', 'por', 'mais', 'como', 'mas', 'isso', 'está', 'dos', 'das',
  'bir', 'için', 'ile', 'ama', 'çok', 'daha', 'gibi', 'olan', 'olarak', 'var', 'yok', 'ise',
  // Tech/markup noise from Antigravity prompt wrappers
  'user', 'request', 'quote', 'item', 'http', 'https', 'www', 'com', 'org', 'net', 'dev',
  'png', 'jpg', 'jpeg', 'webp', 'mp4', 'mp3', 'pdf', 'txt', 'json', 'jsonl', 'html', 'css',
  'localhost', '127', 'users', 'appdata', 'local', 'gemini', 'antigravity', 'brain',
  'attachment', 'image', 'media', 'uploaded', 'path', 'true', 'false', 'null', 'undefined',
  'utf', 'stdout', 'stderr', 'error', 'warning', 'info', 'step', 'steps', 'system',
  'message', 'context', 'summary', 'additional', 'metadata', 'current', 'time', 'active',
  'document', 'tab', 'agent', 'viewing', 'language', 'unspecified', 'mentioned', 'items',
  'virtual', 'company', 'projects', 'scratch', 'temp', 'tmp', 'program', 'windows'
]);

const THANKS_RE = /(?:^|[\s,!.?;"'(])(?:спасибо|спс|благодарю|дякую|thanks|thank\s+you|thx|ty|danke|merci|gracias|obrigad[oa]|teşekkür|ありがとう|감사|谢谢|謝謝)(?:$|[\s,!.?;"')])/i;
const PLEASE_RE = /(?:^|[\s,!.?;"'(])(?:пожалуйста|пж|будь\s+ласка|please|pls|bitte|s'il\s+vous\s+plaît|por\s+favor|lütfen|お願い|부탁|请|請)(?:$|[\s,!.?;"')])/i;
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu;

const EXT_TO_LANG = {
  py: { name: 'Python', color: '#3b82f6' },
  js: { name: 'JavaScript', color: '#facc15' },
  mjs: { name: 'JavaScript', color: '#facc15' },
  cjs: { name: 'JavaScript', color: '#facc15' },
  jsx: { name: 'React JSX', color: '#38bdf8' },
  ts: { name: 'TypeScript', color: '#2563eb' },
  tsx: { name: 'TypeScript', color: '#2563eb' },
  rs: { name: 'Rust', color: '#f97316' },
  go: { name: 'Go', color: '#06b6d4' },
  html: { name: 'HTML', color: '#ef4444' },
  htm: { name: 'HTML', color: '#ef4444' },
  css: { name: 'CSS', color: '#a855f7' },
  scss: { name: 'SCSS', color: '#ec4899' },
  json: { name: 'JSON', color: '#94a3b8' },
  jsonc: { name: 'JSON', color: '#94a3b8' },
  md: { name: 'Markdown', color: '#64748b' },
  sql: { name: 'SQL', color: '#14b8a6' },
  sh: { name: 'Shell', color: '#22c55e' },
  bash: { name: 'Shell', color: '#22c55e' },
  ps1: { name: 'PowerShell', color: '#60a5fa' },
  bat: { name: 'Batch', color: '#4ade80' },
  java: { name: 'Java', color: '#ea580c' },
  kt: { name: 'Kotlin', color: '#8b5cf6' },
  cpp: { name: 'C++', color: '#0ea5e9' },
  cc: { name: 'C++', color: '#0ea5e9' },
  c: { name: 'C', color: '#0284c7' },
  h: { name: 'C/C++', color: '#0284c7' },
  cs: { name: 'C#', color: '#16a34a' },
  swift: { name: 'Swift', color: '#fb7185' },
  dart: { name: 'Dart', color: '#2dd4bf' },
  rb: { name: 'Ruby', color: '#e11d48' },
  php: { name: 'PHP', color: '#818cf8' },
  vue: { name: 'Vue', color: '#10b981' },
  svelte: { name: 'Svelte', color: '#ff3e00' },
  yml: { name: 'YAML', color: '#c084fc' },
  yaml: { name: 'YAML', color: '#c084fc' },
  toml: { name: 'TOML', color: '#cbd5e1' },
  proto: { name: 'Protobuf', color: '#34d399' }
};

// Twin city indexed by UTC offset (integer hours -10..+12) where user's avg working hour == 14:00
const TWIN_CITIES = {
  '-10': { id: 'honolulu', name: 'Honolulu', country: 'US', lat: 21.3, lon: -157.8, emoji: '🌺' },
  '-9':  { id: 'anchorage', name: 'Anchorage', country: 'US', lat: 61.2, lon: -149.9, emoji: '🏔️' },
  '-8':  { id: 'san_francisco', name: 'San Francisco', country: 'US', lat: 37.8, lon: -122.4, emoji: '🌉' },
  '-7':  { id: 'denver', name: 'Denver', country: 'US', lat: 39.7, lon: -105.0, emoji: '⛰️' },
  '-6':  { id: 'mexico_city', name: 'Mexico City', country: 'MX', lat: 19.4, lon: -99.1, emoji: '🌮' },
  '-5':  { id: 'new_york', name: 'New York', country: 'US', lat: 40.7, lon: -74.0, emoji: '🗽' },
  '-4':  { id: 'santiago', name: 'Santiago', country: 'CL', lat: -33.4, lon: -70.6, emoji: '🍷' },
  '-3':  { id: 'sao_paulo', name: 'São Paulo', country: 'BR', lat: -23.5, lon: -46.6, emoji: '🇧🇷' },
  '-2':  { id: 'noronha', name: 'Fernando de Noronha', country: 'BR', lat: -3.8, lon: -32.4, emoji: '🏝️' },
  '-1':  { id: 'azores', name: 'Ponta Delgada', country: 'PT', lat: 37.7, lon: -25.7, emoji: '🌊' },
  '0':   { id: 'reykjavik', name: 'Reykjavík', country: 'IS', lat: 64.1, lon: -21.9, emoji: '🌌' },
  '1':   { id: 'berlin', name: 'Berlin', country: 'DE', lat: 52.5, lon: 13.4, emoji: '🎛️' },
  '2':   { id: 'athens', name: 'Athens', country: 'GR', lat: 37.9, lon: 23.7, emoji: '🏛️' },
  '3':   { id: 'istanbul', name: 'Istanbul', country: 'TR', lat: 41.0, lon: 28.9, emoji: '🌉' },
  '4':   { id: 'dubai', name: 'Dubai', country: 'AE', lat: 25.2, lon: 55.3, emoji: '🏙️' },
  '5':   { id: 'almaty', name: 'Almaty', country: 'KZ', lat: 43.2, lon: 76.9, emoji: '🍏' },
  '6':   { id: 'dhaka', name: 'Thimphu', country: 'BT', lat: 27.5, lon: 89.6, emoji: '🏔️' },
  '7':   { id: 'bangkok', name: 'Bangkok', country: 'TH', lat: 13.7, lon: 100.5, emoji: '🍜' },
  '8':   { id: 'singapore', name: 'Singapore', country: 'SG', lat: 1.3, lon: 103.8, emoji: '🦁' },
  '9':   { id: 'tokyo', name: 'Tokyo', country: 'JP', lat: 35.7, lon: 139.7, emoji: '🗼' },
  '10':  { id: 'sydney', name: 'Sydney', country: 'AU', lat: -33.9, lon: 151.2, emoji: '🏄' },
  '11':  { id: 'noumea', name: 'Nouméa', country: 'NC', lat: -22.3, lon: 166.5, emoji: '🐠' },
  '12':  { id: 'auckland', name: 'Auckland', country: 'NZ', lat: -36.8, lon: 174.8, emoji: '🥝' }
};

function sanitizePromptSnippet(text, maxLen = 190) {
  if (!text || typeof text !== 'string') return '';
  let s = text
    .replace(SECRET_RE, '[redacted]')
    .replace(/@\[[^\]]+\]/g, '')
    .replace(/```[\s\S]*?```/g, ' [code] ')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length > maxLen) s = s.slice(0, maxLen - 1).trimEnd() + '…';
  return s;
}

function extractCleanUserRequest(raw) {
  if (!raw || typeof raw !== 'string') return '';
  if (raw.includes('<BROWSER_HOST_FACTS') || raw.includes('[BROWSER_HOST_FACTS')) return '';
  const m = raw.match(/<USER_REQUEST>\s*([\s\S]*?)\s*<\/USER_REQUEST>/i);
  let text = m ? m[1] : raw;
  // Strip system/context blocks
  text = text
    .replace(/<CONTEXT_SUMMARY>[\s\S]*?<\/CONTEXT_SUMMARY>/gi, '')
    .replace(/<SYSTEM_MESSAGE>[\s\S]*?<\/SYSTEM_MESSAGE>/gi, '')
    .replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/gi, '')
    .replace(/\[Attachment:[^\]]*\]/gi, '')
    .replace(/\[file\s+"[^"]*"[^\]]*\]/gi, '')
    .replace(/This is a side question from the user\.[\s\S]*?User question:\s*/i, '')
    .trim();
  if (/^This is a side question from the user\./i.test(text)) return '';
  if (/^\[Message\]\s+timestamp=/i.test(text)) return '';
  return text;
}

function formatModelFamily(rawModel) {
  if (!rawModel || typeof rawModel !== 'string') return 'Unknown';
  let s = rawModel.trim()
    .replace(/^models\//i, '')
    .replace(/-(?:tiered|xhigh|high|medium|med|low|minimal|thinking|preview|latest|exp|\d{8})$/gi, '')
    .replace(/-(?:tiered|xhigh|high|medium|med|low|minimal|thinking)$/gi, '');
  const low = s.toLowerCase();
  if (low.includes('gemini')) {
    const gm = low.match(/gemini[- ]?(\d+(?:\.\d+)?)[- ]?([a-z]+)?[- ]?([a-z]+)?/);
    if (gm) {
      const parts = ['Gemini', gm[1]];
      if (gm[2]) parts.push(gm[2][0].toUpperCase() + gm[2].slice(1));
      if (gm[3] && !['tiered', 'preview', 'exp', 'latest', 'high', 'medium', 'low'].includes(gm[3])) {
        parts.push(gm[3][0].toUpperCase() + gm[3].slice(1));
      }
      return parts.join(' ');
    }
  }
  if (low.includes('claude')) {
    const cm = low.match(/claude[- ]?(opus|sonnet|haiku)[- ]?(\d+)(?:[-.](\d+))?/);
    if (cm) {
      const tier = cm[1][0].toUpperCase() + cm[1].slice(1);
      const ver = cm[3] ? `${cm[2]}.${cm[3]}` : cm[2];
      return `Claude ${tier} ${ver}`;
    }
  }
  if (low.includes('gpt')) {
    return s.replace(/^gpt[- ]?/i, 'GPT-').replace(/-/g, ' ');
  }
  return s.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 32);
}

// Blended reference API rates ($ per 1M tokens) — clearly labeled as estimate on the Receipt slide
function getModelRefRates(modelFamily) {
  const low = String(modelFamily || '').toLowerCase();
  if (low.includes('opus')) return { inPerM: 15.0, cachePerM: 1.5, outPerM: 75.0 };
  if (low.includes('sonnet')) return { inPerM: 3.0, cachePerM: 0.3, outPerM: 15.0 };
  if (low.includes('haiku')) return { inPerM: 0.8, cachePerM: 0.08, outPerM: 4.0 };
  if (low.includes('flash lite') || low.includes('lite')) return { inPerM: 0.1, cachePerM: 0.01, outPerM: 0.4 };
  if (low.includes('flash') || low.includes('hydrogen')) return { inPerM: 0.5, cachePerM: 0.05, outPerM: 3.0 };
  if (low.includes('carbon')) return { inPerM: 1.5, cachePerM: 0.15, outPerM: 10.0 };
  if (low.includes('neon') || low.includes('pro')) return { inPerM: 2.5, cachePerM: 0.25, outPerM: 15.0 };
  if (low.includes('gpt')) return { inPerM: 2.5, cachePerM: 0.625, outPerM: 12.0 };
  if (low.includes('decision')) return { inPerM: 0.0, cachePerM: 0.0, outPerM: 0.0 };
  return { inPerM: 2.0, cachePerM: 0.2, outPerM: 12.0 };
}

function tokenizeWords(text, bag) {
  if (!text) return;
  const cleaned = text.replace(SECRET_RE, ' ').replace(/https?:\/\/\S+/gi, ' ').replace(/`[^`]*`/g, ' ');
  // Extract Cyrillic/Latin/accented words >= 3 chars (skip pure digits)
  const matches = cleaned.match(/[\p{L}]{3,24}/gu);
  if (!matches) return;
  for (let i = 0; i < matches.length; i++) {
    const w = matches[i].toLowerCase();
    if (w.length < 3 || STOP_WORDS.has(w)) continue;
    // Skip CJK giant unbroken runs (handle separately as 2-char bigrams if ever needed)
    if (w.length > 18) continue;
    bag[w] = (bag[w] || 0) + 1;
  }
}

function topEntries(obj, limit) {
  return Object.entries(obj || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

function pruneTopMap(obj, limit) {
  const out = {};
  for (const [k, v] of topEntries(obj, limit)) out[k] = v;
  return out;
}

function shiftDateToTz(epochMs, tzOffsetMin) {
  // tzOffsetMin follows JS Date.getTimezoneOffset(): UTC - local (e.g. Moscow UTC+3 => -180)
  const shifted = new Date(epochMs - tzOffsetMin * 60_000);
  const yr = shifted.getUTCFullYear();
  const mo = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const dy = String(shifted.getUTCDate()).padStart(2, '0');
  const hr = shifted.getUTCHours();
  return { yr, dayKey: `${yr}-${mo}-${dy}`, hr };
}

function parseHugeLineFast(line) {
  const typeM = line.match(/"type"\s*:\s*"(PLANNER_RESPONSE|USER_INPUT|CHECKPOINT)"/);
  if (!typeM) return null;
  const type = typeM[1];
  const tsM = line.match(/"created_at"\s*:\s*"([^"]{10,40})"/);
  const created_at = tsM ? tsM[1] : null;
  if (type === 'CHECKPOINT') return { type, created_at };
  if (type === 'PLANNER_RESPONSE') {
    const modelM = line.match(/"model"\s*:\s*"([^"]{2,80})"/);
    const inM = line.match(/"input_tokens"\s*:\s*(\d+)/);
    const cacheM = line.match(/"cache_read_tokens"\s*:\s*(\d+)/);
    const outM = line.match(/"output_tokens"\s*:\s*(\d+)/);
    const toolNames = [];
    const tcIdx = line.indexOf('"tool_calls"');
    if (tcIdx >= 0) {
      const slice = line.slice(tcIdx, tcIdx + 30_000);
      const re = /"name"\s*:\s*"([a-zA-Z0-9_:-]{2,64})"/g;
      let tm;
      while ((tm = re.exec(slice)) && toolNames.length < 40) toolNames.push(tm[1]);
    }
    return {
      type,
      created_at,
      model: modelM ? modelM[1] : undefined,
      input_tokens: inM ? Number(inM[1]) : 0,
      cache_read_tokens: cacheM ? Number(cacheM[1]) : 0,
      output_tokens: outM ? Number(outM[1]) : 0,
      thinking: line.includes('"thinking":"') ? '1' : '',
      tool_calls: toolNames.map((n) => ({ name: n }))
    };
  }
  const srcM = line.match(/"source"\s*:\s*"([^"]{2,40})"/);
  return { type, created_at, source: srcM ? srcM[1] : undefined, content: '' };
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const UUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const VALID_PERIOD_MODES = new Set(['year', '7d', '30d', '90d', 'all', 'custom']);
const VALID_SCOPE_MODES = new Set(['all', 'project', 'chats']);
const GENERIC_WS_RE = /^(sessions|tmp|temp|\.vitc)$/i;

function addDaysToIsoKey(dayKey, deltaDays) {
  const base = Date.parse(dayKey + 'T00:00:00Z');
  if (!Number.isFinite(base)) return dayKey;
  return new Date(base + deltaDays * 86_400_000).toISOString().slice(0, 10);
}

function diffDaysInclusive(fromKey, toKey) {
  const a = Date.parse(fromKey + 'T00:00:00Z');
  const b = Date.parse(toKey + 'T00:00:00Z');
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return 1;
  return Math.floor((b - a) / 86_400_000) + 1;
}

function mergeBuckets(list) {
  if (!list || list.length === 0) return null;
  if (list.length === 1) return list[0];
  const out = {
    prompts: 0, responses: 0, checkpoints: 0, activeMs: 0,
    inTok: 0, cacheTok: 0, outTok: 0, thinkingCount: 0, thinkingChars: 0,
    toolCallsTotal: 0, tools: {}, models: {}, modelTokens: {},
    hours: new Array(24).fill(0), userHours: new Array(24).fill(0),
    days: {}, thanks: 0, please: 0, polite: 0, exclam: 0, questions: 0, emoji: 0,
    promptChars: 0, promptWords: 0, words: {}, firstPrompt: null, firstTs: 0, lastTs: 0
  };
  for (const b of list) {
    if (!b) continue;
    out.prompts += b.prompts || 0;
    out.responses += b.responses || 0;
    out.checkpoints += b.checkpoints || 0;
    out.activeMs += b.activeMs || 0;
    out.inTok += b.inTok || 0;
    out.cacheTok += b.cacheTok || 0;
    out.outTok += b.outTok || 0;
    out.thinkingCount += b.thinkingCount || 0;
    out.thinkingChars += b.thinkingChars || 0;
    out.toolCallsTotal += b.toolCallsTotal || 0;
    out.thanks += b.thanks || 0;
    out.please += b.please || 0;
    out.polite += b.polite || 0;
    out.exclam += b.exclam || 0;
    out.questions += b.questions || 0;
    out.emoji += b.emoji || 0;
    out.promptChars += b.promptChars || 0;
    out.promptWords += b.promptWords || 0;
    if (b.firstTs && (!out.firstTs || b.firstTs < out.firstTs)) out.firstTs = b.firstTs;
    if (b.lastTs && b.lastTs > out.lastTs) out.lastTs = b.lastTs;
    if (b.firstPrompt && (!out.firstPrompt || b.firstPrompt.ms < out.firstPrompt.ms)) out.firstPrompt = b.firstPrompt;
    for (const [k, v] of Object.entries(b.tools || {})) out.tools[k] = (out.tools[k] || 0) + v;
    for (const [k, v] of Object.entries(b.models || {})) out.models[k] = (out.models[k] || 0) + v;
    for (const [k, arr] of Object.entries(b.modelTokens || {})) {
      if (!out.modelTokens[k]) out.modelTokens[k] = [0, 0, 0];
      out.modelTokens[k][0] += arr[0] || 0;
      out.modelTokens[k][1] += arr[1] || 0;
      out.modelTokens[k][2] += arr[2] || 0;
    }
    for (let h = 0; h < 24; h++) {
      out.hours[h] += (b.hours && b.hours[h]) || 0;
      out.userHours[h] += (b.userHours && b.userHours[h]) || 0;
    }
    for (const [dk, dv] of Object.entries(b.days || {})) {
      if (!out.days[dk]) out.days[dk] = { p: 0, r: 0, tok: 0, ms: 0 };
      out.days[dk].p += dv.p || 0;
      out.days[dk].r += dv.r || 0;
      out.days[dk].tok += dv.tok || 0;
      out.days[dk].ms += dv.ms || 0;
    }
    for (const [w, wc] of Object.entries(b.words || {})) out.words[w] = (out.words[w] || 0) + wc;
  }
  return out;
}

async function scanTranscriptFile(filePath, tzOffsetMin, rangeFilter = null) {
  const byYear = {};
  const ensureYear = (yr) => {
    const key = rangeFilter ? 'range' : String(yr);
    if (!byYear[key]) {
      byYear[key] = {
        prompts: 0,
        responses: 0,
        checkpoints: 0,
        activeMs: 0,
        inTok: 0,
        cacheTok: 0,
        outTok: 0,
        thinkingCount: 0,
        thinkingChars: 0,
        toolCallsTotal: 0,
        tools: {},
        models: {},
        modelTokens: {},
        hours: new Array(24).fill(0),
        userHours: new Array(24).fill(0),
        days: {},
        thanks: 0,
        please: 0,
        polite: 0,
        exclam: 0,
        questions: 0,
        emoji: 0,
        promptChars: 0,
        promptWords: 0,
        words: {},
        firstPrompt: null,
        firstTs: 0,
        lastTs: 0
      };
    }
    return byYear[key];
  };

  let prevEventMs = 0;
  let prevYear = null;

  const stream = fs.createReadStream(filePath, { encoding: 'utf8', highWaterMark: 128 * 1024 });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  for await (const line of rl) {
    if (!line || line.length < 24) continue;
    // Fast skip ~70-80% of bytes (GENERIC tool output rows, EPHEMERAL_MESSAGE, SYSTEM_MESSAGE)
    const isPlanner = line.includes('"type":"PLANNER_RESPONSE"') || line.includes('"type": "PLANNER_RESPONSE"');
    const isUser = !isPlanner && (line.includes('"type":"USER_INPUT"') || line.includes('"type": "USER_INPUT"'));
    const isCheckpoint = !isPlanner && !isUser && (line.includes('"type":"CHECKPOINT"') || line.includes('"type": "CHECKPOINT"'));
    if (!isPlanner && !isUser && !isCheckpoint) continue;

    let obj = null;
    if (line.length <= MAX_LINE_PARSE_CHARS) {
      try { obj = JSON.parse(line); } catch { obj = parseHugeLineFast(line); }
    } else {
      obj = parseHugeLineFast(line);
    }
    if (!obj || !obj.created_at) continue;

    const ms = Date.parse(obj.created_at);
    if (!Number.isFinite(ms) || ms < 1_577_836_800_000) continue; // ignore invalid / year 0001

    const { yr, dayKey, hr } = shiftDateToTz(ms, tzOffsetMin);
    if (yr < 2020 || yr > 2035) continue;
    if (rangeFilter && (dayKey < rangeFilter.fromDate || dayKey > rangeFilter.toDate)) {
      prevEventMs = 0;
      prevYear = null;
      continue;
    }

    const bucketKey = rangeFilter ? 'range' : yr;
    const y = ensureYear(yr);
    if (!y.firstTs || ms < y.firstTs) y.firstTs = ms;
    if (ms > y.lastTs) y.lastTs = ms;

    let d = y.days[dayKey];
    if (!d) {
      d = { p: 0, r: 0, tok: 0, ms: 0 };
      y.days[dayKey] = d;
    }

    if (prevEventMs > 0 && prevYear === bucketKey) {
      const dt = ms - prevEventMs;
      if (dt > 0 && dt <= SESSION_GAP_MS) {
        y.activeMs += dt;
        d.ms += dt;
      } else if (isUser && dt > SESSION_GAP_MS) {
        y.activeMs += 90_000;
        d.ms += 90_000;
      }
    } else if (isUser) {
      y.activeMs += 90_000;
      d.ms += 90_000;
    }
    if (ms >= prevEventMs) {
      prevEventMs = ms;
      prevYear = bucketKey;
    }

    if (isCheckpoint) {
      y.checkpoints++;
      continue;
    }

    if (isUser) {
      if (obj.source && obj.source !== 'USER_EXPLICIT') continue;
      const contentStr = typeof obj.content === 'string' ? obj.content : '';
      const clean = extractCleanUserRequest(contentStr);
      if (!clean && contentStr.includes('<SYSTEM_MESSAGE>')) continue;
      if (!clean && !contentStr) {
        // Huge user message fallback counted as prompt without text
        y.prompts++;
        d.p++;
        y.hours[hr]++;
        y.userHours[hr]++;
        continue;
      }
      if (!clean) continue;

      y.prompts++;
      d.p++;
      y.hours[hr]++;
      y.userHours[hr]++;

      const snippet = sanitizePromptSnippet(clean, 190);
      if (snippet && snippet.length >= 2 && (!y.firstPrompt || ms < y.firstPrompt.ms)) {
        y.firstPrompt = { ms, iso: obj.created_at, text: snippet };
      }

      const len = Math.min(clean.length, 4000);
      y.promptChars += len;
      const wordCount = (clean.slice(0, 4000).match(/[\p{L}\p{N}]+/gu) || []).length;
      y.promptWords += wordCount;

      const hasThanks = THANKS_RE.test(clean);
      const hasPlease = PLEASE_RE.test(clean);
      if (hasThanks) y.thanks++;
      if (hasPlease) y.please++;
      if (hasThanks || hasPlease) y.polite++;
      if (clean.includes('!')) y.exclam++;
      if (clean.includes('?')) y.questions++;
      const em = clean.match(EMOJI_RE);
      if (em) y.emoji += Math.min(em.length, 6);

      tokenizeWords(clean.slice(0, 3000), y.words);
      continue;
    }

    if (isPlanner) {
      y.responses++;
      d.r++;
      y.hours[hr]++;

      const inT = Number(obj.input_tokens) || 0;
      const cacheT = Number(obj.cache_read_tokens) || 0;
      const outT = Number(obj.output_tokens) || 0;
      y.inTok += inT;
      y.cacheTok += cacheT;
      y.outTok += outT;
      d.tok += inT + cacheT + outT;

      if (obj.model) {
        const fam = formatModelFamily(obj.model);
        y.models[fam] = (y.models[fam] || 0) + 1;
        if (!y.modelTokens[fam]) y.modelTokens[fam] = [0, 0, 0];
        y.modelTokens[fam][0] += inT;
        y.modelTokens[fam][1] += cacheT;
        y.modelTokens[fam][2] += outT;
      }

      if (obj.thinking && typeof obj.thinking === 'string' && obj.thinking.length > 0) {
        y.thinkingCount++;
        y.thinkingChars += Math.min(obj.thinking.length, 50_000);
      }

      if (Array.isArray(obj.tool_calls)) {
        for (let i = 0; i < obj.tool_calls.length; i++) {
          const tc = obj.tool_calls[i];
          const tn = tc && (tc.name || tc.tool);
          if (tn && typeof tn === 'string') {
            const cleanTool = tn.replace(/^default_api:/, '').slice(0, 50);
            y.tools[cleanTool] = (y.tools[cleanTool] || 0) + 1;
            y.toolCallsTotal++;
          }
        }
      }
    }
  }

  // Prune per-file word bags so cache file stays lean
  for (const key of Object.keys(byYear)) {
    byYear[key].words = pruneTopMap(byYear[key].words, 45);
  }
  return byYear;
}

async function readMemoryGraphMetadata(graphDbPath, yearStr, includedConvIds = null) {
  const chatMeta = new Map();
  const fileCounts = {};
  const extCounts = {};
  let totalLinks = 0;

  if (!graphDbPath || !fs.existsSync(graphDbPath)) {
    return { chatMeta, fileCounts, extCounts, totalLinks };
  }
  try {
    const sqliteMod = await import('node:sqlite');
    const DatabaseSync = sqliteMod.DatabaseSync;
    if (!DatabaseSync) return { chatMeta, fileCounts, extCounts, totalLinks };

    const db = new DatabaseSync(graphDbPath, { readOnly: true });
    try {
      const nodes = db.prepare('SELECT conv_id, title, workspace_label, workspace_full, last_modified_time FROM chat_nodes').all();
      const scopeConvIds = new Set();
      for (const n of nodes) {
        const ws = (n.workspace_label || '').trim();
        const title = (n.title || '').trim();
        chatMeta.set(n.conv_id, {
          title: sanitizePromptSnippet(title, 90),
          workspace: ws,
          workspaceFull: n.workspace_full || '',
          lastModified: n.last_modified_time || ''
        });
        if (includedConvIds) {
          if (includedConvIds.has(n.conv_id)) scopeConvIds.add(n.conv_id);
        } else if (!yearStr || (n.last_modified_time && n.last_modified_time.startsWith(yearStr))) {
          scopeConvIds.add(n.conv_id);
        }
      }

      const fileRows = db.prepare("SELECT conv_id, entity, freq FROM chat_entities WHERE kind = 'file'").all();
      for (const r of fileRows) {
        if (includedConvIds) {
          if (!includedConvIds.has(r.conv_id)) continue;
        } else if (scopeConvIds.size > 0 && !scopeConvIds.has(r.conv_id)) {
          continue;
        }
        const fname = String(r.entity || '').trim();
        if (!fname || fname.length > 96) continue;
        const freq = Number(r.freq) || 1;
        fileCounts[fname] = (fileCounts[fname] || 0) + freq;

        const dotIdx = fname.lastIndexOf('.');
        if (dotIdx > 0 && dotIdx < fname.length - 1) {
          const ext = fname.slice(dotIdx + 1).toLowerCase();
          if (EXT_TO_LANG[ext]) {
            extCounts[ext] = (extCounts[ext] || 0) + freq;
          }
        }
      }

      try {
        totalLinks = db.prepare('SELECT COUNT(*) AS c FROM chat_links').get().c || 0;
      } catch {}
    } finally {
      try { db.close(); } catch {}
    }
  } catch {
    // Graceful degradation if node:sqlite unavailable
  }
  return { chatMeta, fileCounts, extCounts, totalLinks };
}

function computeStreaks(daysMap, fromDate, toDate) {
  const activeDates = Object.keys(daysMap)
    .filter((k) => (!fromDate || k >= fromDate) && (!toDate || k <= toDate) && ((daysMap[k].p || 0) + (daysMap[k].r || 0)) > 0)
    .sort();
  if (activeDates.length === 0) {
    return { activeDays: 0, longestStreak: 0, longestStreakRange: null, currentStreak: 0, biggestDay: null };
  }

  let longest = 1;
  let longestStart = activeDates[0];
  let longestEnd = activeDates[0];
  let cur = 1;
  let curStart = activeDates[0];

  const toDayNum = (s) => Math.floor(Date.parse(s + 'T00:00:00Z') / 86_400_000);
  let prevNum = toDayNum(activeDates[0]);

  for (let i = 1; i < activeDates.length; i++) {
    const n = toDayNum(activeDates[i]);
    if (n === prevNum + 1) {
      cur++;
      if (cur > longest) {
        longest = cur;
        longestStart = curStart;
        longestEnd = activeDates[i];
      }
    } else {
      cur = 1;
      curStart = activeDates[i];
    }
    prevNum = n;
  }

  // Current streak trailing from latest active day
  let currentStreak = 1;
  for (let i = activeDates.length - 1; i > 0; i--) {
    if (toDayNum(activeDates[i]) - toDayNum(activeDates[i - 1]) === 1) currentStreak++;
    else break;
  }

  let biggestDay = null;
  let bestScore = -1;
  for (const dk of activeDates) {
    const v = daysMap[dk];
    const score = (v.p || 0) * 8 + (v.r || 0) + (v.tok || 0) / 500_000;
    if (score > bestScore) {
      bestScore = score;
      biggestDay = {
        date: dk,
        prompts: v.p || 0,
        responses: v.r || 0,
        tokens: v.tok || 0,
        minutes: Math.min(1440, Math.round((v.ms || 0) / 60_000))
      };
    }
  }

  return {
    activeDays: activeDates.length,
    longestStreak: longest,
    longestStreakRange: { from: longestStart, to: longestEnd },
    currentStreak,
    biggestDay
  };
}

function computeCircularAvgHour(hours) {
  let sinSum = 0;
  let cosSum = 0;
  let total = 0;
  for (let h = 0; h < 24; h++) {
    const w = hours[h] || 0;
    if (!w) continue;
    const rad = ((h + 0.5) / 24) * Math.PI * 2;
    sinSum += Math.sin(rad) * w;
    cosSum += Math.cos(rad) * w;
    total += w;
  }
  if (!total) return 14;
  let angle = Math.atan2(sinSum, cosSum);
  if (angle < 0) angle += Math.PI * 2;
  return (angle / (Math.PI * 2)) * 24;
}

function pickTwinCity(avgLocalHour, tzOffsetMin) {
  // User's local UTC offset in hours (e.g. Moscow UTC+3 => +3)
  const localUtcOffset = -tzOffsetMin / 60;
  const avgUtcHour = ((avgLocalHour - localUtcOffset) % 24 + 24) % 24;
  // Find integer target UTC offset where avgUtcHour + offset == 14 (mod 24)
  let targetOffset = Math.round(14 - avgUtcHour);
  while (targetOffset > 12) targetOffset -= 24;
  while (targetOffset < -10) targetOffset += 24;
  if (targetOffset < -10) targetOffset = -10;
  if (targetOffset > 12) targetOffset = 12;
  const city = TWIN_CITIES[String(targetOffset)] || TWIN_CITIES['0'];
  const shiftHours = Math.round(targetOffset - localUtcOffset);
  return {
    ...city,
    utcOffset: targetOffset,
    shiftHours,
    avgLocalHour: Math.round(avgLocalHour * 10) / 10
  };
}

function computePromptAgeAndArchetype(metrics) {
  const {
    prompts, politePct, thanksPct, nightPct, earlyPct, avgPromptChars,
    exclamPct, questionPct, emojiPer100, subagentCalls, totalTools,
    thinkingCount, responses, editCalls, longestStreak, totalHours
  } = metrics;

  let age = 29;
  const reasons = [];

  if (nightPct >= 22) {
    age -= 5;
    reasons.push({ key: 'nightHigh', val: nightPct });
  } else if (nightPct >= 10) {
    age -= 2;
    reasons.push({ key: 'nightMed', val: nightPct });
  } else if (earlyPct >= 25) {
    age += 6;
    reasons.push({ key: 'earlyBird', val: earlyPct });
  }

  if (politePct < 4) {
    age -= 2;
    reasons.push({ key: 'rareThanks', val: thanksPct });
  } else if (politePct >= 18) {
    age += 5;
    reasons.push({ key: 'veryPolite', val: politePct });
  } else if (politePct >= 9) {
    age += 2;
    reasons.push({ key: 'polite', val: politePct });
  }

  if (avgPromptChars > 0 && avgPromptChars < 75) {
    age -= 3;
    reasons.push({ key: 'shortPrompts', val: avgPromptChars });
  } else if (avgPromptChars >= 240) {
    age += 5;
    reasons.push({ key: 'longSpecs', val: avgPromptChars });
  }

  if (exclamPct >= 20 || emojiPer100 >= 25) {
    age -= 2;
    reasons.push({ key: 'expressive', val: Math.max(exclamPct, emojiPer100) });
  }
  if (questionPct >= 42) {
    age += 2;
    reasons.push({ key: 'curious', val: questionPct });
  }

  age = Math.max(17, Math.min(58, Math.round(age)));

  // Pick 1 of 8 fun archetypes based on dominant trait
  const scores = [
    { id: 'orchestrator', score: subagentCalls >= 15 ? 40 + Math.min(subagentCalls, 120) : subagentCalls * 1.5 },
    { id: 'nightArchitect', score: nightPct * 3.1 + (totalHours > 40 ? 15 : 0) },
    { id: 'marathonBuilder', score: longestStreak * 2.4 + Math.min(totalHours, 150) * 0.35 },
    { id: 'politeStrategist', score: politePct * 3.4 + (avgPromptChars > 140 ? 18 : 0) },
    { id: 'speedrunner', score: (avgPromptChars > 0 && avgPromptChars < 95 ? 55 : 15) + Math.min(prompts / 40, 35) },
    { id: 'deepThinker', score: (responses > 0 ? (thinkingCount / responses) * 65 : 0) + (questionPct > 30 ? 20 : 0) },
    { id: 'precisionSurgeon', score: totalTools > 0 ? (editCalls / totalTools) * 140 : 0 },
    { id: 'toolMaster', score: prompts > 0 ? Math.min((totalTools / prompts) * 8, 80) : 0 }
  ];
  scores.sort((a, b) => b.score - a.score);
  const archetype = scores[0].id;

  return { promptAge: age, ageReasons: reasons.slice(0, 3), archetype };
}

// Singleton async progress & deduplicated computation state
let currentJob = null;
const progressState = {
  running: false,
  scanned: 0,
  total: 0,
  cachedHits: 0,
  startedAt: 0,
  finishedAt: 0,
  lastDurationMs: 0,
  error: null
};

export function getWrappedProgress() {
  return { ...progressState };
}

export async function buildWrappedStats(options = {}) {
  const {
    brainDir = path.join(os.homedir(), '.gemini', 'antigravity', 'brain'),
    backupsDir = path.join(process.cwd(), 'backups'),
    year: requestedYear = new Date().getFullYear(),
    tzOffsetMin = new Date().getTimezoneOffset(),
    forceRefresh = false,
    period: requestedPeriod = 'year',
    from: requestedFrom = '',
    to: requestedTo = '',
    scope: requestedScope = 'all',
    project: requestedProject = '',
    convIds: requestedConvIds = []
  } = options;

  const periodMode = VALID_PERIOD_MODES.has(String(requestedPeriod || '').toLowerCase())
    ? String(requestedPeriod).toLowerCase()
    : 'year';
  const rawScope = String(requestedScope || 'all').toLowerCase();
  const scopeProject = String(requestedProject || '').trim().slice(0, 140);
  const rawConvArr = Array.isArray(requestedConvIds)
    ? requestedConvIds
    : String(requestedConvIds || '').split(',');
  const scopeConvIds = Array.from(new Set(
    rawConvArr.map((x) => String(x || '').trim().toLowerCase()).filter((x) => UUID_RE.test(x))
  )).slice(0, 100);
  const scopeMode = rawScope === 'project' && scopeProject
    ? 'project'
    : (rawScope === 'chats' && scopeConvIds.length > 0 ? 'chats' : 'all');
  const scopeConvSet = scopeMode === 'chats' ? new Set(scopeConvIds) : null;
  const yearNum = Math.max(2020, Math.min(2035, parseInt(requestedYear, 10) || new Date().getFullYear()));
  const tzMin = Number.isFinite(Number(tzOffsetMin)) ? Math.max(-840, Math.min(840, Math.round(Number(tzOffsetMin)))) : new Date().getTimezoneOffset();

  if (currentJob && !forceRefresh) {
    await currentJob;
  }

  const cacheFile = path.join(backupsDir, 'wrapped-cache-v1.json');
  const graphDbPath = path.join(backupsDir, 'memory-graph.db');

  let cache = { version: CACHE_SCHEMA_VERSION, tzOffsetMin: tzMin, files: {} };
  if (!forceRefresh && fs.existsSync(cacheFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      if (parsed && parsed.version === CACHE_SCHEMA_VERSION && parsed.tzOffsetMin === tzMin && parsed.files && typeof parsed.files === 'object') {
        cache = parsed;
      }
    } catch {}
  }

  const runScan = async () => {
    const t0 = Date.now();
    progressState.running = true;
    progressState.scanned = 0;
    progressState.total = 0;
    progressState.cachedHits = 0;
    progressState.startedAt = t0;
    progressState.error = null;

    let convEntries = [];
    if (fs.existsSync(brainDir)) {
      try {
        convEntries = fs.readdirSync(brainDir, { withFileTypes: true }).filter((d) => d.isDirectory());
      } catch {}
    }

    const activeFiles = [];
    for (const d of convEntries) {
      const tp = path.join(brainDir, d.name, '.system_generated', 'logs', 'transcript.jsonl');
      try {
        const st = fs.statSync(tp);
        if (st.size > 0) {
          activeFiles.push({ convId: d.name, path: tp, mtimeMs: Math.round(st.mtimeMs), size: st.size });
        }
      } catch {}
    }

    progressState.total = activeFiles.length;
    const seen = new Set();
    let cacheDirty = false;

    // Controlled concurrency (6 concurrent streams keeps disk fast without blocking event loop)
    const CONCURRENCY = 6;
    let cursor = 0;
    const worker = async () => {
      while (cursor < activeFiles.length) {
        const item = activeFiles[cursor++];
        seen.add(item.convId);
        const cached = cache.files[item.convId];
        if (cached && cached.mtimeMs === item.mtimeMs && cached.size === item.size && cached.byYear) {
          progressState.cachedHits++;
          progressState.scanned++;
          continue;
        }
        try {
          const byYear = await scanTranscriptFile(item.path, tzMin);
          cache.files[item.convId] = { mtimeMs: item.mtimeMs, size: item.size, byYear };
          cacheDirty = true;
        } catch {
          // Skip unreadable or truncated file safely
        }
        progressState.scanned++;
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, Math.max(1, activeFiles.length)) }, worker));

    // Prune deleted chats from cache
    for (const key of Object.keys(cache.files)) {
      if (!seen.has(key)) {
        delete cache.files[key];
        cacheDirty = true;
      }
    }

    if (cacheDirty) {
      try {
        fs.mkdirSync(backupsDir, { recursive: true });
        const tmp = cacheFile + '.tmp';
        fs.writeFileSync(tmp, JSON.stringify(cache), 'utf8');
        fs.renameSync(tmp, cacheFile);
      } catch {}
    }

    progressState.running = false;
    progressState.finishedAt = Date.now();
    progressState.lastDurationMs = progressState.finishedAt - t0;
  };

  currentJob = runScan().finally(() => { currentJob = null; });
  await currentJob;

  // Discover available years & global min/max dates across all cached transcripts
  const availableYearsSet = new Set();
  let minDate = null;
  let maxDate = null;
  for (const entry of Object.values(cache.files)) {
    if (!entry || !entry.byYear) continue;
    for (const [yk, yv] of Object.entries(entry.byYear)) {
      if ((yv.prompts || 0) + (yv.responses || 0) > 0) {
        availableYearsSet.add(Number(yk));
        for (const [dk, dv] of Object.entries(yv.days || {})) {
          if (((dv.p || 0) + (dv.r || 0)) <= 0) continue;
          if (!minDate || dk < minDate) minDate = dk;
          if (!maxDate || dk > maxDate) maxDate = dk;
        }
      }
    }
  }
  const availableYears = Array.from(availableYearsSet).sort((a, b) => b - a);
  const targetYear = availableYearsSet.has(yearNum) ? yearNum : (availableYears[0] || yearNum);
  const yearStr = String(targetYear);
  const todayKey = shiftDateToTz(Date.now(), tzMin).dayKey;

  let fromDate = `${yearStr}-01-01`;
  let toDate = `${yearStr}-12-31`;
  if (periodMode === '7d') {
    toDate = todayKey;
    fromDate = addDaysToIsoKey(todayKey, -6);
  } else if (periodMode === '30d') {
    toDate = todayKey;
    fromDate = addDaysToIsoKey(todayKey, -29);
  } else if (periodMode === '90d') {
    toDate = todayKey;
    fromDate = addDaysToIsoKey(todayKey, -89);
  } else if (periodMode === 'all') {
    fromDate = minDate || `${yearStr}-01-01`;
    toDate = maxDate || todayKey;
  } else if (periodMode === 'custom') {
    const cleanFrom = ISO_DATE_RE.test(String(requestedFrom || '').trim()) ? String(requestedFrom).trim() : '';
    const cleanTo = ISO_DATE_RE.test(String(requestedTo || '').trim()) ? String(requestedTo).trim() : '';
    toDate = cleanTo || todayKey;
    fromDate = cleanFrom || addDaysToIsoKey(toDate, -29);
    if (fromDate > toDate) {
      const tmpD = fromDate;
      fromDate = toDate;
      toDate = tmpD;
    }
  }
  const spanDays = diffDaysInclusive(fromDate, toDate);

  // Pre-read chat node titles/workspaces so we can list availableProjects and apply project/chat scope BEFORE boundary scans
  const { chatMeta: preChatMeta } = await readMemoryGraphMetadata(graphDbPath, '', new Set());
  const availProjMap = new Map();
  for (const [cid, entry] of Object.entries(cache.files)) {
    if (!entry || !entry.byYear) continue;
    const ws = (preChatMeta.get(cid)?.workspace || '').trim();
    if (!ws || GENERIC_WS_RE.test(ws)) continue;
    let pCnt = 0;
    let hasAct = false;
    for (const yv of Object.values(entry.byYear)) {
      if (!yv || ((yv.prompts || 0) + (yv.responses || 0)) === 0) continue;
      hasAct = true;
      pCnt += yv.prompts || 0;
    }
    if (!hasAct) continue;
    const prev = availProjMap.get(ws) || { name: ws, chats: 0, prompts: 0 };
    prev.chats++;
    prev.prompts += pCnt;
    availProjMap.set(ws, prev);
  }
  const availableProjects = Array.from(availProjMap.values())
    .sort((a, b) => (b.prompts - a.prompts) || (b.chats - a.chats) || a.name.localeCompare(b.name))
    .slice(0, 60);

  // Resolve per-conversation buckets using zero-cache-bust hybrid filtering:
  // - 'year': reuse entry.byYear[yearStr] directly (0 extra disk I/O)
  // - 'all': merge all entry.byYear buckets per convId (0 extra disk I/O)
  // - '7d'|'30d'|'90d'|'custom': reuse cached buckets when all active days lie inside [fromDate, toDate];
  //   only stream-scan the tiny subset of multi-day conversations crossing a boundary.
  const convBuckets = [];
  const boundaryJobs = [];
  for (const [convId, entry] of Object.entries(cache.files)) {
    if (!entry || !entry.byYear) continue;
    if (scopeMode === 'chats' && !scopeConvSet.has(convId.toLowerCase())) continue;
    if (scopeMode === 'project') {
      const ws = (preChatMeta.get(convId)?.workspace || '').trim();
      if (ws !== scopeProject) continue;
    }
    if (periodMode === 'year') {
      const y = entry.byYear[yearStr];
      if (y && ((y.prompts || 0) + (y.responses || 0)) > 0) convBuckets.push({ convId, y });
      continue;
    }
    if (periodMode === 'all') {
      const vals = Object.values(entry.byYear).filter((v) => v && ((v.prompts || 0) + (v.responses || 0)) > 0);
      if (vals.length > 0) convBuckets.push({ convId, y: mergeBuckets(vals) });
      continue;
    }
    let hasInside = false;
    let hasOutside = false;
    const overlapping = [];
    for (const yv of Object.values(entry.byYear)) {
      if (!yv || ((yv.prompts || 0) + (yv.responses || 0)) === 0) continue;
      let yHasIn = false;
      for (const dk of Object.keys(yv.days || {})) {
        if (dk >= fromDate && dk <= toDate) {
          hasInside = true;
          yHasIn = true;
        } else {
          hasOutside = true;
        }
      }
      if (yHasIn) overlapping.push(yv);
    }
    if (!hasInside) continue;
    if (!hasOutside) {
      convBuckets.push({ convId, y: mergeBuckets(overlapping) });
    } else {
      boundaryJobs.push({ convId, fallback: overlapping });
    }
  }

  let boundaryRescanned = 0;
  if (boundaryJobs.length > 0) {
    let bCursor = 0;
    const bWorker = async () => {
      while (bCursor < boundaryJobs.length) {
        const job = boundaryJobs[bCursor++];
        const tp = path.join(brainDir, job.convId, '.system_generated', 'logs', 'transcript.jsonl');
        try {
          const res = await scanTranscriptFile(tp, tzMin, { fromDate, toDate });
          const rBucket = res && res.range;
          boundaryRescanned++;
          if (rBucket && ((rBucket.prompts || 0) + (rBucket.responses || 0)) > 0) {
            convBuckets.push({ convId: job.convId, y: rBucket });
          }
        } catch {
          // If transcript became unreadable mid-scan, skip safely
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(6, boundaryJobs.length) }, bWorker));
  }

  const includedConvIds = (periodMode === 'year' && scopeMode === 'all')
    ? null
    : new Set(convBuckets.map((item) => item.convId));
  const { chatMeta, fileCounts, extCounts, totalLinks } = await readMemoryGraphMetadata(
    graphDbPath,
    (periodMode === 'year' && scopeMode === 'all') ? yearStr : '',
    includedConvIds
  );

  // Aggregate selected period across resolved conversation buckets
  let totalChats = 0;
  let humanChats = 0;
  let subagentChats = 0;
  let prompts = 0;
  let responses = 0;
  let checkpoints = 0;
  let activeMs = 0;
  let inTok = 0;
  let cacheTok = 0;
  let outTok = 0;
  let thinkingCount = 0;
  let thinkingChars = 0;
  let toolCallsTotal = 0;
  let thanks = 0;
  let please = 0;
  let polite = 0;
  let exclam = 0;
  let questions = 0;
  let emoji = 0;
  let promptChars = 0;
  let promptWords = 0;
  let firstPrompt = null;
  let longestChat = null;

  const tools = {};
  const models = {};
  const modelTokens = {};
  const hours = new Array(24).fill(0);
  const userHours = new Array(24).fill(0);
  const days = {};
  const words = {};
  const projects = {};

  for (const { convId, y } of convBuckets) {
    if (!y || ((y.prompts || 0) + (y.responses || 0)) === 0) continue;

    totalChats++;
    const isHuman = (y.prompts || 0) > 0;
    if (isHuman) humanChats++;
    else subagentChats++;

    prompts += y.prompts || 0;
    responses += y.responses || 0;
    checkpoints += y.checkpoints || 0;
    // Only add active wall-clock time from human-initiated chats so parallel subagents don't 5x inflate hours
    if (isHuman) activeMs += y.activeMs || 0;
    inTok += y.inTok || 0;
    cacheTok += y.cacheTok || 0;
    outTok += y.outTok || 0;
    thinkingCount += y.thinkingCount || 0;
    thinkingChars += y.thinkingChars || 0;
    toolCallsTotal += y.toolCallsTotal || 0;
    thanks += y.thanks || 0;
    please += y.please || 0;
    polite += y.polite || 0;
    exclam += y.exclam || 0;
    questions += y.questions || 0;
    emoji += y.emoji || 0;
    promptChars += y.promptChars || 0;
    promptWords += y.promptWords || 0;

    const meta = chatMeta.get(convId) || {};
    if (isHuman && y.firstPrompt && (!firstPrompt || y.firstPrompt.ms < firstPrompt.ms)) {
      firstPrompt = {
        ...y.firstPrompt,
        convId,
        title: meta.title || '',
        workspace: meta.workspace || ''
      };
    }

    if (isHuman && (!longestChat || (y.prompts || 0) > longestChat.prompts)) {
      longestChat = {
        convId,
        title: meta.title || 'Untitled',
        workspace: meta.workspace || '',
        prompts: y.prompts || 0,
        responses: y.responses || 0,
        minutes: Math.round((y.activeMs || 0) / 60_000)
      };
    }

    for (const [k, v] of Object.entries(y.tools || {})) tools[k] = (tools[k] || 0) + v;
    for (const [k, v] of Object.entries(y.models || {})) models[k] = (models[k] || 0) + v;
    for (const [k, arr] of Object.entries(y.modelTokens || {})) {
      if (!modelTokens[k]) modelTokens[k] = [0, 0, 0];
      modelTokens[k][0] += arr[0] || 0;
      modelTokens[k][1] += arr[1] || 0;
      modelTokens[k][2] += arr[2] || 0;
    }
    for (let h = 0; h < 24; h++) {
      hours[h] += (y.hours && y.hours[h]) || 0;
      userHours[h] += (y.userHours && y.userHours[h]) || 0;
    }
    for (const [dk, dv] of Object.entries(y.days || {})) {
      if (!days[dk]) days[dk] = { p: 0, r: 0, tok: 0, ms: 0 };
      days[dk].p += dv.p || 0;
      days[dk].r += dv.r || 0;
      days[dk].tok += dv.tok || 0;
      if (isHuman) days[dk].ms += dv.ms || 0;
    }
    for (const [w, wc] of Object.entries(y.words || {})) words[w] = (words[w] || 0) + wc;

    const ws = (meta.workspace || '').trim();
    if (ws && !/^(sessions|tmp|temp|\.vitc)$/i.test(ws)) {
      if (!projects[ws]) projects[ws] = { name: ws, chats: 0, prompts: 0, responses: 0, activeMs: 0, tokens: 0 };
      projects[ws].chats++;
      projects[ws].prompts += y.prompts || 0;
      projects[ws].responses += y.responses || 0;
      if (isHuman) projects[ws].activeMs += y.activeMs || 0;
      projects[ws].tokens += (y.inTok || 0) + (y.cacheTok || 0) + (y.outTok || 0);
    }
  }

  // Fallback if all workspaces were generic or unnamed
  const projectList = Object.values(projects)
    .filter((p) => p.prompts > 0 || p.responses > 0)
    .sort((a, b) => (b.activeMs + b.prompts * 120_000) - (a.activeMs + a.prompts * 120_000));
  const totalProjectWeight = projectList.reduce((acc, p) => acc + Math.max(p.activeMs, p.prompts * 90_000), 0) || 1;
  const topProjects = projectList.slice(0, 6).map((p, idx) => {
    const w = Math.max(p.activeMs, p.prompts * 90_000);
    return {
      rank: idx + 1,
      name: p.name,
      chats: p.chats,
      prompts: p.prompts,
      responses: p.responses,
      minutes: Math.max(1, Math.round(p.activeMs / 60_000)),
      hours: Math.round((p.activeMs / 3_600_000) * 10) / 10,
      tokens: p.tokens,
      sharePct: Math.max(1, Math.round((w / totalProjectWeight) * 100))
    };
  });

  // Top Models + API Receipt Estimate
  const totalModelResp = Object.values(models).reduce((a, b) => a + b, 0) || 1;
  const topModels = topEntries(models, 6).map(([name, count], idx) => {
    const mt = modelTokens[name] || [0, 0, 0];
    const totalM = mt[0] + mt[1] + mt[2];
    return {
      rank: idx + 1,
      name,
      responses: count,
      sharePct: Math.max(1, Math.round((count / totalModelResp) * 100)),
      inputTokens: mt[0],
      cacheReadTokens: mt[1],
      outputTokens: mt[2],
      totalTokens: totalM
    };
  });

  let estInputCost = 0;
  let estCacheCost = 0;
  let estOutputCost = 0;
  let estNoCacheInputCost = 0;
  let taggedIn = 0;
  let taggedCache = 0;
  let taggedOut = 0;
  for (const [mName, [mi, mc, mo]] of Object.entries(modelTokens)) {
    const r = getModelRefRates(mName);
    taggedIn += mi;
    taggedCache += mc;
    taggedOut += mo;
    estInputCost += (mi / 1e6) * r.inPerM;
    estCacheCost += (mc / 1e6) * r.cachePerM;
    estOutputCost += (mo / 1e6) * r.outPerM;
    estNoCacheInputCost += ((mi + mc) / 1e6) * r.inPerM;
  }
  // Include legacy transcript rows that recorded token counts before per-step model tags existed
  const remIn = Math.max(0, inTok - taggedIn);
  const remCache = Math.max(0, cacheTok - taggedCache);
  const remOut = Math.max(0, outTok - taggedOut);
  if (remIn || remCache || remOut) {
    const r = getModelRefRates('default');
    estInputCost += (remIn / 1e6) * r.inPerM;
    estCacheCost += (remCache / 1e6) * r.cachePerM;
    estOutputCost += (remOut / 1e6) * r.outPerM;
    estNoCacheInputCost += ((remIn + remCache) / 1e6) * r.inPerM;
  }
  const estTotalCost = estInputCost + estCacheCost + estOutputCost;
  const estCacheSavings = Math.max(0, estNoCacheInputCost - (estInputCost + estCacheCost));

  const totalTokens = inTok + cacheTok + outTok;
  const cacheHitPct = (inTok + cacheTok) > 0 ? Math.round((cacheTok / (inTok + cacheTok)) * 1000) / 10 : 0;
  const approxBooks = Math.round(((totalTokens * 0.75) / WAR_AND_PEACE_WORDS) * 10) / 10;

  // Calendar heatmap & streaks
  const streakInfo = computeStreaks(days, fromDate, toDate);
  const calendarDays = {};
  let maxDayActivity = 1;
  for (const [dk, dv] of Object.entries(days)) {
    if (dk < fromDate || dk > toDate) continue;
    const act = (dv.p || 0) * 3 + (dv.r || 0);
    if (act > maxDayActivity) maxDayActivity = act;
    calendarDays[dk] = act;
  }

  // Subscription cost estimate (Pro $20/mo):
  // - 'year' / 'all' (global/project): exact activeMonths * $20 (preserves existing Wrapped math)
  // - short date ranges or hand-picked 'chats' receipts: pro-rated fairly by day span so ROI stays accurate
  const activeDayKeysSorted = Object.keys(calendarDays).sort();
  const activeMonthsSet = new Set(activeDayKeysSorted.map((k) => k.slice(0, 7)));
  const activeMonths = Math.max(1, activeMonthsSet.size);
  let billingDays = spanDays;
  let billingMonths = activeMonths;
  let isProRated = false;
  if (scopeMode === 'chats' && (periodMode === 'all' || periodMode === 'year') && activeDayKeysSorted.length > 0) {
    billingDays = diffDaysInclusive(activeDayKeysSorted[0], activeDayKeysSorted[activeDayKeysSorted.length - 1]);
    if (billingDays < 30) {
      billingMonths = Math.max(0.03, Math.round((billingDays / 30) * 100) / 100);
      isProRated = true;
    } else {
      const spanM = Math.round((billingDays / 30) * 10) / 10;
      billingMonths = Math.max(1, Math.min(activeMonths, spanM));
      isProRated = Math.abs(billingMonths - Math.round(billingMonths)) > 0.01;
    }
  } else if (periodMode !== 'year' && periodMode !== 'all') {
    if (spanDays < 30) {
      billingMonths = Math.max(0.03, Math.round((spanDays / 30) * 100) / 100);
      isProRated = true;
    } else if (spanDays === 30) {
      billingMonths = 1;
      isProRated = false;
    } else {
      const spanMonths = Math.round((spanDays / 30) * 10) / 10;
      billingMonths = Math.max(1, Math.min(activeMonths, spanMonths));
      isProRated = Math.abs(billingMonths - Math.round(billingMonths)) > 0.01;
    }
  }
  const estSubCost = Math.round(billingMonths * 20 * 100) / 100;
  const estMultiplier = estSubCost > 0 ? Math.round((estTotalCost / estSubCost) * 10) / 10 : 0;

  let selectedTitle = '';
  if (scopeMode === 'project') {
    selectedTitle = scopeProject;
  } else if (scopeMode === 'chats' && scopeConvIds.length === 1) {
    const mSingle = chatMeta.get(scopeConvIds[0]) || preChatMeta.get(scopeConvIds[0]);
    selectedTitle = (mSingle && mSingle.title) || (firstPrompt && firstPrompt.text ? firstPrompt.text.slice(0, 64) : '');
  }

  // Hourly clock & Twin City (prefer human userHours, fallback to all hours)
  const clockHours = userHours.some((v) => v > 0) ? userHours : hours;
  const clockTotal = clockHours.reduce((a, b) => a + b, 0) || 1;
  let peakHour = 14;
  for (let h = 0; h < 24; h++) {
    if (clockHours[h] > clockHours[peakHour]) peakHour = h;
  }
  const nightCount = clockHours[23] + clockHours[0] + clockHours[1] + clockHours[2] + clockHours[3] + clockHours[4];
  const earlyCount = clockHours[5] + clockHours[6] + clockHours[7] + clockHours[8] + clockHours[9];
  const nightPct = Math.round((nightCount / clockTotal) * 100);
  const earlyPct = Math.round((earlyCount / clockTotal) * 100);
  const avgLocalHour = computeCircularAvgHour(clockHours);
  const twinCity = pickTwinCity(avgLocalHour, tzMin);

  // Tools
  const topTools = topEntries(tools, 8).map(([name, count], idx) => ({
    rank: idx + 1,
    name,
    count,
    sharePct: toolCallsTotal > 0 ? Math.max(1, Math.round((count / toolCallsTotal) * 100)) : 0
  }));
  const subagentCalls = (tools.invoke_subagent || 0) + (tools.swarm || 0);
  const editCalls = (tools.edit_file || 0) + (tools.write_file || 0) + (tools.replace_file_content || 0) + (tools.multi_replace_file_content || 0);

  // Languages & files from memory-graph
  const langAgg = {};
  for (const [ext, cnt] of Object.entries(extCounts)) {
    const info = EXT_TO_LANG[ext];
    if (!info) continue;
    if (!langAgg[info.name]) langAgg[info.name] = { name: info.name, color: info.color, count: 0 };
    langAgg[info.name].count += cnt;
  }
  const langList = Object.values(langAgg).sort((a, b) => b.count - a.count);
  const totalLangHits = langList.reduce((a, l) => a + l.count, 0) || 1;
  const topLanguages = langList.slice(0, 6).map((l) => ({
    ...l,
    sharePct: Math.max(1, Math.round((l.count / totalLangHits) * 100))
  }));
  const topFiles = topEntries(fileCounts, 6).map(([name, count], idx) => ({ rank: idx + 1, name, count }));

  // Top Words & Prompt Personality
  const topWords = topEntries(words, 10).map(([word, count]) => ({ word, count }));
  const totalMinutes = Math.round(activeMs / 60_000);
  const totalHours = Math.round((activeMs / 3_600_000) * 10) / 10;
  const safePrompts = Math.max(1, prompts);
  const avgPromptChars = prompts > 0 ? Math.round(promptChars / prompts) : 0;
  const politePct = Math.round((polite / safePrompts) * 100);
  const thanksPct = Math.round((thanks / safePrompts) * 100);
  const exclamPct = Math.round((exclam / safePrompts) * 100);
  const questionPct = Math.round((questions / safePrompts) * 100);
  const emojiPer100 = Math.round((emoji / safePrompts) * 100);

  const personality = computePromptAgeAndArchetype({
    prompts, politePct, thanksPct, nightPct, earlyPct, avgPromptChars,
    exclamPct, questionPct, emojiPer100, subagentCalls,
    totalTools: toolCallsTotal, thinkingCount, responses, editCalls,
    longestStreak: streakInfo.longestStreak, totalHours
  });

  // Fun 3-option quiz choices around real totalHours
  const realH = Math.max(1, Math.round(totalHours));
  const quizSet = new Set([realH]);
  const lowGuess = Math.max(1, Math.round(realH * 0.48));
  const highGuess = Math.max(realH + 5, Math.round(realH * 1.72));
  quizSet.add(lowGuess === realH ? Math.max(1, realH + 3) : lowGuess);
  quizSet.add(highGuess);
  const quizChoices = Array.from(quizSet).sort((a, b) => a - b);

  // User display name (OS basename fallback, editable right in the UI)
  const osUser = (os.userInfo().username || 'Developer').trim();

  return {
    schemaVersion: CACHE_SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    scanDurationMs: progressState.lastDurationMs,
    cachedFiles: progressState.cachedHits,
    scannedFiles: progressState.total,
    year: targetYear,
    availableYears: availableYears.length ? availableYears : [targetYear],
    period: {
      mode: periodMode,
      from: fromDate,
      to: toDate,
      spanDays,
      minDate: minDate || fromDate,
      maxDate: maxDate || todayKey,
      today: todayKey,
      boundaryRescanned
    },
    scope: {
      mode: scopeMode,
      project: scopeMode === 'project' ? scopeProject : '',
      convIds: scopeMode === 'chats' ? scopeConvIds : [],
      selectedCount: scopeMode === 'chats' ? scopeConvIds.length : totalChats,
      selectedTitle,
      availableProjects
    },
    tzOffsetMin: tzMin,
    userName: osUser,
    hasData: totalChats > 0,
    overview: {
      totalChats,
      humanChats,
      subagentChats,
      prompts,
      responses,
      checkpoints,
      totalMinutes,
      totalHours,
      avgPromptsPerChat: humanChats > 0 ? Math.round((prompts / humanChats) * 10) / 10 : 0,
      promptWords,
      avgPromptChars,
      thinkingCount,
      thinkingKChars: Math.round(thinkingChars / 1000),
      graphLinks: totalLinks,
      quizChoices,
      quizAnswer: realH
    },
    firstPrompt,
    longestChat,
    calendar: {
      ...streakInfo,
      activeMonths,
      maxDayActivity,
      days: calendarDays
    },
    clock: {
      hours: clockHours,
      allHours: hours,
      peakHour,
      nightPct,
      earlyPct,
      twinCity
    },
    projects: {
      totalUnique: projectList.length,
      top: topProjects
    },
    models: {
      totalUnique: Object.keys(models).length,
      top: topModels
    },
    tokens: {
      input: inTok,
      cacheRead: cacheTok,
      output: outTok,
      total: totalTokens,
      cacheHitPct,
      approxBooks,
      checkpoints
    },
    receipt: {
      activeMonths,
      billingMonths,
      billingDays,
      isProRated,
      proPlanEstUsd: estSubCost,
      inputUsd: Math.round(estInputCost * 100) / 100,
      cacheReadUsd: Math.round(estCacheCost * 100) / 100,
      outputUsd: Math.round(estOutputCost * 100) / 100,
      totalUsd: Math.round(estTotalCost * 100) / 100,
      cacheSavingsUsd: Math.round(estCacheSavings * 100) / 100,
      valueMultiplier: estMultiplier
    },
    toolbox: {
      totalCalls: toolCallsTotal,
      uniqueTools: Object.keys(tools).length,
      subagentCalls,
      editCalls,
      top: topTools
    },
    codebase: {
      topLanguages,
      topFiles,
      totalUniqueFiles: Object.keys(fileCounts).length
    },
    vibe: {
      ...personality,
      topWords,
      wordOfYear: topWords[0] || null,
      thanksCount: thanks,
      pleaseCount: please,
      politeCount: polite,
      politePct,
      thanksPct,
      exclamPct,
      questionPct,
      emojiCount: emoji
    }
  };
}

/**
 * Fast cached conversation list for the Wrapped / Receipt multi-chat picker (~10-25ms, zero transcript streaming).
 */
export async function listWrappedChats(options = {}) {
  const {
    backupsDir,
    limit = 150,
    query = '',
    project = ''
  } = options;
  const safeLimit = Math.max(10, Math.min(400, parseInt(limit, 10) || 150));
  const qLower = String(query || '').trim().toLowerCase();
  const projFilter = String(project || '').trim();
  const cacheFile = path.join(backupsDir, 'wrapped-cache-v1.json');
  const graphDbPath = path.join(backupsDir, 'memory-graph.db');

  const { chatMeta } = await readMemoryGraphMetadata(graphDbPath, '', new Set());
  let filesMap = {};
  if (fs.existsSync(cacheFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      if (parsed && parsed.files && typeof parsed.files === 'object') filesMap = parsed.files;
    } catch {}
  }

  const rows = [];
  for (const [convId, entry] of Object.entries(filesMap)) {
    if (!entry || !entry.byYear) continue;
    let prompts = 0, responses = 0, activeMs = 0, tokens = 0, lastTs = 0;
    let firstDate = '', lastDate = '', fallbackSnippet = '';
    for (const yv of Object.values(entry.byYear)) {
      if (!yv) continue;
      prompts += yv.prompts || 0;
      responses += yv.responses || 0;
      activeMs += yv.activeMs || 0;
      tokens += (yv.inTok || 0) + (yv.cacheTok || 0) + (yv.outTok || 0);
      if ((yv.lastTs || 0) > lastTs) lastTs = yv.lastTs || 0;
      if (!fallbackSnippet && yv.firstPrompt && yv.firstPrompt.text) fallbackSnippet = yv.firstPrompt.text;
      for (const dk of Object.keys(yv.days || {})) {
        if (!firstDate || dk < firstDate) firstDate = dk;
        if (!lastDate || dk > lastDate) lastDate = dk;
      }
    }
    if (prompts <= 0) continue; // Only human-initiated chats in picker (skip noisy background subagents)
    const meta = chatMeta.get(convId) || {};
    const ws = (meta.workspace || '').trim();
    const cleanWs = GENERIC_WS_RE.test(ws) ? '' : ws;
    if (projFilter && cleanWs !== projFilter) continue;
    const title = (meta.title || fallbackSnippet || convId.slice(0, 8)).slice(0, 96);
    if (qLower && !title.toLowerCase().includes(qLower) && !cleanWs.toLowerCase().includes(qLower) && !convId.toLowerCase().includes(qLower)) {
      continue;
    }
    rows.push({
      convId,
      title,
      workspace: cleanWs,
      prompts,
      responses,
      minutes: Math.max(1, Math.round(activeMs / 60_000)),
      tokens,
      firstDate,
      lastDate,
      lastTs: lastTs || entry.mtimeMs || 0
    });
  }
  rows.sort((a, b) => (b.lastTs - a.lastTs) || (b.prompts - a.prompts));
  return {
    ok: true,
    total: rows.length,
    chats: rows.slice(0, safeLimit)
  };
}
