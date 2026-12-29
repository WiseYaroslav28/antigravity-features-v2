import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const LEGACY_PORTS = Object.freeze({
  agyPort: 39228,
  corePort: 39229,
  hudPort: 39230,
  codexCdpPort: 39235,
  opencodeCdpPort: 39236,
});

export const USER_PORT_BASE = 39300;
export const USER_PORT_SLOTS = 1000;
export const USER_PORT_STRIDE = 10;

export function fnv1a32(input) {
  const str = String(input || '');
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function computeOwnerIdFromKey(userKey) {
  const norm = String(userKey || '').trim();
  if (!norm) return 'legacy-default';
  const h1 = fnv1a32('cm-owner-a:' + norm).toString(16).padStart(8, '0');
  const h2 = fnv1a32('cm-owner-b:' + norm).toString(16).padStart(8, '0');
  return h1 + h2;
}

function safeOsUserInfoName() {
  try {
    return String(os.userInfo().username || '').trim();
  } catch {
    return '';
  }
}

function safeOsHomedir() {
  try {
    return String(os.homedir() || '').trim();
  } catch {
    return '';
  }
}

function winBasename(p) {
  const clean = String(p || '').replace(/[\\/]+$/, '');
  const idx = Math.max(clean.lastIndexOf('\\'), clean.lastIndexOf('/'));
  return idx >= 0 ? clean.slice(idx + 1) : clean;
}

function posixBasename(p) {
  const clean = String(p || '').replace(/\/+$/, '');
  const idx = clean.lastIndexOf('/');
  return idx >= 0 ? clean.slice(idx + 1) : clean;
}

function sanitizePort(value, fallback = 0) {
  const n = Number(value);
  if (Number.isInteger(n) && n >= 1024 && n <= 65535) return n;
  return fallback;
}

function isPidAlive(pid) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try {
    process.kill(n, 0);
    return true;
  } catch (err) {
    return err?.code === 'EPERM';
  }
}

function resolveDefaultLocksDir(locksDir = '') {
  if (locksDir) return locksDir;
  const cmHome = process.env.CROSSMEM_HOME || path.join(safeOsHomedir() || os.tmpdir(), '.crossmem');
  return path.join(cmHome, 'locks');
}

export function resolveOsUserKey(opts = {}) {
  const env = opts.env !== undefined ? opts.env : process.env;
  const platform = opts.platform || process.platform;
  if (typeof opts.userKey === 'string' && opts.userKey.trim()) {
    return opts.userKey.trim();
  }
  if (opts.fixedLegacy === true || env?.CROSSMEM_FIXED_DEFAULT_PORTS === '1' || env?.AGY_FIXED_DEFAULT_PORTS === '1') {
    return '';
  }
  if (platform === 'win32') {
    const user = String(
      env?.USERNAME || opts.osUsername || safeOsUserInfoName() || winBasename(env?.USERPROFILE || safeOsHomedir())
    ).trim().toLowerCase();
    const domain = String(env?.USERDOMAIN || '').trim().toLowerCase();
    if (!user) return '';
    return domain ? `win32:${domain}\\${user}` : `win32:${user}`;
  }
  const user = String(
    env?.USER || env?.LOGNAME || opts.osUsername || safeOsUserInfoName() || posixBasename(env?.HOME || safeOsHomedir())
  ).trim();
  if (!user) return '';
  return `${platform}:${user}`;
}

export function computeUserPortSetForStep(userKey, step = 0) {
  const norm = String(userKey || '').trim();
  if (!norm) {
    return {
      ...LEGACY_PORTS,
      slot: -1,
      step: 0,
      basePort: LEGACY_PORTS.agyPort,
      ownerId: 'legacy-default',
      userKey: '',
      isLegacy: true,
    };
  }
  const baseSlot = fnv1a32('crossmem-ports-v1:' + norm) % USER_PORT_SLOTS;
  const cleanStep = Math.max(0, Math.floor(Number(step) || 0));
  const slot = (baseSlot + (cleanStep % USER_PORT_SLOTS)) % USER_PORT_SLOTS;
  const basePort = USER_PORT_BASE + slot * USER_PORT_STRIDE;
  return {
    agyPort: basePort,
    corePort: basePort + 1,
    hudPort: basePort + 2,
    codexCdpPort: basePort + 5,
    opencodeCdpPort: basePort + 6,
    slot,
    step: cleanStep,
    basePort,
    ownerId: computeOwnerIdFromKey(norm),
    userKey: norm,
    isLegacy: false,
  };
}

