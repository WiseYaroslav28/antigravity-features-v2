import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const KNOWN_CHRONICLE_SOURCES = Object.freeze(['agy', 'codex', 'claude']);

export const DEFAULT_CONFIG = Object.freeze({
  schemaVersion: 1,
  enabledSources: ['agy', 'codex', 'claude'],
  strictWorkspace: true,
  showcasePreset: 'balanced', // compact | balanced | deep
  planes: {
    plane1MaxSteps: 3,
    plane2MaxSteps: 8,
    plane3MaxSteps: 15,
    indirectHighlightSteps: 2,
    completedQuarantineSteps: 10,
    activeDensityWindow: 10,
    totalWeightWindow: 100,
    parallelChatHours: 24,
  },
  chronicle: {
    provider: 'off', // off | byok-gemini | openai-compat | anthropic | openrouter | ollama | native-light
    activeConnectionId: '', // optional named connection id from providers.json
    model: '',
    liveModel: '',       // optional override for interactive Smart Compact
    backgroundModel: '', // optional override for async 2-phase Chronicle crystallizer
    visionModel: '',     // optional override for multimodal image description
    recordEnabled: true, // independent toggle: auto-record Chronicle cards in background
    injectMode: 'on_demand', // 'on_demand' | 'session_start' | 'every_turn'
    twoPhase: true,      // M05 v1.29/v1.30 2-phase Decomposer -> isolated L3 Packer
    radarEnabled: true,
    decisionGate: true, // 0-output-token gemini-decision-1 gate before crystallizer
    radarRotateSteps: 15,
    autoIndexMediaText: true,
    autoEnrichMedia: true,
    defaultScope: 'project',               // 'project' | 'chat'
    includeExternalSources: true,          // cross-IDE project memory toggle (ignored in 'chat' scope)
    externalSources: null,                 // null = all non-host IDEs enabled; or array of preferred IDEs
    projectPolicies: {},                   // { [projectKey]: { includeExternal?: boolean, disabledSources?: string[], externalSources?: string[], defaultScope?: 'project'|'chat' } }
    sessionScopes: {},                     // { [sessionUid]: 'project' | 'chat' }
  },
  search: {
    defaultLimit: 8,
    minScore: 0.12,
    recencyHalfLifeDays: 30,
    includeSubagents: false,
  },
  isolatedProjects: [], // project_key values never exposed in scope="all"
  linkedProjects: {},   // { [project_key]: [other_project_key, ...] }
  excludePaths: [],     // glob-like path substrings skipped during indexing
  customPaths: {
    agyBrainDir: '',
    agySummariesDb: '',
    codexHome: '',
    claudeConfigDir: '',
  },
});

export function getCrossmemHome() {
  const override = (process.env.CROSSMEM_HOME || '').trim();
  return override ? path.resolve(override) : path.join(os.homedir(), '.crossmem');
}

export function getPaths() {
  const home = getCrossmemHome();
  return {
    home,
    dbPath: path.join(home, 'memory.db'),
    configPath: path.join(home, 'config.json'),
    providersPath: path.join(home, 'providers.json'),
    locksDir: path.join(home, 'locks'),
    exportsDir: path.join(home, 'exports'),
    vectorRuntimeDir: path.join(home, 'vector-runtime'),
  };
}

export function ensureCrossmemDirs() {
  const p = getPaths();
  fs.mkdirSync(p.home, { recursive: true });
  fs.mkdirSync(p.locksDir, { recursive: true });
  fs.mkdirSync(p.exportsDir, { recursive: true });
  return p;
}

