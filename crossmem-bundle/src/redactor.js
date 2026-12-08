/**
 * Local secret, token, and giant base64 blob redactor.
 * Always applied BEFORE writing to SQLite, exports, or sending to any external BYOK provider.
 */

const DATA_URI_RE = /data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,[A-Za-z0-9+/=]{128,}/gi;
const RAW_BASE64_LINE_RE = /(?<![A-Za-z0-9+/])[A-Za-z0-9+/]{600,}={0,2}(?![A-Za-z0-9+/=])/g;

const SECRET_RULES = [
  { name: 'PRIVATE_KEY', re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]{16,}?-----END [A-Z0-9 ]*PRIVATE KEY-----/g },
  { name: 'GOOGLE_API_KEY', re: /\bAIza[0-9A-Za-z_-]{24,45}\b/g },
  { name: 'ANTHROPIC_KEY', re: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/g },
  { name: 'OPENAI_KEY', re: /\bsk-(?:proj-|svcacct-|live-|test-)?[A-Za-z0-9_-]{24,}\b/g },
  { name: 'GITHUB_TOKEN', re: /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b/g },
  { name: 'SLACK_TOKEN', re: /\bxox[baprs]-[0-9A-Za-z-]{16,}\b/g },
  { name: 'AWS_ACCESS_KEY', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { name: 'JWT', re: /\beyJ[A-Za-z0-9_-]{12,}\.eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\b/g },
  { name: 'STRIPE_KEY', re: /\b(?:sk|rk)_(?:live|test)_[0-9A-Za-z]{20,}\b/g },
  { name: 'TELEGRAM_BOT_TOKEN', re: /\b\d{8,11}:AA[0-9A-Za-z_-]{30,}\b/g },
  { name: 'BEARER_TOKEN', re: /\b(Bearer\s+)[A-Za-z0-9._~+/=-]{24,}\b/gi, keepPrefix: true },
  { name: 'URL_CREDS', re: /(https?:\/\/)[^/\s:@]+:[^/\s@]+@/gi, keepPrefix: true, suffix: '@' },
  {
    name: 'ENV_SECRET',
    re: /^(\s*(?:export\s+)?[A-Z0-9_]*(?:API_KEY|SECRET|TOKEN|PASSWORD|PASSWD|PRIVATE_KEY|CLIENT_SECRET|ACCESS_KEY|AUTH_KEY|COOKIE)[A-Z0-9_]*\s*=\s*)(['"]?)([^\s'"#\r\n]{10,})\2/gm,
    keepPrefix: true,
  },
];

export function redactText(input, opts = {}) {
  if (typeof input !== 'string' || !input) return '';
  const maxLen = opts.maxLen || 0;
  let out = input;

  // 1. Replace inline data:image/...;base64,... URIs with lightweight markers (zero FTS pollution)
  out = out.replace(DATA_URI_RE, (match, mime) => {
    const approxBytes = Math.round((match.length * 3) / 4);
    return `[MEDIA_DATA_URI:${String(mime).toLowerCase()}:${approxBytes}B]`;
  });

  // 2. Collapse standalone raw base64 blobs (>= 600 chars)
  out = out.replace(RAW_BASE64_LINE_RE, (match) => `[BASE64_BLOB:${match.length}c]`);

  // 3. Mask secrets & tokens
  for (const rule of SECRET_RULES) {
    if (rule.keepPrefix) {
      const suffix = rule.suffix || '';
      out = out.replace(rule.re, (_m, prefix) => `${prefix}[REDACTED:${rule.name}]${suffix}`);
    } else {
      out = out.replace(rule.re, `[REDACTED:${rule.name}]`);
    }
  }

  if (maxLen > 0 && out.length > maxLen) {
    out = out.slice(0, maxLen) + `… [truncated ${out.length - maxLen} chars]`;
  }
  return out;
}

export function countRedactions(text) {
  if (!text) return 0;
  const m = text.match(/\[REDACTED:[A-Z0-9_]+\]/g);
  return m ? m.length : 0;
}

export function sanitizeGitRemote(url) {
  if (!url || typeof url !== 'string') return '';
  let s = url.trim();
  // Strip embedded credentials from https://user:pass@host/org/repo.git
  s = s.replace(/^(https?:\/\/)[^/@]+@/i, '$1');
  // Normalize git@github.com:Org/Repo.git -> github.com/org/repo
  const ssh = s.match(/^(?:ssh:\/\/)?git@([^:/]+)[:/](.+)$/i);
  if (ssh) {
    s = `${ssh[1]}/${ssh[2]}`;
  } else {
    s = s.replace(/^https?:\/\//i, '');
  }
  return s.replace(/\.git$/i, '').replace(/\/+$/, '').toLowerCase();
}