export function resolveUserPorts(opts = {}) {
  const env = opts.env !== undefined ? opts.env : process.env;
  const userKey = resolveOsUserKey(opts);
  const set = computeUserPortSetForStep(userKey, opts.step || 0);
  return {
    ...set,
    agyPort: sanitizePort(env?.AGY_CONTROL_PORT, set.agyPort),
    corePort: sanitizePort(env?.CROSSMEM_DAEMON_PORT, set.corePort),
    hudPort: sanitizePort(env?.CROSSMEM_HUD_PORT, set.hudPort),
    codexCdpPort: sanitizePort(env?.CODEX_CDP_PORT, set.codexCdpPort),
    opencodeCdpPort: sanitizePort(env?.OPENCODE_CDP_PORT, set.opencodeCdpPort),
  };
}

export function getCandidateUserPortSets(opts = {}, count = 8) {
  const userKey = resolveOsUserKey(opts);
  if (!userKey) return [resolveUserPorts(opts)];
  const total = Math.max(1, Math.min(32, Math.floor(Number(count) || 8)));
  return Array.from({ length: total }, (_, i) => computeUserPortSetForStep(userKey, i));
}

export function isForeignOwnerId(actualOwnerId, expectedOwnerId) {
  const actual = String(actualOwnerId || '').trim();
  const expected = String(expectedOwnerId || '').trim();
  if (!actual || !expected) return false;
  if (actual === 'legacy-default' || expected === 'legacy-default') return false;
  return actual !== expected;
}

export function readActiveUserPortsLock(locksDir = '') {
  try {
    const file = path.join(resolveDefaultLocksDir(locksDir), 'user-ports.json');
    if (!fs.existsSync(file)) return null;
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    return raw && typeof raw === 'object' ? raw : null;
  } catch {
    return null;
  }
}

export function writeActiveUserPortsLock(patch = {}, locksDir = '') {
  try {
    const dir = resolveDefaultLocksDir(locksDir);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'user-ports.json');
    const prev = readActiveUserPortsLock(dir) || {};
    const next = {
      ...prev,
      ...patch,
      updatedAt: Date.now(),
    };
    const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmp, file);
    try { fs.chmodSync(file, 0o600); } catch {}
    return next;
  } catch {
    return null;
  }
}

export function resolveActiveCoreDaemonPort(opts = {}) {
  const explicit = sanitizePort(opts.port, 0);
  if (explicit) return explicit;
  const env = opts.env !== undefined ? opts.env : process.env;
  const envPort = sanitizePort(env?.CROSSMEM_DAEMON_PORT, 0);
  if (envPort) return envPort;

  const base = resolveUserPorts(opts);
  const locksDir = resolveDefaultLocksDir(opts.locksDir || '');

  try {
    const userLock = readActiveUserPortsLock(locksDir);
    if (
      userLock
      && !isForeignOwnerId(userLock.ownerId, base.ownerId)
      && sanitizePort(userLock.corePort, 0)
      && isPidAlive(userLock.corePid)
    ) {
      return sanitizePort(userLock.corePort, base.corePort);
    }
  } catch {}

  try {
    const coreLockPath = path.join(locksDir, 'core-daemon.json');
    if (fs.existsSync(coreLockPath)) {
      const coreLock = JSON.parse(fs.readFileSync(coreLockPath, 'utf8'));
      if (
        coreLock
        && !isForeignOwnerId(coreLock.ownerId, base.ownerId)
        && sanitizePort(coreLock.port, 0)
        && isPidAlive(coreLock.pid)
      ) {
        return sanitizePort(coreLock.port, base.corePort);
      }
    }
  } catch {}

  return base.corePort;
}

export function resolveActiveAgyDaemonPort(opts = {}) {
  const explicit = sanitizePort(opts.port, 0);
  if (explicit) return explicit;
  const env = opts.env !== undefined ? opts.env : process.env;
  const envPort = sanitizePort(env?.AGY_CONTROL_PORT, 0);
  if (envPort) return envPort;

  const base = resolveUserPorts(opts);
  const locksDir = resolveDefaultLocksDir(opts.locksDir || '');

  try {
    const userLock = readActiveUserPortsLock(locksDir);
    if (
      userLock
      && !isForeignOwnerId(userLock.ownerId, base.ownerId)
      && sanitizePort(userLock.agyPort, 0)
      && isPidAlive(userLock.agyPid)
    ) {
      return sanitizePort(userLock.agyPort, base.agyPort);
    }
  } catch {}

  return base.agyPort;
}