function deepMerge(base, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return structuredClone(base);
  const out = structuredClone(base);
  for (const [k, v] of Object.entries(patch)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) {
      out[k] = deepMerge(out[k], v);
    } else if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export function loadConfig() {
  const { configPath } = ensureCrossmemDirs();
  if (!fs.existsSync(configPath)) {
    return structuredClone(DEFAULT_CONFIG);
  }
  try {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    return deepMerge(DEFAULT_CONFIG, raw);
  } catch {
    return structuredClone(DEFAULT_CONFIG);
  }
}

export function saveConfig(cfg) {
  const { configPath } = ensureCrossmemDirs();
  const merged = deepMerge(DEFAULT_CONFIG, cfg);
  const tmp = `${configPath}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(merged, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, configPath);
  return merged;
}

function inferHostSourceFromSession(sessionUid, explicitHost) {
  const exp = String(explicitHost || '').trim().toLowerCase();
  if (KNOWN_CHRONICLE_SOURCES.includes(exp)) return exp;
  const su = String(sessionUid || '').trim().toLowerCase();
  const idx = su.indexOf(':');
  if (idx > 0) {
    const pref = su.slice(0, idx);
    if (KNOWN_CHRONICLE_SOURCES.includes(pref)) return pref;
  }
  return 'agy';
}

const FORBIDDEN_MAP_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
function isSafeMapKey(k) {
  return typeof k === 'string' && k.length > 0 && k.length <= 200 && !FORBIDDEN_MAP_KEYS.has(k);
}
function ownGet(obj, key) {
  return (obj && typeof obj === 'object' && isSafeMapKey(key) && Object.prototype.hasOwnProperty.call(obj, key))
    ? obj[key]
    : undefined;
}

/**
 * Check whether an IDE source (`agy`/`codex`/`claude`) was explicitly disabled for a project.
 */
export function isSourceDisabledForProject(cfg, projectKey, source) {
  const src = String(source || '').trim().toLowerCase();
  if (!KNOWN_CHRONICLE_SOURCES.includes(src)) return false;
  const ch = (cfg && typeof cfg === 'object' && cfg.chronicle && typeof cfg.chronicle === 'object') ? cfg.chronicle : {};
  const projPol = ownGet(ch.projectPolicies, String(projectKey || '').trim());
  if (projPol && typeof projPol === 'object') {
    if (Array.isArray(projPol.disabledSources) && projPol.disabledSources.includes(src)) return true;
  }
  return false;
}

/**
 * Single source of truth resolving effective Chronicle memory scope & external IDE sources
 * for a given `(projectKey, sessionUid, hostSource)`.
 * - `scope === 'chat'`: strictly isolates to `sessionUid` (no sibling chats, no external IDEs).
 * - `scope === 'project'`: includes sibling project chats, plus enabled external IDEs when `includeExternal === true`.
 * Uses canonical `disabledSources` when present so disabling e.g. `claude` in AntiGravity
 * never silently drops `agy` when resolved from Codex/Claude or AGY's background watcher!
 */
export function resolveChronicleMemoryPolicy(cfg, opts = {}) {
  const ch = (cfg && typeof cfg === 'object' && cfg.chronicle && typeof cfg.chronicle === 'object') ? cfg.chronicle : {};
  const projectKey = String(opts.projectKey || opts.workspace || '').trim();
  const sessionUid = String(opts.sessionUid || '').trim();
  const hostSource = inferHostSourceFromSession(sessionUid, opts.hostSource);
  const availableExternalSources = KNOWN_CHRONICLE_SOURCES.filter((s) => s !== hostSource);

  const sessionScopes = (ch.sessionScopes && typeof ch.sessionScopes === 'object' && !Array.isArray(ch.sessionScopes))
    ? ch.sessionScopes : {};
  const projectPolicies = (ch.projectPolicies && typeof ch.projectPolicies === 'object' && !Array.isArray(ch.projectPolicies))
    ? ch.projectPolicies : {};
  const rawProjPol = ownGet(projectPolicies, projectKey);
  const projPol = (rawProjPol && typeof rawProjPol === 'object') ? rawProjPol : {};

  const normScope = (v) => (v === 'chat' || v === 'session' ? 'chat' : (v === 'project' ? 'project' : ''));
  const storedSessionScope = sessionUid ? normScope(ownGet(sessionScopes, sessionUid)) : '';
  const explicitScope = opts.forceScope ? normScope(opts.forceScope) : (normScope(opts.scope) === 'chat' ? 'chat' : '');
  const requestedScope = explicitScope
    || storedSessionScope
    || normScope(opts.scope)
    || normScope(projPol.defaultScope)
    || normScope(ch.defaultScope)
    || 'project';
  const hasRealSession = Boolean(sessionUid && !sessionUid.startsWith('agy:hook-') && !sessionUid.startsWith('preview:'));
  const isChatIsolated = Boolean(requestedScope === 'chat' && hasRealSession);
  const scope = isChatIsolated ? 'chat' : 'project';

  let configuredExternalSources;
  if (Array.isArray(opts.externalSources)) {
    configuredExternalSources = [...new Set(
      opts.externalSources.map((s) => String(s || '').trim().toLowerCase()).filter((s) => availableExternalSources.includes(s))
    )];
  } else if (Array.isArray(projPol.disabledSources)) {
    const disSet = new Set(projPol.disabledSources.map((s) => String(s || '').trim().toLowerCase()));
    configuredExternalSources = availableExternalSources.filter((s) => !disSet.has(s));
  } else if (Array.isArray(projPol.externalSources) && (!projPol.policyHost || projPol.policyHost === hostSource)) {
    configuredExternalSources = [...new Set(
      projPol.externalSources.map((s) => String(s || '').trim().toLowerCase()).filter((s) => availableExternalSources.includes(s))
    )];
  } else if (Array.isArray(ch.externalSources)) {
    configuredExternalSources = [...new Set(
      ch.externalSources.map((s) => String(s || '').trim().toLowerCase()).filter((s) => availableExternalSources.includes(s))
    )];
  } else {
    configuredExternalSources = [...availableExternalSources];
  }

  const configuredIncludeExternal = typeof opts.includeExternal === 'boolean'
    ? opts.includeExternal
    : (typeof projPol.includeExternal === 'boolean'
      ? projPol.includeExternal
      : (ch.includeExternalSources !== false));

  const effectiveExternalSources = (isChatIsolated || !configuredIncludeExternal) ? [] : configuredExternalSources;
  const includeExternal = !isChatIsolated && configuredIncludeExternal && effectiveExternalSources.length > 0;
  const allowedSources = [hostSource, ...effectiveExternalSources];

  return {
    scope,
    requestedScope,
    isChatIsolated,
    hasSession: hasRealSession,
    projectKey,
    sessionUid: hasRealSession ? sessionUid : '',
    hostSource,
    availableExternalSources,
    configuredIncludeExternal,
    configuredExternalSources,
    includeExternal,
    externalSources: effectiveExternalSources,
    allowedSources,
    disabledSources: KNOWN_CHRONICLE_SOURCES.filter((s) => !allowedSources.includes(s)),
    allSourcesEnabled: !isChatIsolated && allowedSources.length === KNOWN_CHRONICLE_SOURCES.length,
  };
}

/**
 * Persist quick Chronicle scope (`project` | `chat` per session) and/or external IDE source filters (per project).
 */
export function setChronicleMemoryPolicy(patch = {}, opts = {}) {
  if (!patch || typeof patch !== 'object') return { ok: false, error: 'Invalid policy patch.' };
  const hasScopePatch = patch.scope === 'chat' || patch.scope === 'project' || patch.scope === 'session';
  const hasExtPatch = typeof patch.includeExternal === 'boolean' || Array.isArray(patch.externalSources);
  if (!hasScopePatch && !hasExtPatch) {
    return { ok: false, error: 'At least one of scope, includeExternal, or externalSources is required.' };
  }

  const cfg = opts.cfg ? structuredClone(opts.cfg) : loadConfig();
  cfg.chronicle = (cfg.chronicle && typeof cfg.chronicle === 'object') ? cfg.chronicle : {};
  cfg.chronicle.projectPolicies = (cfg.chronicle.projectPolicies && typeof cfg.chronicle.projectPolicies === 'object' && !Array.isArray(cfg.chronicle.projectPolicies))
    ? { ...cfg.chronicle.projectPolicies } : {};
  cfg.chronicle.sessionScopes = (cfg.chronicle.sessionScopes && typeof cfg.chronicle.sessionScopes === 'object' && !Array.isArray(cfg.chronicle.sessionScopes))
    ? { ...cfg.chronicle.sessionScopes } : {};

  const rawPk = String(patch.projectKey || '').trim();
  const projectKey = isSafeMapKey(rawPk) ? rawPk : '';
  const rawSu = String(patch.sessionUid || '').trim();
  const sessionUid = isSafeMapKey(rawSu) ? rawSu : '';
  const hostSource = inferHostSourceFromSession(sessionUid, patch.hostSource);
  const availExt = KNOWN_CHRONICLE_SOURCES.filter((s) => s !== hostSource);
  const hasRealSession = Boolean(sessionUid && !sessionUid.startsWith('agy:hook-') && !sessionUid.startsWith('preview:'));

  if (hasScopePatch) {
    const normScope = patch.scope === 'session' ? 'chat' : patch.scope;
    if (hasRealSession) {
      // Delete before set to refresh insertion order (LRU behavior on eviction)
      delete cfg.chronicle.sessionScopes[sessionUid];
      if (normScope === 'chat') {
        cfg.chronicle.sessionScopes[sessionUid] = 'chat';
      } else {
        const projDef = projectKey ? ownGet(cfg.chronicle.projectPolicies, projectKey)?.defaultScope : '';
        if (projDef === 'chat' || cfg.chronicle.defaultScope === 'chat') {
          cfg.chronicle.sessionScopes[sessionUid] = 'project';
        }
      }
      const sKeys = Object.keys(cfg.chronicle.sessionScopes);
      if (sKeys.length > 400) {
        for (const k of sKeys.slice(0, sKeys.length - 400)) delete cfg.chronicle.sessionScopes[k];
      }
    } else if (projectKey && projectKey !== 'all') {
      const curP = { ...(ownGet(cfg.chronicle.projectPolicies, projectKey) || {}) };
      curP.defaultScope = normScope;
      delete cfg.chronicle.projectPolicies[projectKey];
      cfg.chronicle.projectPolicies[projectKey] = curP;
    } else {
      cfg.chronicle.defaultScope = normScope;
    }
  }

  if (hasExtPatch) {
    const target = (projectKey && projectKey !== 'all')
      ? { ...(ownGet(cfg.chronicle.projectPolicies, projectKey) || {}) }
      : null;
    const prevResolved = resolveChronicleMemoryPolicy(cfg, { projectKey, hostSource });
    let nextList = Array.isArray(patch.externalSources)
      ? [...new Set(patch.externalSources.map((s) => String(s || '').trim().toLowerCase()).filter((s) => availExt.includes(s)))]
      : [...prevResolved.configuredExternalSources];
    let nextInc = typeof patch.includeExternal === 'boolean'
      ? patch.includeExternal
      : prevResolved.configuredIncludeExternal;
    // Re-enabling master toggle when all external chips were unchecked -> restore all available external sources
    if (patch.includeExternal === true && !Array.isArray(patch.externalSources) && nextList.length === 0) {
      nextList = [...availExt];
    }
    // Selecting at least one external chip implicitly turns master toggle on unless caller explicitly sent false
    if (Array.isArray(patch.externalSources) && patch.includeExternal === undefined) {
      nextInc = nextList.length > 0;
    }
    const nextDisabled = nextInc
      ? availExt.filter((s) => !nextList.includes(s))
      : [...availExt];
    if (target) {
      target.includeExternal = nextInc;
      target.policyHost = hostSource;
      target.externalSources = nextList;
      target.disabledSources = nextDisabled;
      delete cfg.chronicle.projectPolicies[projectKey];
      cfg.chronicle.projectPolicies[projectKey] = target;
      const pKeys = Object.keys(cfg.chronicle.projectPolicies);
      if (pKeys.length > 200) {
        for (const k of pKeys.slice(0, pKeys.length - 200)) delete cfg.chronicle.projectPolicies[k];
      }
    } else {
      cfg.chronicle.includeExternalSources = nextInc;
      cfg.chronicle.externalSources = nextList.length === availExt.length ? null : nextList;
    }
  }

  const saved = opts.persist === false ? cfg : saveConfig(cfg);
  const policy = resolveChronicleMemoryPolicy(saved, { projectKey, sessionUid, hostSource });
  return { ok: true, policy, config: saved };
}

export function loadProvidersSafe() {
  const { providersPath } = ensureCrossmemDirs();
  if (!fs.existsSync(providersPath)) return { geminiKeys: [], rotation: 'failover', softRpdLimit: 9500 };
  try {
    return JSON.parse(fs.readFileSync(providersPath, 'utf8'));
  } catch {
    return { geminiKeys: [], rotation: 'failover', softRpdLimit: 9500 };
  }
}

export function saveProviders(data) {
  const { providersPath } = ensureCrossmemDirs();
  const tmp = `${providersPath}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmp, providersPath);
  try { fs.chmodSync(providersPath, 0o600); } catch {}
}

