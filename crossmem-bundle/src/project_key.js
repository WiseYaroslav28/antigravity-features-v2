import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { sanitizeGitRemote } from './redactor.js';

const _cache = new Map();

function safeDecodeUriSegment(str) {
  if (!str || typeof str !== 'string' || !str.includes('%')) return str || '';
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}

function stripWinExtendedPrefix(p) {
  return String(p || '').replace(/^(\\\\\?\\|\/\/\?\/)/, '');
}

function normalizeFsPath(p) {
  if (!p || typeof p !== 'string') return '';
  let clean = p.trim();
  // Strip file:/// URI prefix if present
  if (/^file:\/\//i.test(clean)) {
    clean = safeDecodeUriSegment(clean.replace(/^file:\/\/\/?/i, ''));
    if (process.platform !== 'win32' && !clean.startsWith('/') && !/^[a-z]:[\\/]/i.test(clean)) clean = '/' + clean;
  } else if (clean.includes('%')) {
    clean = safeDecodeUriSegment(clean);
  }
  clean = stripWinExtendedPrefix(clean);
  clean = clean.replace(/\\/g, '/').replace(/\/+$/, '');
  // On Windows normalize drive letter & case so C:\Foo and c:/foo merge cleanly
  if (process.platform === 'win32' || /^[a-z]:\//i.test(clean)) {
    clean = clean.toLowerCase();
  }
  return clean;
}

function runGitSafe(cwd, args) {
  try {
    const out = execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 1200,
      windowsHide: true,
      shell: false,
    });
    return (out || '').trim();
  } catch {
    return '';
  }
}

function makeSlug(label, seed) {
  const safe = String(label || 'workspace')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36) || 'workspace';
  const hash = crypto.createHash('sha256').update(String(seed)).digest('hex').slice(0, 8);
  return `${safe}-${hash}`;
}

/**
 * Resolves a directory path or workspace name to a canonical cross-IDE project_key.
 * Uses `git rev-parse --git-common-dir` so git worktrees share the SAME memory,
 * plus normalized remote URL (without credentials) when available.
 */
export function resolveProjectKey(cwdOrLabel, opts = {}) {
  const skipGit = Boolean(opts.skipGit);
  const raw = typeof cwdOrLabel === 'string' ? cwdOrLabel.trim() : '';
  if (!raw) {
    return {
      projectKey: 'global-unassigned',
      label: 'Global / No Workspace',
      gitRemoteNorm: '',
      canonicalPath: '',
      branch: '',
    };
  }

  const cacheKey = `${skipGit ? 'nogit:' : 'git:'}${raw}`;
  if (_cache.has(cacheKey)) return _cache.get(cacheKey);

  const looksLikePath = /[\\/]/.test(raw) || /^[a-z]:/i.test(raw) || /^file:\/\//i.test(raw);
  const normPath = looksLikePath ? normalizeFsPath(raw) : '';
  const decodedRaw = stripWinExtendedPrefix(
    /^file:\/\//i.test(raw) ? safeDecodeUriSegment(raw.replace(/^file:\/\/\/?/i, '')) : safeDecodeUriSegment(raw)
  );

  let gitRemoteNorm = '';
  let commonRoot = normPath;
  let branch = '';
  let label = looksLikePath
    ? (decodedRaw.replace(/\\/g, '/').replace(/\/+$/, '').split('/').pop() || normPath)
    : decodedRaw;

  if (!skipGit && looksLikePath) {
    const fsCandidate = decodedRaw;
    if (fs.existsSync(fsCandidate)) {
      const commonDir = runGitSafe(fsCandidate, ['rev-parse', '--path-format=absolute', '--git-common-dir'])
        || runGitSafe(fsCandidate, ['rev-parse', '--git-common-dir']);
      if (commonDir) {
        const absCommon = path.isAbsolute(commonDir) ? commonDir : path.resolve(fsCandidate, commonDir);
        const repoRoot = path.basename(absCommon).toLowerCase() === '.git'
          ? path.dirname(absCommon)
          : absCommon;
        commonRoot = normalizeFsPath(repoRoot);
        label = path.basename(repoRoot) || label;
        const remote = runGitSafe(fsCandidate, ['remote', 'get-url', 'origin']);
        if (remote) gitRemoteNorm = sanitizeGitRemote(remote);
        branch = runGitSafe(fsCandidate, ['rev-parse', '--abbrev-ref', 'HEAD']);
      }
    }
  }

  const seed = gitRemoteNorm
    ? `git:${gitRemoteNorm}`
    : (commonRoot ? `path:${commonRoot}` : `label:${raw.toLowerCase()}`);

  const result = {
    projectKey: makeSlug(label, seed),
    label,
    gitRemoteNorm,
    canonicalPath: commonRoot || normPath,
    branch,
  };
  _cache.set(cacheKey, result);
  return result;
}

export function clearProjectKeyCache() {
  _cache.clear();
}
