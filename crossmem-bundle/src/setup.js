import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { discoverSourceLocations, loadConfig } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUNDLED_SKILL_PATH = path.resolve(__dirname, '..', 'skills', 'crossmem', 'SKILL.md');

function syncSkillFile(destSkillPath, dryRun = false) {
  if (!fs.existsSync(BUNDLED_SKILL_PATH)) return { installed: false, reason: 'bundled_skill_missing' };
  const src = fs.readFileSync(BUNDLED_SKILL_PATH, 'utf8');
  if (fs.existsSync(destSkillPath) && fs.readFileSync(destSkillPath, 'utf8') === src) {
    return { installed: true, changed: false, path: destSkillPath };
  }
  if (dryRun) return { installed: true, changed: true, dryRun: true, path: destSkillPath };
  fs.mkdirSync(path.dirname(destSkillPath), { recursive: true });
  fs.writeFileSync(destSkillPath, src, 'utf8');
  return { installed: true, changed: true, path: destSkillPath };
}

function backupFile(filePath) {
  if (!fs.existsSync(filePath)) return '';
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const bak = `${filePath}.crossmem-bak-${stamp}`;
  fs.copyFileSync(filePath, bak);
  return bak;
}

function patchJsonMcpConfig(configPath, entry, dryRun = false) {
  let obj = {};
  if (fs.existsSync(configPath)) {
    obj = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  }
  if (!obj.mcpServers || typeof obj.mcpServers !== 'object') {
    obj.mcpServers = {};
  }
  const already = JSON.stringify(obj.mcpServers.crossmem) === JSON.stringify(entry);
  if (already) return { changed: false, path: configPath, reason: 'already_configured' };
  if (dryRun) return { changed: true, dryRun: true, path: configPath };

  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  const backup = backupFile(configPath);
  obj.mcpServers.crossmem = entry;
  const tmp = `${configPath}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, configPath);
  return { changed: true, path: configPath, backup };
}

function escapeTomlString(s) {
  return `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function patchCodexToml(configTomlPath, command, args, dryRun = false) {
  const raw = fs.existsSync(configTomlPath) ? fs.readFileSync(configTomlPath, 'utf8') : '';
  if (/^\s*\[mcp_servers\.crossmem\]\s*$/m.test(raw)) {
    return { changed: false, path: configTomlPath, reason: 'already_configured' };
  }
  const block = [
    '',
    '[mcp_servers.crossmem]',
    `command = ${escapeTomlString(command)}`,
    `args = [${args.map(escapeTomlString).join(', ')}]`,
    '',
  ].join('\n');

  if (dryRun) return { changed: true, dryRun: true, path: configTomlPath, preview: block.trim() };

  fs.mkdirSync(path.dirname(configTomlPath), { recursive: true });
  const backup = backupFile(configTomlPath);
  const next = (raw.endsWith('\n') || raw === '' ? raw : raw + '\n') + block;
  const tmp = `${configTomlPath}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, next, 'utf8');
  fs.renameSync(tmp, configTomlPath);
  return { changed: true, path: configTomlPath, backup };
}

/**
 * Inspect installed Desktop apps (AntiGravity, Codex Desktop, Claude Desktop incl. Windows MSIX)
 * and optionally register `crossmem` MCP server safely (always creates a timestamped backup first).
 */
export function detectDesktopApps(cfg = loadConfig()) {
  const loc = discoverSourceLocations(cfg);
  return {
    antigravity: {
      detected: loc.agy.exists || fs.existsSync(path.dirname(loc.agy.mcpConfig)),
      mcpConfig: loc.agy.mcpConfig,
      mcpConfigured: hasJsonKey(loc.agy.mcpConfig, 'crossmem'),
      historyDir: loc.agy.brainDir,
      historyAvailable: loc.agy.exists,
    },
    codex: {
      detected: loc.codex.exists || fs.existsSync(loc.codex.home),
      configToml: loc.codex.configToml,
      mcpConfigured: hasTomlSection(loc.codex.configToml, 'mcp_servers.crossmem'),
      historyDir: loc.codex.sessionsDir,
      historyAvailable: loc.codex.exists,
    },
    claude: {
      desktopDetected: loc.claude.desktopInstalled,
      desktopConfig: loc.claude.desktopConfig,
      mcpConfigured: hasJsonKey(loc.claude.desktopConfig, 'crossmem'),
      codeHistoryDir: loc.claude.projectsDir,
      codeHistoryAvailable: loc.claude.projectsExist,
    },
  };
}

function hasJsonKey(filePath, serverName) {
  if (!filePath || !fs.existsSync(filePath)) return false;
  try {
    const obj = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return Boolean(obj?.mcpServers && obj.mcpServers[serverName]);
  } catch {
    return false;
  }
}

function hasTomlSection(filePath, section) {
  if (!filePath || !fs.existsSync(filePath)) return false;
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const escaped = section.replace(/\./g, '\\.');
    return new RegExp(`^\\s*\\[${escaped}\\]\\s*$`, 'm').test(raw);
  } catch {
    return false;
  }
}

export function configureDesktopApps(opts = {}) {
  const cfg = loadConfig();
  const loc = discoverSourceLocations(cfg);
  const targets = new Set((opts.targets && opts.targets.length ? opts.targets : ['antigravity', 'codex', 'claude']).map((t) => t.toLowerCase()));
  const dryRun = Boolean(opts.dryRun);
  const binScript = opts.binScript ? path.resolve(opts.binScript) : '';
  const command = opts.useNpx ? 'npx' : process.execPath;
  const args = opts.useNpx ? ['-y', 'crossmem'] : [binScript];

  const results = {};
  const installSkills = opts.skills !== false;
  const home = os.homedir();
  if (targets.has('antigravity') && (loc.agy.exists || fs.existsSync(path.dirname(loc.agy.mcpConfig)))) {
    results.antigravity = patchJsonMcpConfig(loc.agy.mcpConfig, { command, args }, dryRun);
    if (installSkills) {
      results.antigravity.skill = syncSkillFile(path.join(home, '.gemini', 'config', 'skills', 'crossmem', 'SKILL.md'), dryRun);
    }
  }
  if (targets.has('codex') && (loc.codex.exists || fs.existsSync(loc.codex.home))) {
    results.codex = patchCodexToml(loc.codex.configToml, command, args, dryRun);
    if (installSkills) {
      results.codex.skill = syncSkillFile(path.join(loc.codex.home, 'skills', 'crossmem', 'SKILL.md'), dryRun);
    }
  }
  if (targets.has('claude') && loc.claude.desktopInstalled && loc.claude.desktopConfig) {
    results.claude = patchJsonMcpConfig(loc.claude.desktopConfig, { command, args }, dryRun);
    if (installSkills && fs.existsSync(loc.claude.configDir)) {
      results.claude.skill = syncSkillFile(path.join(loc.claude.configDir, 'skills', 'crossmem', 'SKILL.md'), dryRun);
    }
  }
  return { ok: true, dryRun, command, args, results };
}

/**
 * Returns status of the official AntiGravity 2.0 `crossmem-radar` hook inside `~/.gemini/config/hooks.json`.
 */
export function getAntigravityRadarHookStatus(customHooksPath = '') {
  const hooksPath = customHooksPath || path.join(os.homedir(), '.gemini', 'config', 'hooks.json');
  if (!fs.existsSync(hooksPath)) {
    return { ok: true, hooksPath, exists: false, installed: false, enabled: false, mode: 'on_demand' };
  }
  try {
    const obj = JSON.parse(fs.readFileSync(hooksPath, 'utf8') || '{}');
    const entry = obj && typeof obj === 'object' ? obj['crossmem-radar'] : null;
    if (!entry) return { ok: true, hooksPath, exists: true, installed: false, enabled: false, mode: 'on_demand' };
    const enabled = entry.enabled !== false;
    const hasPre = Array.isArray(entry.PreInvocation) && entry.PreInvocation.length > 0;
    const hasStart = Array.isArray(entry.SessionStart) && entry.SessionStart.length > 0;
    const mode = !enabled ? 'on_demand' : (hasPre ? 'every_turn' : (hasStart ? 'session_start' : 'on_demand'));
    return { ok: true, hooksPath, exists: true, installed: true, enabled, mode };
  } catch (err) {
    return { ok: false, hooksPath, exists: true, installed: false, enabled: false, error: err?.message || String(err) };
  }
}

/**
 * Installs, updates, or disables the official AntiGravity 2.0 lifecycle hook (`~/.gemini/config/hooks.json`)
 * for automatic project Chronicle injection (`on_demand` | `session_start` | `every_turn`).
 * Preserves all existing user hooks and writes a timestamped backup before modifying.
 */
export function configureAntigravityRadarHook(mode = 'on_demand', opts = {}) {
  const cleanMode = ['on_demand', 'session_start', 'every_turn'].includes(mode) ? mode : 'on_demand';
  const hooksPath = opts.hooksPath || path.join(os.homedir(), '.gemini', 'config', 'hooks.json');
  const binScript = opts.binScript
    ? path.resolve(opts.binScript)
    : path.resolve(__dirname, '..', 'bin', 'crossmem.js');
  const nodeExe = process.execPath;
  const quoteCmd = (eventName) => `"${nodeExe}" --no-warnings "${binScript}" hook --event ${eventName}`;

  let root = {};
  if (fs.existsSync(hooksPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(hooksPath, 'utf8') || '{}');
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) root = parsed;
    } catch {
      return { ok: false, hooksPath, error: 'Existing hooks.json contains invalid JSON; refusing to overwrite.' };
    }
  } else {
    fs.mkdirSync(path.dirname(hooksPath), { recursive: true });
  }

  let backupPath = '';
  if (fs.existsSync(hooksPath) && opts.backup !== false) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    backupPath = `${hooksPath}.crossmem-bak-${stamp}`;
    try { fs.copyFileSync(hooksPath, backupPath); } catch { backupPath = ''; }
  }

  if (cleanMode === 'on_demand') {
    if (root['crossmem-radar']) {
      root['crossmem-radar'].enabled = false;
    }
  } else if (cleanMode === 'session_start') {
    root['crossmem-radar'] = {
      enabled: true,
      SessionStart: [{ type: 'command', command: quoteCmd('SessionStart'), timeout: 5 }],
    };
  } else {
    root['crossmem-radar'] = {
      enabled: true,
      SessionStart: [{ type: 'command', command: quoteCmd('SessionStart'), timeout: 5 }],
      PreInvocation: [{ type: 'command', command: quoteCmd('PreInvocation'), timeout: 5 }],
    };
  }

  const tmpPath = `${hooksPath}.tmp-${process.pid}`;
  fs.writeFileSync(tmpPath, JSON.stringify(root, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpPath, hooksPath);
  return { ok: true, mode: cleanMode, hooksPath, backupPath, enabled: cleanMode !== 'on_demand' };
}

/**
 * Reads the latest AntiGravity hook injection telemetry (0 API calls, 1 tiny JSON file).
 * Powers live pulse feedback, hover timestamps, and the "What the agent sees" inspector.
 */
export function getLastHookInjectionState(locksDir = '', sessionUid = '', projectKey = '') {
  try {
    const dir = locksDir || path.join((process.env.CROSSMEM_HOME || '').trim() || path.join(os.homedir(), '.crossmem'), 'locks');
    const sp = path.join(dir, 'hook-radar-state.json');
    if (!fs.existsSync(sp)) return null;
    const obj = JSON.parse(fs.readFileSync(sp, 'utf8') || '{}');
    if (!obj || typeof obj !== 'object') return null;
    const hit = (sessionUid && obj[sessionUid]) || (projectKey && obj[projectKey]) || obj._latest || null;
    if (!hit || (!hit.ts && !hit.lastCheckedTs)) return null;
    return {
      ts: Number(hit.ts || 0),
      lastCheckedTs: Number(hit.lastCheckedTs || hit.ts || 0),
      event: String(hit.event || ''),
      projectKey: String(hit.projectKey || ''),
      sessionUid: String(hit.sessionUid || ''),
      p1: Number(hit.p1 || 0),
      p2: Number(hit.p2 || 0),
      p3: Number(hit.p3 || 0),
      revived: Number(hit.revived || 0),
      approxTokens: Number(hit.approxTokens || 0),
      queryPreview: String(hit.queryPreview || ''),
      skippedUnchanged: Boolean(hit.skippedUnchanged),
      activated: Array.isArray(hit.activated) ? hit.activated : [],
      revivedIds: Array.isArray(hit.revivedIds) ? hit.revivedIds : [],
      excluded: Array.isArray(hit.excluded) ? hit.excluded : [],
    };
  } catch {
    return null;
  }
}

/**
 * Reads the exact last rendered Markdown payload injected by the lifecycle hook
 * (SessionStart / PreInvocation / UserPromptSubmit) for transparent user inspection.
 */
export function getLastHookContextSnapshot(locksDir = '', sessionUid = '', projectKey = '') {
  try {
    const dir = locksDir || path.join((process.env.CROSSMEM_HOME || '').trim() || path.join(os.homedir(), '.crossmem'), 'locks');
    const sp = path.join(dir, 'hook-last-context.json');
    if (!fs.existsSync(sp)) return null;
    const obj = JSON.parse(fs.readFileSync(sp, 'utf8') || '{}');
    if (!obj || typeof obj !== 'object') return null;
    const hit = (sessionUid && obj[sessionUid]) || (projectKey && obj[projectKey]) || obj._latest || null;
    if (!hit || !hit.rendered) return null;
    return {
      ts: Number(hit.ts || 0),
      lastCheckedTs: Number(hit.lastCheckedTs || hit.ts || 0),
      event: String(hit.event || ''),
      projectKey: String(hit.projectKey || ''),
      sessionUid: String(hit.sessionUid || ''),
      queryPreview: String(hit.queryPreview || ''),
      skippedUnchanged: Boolean(hit.skippedUnchanged),
      approxTokens: Number(hit.approxTokens || 0),
      p1: Number(hit.p1 || 0),
      p2: Number(hit.p2 || 0),
      p3: Number(hit.p3 || 0),
      revived: Number(hit.revived || 0),
      activated: Array.isArray(hit.activated) ? hit.activated : [],
      revivedIds: Array.isArray(hit.revivedIds) ? hit.revivedIds : [],
      excluded: Array.isArray(hit.excluded) ? hit.excluded : [],
      rendered: String(hit.rendered || ''),
    };
  } catch {
    return null;
  }
}