/**
 * Resolve real desktop & CLI data locations across Windows (incl. MSIX Store apps),
 * macOS, and Linux, always honoring CODEX_HOME and CLAUDE_CONFIG_DIR first.
 */
export function discoverSourceLocations(cfg = loadConfig()) {
  const home = os.homedir();
  const cp = cfg.customPaths || {};

  const agyBase = path.join(home, '.gemini', 'antigravity');
  const agyBrainDir = cp.agyBrainDir || path.join(agyBase, 'brain');
  const agySummariesDb = cp.agySummariesDb || path.join(agyBase, 'conversation_summaries.db');
  const agyModernMcp = path.join(home, '.gemini', 'config', 'mcp_config.json');
  const agyLegacyMcp = path.join(agyBase, 'mcp_config.json');
  const agyMcpConfig = (fs.existsSync(agyModernMcp) || fs.existsSync(path.dirname(agyModernMcp)))
    ? agyModernMcp
    : agyLegacyMcp;

  const codexHome = cp.codexHome
    || (process.env.CODEX_HOME || '').trim()
    || path.join(home, '.codex');
  const codexSessionsDir = path.join(codexHome, 'sessions');
  const codexSessionIndex = path.join(codexHome, 'session_index.jsonl');
  const codexConfigToml = path.join(codexHome, 'config.toml');

  const claudeConfigDir = cp.claudeConfigDir
    || (process.env.CLAUDE_CONFIG_DIR || '').trim()
    || path.join(home, '.claude');
  const claudeProjectsDir = path.join(claudeConfigDir, 'projects');

  const claudeDesktopConfigCandidates = [];
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');
    const localAppData = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
    claudeDesktopConfigCandidates.push(path.join(appData, 'Claude', 'claude_desktop_config.json'));
    const pkgDir = path.join(localAppData, 'Packages');
    if (fs.existsSync(pkgDir)) {
      try {
        for (const ent of fs.readdirSync(pkgDir, { withFileTypes: true })) {
          if (ent.isDirectory() && ent.name.startsWith('Claude_')) {
            claudeDesktopConfigCandidates.push(
              path.join(pkgDir, ent.name, 'LocalCache', 'Roaming', 'Claude', 'claude_desktop_config.json')
            );
          }
        }
      } catch {}
    }
  } else if (process.platform === 'darwin') {
    claudeDesktopConfigCandidates.push(
      path.join(home, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json')
    );
  } else {
    claudeDesktopConfigCandidates.push(path.join(home, '.config', 'Claude', 'claude_desktop_config.json'));
  }

  return {
    agy: {
      brainDir: agyBrainDir,
      summariesDb: agySummariesDb,
      mcpConfig: agyMcpConfig,
      exists: fs.existsSync(agyBrainDir),
    },
    codex: {
      home: codexHome,
      sessionsDir: codexSessionsDir,
      sessionIndex: codexSessionIndex,
      configToml: codexConfigToml,
      exists: fs.existsSync(codexSessionsDir) || fs.existsSync(codexConfigToml),
    },
    claude: {
      configDir: claudeConfigDir,
      projectsDir: claudeProjectsDir,
      projectsExist: fs.existsSync(claudeProjectsDir),
      desktopConfigCandidates: claudeDesktopConfigCandidates,
      desktopConfig: claudeDesktopConfigCandidates.find((p) => fs.existsSync(p))
        || claudeDesktopConfigCandidates.find((p) => fs.existsSync(path.dirname(p)))
        || claudeDesktopConfigCandidates[0]
        || '',
      desktopInstalled: claudeDesktopConfigCandidates.some((p) => fs.existsSync(path.dirname(p))),
    },
  };
}

export function isPathExcluded(targetPath, cfg) {
  if (!targetPath) return false;
  const norm = String(targetPath).replace(/\\/g, '/').toLowerCase();
  const list = Array.isArray(cfg?.excludePaths) ? cfg.excludePaths : [];
  for (const pat of list) {
    const clean = String(pat || '').trim().replace(/\\/g, '/').toLowerCase();
    if (clean && norm.includes(clean)) return true;
  }
  return false;
}
