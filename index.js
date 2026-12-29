import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import CDP from 'chrome-remote-interface';
import fs from "fs";
import path from "path";
import http from "http";
import https from "https";
import os from "os";
import { fileURLToPath, pathToFileURL } from 'url';
import { createRequire } from 'module';
import { execFile, execFileSync, execSync, spawn } from 'child_process';
import crypto from "crypto";
import { startBackupLoop, runBackupCycle } from "./backup_manager.js";
import {
  getByokStatus,
  addByokKey,
  removeByokKey,
  toggleByokKey,
  updateByokConfig,
  callGeminiDecisions,
  rerankSearchResultsWithGemini
} from "./byok_decisions.js";
import {
  loadModulesRegistry,
  resolveCrossmemRoot,
  connectAgyMemory,
  watchAgyContext,
  watchAgyStatus,
  getCrossmemDetailedStatus,
  ensureCrossmemWebUi,
  runCrossmemDesktopSetup,
  createCrossmemCodexShortcut,
  runSmartCompactPlan,
  runSmartCompactStream,
  runSmartCompactCompile,
  runSmartCompactEnrichMedia,
  runSmartCompactEnrichBatch,
  getCrossmemUsageReport,
  setCrossmemModel,
  getCrossmemHudStatus,
  toggleCrossmemHud,
  getCrossmemChronicle,
  runCrossmemChronicleAction,
  runCrossmemChronicleExtract,
  saveCrossmemChroniclePolicy,
  getCrossmemProviderSettings,
  saveCrossmemProviderSettings,
  applyCrossmemProfileToAll,
  testCrossmemProviderConnection,
  listCrossmemOllamaModels,
  assignCrossmemSessionProject,
  previewCrossmemBranchMerge,
  mergeCrossmemBranchToProject,
  linkCrossmemProjects,
  migrateCrossmemChatToProject,
  saveCrossmemNamedConnection,
  deleteCrossmemNamedConnection,
  discoverCrossmemModels,
  setCrossmemProjectMemoryMaster,
  scanCrossmemHistorySync,
  getCrossmemHistorySyncStatus,
  startCrossmemHistorySync,
  pauseCrossmemHistorySync,
  cancelCrossmemHistorySync,
  applyCrossmemHistorySync,
  getCrossmemChroniclePreview,
  getCrossmemCliStatus,
  getCrossmemChronicleWatcherState,
  getDiskCrossmemVersion,
  startCrossmemChronicleWatcher,
  stopCrossmemChronicleWatcher,
  startCrossmemHotCliBroker,
  syncCrossmemFromRelease,
  autoHealBundledCrossmemMcpOnce,
  runSmartCompactSaveHandoff,
  ensureCrossmemCoreDaemon,
  startCrossmemCoreDaemonLease,
  stopCrossmemCoreDaemonLease,
  getCrossmemCoreDaemonInfo,
  getCrossmemBookmarks,
  getCrossmemUiPort,
  mirrorBookmarksStoreToCrossmem
} from "./crossmem_bridge.js";
import {
  getCandidateUserPortSets,
  isForeignOwnerId,
  resolveActiveAgyDaemonPort,
  resolveUserPorts,
  writeActiveUserPortsLock,
} from "./user_ports.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOCALIZATION_FILE = path.join(__dirname, "localization_injected.js");
const LOCALES_DIR = path.join(__dirname, "locales");
const LOCALE_PACKS_DIR = path.join(LOCALES_DIR, "packs");
const VERSION_FILE = path.join(__dirname, "version.json");
const PACKAGE_FILE = path.join(__dirname, "package.json");
const LOG_FILE = path.join(__dirname, "features_v2.log");
const GEOMETRY_FILE = path.join(__dirname, "backups", "window-geometry.json");
const ANTIGRAVITY_BRAIN_DIR = path.join(os.homedir(), ".gemini", "antigravity", "brain");
const ANTIGRAVITY_SUMMARIES_DB = path.join(os.homedir(), ".gemini", "antigravity", "conversation_summaries.db");
const MEMORY_GRAPH_DB = path.join(__dirname, "backups", "memory-graph.db");
const MEMORY_VECTOR_RUNTIME_DIR = path.join(__dirname, "backups", "vector-runtime");
const MEMORY_VECTORS_DB = path.join(__dirname, "backups", "memory-vectors.db");
const BYOK_SECRETS_FILE = path.join(__dirname, "backups", "byok-secrets.json");
const BYOK_USAGE_FILE = path.join(__dirname, "backups", "byok-usage.json");
const QUOTA_CACHE_FILE = path.join(__dirname, "backups", "quota-usage.json");
const QUOTA_POLL_INTERVAL_MS = 180000;
const QUOTA_SERVER_COOLDOWN_MS = 60000;
const QUOTA_CMD_TIMEOUT_MS = 20000;
const QUOTA_DISK_CACHE_MAX_AGE_MS = 15 * 60 * 1000;
const QUOTA_BACKOFF_STEPS_MS = [60000, 120000, 240000, 480000];
const ANTIGRAVITY_GLOBAL_SKILL_DIR = path.join(os.homedir(), ".gemini", "config", "skills", "antigravity-memory");
const LOCAL_MEMORY_SKILL_FILE = path.join(__dirname, "skills", "antigravity-memory", "SKILL.md");
const LOCAL_MEMORY_REF_FILE = path.join(__dirname, "skills", "antigravity-memory", "references", "retrieval-strategies.md");
const ANTIGRAVITY_DECISIONS_SKILL_DIR = path.join(os.homedir(), ".gemini", "config", "skills", "antigravity-decisions");
const LOCAL_DECISIONS_SKILL_FILE = path.join(__dirname, "skills", "antigravity-decisions", "SKILL.md");
const LOCAL_DECISIONS_REF_FILE = path.join(__dirname, "skills", "antigravity-decisions", "references", "schemas-and-patterns.md");
const ALLOWED_EXTERNAL_LOCALES = new Set(["zh-CN", "zh-TW", "es", "pt-BR", "ja", "ko", "de", "fr", "uk", "tr"]);
const ALLOWED_PACK_LOCALES = new Set(["ru", "zh-CN", "zh-TW", "es", "pt-BR", "ja", "ko", "de", "fr", "uk", "tr"]);
let cachedCrossmemUiI18n = null;
async function loadCrossmemUiI18n() {
  if (cachedCrossmemUiI18n) return cachedCrossmemUiI18n;
  try {
    const loc = resolveCrossmemRoot(__dirname);
    const modPath = loc?.root ? path.join(loc.root, 'src', 'ui_i18n.js') : '';
    if (modPath && fs.existsSync(modPath)) {
      const mod = await import(pathToFileURL(modPath).href);
      if (typeof mod?.uiT === 'function' && typeof mod?.resolveUiLang === 'function') {
        cachedCrossmemUiI18n = mod;
        return mod;
      }
    }
  } catch (e) {}
  return null;
}
async function translateCrossmemUi(lang, key, vars, fallback) {
  const mod = await loadCrossmemUiI18n();
  if (mod) {
    const out = mod.uiT(lang, key, vars);
    if (out && out !== key) return out;
  }
  let s = String(fallback || key || '');
  if (vars && typeof vars === 'object') {
    for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v ?? ''));
  }
  return s;
}
const UUID_V4_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const CLI_ARGS = process.argv.slice(2);
function readCliArgValue(flag) {
  const idx = CLI_ARGS.indexOf(flag);
  if (idx >= 0 && CLI_ARGS[idx + 1] && !CLI_ARGS[idx + 1].startsWith('--')) return CLI_ARGS[idx + 1];
  const eq = CLI_ARGS.find((a) => a.startsWith(`${flag}=`));
  return eq ? eq.slice(flag.length + 1) : '';
}
const IS_HTTP_DAEMON = (
  CLI_ARGS.includes('--http-daemon') ||
  process.env.AGY_HTTP_DAEMON === '1' ||
  process.env.VITC_STANDALONE_DAEMON === '1'
);
const IS_TEST_MINIMAL = CLI_ARGS.includes('--test-minimal') || process.env.AGY_TEST_MINIMAL === '1';
const WATCH_PID = Math.max(0, parseInt(readCliArgValue('--watch-pid') || process.env.AGY_WATCH_PID || '0', 10) || 0);
const watchedParentPids = new Set(WATCH_PID > 0 ? [WATCH_PID] : []);
const USER_PORTS = resolveUserPorts();
const CURRENT_OWNER_ID = USER_PORTS.ownerId;
const EXPLICIT_CONTROL_PORT = parseInt(readCliArgValue('--port') || process.env.AGY_CONTROL_PORT || '0', 10) || 0;
const CONTROL_PORT_CANDIDATES = EXPLICIT_CONTROL_PORT > 0
  ? [Math.max(1024, Math.min(65535, EXPLICIT_CONTROL_PORT))]
  : [...new Set([resolveActiveAgyDaemonPort(), ...getCandidateUserPortSets({}, 8).map((c) => c.agyPort)])];
let __controlPortCandidateIdx = 0;
let CONTROL_PORT = CONTROL_PORT_CANDIDATES[0] || 39228;
let legacyCompatServer = null;
const HOT_HANDOFF_NOTICE_FILE = path.join(__dirname, "backups", "hot-handoff-notice.json");
const DAEMON_BOOT_AT = Date.now();

const BACKEND_API_VERSION = 29; // Bump whenever index.js adds/changes HTTP routes or JSON fields consumed by the UI (must match version.json backendApiVersion!)
const BOOT_CROSSMEM_VERSION = getDiskCrossmemVersion(__dirname);
let bootLocalVersion = "";
try { bootLocalVersion = String(JSON.parse(fs.readFileSync(VERSION_FILE, "utf8"))?.version || ""); } catch {}
let backendRestartPending = false;
let __handoffInFlight = false;
let __handoffDeferredTimer = null;
let __handedOffToDaemon = false;
let __primaryLoopsStarted = false;
const __primaryTimers = [];
let __daemonWatchdogTimer = null;
let __secondaryFailoverTimer = null;

let __wrappedModulePromise = null;
function resolveCrossmemWrappedFiles() {
  const roots = [];
  try {
    const found = resolveCrossmemRoot(__dirname);
    if (found && found.root) roots.push(found.root);
  } catch {}
  roots.push(path.join(os.homedir(), '.crossmem', 'app'));
  for (const r of roots) {
    const jsPath = path.join(r, 'src', 'wrapped.js');
    const htmlPath = path.join(r, 'src', 'wrapped_ui.html');
    if (fs.existsSync(jsPath)) {
      return { jsPath, htmlPath: fs.existsSync(htmlPath) ? htmlPath : '' };
    }
  }
  return null;
}

function loadWrappedModule() {
  if (!__wrappedModulePromise) {
    const cm = resolveCrossmemWrappedFiles();
    __wrappedModulePromise = cm
      ? import(pathToFileURL(cm.jsPath).href).catch(() => import('./wrapped_stats.js'))
      : import('./wrapped_stats.js');
  }
  return __wrappedModulePromise;
}

const GITHUB_REPO = "WiseYaroslav28/antigravity-features-v2";
const GITHUB_BRANCH = "main";
const GITHUB_RAW_BASE = `https://raw.githubusercontent.com/${GITHUB_REPO}/${GITHUB_BRANCH}`;
const GITHUB_RELEASE_DOWNLOAD_BASE = `https://github.com/${GITHUB_REPO}/releases/download`;

const username = process.env.USERNAME || process.env.USER || path.basename(os.homedir());
const isMac = process.platform === 'darwin';
const isLinux = process.platform === 'linux';
const isWin = process.platform === 'win32';
const APP_DIR_CACHE_FILE = path.join(__dirname, "backups", "app-dir.json");

function resolveMacAppBundle() {
  if (process.env.AG_APP_BUNDLE && fs.existsSync(process.env.AG_APP_BUNDLE)) {
    return path.resolve(process.env.AG_APP_BUNDLE);
  }
  const candidates = [
    '/Applications/Antigravity.app',
    '/Applications/Antigravity IDE.app',
    path.join(os.homedir(), 'Applications', 'Antigravity.app'),
    path.join(os.homedir(), 'Applications', 'Antigravity IDE.app')
  ];
  return candidates.find(p => fs.existsSync(p)) || '/Applications/Antigravity.app';
}

function normalizeLinuxAppDir(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') return null;
  try {
    let p = path.resolve(rawPath.trim().replace(/^['"]|['"]$/g, ''));
    if (!fs.existsSync(p)) return null;
    try { p = fs.realpathSync(p); } catch (e) {}
    if (fs.statSync(p).isFile()) {
      if (path.basename(p) === 'app.asar') return path.dirname(path.dirname(p));
      const dir = path.dirname(p);
      if (fs.existsSync(path.join(dir, 'resources', 'app.asar'))) return dir;
      const parent = path.dirname(dir);
      if (fs.existsSync(path.join(parent, 'resources', 'app.asar'))) return parent;
      try {
        if (fs.statSync(p).size < 8192) {
          const m = fs.readFileSync(p, 'utf8').match(/(\/[^\s"'`]+\/(?:antigravity|Antigravity)[^\s"'`]*)/);
          if (m && m[1] && m[1] !== p) return normalizeLinuxAppDir(m[1]);
        }
      } catch (e) {}
      return null;
    }
    if (fs.existsSync(path.join(p, 'resources', 'app.asar'))) return p;
    if (path.basename(p) === 'resources' && fs.existsSync(path.join(p, 'app.asar'))) return path.dirname(p);
  } catch (e) {}
  return null;
}

function resolveLinuxAppDir() {
  for (const envVal of [process.env.AG_APP_DIR, process.env.AG_APP_BUNDLE]) {
    const hit = normalizeLinuxAppDir(envVal);
    if (hit) return hit;
  }
  try {
    if (fs.existsSync(APP_DIR_CACHE_FILE)) {
      const cached = JSON.parse(fs.readFileSync(APP_DIR_CACHE_FILE, 'utf8'));
      const hit = normalizeLinuxAppDir(cached && cached.appDir);
      if (hit) return hit;
    }
  } catch (e) {}
  for (const binName of ['antigravity', 'antigravity-ide', 'Antigravity']) {
    try {
      const found = execSync(`command -v ${binName} 2>/dev/null`, { encoding: 'utf8', shell: '/bin/sh' }).trim();
      const hit = normalizeLinuxAppDir(found);
      if (hit) return hit;
    } catch (e) {}
  }
  const home = os.homedir();
  const candidates = [
    '/usr/share/antigravity',
    '/usr/share/antigravity-ide',
    '/opt/antigravity',
    '/opt/Antigravity',
    '/opt/antigravity-ide',
    '/opt/google/antigravity',
    '/usr/lib/antigravity',
    '/usr/local/lib/antigravity',
    '/usr/local/share/antigravity',
    path.join(home, '.local', 'share', 'antigravity'),
    path.join(home, '.local', 'share', 'Antigravity'),
    path.join(home, '.local', 'share', 'antigravity-ide'),
    path.join(home, 'Applications', 'antigravity'),
    path.join(home, 'Applications', 'Antigravity'),
    path.join(home, 'antigravity'),
    path.join(home, 'Antigravity')
  ];
  for (const c of candidates) {
    const hit = normalizeLinuxAppDir(c);
    if (hit) return hit;
  }
  return '/usr/share/antigravity';
}

const APP_BUNDLE_PATH = isMac ? resolveMacAppBundle() : (isLinux ? resolveLinuxAppDir() : null);
const ASAR_PATH = isMac
  ? path.join(APP_BUNDLE_PATH, 'Contents', 'Resources', 'app.asar')
  : (isLinux
      ? path.join(APP_BUNDLE_PATH, 'resources', 'app.asar')
      : path.join('C:', 'Users', username, 'AppData', 'Local', 'Programs', 'Antigravity', 'resources', 'app.asar'));
const HASH_FILE = path.join(__dirname, "backups", "patch-hash.json");
const SETTINGS_FILE = path.join(__dirname, "backups", "settings.json");
const CROSSMEM_HOME_DIR = (process.env.CROSSMEM_HOME || "").trim()
  ? path.resolve(process.env.CROSSMEM_HOME.trim())
  : path.join(os.homedir(), ".crossmem");
const CROSSMEM_CONFIG_FILE = path.join(CROSSMEM_HOME_DIR, "config.json");
const CROSSMEM_DB_FILE = path.join(CROSSMEM_HOME_DIR, "memory.db");
const BOOKMARKS_FILE = path.join(__dirname, "backups", "bookmarks.json");

// Older, standalone AGY installations retain the original stores and indexes.
// Modern installations always go through CrossMem, even before its HTTP daemon is ready.
const sharedMemory = await connectAgyMemory(__dirname, { settingsFile: SETTINGS_FILE, bookmarksFile: BOOKMARKS_FILE });
if (sharedMemory) process.once('exit', () => { try { sharedMemory.close(); } catch {} });
// Only standalone / pre-shared-Core installations need AGY's old graph and
// vector engines. Keep these out of the normal import graph and out of status,
// diagnostics and MCP as long as the shared backend is authoritative.
const legacyGraph = sharedMemory ? null : await import('./memory_graph.js');
const legacyVectors = sharedMemory?.normalizeVectorProfile ? null : await import('./memory_vectors.js');
const normalizeVectorProfile = sharedMemory?.normalizeVectorProfile || legacyVectors.normalizeVectorProfile;
const searchSourceIds = sharedMemory?.sourceIds || ['agy', 'codex', 'claude'];
const graphSummary = () => sharedMemory ? sharedMemory.graphStats() : legacyGraph.getMemoryGraphStats(MEMORY_GRAPH_DB);


let _cachedSqliteCtor = undefined;
function getNodeSqliteCtor() {
  if (_cachedSqliteCtor !== undefined) return _cachedSqliteCtor;
  try {
    const req = createRequire(import.meta.url);
    const mod = req("node:sqlite");
    _cachedSqliteCtor = (mod && typeof mod.DatabaseSync === "function") ? mod.DatabaseSync : null;
  } catch (e) {
    _cachedSqliteCtor = null;
  }
  return _cachedSqliteCtor;
}

const AGY_SETTINGS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS settings (
  scope TEXT NOT NULL,
  key TEXT NOT NULL,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (scope, key)
);
CREATE INDEX IF NOT EXISTS idx_settings_scope ON settings(scope, updated_at DESC);
`;

function withCrossmemSettingsDb(fn, opts = {}) {
  const DatabaseSync = getNodeSqliteCtor();
  if (!DatabaseSync) return null;
  try {
    if (opts.requireExists && !fs.existsSync(CROSSMEM_DB_FILE)) return null;
    fs.mkdirSync(path.dirname(CROSSMEM_DB_FILE), { recursive: true });
    const db = new DatabaseSync(CROSSMEM_DB_FILE);
    try {
      try { db.exec("PRAGMA journal_mode = WAL;"); } catch (e) {}
      try { db.exec("PRAGMA synchronous = NORMAL;"); } catch (e) {}
      try { db.exec("PRAGMA busy_timeout = 5000;"); } catch (e) {}
      db.exec(AGY_SETTINGS_TABLE_SQL);
      return fn(db);
    } finally {
      try { db.close(); } catch (e) {}
    }
  } catch (e) {
    return null;
  }
}

function readCrossmemSettingsScope(scope) {
  return withCrossmemSettingsDb((db) => {
    const rows = db.prepare("SELECT key, value_json FROM settings WHERE scope = ?").all(scope);
    const out = {};
    for (const r of rows) {
      try { out[r.key] = JSON.parse(r.value_json); } catch (e) {}
    }
    return out;
  }, { requireExists: true });
}

function writeCrossmemSettingsBatch(entries) {
  if (!Array.isArray(entries) || entries.length === 0) return false;
  const res = withCrossmemSettingsDb((db) => {
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO settings(scope, key, value_json, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(scope, key) DO UPDATE SET
        value_json = excluded.value_json,
        updated_at = excluded.updated_at
    `);
    db.exec("BEGIN IMMEDIATE");
    try {
      for (const [scope, key, val] of entries) {
        if (!scope || !key || val === undefined) continue;
        stmt.run(scope, key, JSON.stringify(val), now);
      }
      db.exec("COMMIT");
      return true;
    } catch (e) {
      try { db.exec("ROLLBACK"); } catch (e2) {}
      return false;
    }
  });
  return res === true;
}

function normalizeEmbeddingProviderAgy(raw) {
  const s = String(raw || "onnx").trim().toLowerCase();
  return (s === "ollama" || s === "gemini") ? s : "onnx";
}

function normalizeRerankEngineAgy(raw) {
  const s = String(raw || "decision").trim().toLowerCase();
  return (s === "ollama" || s === "llm") ? s : "decision";
}

async function fetchCrossmemDaemonJson(reqPathWithQuery, opts = {}) {
  const timeoutMs = Number(opts.timeoutMs) || 8000;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(`http://127.0.0.1:${getCrossmemUiPort()}${reqPathWithQuery}`, {
      method: opts.method || "GET",
      headers: opts.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: ctrl.signal,
      cache: "no-store"
    });
    if (!resp.ok) return null;
    return await resp.json().catch(() => null);
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function readCrossmemGlobalSearchSync() {
  try {
    let raw = null;
    const dbGlobal = readCrossmemSettingsScope("global");
    if (dbGlobal && dbGlobal.crossmem_config && typeof dbGlobal.crossmem_config === "object") {
      raw = dbGlobal.crossmem_config;
    } else if (fs.existsSync(CROSSMEM_CONFIG_FILE)) {
      raw = JSON.parse(fs.readFileSync(CROSSMEM_CONFIG_FILE, "utf8"));
    }
    if (!raw || typeof raw !== "object") return null;
    const s = raw && typeof raw.search === "object" ? raw.search : null;
    const agyS = raw && raw.profiles && raw.profiles.agy && typeof raw.profiles.agy.search === "object"
      ? raw.profiles.agy.search
      : null;
    if (!s && !agyS) return null;
    const effPerIde = agyS || s || {};
    const effGlobal = s || {};
    return {
      smartSearch: effPerIde.smartSearch !== false,
      graphEnabled: effPerIde.graphEnabled !== false,
      vectorEnabled: effPerIde.vectorEnabled === true,
      vectorModel: normalizeVectorProfile(effGlobal.vectorModel),
      embeddingProvider: normalizeEmbeddingProviderAgy(effGlobal.embeddingProvider),
      ollamaEmbedModel: typeof effGlobal.ollamaEmbedModel === "string" && effGlobal.ollamaEmbedModel.trim() ? effGlobal.ollamaEmbedModel.trim().slice(0, 120) : "bge-m3",
      geminiEmbedModel: typeof effGlobal.geminiEmbedModel === "string" && effGlobal.geminiEmbedModel.trim() ? effGlobal.geminiEmbedModel.trim().slice(0, 120) : "gemini-embedding-001",
      decisionRerankEnabled: effPerIde.rerankEnabled === true,
      rerankEngine: normalizeRerankEngineAgy(effPerIde.rerankEngine),
      syncedAt: Math.max(Number(effGlobal.syncedAt) || 0, Number(agyS?.syncedAt) || 0)
    };
  } catch (e) {
    return null;
  }
}

function writeCrossmemGlobalSearchSync(tk, syncedAt) {
  if (!tk || typeof tk !== "object") return;
  try {
    fs.mkdirSync(path.dirname(CROSSMEM_CONFIG_FILE), { recursive: true });
    let cur = {};
    const dbGlobal = readCrossmemSettingsScope("global");
    if (dbGlobal && dbGlobal.crossmem_config && typeof dbGlobal.crossmem_config === "object") {
      cur = { ...dbGlobal.crossmem_config };
    } else if (fs.existsSync(CROSSMEM_CONFIG_FILE)) {
      cur = JSON.parse(fs.readFileSync(CROSSMEM_CONFIG_FILE, "utf8")) || {};
    }
    const ts = Number(syncedAt) || Date.now();
    const prevSearch = (cur.search && typeof cur.search === "object") ? cur.search : {};
    // Only GLOBAL physical embedding keys live in top-level `search` (shared across PC, no duplicate indexes).
    cur.search = {
      ...prevSearch,
      vectorModel: normalizeVectorProfile(tk.vectorModel),
      embeddingProvider: normalizeEmbeddingProviderAgy(tk.embeddingProvider),
      ollamaEmbedModel: typeof tk.ollamaEmbedModel === "string" && tk.ollamaEmbedModel.trim() ? tk.ollamaEmbedModel.trim().slice(0, 120) : "bge-m3",
      geminiEmbedModel: typeof tk.geminiEmbedModel === "string" && tk.geminiEmbedModel.trim() ? tk.geminiEmbedModel.trim().slice(0, 120) : "gemini-embedding-001",
      syncedAt: ts
    };
    // Per-IDE search toggles belong strictly to `profiles.agy.search` (never clobbering Codex, Claude, or OpenCode!).
    if (!cur.profiles || typeof cur.profiles !== "object") cur.profiles = {};
    if (!cur.profiles.agy || typeof cur.profiles.agy !== "object") cur.profiles.agy = {};
    const prevAgySearch = (cur.profiles.agy.search && typeof cur.profiles.agy.search === "object") ? cur.profiles.agy.search : {};
    cur.profiles.agy.search = {
      ...prevAgySearch,
      smartSearch: tk.smartSearch !== false,
      graphEnabled: tk.graphEnabled !== false,
      vectorEnabled: tk.vectorEnabled === true,
      rerankEnabled: tk.decisionRerankEnabled === true,
      rerankEngine: normalizeRerankEngineAgy(tk.rerankEngine),
      syncedAt: ts
    };
    if (tk.starPromptDone === true) {
      cur.ui = { ...(cur.ui || {}), starPromptDone: true };
      for (const k of Object.keys(cur.profiles)) {
        if (cur.profiles[k] && typeof cur.profiles[k] === "object") {
          cur.profiles[k].ui = { ...(cur.profiles[k].ui || {}), starPromptDone: true };
        }
      }
    }
    const syncBatch = [
      ["global", "crossmem_config", cur],
      ["global", "search", cur.search],
      ["ide:antigravity", "profile", cur.profiles.agy]
    ];
    if (tk.starPromptDone === true) {
      syncBatch.push(["global", "star_prompt_done", true]);
    }
    writeCrossmemSettingsBatch(syncBatch);
    const tmp = `${CROSSMEM_CONFIG_FILE}.agy-${process.pid}-${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(cur, null, 2) + "\n", "utf8");
    try { fs.renameSync(tmp, CROSSMEM_CONFIG_FILE); } catch (e) {
      fs.writeFileSync(CROSSMEM_CONFIG_FILE, JSON.stringify(cur, null, 2) + "\n", "utf8");
      try { fs.unlinkSync(tmp); } catch (e2) {}
    }
  } catch (e) {}
}
const UNINSTALL_LOCK_FILE = path.join(__dirname, "backups", "uninstalling.lock");

const VALID_UI_LANGS = new Set(["en", "ru", "zh-CN", "zh-TW", "es", "pt-BR", "ja", "ko", "de", "fr", "uk", "tr"]);
const DEFAULT_TOOLKIT_SETTINGS = {
  contextEnabled: true,
  contextShowMiniBar: true,
  contextAutoPopup: true,
  contextThreshold: 80,
  chatWidth: "default",
  panelTheme: "native",
  showSearchButton: true, showMemoryButton: true, showBookmarksButton: true, showContextButton: true,
  promptNavEnabled: true,
  quotaEnabled: true,
  hideUpgradeBanner: false,
  hideLangCapsule: true,
  domTranslationEnabled: true,
  smartSearch: true,
  graphEnabled: true,
  vectorEnabled: false,
  vectorModel: "gemma-2",
  embeddingProvider: "onnx",
  ollamaEmbedModel: "bge-m3",
  geminiEmbedModel: "gemini-embedding-001",
  decisionRerankEnabled: false,
  rerankEngine: "decision",
  projectMemoryEnabled: false,
  smartCompactEnabled: false,
  starPromptDone: false,
  firstSeenAt: 0
};

function sanitizeToolkitSettings(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const merged = { ...DEFAULT_TOOLKIT_SETTINGS, ...src };
  const thr = Number(merged.contextThreshold);
  const fsa = Number(merged.firstSeenAt);
  return {
    contextEnabled: merged.contextEnabled !== false,
    contextShowMiniBar: merged.contextShowMiniBar !== false,
    contextAutoPopup: merged.contextAutoPopup !== false,
    contextThreshold: Number.isFinite(thr) ? Math.min(95, Math.max(50, Math.round(thr))) : 80,
    chatWidth: ["default", "wide", "wider", "full"].includes(merged.chatWidth) ? merged.chatWidth : "default",
    panelTheme: merged.panelTheme === "crossmem" ? "crossmem" : "native",
    showSearchButton: merged.showSearchButton !== false,
    showMemoryButton: merged.showMemoryButton !== false,
    showBookmarksButton: merged.showBookmarksButton !== false,
    showContextButton: merged.showContextButton !== false,
    promptNavEnabled: merged.promptNavEnabled !== false,
    quotaEnabled: merged.quotaEnabled !== false,
    hideUpgradeBanner: merged.hideUpgradeBanner === true,
    hideLangCapsule: merged.hideLangCapsule === true,
    domTranslationEnabled: merged.domTranslationEnabled !== false,
    smartSearch: merged.smartSearch !== false,
    graphEnabled: merged.graphEnabled !== false,
    vectorEnabled: merged.vectorEnabled === true,
    vectorModel: normalizeVectorProfile(merged.vectorModel),
    embeddingProvider: normalizeEmbeddingProviderAgy(merged.embeddingProvider),
    ollamaEmbedModel: typeof merged.ollamaEmbedModel === "string" && merged.ollamaEmbedModel.trim() ? merged.ollamaEmbedModel.trim().slice(0, 120) : "bge-m3",
    geminiEmbedModel: typeof merged.geminiEmbedModel === "string" && merged.geminiEmbedModel.trim() ? merged.geminiEmbedModel.trim().slice(0, 120) : "gemini-embedding-001",
    decisionRerankEnabled: merged.decisionRerankEnabled === true,
    rerankEngine: normalizeRerankEngineAgy(merged.rerankEngine),
    projectMemoryEnabled: merged.projectMemoryEnabled === true,
    smartCompactEnabled: merged.smartCompactEnabled === true,
    modules: (merged.modules && typeof merged.modules === "object" && !Array.isArray(merged.modules))
      ? Object.fromEntries(Object.entries(merged.modules).filter(([k, v]) => typeof k === "string" && typeof v === "boolean"))
      : undefined,
    starPromptDone: merged.starPromptDone === true,
    firstSeenAt: Number.isFinite(fsa) && fsa > 0 ? Math.floor(fsa) : 0,
    lastSeenWhatsNewVer: typeof merged.lastSeenWhatsNewVer === "string" ? merged.lastSeenWhatsNewVer.trim().slice(0, 24) : "",
    lastSeenSpotlightId: typeof merged.lastSeenSpotlightId === "string" ? merged.lastSeenSpotlightId.trim().slice(0, 64) : ""
  };
}

function readSettingsFromCrossmemDb() {
  const dbGlobal = readCrossmemSettingsScope("global");
  const dbAgy = readCrossmemSettingsScope("ide:antigravity");
  const hasAgy = Boolean(dbAgy && (dbAgy.toolkitSettings || dbAgy.uiLang || dbAgy.preferredLocale || dbAgy.agySettingsMigrated));
  const globalStarDone = Boolean(dbGlobal && (dbGlobal.star_prompt_done === true || dbGlobal.crossmem_config?.ui?.starPromptDone === true));
  const hasGlobal = Boolean(dbGlobal && (typeof dbGlobal.autoUpdate === "boolean" || dbGlobal.updateChannel === "beta" || dbGlobal.updateChannel === "stable" || globalStarDone));
  if (!hasAgy && !hasGlobal) return null;
  const out = {};
  if (hasGlobal) {
    if (typeof dbGlobal.autoUpdate === "boolean") out.autoUpdate = dbGlobal.autoUpdate;
    if (dbGlobal.updateChannel === "beta" || dbGlobal.updateChannel === "stable") {
      out.updateChannel = dbGlobal.updateChannel;
      out.updateChannelExplicit = true;
    }
  }
  if (dbAgy) {
    if (dbAgy.toolkitSettings && typeof dbAgy.toolkitSettings === "object") out.toolkitSettings = { ...dbAgy.toolkitSettings };
    if (typeof dbAgy.uiLang === "string") out.uiLang = dbAgy.uiLang;
    if (typeof dbAgy.preferredLocale === "string") out.preferredLocale = dbAgy.preferredLocale;
    if (Number.isFinite(Number(dbAgy.searchSyncedAt))) out.searchSyncedAt = Number(dbAgy.searchSyncedAt);
  }
  if (globalStarDone) {
    out.toolkitSettings = { ...(out.toolkitSettings || {}), starPromptDone: true };
  }
  return out;
}

function writeSettingsToCrossmemDb(settingsObj) {
  if (!settingsObj || typeof settingsObj !== "object") return false;
  const batch = [
    ["global", "autoUpdate", settingsObj.autoUpdate !== false],
    ["global", "updateChannel", settingsObj.updateChannel === "beta" ? "beta" : "stable"],
    ["ide:antigravity", "agySettingsMigrated", true]
  ];
  if (settingsObj.toolkitSettings && typeof settingsObj.toolkitSettings === "object") {
    batch.push(["ide:antigravity", "toolkitSettings", settingsObj.toolkitSettings]);
    if (settingsObj.toolkitSettings.starPromptDone === true) {
      batch.push(["global", "star_prompt_done", true]);
    }
  }
  if (settingsObj.uiLang && VALID_UI_LANGS.has(settingsObj.uiLang)) {
    batch.push(["ide:antigravity", "uiLang", settingsObj.uiLang]);
  }
  if (settingsObj.preferredLocale && settingsObj.preferredLocale !== "en" && VALID_UI_LANGS.has(settingsObj.preferredLocale)) {
    batch.push(["ide:antigravity", "preferredLocale", settingsObj.preferredLocale]);
  }
  if (Number.isFinite(Number(settingsObj.searchSyncedAt)) && Number(settingsObj.searchSyncedAt) > 0) {
    batch.push(["ide:antigravity", "searchSyncedAt", Number(settingsObj.searchSyncedAt)]);
  }
  // Keep CrossMem's canonical config snapshot ui.autoUpdate/ui.updateChannel aligned in memory.db
  try {
    const dbGlobal = readCrossmemSettingsScope("global");
    if (dbGlobal && dbGlobal.crossmem_config && typeof dbGlobal.crossmem_config === "object") {
      const cfgCopy = { ...dbGlobal.crossmem_config };
      const starDone = settingsObj.toolkitSettings?.starPromptDone === true;
      cfgCopy.ui = {
        ...(cfgCopy.ui || {}),
        autoUpdate: settingsObj.autoUpdate !== false,
        updateChannel: settingsObj.updateChannel === "beta" ? "beta" : "stable",
        ...(starDone ? { starPromptDone: true } : {})
      };
      if (starDone && cfgCopy.profiles && typeof cfgCopy.profiles === "object") {
        cfgCopy.profiles = { ...cfgCopy.profiles };
        for (const k of Object.keys(cfgCopy.profiles)) {
          if (cfgCopy.profiles[k] && typeof cfgCopy.profiles[k] === "object") {
            cfgCopy.profiles[k] = {
              ...cfgCopy.profiles[k],
              ui: { ...(cfgCopy.profiles[k].ui || {}), starPromptDone: true }
            };
          }
        }
      }
      batch.push(["global", "crossmem_config", cfgCopy]);
    }
  } catch (e) {}
  return writeCrossmemSettingsBatch(batch);
}

function getSettings() {
  try {
    if (sharedMemory) {
      const current = sharedMemory.getStore().getSettings();
      current.toolkitSettings = sanitizeToolkitSettings(current.toolkitSettings);
      if (!VALID_UI_LANGS.has(current.uiLang)) delete current.uiLang;
      if (!VALID_UI_LANGS.has(current.preferredLocale) || current.preferredLocale === 'en') delete current.preferredLocale;
      return { ...current, authoritative: true };
    }
    let parsed = null;
    const fromDb = readSettingsFromCrossmemDb();
    let legacyJson = null;
    if (fs.existsSync(SETTINGS_FILE)) {
      try {
        const rawFile = JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8"));
        if (rawFile && typeof rawFile === "object") legacyJson = rawFile;
      } catch (e) {}
    }

    if (fromDb && (fromDb.toolkitSettings || fromDb.uiLang || fromDb.updateChannelExplicit)) {
      // Single source of truth: CrossMem memory.db `settings` table!
      // Fill any unmigrated AGY-only fields from legacy JSON if needed, then persist into memory.db.
      parsed = { ...(legacyJson || {}), ...fromDb };
      if (!fromDb.toolkitSettings && legacyJson && legacyJson.toolkitSettings) {
        parsed.toolkitSettings = legacyJson.toolkitSettings;
        writeSettingsToCrossmemDb(parsed);
      }
    } else if (legacyJson) {
      // One-time automatic migration from backups/settings.json -> ~/.crossmem/memory.db
      parsed = legacyJson;
      writeSettingsToCrossmemDb(parsed);
    }

    if (parsed && typeof parsed === "object") {
      const out = {
        ...parsed,
        autoUpdate: parsed.autoUpdate !== false,
        updateChannel: parsed.updateChannel === "beta" ? "beta" : "stable",
        updateChannelExplicit: Boolean(parsed.updateChannelExplicit || parsed.updateChannel === "beta" || parsed.updateChannel === "stable")
      };
      if (parsed.toolkitSettings && typeof parsed.toolkitSettings === "object") {
        out.toolkitSettings = sanitizeToolkitSettings(parsed.toolkitSettings);
      } else {
        delete out.toolkitSettings;
      }
      // Two-way sync of GLOBAL search/ONNX settings with CrossMem (~/.crossmem/memory.db)
      // while keeping UI toggles, chatWidth, quotas, and Chronicle profiles strictly per-IDE!
      const cmSearch = readCrossmemGlobalSearchSync();
      const localSearchSyncedAt = Number(parsed.searchSyncedAt) || 0;
      if (cmSearch && cmSearch.syncedAt > localSearchSyncedAt) {
        out.toolkitSettings = sanitizeToolkitSettings({
          ...(out.toolkitSettings || DEFAULT_TOOLKIT_SETTINGS),
          smartSearch: cmSearch.smartSearch,
          graphEnabled: cmSearch.graphEnabled,
          vectorEnabled: cmSearch.vectorEnabled,
          vectorModel: cmSearch.vectorModel,
          embeddingProvider: cmSearch.embeddingProvider,
          ollamaEmbedModel: cmSearch.ollamaEmbedModel,
          geminiEmbedModel: cmSearch.geminiEmbedModel,
          decisionRerankEnabled: cmSearch.decisionRerankEnabled,
          rerankEngine: cmSearch.rerankEngine
        });
        out.searchSyncedAt = cmSearch.syncedAt;
      }
      if (parsed.uiLang && VALID_UI_LANGS.has(parsed.uiLang)) {
        out.uiLang = parsed.uiLang;
      } else {
        delete out.uiLang;
      }
      if (parsed.preferredLocale && parsed.preferredLocale !== "en" && VALID_UI_LANGS.has(parsed.preferredLocale)) {
        out.preferredLocale = parsed.preferredLocale;
      } else {
        delete out.preferredLocale;
      }
      return out;
    }
  } catch (e) {}
  return { autoUpdate: true, updateChannel: "stable", updateChannelExplicit: false };
}

function saveSettings(patch) {
  const cur = getSettings();
  const next = { ...cur };
  if (patch && typeof patch === "object") {
    if (typeof patch.autoUpdate === "boolean") {
      next.autoUpdate = patch.autoUpdate;
    }
    if (patch.updateChannel === "stable" || patch.updateChannel === "beta") {
      next.updateChannel = patch.updateChannel;
      next.updateChannelExplicit = true;
    }
    let searchChanged = false;
    if (patch.toolkitSettings && typeof patch.toolkitSettings === "object") {
      const searchKeys = ["smartSearch", "graphEnabled", "vectorEnabled", "vectorModel", "embeddingProvider", "ollamaEmbedModel", "geminiEmbedModel", "decisionRerankEnabled", "rerankEngine"];
      searchChanged = searchKeys.some((k) => patch.toolkitSettings[k] !== undefined);
      next.toolkitSettings = sanitizeToolkitSettings({
        ...(cur.toolkitSettings || DEFAULT_TOOLKIT_SETTINGS),
        ...patch.toolkitSettings
      });
      if (searchChanged) {
        next.searchSyncedAt = Date.now();
      }
    }
    if (typeof patch.uiLang === "string" && VALID_UI_LANGS.has(patch.uiLang)) {
      next.uiLang = patch.uiLang;
    }
    if (typeof patch.preferredLocale === "string" && patch.preferredLocale !== "en" && VALID_UI_LANGS.has(patch.preferredLocale)) {
      next.preferredLocale = patch.preferredLocale;
    }
    if (sharedMemory) {
      const delta = {};
      for (const key of ['uiLang', 'preferredLocale', 'autoUpdate', 'updateChannel']) {
        if (patch[key] !== undefined && next[key] !== undefined) delta[key] = next[key];
      }
      if (patch.toolkitSettings && next.toolkitSettings) {
        delta.toolkitSettings = Object.fromEntries(Object.entries(next.toolkitSettings)
          .filter(([key, value]) => value !== undefined && Object.hasOwn(patch.toolkitSettings, key)));
      }
      sharedMemory.getStore().saveSettings(delta);
      return getSettings();
    }
    if (searchChanged && next.toolkitSettings) {
      writeCrossmemGlobalSearchSync(next.toolkitSettings, next.searchSyncedAt);
    }
  }
  if (sharedMemory) return cur;
  // Legacy CrossMem versions store an independent AGY snapshot.
  writeSettingsToCrossmemDb(next);
  // Mirror to backups/settings.json for backward compatibility & safe rollback
  try {
    fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true });
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(next, null, 2) + "\n", "utf8");
  } catch (e) {}
  return next;
}

function getBookmarksStore() {
  if (sharedMemory) return sharedMemory.getStore().getBookmarks();
  try {
    const dbAgy = readCrossmemSettingsScope("ide:antigravity");
    if (dbAgy && dbAgy.bookmarks && typeof dbAgy.bookmarks === "object" && !Array.isArray(dbAgy.bookmarks)) {
      return dbAgy.bookmarks;
    }
    if (fs.existsSync(BOOKMARKS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(BOOKMARKS_FILE, "utf8"));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        writeCrossmemSettingsBatch([["ide:antigravity", "bookmarks", parsed]]);
        return parsed;
      }
    }
  } catch (e) {}
  return {};
}

function saveBookmarksStore(rawStore, changes) {
  if (sharedMemory) return sharedMemory.getStore().saveBookmarks(rawStore, changes);
  const src = (rawStore && typeof rawStore === "object" && !Array.isArray(rawStore)) ? rawStore : {};
  const keys = Object.keys(src);
  if (keys.length > 200) {
    keys.sort((a, b) => ((src[b] && src[b].updatedAt) || 0) - ((src[a] && src[a].updatedAt) || 0));
  }
  const clean = {};
  const limit = Math.min(keys.length, 200);
  for (let i = 0; i < limit; i++) {
    const cid = keys[i];
    const rec = src[cid];
    if (!rec || typeof rec !== "object" || !rec.items || typeof rec.items !== "object") continue;
    const itemKeys = Object.keys(rec.items);
    if (itemKeys.length === 0) continue;
    clean[cid] = {
      updatedAt: Number(rec.updatedAt) || Date.now(),
      items: rec.items
    };
  }
  writeCrossmemSettingsBatch([["ide:antigravity", "bookmarks", clean]]);
  try {
    fs.mkdirSync(path.dirname(BOOKMARKS_FILE), { recursive: true });
    fs.writeFileSync(BOOKMARKS_FILE, JSON.stringify(clean, null, 2) + "\n", "utf8");
  } catch (e) {}
  return clean;
}

function readJsonBody(req, maxBytes = 512 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    req.on("data", (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > maxBytes) {
        settled = true;
        reject(new Error("Payload too large"));
        try { req.destroy(); } catch (e) {}
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (settled) return;
      settled = true;
      try {
        const raw = Buffer.concat(chunks).toString("utf8").trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

let pendingPatchToApply = false;
let latestRemoteVersion = null;
let latestRemoteChangelog = "";
let lastUpdateCheckAt = null;
let isCheckingUpdate = false;
let consecutiveUpdateFailures = 0;
let nextAutoUpdateAllowedAt = 0;
let lastFailedRemoteVersion = null;
let versionTransition = null;
let hotUpdateNotice = null;
let lastUiHeartbeatAt = 0;
let lastUiVersion = null;
const requirePanel = createRequire(import.meta.url);
let cachedLocMeta = null;
let panelProvider = null;

function getLocalizationFileMeta(includeContent = false) {
  try {
    const stat = fs.statSync(LOCALIZATION_FILE);
    const revision = [stat.mtimeMs, stat.ctimeMs, stat.size].join(':');
    const sameShell = cachedLocMeta?.revision === revision;
    const shell = sameShell ? cachedLocMeta.shell : fs.readFileSync(LOCALIZATION_FILE, 'utf8').replace(/\r\n/g, '\n');
    let content = shell, panelHash = null, provider = 'snapshot';
    try {
      const root = resolveCrossmemRoot(__dirname)?.root;
      if (!root) throw Error('No installed CrossMem');
      const filename = path.join(root, 'src', 'ui_bundle.cjs');
      const moduleStat = fs.statSync(filename);
      const key = [filename, moduleStat.mtimeMs, moduleStat.ctimeMs, moduleStat.size].join(':');
      if (panelProvider?.key !== key) {
        delete requirePanel.cache[requirePanel.resolve(filename)];
        const shared = requirePanel(filename);
        if (shared.api !== 1 || shared.capabilities?.bookmarks !== 1 || shared.capabilities?.desktop !== 1) throw Error('Unsupported panel API');
        panelProvider = { key, deliver: shared.createAgyDelivery() };
      }
      const panel = panelProvider.deliver(shell);
      content = panel.content;
      panelHash = panel.hash;
      provider = 'crossmem';
    } catch {
      if (sameShell && cachedLocMeta.panelHash) {
        content = cachedLocMeta.content;
        panelHash = cachedLocMeta.panelHash;
        provider = 'last-good';
      }
    }
    if (!sameShell || cachedLocMeta.panelHash !== panelHash) {
      const hash = crypto.createHash('sha256').update(content).digest('hex').slice(0, 16);
      cachedLocMeta = { revision, shell, hash, content, panelHash };
    }
    return {
      hash: cachedLocMeta.hash, panelHash, provider, mtimeMs: stat.mtimeMs, size: stat.size,
      ...(includeContent ? { content } : {}),
    };
  } catch {
    return null;
  }
}

// Silent file-only logger with automatic 512 KB cap (CRITICAL: Never use console.log/error as stdout/stderr corrupts MCP Stdio JSON-RPC)
const MAX_LOG_BYTES = 512 * 1024;
try {
  if (fs.existsSync(LOG_FILE) && fs.statSync(LOG_FILE).size > MAX_LOG_BYTES) {
    const raw = fs.readFileSync(LOG_FILE);
    fs.writeFileSync(LOG_FILE, raw.subarray(Math.max(0, raw.length - 128 * 1024)));
  }
} catch (e) {}
function log(msg) {
  try {
    const timestamp = new Date().toISOString();
    fs.appendFileSync(LOG_FILE, `[${timestamp}] [Index] ${msg}\n`);
  } catch (e) {}
}

function getLocalVersionInfo() {
  try {
    if (fs.existsSync(VERSION_FILE)) {
      return JSON.parse(fs.readFileSync(VERSION_FILE, 'utf8'));
    }
    if (fs.existsSync(PACKAGE_FILE)) {
      const pkg = JSON.parse(fs.readFileSync(PACKAGE_FILE, 'utf8'));
      return { version: pkg.version || "2.1.0", changelog: "" };
    }
  } catch (e) {}
  return { version: "2.1.0", changelog: "" };
}

function compareSemver(vA, vB) {
  const parse = (raw) => {
    const clean = String(raw || "0.0.0").replace(/^v/i, "").trim().split("+")[0];
    const dash = clean.indexOf("-");
    const core = (dash === -1 ? clean : clean.slice(0, dash)).split(".").map((n) => parseInt(n, 10) || 0);
    const pre = dash === -1 ? [] : clean.slice(dash + 1).split(".").filter(Boolean);
    return { core, pre };
  };
  const a = parse(vA);
  const b = parse(vB);
  for (let i = 0; i < Math.max(a.core.length, b.core.length); i++) {
    const na = a.core[i] || 0;
    const nb = b.core[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  if (a.pre.length === 0 && b.pre.length === 0) return 0;
  if (a.pre.length === 0) return 1;  // stable > pre-release (5.4.0 > 5.4.0-beta.1)
  if (b.pre.length === 0) return -1; // pre-release < stable
  for (let i = 0; i < Math.max(a.pre.length, b.pre.length); i++) {
    const pa = a.pre[i];
    const pb = b.pre[i];
    if (pa === undefined) return -1;
    if (pb === undefined) return 1;
    const ia = /^\d+$/.test(pa) ? parseInt(pa, 10) : null;
    const ib = /^\d+$/.test(pb) ? parseInt(pb, 10) : null;
    if (ia !== null && ib !== null) {
      if (ia > ib) return 1;
      if (ia < ib) return -1;
    } else if (ia !== null) {
      return -1;
    } else if (ib !== null) {
      return 1;
    } else if (pa !== pb) {
      return pa > pb ? 1 : -1;
    }
  }
  return 0;
}

function formatNetworkError(err) {
  if (!err) return 'unknown error';
  if (typeof err === 'string') return err.trim() || 'unknown error';
  const parts = [];
  const push = (v) => {
    const s = String(v || '').trim();
    if (s && !parts.includes(s)) parts.push(s);
  };
  push(err.message);
  if (err.code) push(err.code);
  if (Array.isArray(err.errors) && err.errors.length) {
    for (const sub of err.errors.slice(0, 4)) {
      if (!sub) continue;
      const subCode = String(sub.code || '').trim();
      const subMsg = String(sub.message || '').trim();
      push(subCode && subMsg && !subMsg.includes(subCode) ? `${subCode}: ${subMsg}` : (subMsg || subCode || sub.name));
    }
  }
  if (err.cause && err.cause !== err) {
    const c = err.cause;
    if (typeof c === 'string') push(c);
    else push(c.code && c.message ? `${c.code}: ${c.message}` : (c.message || c.code || c.name));
  }
  if (!parts.length) push(err.name || String(err));
  return parts.join(' | ') || 'unknown error';
}

function isTransientNetworkErrorMessage(errOrMsg) {
  const txt = (errOrMsg && typeof errOrMsg === 'object') ? formatNetworkError(errOrMsg) : String(errOrMsg || '');
  return /Timeout\s+fetching|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|ECONNRESET|ECONNREFUSED|EHOSTUNREACH|ENETUNREACH|EPIPE|ECONNABORTED|UND_ERR_CONNECT_TIMEOUT|AggregateError|socket\s+hang\s+up|Failed\s+to\s+connect|Could\s+not\s+resolve\s+host|Operation\s+timed\s+out/i.test(txt);
}

function isTransientUpstreamHttpError(errOrMsg) {
  const txt = (errOrMsg && typeof errOrMsg === 'object') ? formatNetworkError(errOrMsg) : String(errOrMsg || '');
  return /\bHTTP\s+(?:502|503|504|429)\b/i.test(txt);
}

function schedulePrimaryOneShot(fn, delayMs) {
  const tid = setTimeout(() => {
    const idx = __primaryTimers.indexOf(tid);
    if (idx >= 0) __primaryTimers.splice(idx, 1);
    fn();
  }, delayMs);
  if (typeof tid.unref === 'function') tid.unref();
  __primaryTimers.push(tid);
  return tid;
}

function hasEnvProxyConfig() {
  return Boolean(
    process.env.HTTPS_PROXY || process.env.https_proxy ||
    process.env.ALL_PROXY || process.env.all_proxy ||
    process.env.HTTP_PROXY || process.env.http_proxy
  );
}

function fetchHttpsTextViaCurl(url) {
  return new Promise((resolve, reject) => {
    if (!/^https:\/\//i.test(String(url || ''))) {
      reject(new Error('Refusing non-HTTPS URL for curl fallback'));
      return;
    }
    execFile(
      'curl',
      [
        '-fsSL',
        '--max-time', '15',
        '-H', 'Cache-Control: no-cache, no-store, must-revalidate',
        '-H', 'Pragma: no-cache',
        '-H', 'User-Agent: Antigravity-Features-v2-AutoUpdater',
        url,
      ],
      { encoding: 'utf8', windowsHide: true, timeout: 17000, maxBuffer: 25 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          const detail = String(stderr || err.message || err).trim().split(/\r?\n/)[0];
          reject(new Error(`curl fallback failed for ${url}: ${detail}`));
          return;
        }
        resolve(stdout);
      }
    );
  });
}

function fetchHttpsTextDirect(url, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    if (redirectsLeft < 0) {
      reject(new Error(`Too many redirects for ${url}`));
      return;
    }
    const req = https.get(
      url,
      {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'User-Agent': 'Antigravity-Features-v2-AutoUpdater'
        },
        timeout: 15000
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          const nextUrl = new URL(res.headers.location, url).toString();
          res.resume();
          fetchHttpsTextDirect(nextUrl, redirectsLeft - 1).then(resolve).catch(reject);
          return;
        }
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode} for ${url}`));
          res.resume();
          return;
        }
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error(`Timeout fetching ${url}`));
    });
  });
}

// Issue #29 & #40: Node's built-in https.get ignores HTTPS_PROXY / VPN system proxies on macOS/Windows/Linux,
// and Fastly CDN can emit brief HTTP 502/503/504 blips. Prefer curl when proxy env vars are configured,
// retry once on transient upstream 5xx, and fall back to curl on transient network/5xx failures.
async function fetchHttpsText(url, redirectsLeft = 5) {
  if (hasEnvProxyConfig()) {
    try {
      return await fetchHttpsTextViaCurl(url);
    } catch {
      return await fetchHttpsTextDirect(url, redirectsLeft);
    }
  }
  try {
    return await fetchHttpsTextDirect(url, redirectsLeft);
  } catch (directErr) {
    if (isTransientUpstreamHttpError(directErr)) {
      await new Promise((r) => setTimeout(r, 650));
      try {
        return await fetchHttpsTextDirect(url, redirectsLeft);
      } catch {
        try {
          return await fetchHttpsTextViaCurl(url);
        } catch {
          throw directErr;
        }
      }
    }
    if (!isTransientNetworkErrorMessage(directErr)) throw directErr;
    try {
      return await fetchHttpsTextViaCurl(url);
    } catch {
      throw directErr;
    }
  }
}

const IS_HEADLESS_SUBAGENT_CALL = (
  process.env.VITC_DISABLE_UI_LOCALIZER === "1" ||
  process.env.VITC_INTERNAL_CLI_CALL === "1" ||
  process.env.VITC_SUBAGENT_SESSION === "1"
);
let isPrimaryUiInstance = !IS_HEADLESS_SUBAGENT_CALL;

if (!IS_HEADLESS_SUBAGENT_CALL) {
  log(`Starting AntiGravity Features v2 Service (v${getLocalVersionInfo().version})...`);
}

let linuxRootAsarNoticeLogged = false;
function spawnExitPatcher(extraArgs = []) {
  const exitPatcherPath = path.join(__dirname, 'exit_patcher.cjs');
  const isRestartArg = Array.isArray(extraArgs) && extraArgs.includes('--restart');
  // Issue #34: On Linux system installs (/usr/lib/antigravity, /opt/antigravity owned by root),
  // a non-root silent background exit-patcher cannot overwrite app.asar (EACCES).
  // Skip futile background spawns (1-Click Restart still runs and elevates via pkexec).
  if (isLinux && !isRestartArg && ASAR_PATH && fs.existsSync(ASAR_PATH)) {
    try {
      fs.accessSync(ASAR_PATH, fs.constants.W_OK);
    } catch {
      if (!linuxRootAsarNoticeLogged) {
        linuxRootAsarNoticeLogged = true;
        log("[ExitPatcher] Linux system app.asar requires root permissions; skipping background exit-patcher (use 1-Click Restart or run 'sudo bash ~/.antigravity-features-v2/install.sh' to apply).");
      }
      return;
    }
  }
  if (isMac || isLinux) {
    const child = spawn('/bin/sh', ['-c', 'trap "" TERM HUP INT; exec "$0" "$@"', process.execPath, exitPatcherPath, ...extraArgs], {
      detached: true,
      stdio: 'ignore',
    });
    child.unref();
    return;
  }
  // Windows Issue #26: index.js runs as an MCP child inside Antigravity.exe's Windows Job Object
  // (JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE). When --restart terminates Antigravity.exe or the IDE closes,
  // direct node children can be killed by the OS before applyAsarWithRetry() runs.
  // Launching via out-of-proc explorer.exe Desktop ShellWindows spawns exit_patcher.cjs under explorer.exe,
  // completely outside Antigravity's Job Object, with SW_HIDE (0) — zero console window and zero WMI.
  try {
    const psQuote = (s) => "'" + String(s).replace(/'/g, "''") + "'";
    const argList = [exitPatcherPath, ...extraArgs]
      .map((a) => `"${String(a).replace(/"/g, '""')}"`)
      .join(' ');
    const psCmd = [
      "$sw = [Activator]::CreateInstance([Type]::GetTypeFromCLSID([Guid]'9BA05972-F6A8-11CF-A442-00A0C90A8F39'))",
      '$hwnd = 0',
      '$desk = $sw.FindWindowSW(0, $null, 8, [ref]$hwnd, 1)',
      `$desk.Document.Application.ShellExecute(${psQuote(process.execPath)}, ${psQuote(argList)}, ${psQuote(__dirname)}, '', 0)`,
    ].join('; ');
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', psCmd], {
      stdio: 'ignore',
      windowsHide: true,
      timeout: 6000,
    });
    return;
  } catch (e) {
    log(`[ExitPatcher] Explorer breakaway fallback to detached spawn: ${e.message}`);
  }
  const child = spawn(process.execPath, [exitPatcherPath, ...extraArgs], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  child.unref();
}

// Fast local transcript reader for Context Window Monitor (<2ms tail-read, zero external API calls)
const __agyModelsCacheMemo = { mtimeMs: 0, checkedAt: 0, path: '', data: null };

function readAgyModelsCacheFast() {
  const cmHome = String(process.env.CROSSMEM_HOME || '').trim() || path.join(os.homedir(), '.crossmem');
  const cachePath = path.join(cmHome, 'agy_models_cache.json');
  const now = Date.now();
  if (__agyModelsCacheMemo.path === cachePath && (now - __agyModelsCacheMemo.checkedAt) < 60000) {
    return __agyModelsCacheMemo.data;
  }
  __agyModelsCacheMemo.path = cachePath;
  __agyModelsCacheMemo.checkedAt = now;
  try {
    if (!fs.existsSync(cachePath)) {
      __agyModelsCacheMemo.mtimeMs = 0;
      __agyModelsCacheMemo.data = null;
      return null;
    }
    const st = fs.statSync(cachePath);
    if (__agyModelsCacheMemo.data && __agyModelsCacheMemo.mtimeMs === st.mtimeMs) {
      return __agyModelsCacheMemo.data;
    }
    const parsed = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    __agyModelsCacheMemo.mtimeMs = st.mtimeMs;
    __agyModelsCacheMemo.data = parsed && typeof parsed === 'object' ? parsed : null;
    return __agyModelsCacheMemo.data;
  } catch {
    return __agyModelsCacheMemo.data;
  }
}

async function syncAntigravityModelMetadataQuietly() {
  if (IS_TEST_MINIMAL || process.env.CROSSMEM_NO_AUTO_SYNC === '1') return;
  try {
    const loc = resolveCrossmemRoot(__dirname);
    const modPath = loc?.root ? path.join(loc.root, 'src', 'model_metadata.js') : '';
    if (!modPath || !fs.existsSync(modPath)) return;
    const mod = await import(pathToFileURL(modPath).href);
    if (typeof mod?.refreshAntigravityModelMetadata === 'function') {
      const res = await mod.refreshAntigravityModelMetadata();
      if (res && res.ok && !res.skipped) {
        __agyModelsCacheMemo.checkedAt = 0;
        log(`[ModelMetadata] Synced AntiGravity official model catalog (${res.modelsCount} models) to ${res.cachePath}`);
      }
    }
  } catch (e) {}
}

function inferContextCeiling(modelName, currentUsed) {
  const m = String(modelName || '').trim().toLowerCase();
  const base = m
    .replace(/\(\s*(?:none|low|medium|high|xhigh|extra|max|thinking)\s*\)/gi, '')
    .trim()
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-(?:tiered-)?(?:none|low|medium|high|xhigh|extra|max)$/i, '')
    .replace(/-tiered$/i, '');
  const cands = [...new Set([
    m,
    base,
    base.startsWith('gemini-pro-orchestrator-') ? 'gemini-pro-orchestrator' : '',
  ].filter(Boolean))];

  let limit = 0;
  let fullLimit = 0;
  const cache = readAgyModelsCacheFast();
  if (cache && cands.length > 0) {
    for (const c of cands) {
      const hit = cache.statusLineWindows?.[c];
      if (hit && Number(hit.contextWindow) >= 1000) {
        limit = Number(hit.contextWindow);
        fullLimit = Number(hit.fullContextWindow || limit);
        break;
      }
    }
    if (!limit && cache.models && typeof cache.models === 'object') {
      for (const c of cands) {
        const hit = cache.models[c];
        if (hit && Number(hit.contextWindow) >= 1000) {
          limit = Number(hit.contextWindow);
          fullLimit = Number(hit.fullContextWindow || limit);
          break;
        }
      }
    }
  }

  if (!limit) {
    limit = 256000;
    if (
      m.includes('gemini-4')
      || m.includes('gemini-helium')
      || m.includes('gemini-pro-orchestrator')
      || m.includes('gemini-3')
      || m.includes('gemini-2.5')
    ) {
      // AntiGravity triggers auto-compaction around ~512k tokens on first-party Gemini 4 / Helium / Orchestrator
      limit = 512000;
    } else if (m.includes('claude')) {
      limit = 200000;
    } else if (m.includes('gpt-oss') || m.includes('gpt-4') || m.includes('gpt-5')) {
      limit = 128000;
    }
  }
  if (currentUsed > limit * 1.05) {
    if (fullLimit > limit && currentUsed <= fullLimit) limit = fullLimit;
    else if (currentUsed <= 512000) limit = 512000;
    else if (currentUsed <= 1048576) limit = 1048576;
    else limit = 2000000;
  }
  return limit;
}

const __contextUsageCache = new Map();
const __sideChatTitleCache = new Map();

function readSideChatSnippet(tPath, convId, st) {
  const key = [convId, st.ino, st.size, st.mtimeMs, st.ctimeMs].join(':');
  const cached = __sideChatTitleCache.get(key);
  if (cached !== undefined) return cached;
  let title = '';
  try {
    const headBytes = Math.min(st.size, 32768);
    const fd = fs.openSync(tPath, 'r');
    const buf = Buffer.alloc(headBytes);
    try {
      fs.readSync(fd, buf, 0, headBytes, 0);
    } finally {
      fs.closeSync(fd);
    }
    const lines = buf.toString('utf8').split('\n');
    for (const line of lines) {
      if (!line || !line.includes('"USER_INPUT"')) continue;
      let obj = null;
      try { obj = JSON.parse(line); } catch {}
      if (!obj || obj.type !== 'USER_INPUT') continue;
      const raw = typeof obj.content === 'string' ? obj.content : '';
      const cleaned = cleanExportUserText(raw).replace(/\s+/g, ' ').trim();
      if (cleaned) {
        title = cleaned.slice(0, 72);
        break;
      }
    }
  } catch {}
  if (__sideChatTitleCache.size > 200) __sideChatTitleCache.clear();
  __sideChatTitleCache.set(key, title);
  return title;
}

async function readSideChatIds(parentId) {
  if (!UUID_V4_RE.test(parentId)) return [];
  const sqlite = await getNodeSqliteModule();
  if (!sqlite || !fs.existsSync(ANTIGRAVITY_SUMMARIES_DB)) return [];
  let db = null;
  try {
    db = new sqlite.DatabaseSync(ANTIGRAVITY_SUMMARIES_DB, { readOnly: true });
    let rows = [];
    try {
      rows = db.prepare(`
        SELECT cp.conversation_id
        FROM conversation_parents cp
        LEFT JOIN conversation_summaries cs ON cs.conversation_id = cp.conversation_id
        WHERE cp.parent_id = ?
          AND COALESCE(cs.agent_name, '') = ''
          AND COALESCE(cs.nesting_depth, 0) = 0
      `).all(parentId);
    } catch {
      try {
        rows = db.prepare('SELECT conversation_id FROM conversation_parents WHERE parent_id = ?').all(parentId);
      } catch {
        rows = [];
      }
    }
    return rows
      .map((r) => String(r.conversation_id || '').trim())
      .filter((id) => UUID_V4_RE.test(id) && id !== parentId);
  } finally {
    try { if (db) db.close(); } catch {}
  }
}

async function listSideChatsForParent(parentId) {
  if (!UUID_V4_RE.test(parentId)) return { ok: true, parentId: '', sideChats: [] };
  const childIds = await readSideChatIds(parentId);
  const sideChats = [];
  for (const cid of childIds) {
    const tPath = path.join(ANTIGRAVITY_BRAIN_DIR, cid, '.system_generated', 'logs', 'transcript.jsonl');
    if (!fs.existsSync(tPath)) continue;
    let st = null;
    try { st = fs.statSync(tPath); } catch {}
    if (!st || !st.size) continue;
    const ctx = readConversationContextUsage(cid);
    const title = readSideChatSnippet(tPath, cid, st) || `/btw ${cid.slice(0, 6)}`;
    sideChats.push({
      convId: cid,
      title,
      updatedAtMs: Math.round(st.mtimeMs),
      percent: ctx && ctx.available ? Number(ctx.percent || 0) : null,
      contextUsed: ctx && ctx.available ? Number(ctx.contextUsed || 0) : 0,
      contextLimit: ctx && ctx.available ? Number(ctx.contextLimit || 0) : 0,
      model: ctx && ctx.available ? String(ctx.model || '') : '',
    });
  }
  sideChats.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  return { ok: true, parentId, sideChats: sideChats.slice(0, 8) };
}

function readConversationContextUsage(convId) {
  try {
    if (!convId || !UUID_V4_RE.test(convId)) return { available: false, reason: 'invalid_conv_id' };
    const tPath = path.join(ANTIGRAVITY_BRAIN_DIR, convId, '.system_generated', 'logs', 'transcript.jsonl');
    if (!fs.existsSync(tPath)) return { available: false, reason: 'no_transcript' };
    const st = fs.statSync(tPath);
    if (!st.size) return { available: false, reason: 'empty_transcript' };

    const cacheKey = [convId, st.ino, st.size, st.mtimeMs, st.ctimeMs].join(':');
    const cached = __contextUsageCache.get(cacheKey);
    if (cached) return cached;

    // Read tail chunk covering the active window since the last CHECKPOINT (2.5 MB first; expand to 6 MB only if needed)
    const analyzeTail = (maxBytes) => {
      const tailBytes = Math.min(st.size, maxBytes);
      const fd = fs.openSync(tPath, 'r');
      const buf = Buffer.alloc(tailBytes);
      try {
        fs.readSync(fd, buf, 0, tailBytes, st.size - tailBytes);
      } finally {
        fs.closeSync(fd);
      }
      const lines = buf.toString('utf8').split('\n');
      const startIdx = st.size > tailBytes ? 1 : 0;

      let lastCpIdx = -1;
      let checkpointsInTail = 0;
      for (let i = startIdx; i < lines.length; i++) {
        const line = lines[i];
        if (line && line.includes('"type":"CHECKPOINT"')) {
          lastCpIdx = i;
          checkpointsInTail++;
        }
      }

      const scanFrom = lastCpIdx >= 0 ? lastCpIdx : startIdx;
      let firstPlannerAfterCp = null;
      let foundPlanner = null;
      let prevTotal = 0;
      let lastCompactionStep = 0;

      let userChars = 0;
      let agentChars = 0;
      let toolChars = 0;
      let sysChars = 0;
      let userMsgs = 0;
      let agentSteps = 0;
      let toolSteps = 0;
      let userImages = 0;
      let toolImages = 0;

      for (let i = scanFrom; i < lines.length; i++) {
        const line = lines[i];
        if (!line) continue;
        let obj;
        try {
          obj = JSON.parse(line);
        } catch (e) {
          continue;
        }
        if (!obj || !obj.type) continue;
        const t = obj.type;
        const mediaCnt = Array.isArray(obj.media) ? obj.media.length : 0;
        const cLen =
          (typeof obj.content === 'string' ? obj.content.length : 0) +
          (typeof obj.thinking === 'string' ? obj.thinking.length : 0) +
          (Array.isArray(obj.tool_calls) ? JSON.stringify(obj.tool_calls).length : 0);

        if (t === 'CHECKPOINT') {
          lastCompactionStep = Number(obj.step_index || 0);
        } else if (t === 'PLANNER_RESPONSE') {
          const inp = Number(obj.input_tokens || 0);
          const cache = Number(obj.cache_read_tokens || 0);
          const total = inp + cache;
          if (total > 0) {
            if (!firstPlannerAfterCp) {
              firstPlannerAfterCp = { total, step: Number(obj.step_index || 0) };
            }
            if (prevTotal > 60000 && total < prevTotal * 0.5) {
              lastCompactionStep = Number(obj.step_index || 0);
            }
            prevTotal = total;
            foundPlanner = obj;
          }
          agentSteps++;
          agentChars += cLen;
        } else if (t === 'USER_INPUT') {
          userMsgs++;
          userChars += cLen;
          userImages += mediaCnt;
        } else if (t === 'SYSTEM_MESSAGE') {
          sysChars += cLen;
          toolImages += mediaCnt;
        } else {
          toolSteps++;
          toolChars += cLen;
          toolImages += mediaCnt;
        }
      }

      return {
        lastPlanner: foundPlanner,
        firstPlannerAfterCp,
        lastCompactionStep,
        checkpointsInTail,
        hasWindowStart: lastCpIdx >= 0 || st.size <= tailBytes,
        userChars,
        agentChars,
        toolChars,
        sysChars,
        userMsgs,
        agentSteps,
        toolSteps,
        userImages,
        toolImages
      };
    };

    let parsedTail = analyzeTail(2621440);
    if ((!parsedTail.lastPlanner || !parsedTail.hasWindowStart) && st.size > 2621440) {
      parsedTail = analyzeTail(6291456);
    }
    const { lastPlanner, firstPlannerAfterCp, lastCompactionStep } = parsedTail;

    if (!lastPlanner) return { available: false, reason: 'no_planner_turns' };
    const inputTokens = Number(lastPlanner.input_tokens || 0);
    const cacheReadTokens = Number(lastPlanner.cache_read_tokens || 0);
    const outputTokens = Number(lastPlanner.output_tokens || 0);
    const contextUsed = inputTokens + cacheReadTokens;
    const model = String(lastPlanner.model || '');
    const contextLimit = inferContextCeiling(model, contextUsed);
    const percent = Math.min(100, Math.round((contextUsed / contextLimit) * 100));
    const cacheHitRate = contextUsed > 0 ? Math.round((cacheReadTokens / contextUsed) * 100) : 0;

    // Context X-Ray breakdown (empirically anchored to post-checkpoint baseline + calibrated to real contextUsed)
    const rawBase = firstPlannerAfterCp ? firstPlannerAfterCp.total : Math.min(contextUsed, 30000);
    const baseTokens = Math.min(contextUsed, rawBase);
    const deltaTokens = Math.max(0, contextUsed - baseTokens);
    const totalImages = parsedTail.userImages + parsedTail.toolImages;

    const mediaTokens = deltaTokens > 0 && totalImages > 0
      ? Math.min(Math.round(deltaTokens * 0.65), totalImages * 2400)
      : 0;
    const textDelta = Math.max(0, deltaTokens - mediaTokens);
    const chatRaw = parsedTail.userChars + parsedTail.agentChars;
    const toolsRaw = parsedTail.toolChars + parsedTail.sysChars;
    const textSum = chatRaw + toolsRaw;
    let chatTokens = 0;
    let toolsTokens = 0;
    if (textDelta > 0) {
      if (textSum > 0) {
        chatTokens = Math.round(textDelta * (chatRaw / textSum));
        toolsTokens = textDelta - chatTokens;
      } else {
        toolsTokens = textDelta;
      }
    }

    const afterCompactEst = Math.min(contextUsed, Math.max(12000, Math.round(baseTokens * 1.05)));
    const reclaimTokens = Math.max(0, contextUsed - afterCompactEst);
    const reclaimPct = contextUsed > 0 ? Math.round((reclaimTokens / contextUsed) * 100) : 0;

    const result = {
      available: true,
      convId,
      model,
      inputTokens,
      cacheReadTokens,
      outputTokens,
      contextUsed,
      contextLimit,
      percent,
      cacheHitRate,
      stepIndex: Number(lastPlanner.step_index || 0),
      compactionAnchor: lastCompactionStep,
      updatedAt: lastPlanner.created_at || new Date(st.mtimeMs).toISOString(),
      xray: {
        baseTokens,
        chatTokens,
        toolsTokens,
        mediaTokens,
        totalImages,
        userImages: parsedTail.userImages,
        toolImages: parsedTail.toolImages,
        userMsgs: parsedTail.userMsgs,
        toolSteps: parsedTail.toolSteps,
        afterCompactEst,
        reclaimTokens,
        reclaimPct,
        checkpointsInTail: parsedTail.checkpointsInTail
      }
    };

    if (__contextUsageCache.size >= 16) {
      const oldestKey = __contextUsageCache.keys().next().value;
      if (oldestKey) __contextUsageCache.delete(oldestKey);
    }
    __contextUsageCache.set(cacheKey, result);
    return result;
  } catch (err) {
    return { available: false, reason: err.message };
  }
}

// Official agy CLI Model Quota Monitor (zero proxy, zero OAuth, 0 turns / 0 tokens via `agy usage --json`)
let __cachedAgyBin = undefined;
let __cachedAgyMissAt = 0;
let lastQuotaResult = null;
let quotaRefreshInFlight = null;
let quotaErrorStreak = 0;
let quotaNextAllowedAt = 0;
let quotaLastError = null;
let lastQuotaForceAt = 0;
let agyCliAuthState = 'unknown'; // 'unknown' | 'ok' | 'sign_in_required' | 'region_blocked'
const QUOTA_FORCE_COOLDOWN_MS = 8000;

function isRunnableFile(filePath, requireExecutableBit = false) {
  try {
    if (!filePath) return false;
    const st = fs.statSync(filePath);
    if (!st.isFile()) return false;
    if (requireExecutableBit && process.platform !== 'win32') {
      fs.accessSync(filePath, fs.constants.X_OK);
    }
    return true;
  } catch {
    return false;
  }
}

function resolveAgyBinary(forceRecheck = false) {
  const now = Date.now();
  if (!forceRecheck) {
    if (typeof __cachedAgyBin === 'string' && isRunnableFile(__cachedAgyBin, true)) {
      return __cachedAgyBin;
    }
    if (__cachedAgyBin === null && (now - __cachedAgyMissAt) < 60000) {
      return null;
    }
  }

  const isWin = process.platform === 'win32';
  const candidates = [];
  if (isWin) {
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    candidates.push(path.join(localAppData, 'agy', 'bin', 'agy.exe'));
    candidates.push(path.join(os.homedir(), 'AppData', 'Local', 'agy', 'bin', 'agy.exe'));
    candidates.push(path.join(os.homedir(), '.agy', 'bin', 'agy.exe'));
    if (process.env.ProgramFiles) candidates.push(path.join(process.env.ProgramFiles, 'agy', 'bin', 'agy.exe'));
    if (process.env['ProgramFiles(x86)']) candidates.push(path.join(process.env['ProgramFiles(x86)'], 'agy', 'bin', 'agy.exe'));
  } else {
    candidates.push(path.join(os.homedir(), '.local', 'bin', 'agy'));
    candidates.push(path.join(os.homedir(), '.agy', 'bin', 'agy'));
    candidates.push('/opt/homebrew/bin/agy');
    candidates.push('/usr/local/bin/agy');
    candidates.push('/usr/bin/agy');
  }

  const envPath = String(process.env.PATH || '');
  for (const dir of envPath.split(path.delimiter)) {
    const cleanDir = dir.trim().replace(/^"+|"+$/g, '');
    if (!cleanDir) continue;
    candidates.push(path.join(cleanDir, isWin ? 'agy.exe' : 'agy'));
  }

  for (const candidate of candidates) {
    if (isRunnableFile(candidate, true)) {
      __cachedAgyBin = candidate;
      __cachedAgyMissAt = 0;
      return candidate;
    }
  }

  __cachedAgyBin = null;
  __cachedAgyMissAt = now;
  return null;
}

function loadQuotaCacheFromDisk() {
  try {
    if (!fs.existsSync(QUOTA_CACHE_FILE)) return null;
    const raw = JSON.parse(fs.readFileSync(QUOTA_CACHE_FILE, 'utf8'));
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.groups) || raw.groups.length === 0) {
      return null;
    }
    const fetchedAt = Number(raw.fetchedAt || raw.updatedAt || 0);
    if (!Number.isFinite(fetchedAt) || fetchedAt <= 0 || (Date.now() - fetchedAt) > QUOTA_DISK_CACHE_MAX_AGE_MS) {
      return null;
    }
    lastQuotaResult = {
      ok: true,
      available: true,
      stale: false,
      fromCache: true,
      agyFound: Boolean(resolveAgyBinary(false)),
      description: String(raw.description || ''),
      groups: raw.groups,
      fetchedAt,
      updatedAt: fetchedAt
    };
    return lastQuotaResult;
  } catch {
    return null;
  }
}

function saveQuotaCacheToDisk(payload) {
  try {
    if (IS_HEADLESS_SUBAGENT_CALL || !payload || !payload.available || !Array.isArray(payload.groups) || payload.groups.length === 0) {
      return;
    }
    fs.mkdirSync(path.dirname(QUOTA_CACHE_FILE), { recursive: true });
    const tmpFile = `${QUOTA_CACHE_FILE}.tmp-${process.pid}`;
    fs.writeFileSync(tmpFile, JSON.stringify({
      description: payload.description || '',
      groups: payload.groups,
      fetchedAt: payload.fetchedAt || Date.now()
    }, null, 2), 'utf8');
    fs.renameSync(tmpFile, QUOTA_CACHE_FILE);
  } catch {}
}

function parseAgyUsageOutput(stdout) {
  const raw = String(stdout || '').trim();
  if (!raw) throw new Error('Empty agy usage output');

  let parsed = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const startIdx = raw.indexOf('{');
    const endIdx = raw.lastIndexOf('}');
    if (startIdx >= 0 && endIdx > startIdx) {
      parsed = JSON.parse(raw.slice(startIdx, endIdx + 1));
    }
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON from agy usage');
  }

  const cmdData = (parsed.command && parsed.command.data && typeof parsed.command.data === 'object')
    ? parsed.command.data
    : ((parsed.data && typeof parsed.data === 'object') ? parsed.data : parsed);
  const rawGroups = Array.isArray(cmdData.groups) ? cmdData.groups : [];

  if (parsed.status && String(parsed.status).toUpperCase() !== 'SUCCESS' && rawGroups.length === 0) {
    throw new Error(String(parsed.error || parsed.message || `agy status ${parsed.status}`));
  }
  if (rawGroups.length === 0) {
    throw new Error('No model quota groups returned by agy usage');
  }

  const groups = rawGroups.map((g) => {
    const srcBuckets = Array.isArray(g && g.buckets) ? g.buckets : [];
    const buckets = srcBuckets.map((b) => {
      const rawFrac = Number(b && b.remaining_fraction);
      const frac = Number.isFinite(rawFrac) ? Math.min(1, Math.max(0, rawFrac)) : 0;
      return {
        id: String((b && b.id) || ''),
        name: String((b && b.name) || ''),
        description: String((b && b.description) || ''),
        window: String((b && b.window) || ''),
        remaining_fraction: frac,
        reset_time: b && b.reset_time ? String(b.reset_time) : null
      };
    });
    return {
      name: String((g && g.name) || ''),
      description: String((g && g.description) || ''),
      buckets
    };
  });

  return {
    description: String(cmdData.description || ''),
    groups
  };
}

function buildQuotaFallbackPayload(errorMsg, agyFound, prevValid, retryAfterMs = 0) {
  const errStr = String(errorMsg || 'Quota fetch error');
  if (prevValid && prevValid.available && Array.isArray(prevValid.groups) && prevValid.groups.length > 0) {
    return {
      ok: true,
      available: true,
      stale: true,
      agyFound: Boolean(agyFound),
      description: String(prevValid.description || ''),
      groups: prevValid.groups,
      fetchedAt: prevValid.fetchedAt,
      updatedAt: prevValid.fetchedAt,
      lastError: errStr,
      retryAfterMs: Math.max(0, Number(retryAfterMs) || 0)
    };
  }
  return {
    ok: true,
    available: false,
    stale: false,
    agyFound: Boolean(agyFound),
    description: '',
    groups: [],
    fetchedAt: 0,
    updatedAt: Date.now(),
    lastError: errStr,
    retryAfterMs: Math.max(0, Number(retryAfterMs) || 0)
  };
}

async function refreshQuotaUsage({ force = false, background = false } = {}) {
  if (IS_HEADLESS_SUBAGENT_CALL) {
    return buildQuotaFallbackPayload('Disabled in headless subagent session', false, null);
  }

  const agyBin = resolveAgyBinary(force);
  if (!agyBin) {
    return {
      ok: true,
      available: false,
      stale: false,
      agyFound: false,
      reason: 'agy_not_found',
      description: '',
      groups: [],
      fetchedAt: 0,
      updatedAt: Date.now(),
      lastError: 'agy CLI binary not found'
    };
  }

  const unsupportedUsageRe = /unexpected argument\s+["']?usage["']?|unknown (?:command|subcommand)\s+["']?usage["']?/i;
  const signInRequiredRe = /please\s+sign\s+in\s+to\s+view\s+account\s+usage|launch\s+the\s+cli\s+without\s+arguments\s+to\s+sign\s+in/i;
  const regionBlockedRe = /eligibility\s+check\s+failed|user\s+location\s+is\s+not\s+supported|daily-cloudcode-pa\.googleapis\.com/i;
  const binKey = (() => {
    try {
      const st = typeof fs !== 'undefined' && fs && typeof fs.statSync === 'function' ? fs.statSync(agyBin) : null;
      return st ? `${agyBin}|${st.size}|${Math.round(st.mtimeMs)}` : String(agyBin);
    } catch {
      return String(agyBin);
    }
  })();
  if (!force && refreshQuotaUsage._unsupportedBinKey && refreshQuotaUsage._unsupportedBinKey === binKey) {
    return {
      ok: true,
      available: false,
      stale: false,
      agyFound: true,
      reason: 'agy_usage_unsupported',
      description: '',
      groups: [],
      fetchedAt: 0,
      updatedAt: Date.now(),
      lastError: 'Update agy CLI ("agy update") to enable quota monitoring'
    };
  }

  const now = Date.now();
  if (force) {
    if (lastQuotaResult && lastQuotaResult.available && (now - lastQuotaForceAt) < QUOTA_FORCE_COOLDOWN_MS) {
      return { ...lastQuotaResult, agyFound: true, cached: true };
    }
    lastQuotaForceAt = now;
  } else {
    if (now < quotaNextAllowedAt) {
      if (agyCliAuthState === 'sign_in_required') {
        return {
          ok: true,
          available: false,
          stale: false,
          agyFound: true,
          reason: 'agy_sign_in_required',
          description: '',
          groups: [],
          fetchedAt: 0,
          updatedAt: Date.now(),
          retryAfterMs: Math.max(0, quotaNextAllowedAt - now),
          lastError: 'Sign in via agy CLI to enable account quota monitoring'
        };
      }
      if (agyCliAuthState === 'region_blocked') {
        return {
          ok: true,
          available: false,
          stale: false,
          agyFound: true,
          reason: 'agy_region_blocked',
          description: '',
          groups: [],
          fetchedAt: 0,
          updatedAt: Date.now(),
          retryAfterMs: Math.max(0, quotaNextAllowedAt - now),
          lastError: 'Google blocked AGY CLI 5h/1w quota check by region/VPN'
        };
      }
      return buildQuotaFallbackPayload(quotaLastError || 'Retry backoff active', true, lastQuotaResult, quotaNextAllowedAt - now);
    }
    if (lastQuotaResult && lastQuotaResult.available && !lastQuotaResult.stale && (now - lastQuotaResult.fetchedAt) < QUOTA_SERVER_COOLDOWN_MS) {
      return { ...lastQuotaResult, agyFound: true, cached: true };
    }
  }

  if (quotaRefreshInFlight) {
    return quotaRefreshInFlight;
  }

  quotaRefreshInFlight = (async () => {
    try {
      const stdout = await new Promise((resolve, reject) => {
        const childEnv = {
          ...process.env,
          VITC_INTERNAL_CLI_CALL: '1',
          CROSSMEM_INTERNAL_CALL: '1',
          VITC_DISABLE_UI_LOCALIZER: '1',
          AGY_CLI_DISABLE_AUTO_UPDATE: 'true',
          NO_COLOR: '1'
        };
        const child = execFile(agyBin, ['usage', '--json'], {
          windowsHide: true,
          timeout: QUOTA_CMD_TIMEOUT_MS,
          maxBuffer: 1024 * 1024,
          env: childEnv
        }, (err, out, stderr) => {
          if (err) {
            const stdErrLine = String(stderr || '').trim().split(/\r?\n/).find((l) => l.trim()) || '';
            const stdOutLine = String(out || '').trim().split(/\r?\n/).find((l) => l.trim()) || '';
            const codeInfo = err.killed
              ? `timeout (${Math.round(QUOTA_CMD_TIMEOUT_MS / 1000)}s)`
              : (err.code != null ? `exit ${err.code}` : '');
            const fallbackMsg = String(err.message || 'agy usage failed').trim().split(/\r?\n/)[0];
            const detail = stdErrLine || stdOutLine || [codeInfo, fallbackMsg].filter(Boolean).join(': ');
            reject(new Error(detail));
            return;
          }
          resolve(out);
        });
        try { if (child && child.stdin) child.stdin.end(); } catch (e) {}
      });

      const parsed = parseAgyUsageOutput(stdout);
      const fetchedAt = Date.now();
      refreshQuotaUsage._unsupportedBinKey = '';
      refreshQuotaUsage._unsupportedLoggedKey = '';
      refreshQuotaUsage._signInLoggedKey = '';
      refreshQuotaUsage._regionBlockedLoggedKey = '';
      agyCliAuthState = 'ok';
      const prevQuotaErrorStreak = (typeof quotaErrorStreak === 'number') ? quotaErrorStreak : 0;
      quotaErrorStreak = 0;
      quotaNextAllowedAt = 0;
      quotaLastError = null;
      if (prevQuotaErrorStreak > 0 && typeof log === 'function') {
        log(`[Quota] agy usage recovered after ${prevQuotaErrorStreak} retry attempt(s).`);
      } else if (!refreshQuotaUsage._initialOkLogged && typeof log === 'function') {
        log('[Quota] agy usage ready (snapshot ok).');
      }
      refreshQuotaUsage._initialOkLogged = true;
      lastQuotaResult = {
        ok: true,
        available: true,
        stale: false,
        fromCache: false,
        agyFound: true,
        description: parsed.description,
        groups: parsed.groups,
        fetchedAt,
        updatedAt: fetchedAt
      };
      saveQuotaCacheToDisk(lastQuotaResult);
      return lastQuotaResult;
    } catch (err) {
      quotaLastError = err && err.message ? err.message : 'Unknown error';
      if (unsupportedUsageRe.test(quotaLastError)) {
        refreshQuotaUsage._unsupportedBinKey = binKey;
        quotaNextAllowedAt = 0;
        quotaErrorStreak = 0;
        if (refreshQuotaUsage._unsupportedLoggedKey !== binKey) {
          refreshQuotaUsage._unsupportedLoggedKey = binKey;
          log('[Quota] Local agy CLI does not support the "usage" subcommand yet (run "agy update" to enable quota tracking).');
        }
        return {
          ok: true,
          available: false,
          stale: false,
          agyFound: true,
          reason: 'agy_usage_unsupported',
          description: '',
          groups: [],
          fetchedAt: 0,
          updatedAt: Date.now(),
          lastError: 'Update agy CLI ("agy update") to enable quota monitoring'
        };
      }
      if (signInRequiredRe.test(quotaLastError)) {
        const authBackoffMs = 15 * 60_000;
        agyCliAuthState = 'sign_in_required';
        quotaNextAllowedAt = Date.now() + authBackoffMs;
        quotaErrorStreak = 0;
        if (refreshQuotaUsage._signInLoggedKey !== binKey) {
          refreshQuotaUsage._signInLoggedKey = binKey;
          log('[Quota] Local agy CLI is not signed in yet; pausing optional quota polling for 15m (sign in via agy CLI to enable).');
        }
        return {
          ok: true,
          available: false,
          stale: false,
          agyFound: true,
          reason: 'agy_sign_in_required',
          description: '',
          groups: [],
          fetchedAt: 0,
          updatedAt: Date.now(),
          retryAfterMs: authBackoffMs,
          lastError: 'Sign in via agy CLI to enable account quota monitoring'
        };
      }
      if (regionBlockedRe.test(quotaLastError)) {
        const regionBackoffMs = 10 * 60_000;
        agyCliAuthState = 'region_blocked';
        quotaNextAllowedAt = Date.now() + regionBackoffMs;
        quotaErrorStreak = 0;
        if (refreshQuotaUsage._regionBlockedLoggedKey !== binKey) {
          refreshQuotaUsage._regionBlockedLoggedKey = binKey;
          log('[Quota] AGY CLI quota endpoint blocked by region/VPN; pausing 5h/1w polling for 10m.');
        }
        return {
          ok: true,
          available: false,
          stale: false,
          agyFound: true,
          reason: 'agy_region_blocked',
          description: '',
          groups: [],
          fetchedAt: 0,
          updatedAt: Date.now(),
          retryAfterMs: regionBackoffMs,
          lastError: 'Google blocked AGY CLI 5h/1w quota check by region/VPN'
        };
      }
      quotaErrorStreak += 1;
      const stepIdx = Math.min(quotaErrorStreak - 1, QUOTA_BACKOFF_STEPS_MS.length - 1);
      const backoffMs = QUOTA_BACKOFF_STEPS_MS[stepIdx];
      quotaNextAllowedAt = Date.now() + backoffMs;
      if (!background || quotaErrorStreak === 1 || quotaErrorStreak === 3) {
        log(`[Quota] agy usage failed (#${quotaErrorStreak}, backoff ${Math.round(backoffMs / 60000)}m): ${quotaLastError}`);
      }
      if (background && typeof isPrimaryUiInstance !== 'undefined' && isPrimaryUiInstance &&
          !(typeof IS_TEST_MINIMAL !== 'undefined' && IS_TEST_MINIMAL) &&
          typeof schedulePrimaryOneShot === 'function' &&
          typeof QUOTA_POLL_INTERVAL_MS === 'number' &&
          quotaErrorStreak <= 2 && backoffMs < QUOTA_POLL_INTERVAL_MS && !refreshQuotaUsage._retryTimer) {
        refreshQuotaUsage._retryTimer = schedulePrimaryOneShot(() => {
          refreshQuotaUsage._retryTimer = null;
          if (!isPrimaryUiInstance) return;
          if ((getSettings().toolkitSettings || {}).quotaEnabled === false) return;
          if (!contextStreams.size && (!lastUiHeartbeatAt || (Date.now() - lastUiHeartbeatAt) > 5 * 60 * 1000)) return;
          refreshQuotaUsage({ background: true }).catch(() => {});
        }, backoffMs + 500);
      }
      return buildQuotaFallbackPayload(quotaLastError, true, lastQuotaResult, backoffMs);
    }
  })().finally(() => {
    quotaRefreshInFlight = null;
  });

  return quotaRefreshInFlight;
}

function cleanExportUserText(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let text = raw;
  const reqMatch = text.match(/<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/i);
  if (reqMatch) {
    text = reqMatch[1];
  } else {
    text = text.replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/gi, '');
    text = text.replace(/<CONTEXT_SUMMARY>[\s\S]*?<\/CONTEXT_SUMMARY>/gi, '');
  }
  return text.trim();
}

function exportConversationToMarkdown(convId) {
  if (!convId || !UUID_V4_RE.test(convId)) return null;
  const fullPath = path.join(ANTIGRAVITY_BRAIN_DIR, convId, '.system_generated', 'logs', 'transcript_full.jsonl');
  const compactPath = path.join(ANTIGRAVITY_BRAIN_DIR, convId, '.system_generated', 'logs', 'transcript.jsonl');
  const tPath = fs.existsSync(fullPath) ? fullPath : compactPath;
  if (!fs.existsSync(tPath)) return null;

  const lines = fs.readFileSync(tPath, 'utf8').split('\n');
  const turns = [];
  for (const line of lines) {
    if (!line || (!line.includes('"USER_INPUT"') && !line.includes('"PLANNER_RESPONSE"'))) continue;
    try {
      const obj = JSON.parse(line);
      if (obj.type === 'USER_INPUT' && obj.source === 'USER_EXPLICIT' && typeof obj.content === 'string') {
        const cleaned = cleanExportUserText(obj.content);
        if (cleaned) {
          turns.push({ role: 'User', time: obj.created_at || '', text: cleaned });
        }
      } else if (obj.type === 'PLANNER_RESPONSE' && typeof obj.content === 'string' && obj.content.trim()) {
        // Only export visible assistant prose turns (skip intermediate tool-only turns with empty content)
        turns.push({ role: 'Assistant', model: obj.model || '', time: obj.created_at || '', text: obj.content.trim() });
      }
    } catch (e) {}
  }

  if (!turns.length) return null;
  const out = [
    `# AntiGravity Conversation Export`,
    ``,
    `- **Conversation ID:** \`${convId}\``,
    `- **Exported:** ${new Date().toISOString()}`,
    `- **Messages:** ${turns.length}`,
    ``,
    `---`,
    ``
  ];
  for (const t of turns) {
    const meta = [t.model ? `\`${t.model}\`` : '', t.time ? t.time.replace('T', ' ').replace(/\.\d+Z$|Z$/, ' UTC') : ''].filter(Boolean).join(' · ');
    out.push(`## ${t.role === 'User' ? '👤 User' : '🤖 Assistant'}${meta ? ` (${meta})` : ''}`);
    out.push('');
    out.push(t.text);
    out.push('');
    out.push('---');
    out.push('');
  }
  return out.join('\n');
}

// ---------------------------------------------------------------------------
// Fast Local Conversation Search Engine (SQLite FTS5 + live transcript reader)
// Shared by both the Toolkit UI (/search-chats) and MCP agents (search_conversations)
// ---------------------------------------------------------------------------
let __nodeSqliteMod = undefined;
async function getNodeSqliteModule() {
  if (__nodeSqliteMod !== undefined) return __nodeSqliteMod;
  try {
    __nodeSqliteMod = await import('node:sqlite');
  } catch (e) {
    __nodeSqliteMod = null;
  }
  return __nodeSqliteMod;
}

const __cleanTurnsCache = new Map();

function readCleanConversationTurns(convId) {
  if (!convId || !UUID_V4_RE.test(convId)) return null;
  const compactPath = path.join(ANTIGRAVITY_BRAIN_DIR, convId, '.system_generated', 'logs', 'transcript.jsonl');
  const fullPath = path.join(ANTIGRAVITY_BRAIN_DIR, convId, '.system_generated', 'logs', 'transcript_full.jsonl');
  const tPath = fs.existsSync(compactPath) ? compactPath : (fs.existsSync(fullPath) ? fullPath : null);
  if (!tPath) return null;
  let st;
  try {
    st = fs.statSync(tPath);
  } catch (e) {
    return null;
  }
  const cacheKey = `${convId}:${st.size}:${Math.floor(st.mtimeMs)}`;
  const cached = __cleanTurnsCache.get(cacheKey);
  if (cached) return cached;

  const turns = [];
  let titleGuess = '';
  try {
    // Cap raw read at 32 MB tail for safety on extreme logs while covering virtually all transcripts completely
    let raw;
    if (st.size > 33554432) {
      const fd = fs.openSync(tPath, 'r');
      const buf = Buffer.alloc(33554432);
      try { fs.readSync(fd, buf, 0, buf.length, st.size - buf.length); } finally { fs.closeSync(fd); }
      raw = buf.toString('utf8');
      const nl = raw.indexOf('\n');
      if (nl >= 0) raw = raw.slice(nl + 1);
    } else {
      raw = fs.readFileSync(tPath, 'utf8');
    }
    const lines = raw.split('\n');
    for (const line of lines) {
      if (!line || (!line.includes('"USER_INPUT"') && !line.includes('"PLANNER_RESPONSE"'))) continue;
      let obj;
      try { obj = JSON.parse(line); } catch (e) { continue; }
      if (!obj || typeof obj.content !== 'string') continue;
      const stepIndex = Number(obj.step_index || 0);
      const time = obj.created_at || '';
      if (obj.type === 'USER_INPUT' && obj.source === 'USER_EXPLICIT') {
        const cleaned = cleanExportUserText(obj.content);
        if (cleaned) {
          if (!titleGuess) titleGuess = cleaned.replace(/\s+/g, ' ').trim().slice(0, 72);
          turns.push({ stepIndex, role: 'user', time, model: '', text: cleaned });
        }
      } else if (obj.type === 'PLANNER_RESPONSE' && obj.content.trim()) {
        turns.push({ stepIndex, role: 'agent', time, model: String(obj.model || ''), text: obj.content.trim() });
      }
    }
  } catch (e) {
    return null;
  }

  const entry = { convId, titleGuess, updatedAt: new Date(st.mtimeMs).toISOString(), turns };
  if (__cleanTurnsCache.size >= 12) {
    const oldest = __cleanTurnsCache.keys().next().value;
    if (oldest) __cleanTurnsCache.delete(oldest);
  }
  __cleanTurnsCache.set(cacheKey, entry);
  return entry;
}

const SEARCH_STOPWORDS = new Set([
  // RU common function words
  'и','в','во','не','что','он','на','я','с','со','как','а','то','все','всё','она','так','его','но','да','ты','к','у','же','вы','за','бы','по','только','ее','её','мне','было','вот','от','меня','еще','ещё','нет','о','из','ему','теперь','когда','даже','ну','вдруг','ли','если','уже','или','ни','быть','был','него','до','вас','опять','уж','вам','ведь','там','потом','себя','ничего','ей','может','они','тут','где','есть','надо','ней','для','мы','тебя','их','чем','была','сам','чтоб','без','будто','чего','раз','тоже','себе','под','будет','тогда','кто','этот','того','потому','этого','какой','совсем','ним','здесь','этом','один','почти','мой','тем','чтобы','нее','неё','сейчас','были','куда','зачем','всех','никогда','можно','при','наконец','об','другой','хоть','после','над','больше','тот','через','эти','нас','про','всего','них','какая','много','разве','эту','моя','хорошо','свою','этой','перед','иногда','лучше','чуть','том','нельзя','такой','им','более','всегда','конечно','всю','между','это','нам','просто','очень',
  // EN common function words
  'the','and','for','with','that','this','from','are','was','were','have','has','had','not','but','what','how','does','did','can','could','would','should','will','about','into','your','our','you','they','them','their','there','here','where','when','why','which','who','whom','any','all','some','just','only','also','very','than','then','too','out','off','over','under','again','once','been','being','both','each','few','more','most','other','such','own','same','its','it','is','in','on','at','to','of','by','as','or','an','be','do','we','me','my','us'
]);

const RU_SUFFIX_RE = /(?:иями|ями|ами|ого|его|ому|ему|ыми|ими|овать|ировать|ения|ания|ение|ание|ость|ство|иться|ться|лись|лась|лось|или|али|яли|ели|оли|ую|юю|ой|ей|ый|ий|ая|яя|ое|ее|ые|ие|ов|ев|ом|ем|ам|ям|ах|ях|у|ю|а|я|е|и|ы|о)$/i;
const RU_SECOND_SUFFIX_RE = /(?:ов|ев|нн|ск|ическ|ал|ел|ил|ова|ирова)$/i;
const EN_SUFFIX_RE = /(?:ations|ation|ings|ing|ions|ion|ments|ment|ness|ities|ity|ies|ied|ed|es|s)$/i;

function stemSearchTerm(word) {
  const w = String(word || '').toLowerCase().trim();
  if (w.length < 5 || w.includes('_') || /\d/.test(w)) return w;
  if (/^[а-яё]+$/i.test(w)) {
    let s = w.replace(/ё/g, 'е');
    const s1 = s.replace(RU_SUFFIX_RE, '');
    if (s1.length >= 4) {
      s = s1;
      if (s.length >= 7) {
        const s2 = s.replace(RU_SECOND_SUFFIX_RE, '');
        if (s2.length >= 4) s = s2;
      }
    }
    return s;
  }
  if (/^[a-z]+$/i.test(w)) {
    const s1 = w.replace(EN_SUFFIX_RE, '');
    if (s1.length >= 4) return s1;
  }
  return w;
}

function extractSearchTerms(rawQuery, useSmartStem = true) {
  const clean = String(rawQuery || '').trim();
  if (!clean) return { rawTerms: [], stemmedTerms: [] };
  const matches = clean.match(/[\p{L}\p{N}_]+/gu) || [];
  const allSeen = new Set();
  const allRaw = [];
  for (const m of matches) {
    const lw = m.toLowerCase();
    if (!allSeen.has(lw)) {
      allSeen.add(lw);
      allRaw.push(lw);
    }
  }
  const filtered = useSmartStem
    ? allRaw.filter((t) => (t.length >= 2 || /\d/.test(t)) && !SEARCH_STOPWORDS.has(t))
    : allRaw;
  const chosenRaw = (filtered.length > 0 ? filtered : allRaw).slice(0, 10);
  const stemSeen = new Set();
  const stemmedTerms = [];
  for (const t of chosenRaw) {
    const st = useSmartStem ? stemSearchTerm(t) : t;
    if (!stemSeen.has(st)) {
      stemSeen.add(st);
      stemmedTerms.push(st);
    }
  }
  return { rawTerms: chosenRaw, stemmedTerms };
}

function buildFtsMatchExpr(terms, role, operator = 'AND') {
  if (!terms.length) return null;
  const op = operator === 'OR' ? ' OR ' : ' AND ';
  const parts = terms.map((t) => {
    const esc = t.replace(/"/g, '""');
    return esc.length >= 2 ? `"${esc}"*` : `"${esc}"`;
  });
  const body = parts.join(op);
  if (role === 'user') return `{user_body} : (${body})`;
  if (role === 'agent') return `{agent_body} : (${body})`;
  return `{title user_body agent_body} : (${body})`;
}

function computeRecencyBoost(isoOrSql) {
  if (!isoOrSql) return 0;
  const dt = new Date(String(isoOrSql).trim().replace(' ', 'T'));
  if (isNaN(dt.getTime())) return 0;
  const ageDays = Math.max(0, (Date.now() - dt.getTime()) / 86400000);
  return 1.15 / (1 + ageDays / 14);
}

function countMatchedTerms(textLower, terms) {
  let c = 0;
  for (const t of terms) {
    if (t && textLower.includes(t)) c++;
  }
  return c;
}

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildHighlightSnippet(text, terms, maxLen = 220) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  if (!flat) return { snippet: '', matchAnchor: '' };
  const lower = flat.toLowerCase();
  let firstPos = -1;
  for (const t of terms) {
    const idx = lower.indexOf(t);
    if (idx !== -1 && (firstPos === -1 || idx < firstPos)) firstPos = idx;
  }
  if (firstPos === -1) firstPos = 0;
  const start = Math.max(0, firstPos - 65);
  const end = Math.min(flat.length, start + maxLen);
  let slice = flat.slice(start, end);
  const anchorStart = Math.max(0, firstPos - 18);
  const matchAnchor = flat.slice(anchorStart, Math.min(flat.length, anchorStart + 72)).trim();
  if (terms.length > 0) {
    const re = new RegExp('(' + terms.map(escapeRegExp).join('|') + ')', 'gi');
    slice = slice.replace(re, '[[$1]]');
  }
  const prefix = start > 0 ? '…' : '';
  const suffix = end < flat.length ? '…' : '';
  return { snippet: prefix + slice + suffix, matchAnchor };
}

function parseWorkspaceLabel(workspaceUrisRaw) {
  if (!workspaceUrisRaw || typeof workspaceUrisRaw !== 'string') return '';
  try {
    const arr = JSON.parse(workspaceUrisRaw);
    if (Array.isArray(arr) && arr.length > 0) {
      const u = decodeURIComponent(String(arr[0] || '')).replace(/^file:\/\/\/?/i, '').replace(/\/+$/, '');
      const segs = u.split(/[\\/]/).filter(Boolean);
      return segs.length ? segs[segs.length - 1] : '';
    }
  } catch (e) {}
  return '';
}

function cleanSnippetText(rawSnip) {
  if (!rawSnip) return '';
  return String(rawSnip)
    .replace(/<USER_REQUEST>|<\/USER_REQUEST>|<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>|<CONTEXT_SUMMARY>[\s\S]*?<\/CONTEXT_SUMMARY>/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function searchSingleConversationLive(convId, terms, role, limit, titleOverride = '', allowSoftOr = true) {
  const data = readCleanConversationTurns(convId);
  if (!data || !data.turns.length) return [];
  const exactHits = [];
  const softHits = [];
  const minSoft = terms.length >= 3 ? Math.max(2, Math.ceil(terms.length * 0.5)) : 1;

  for (let i = data.turns.length - 1; i >= 0; i--) {
    const t = data.turns[i];
    if (role === 'user' && t.role !== 'user') continue;
    if (role === 'agent' && t.role !== 'agent') continue;
    const lw = t.text.toLowerCase().replace(/ё/g, 'е');
    const matched = countMatchedTerms(lw, terms);
    if (matched === 0) continue;
    const isAll = matched === terms.length;
    if (!isAll && (!allowSoftOr || matched < minSoft)) continue;
    const { snippet, matchAnchor } = buildHighlightSnippet(t.text, terms, 220);
    const hit = {
      convId,
      title: titleOverride || data.titleGuess || convId.slice(0, 8),
      updatedAt: t.time || data.updatedAt,
      role: t.role,
      stepIndex: t.stepIndex,
      turnIndex: i,
      snippet,
      matchAnchor,
      isCurrent: true,
      workspace: '',
      _matched: matched
    };
    if (isAll) {
      exactHits.push(hit);
      if (exactHits.length >= limit) break;
    } else if (softHits.length < limit * 2) {
      softHits.push(hit);
    }
  }
  if (exactHits.length >= limit) return exactHits.slice(0, limit);
  softHits.sort((a, b) => (b._matched - a._matched) || (b.stepIndex - a.stepIndex));
  const combined = exactHits.concat(softHits).slice(0, limit);
  return combined.map(({ _matched, ...rest }) => rest);
}

function getSearchCapabilitiesSnapshot(smartSearch = true, graphEnabled = true, vectorMeta = null, rerankActive = false) {
  return {
    fts5: true,
    smartStemAndFallback: !!smartSearch,
    vector: !!(vectorMeta && vectorMeta.available),
    vectorModel: (vectorMeta && vectorMeta.modelId) ? vectorMeta.modelId : '',
    vectorIndexedDocs: (vectorMeta && vectorMeta.indexedDocs) ? Number(vectorMeta.indexedDocs) : 0,
    graph: !!graphEnabled,
    rerank: !!rerankActive
  };
}

function fuseFtsAndVectorRrf(ftsItems, vecItems, opts = {}) {
  const exactCount = Number(opts.exactCount || 0);
  const limit = Number(opts.limit || 25);
  const workspaceHint = String(opts.workspaceHint || '').toLowerCase();
  const graphBoostMap = opts.graphBoostMap || null;
  const convId = String(opts.convId || '');
  const singleConvMode = !!opts.singleConvMode;
  const minCosine = Number(opts.minCosine || 0.5);

  const byKey = new Map();
  const makeKey = (item) => singleConvMode ? `${item.convId}:${item.stepIndex}` : item.convId;

  for (let i = 0; i < ftsItems.length; i++) {
    const item = ftsItems[i];
    const key = makeKey(item);
    const isExact = i < exactCount;
    const rank = i + 1;
    // Exact AND matches carry high fidelity so code identifiers & exact phrases stay Top-1;
    // weak smart-or fallback items receive lighter weight so strong semantic hits can win cleanly
    const ftsBase = isExact ? (1.05 / (50 + rank)) + 0.011 : (0.72 / (50 + rank));
    if (!byKey.has(key)) {
      byKey.set(key, {
        item: { ...item, matchSource: 'fts5' },
        ftsScore: ftsBase,
        vecScore: 0,
        ftsRank: rank,
        vecRank: 999,
        inFts: true,
        inVec: false,
        isExactFts: isExact,
        cosine: 0
      });
    }
  }

  for (let j = 0; j < vecItems.length; j++) {
    const v = vecItems[j];
    const key = makeKey(v);
    const rank = j + 1;
    const cos = Number(v.cosine || 0);
    const cosMargin = Math.max(0, cos - minCosine);
    const strongBonus = (exactCount === 0 && v.isStrongSemantic) ? 0.0085 : 0;
    const rrfVec = (1.10 / (50 + rank)) + strongBonus + (cosMargin * 0.055);
    const existing = byKey.get(key);
    if (existing) {
      existing.vecScore = Math.max(existing.vecScore, rrfVec);
      existing.vecRank = Math.min(existing.vecRank, rank);
      existing.inVec = true;
      existing.cosine = Math.max(existing.cosine, cos);
      existing.item.matchSource = 'hybrid';
      existing.item.cosine = existing.cosine;
    } else {
      byKey.set(key, {
        item: {
          ...v,
          matchSource: 'semantic'
        },
        ftsScore: 0,
        vecScore: rrfVec,
        ftsRank: 999,
        vecRank: rank,
        inFts: false,
        inVec: true,
        isExactFts: false,
        cosine: cos
      });
    }
  }

  const fused = [];
  for (const entry of byKey.values()) {
    let consensusBonus = 0;
    if (entry.inFts && entry.inVec) {
      consensusBonus = (entry.isExactFts || (entry.ftsRank <= 6 && entry.vecRank <= 6)) ? 0.008 : 0.0025;
    }
    const recencyMicro = computeRecencyBoost(entry.item.updatedAt) * 0.0012;
    const wsMicro = (workspaceHint && entry.item.workspace && entry.item.workspace.toLowerCase().includes(workspaceHint)) ? 0.004 : 0;
    const graphMicro = ((graphBoostMap && graphBoostMap.get(entry.item.convId)) || 0) * 0.0018;
    const curMicro = (!singleConvMode && convId && entry.item.convId === convId) ? 0.0005 : 0;
    const finalScore = entry.ftsScore + entry.vecScore + consensusBonus + recencyMicro + wsMicro + graphMicro + curMicro;
    fused.push({ score: finalScore, item: entry.item });
  }

  fused.sort((a, b) => b.score - a.score);
  return fused.slice(0, limit).map((x) => x.item);
}

async function searchConversationMemory(opts) {
  const scope = opts.scope || 'all';
  const id = (opts.convId || '').replace(/^agy:/, '');
  if (!['project', 'all', 'current'].includes(scope)) return { ok: false, error: 'invalid_scope', results: [] };
  if (scope === 'current' && !id) return { ok: false, error: 'conversation_required', results: [] };
  if (sharedMemory) return sharedMemory.search(opts);
  // The old local FTS index has no project boundary. Never retry a scoped
  // request with a wider filter, even when the Core endpoint is offline.
  if (scope === 'project' || (scope === 'current' && !UUID_V4_RE.test(id)) ||
      (opts.sources && !opts.sources.includes('agy'))) {
    return { ok: false, error: 'scope_requires_crossmem', results: [] };
  }
  return searchConversationsLocal({ ...opts, convId: id });
}

async function relatedConversationMemory(convId, opts) {
  if (sharedMemory) return sharedMemory.related(convId, opts);
  if (!fs.existsSync(MEMORY_GRAPH_DB)) await legacyGraph.syncMemoryGraph(MEMORY_GRAPH_DB);
  return legacyGraph.getRelatedConversations(MEMORY_GRAPH_DB, convId, opts);
}

async function readConversationMemory(opts) {
  if (sharedMemory) return sharedMemory.turns(opts);
  return readConversationTurnsWindow(opts);
}

async function searchConversationsLocal(opts = {}) {
  const t0 = Date.now();
  const rawQuery = String(opts.query || '').trim();
  const scope = opts.scope || 'all';
  if (!['all', 'current'].includes(scope)) return { ok: false, error: 'invalid_scope', results: [] };
  const convId = (opts.convId && UUID_V4_RE.test(opts.convId)) ? opts.convId : '';
  const role = (opts.role === 'user' || opts.role === 'agent') ? opts.role : 'all';
  const includeSubagents = !!opts.includeSubagents;
  const workspaceHint = String(opts.workspace || '').trim().toLowerCase();
  const smartSearch = opts.smart !== false;
  const graphEnabled = opts.graph !== false;
  const vectorRequested = opts.vector === true;
  const vectorModel = normalizeVectorProfile(opts.vectorModel);
  const rerankRequested = opts.rerank === true;
  const limit = Math.max(1, Math.min(50, parseInt(opts.limit, 10) || 25));
  const candidatePoolCap = (rerankRequested && scope === 'all') ? Math.max(limit, 12) : limit;
  let capabilities = getSearchCapabilitiesSnapshot(smartSearch, graphEnabled, null, false);
  const graphBoostMap = (scope === 'all' && graphEnabled && convId)
    ? await legacyGraph.getGraphBoostMap(MEMORY_GRAPH_DB, convId)
    : null;

  const { rawTerms, stemmedTerms } = extractSearchTerms(rawQuery, smartSearch);
  const terms = stemmedTerms;
  if (!terms.length && !(vectorRequested && rawQuery.length >= 2)) {
    return { ok: true, engine: 'none', matchMode: 'none', capabilities, elapsedMs: 0, total: 0, results: [] };
  }

  const vecPromise = (vectorRequested && rawQuery.length >= 2)
    ? legacyVectors.searchVectorsLocal(MEMORY_VECTOR_RUNTIME_DIR, MEMORY_VECTORS_DB, {
        query: rawQuery,
        modelProfile: vectorModel,
        scope,
        convId,
        role,
        includeSubagents,
        limit: Math.max(limit, 15)
      }).catch(() => ({ ok: false, available: false, results: [] }))
    : Promise.resolve({ ok: false, available: false, results: [] });

  const runFtsRows = (db, expr, extraWhere, extraParams, cap) => {
    const sql = `
      SELECT
        f.conversation_id,
        f.chunk_first_step,
        f.chunk_last_step,
        bm25(conversations_fts) AS bm25_rank,
        s.title,
        s.preview,
        s.last_modified_time,
        s.workspace_uris,
        s.parent_conversation_id,
        s.agent_name,
        snippet(conversations_fts, 13, '[[', ']]', '…', 24) AS u_snip,
        snippet(conversations_fts, 14, '[[', ']]', '…', 24) AS a_snip
      FROM conversations_fts f
      LEFT JOIN conversation_summaries s ON s.conversation_id = f.conversation_id
      WHERE conversations_fts MATCH ?
        ${extraWhere}
      ORDER BY bm25(conversations_fts)
      LIMIT ?
    `;
    return db.prepare(sql).all(expr, ...extraParams, cap);
  };

  const scoreAndMapFtsRows = (rows, isSoftOrMode, singleConvMode) => {
    const scored = [];
    const minCoverageCount = (!isSoftOrMode || terms.length <= 2) ? 1 : Math.max(2, Math.ceil(terms.length * 0.4));
    for (const r of rows) {
      const cid = String(r.conversation_id || '');
      if (!cid) continue;
      const uSnip = cleanSnippetText(r.u_snip);
      const aSnip = cleanSnippetText(r.a_snip);
      const uHasHit = uSnip.includes('[[');
      const aHasHit = aSnip.includes('[[');
      let hitRole = 'agent';
      let chosenSnip = aSnip || uSnip;
      if (role === 'user' || (role === 'all' && uHasHit && !aHasHit)) {
        hitRole = 'user';
        chosenSnip = uSnip || aSnip;
      } else if (role === 'agent' || aHasHit) {
        hitRole = 'agent';
        chosenSnip = aSnip || uSnip;
      }
      const matchAnchor = chosenSnip.replace(/\[\[|\]\]/g, '').replace(/^…|…$/g, '').trim().slice(0, 72);
      const cleanTitle = String(r.title || '').trim()
        || cleanExportUserText(String(r.preview || '')).replace(/\s+/g, ' ').trim().slice(0, 76)
        || matchAnchor.slice(0, 60)
        || cid.slice(0, 8);
      const ws = parseWorkspaceLabel(r.workspace_uris);

      const titleLower = (String(r.title || '') + ' ' + cleanTitle).toLowerCase().replace(/ё/g, 'е');
      const bodyLower = (uSnip + ' ' + aSnip + ' ' + String(r.preview || '')).toLowerCase().replace(/ё/g, 'е');
      const combinedLower = titleLower + ' ' + bodyLower + ' ' + ws.toLowerCase();
      const matchedCount = countMatchedTerms(combinedLower, terms);
      const titleHits = countMatchedTerms(titleLower, terms);

      if (isSoftOrMode && matchedCount < minCoverageCount && titleHits === 0) continue;

      const bm25Mag = Math.log1p(Math.abs(Number(r.bm25_rank || 0)));
      const effectiveCoverage = isSoftOrMode
        ? (matchedCount / Math.max(1, terms.length))
        : (1.0 + 0.15 * (matchedCount / Math.max(1, terms.length)));
      const coverageScore = effectiveCoverage * 7.5;
      const titleScore = titleHits * 2.4;
      const exactBonus = isSoftOrMode ? 0 : 4.0;
      const recencyScore = computeRecencyBoost(r.last_modified_time);
      const wsScore = (workspaceHint && ws && ws.toLowerCase().includes(workspaceHint)) ? 1.4 : 0;
      const graphBoost = (graphBoostMap && graphBoostMap.get(cid)) || 0;
      const curBonus = (!singleConvMode && convId && cid === convId) ? 0.35 : 0;
      const totalScore = exactBonus + coverageScore + titleScore + bm25Mag + recencyScore + wsScore + graphBoost + curBonus;

      scored.push({
        score: totalScore,
        item: {
          convId: cid,
          title: cleanTitle,
          updatedAt: String(r.last_modified_time || ''),
          role: hitRole,
          stepIndex: Number(r.chunk_first_step || 0),
          stepEnd: Number(r.chunk_last_step || 0),
          snippet: chosenSnip,
          matchAnchor,
          isCurrent: !!(convId && cid === convId),
          isSubagent: !!r.parent_conversation_id,
          agentName: String(r.agent_name || ''),
          workspace: ws
        }
      });
    }
    scored.sort((a, b) => b.score - a.score);
    const perConvCount = new Map();
    const maxPerConv = singleConvMode ? limit : 2;
    const out = [];
    for (const s of scored) {
      const cid = s.item.convId;
      const cnt = perConvCount.get(cid) || 0;
      if (cnt >= maxPerConv) continue;
      perConvCount.set(cid, cnt + 1);
      out.push(s.item);
      if (out.length >= (singleConvMode ? limit : candidatePoolCap)) break;
    }
    return { out, perConvCount };
  };

  // Scope: current conversation — combine full SQLite FTS5 (covers 100% of giant >32MB chats) + live transcript tail (latest seconds)
  if (scope === 'current') {
    if (!convId) return { ok: true, engine: 'transcript', matchMode: 'none', capabilities, elapsedMs: Date.now() - t0, total: 0, results: [] };
    let titleOverride = '';
    let ftsHits = [];
    let matchMode = 'exact';
    const sqlite = await getNodeSqliteModule();
    if (sqlite && fs.existsSync(ANTIGRAVITY_SUMMARIES_DB)) {
      let db = null;
      try {
        db = new sqlite.DatabaseSync(ANTIGRAVITY_SUMMARIES_DB, { readOnly: true });
        const row = db.prepare('SELECT title, preview FROM conversation_summaries WHERE conversation_id = ?').get(convId);
        if (row) titleOverride = (row.title || cleanExportUserText(row.preview || '') || '').replace(/\s+/g, ' ').trim().slice(0, 80);
        if (terms.length > 0) {
          const andExpr = buildFtsMatchExpr(terms, role, 'AND');
          let rows = runFtsRows(db, andExpr, 'AND f.conversation_id = ?', [convId], limit * 2);
          let softUsed = false;
          if (smartSearch && rows.length < Math.min(3, limit) && terms.length >= 2) {
            const orExpr = buildFtsMatchExpr(terms, role, 'OR');
            const orRows = runFtsRows(db, orExpr, 'AND f.conversation_id = ?', [convId], limit * 3);
            const seenChunks = new Set(rows.map((x) => `${x.chunk_first_step}:${x.chunk_last_step}`));
            for (const rr of orRows) {
              const k = `${rr.chunk_first_step}:${rr.chunk_last_step}`;
              if (!seenChunks.has(k)) {
                rows.push(rr);
                seenChunks.add(k);
              }
            }
            if (rows.length > 0 && orRows.length > 0) softUsed = true;
          }
          ftsHits = scoreAndMapFtsRows(rows, softUsed, true).out;
          if (softUsed) matchMode = 'smart-or';
        }
      } catch (e) {
      } finally {
        if (db) try { db.close(); } catch (e) {}
      }
    }
    const liveHits = terms.length > 0 ? searchSingleConversationLive(convId, terms, role, limit, titleOverride, smartSearch) : [];
    // Merge live hits first (exact stepIndex & freshest turns), then FTS hits for older chunks beyond 32MB tail
    const merged = [];
    const seenSteps = new Set();
    for (const h of liveHits) {
      seenSteps.add(h.stepIndex);
      merged.push(h);
    }
    for (const fh of ftsHits) {
      if (merged.length >= limit) break;
      const alreadyCovered = liveHits.some((lh) => lh.stepIndex >= fh.stepIndex && lh.stepIndex <= (fh.stepEnd || fh.stepIndex));
      if (!alreadyCovered && !seenSteps.has(fh.stepIndex)) {
        merged.push(fh);
      }
    }
    const vecRes = await vecPromise;
    let finalCurrent = merged.slice(0, limit);
    let curEngine = ftsHits.length > 0 ? 'fts5+transcript' : 'transcript';
    if (vecRes && vecRes.ok && vecRes.available) {
      capabilities = getSearchCapabilitiesSnapshot(smartSearch, graphEnabled, vecRes);
      if (vecRes.results && vecRes.results.length > 0) {
        finalCurrent = fuseFtsAndVectorRrf(merged, vecRes.results, {
          exactCount: matchMode === 'exact' ? merged.length : liveHits.length,
          limit,
          convId,
          minCosine: vecRes.minCosine,
          singleConvMode: true
        });
        curEngine = 'hybrid-rrf';
        matchMode = merged.length > 0 ? 'fts5+vector' : 'vector-semantic';
      }
    }
    return {
      ok: true,
      engine: curEngine,
      matchMode,
      capabilities,
      elapsedMs: Date.now() - t0,
      total: finalCurrent.length,
      results: finalCurrent
    };
  }

  // Scope: ALL conversations — native SQLite FTS5 with smart stemming, stopwords, AND->OR fallback, title & recency boost + optional ONNX Vector RRF
  const sqlite = await getNodeSqliteModule();
  if (sqlite && fs.existsSync(ANTIGRAVITY_SUMMARIES_DB)) {
    let db = null;
    try {
      db = new sqlite.DatabaseSync(ANTIGRAVITY_SUMMARIES_DB, { readOnly: true });
      const subFilter = includeSubagents ? '' : "AND COALESCE(s.parent_conversation_id, '') = ''";
      const fetchCap = Math.min(160, Math.max(40, limit * 4));
      let matchMode = 'exact';
      let scoredCombined = [];
      let exactCount = 0;
      const perConvCount = new Map();

      if (terms.length > 0) {
        const andExpr = buildFtsMatchExpr(terms, role, 'AND');
        const andRows = runFtsRows(db, andExpr, subFilter, [], fetchCap);
        const exactMapped = scoreAndMapFtsRows(andRows, false, false);
        scoredCombined = exactMapped.out;
        exactCount = scoredCombined.length;
        for (const [k, v] of exactMapped.perConvCount.entries()) perConvCount.set(k, v);

        // Smart OR fallback ONLY when strict AND yields zero (or 1) results (avoids slow OR scan when exact matches already exist)
        if (smartSearch && scoredCombined.length < 2 && terms.length >= 2) {
          const orTerms = terms.filter((t) => t.length >= 3);
          const orExpr = buildFtsMatchExpr(orTerms.length >= 2 ? orTerms : terms, role, 'OR');
          const orRows = runFtsRows(db, orExpr, subFilter, [], Math.min(100, fetchCap + 20));
          const softMapped = scoreAndMapFtsRows(orRows, true, false);
          for (const item of softMapped.out) {
            const cnt = perConvCount.get(item.convId) || 0;
            if (cnt >= 2) continue;
            const dup = scoredCombined.some((e) => e.convId === item.convId && e.stepIndex === item.stepIndex);
            if (dup) continue;
            perConvCount.set(item.convId, cnt + 1);
            scoredCombined.push(item);
            if (scoredCombined.length >= candidatePoolCap) break;
          }
          if (andRows.length === 0 && scoredCombined.length > 0) matchMode = 'smart-or';
          else if (scoredCombined.length > exactMapped.out.length) matchMode = 'exact+smart-or';
        }
      }

      // If the active chat has fresh turns not yet flushed to SQLite FTS, prepend top live hit if absent
      if (convId && terms.length > 0 && !perConvCount.has(convId)) {
        let curTitle = '';
        try {
          const row = db.prepare('SELECT title, preview FROM conversation_summaries WHERE conversation_id = ?').get(convId);
          if (row) curTitle = (row.title || cleanExportUserText(row.preview || '') || '').replace(/\s+/g, ' ').trim().slice(0, 80);
        } catch (e) {}
        const liveHits = searchSingleConversationLive(convId, terms, role, 1, curTitle, smartSearch);
        if (liveHits.length > 0) {
          scoredCombined.unshift(liveHits[0]);
          exactCount++;
          if (scoredCombined.length > candidatePoolCap) scoredCombined.pop();
        }
      }

      const vecRes = await vecPromise;
      let finalResults = scoredCombined;
      let engineName = 'fts5';
      if (vecRes && vecRes.ok && vecRes.available) {
        capabilities = getSearchCapabilitiesSnapshot(smartSearch, graphEnabled, vecRes, false);
        if (vecRes.results && vecRes.results.length > 0) {
          finalResults = fuseFtsAndVectorRrf(scoredCombined, vecRes.results, {
            exactCount,
            limit: candidatePoolCap,
            workspaceHint,
            graphBoostMap,
            convId,
            minCosine: vecRes.minCosine,
            singleConvMode: false
          });
          engineName = 'hybrid-rrf';
          matchMode = scoredCombined.length > 0 ? 'fts5+vector' : 'vector-semantic';
        }
      }

      // Optional Layer 4: Cross-Encoder Precision Reranker via BYOK gemini-decision-1 (1 RPD per search, graceful fallback)
      if (rerankRequested && rawQuery.length >= 4 && finalResults.length >= 2) {
        const rr = await rerankSearchResultsWithGemini(BYOK_SECRETS_FILE, BYOK_USAGE_FILE, {
          query: rawQuery,
          results: finalResults,
          maxCandidates: 12,
          limit
        });
        if (rr && rr.ok && Array.isArray(rr.results)) {
          finalResults = rr.results;
          capabilities = getSearchCapabilitiesSnapshot(smartSearch, graphEnabled, vecRes && vecRes.ok ? vecRes : null, true);
          engineName = `${engineName}+rerank`;
          matchMode = `${matchMode}+rerank`;
        } else {
          finalResults = finalResults.slice(0, limit);
        }
      } else {
        finalResults = finalResults.slice(0, limit);
      }

      return {
        ok: true,
        engine: engineName,
        matchMode,
        capabilities,
        termsUsed: rawTerms,
        elapsedMs: Date.now() - t0,
        total: finalResults.length,
        results: finalResults
      };
    } catch (err) {
      log(`[Search] SQLite FTS5 query error, falling back to transcript scan: ${err.message}`);
    } finally {
      if (db) try { db.close(); } catch (e) {}
    }
  }

  // Fallback for older Node (<22.5) without built-in node:sqlite: scan most recent transcripts with 1.5s budget
  const fallbackResults = [];
  try {
    if (fs.existsSync(ANTIGRAVITY_BRAIN_DIR)) {
      const candidates = [];
      for (const name of fs.readdirSync(ANTIGRAVITY_BRAIN_DIR)) {
        if (!UUID_V4_RE.test(name)) continue;
        const tp = path.join(ANTIGRAVITY_BRAIN_DIR, name, '.system_generated', 'logs', 'transcript.jsonl');
        try {
          const st = fs.statSync(tp);
          if (st.size > 0) candidates.push({ cid: name, mtimeMs: st.mtimeMs });
        } catch (e) {}
      }
      candidates.sort((a, b) => b.mtimeMs - a.mtimeMs);
      const deadline = Date.now() + 1500;
      for (const item of candidates.slice(0, 120)) {
        if (Date.now() > deadline || fallbackResults.length >= limit) break;
        const hits = searchSingleConversationLive(item.cid, terms, role, 1, '', smartSearch);
        if (hits.length > 0) {
          hits[0].isCurrent = !!(convId && item.cid === convId);
          fallbackResults.push(hits[0]);
        }
      }
    }
  } catch (e) {}
  return { ok: true, engine: 'transcript-fallback', matchMode: smartSearch ? 'smart-or' : 'exact', capabilities, elapsedMs: Date.now() - t0, total: fallbackResults.length, results: fallbackResults };
}

function syncSingleSkillFile(localPath, targetFilePath, label) {
  try {
    if (!fs.existsSync(localPath)) return false;
    const desired = fs.readFileSync(localPath, 'utf8');
    const targetFile = targetFilePath.endsWith('.md') ? targetFilePath : path.join(targetFilePath, 'SKILL.md');
    if (fs.existsSync(targetFile)) {
      const current = fs.readFileSync(targetFile, 'utf8');
      if (current === desired) return true;
    }
    fs.mkdirSync(path.dirname(targetFile), { recursive: true });
    fs.writeFileSync(targetFile, desired, 'utf8');
    log(`[SkillSync] Synced global skill (${label}) -> ${targetFile}`);
    return true;
  } catch (e) {
    log(`[SkillSync] Warning syncing ${label} skill: ${e.message}`);
    return false;
  }
}

const MANAGED_SKILLS = [
  {
    rel: "skills/antigravity-memory/SKILL.md",
    localPath: LOCAL_MEMORY_SKILL_FILE,
    targetDir: ANTIGRAVITY_GLOBAL_SKILL_DIR,
    targetFile: path.join(ANTIGRAVITY_GLOBAL_SKILL_DIR, "SKILL.md"),
    label: "antigravity-memory"
  },
  {
    rel: "skills/antigravity-memory/references/retrieval-strategies.md",
    localPath: LOCAL_MEMORY_REF_FILE,
    targetDir: path.join(ANTIGRAVITY_GLOBAL_SKILL_DIR, "references"),
    targetFile: path.join(ANTIGRAVITY_GLOBAL_SKILL_DIR, "references", "retrieval-strategies.md"),
    label: "antigravity-memory/references/retrieval-strategies"
  },
  {
    rel: "skills/antigravity-decisions/SKILL.md",
    localPath: LOCAL_DECISIONS_SKILL_FILE,
    targetDir: ANTIGRAVITY_DECISIONS_SKILL_DIR,
    targetFile: path.join(ANTIGRAVITY_DECISIONS_SKILL_DIR, "SKILL.md"),
    label: "antigravity-decisions"
  },
  {
    rel: "skills/antigravity-decisions/references/schemas-and-patterns.md",
    localPath: LOCAL_DECISIONS_REF_FILE,
    targetDir: path.join(ANTIGRAVITY_DECISIONS_SKILL_DIR, "references"),
    targetFile: path.join(ANTIGRAVITY_DECISIONS_SKILL_DIR, "references", "schemas-and-patterns.md"),
    label: "antigravity-decisions/references/schemas-and-patterns"
  }
];

function syncAntigravityMemorySkill() {
  let allOk = true;
  for (const sk of MANAGED_SKILLS) {
    if (!syncSingleSkillFile(sk.localPath, sk.targetFile || sk.targetDir, sk.label)) {
      allOk = false;
    }
  }
  return allOk;
}

async function refreshAndSyncSkills(releaseTag, { onlyIfMissing = false } = {}) {
  for (const sk of MANAGED_SKILLS) {
    const dest = sk.targetFile || sk.targetDir;
    try {
      if (onlyIfMissing && fs.existsSync(sk.localPath)) {
        syncSingleSkillFile(sk.localPath, dest, sk.label);
        continue;
      }
      const tagUrl = releaseTag
        ? `https://raw.githubusercontent.com/${GITHUB_REPO}/${encodeURIComponent(releaseTag)}/${sk.rel}`
        : null;
      const rawUrl = `${GITHUB_RAW_BASE}/${sk.rel}?cb=${Date.now()}`;
      let content = null;
      if (tagUrl) {
        try {
          content = await fetchHttpsText(tagUrl);
        } catch (tagErr) {
          log(`[SkillSync] Tag raw unavailable for ${sk.rel} (${releaseTag}): ${tagErr.message}. Falling back to main raw...`);
        }
      }
      if (!content) {
        content = await fetchHttpsText(rawUrl);
      }
      if (content && content.trim().length > 0) {
        fs.mkdirSync(path.dirname(sk.localPath), { recursive: true });
        fs.writeFileSync(sk.localPath, content, 'utf8');
      }
      syncSingleSkillFile(sk.localPath, dest, sk.label);
    } catch (e) {
      log(`[SkillSync] Warning refreshing ${sk.label} (${releaseTag || 'main'}): ${e.message}`);
      syncSingleSkillFile(sk.localPath, dest, sk.label);
    }
  }
}

function normalizeLocaleTagNode(rawTag) {
  if (!rawTag || typeof rawTag !== 'string') return null;
  const tag = rawTag.trim().replace(/\..*$/, '').replace(/@.*$/, '').replace(/_/g, '-').toLowerCase();
  if (!tag || tag === 'c' || tag === 'posix') return null;
  if (tag.startsWith('zh')) {
    if (tag.includes('hant') || tag.includes('-tw') || tag.includes('-hk') || tag.includes('-mo')) {
      return 'zh-TW';
    }
    return 'zh-CN';
  }
  if (tag.startsWith('pt')) return 'pt-BR';
  if (tag.startsWith('ru') || tag.startsWith('be')) return 'ru';
  if (tag.startsWith('uk')) return 'uk';
  if (tag.startsWith('ja')) return 'ja';
  if (tag.startsWith('ko')) return 'ko';
  if (tag.startsWith('es')) return 'es';
  if (tag.startsWith('de')) return 'de';
  if (tag.startsWith('fr')) return 'fr';
  if (tag.startsWith('tr')) return 'tr';
  if (tag.startsWith('en')) return 'en';
  return null;
}

function resolveActiveUiLang() {
  const s = getSettings();
  if (s.uiLang && VALID_UI_LANGS.has(s.uiLang)) return s.uiLang;
  try {
    const candidates = [
      Intl.DateTimeFormat().resolvedOptions().locale,
      process.env.LC_ALL,
      process.env.LC_MESSAGES,
      process.env.LANG
    ];
    for (const c of candidates) {
      const m = normalizeLocaleTagNode(c);
      if (m && VALID_UI_LANGS.has(m)) return m;
    }
  } catch (e) {}
  return 'en';
}

async function syncActiveLocaleReleaseAsset(releaseTag) {
  if (!releaseTag) return;
  const activeLang = resolveActiveUiLang();
  if (!activeLang) return;
  if (activeLang === 'ru') {
    // Built-in RU main dict is embedded, but still refresh lazy pack-ru.json (templates + plugin READMEs)
    const packName = 'pack-ru.json';
    const packReleaseUrl = `${GITHUB_RELEASE_DOWNLOAD_BASE}/${encodeURIComponent(releaseTag)}/${encodeURIComponent(packName)}`;
    const packRawUrl = `https://raw.githubusercontent.com/${GITHUB_REPO}/${encodeURIComponent(releaseTag)}/locales/packs/${encodeURIComponent(packName)}`;
    let packData = null;
    try {
      const text = await fetchHttpsText(packReleaseUrl);
      JSON.parse(text);
      packData = text;
    } catch {
      try {
        const text = await fetchHttpsText(packRawUrl);
        JSON.parse(text);
        packData = text;
      } catch (packErr) {
        log(`[Locales] Warning refreshing ${packName} on upgrade: ${packErr.message}`);
      }
    }
    if (packData) {
      try {
        fs.mkdirSync(LOCALE_PACKS_DIR, { recursive: true });
        const tp = path.join(LOCALE_PACKS_DIR, packName);
        const tmp = path.join(LOCALE_PACKS_DIR, `${packName}.tmp`);
        fs.writeFileSync(tmp, packData, 'utf8');
        fs.copyFileSync(tmp, tp);
        try { fs.unlinkSync(tmp); } catch (e) {}
        log(`[Locales] Synced active pack ${packName} (${releaseTag}, ${(packData.length / 1024).toFixed(1)} KB).`);
      } catch (e) {}
    }
    return;
  }
  const isEnglishMarker = activeLang === 'en';
  if (!isEnglishMarker && !ALLOWED_EXTERNAL_LOCALES.has(activeLang)) return;

  const assetName = `${activeLang}.json`;
  const releaseAssetUrl = `${GITHUB_RELEASE_DOWNLOAD_BASE}/${encodeURIComponent(releaseTag)}/${encodeURIComponent(assetName)}`;
  const tagRawUrl = `https://raw.githubusercontent.com/${GITHUB_REPO}/${encodeURIComponent(releaseTag)}/locales/${encodeURIComponent(assetName)}`;
  let downloaded = null;
  let source = 'release';
  try {
    const text = await fetchHttpsText(releaseAssetUrl);
    JSON.parse(text);
    downloaded = text;
  } catch (relErr) {
    if (!isEnglishMarker) {
      source = 'tag-raw';
      log(`[Locales] Release asset unavailable for ${assetName} (${releaseTag}): ${relErr.message}. Falling back to tag raw...`);
      try {
        const text = await fetchHttpsText(tagRawUrl);
        JSON.parse(text);
        downloaded = text;
      } catch (rawErr) {
        log(`[Locales] Warning refreshing ${assetName} on upgrade: ${rawErr.message}`);
        return;
      }
    } else {
      log(`[Locales] Marker asset en.json unavailable (${releaseTag}): ${relErr.message}`);
      return;
    }
  }

  try {
    fs.mkdirSync(LOCALES_DIR, { recursive: true });
    const targetPath = path.join(LOCALES_DIR, assetName);
    const tmpPath = path.join(LOCALES_DIR, `${activeLang}.tmp.json`);
    fs.writeFileSync(tmpPath, downloaded, 'utf8');
    fs.copyFileSync(tmpPath, targetPath);
    try { fs.unlinkSync(tmpPath); } catch (e) {}
    log(`[Locales] Synced active locale ${assetName} (${releaseTag}, ${source}, ${(downloaded.length / 1024).toFixed(1)} KB).`);
  } catch (writeErr) {
    log(`[Locales] Warning saving ${assetName}: ${writeErr.message}`);
  }
  // Also refresh lazy templates + plugin READMEs pack (pack-<lang>.json) for any non-EN active locale including RU
  if (ALLOWED_PACK_LOCALES.has(activeLang)) {
    const packName = `pack-${activeLang}.json`;
    const packReleaseUrl = `${GITHUB_RELEASE_DOWNLOAD_BASE}/${encodeURIComponent(releaseTag)}/${encodeURIComponent(packName)}`;
    const packRawUrl = `https://raw.githubusercontent.com/${GITHUB_REPO}/${encodeURIComponent(releaseTag)}/locales/packs/${encodeURIComponent(packName)}`;
    let packData = null;
    try {
      const text = await fetchHttpsText(packReleaseUrl);
      JSON.parse(text);
      packData = text;
    } catch {
      try {
        const text = await fetchHttpsText(packRawUrl);
        JSON.parse(text);
        packData = text;
      } catch (packErr) {
        log(`[Locales] Warning refreshing ${packName} on upgrade: ${packErr.message}`);
      }
    }
    if (packData) {
      try {
        fs.mkdirSync(LOCALE_PACKS_DIR, { recursive: true });
        const tp = path.join(LOCALE_PACKS_DIR, packName);
        const tmp = path.join(LOCALE_PACKS_DIR, `${packName}.tmp`);
        fs.writeFileSync(tmp, packData, 'utf8');
        fs.copyFileSync(tmp, tp);
        try { fs.unlinkSync(tmp); } catch (e) {}
        log(`[Locales] Synced active pack ${packName} (${releaseTag}, ${(packData.length / 1024).toFixed(1)} KB).`);
      } catch (e) {}
    }
  }
}

async function readConversationTurnsWindow(opts = {}) {
  const convId = String(opts.convId || '').trim();
  if (!convId || !UUID_V4_RE.test(convId)) return { ok: false, error: 'invalid_conv_id', turns: [] };
  const limit = Math.max(1, Math.min(20, parseInt(opts.limit, 10) || 6));
  const hasAround = opts.aroundStep !== undefined && opts.aroundStep !== null && opts.aroundStep !== '';
  const targetStep = hasAround ? (parseInt(opts.aroundStep, 10) || 0) : null;

  const data = readCleanConversationTurns(convId);
  const firstLoadedStep = (data && data.turns.length) ? Number(data.turns[0].stepIndex || 0) : Infinity;

  // If the requested step lies earlier than the 32MB live tail on giant conversations, read directly from SQLite FTS5 chunk
  if (hasAround && targetStep < firstLoadedStep && fs.existsSync(ANTIGRAVITY_SUMMARIES_DB)) {
    const sqlite = await getNodeSqliteModule();
    if (sqlite) {
      let db = null;
      try {
        db = new sqlite.DatabaseSync(ANTIGRAVITY_SUMMARIES_DB, { readOnly: true });
        const row = db.prepare(`
          SELECT f.chunk_first_step, f.chunk_last_step, f.user_body, f.agent_body, s.title, s.last_modified_time
          FROM conversations_fts f
          LEFT JOIN conversation_summaries s ON s.conversation_id = f.conversation_id
          WHERE f.conversation_id = ? AND f.chunk_first_step <= ? AND f.chunk_last_step >= ?
          LIMIT 1
        `).get(convId, targetStep, targetStep) || db.prepare(`
          SELECT f.chunk_first_step, f.chunk_last_step, f.user_body, f.agent_body, s.title, s.last_modified_time
          FROM conversations_fts f
          LEFT JOIN conversation_summaries s ON s.conversation_id = f.conversation_id
          WHERE f.conversation_id = ?
          ORDER BY ABS(f.chunk_first_step - ?) ASC
          LIMIT 1
        `).get(convId, targetStep);
        if (row) {
          const turns = [];
          const uText = cleanExportUserText(String(row.user_body || '')).trim();
          const aText = String(row.agent_body || '').trim();
          if (uText) {
            turns.push({
              stepIndex: Number(row.chunk_first_step || targetStep),
              role: 'user',
              time: String(row.last_modified_time || ''),
              model: '',
              text: uText.length > 3500 ? (uText.slice(0, 3500) + '\n…[truncated]') : uText,
              truncated: uText.length > 3500
            });
          }
          if (aText) {
            turns.push({
              stepIndex: Number(row.chunk_last_step || targetStep),
              role: 'agent',
              time: String(row.last_modified_time || ''),
              model: '',
              text: aText.length > 3500 ? (aText.slice(0, 3500) + '\n…[truncated]') : aText,
              truncated: aText.length > 3500
            });
          }
          if (turns.length) {
            return {
              ok: true,
              convId,
              title: String(row.title || (data && data.titleGuess) || convId.slice(0, 8)),
              totalTurns: data ? data.turns.length : turns.length,
              fromTurn: 0,
              source: 'fts5-chunk',
              turns
            };
          }
        }
      } catch (e) {
      } finally {
        if (db) try { db.close(); } catch (e) {}
      }
    }
  }

  if (!data || !data.turns.length) return { ok: false, error: 'not_found', turns: [] };
  let startIdx = Math.max(0, data.turns.length - limit);
  if (hasAround) {
    let bestIdx = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < data.turns.length; i++) {
      const diff = Math.abs((data.turns[i].stepIndex || 0) - targetStep);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    const half = Math.floor(limit / 2);
    startIdx = Math.max(0, Math.min(Math.max(0, data.turns.length - limit), bestIdx - half));
  }
  const slice = data.turns.slice(startIdx, startIdx + limit).map((t) => ({
    stepIndex: t.stepIndex,
    role: t.role,
    time: t.time,
    model: t.model,
    text: t.text.length > 3500 ? (t.text.slice(0, 3500) + '\n…[truncated]') : t.text,
    truncated: t.text.length > 3500
  }));
  return {
    ok: true,
    convId,
    title: data.titleGuess,
    totalTurns: data.turns.length,
    fromTurn: startIdx,
    turns: slice
  };
}

// The four pre-panel HTTP routes are aliases for the same Core operations.
function vectorOptions(settings, params = new URLSearchParams()) {
  return {
    model: normalizeVectorProfile(params.get('model') || settings.vectorModel),
    provider: normalizeEmbeddingProviderAgy(params.get('provider') || settings.embeddingProvider),
    ollamaModel: String(params.get('ollamaModel') || settings.ollamaEmbedModel || '').trim() || 'bge-m3',
    geminiModel: String(params.get('geminiModel') || settings.geminiEmbedModel || '').trim() || 'gemini-embedding-001',
  };
}

async function vectorStatusForHost(options) {
  if (!sharedMemory && options.provider === 'onnx') {
    return legacyVectors.getVectorStatus(MEMORY_VECTOR_RUNTIME_DIR, MEMORY_VECTORS_DB, options.model);
  }
  const status = await fetchCrossmemDaemonJson('/api/vectors/status?' + new URLSearchParams(options), { timeoutMs: 4000 });
  const corePort = typeof getCrossmemUiPort === 'function' ? getCrossmemUiPort() : 39229;
  return status || { ok: false, embeddingProvider: options.provider, modelProfile: options.model,
    modelReady: false, busy: false, phase: 'error', lastError: `CrossMem Core Daemon offline (port ${corePort})` };
}

async function vectorAction(action, settings, params) {
  if (action === 'uninstall') {
    const result = sharedMemory
      ? await fetchCrossmemDaemonJson('/api/vectors/uninstall', { method: 'POST', body: { targetIde: 'agy' } })
      : await legacyVectors.uninstallVectorRuntime(MEMORY_VECTOR_RUNTIME_DIR, MEMORY_VECTORS_DB);
    if (!result?.ok) throw new Error(result?.error || 'CrossMem vector runtime unavailable');
    if (!sharedMemory) saveSettings({ toolkitSettings: { vectorEnabled: false } });
    return { ...result, vectorEnabled: false };
  }
  const options = vectorOptions(settings, params);
  const { model, provider, ollamaModel, geminiModel } = options;
  const enabled = settings.vectorEnabled === true;
  if (action === 'status') {
    return { ...await vectorStatusForHost(options), embeddingProvider: provider,
      vectorEnabled: enabled, savedModel: normalizeVectorProfile(settings.vectorModel) };
  }
  const install = action === 'install';
  const profile = { embeddingProvider: provider, ollamaEmbedModel: ollamaModel, geminiEmbedModel: geminiModel };
  if (install && !sharedMemory) saveSettings({ toolkitSettings: { ...profile, vectorEnabled: true, vectorModel: model } });
  let status, started;
  if (sharedMemory || provider !== 'onnx') {
    const endpoint = install && (sharedMemory || provider === 'onnx') ? 'install' : 'sync';
    const result = await fetchCrossmemDaemonJson('/api/vectors/' + endpoint, {
      method: 'POST', body: { targetIde: 'agy', modelProfile: model, ...profile }, timeoutMs: 6000,
    });
    status = result?.status || result || { ok: false, phase: 'error', lastError: 'CrossMem Core Daemon offline' };
    started = Boolean(result?.ok);
  } else {
    const run = install ? legacyVectors.startVectorInstallAndIndex : legacyVectors.syncVectorIndex;
    void Promise.resolve(run(MEMORY_VECTOR_RUNTIME_DIR, MEMORY_VECTORS_DB, { modelProfile: model }))
      .catch(err => log('[Vector] ' + err.message));
    started = true;
    status = await vectorStatusForHost(options);
  }
  return { ...status, embeddingProvider: provider, started, vectorEnabled: enabled || (install && started),
    ...(install && started ? { savedModel: model } : {}) };
}

let stopStatusObserver = null, statusRetry;
function signalHostStatus() {
  // Do not expose a mixed shell/panel while a release is being applied.
  if (isCheckingUpdate) return;
  for (const client of contextStreams) client.statusChanged();
}

function observeHostStatus() {
  if (stopStatusObserver || !contextStreams.size) return;
  const files = [VERSION_FILE, LOCALIZATION_FILE, SETTINGS_FILE, BOOKMARKS_FILE, CROSSMEM_CONFIG_FILE];
  const root = resolveCrossmemRoot(__dirname)?.root;
  if (root) {
    const manifest = path.join(root, 'src', 'ui_bundle.cjs');
    files.push(manifest, path.join(root, 'package.json'));
    try {
      for (const file of requirePanel(manifest).agyFiles) files.push(path.join(root, 'src', file));
    } catch { /* Embedded snapshot remains available. */ }
  }
  let failed = false;
  function recover() {
    failed = true;
    stopStatusObserver = null;
    if (!contextStreams.size) return;
    signalHostStatus();
    // Directory replacement, unsupported fs.watch, or a temporary SQLite lock.
    clearTimeout(statusRetry);
    statusRetry = setTimeout(() => {
      statusRetry = null;
      observeHostStatus();
      if (stopStatusObserver) signalHostStatus();
    }, 30000);
    statusRetry.unref?.();
  }
  const stop = watchAgyStatus({
    files, database: CROSSMEM_DB_FILE,
    revision: () => sharedMemory
      ? JSON.stringify([getSettings(), sharedMemory.getStore().bookmarkRevision()]) : '',
    notify: signalHostStatus, onError: recover,
  });
  if (!failed) stopStatusObserver = stop;
}
function stopObservingHostStatus() {
  clearTimeout(statusRetry);
  statusRetry = null;
  stopStatusObserver?.();
  stopStatusObserver = null;
}

// Only invalidation hints cross the stream. Snapshot reads keep using the
// native endpoints and the client's current-conversation checks.
const contextStreams = new Set();
function closeContextStreams() {
  for (const close of contextStreams) close();
}
function serveContextEvents(req, res) {
  const params = new URL(req.url, 'http://127.0.0.1:39228').searchParams;
  const parentId = params.get('parentId') || '';
  const convId = params.get('convId') || '';
  const origin = req.headers.origin || '';
  if (req.method !== 'GET' || !(isLocalRequestOriginAllowed(req) || origin === 'vscode-file://vscode-app')) {
    res.writeHead(403).end(); return;
  }
  const shellOnly = !parentId && !convId && params.get('host') === 'agy';
  if (!shellOnly && (!UUID_V4_RE.test(parentId) || !UUID_V4_RE.test(convId))) {
    res.writeHead(400).end(); return;
  }
  if (contextStreams.size >= 32) { res.writeHead(503).end(); return; }
  const now = Date.now();
  const since = Math.max(now - 60000, Math.min(now, Number(params.get('since')) || now));
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'X-Accel-Buffering': 'no',
  });
  let stop, heartbeat;
  function close() {
    if (!contextStreams.delete(close)) return;
    if (!contextStreams.size) stopObservingHostStatus();
    lastUiHeartbeatAt = Date.now();
    clearInterval(heartbeat);
    stop?.();
    if (!res.destroyed && !res.writableEnded) res.end();
  }
  close.statusChanged = () => send('data: {"status":true}\n\n');
  contextStreams.add(close);
  lastUiHeartbeatAt = Date.now();
  res.once('close', close);
  res.once('error', close);
  function send(text) {
    if (res.destroyed || res.writableEnded || !res.write(text)) close();
  }
  if (!shellOnly) stop = watchAgyContext({
    brainDir: ANTIGRAVITY_BRAIN_DIR, summariesFile: ANTIGRAVITY_SUMMARIES_DB,
    parentId, convId, since, readChildren: readSideChatIds,
    notify: data => send('data: ' + JSON.stringify(data) + '\n\n'), onError: close,
  });
  if (contextStreams.has(close)) {
    if (!statusRetry) observeHostStatus();
    heartbeat = setInterval(() => {
      lastUiHeartbeatAt = Date.now();
      send(': keepalive\n\n');
    }, 45000);
    heartbeat.unref?.();
    send(': connected\n\n');
  }
}

// Tiny Local HTTP Control Server for 1-Click UI Restarts, Live Status, Locales & Context Monitor
const controlServer = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Access-Control-Expose-Headers', 'X-AG-Loc-Version, X-AG-Loc-Hash');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqPath = (req.url || '/').split('?')[0];

  if (reqPath === '/localization.js') {
    const localInfo = getLocalVersionInfo();
    const meta = getLocalizationFileMeta(true);
    if (!meta || !meta.content) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('localization_injected.js not found');
      return;
    }
    lastUiHeartbeatAt = Date.now();
    if (isWin && isPrimaryUiInstance) {
      setTimeout(() => repairInheritedWindowsTaskbarAumid(), 1200).unref?.();
    }
    res.writeHead(200, {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-AG-Loc-Version': localInfo.version || '2.2.0',
      'X-AG-Loc-Hash': meta.hash || ''
    });
    const runtimePortsBanner = `window.__AGY_RUNTIME_PORTS__ = ${JSON.stringify({
      agyPort: CONTROL_PORT,
      corePort: getCrossmemUiPort(),
      ownerId: CURRENT_OWNER_ID,
      userKey: USER_PORTS.userKey || '',
    })};\n`;
    res.end(runtimePortsBanner + meta.content);
    return;
  }

  if (reqPath.startsWith('/locales/packs/pack-') && reqPath.endsWith('.json')) {
    const langCode = reqPath.slice('/locales/packs/pack-'.length, -'.json'.length);
    if (!ALLOWED_PACK_LOCALES.has(langCode)) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unknown locale pack' }));
      return;
    }
    const assetName = `pack-${langCode}.json`;
    const localPackPath = path.join(LOCALE_PACKS_DIR, assetName);
    try {
      const parsedPackUrl = new URL(req.url, 'http://127.0.0.1:39228');
      const requestedRev = parseInt(parsedPackUrl.searchParams.get('rev') || '0', 10) || 0;

      if (fs.existsSync(localPackPath)) {
        const content = fs.readFileSync(localPackPath, 'utf8');
        let localRev = 0;
        try {
          const parsedLocal = JSON.parse(content);
          localRev = Number(parsedLocal && parsedLocal.meta && parsedLocal.meta.rev) || 0;
        } catch (e) {}
        if (!requestedRev || localRev >= requestedRev) {
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-cache'
          });
          res.end(content);
          return;
        }
      }

      let releaseTag = '';
      try {
        const verMeta = JSON.parse(fs.readFileSync(VERSION_FILE, 'utf8'));
        if (verMeta && verMeta.version) {
          releaseTag = `v${String(verMeta.version).replace(/^v/i, '').trim()}`;
        }
      } catch (e) {}

      let downloaded = null;
      if (releaseTag) {
        const releasePackUrl = `${GITHUB_RELEASE_DOWNLOAD_BASE}/${encodeURIComponent(releaseTag)}/${encodeURIComponent(assetName)}`;
        try {
          const text = await fetchHttpsText(releasePackUrl);
          JSON.parse(text);
          downloaded = text;
          log(`[Locales] Downloaded ${assetName} from Release Asset ${releaseTag} (${(text.length / 1024).toFixed(1)} KB)`);
        } catch (relErr) {
          log(`[Locales] Release asset unavailable for ${assetName} (${releaseTag}): ${relErr.message}. Falling back to raw.githubusercontent.com...`);
        }
      }
      if (!downloaded) {
        const remoteUrl = `${GITHUB_RAW_BASE}/locales/packs/${encodeURIComponent(assetName)}?cb=${Date.now()}`;
        downloaded = await fetchHttpsText(remoteUrl);
        JSON.parse(downloaded);
        log(`[Locales] Cached ${assetName} from raw fallback (${(downloaded.length / 1024).toFixed(1)} KB)`);
      }

      fs.mkdirSync(LOCALE_PACKS_DIR, { recursive: true });
      fs.writeFileSync(localPackPath, downloaded, 'utf8');
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-cache'
      });
      res.end(downloaded);
      return;
    } catch (err) {
      if (fs.existsSync(localPackPath)) {
        try {
          const fallbackContent = fs.readFileSync(localPackPath, 'utf8');
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-cache'
          });
          res.end(fallbackContent);
          return;
        } catch (e) {}
      }
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
      return;
    }
  }

  if (reqPath.startsWith('/locales/') && reqPath.endsWith('.json')) {
    const langCode = reqPath.slice('/locales/'.length, -'.json'.length);
    if (!ALLOWED_EXTERNAL_LOCALES.has(langCode)) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unknown locale' }));
      return;
    }
    const localLocalePath = path.join(LOCALES_DIR, `${langCode}.json`);
    try {
      const parsedLocaleUrl = new URL(req.url, 'http://127.0.0.1:39228');
      const requestedRev = parseInt(parsedLocaleUrl.searchParams.get('rev') || '0', 10) || 0;

      if (fs.existsSync(localLocalePath)) {
        const content = fs.readFileSync(localLocalePath, 'utf8');
        let localRev = 0;
        try {
          const parsedLocal = JSON.parse(content);
          localRev = Number(parsedLocal && parsedLocal.meta && parsedLocal.meta.rev) || 0;
        } catch (e) {}
        if (!requestedRev || localRev >= requestedRev) {
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-cache'
          });
          res.end(content);
          return;
        }
      }

      // On-demand download / rev upgrade: prefer GitHub Release Asset first (native zero-telemetry per-language counter),
      // with seamless fallback to raw.githubusercontent.com.
      let releaseTag = '';
      try {
        const verMeta = JSON.parse(fs.readFileSync(VERSION_FILE, 'utf8'));
        if (verMeta && verMeta.version) {
          releaseTag = `v${String(verMeta.version).replace(/^v/i, '').trim()}`;
        }
      } catch (e) {}

      let downloaded = null;
      if (releaseTag) {
        const releaseLocaleUrl = `${GITHUB_RELEASE_DOWNLOAD_BASE}/${encodeURIComponent(releaseTag)}/${encodeURIComponent(langCode)}.json`;
        try {
          const text = await fetchHttpsText(releaseLocaleUrl);
          JSON.parse(text);
          downloaded = text;
          log(`[Locales] Downloaded ${langCode}.json from Release Asset ${releaseTag} (${(text.length / 1024).toFixed(1)} KB)`);
        } catch (relErr) {
          log(`[Locales] Release asset unavailable for ${langCode}.json (${releaseTag}): ${relErr.message}. Falling back to raw.githubusercontent.com...`);
        }
      }
      if (!downloaded) {
        const remoteUrl = `${GITHUB_RAW_BASE}/locales/${encodeURIComponent(langCode)}.json?cb=${Date.now()}`;
        downloaded = await fetchHttpsText(remoteUrl);
        JSON.parse(downloaded); // validate JSON
        log(`[Locales] Cached ${langCode}.json from raw fallback (${(downloaded.length / 1024).toFixed(1)} KB)`);
      }

      fs.mkdirSync(LOCALES_DIR, { recursive: true });
      fs.writeFileSync(localLocalePath, downloaded, 'utf8');
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-cache'
      });
      res.end(downloaded);
      return;
    } catch (err) {
      // If network failed but stale local file exists, serve stale file gracefully instead of 404
      if (fs.existsSync(localLocalePath)) {
        try {
          const fallbackContent = fs.readFileSync(localLocalePath, 'utf8');
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-cache'
          });
          res.end(fallbackContent);
          return;
        } catch (e) {}
      }
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
      return;
    }
  }

  if (reqPath === '/api/context-events') return serveContextEvents(req, res);

  if (reqPath === '/context-usage') {
    try {
      const parsedUrl = new URL(req.url, 'http://127.0.0.1:39228');
      const convId = parsedUrl.searchParams.get('convId') || '';
      const info = readConversationContextUsage(convId);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(JSON.stringify(info));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ available: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/side-chats') {
    try {
      const parsedUrl = new URL(req.url, 'http://127.0.0.1:39228');
      const parentId = String(parsedUrl.searchParams.get('parentId') || '').trim();
      const data = await listSideChatsForParent(parentId);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(JSON.stringify(data));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, sideChats: [], error: err.message }));
    }
    return;
  }

  if (reqPath === '/quota-usage') {
    try {
      const parsedUrl = new URL(req.url, 'http://127.0.0.1:39228');
      const isForce = parsedUrl.searchParams.get('force') === '1' || parsedUrl.searchParams.get('force') === 'true';
      const data = await refreshQuotaUsage({ force: isForce });
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(JSON.stringify(data));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, available: false, agyFound: Boolean(resolveAgyBinary(false)), error: err.message }));
    }
    return;
  }

  if (reqPath === '/export-chat') {
    try {
      const parsedUrl = new URL(req.url, 'http://127.0.0.1:39228');
      const convId = parsedUrl.searchParams.get('convId') || '';
      const md = exportConversationToMarkdown(convId);
      if (!md) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ available: false }));
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(md);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ available: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/search-chats') {
    try {
      const parsedUrl = new URL(req.url, 'http://127.0.0.1:39228');
      const savedTk = (getSettings().toolkitSettings || {});
      const query = parsedUrl.searchParams.get('q') || '';
      const scope = parsedUrl.searchParams.get('scope') || 'all';
      const convId = parsedUrl.searchParams.get('convId') || '';
      const role = parsedUrl.searchParams.get('role') || 'all';
      const workspace = parsedUrl.searchParams.get('workspace') || '';
      const smartParam = parsedUrl.searchParams.get('smart');
      const smartEnabled = smartParam !== null ? (smartParam !== '0') : (savedTk.smartSearch !== false);
      const graphParam = parsedUrl.searchParams.get('graph');
      const graphEnabled = graphParam !== null ? (graphParam !== '0') : (savedTk.graphEnabled !== false);
      const vecParam = parsedUrl.searchParams.get('vector');
      const vectorEnabled = vecParam !== null ? (vecParam === '1') : (savedTk.vectorEnabled === true);
      const vecModelParam = parsedUrl.searchParams.get('vectorModel') || savedTk.vectorModel || 'gemma-2';
      const embProvParam = normalizeEmbeddingProviderAgy(parsedUrl.searchParams.get('embeddingProvider') || savedTk.embeddingProvider);
      const rerankParam = parsedUrl.searchParams.get('rerank');
      const rerankEnabled = rerankParam !== null ? (rerankParam === '1') : (savedTk.decisionRerankEnabled === true);
      const rerankEngineParam = normalizeRerankEngineAgy(parsedUrl.searchParams.get('rerankEngine') || savedTk.rerankEngine);
      const includeSubagents = parsedUrl.searchParams.get('subagents') === '1';
      const limit = parsedUrl.searchParams.get('limit') || '25';
      const rawSources = (parsedUrl.searchParams.get('sources') ?? 'agy')
        .split(',').map(value => value.trim().toLowerCase());
      const sourcesList = [...new Set(rawSources.filter(source => searchSourceIds.includes(source)))];
      if (!sourcesList.length) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, results: [] }));
        return;
      }
      const hasExternalIde = sourcesList.some((s) => s !== 'agy') || !sourcesList.includes('agy');
      const needsCrossmemEngine = hasExternalIde
        || scope === 'project'
        || (vectorEnabled && embProvParam !== 'onnx')
        || (rerankEnabled && rerankEngineParam !== 'decision');

      let result = null;
      if (!sharedMemory && needsCrossmemEngine && query.trim() &&
          (scope === 'all' || (scope === 'current' && convId) || (scope === 'project' && workspace.trim()))) {
        const cmParams = new URLSearchParams({
          q: query,
          scope: scope === 'current' ? 'current' : (scope === 'project' ? 'project' : 'all'),
          sources: sourcesList.join(','),
          role: role === 'agent' ? 'assistant' : role,
          subagents: includeSubagents ? '1' : '0',
          rerank: rerankEnabled ? '1' : '0',
          limit: String(limit),
          hostSource: 'agy',
          sessionUid: scope === 'current' && convId ? `agy:${convId}` : ''
        });
        if (workspace) cmParams.set('workspace', workspace);
        const cmData = await fetchCrossmemDaemonJson(`/api/search?${cmParams.toString()}`, { timeoutMs: 9000 });
        if (cmData && cmData.ok && Array.isArray(cmData.hits)) {
          const engParts = [];
          if (cmData.layers?.vector) engParts.push('hybrid');
          if (cmData.layers?.rerank || cmData.rerank?.applied) engParts.push('rerank');
          result = {
            ok: true,
            elapsedMs: Number(cmData.elapsedMs || 0),
            engine: engParts.length ? engParts.join('+') : 'fts5',
            results: cmData.hits.filter((h) => sourcesList.includes(h.source)
              && (scope !== 'project' || (h.projectKey && h.projectKey !== 'global-unassigned' &&
                [h.projectKey, h.projectLabel].includes(workspace.trim())))
              && (scope !== 'current' || h.sessionUid === `agy:${convId}`)).map((h) => {
              const src = h.source || 'agy';
              const uid = String(h.sessionUid || '');
              const cid = src === 'agy' ? uid.replace(/^agy:/, '') : uid;
              const rawSnip = String(h.snippet || '');
              const normSnip = rawSnip.replace(/<mark>/gi, '[[').replace(/<\/mark>/gi, ']]');
              return {
                convId: cid,
                sessionUid: uid,
                source: src,
                title: h.title || 'Untitled',
                workspace: h.projectKey && h.projectKey !== 'global-unassigned' ? h.projectKey : (h.workspace || ''),
                updatedAt: h.updatedAt || '',
                role: h.role === 'assistant' ? 'agent' : (h.role || 'user'),
                stepIndex: Number(h.turnIndex || 0),
                snippet: normSnip,
                matchAnchor: rawSnip.replace(/<\/?mark>/gi, '').slice(0, 80),
                isCurrent: Boolean(convId && src === 'agy' && cid === convId),
                matchSource: h.rerankScore !== undefined
                  ? 'reranked'
                  : (h.matchSource || (h.vectorScore ? 'hybrid' : 'fts')),
                cosine: h.vectorScore || undefined,
                rerankScore: h.rerankScore
              };
            })
          };
        }
      }

      if (!result) {
        result = await searchConversationMemory({
          query, scope, sources: sourcesList, embeddingProvider: embProvParam, rerankEngine: rerankEngineParam,
          convId,
          role,
          workspace,
          smart: smartEnabled,
          graph: graphEnabled,
          vector: vectorEnabled,
          vectorModel: vecModelParam,
          rerank: rerankEnabled,
          includeSubagents,
          limit
        });
      }
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: err.message, results: [] }));
    }
    return;
  }

  if (reqPath === '/chat-turn-context') {
    try {
      const parsedUrl = new URL(req.url, 'http://127.0.0.1:39228');
      const convId = parsedUrl.searchParams.get('convId') || '';
      const srcParam = String(parsedUrl.searchParams.get('source') || '').trim().toLowerCase();
      const uidParam = parsedUrl.searchParams.get('sessionUid') || '';
      const stepNum = Number(parsedUrl.searchParams.get('step') || 0);
      const limitNum = Math.max(2, Math.min(20, Number(parsedUrl.searchParams.get('limit') || 6)));
      const source = srcParam || ((uidParam || convId).includes(':') ? (uidParam || convId).split(':')[0] : 'agy');
      const isExternal = source !== 'agy';
      let result = null;
      if (sharedMemory) {
        result = await readConversationMemory({ convId, source, sessionUid: uidParam,
          aroundStep: parsedUrl.searchParams.get('step'), limit: limitNum });
      } else if (isExternal) {
        const uid = uidParam || (convId.includes(':') ? convId : `${srcParam}:${convId}`);
        const from = Math.max(0, stepNum - Math.floor(limitNum / 2));
        const to = from + limitNum - 1;
        const cmTurns = await fetchCrossmemDaemonJson(`/api/turns?sessionUid=${encodeURIComponent(uid)}&turnFrom=${from}&turnTo=${to}`, { timeoutMs: 5000 });
        if (cmTurns && cmTurns.ok && Array.isArray(cmTurns.turns)) {
          result = {
            ok: true,
            turns: cmTurns.turns.map((t) => ({
              role: t.role === 'assistant' ? 'agent' : 'user',
              stepIndex: Number(t.turnIndex || 0),
              text: String(t.text || ''),
              time: t.createdAt || ''
            }))
          };
        }
      }
      if (!result && isExternal) result = { ok: false, error: 'crossmem_unavailable', turns: [] };
      if (!result) {
        result = await readConversationMemory({
          convId,
          aroundStep: parsedUrl.searchParams.get('step'),
          limit: String(limitNum)
        });
      }
      res.writeHead(result.ok ? 200 : 404, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: err.message, turns: [] }));
    }
    return;
  }

  if (reqPath === '/related-chats') {
    try {
      const parsedUrl = new URL(req.url, 'http://127.0.0.1:39228');
      const convId = parsedUrl.searchParams.get('convId') || '';
      const limit = parsedUrl.searchParams.get('limit') || '5';
      const savedTk = (getSettings().toolkitSettings || {});
      if (savedTk.graphEnabled === false) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, available: false, disabled: true, related: [] }));
        return;
      }
      const result = await relatedConversationMemory(convId, { limit });
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: err.message, related: [] }));
    }
    return;
  }

  if (reqPath === '/memory-status') {
    try {
      const savedTk = (getSettings().toolkitSettings || {});
      const graphStats = await graphSummary();
      const options = vectorOptions(savedTk);
      const vectorModel = options.model;
      const vectorStatus = await vectorStatusForHost(options);
      const byokStatus = getByokStatus(BYOK_SECRETS_FILE, BYOK_USAGE_FILE);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({
        ok: true,
        fts5: true,
        smartSearch: savedTk.smartSearch !== false,
        graphEnabled: savedTk.graphEnabled !== false,
        graphStats,
        vectorEnabled: savedTk.vectorEnabled === true,
        vectorModel,
        vectorStatus,
        decisionRerankEnabled: savedTk.decisionRerankEnabled === true,
        byokConfigured: byokStatus.configured
      }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/modules' && req.method === 'GET') {
    try {
      const savedTk = (getSettings().toolkitSettings || {});
      const reg = loadModulesRegistry(__dirname, savedTk);
      const crossmem = await getCrossmemDetailedStatus(__dirname);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ ok: true, schemaVersion: reg.schemaVersion, modules: reg.modules, crossmem }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/modules/toggle' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const id = String(body?.id || '').trim();
      const enabled = Boolean(body?.enabled);
      const curSettings = getSettings();
      const tkCur = { ...(curSettings.toolkitSettings || {}) };
      const reg = loadModulesRegistry(__dirname, tkCur);
      const mod = reg.modules.find((m) => m.id === id);
      if (!mod) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: `Unknown module: ${id}` }));
        return;
      }
      const modMap = { ...(tkCur.modules || {}), [id]: enabled };
      tkCur.modules = modMap;
      if (mod.settingKey) tkCur[mod.settingKey] = enabled;
      saveSettings({ toolkitSettings: tkCur });
      const updated = loadModulesRegistry(__dirname, tkCur);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ ok: true, id, enabled, modules: updated.modules }));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/open-ui' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const started = await ensureCrossmemWebUi(__dirname);
      if (!started.ok) {
        res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(started));
        return;
      }
      const qs = new URLSearchParams();
      if (body?.tab && ['search', 'compact', 'chronicle', 'media', 'settings'].includes(String(body.tab))) {
        qs.set('tab', String(body.tab));
      }
      if (body?.sessionUid) qs.set('session', String(body.sessionUid).slice(0, 120));
      if (body?.lang && VALID_UI_LANGS.has(String(body.lang))) qs.set('lang', String(body.lang));
      const finalUrl = qs.toString() ? `${started.url}/?${qs.toString()}` : started.url;
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ ok: true, url: finalUrl, startedNow: started.startedNow }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/compact/plan' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 64 * 1024);
      if (req.headers.accept === 'application/x-ndjson' && await runSmartCompactStream(__dirname, body || {}, res)) return;
      const result = await runSmartCompactPlan(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/compact/compile' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 512 * 1024);
      const result = await runSmartCompactCompile(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/compact/enrich-media' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const result = await runSmartCompactEnrichMedia(__dirname, body?.sha256 || '', body?.lang || '');
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/compact/enrich-media-batch' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 32 * 1024);
      const result = await runSmartCompactEnrichBatch(__dirname, body?.shaList || [], body?.lang || '');
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/usage' && req.method === 'GET') {
    try {
      const result = await getCrossmemUsageReport(__dirname);
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/set-model' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 8 * 1024);
      const result = await setCrossmemModel(__dirname, body?.model || 'auto');
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/hud' && req.method === 'GET') {
    try {
      const result = await getCrossmemHudStatus(__dirname);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/hud' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 8 * 1024);
      const result = await toggleCrossmemHud(__dirname, Boolean(body?.enabled), { pin: Boolean(body?.pin), includeTerminals: Boolean(body?.includeTerminals) });
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/daemon-status' && req.method === 'GET') {
    try {
      const result = await getCrossmemCoreDaemonInfo(__dirname);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/bookmarks' && req.method === 'GET') {
    try {
      const pu = new URL(req.url, 'http://127.0.0.1:39228');
      const result = await getCrossmemBookmarks(__dirname, {
        sessionUid: pu.searchParams.get('sessionUid') || '',
        source: pu.searchParams.get('source') || '',
        limit: Number(pu.searchParams.get('limit') || 100),
      });
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/chronicle' && req.method === 'GET') {
    try {
      const pu = new URL(req.url, 'http://127.0.0.1:39228');
      const result = await getCrossmemChronicle(__dirname, {
        badge: pu.searchParams.get('badge') === '1',
        convId: pu.searchParams.get('convId') || '',
        projectKey: pu.searchParams.get('projectKey') || 'current',
      });
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/chronicle/action' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 64 * 1024);
      const result = await runCrossmemChronicleAction(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/chronicle/extract' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 32 * 1024);
      const result = await runCrossmemChronicleExtract(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/chronicle/policy' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const result = await saveCrossmemChroniclePolicy(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/providers' && req.method === 'GET') {
    try {
      const pu = new URL(req.url, 'http://127.0.0.1:39228');
      const result = await getCrossmemProviderSettings(__dirname, { refreshCli: pu.searchParams.get('refreshCli') === '1' });
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/providers' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 32 * 1024);
      const result = await saveCrossmemProviderSettings(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/apply-profile-all' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 8 * 1024);
      const sections = Array.isArray(body?.sections) && body.sections.length ? body.sections : ['chronicle'];
      if (!sharedMemory && sections.includes('search')) {
        const curTk = (getSettings().toolkitSettings || DEFAULT_TOOLKIT_SETTINGS);
        writeCrossmemGlobalSearchSync(curTk, Date.now());
      }
      const result = await applyCrossmemProfileToAll(__dirname, sections);
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/providers/test' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 32 * 1024);
      const result = await testCrossmemProviderConnection(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/cli-status' && req.method === 'GET') {
    try {
      const pu = new URL(req.url, 'http://127.0.0.1:39228');
      const result = await getCrossmemCliStatus(__dirname, { fetchModels: pu.searchParams.get('models') !== '0', force: pu.searchParams.get('force') === '1' });
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/cli-test' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const runner = String(body?.runner || '').trim().toLowerCase();
      const model = typeof body?.model === 'string' ? body.model.trim() : '';
      const result = await testCrossmemProviderConnection(__dirname, {
        provider: `cli:${runner}`,
        model,
        timeoutMs: 45_000,
      });
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/ollama/models' && req.method === 'GET') {
    try {
      const pu = new URL(req.url, 'http://127.0.0.1:39228');
      const result = await listCrossmemOllamaModels(__dirname, pu.searchParams.get('url') || '');
      res.writeHead(result.ok ? 200 : 502, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/chronicle/assign-project' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const result = await assignCrossmemSessionProject(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/chronicle/branch-merge-preview' && req.method === 'POST') {
    if (!isLocalRequestOriginAllowed(req)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Forbidden origin' }));
      return;
    }
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const result = await previewCrossmemBranchMerge(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/chronicle/branch-merge' && req.method === 'POST') {
    if (!isLocalRequestOriginAllowed(req)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Forbidden origin' }));
      return;
    }
    try {
      const body = await readJsonBody(req, 64 * 1024);
      const result = await mergeCrossmemBranchToProject(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/chronicle/project-link' && req.method === 'POST') {
    if (!isLocalRequestOriginAllowed(req)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Forbidden origin' }));
      return;
    }
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const result = await linkCrossmemProjects(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/chronicle/migrate-project' && req.method === 'POST') {
    if (!isLocalRequestOriginAllowed(req)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Forbidden origin' }));
      return;
    }
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const result = await migrateCrossmemChatToProject(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/connections' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 32 * 1024);
      const result = await saveCrossmemNamedConnection(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/connections/delete' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 8 * 1024);
      const result = await deleteCrossmemNamedConnection(__dirname, String(body?.id || ''));
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/models/discover' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const result = await discoverCrossmemModels(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 502, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/project-memory/toggle' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 8 * 1024);
      const result = await setCrossmemProjectMemoryMaster(__dirname, Boolean(body?.enabled), body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/chronicle/preview' && req.method === 'GET') {
    try {
      const pu = new URL(req.url, 'http://127.0.0.1:39228');
      const result = await getCrossmemChroniclePreview(__dirname, {
        convId: pu.searchParams.get('convId') || '',
        projectKey: pu.searchParams.get('projectKey') || 'current',
        query: pu.searchParams.get('query') || '',
        preset: pu.searchParams.get('preset') || 'compact',
      });
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/chronicle/preview.html' && req.method === 'GET') {
    try {
      const pu = new URL(req.url, 'http://127.0.0.1:39228');
      const which = pu.searchParams.get('mode') === 'last' ? 'last' : 'current';
      const reqLangRaw = String(pu.searchParams.get('lang') || '').trim();
      const uiMod = await loadCrossmemUiI18n();
      const lang = uiMod?.resolveUiLang
        ? uiMod.resolveUiLang(reqLangRaw, resolveActiveUiLang())
        : (VALID_UI_LANGS.has(reqLangRaw) ? reqLangRaw : resolveActiveUiLang());
      const tr = (key, vars, fallback) => {
        if (uiMod?.uiT) {
          const out = uiMod.uiT(lang, key, vars);
          if (out && out !== key) return out;
        }
        let s = String(fallback || key || '');
        if (vars && typeof vars === 'object') {
          for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v ?? ''));
        }
        return s;
      };
      const result = await getCrossmemChroniclePreview(__dirname, {
        convId: pu.searchParams.get('convId') || '',
        projectKey: pu.searchParams.get('projectKey') || 'current',
        query: pu.searchParams.get('query') || '',
        preset: pu.searchParams.get('preset') || 'compact',
      });
      const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const snap = which === 'last' ? result.lastInjected : result.current;
      const mdText = snap?.rendered || tr('ctxPrevEmpty', null, '(Nothing to display yet)');
      const tok = Number(snap?.approxTokens || 0);
      const sub = which === 'last'
        ? (result.lastInjected
            ? tr('ctxPrevHookSent', {
                event: result.lastInjected.event,
                time: new Date(result.lastInjected.ts).toLocaleString(lang),
                tok,
              }, `Delivered by hook ${result.lastInjected.event} · ~${tok} tokens`)
            : tr('ctxPrevHookNone', null, 'No context delivered by hook yet. Send a message in chat first.'))
        : tr('ctxPrevReady', { proj: result.projectLabel || '—', tok }, `Ready to deliver · ~${tok} tokens`)
          + (result.query ? tr('ctxPrevSimSuffix', { q: result.query }, ` · simulation: "${result.query}"`) : '');
      const pillTxt = which === 'last'
        ? tr('ctxPrevPillLast', null, 'Last turn')
        : tr('ctxPrevPillNow', null, 'Ready now');
      const copyTxt = tr('ctxPrevCopyMd', null, 'Copy Markdown');
      const copiedTxt = tr('ctxPrevCopied', null, '✓ Copied');
      const html = `<!doctype html><html lang="${esc(lang)}"><head><meta charset="utf-8"><title>${esc(tr('ctxPrevTitle', null, 'Agent Context · Project Memory'))}</title>
<style>
  :root{color-scheme:dark;}
  body{margin:0;padding:28px 20px;background:#111318;color:#e8ecf4;font:14px/1.6 system-ui,-apple-system,Segoe UI,sans-serif;}
  .wrap{max-width:860px;margin:0 auto;}
  .head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;padding-bottom:14px;border-bottom:1px solid #262a35;margin-bottom:18px;}
  h1{margin:0;font-size:19px;display:flex;align-items:center;gap:8px;}
  .pill{font-size:11px;font-weight:600;padding:2px 9px;border-radius:999px;background:rgba(16,185,129,.14);color:#34d399;border:1px solid rgba(16,185,129,.35);}
  .sub{font-size:12.5px;color:#9aa3b2;margin-top:4px;}
  .btns{display:flex;gap:8px;}
  button,a.btn{border:1px solid #2f3545;background:#1b1f29;color:#eef2fa;border-radius:8px;padding:7px 12px;font-size:12px;font-weight:600;cursor:pointer;text-decoration:none;}
  button.pri{background:#10b981;border-color:transparent;color:#fff;}
  pre{white-space:pre-wrap;word-break:break-word;background:#161922;border:1px solid #262a35;border-radius:12px;padding:18px 20px;font:12.5px/1.6 ui-monospace,Consolas,monospace;color:#dce3f0;}
</style></head><body><div class="wrap">
  <div class="head"><div>
    <h1>${esc(tr('ctxPrevHeading', null, 'Project Memory · Agent Context'))} <span class="pill">${esc(pillTxt)}</span></h1>
    <div class="sub">${esc(sub)}</div>
  </div><div class="btns">
    <button class="pri" data-copied="${esc(copiedTxt)}" onclick="navigator.clipboard.writeText(document.getElementById('md').textContent);this.textContent=this.dataset.copied">${esc(copyTxt)}</button>
  </div></div>
  <pre id="md">${esc(mdText)}</pre>
</div></body></html>`;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(html);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Error: ' + err.message);
    }
    return;
  }

  if (reqPath === '/api/crossmem/history-sync/scan' && req.method === 'GET') {
    try {
      const pu = new URL(req.url, 'http://127.0.0.1:39228');
      const result = await scanCrossmemHistorySync(__dirname, {
        convId: pu.searchParams.get('convId') || '',
        projectKey: pu.searchParams.get('projectKey') || 'current',
        period: pu.searchParams.get('period') || 'all',
        model: pu.searchParams.get('model') || '',
        connectionId: pu.searchParams.get('connectionId') || '',
        lang: pu.searchParams.get('lang') || resolveActiveUiLang(),
      });
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/history-sync/status' && req.method === 'GET') {
    try {
      const pu = new URL(req.url, 'http://127.0.0.1:39228');
      const result = await getCrossmemHistorySyncStatus(__dirname, {
        convId: pu.searchParams.get('convId') || '',
        projectKey: pu.searchParams.get('projectKey') || 'current',
      });
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/history-sync/start' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 32 * 1024);
      const result = await startCrossmemHistorySync(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/history-sync/pause' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 8 * 1024);
      const result = await pauseCrossmemHistorySync(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/history-sync/cancel' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 8 * 1024);
      const result = await cancelCrossmemHistorySync(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/history-sync/apply' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 256 * 1024);
      const result = await applyCrossmemHistorySync(__dirname, body || {});
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/compact/save-handoff' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 128 * 1024);
      const result = await runSmartCompactSaveHandoff(__dirname, body?.handoffDraft || body);
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/setup-app' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const target = String(body?.target || '').trim().toLowerCase();
      const result = await runCrossmemDesktopSetup(__dirname, target ? [target] : [], {
        withShortcut: body?.withShortcut !== false,
      });
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/api/crossmem/codex-shortcut' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 8 * 1024);
      const result = await createCrossmemCodexShortcut(__dirname, {
        launch: Boolean(body?.launch),
        dryRun: Boolean(body?.dryRun),
      });
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/byok-status') {
    try {
      const savedTk = (getSettings().toolkitSettings || {});
      const status = getByokStatus(BYOK_SECRETS_FILE, BYOK_USAGE_FILE);
      let crossmemUsage = null;
      let providerSettings = null;
      try {
        const u = await getCrossmemUsageReport(__dirname);
        if (u && u.ok) crossmemUsage = u;
      } catch {}
      try {
        const ps = await getCrossmemProviderSettings(__dirname);
        if (ps && ps.ok) providerSettings = ps;
      } catch {}
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({
        ...status,
        decisionRerankEnabled: savedTk.decisionRerankEnabled === true,
        crossmemUsage,
        providerSettings,
      }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/byok-keys' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 64 * 1024);
      const action = String(body?.action || '').trim();
      let result;
      if (action === 'add') {
        result = await addByokKey(BYOK_SECRETS_FILE, BYOK_USAGE_FILE, {
          apiKey: body.apiKey,
          label: body.label || ''
        });
      } else if (action === 'remove') {
        result = removeByokKey(BYOK_SECRETS_FILE, BYOK_USAGE_FILE, body.id);
      } else if (action === 'toggle') {
        result = toggleByokKey(BYOK_SECRETS_FILE, BYOK_USAGE_FILE, body.id, body.enabled);
      } else if (action === 'config') {
        result = updateByokConfig(BYOK_SECRETS_FILE, BYOK_USAGE_FILE, {
          rotationMode: body.rotationMode,
          softRpdLimit: body.softRpdLimit,
          rpmLimit: body.rpmLimit,
          tpmLimit: body.tpmLimit
        });
      } else {
        result = { ok: false, error: 'Unknown action (use add, remove, toggle, or config)' };
      }
      res.writeHead(result.ok ? 200 : 400, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  const vectorRoute = /^\/vector-(status|install|reindex|uninstall)$/.exec(reqPath);
  if (vectorRoute) {
    try {
      const params = new URL(req.url, 'http://127.0.0.1:39228').searchParams;
      const result = await vectorAction(vectorRoute[1], getSettings().toolkitSettings || {}, params);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/set-toolkit-settings') {
    // Zero-preflight simple GET route so HTTPS -> HTTP localhost writes never get blocked by CORS/PNA preflight
    try {
      const parsedUrl = new URL(req.url, 'http://127.0.0.1:39228');
      const rawData = parsedUrl.searchParams.get('data') || '';
      const body = rawData ? JSON.parse(rawData) : {};
      const patch = {};
      if (body && typeof body === 'object') {
        if (body.toolkitSettings && typeof body.toolkitSettings === 'object') {
          patch.toolkitSettings = body.toolkitSettings;
        } else if (
          body.chatWidth !== undefined ||
          body.contextEnabled !== undefined ||
          body.contextShowMiniBar !== undefined ||
          body.contextAutoPopup !== undefined ||
          body.contextThreshold !== undefined ||
          body.showSearchButton !== undefined || body.showMemoryButton !== undefined || body.showBookmarksButton !== undefined || body.showContextButton !== undefined ||
          body.promptNavEnabled !== undefined ||
          body.quotaEnabled !== undefined ||
          body.hideUpgradeBanner !== undefined ||
          body.hideLangCapsule !== undefined ||
          body.domTranslationEnabled !== undefined ||
          body.smartSearch !== undefined ||
          body.graphEnabled !== undefined ||
          body.vectorEnabled !== undefined ||
          body.vectorModel !== undefined ||
          body.embeddingProvider !== undefined ||
          body.ollamaEmbedModel !== undefined ||
          body.geminiEmbedModel !== undefined ||
          body.decisionRerankEnabled !== undefined ||
          body.rerankEngine !== undefined ||
          body.projectMemoryEnabled !== undefined ||
          body.smartCompactEnabled !== undefined ||
          body.starPromptDone !== undefined ||
          body.firstSeenAt !== undefined ||
          body.lastSeenWhatsNewVer !== undefined ||
          body.lastSeenSpotlightId !== undefined
        ) {
          patch.toolkitSettings = body;
        }
        if (typeof body.uiLang === 'string') patch.uiLang = body.uiLang;
        if (typeof body.preferredLocale === 'string') patch.preferredLocale = body.preferredLocale;
      }
      const saved = saveSettings(patch);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(JSON.stringify({
        success: true,
        hasSaved: Boolean(saved.toolkitSettings),
        toolkitSettings: saved.toolkitSettings || null,
        uiLang: saved.uiLang || null,
        preferredLocale: saved.preferredLocale || null
      }));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  if (reqPath === '/toolkit-settings') {
    if (req.method === 'POST') {
      try {
        const body = await readJsonBody(req, 64 * 1024);
        const patch = {};
        if (body && typeof body === 'object') {
          if (body.toolkitSettings && typeof body.toolkitSettings === 'object') {
            patch.toolkitSettings = body.toolkitSettings;
          } else if (
            body.chatWidth !== undefined ||
            body.contextEnabled !== undefined ||
            body.contextShowMiniBar !== undefined ||
            body.contextAutoPopup !== undefined ||
            body.contextThreshold !== undefined ||
            body.showSearchButton !== undefined || body.showMemoryButton !== undefined || body.showBookmarksButton !== undefined || body.showContextButton !== undefined ||
            body.promptNavEnabled !== undefined ||
            body.quotaEnabled !== undefined ||
            body.hideUpgradeBanner !== undefined ||
            body.hideLangCapsule !== undefined ||
            body.domTranslationEnabled !== undefined ||
            body.smartSearch !== undefined ||
            body.graphEnabled !== undefined ||
            body.vectorEnabled !== undefined ||
            body.vectorModel !== undefined ||
            body.embeddingProvider !== undefined ||
            body.ollamaEmbedModel !== undefined ||
            body.geminiEmbedModel !== undefined ||
            body.decisionRerankEnabled !== undefined ||
            body.rerankEngine !== undefined ||
            body.projectMemoryEnabled !== undefined ||
            body.smartCompactEnabled !== undefined ||
            body.starPromptDone !== undefined ||
            body.firstSeenAt !== undefined ||
            body.lastSeenWhatsNewVer !== undefined ||
            body.lastSeenSpotlightId !== undefined
          ) {
            patch.toolkitSettings = body;
          }
          if (typeof body.uiLang === 'string') patch.uiLang = body.uiLang;
          if (typeof body.preferredLocale === 'string') patch.preferredLocale = body.preferredLocale;
        }
        const saved = saveSettings(patch);
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        });
        res.end(JSON.stringify({
          success: true,
          hasSaved: Boolean(saved.toolkitSettings),
          toolkitSettings: saved.toolkitSettings || null,
          uiLang: saved.uiLang || null,
          preferredLocale: saved.preferredLocale || null
        }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
      return;
    }
    const cur = getSettings();
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify({
      authoritative: Boolean(cur.authoritative),
      hasSaved: Boolean(cur.toolkitSettings),
      toolkitSettings: cur.toolkitSettings || null,
      uiLang: cur.uiLang || null,
      preferredLocale: cur.preferredLocale || null
    }));
    return;
  }

  if (reqPath === '/bookmarks') {
    if (req.method === 'POST') {
      try {
        const body = await readJsonBody(req, 1024 * 1024);
        const incoming = (body && typeof body === 'object' && body.bookmarks && typeof body.bookmarks === 'object')
          ? body.bookmarks
          : body;
        const saved = saveBookmarksStore(incoming, { changed: body?.changed, deleted: body?.deleted });
        if (!sharedMemory) void mirrorBookmarksStoreToCrossmem(__dirname, saved).catch(() => {});
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        });
        res.end(JSON.stringify({ success: true, conversations: Object.keys(saved).length }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
      return;
    }
    let store;
    let authoritative = false;
    try {
      store = getBookmarksStore();
      authoritative = sharedMemory?.getStore().bookmarksAuthoritative() || false;
    } catch (err) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: err.message }));
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify({ bookmarks: store, authoritative }));
    return;
  }

  if (reqPath === '/status') {
    let isInternalProbe = req.headers['x-ag-internal'] === '1';
    let hasUiMarker = Boolean(req.headers.origin || req.headers.referer);
    try {
      const parsedUrl = new URL(req.url, 'http://127.0.0.1:39228');
      if (parsedUrl.searchParams.get('internal') === '1') isInternalProbe = true;
      const verParam = parsedUrl.searchParams.get('ver');
      if (verParam) {
        lastUiVersion = verParam;
        hasUiMarker = true;
      }
    } catch (e) {}
    if (!isInternalProbe && hasUiMarker) {
      lastUiHeartbeatAt = Date.now();
    }
    const localInfo = getLocalVersionInfo();
    if (!bootLocalVersion && localInfo.version) bootLocalVersion = localInfo.version;
    const diskCrossmemVer = getDiskCrossmemVersion(__dirname);
    const isBackendRestartNeeded = Boolean(backendRestartPending);
    const settings = getSettings();
    const locMeta = getLocalizationFileMeta(false);
    const effectiveRemoteVersion = (latestRemoteVersion && compareSemver(latestRemoteVersion, localInfo.version) >= 0)
      ? latestRemoteVersion
      : localInfo.version;
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store, no-cache, must-revalidate'
    });
    res.end(JSON.stringify({
      statusEvents: 1,
      updatePending: pendingPatchToApply || isBackendRestartNeeded,
      asarUnpatched: pendingPatchToApply,
      backendRestartPending: isBackendRestartNeeded,
      hotHandoffSupported: true,
      pid: process.pid,
      isHttpDaemon: IS_HTTP_DAEMON,
      watchedParentPids: [...watchedParentPids].filter((p) => isPidAlive(p)),
      bootVersion: bootLocalVersion || localInfo.version,
      bootCrossmemVersion: BOOT_CROSSMEM_VERSION,
      diskCrossmemVersion: diskCrossmemVer,
      version: localInfo.version,
      changelog: localInfo.changelog || "",
      latestRemoteVersion: effectiveRemoteVersion,
      latestRemoteChangelog: (latestRemoteVersion && compareSemver(latestRemoteVersion, localInfo.version) > 0 && latestRemoteChangelog)
        ? latestRemoteChangelog
        : (localInfo.changelog || ""),
      lastUpdateCheckAt,
      versionTransition,
      hotUpdateNotice,
      autoUpdate: settings.autoUpdate !== false,
      updateChannel: settings.updateChannel === "beta" ? "beta" : "stable",
      updateChannelExplicit: Boolean(settings.updateChannelExplicit),
      quotaAvailable: Boolean(resolveAgyBinary(false)),
      agyCliAuthState,
      agyCliAuthRequired: agyCliAuthState === 'sign_in_required',
      toolkitSettings: settings.toolkitSettings || null,
      toolkitSettingsAuthoritative: Boolean(settings.authoritative),
      bookmarkRevision: settings.authoritative ? sharedMemory.getStore().bookmarkRevision() : null,
      uiLang: settings.uiLang || null,
      preferredLocale: settings.preferredLocale || null,
      localizationHash: locMeta ? locMeta.hash : null,
      crossmemPanelHash: locMeta?.panelHash || null,
      crossmemPanelProvider: locMeta?.provider || null,
      contextEventClients: contextStreams.size,
      ownerId: CURRENT_OWNER_ID,
      port: CONTROL_PORT,
      corePort: getCrossmemUiPort(),
      hotReloadTransport: 'http',
      httpHotReloadUrl: `http://127.0.0.1:${CONTROL_PORT}/localization.js`
    }));
    return;
  }

  if (req.url && req.url.startsWith('/set-auto-update')) {
    const enabled = !(req.url.includes('enabled=0') || req.url.includes('enabled=false'));
    const updated = saveSettings({ autoUpdate: enabled });
    log(`[Settings] Auto-update toggled via HTTP UI: ${updated.autoUpdate}`);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, autoUpdate: updated.autoUpdate }));
    return;
  }

  if (req.url && req.url.startsWith('/set-update-channel')) {
    const ch = req.url.includes('channel=beta') ? 'beta' : 'stable';
    const updated = saveSettings({ updateChannel: ch });
    log(`[Settings] Update channel switched via HTTP UI: ${updated.updateChannel}`);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, updateChannel: updated.updateChannel }));
    return;
  }

  if (req.url === '/uninstall') {
    log("1-Click Uninstall requested from UI widget! Launching uninstaller.cjs --from-ui...");
    try {
      const uninstallerPath = path.join(__dirname, 'uninstaller.cjs');
      execFileSync(process.execPath, [uninstallerPath, '--from-ui'], { windowsHide: true, stdio: 'ignore' });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, message: "Uninstalling localization and restarting clean AntiGravity..." }));
      // Release port 39228 & SQLite locks promptly so uninstaller can clean installDir without taskkill /T
      setTimeout(() => {
        closeContextStreams();
        try { controlServer.close(); } catch (e) {}
        process.exit(0);
      }, 150);
    } catch (err) {
      log(`Uninstall error: ${err.message}`);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  if (req.url === '/dismiss-notice') {
    hotUpdateNotice = null;
    pendingPatchToApply = false;
    signalHostStatus();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true }));
    return;
  }

  if (req.url && (req.url === '/wrapped' || req.url.startsWith('/wrapped?'))) {
    const cm = resolveCrossmemWrappedFiles();
    const htmlPath = (cm && cm.htmlPath && fs.existsSync(cm.htmlPath))
      ? cm.htmlPath
      : path.join(__dirname, 'wrapped_ui.html');
    if (fs.existsSync(htmlPath)) {
      let html = fs.readFileSync(htmlPath, 'utf8');
      const marker = '/*__WRAPPED_IDES__*/null';
      if (html.includes(marker)) {
        const { IDE_META } = await loadWrappedModule();
        if (IDE_META) {
          const catalog = JSON.stringify(IDE_META).replace(/</g, '\\u003c');
          html = html.replace(marker, () => catalog);
        }
      }
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'self' 'unsafe-inline' blob: data:; connect-src 'self'; img-src 'self' blob: data:; frame-ancestors 'none';"
      });
      res.end(html);
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('wrapped_ui.html not found. Click Check for updates in (i) -> Info.');
    }
    return;
  }

  if (req.url && (req.url === '/api/wrapped/ping' || req.url.startsWith('/api/wrapped/ping?'))) {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, apiVersion: BACKEND_API_VERSION }));
    return;
  }

  if (req.url && (req.url === '/api/wrapped/progress' || req.url.startsWith('/api/wrapped/progress?'))) {
    try {
      const mod = await loadWrappedModule();
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(mod.getWrappedProgress()));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ running: false, error: e.message }));
    }
    return;
  }

  if (req.url && (req.url === '/guide' || req.url.startsWith('/guide?'))) {
    const htmlPath = path.join(__dirname, 'guide_ui.html');
    if (fs.existsSync(htmlPath)) {
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'self' 'unsafe-inline' blob: data:; connect-src 'self'; img-src 'self' blob: data:; frame-ancestors 'none';"
      });
      res.end(fs.readFileSync(htmlPath, 'utf8'));
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('guide_ui.html not found');
    }
    return;
  }

  if (req.url && (req.url === '/api/guide/status' || req.url.startsWith('/api/guide/status?'))) {
    try {
      const localInfo = getLocalVersionInfo();
      const s = getSettings();
      const tk = sanitizeToolkitSettings(s.toolkitSettings || {});
      let graphStats = { indexedChats: 0, entityEdges: 0 };
      try {
        const gs = await graphSummary();
        if (gs && typeof gs === 'object') {
          graphStats = {
            indexedChats: Number(gs.indexedChats || gs.totalChats || 0),
            entityEdges: Number(gs.entityEdges || gs.totalLinks || 0)
          };
        }
      } catch {}
      let vectorReady = false;
      try {
        const vs = await vectorStatusForHost(vectorOptions(tk));
        vectorReady = Boolean(vs && vs.runtimeInstalled && vs.modelCached);
      } catch {}
      let byokConfigured = false;
      let byokKeyCount = 0;
      let byokRotation = 'failover';
      let byokSoftRpdLimit = 9500;
      try {
        const bs = getByokStatus(BYOK_SECRETS_FILE, BYOK_USAGE_FILE);
        byokConfigured = Boolean(bs && bs.configured);
        byokKeyCount = Number.isFinite(Number(bs && bs.enabledKeysCount))
          ? Number(bs.enabledKeysCount)
          : (Array.isArray(bs && bs.keys) ? bs.keys.length : 0);
        if (bs && (bs.rotationMode === 'round-robin' || bs.rotationMode === 'failover')) {
          byokRotation = bs.rotationMode;
        }
        if (bs && Number.isFinite(Number(bs.softRpdLimit)) && Number(bs.softRpdLimit) > 0) {
          byokSoftRpdLimit = Math.round(Number(bs.softRpdLimit));
        }
      } catch {}
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({
        ok: true,
        version: localInfo.version || '5.1.1',
        apiVersion: BACKEND_API_VERSION,
        platform: process.platform,
        uiLang: resolveActiveUiLang(),
        autoUpdate: s.autoUpdate !== false,
        toolkitSettings: tk,
        graph: graphStats,
        vectorReady,
        byokConfigured,
        byokKeyCount,
        byokRotation,
        byokSoftRpdLimit
      }));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return;
  }

  if (req.url && (req.url === '/api/wrapped/chats' || req.url.startsWith('/api/wrapped/chats?'))) {
    try {
      const parsed = new URL(req.url, 'http://127.0.0.1:39228');
      const query = (parsed.searchParams.get('q') || '').trim();
      const project = (parsed.searchParams.get('project') || '').trim();
      const sources = (parsed.searchParams.get('sources') || 'all').trim();
      const limit = parseInt(parsed.searchParams.get('limit') || '160', 10) || 160;
      const mod = await loadWrappedModule();
      const data = await mod.listWrappedChats({
        backupsDir: path.join(__dirname, 'backups'),
        query,
        project,
        sources,
        limit
      });
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: e.message, chats: [] }));
    }
    return;
  }

  if (req.url && (req.url === '/api/wrapped' || req.url.startsWith('/api/wrapped?'))) {
    try {
      const parsed = new URL(req.url, 'http://127.0.0.1:39228');
      const year = parseInt(parsed.searchParams.get('year') || String(new Date().getFullYear()), 10) || new Date().getFullYear();
      const period = (parsed.searchParams.get('period') || 'year').trim().toLowerCase();
      const from = (parsed.searchParams.get('from') || '').trim();
      const to = (parsed.searchParams.get('to') || '').trim();
      const scope = (parsed.searchParams.get('scope') || 'all').trim().toLowerCase();
      const project = (parsed.searchParams.get('project') || '').trim();
      const sources = (parsed.searchParams.get('sources') || 'all').trim();
      const chatsRaw = (parsed.searchParams.get('chats') || '').trim();
      const convIds = chatsRaw ? chatsRaw.split(',').map((s) => s.trim()).filter(Boolean) : [];
      const tzRaw = parsed.searchParams.get('tz');
      const tzOffsetMin = tzRaw !== null && tzRaw !== '' && Number.isFinite(Number(tzRaw)) ? Number(tzRaw) : new Date().getTimezoneOffset();
      const forceRefresh = parsed.searchParams.get('refresh') === '1' || parsed.searchParams.get('refresh') === 'true';
      const mod = await loadWrappedModule();
      const stats = await mod.buildWrappedStats({
        brainDir: ANTIGRAVITY_BRAIN_DIR,
        backupsDir: path.join(__dirname, 'backups'),
        year,
        period,
        from,
        to,
        scope,
        project,
        sources,
        convIds,
        tzOffsetMin,
        forceRefresh
      });
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate'
      });
      res.end(JSON.stringify(stats));
    } catch (e) {
      log(`[Wrapped] Error generating stats: ${e.message}`);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }

  if (req.url && req.url.startsWith('/check-update')) {
    const isForce = req.url.includes('force=1') || req.url.includes('force=true');
    const result = await checkAndApplyGithubUpdate({ force: isForce });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(result));
    return;
  }

  if (reqPath === '/api/reload-backend') {
    if (req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
      return;
    }
    if (!isLocalRequestOriginAllowed(req)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Forbidden origin' }));
      return;
    }
    const immediate = !(req.url || '').includes('wait=1');
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, status: 'reloading', fromPid: process.pid, port: CONTROL_PORT }));
    setTimeout(() => {
      void triggerHotBackendHandoff('api_reload_backend', { immediate });
    }, 60);
    return;
  }

  if (reqPath === '/api/adopt-parent') {
    if (req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
      return;
    }
    if (!isLocalRequestOriginAllowed(req)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Forbidden origin' }));
      return;
    }
    let body = '';
    req.on('data', (ch) => { if (body.length < 4096) body += ch; });
    req.on('end', () => {
      try {
        const parsed = body ? JSON.parse(body) : {};
        const newPid = Math.max(0, parseInt(parsed?.pid || '0', 10) || 0);
        let removedDead = false;
        for (const p of [...watchedParentPids]) {
          if (!isPidAlive(p)) {
            watchedParentPids.delete(p);
            removedDead = true;
          }
        }
        const addedNewParent = newPid > 0 && newPid !== process.pid && isPidAlive(newPid) && !watchedParentPids.has(newPid);
        if (addedNewParent) {
          watchedParentPids.add(newPid);
        }
        if ((addedNewParent || removedDead) && isPrimaryUiInstance && !IS_TEST_MINIMAL && !IS_HEADLESS_SUBAGENT_CALL) {
          // A new MCP parent just connected to this surviving --http-daemon (e.g. right after an official
          // AntiGravity IDE update restarted the app in <180s). Re-verify app.asar on disk immediately.
          const adoptCheckTimer = setTimeout(() => {
            if (isPrimaryUiInstance && !isCheckingUpdate && !__handoffInFlight) {
              try { checkAsarHashAndAutoBuildPatch({ trigger: 'adopt_parent' }); } catch {}
            }
          }, 400);
          if (typeof adoptCheckTimer.unref === 'function') adoptCheckTimer.unref();
        }
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, pid: process.pid, watchedParentPids: [...watchedParentPids] }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: e?.message || 'Invalid JSON' }));
      }
    });
    return;
  }

  // Built-in Self-Diagnostics, 1-click Repair & Anonymized Bug-Report endpoints (1-in-1 with CrossMem)
  const sanitizeAgyDiagText = (raw, maxLen = 260) => {
    let s = String(raw || '');
    s = s.replace(/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]{16,}?-----END [A-Z0-9 ]*PRIVATE KEY-----/g, '[REDACTED:PRIVATE_KEY]');
    s = s.replace(/\bAIza[0-9A-Za-z_-]{24,45}\b/g, '[REDACTED:GOOGLE_API_KEY]');
    s = s.replace(/\bsk-ant-[A-Za-z0-9_-]{20,}\b/g, '[REDACTED:ANTHROPIC_KEY]');
    s = s.replace(/\bsk-(?:proj-|svcacct-|live-|test-)?[A-Za-z0-9_-]{24,}\b/g, '[REDACTED:OPENAI_KEY]');
    s = s.replace(/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b/g, '[REDACTED:GITHUB_TOKEN]');
    s = s.replace(/\beyJ[A-Za-z0-9_-]{12,}\.eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\b/g, '[REDACTED:JWT]');
    s = s.replace(/\bBearer\s+[A-Za-z0-9._~+/=-]{24,}\b/gi, 'Bearer [REDACTED:TOKEN]');
    s = s.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED:EMAIL]');
    s = s.replace(/[A-Za-z]:\\Users\\[^\\/\r\n"'`<>|]+/gi, '~');
    s = s.replace(/\/(?:Users|home)\/[^/\r\n"'`<>|]+/g, '~');
    s = s.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, (ip) => (ip === '127.0.0.1' || ip === '0.0.0.0' ? ip : '[REDACTED:IP]'));
    if (maxLen > 0 && s.length > maxLen) s = `${s.slice(0, maxLen)}…`;
    return s.trim();
  };

  const readJsonBodySmall = (request, maxBytes = 65536) => new Promise((resolve) => {
    let raw = '';
    request.on('data', (ch) => { if (raw.length < maxBytes) raw += ch; });
    request.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); }
    });
    request.on('error', () => resolve({}));
  });

  const buildLocalAgyDiagnosticsFallback = () => {
    const t0 = Date.now();
    const localInfo = getLocalVersionInfo();
    const s = getSettings();
    let byokOk = false;
    let byokKeys = 0;
    try {
      const bs = getByokStatus(BYOK_SECRETS_FILE, BYOK_USAGE_FILE);
      byokOk = Boolean(bs && bs.configured);
      byokKeys = Number(bs?.enabledKeysCount || (Array.isArray(bs?.keys) ? bs.keys.length : 0));
    } catch {}
    let recentErrs = [];
    try {
      if (fs.existsSync(LOG_FILE)) {
        const lines = fs.readFileSync(LOG_FILE, 'utf8').split(/\r?\n/).slice(-120);
        recentErrs = lines
          .filter((l) => /\b(?:error|fail|exception|eaddrinuse|sqlite_busy|sqlite_corrupt|fatal|401|403|429|timeout)\b/i.test(l) && !/port\s+\d+\s+notice:\s*listen\s+EADDRINUSE/i.test(l))
          .slice(-25)
          .map((l) => `[agy] ${sanitizeAgyDiagText(l, 240)}`);
      }
    } catch {}
    const corePortNow = getCrossmemUiPort();
    const checks = [
      {
        id: 'daemons',
        status: 'warn',
        summary: `AGY daemon (:${CONTROL_PORT}) OK · CrossMem Core (:${corePortNow}) offline`,
        detail: 'CrossMem Core daemon is not running right now. Click Fix to start it.',
        fixable: true,
        repairAction: 'restart_daemon',
        actionKind: 'repair',
      },
      { id: 'sqlite', status: fs.existsSync(MEMORY_GRAPH_DB) ? 'ok' : 'warn', summary: fs.existsSync(MEMORY_GRAPH_DB) ? 'Local graph DB readable' : 'Graph DB not initialized yet', detail: '' },
      { id: 'ide_integration', status: 'ok', summary: `AntiGravity Features v${localInfo.version || '5.7'} active`, detail: `uiLang=${resolveActiveUiLang()} · channel=${s.updateChannel || 'stable'}` },
      { id: 'ai_providers', status: 'ok', summary: byokOk ? `Gemini BYOK active (${byokKeys} key(s))` : 'Offline mode (0 API keys)', detail: '' },
      { id: 'search_index', status: 'ok', summary: 'Local FTS5/Graph search ready', detail: '' },
      { id: 'recent_logs', status: recentErrs.length > 0 ? 'warn' : 'ok', summary: recentErrs.length ? `${recentErrs.length} recent error line(s)` : 'No recent daemon errors', detail: recentErrs[recentErrs.length - 1] || '' },
    ];
    const summary = { ok: 0, warn: 0, error: 0 };
    for (const c of checks) summary[c.status] = (summary[c.status] || 0) + 1;
    const workerUrl = String(process.env.CROSSMEM_BUG_REPORT_URL || 'https://api.crossmem-reports.workers.dev/v1/report').trim();
    return {
      ok: true,
      checkedAt: new Date().toISOString(),
      elapsedMs: Date.now() - t0,
      overall: summary.error > 0 ? 'error' : (summary.warn > 0 ? 'warn' : 'ok'),
      summary,
      env: {
        product: 'antigravity-features+crossmem',
        crossmemVersion: 'offline',
        antigravityFeaturesVersion: String(localInfo.version || ''),
        hostSource: 'agy',
        uiLang: resolveActiveUiLang(),
        os: `${process.platform} ${os.release()}`,
        arch: process.arch,
        node: process.version,
      },
      checks,
      recentErrors: recentErrs,
      reportChannels: {
        githubIssueBase: 'https://github.com/WiseYaroslav28/antigravity-features-v2/issues/new',
        workerUrl,
        workerReady: Boolean(workerUrl),
      },
    };
  };

  const buildLocalAgyBugReport = (diag, userNote = '') => {
    const rid = crypto.randomBytes(4).toString('hex');
    const env = diag?.env || {};
    const note = sanitizeAgyDiagText(userNote, 600);
    const checks = Array.isArray(diag?.checks) ? diag.checks : [];
    const failing = checks.filter((c) => c.status !== 'ok').map((c) => c.id).join(', ') || 'general';
    const title = sanitizeAgyDiagText(`[Diagnostics ${rid}] agy · ${diag?.overall || 'report'} (${failing})`, 140);
    const uiLang = String(env.uiLang || resolveActiveUiLang() || '').trim();
    const lines = [
      `### Anonymized Self-Diagnostics Report (\`${rid}\`)`,
      '',
      `- **Product:** ${env.product || 'antigravity-features+crossmem'}`,
      `- **AntiGravity Features:** v${env.antigravityFeaturesVersion || getLocalVersionInfo().version || 'unknown'} · **CrossMem:** v${env.crossmemVersion || 'unknown'}`,
      `- **IDE:** \`agy\`${uiLang ? ` · **UI Language:** \`${uiLang}\`` : ''}`,
      `- **Environment:** \`${env.os || process.platform}\` (${env.arch || process.arch}) · Node \`${env.node || process.version}\``,
      `- **Overall:** \`${diag?.overall || 'unknown'}\` (${new Date().toISOString()})`,
    ];
    if (note) lines.push('', '### User Note', note);
    lines.push('', '### Subsystem Checks (6)');
    for (const c of checks) {
      const ic = c.status === 'error' ? '❌' : (c.status === 'warn' ? '⚠️' : '✅');
      lines.push(`- ${ic} **${c.id}** (\`${c.status}\`): ${sanitizeAgyDiagText(c.summary, 180)}${c.detail ? ` — ${sanitizeAgyDiagText(c.detail, 200)}` : ''}`);
    }
    const errs = Array.isArray(diag?.recentErrors) ? diag.recentErrors.slice(-25).map((e) => sanitizeAgyDiagText(e, 240)) : [];
    if (errs.length) lines.push('', '### Recent Sanitized Errors', '```text', ...errs, '```');
    lines.push('', '_Privacy verified: zero API keys, zero chat content, zero local usernames or folder paths._');
    const markdown = sanitizeAgyDiagText(lines.join('\n'), 0);
    const bodyForUrl = markdown.length > 4800 ? `${markdown.slice(0, 4760)}\n\n…(full report copied to clipboard)` : markdown;
    const qp = new URLSearchParams({ labels: 'bug,self-diagnostics', title, body: bodyForUrl });
    const githubIssueUrl = `https://github.com/WiseYaroslav28/antigravity-features-v2/issues/new?${qp.toString()}`;
    return {
      ok: true,
      reportId: rid,
      title,
      markdown,
      githubIssueUrl,
      payload: {
        schemaVersion: 1,
        reportId: rid,
        createdAt: new Date().toISOString(),
        title,
        product: env.product || 'antigravity-features+crossmem',
        crossmemVersion: env.crossmemVersion || 'unknown',
        antigravityFeaturesVersion: env.antigravityFeaturesVersion || getLocalVersionInfo().version || 'unknown',
        hostSource: 'agy',
        uiLang,
        os: env.os || `${process.platform} ${os.release()}`,
        arch: env.arch || process.arch,
        node: env.node || process.version,
        overall: diag?.overall || 'unknown',
        userNote: note,
        checks: checks.map((c) => ({ id: c.id, status: c.status, summary: sanitizeAgyDiagText(c.summary, 180), detail: sanitizeAgyDiagText(c.detail, 200) })),
        recentErrors: errs,
      },
    };
  };

  if (reqPath === '/api/diagnostics') {
    if (!isLocalRequestOriginAllowed(req)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Forbidden origin' }));
      return;
    }
    const fetchCoreDiag = async () => {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 4500);
      try {
        const r = await fetch(`http://127.0.0.1:${getCrossmemUiPort()}/api/diagnostics?hostSource=agy`, { signal: ctrl.signal });
        if (r.ok) {
          const data = await r.json();
          if (data && data.ok) {
            if (!data.env) data.env = {};
            data.env.antigravityFeaturesVersion = String(getLocalVersionInfo().version || data.env.antigravityFeaturesVersion || '');
            data.env.uiLang = String(resolveActiveUiLang() || data.env.uiLang || '');
            return data;
          }
        }
      } catch {}
      finally { clearTimeout(tm); }
      return null;
    };
    let coreDiag = await fetchCoreDiag();
    if (!coreDiag && process.env.ANTIGRAVITY_TEST_MINIMAL !== '1' && process.env.CROSSMEM_NO_DAEMON !== '1') {
      const nowMs = Date.now();
      if (nowMs - (globalThis.__agyLastDiagCoreWakeAt || 0) >= 15_000) {
        globalThis.__agyLastDiagCoreWakeAt = nowMs;
        try {
          const wake = await ensureCrossmemWebUi(__dirname);
          if (wake?.ok) coreDiag = await fetchCoreDiag();
        } catch {}
      }
    }
    if (coreDiag) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(coreDiag));
      return;
    }
    const fb = buildLocalAgyDiagnosticsFallback();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(fb));
    return;
  }

  if (reqPath === '/api/diagnostics/repair') {
    if (req.method !== 'POST' || !isLocalRequestOriginAllowed(req)) {
      res.writeHead(req.method !== 'POST' ? 405 : 403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Not allowed' }));
      return;
    }
    const body = await readJsonBodySmall(req);
    const actions = [];
    let diagnostics = null;
    const callCoreRepair = async () => {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 3500);
      try {
        const r = await fetch(`http://127.0.0.1:${getCrossmemUiPort()}/api/diagnostics/repair`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hostSource: 'agy', reloadAgy: false }),
          signal: ctrl.signal,
        });
        if (r.ok) {
          const data = await r.json();
          if (Array.isArray(data?.actions)) actions.push(...data.actions);
          if (data?.diagnostics?.ok) diagnostics = data.diagnostics;
          return true;
        }
      } catch {}
      finally { clearTimeout(tm); }
      return false;
    };
    let repaired = await callCoreRepair();
    if (!repaired && process.env.ANTIGRAVITY_TEST_MINIMAL !== '1' && process.env.CROSSMEM_NO_DAEMON !== '1') {
      try {
        const wake = await ensureCrossmemWebUi(__dirname);
        if (wake?.ok) {
          actions.push(`Started CrossMem Core daemon (:${getCrossmemUiPort()})`);
          await callCoreRepair();
        }
      } catch {}
    }
    if (!diagnostics) diagnostics = buildLocalAgyDiagnosticsFallback();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, actions, diagnostics }));
    if (body?.reloadBackend) {
      setTimeout(() => { void triggerHotBackendHandoff('diag_repair', { immediate: true }); }, 120);
    }
    return;
  }

  if (reqPath === '/api/diagnostics/report-bundle') {
    if (req.method !== 'POST' || !isLocalRequestOriginAllowed(req)) {
      res.writeHead(req.method !== 'POST' ? 405 : 403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Not allowed' }));
      return;
    }
    const body = await readJsonBodySmall(req);
    try {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 2500);
      try {
        const r = await fetch(`http://127.0.0.1:${getCrossmemUiPort()}/api/diagnostics/report-bundle`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hostSource: 'agy', diagnostics: body.diagnostics, userNote: body.userNote || '' }),
          signal: ctrl.signal,
        });
        if (r.ok) {
          const data = await r.json();
          if (data && data.ok) {
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
            res.end(JSON.stringify(data));
            return;
          }
        }
      } finally {
        clearTimeout(tm);
      }
    } catch {}
    const bundle = buildLocalAgyBugReport(body.diagnostics || buildLocalAgyDiagnosticsFallback(), body.userNote || '');
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(bundle));
    return;
  }

  if (reqPath === '/api/diagnostics/submit') {
    if (req.method !== 'POST' || !isLocalRequestOriginAllowed(req)) {
      res.writeHead(req.method !== 'POST' ? 405 : 403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Not allowed' }));
      return;
    }
    const body = await readJsonBodySmall(req);
    try {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 11000);
      try {
        const r = await fetch(`http://127.0.0.1:${getCrossmemUiPort()}/api/diagnostics/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hostSource: 'agy', diagnostics: body.diagnostics, userNote: body.userNote || '' }),
          signal: ctrl.signal,
        });
        const data = await r.json().catch(() => null);
        if (data) {
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end(JSON.stringify(data));
          return;
        }
      } finally {
        clearTimeout(tm);
      }
    } catch {}
    const workerUrl = String(process.env.CROSSMEM_BUG_REPORT_URL || 'https://api.crossmem-reports.workers.dev/v1/report').trim();
    const bundle = buildLocalAgyBugReport(body.diagnostics || buildLocalAgyDiagnosticsFallback(), body.userNote || '');
    if (!workerUrl) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ ok: false, notConfigured: true, reportId: bundle.reportId, githubIssueUrl: bundle.githubIssueUrl, markdown: bundle.markdown }));
      return;
    }
    try {
      const wr = await fetch(workerUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bundle.payload),
      });
      const wd = await wr.json().catch(() => null);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(wr.ok && wd?.ok ? wd : { ok: false, reportId: bundle.reportId, githubIssueUrl: bundle.githubIssueUrl, error: wd?.error || `HTTP ${wr.status}` }));
    } catch (err) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ ok: false, reportId: bundle.reportId, githubIssueUrl: bundle.githubIssueUrl, error: sanitizeAgyDiagText(err?.message || err, 140) }));
    }
    return;
  }

  if (reqPath === '/api/diagnostics/reports' || reqPath === '/api/diagnostics/reports/seen' || reqPath === '/api/diagnostics/reports/reply') {
    const isGet = reqPath === '/api/diagnostics/reports';
    if ((isGet && req.method !== 'GET') || (!isGet && req.method !== 'POST') || !isLocalRequestOriginAllowed(req)) {
      res.writeHead(!isLocalRequestOriginAllowed(req) ? 403 : 405, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Not allowed' }));
      return;
    }
    const qsIdx = String(req.url || '').indexOf('?');
    const qs = qsIdx >= 0 ? String(req.url || '').slice(qsIdx) : '';
    const body = isGet ? null : await readJsonBodySmall(req);
    try {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 9000);
      try {
        const r = await fetch(`http://127.0.0.1:${getCrossmemUiPort()}${reqPath}${qs}`, {
          method: isGet ? 'GET' : 'POST',
          headers: isGet ? undefined : { 'Content-Type': 'application/json' },
          body: isGet ? undefined : JSON.stringify(body || {}),
          signal: ctrl.signal,
        });
        const data = await r.json().catch(() => null);
        if (data) {
          res.writeHead(r.ok ? 200 : r.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end(JSON.stringify(data));
          return;
        }
      } finally {
        clearTimeout(tm);
      }
    } catch {}
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(isGet ? { ok: true, reports: [], unreadCount: 0 } : { ok: false, error: 'CrossMem daemon unavailable' }));
    return;
  }

  if (reqPath === '/shutdown') {
    if (req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
      return;
    }
    if (!isLocalRequestOriginAllowed(req)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Forbidden origin' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, pid: process.pid, isHttpDaemon: IS_HTTP_DAEMON }));
    setTimeout(() => {
      stopAllPrimaryLoops();
      try { controlServer.close(); } catch {}
      if (IS_HTTP_DAEMON) process.exit(0);
    }, 60);
    return;
  }

  if (req.url === '/restart') {
    log("1-Click Restart requested from UI widget! Launching exit_patcher.cjs --restart...");
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, message: "Restarting AntiGravity..." }));

    spawnExitPatcher(['--restart']);
    // Release port promptly so the relaunched IDE's new index.js owns primary instance without EADDRINUSE
    setTimeout(() => {
      stopAllPrimaryLoops();
      try { controlServer.close(); } catch (e) {}
      process.exit(0);
    }, 150);
    return;
  }

  res.writeHead(404);
  res.end();
});

function isLocalRequestOriginAllowed(req) {
  const origin = String(req?.headers?.origin || '').trim();
  if (!origin) return true;
  if (origin === 'null' || origin === 'file://') return true;
  try {
    const parsed = new URL(origin);
    if (['app:', 'vscode-webview:', 'plugin:'].includes(parsed.protocol)) return true;
    return ['http:', 'https:'].includes(parsed.protocol) &&
      ['127.0.0.1', 'localhost', '[::1]'].includes(parsed.hostname);
  } catch { return false; }
}

function persistHotHandoffNotice(transition) {
  if (!transition || typeof transition !== 'object') return;
  try {
    fs.mkdirSync(path.dirname(HOT_HANDOFF_NOTICE_FILE), { recursive: true });
    fs.writeFileSync(HOT_HANDOFF_NOTICE_FILE, JSON.stringify({ ...transition, savedAt: Date.now() }), 'utf8');
  } catch {}
}

function hydrateHotHandoffNoticeIfFresh() {
  try {
    if (!fs.existsSync(HOT_HANDOFF_NOTICE_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(HOT_HANDOFF_NOTICE_FILE, 'utf8') || '{}');
    try { fs.unlinkSync(HOT_HANDOFF_NOTICE_FILE); } catch {}
    if (raw && raw.to && Number(raw.savedAt || 0) > 0 && (Date.now() - Number(raw.savedAt)) < 120_000) {
      hotUpdateNotice = {
        from: raw.from || '',
        to: raw.to,
        changelog: raw.changelog || '',
        updatedAt: raw.updatedAt || new Date().toISOString(),
      };
    }
  } catch {}
}

function stopAllPrimaryLoops() {
  closeContextStreams();
  isPrimaryUiInstance = false;
  __primaryLoopsStarted = false;
  while (__primaryTimers.length > 0) {
    const t = __primaryTimers.pop();
    try { clearTimeout(t); } catch {}
    try { clearInterval(t); } catch {}
  }
  if (__handoffDeferredTimer) {
    clearTimeout(__handoffDeferredTimer);
    __handoffDeferredTimer = null;
  }
  if (__daemonWatchdogTimer) {
    clearInterval(__daemonWatchdogTimer);
    __daemonWatchdogTimer = null;
  }
  try { stopCrossmemChronicleWatcher(); } catch {}
  try { void stopCrossmemCoreDaemonLease(); } catch {}
}

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err && err.code === 'EPERM';
  }
}

function startDaemonOrphanWatchdog() {
  if (!IS_HTTP_DAEMON || __daemonWatchdogTimer) return;
  const checkMs = Math.max(200, parseInt(process.env.AGY_ORPHAN_CHECK_MS || '10000', 10) || 10000);
  const idleLimitMs = Math.max(500, parseInt(process.env.AGY_ORPHAN_IDLE_MS || '180000', 10) || 180000);
  __daemonWatchdogTimer = setInterval(() => {
    if (__handoffInFlight) return;
    let anyParentAlive = false;
    for (const p of [...watchedParentPids]) {
      if (isPidAlive(p)) {
        anyParentAlive = true;
      } else {
        watchedParentPids.delete(p);
      }
    }
    if (anyParentAlive) return;
    if (contextStreams.size) return;
    const lastSeen = Math.max(DAEMON_BOOT_AT, lastUiHeartbeatAt || 0);
    if ((Date.now() - lastSeen) >= idleLimitMs) {
      log(`[HttpDaemon] All watched MCP parents (${WATCH_PID || 'none'}) gone and UI inactive for ${Math.round((Date.now() - lastSeen) / 1000)}s. Exiting cleanly.`);
      stopAllPrimaryLoops();
      try { controlServer.close(); } catch {}
      setTimeout(() => process.exit(0), 80);
    }
  }, checkMs);
  if (typeof __daemonWatchdogTimer.unref === 'function') __daemonWatchdogTimer.unref();
}

async function triggerHotBackendHandoff(reason = 'update', opts = {}) {
  if (__handoffInFlight || IS_HEADLESS_SUBAGENT_CALL) {
    return { ok: true, status: 'already_in_progress' };
  }
  if (!isPrimaryUiInstance) {
    return { ok: false, error: 'not_primary_instance' };
  }
  const watcherSt = typeof getCrossmemChronicleWatcherState === 'function' ? getCrossmemChronicleWatcherState() : null;
  if (!opts.immediate && watcherSt?.crystallizing) {
    const deferCount = Number(opts._deferCount || 0);
    if (deferCount < 15) {
      if (!__handoffDeferredTimer) {
        __handoffDeferredTimer = setTimeout(() => {
          __handoffDeferredTimer = null;
          void triggerHotBackendHandoff(reason, { ...opts, _deferCount: deferCount + 1 });
        }, 3000);
        if (typeof __handoffDeferredTimer.unref === 'function') __handoffDeferredTimer.unref();
      }
      log(`[HotHandoff] Deferred (${reason}): Chronicle watcher busy (retry #${deferCount + 1}).`);
      return { ok: true, status: 'deferred_watcher_busy' };
    }
  }

  __handoffInFlight = true;
  if (__handoffDeferredTimer) {
    clearTimeout(__handoffDeferredTimer);
    __handoffDeferredTimer = null;
  }

  // Validate syntax of index.js BEFORE releasing port so a corrupted file never leaves UI without backend
  try {
    execFileSync(process.execPath, ['--check', __filename], { windowsHide: true, stdio: 'ignore', timeout: 8000 });
  } catch (syntaxErr) {
    __handoffInFlight = false;
    backendRestartPending = true;
    signalHostStatus();
    log(`[HotHandoff] Aborted (${reason}): index.js syntax check failed: ${syntaxErr.message}`);
    return { ok: false, error: 'syntax_check_failed' };
  }

  if (hotUpdateNotice) persistHotHandoffNotice(hotUpdateNotice);
  log(`[HotHandoff] Starting seamless handoff (reason=${reason}, fromPid=${process.pid}, isDaemon=${IS_HTTP_DAEMON}, port=${CONTROL_PORT})...`);

  stopAllPrimaryLoops();
  __handedOffToDaemon = true;

  const liveWatchedParent = [...watchedParentPids].find((p) => p !== process.pid && isPidAlive(p)) || 0;
  const rootWatchPid = IS_HTTP_DAEMON ? liveWatchedParent : process.pid;

  await new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    const hardTimer = setTimeout(() => {
      try { if (typeof controlServer.closeAllConnections === 'function') controlServer.closeAllConnections(); } catch {}
      try { if (legacyCompatServer && typeof legacyCompatServer.closeAllConnections === 'function') legacyCompatServer.closeAllConnections(); } catch {}
      finish();
    }, 600);
    if (typeof hardTimer.unref === 'function') hardTimer.unref();
    try {
      if (legacyCompatServer) {
        try { legacyCompatServer.close(); } catch {}
        legacyCompatServer = null;
      }
      controlServer.close(() => {
        clearTimeout(hardTimer);
        finish();
      });
      if (typeof controlServer.closeIdleConnections === 'function') {
        controlServer.closeIdleConnections();
      }
    } catch {
      clearTimeout(hardTimer);
      finish();
    }
  });

  const daemonArgs = [__filename, '--http-daemon'];
  if (rootWatchPid > 0) daemonArgs.push('--watch-pid', String(rootWatchPid));
  if (EXPLICIT_CONTROL_PORT > 0) daemonArgs.push('--port', String(EXPLICIT_CONTROL_PORT));
  if (IS_TEST_MINIMAL) daemonArgs.push('--test-minimal');

  try {
    const child = spawn(process.execPath, daemonArgs, {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      cwd: __dirname,
      env: {
        ...process.env,
        AGY_HTTP_DAEMON: '1',
        ...(rootWatchPid > 0 ? { AGY_WATCH_PID: String(rootWatchPid) } : {}),
        ...(EXPLICIT_CONTROL_PORT > 0 ? { AGY_CONTROL_PORT: String(EXPLICIT_CONTROL_PORT) } : {}),
        ...(IS_TEST_MINIMAL ? { AGY_TEST_MINIMAL: '1' } : {}),
        AGY_HANDOFF_FROM_VER: bootLocalVersion || '',
      },
    });
    child.unref();
    log(`[HotHandoff] Spawned fresh --http-daemon (newPid=${child.pid}, watchPid=${rootWatchPid}, keepMcpAlive=${!IS_HTTP_DAEMON}).`);
    if (IS_HTTP_DAEMON) {
      setTimeout(() => process.exit(0), 100);
    }
    return { ok: true, status: 'handed_off', newPid: child.pid, keptMcpAlive: !IS_HTTP_DAEMON };
  } catch (spawnErr) {
    __handoffInFlight = false;
    backendRestartPending = true;
    signalHostStatus();
    log(`[HotHandoff] Failed to spawn fresh daemon: ${spawnErr.message}`);
    return { ok: false, error: spawnErr.message };
  }
}

let __patchRebuildInFlight = false;
let __patchRebuildQueued = null;
let __daemonListenAttempts = 0;

function onControlServerListening() {
  if (__secondaryFailoverTimer) {
    clearInterval(__secondaryFailoverTimer);
    __secondaryFailoverTimer = null;
  }
  isPrimaryUiInstance = true;
  hydrateHotHandoffNoticeIfFresh();
  writeActiveUserPortsLock({
    ownerId: CURRENT_OWNER_ID,
    agyPort: CONTROL_PORT,
    agyPid: process.pid,
  });
  log(`Control HTTP server listening on 127.0.0.1:${CONTROL_PORT} (pid=${process.pid}, daemon=${IS_HTTP_DAEMON}, owner=${CURRENT_OWNER_ID})`);
  // Seamless best-effort hot-reload bridge on legacy port 39228 so un-restarted <=5.8.26 windows
  // can fetch /status and /localization.js to switch live onto CONTROL_PORT (silently skipped on EADDRINUSE).
  if (
    !legacyCompatServer
    && !IS_TEST_MINIMAL
    && process.env.AGY_NO_LEGACY_BRIDGE !== '1'
    && (!EXPLICIT_CONTROL_PORT || EXPLICIT_CONTROL_PORT === USER_PORTS.agyPort)
    && CONTROL_PORT !== 39228
  ) {
    try {
      const reqListener = controlServer.listeners('request')[0];
      if (typeof reqListener === 'function') {
        const compat = http.createServer(reqListener);
        compat.on('error', () => {
          if (legacyCompatServer === compat) legacyCompatServer = null;
        });
        compat.listen(39228, '127.0.0.1', () => {
          legacyCompatServer = compat;
          log(`[HotHandoff] Temporary legacy bridge active on 127.0.0.1:39228 -> ${CONTROL_PORT} for live upgrade.`);
        });
      }
    } catch {}
  }
  if (IS_HTTP_DAEMON) {
    startDaemonOrphanWatchdog();
  }
  if (!IS_TEST_MINIMAL) {
    try { startCrossmemChronicleWatcher(__dirname, log); } catch (e) {}
    // Hold a live Multi-IDE lease against the single external CrossMem Core Daemon (127.0.0.1:39229) FIRST
    // so Core Daemon owns the shared Hot CLI Broker and survives closing individual AntiGravity windows!
    setTimeout(() => {
      if (isPrimaryUiInstance) {
        void startCrossmemCoreDaemonLease(__dirname, log, {
          clientKind: IS_HTTP_DAEMON ? 'antigravity-features-daemon' : 'antigravity-features-mcp',
        }).catch(() => {});
      }
    }, 800).unref?.();
    setTimeout(() => {
      if (isPrimaryUiInstance) {
        try { startCrossmemHotCliBroker(__dirname, log).catch(() => {}); } catch (e) {}
      }
    }, 3800).unref?.();
    // Only the single primary UI instance (port owner) checks/rebuilds app.asar.patched,
    // preventing secondary short-lived MCP stdio connections from racing on app.asar.patched!
    try { checkAsarHashAndAutoBuildPatch(); } catch (e) {}
    try { startPrimaryLoops(); } catch (e) {}
  }
}

async function probeControlPortOwnership(port) {
  const ctrl = new AbortController();
  const tm = setTimeout(() => ctrl.abort(), 800);
  try {
    const res = await fetch(`http://127.0.0.1:${port}/status?internal=1`, { signal: ctrl.signal });
    if (!res.ok) return { reachable: false, sameOwner: false, foreignOwner: true, status: null };
    const st = await res.json().catch(() => null);
    if (!st || typeof st.version !== 'string') {
      return { reachable: true, sameOwner: false, foreignOwner: true, status: null };
    }
    if (isForeignOwnerId(st.ownerId, CURRENT_OWNER_ID)) {
      return { reachable: true, sameOwner: false, foreignOwner: true, status: st };
    }
    return { reachable: true, sameOwner: true, foreignOwner: false, status: st };
  } catch {
    return { reachable: false, sameOwner: false, foreignOwner: false, status: null };
  } finally {
    clearTimeout(tm);
  }
}

function tryStepToNextControlPort(reason) {
  if (EXPLICIT_CONTROL_PORT > 0) return false;
  if (__controlPortCandidateIdx + 1 >= CONTROL_PORT_CANDIDATES.length) return false;
  __controlPortCandidateIdx += 1;
  const nextPort = CONTROL_PORT_CANDIDATES[__controlPortCandidateIdx];
  log(`[MultiUserPorts] Port ${CONTROL_PORT} unavailable (${reason}); stepping to 127.0.0.1:${nextPort}...`);
  CONTROL_PORT = nextPort;
  __daemonListenAttempts = 0;
  setTimeout(() => {
    try { controlServer.listen(CONTROL_PORT, '127.0.0.1', onControlServerListening); } catch {}
  }, 40);
  return true;
}

controlServer.on('error', (err) => {
  if (err && (err.code === 'EADDRINUSE' || err.code === 'EACCES')) {
    if (err.code === 'EACCES') {
      if (tryStepToNextControlPort('EACCES')) return;
      if (!IS_HEADLESS_SUBAGENT_CALL && !IS_TEST_MINIMAL) {
        try { checkAsarHashAndAutoBuildPatch(); } catch (e) {}
      }
      if (!IS_HEADLESS_SUBAGENT_CALL) {
        log(`Control HTTP server port ${CONTROL_PORT} notice: ${err.message}`);
      }
      return;
    }
    void (async () => {
      const probe = await probeControlPortOwnership(CONTROL_PORT);
      if (probe.foreignOwner) {
        if (tryStepToNextControlPort('foreign_owner')) return;
      }
      if (IS_HTTP_DAEMON && __daemonListenAttempts < 40) {
        __daemonListenAttempts += 1;
        setTimeout(() => {
          try { controlServer.listen(CONTROL_PORT, '127.0.0.1', onControlServerListening); } catch {}
        }, 80);
        return;
      }
      isPrimaryUiInstance = false;
      if (IS_HTTP_DAEMON) {
        log(`[HttpDaemon] Port ${CONTROL_PORT} remained occupied by same owner after ${__daemonListenAttempts} retries. Exiting duplicate daemon cleanly.`);
        process.exit(0);
      } else if (!IS_HEADLESS_SUBAGENT_CALL && !IS_TEST_MINIMAL) {
        const syncOrReclaimControlPort = async (allowReload = false) => {
          if (isPrimaryUiInstance || __handedOffToDaemon || __handoffInFlight) return;
          try {
            const pNow = await probeControlPortOwnership(CONTROL_PORT);
            if (pNow.foreignOwner) {
              if (tryStepToNextControlPort('foreign_owner_failover')) return;
            }
            if (!pNow.sameOwner || !pNow.status) throw new Error('unreachable');
            const st = pNow.status;
            const alreadyAdopted = Array.isArray(st?.watchedParentPids) && st.watchedParentPids.includes(process.pid);
            if (st?.isHttpDaemon && !alreadyAdopted) {
              await fetch(`http://127.0.0.1:${CONTROL_PORT}/api/adopt-parent`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pid: process.pid }),
              }).catch(() => {});
            }
            if (allowReload) {
              const needVer = Boolean(st?.hotHandoffSupported && bootLocalVersion && st.bootVersion && st.bootVersion !== bootLocalVersion);
              const needCm = Boolean(st?.hotHandoffSupported && BOOT_CROSSMEM_VERSION && st.bootCrossmemVersion && st.bootCrossmemVersion !== BOOT_CROSSMEM_VERSION);
              if (needVer || needCm) {
                await fetch(`http://127.0.0.1:${CONTROL_PORT}/api/reload-backend`, { method: 'POST' }).catch(() => {});
              }
            }
          } catch {
            try {
              log(`[Failover] Control HTTP port ${CONTROL_PORT} went silent; secondary MCP (pid=${process.pid}) reclaiming ownership...`);
              controlServer.listen(CONTROL_PORT, '127.0.0.1', onControlServerListening);
            } catch {}
          }
        };
        setTimeout(() => { void syncOrReclaimControlPort(true); }, 600).unref?.();
        if (!__secondaryFailoverTimer) {
          __secondaryFailoverTimer = setInterval(() => { void syncOrReclaimControlPort(false); }, 15000);
          if (typeof __secondaryFailoverTimer.unref === 'function') __secondaryFailoverTimer.unref();
        }
      }
    })();
  } else if (!IS_HEADLESS_SUBAGENT_CALL && !IS_TEST_MINIMAL) {
    // Non-EADDRINUSE: still allow primary hash check to run
    try { checkAsarHashAndAutoBuildPatch(); } catch (e) {}
  }
  if (!IS_HEADLESS_SUBAGENT_CALL && (!err || (err.code !== 'EADDRINUSE' && err.code !== 'EACCES'))) {
    log(`Control HTTP server port ${CONTROL_PORT} notice: ${err.message}`);
  }
});

if (!IS_HEADLESS_SUBAGENT_CALL) {
  controlServer.listen(CONTROL_PORT, '127.0.0.1', onControlServerListening);
}

// Fast SHA-256 hash comparison: verifies if app.asar is already our patched version with zero file scanning
let __lastAsarStatSig = '';
let __lastUnpatchedBuildSig = '';
let __lastInputsRebuildSig = '';
let __patchInputHashCache = { sig: '', patcherSha256: '', locSha256: '' };

function getCurrentPatchInputHashes() {
  try {
    const patcherPath = path.join(__dirname, 'auto_patcher.cjs');
    const locPath = path.join(__dirname, 'localization_injected.js');
    const pStat = fs.existsSync(patcherPath) ? fs.statSync(patcherPath) : null;
    const lStat = fs.existsSync(locPath) ? fs.statSync(locPath) : null;
    const sig = `${pStat ? `${pStat.size}:${Math.trunc(pStat.mtimeMs)}` : ''}|${lStat ? `${lStat.size}:${Math.trunc(lStat.mtimeMs)}` : ''}`;
    if (sig && __patchInputHashCache.sig === sig) {
      return { patcherSha256: __patchInputHashCache.patcherSha256, locSha256: __patchInputHashCache.locSha256 };
    }
    const patcherSha256 = pStat ? crypto.createHash('sha256').update(fs.readFileSync(patcherPath)).digest('hex') : '';
    const locSha256 = lStat ? crypto.createHash('sha256').update(fs.readFileSync(locPath)).digest('hex') : '';
    __patchInputHashCache = { sig, patcherSha256, locSha256 };
    return { patcherSha256, locSha256 };
  } catch {
    return { patcherSha256: '', locSha256: '' };
  }
}

function checkAsarHashAndAutoBuildPatch(opts = {}) {
  const trigger = String(opts?.trigger || 'boot');
  try {
    if (fs.existsSync(UNINSTALL_LOCK_FILE)) return;
    if (!fs.existsSync(ASAR_PATH)) return;
    
    let savedHash = null;
    if (fs.existsSync(HASH_FILE)) {
      try {
        savedHash = JSON.parse(fs.readFileSync(HASH_FILE, 'utf8'));
      } catch(e) {}
    }

    const inputHashes = getCurrentPatchInputHashes();
    const inputSig = `${inputHashes.patcherSha256}:${inputHashes.locSha256}`;
    const inputsOutdated = Boolean(
      savedHash && (
        (inputHashes.patcherSha256 && savedHash.patcherSha256 && savedHash.patcherSha256 !== inputHashes.patcherSha256)
        || (inputHashes.locSha256 && savedHash.locSha256 && savedHash.locSha256 !== inputHashes.locSha256)
      )
    );

    const stats = fs.statSync(ASAR_PATH);
    const curSig = `${stats.size}:${Math.trunc(stats.mtimeMs)}`;
    __lastAsarStatSig = curSig;
    if (savedHash && savedHash.size === stats.size && !inputsOutdated) {
      pendingPatchToApply = false;
      __lastUnpatchedBuildSig = '';
      __lastInputsRebuildSig = '';
      return;
    }

    if (inputsOutdated && savedHash && savedHash.size === stats.size) {
      pendingPatchToApply = false;
      if (__lastInputsRebuildSig !== inputSig) {
        __lastInputsRebuildSig = inputSig;
        log(`Updated auto_patcher.cjs / localization_injected.js detected (trigger=${trigger}); rebuilding app.asar.patched in background...`);
        rebuildPatchedAsarInBackground(false);
      } else if (fs.existsSync(path.join(__dirname, 'app.asar.patched'))) {
        spawnExitPatcher();
      }
      return;
    }

    const currentBuffer = fs.readFileSync(ASAR_PATH);
    const currentHash = crypto.createHash('sha256').update(currentBuffer).digest('hex');

    if (savedHash && savedHash.sha256 === currentHash && !inputsOutdated) {
      pendingPatchToApply = false;
      __lastUnpatchedBuildSig = '';
      __lastInputsRebuildSig = '';
      return;
    }

    const isAlreadyPatched = currentBuffer.includes('// BEGIN ANTIGRAVITY TRANSLATION INJECTION');
    if (isAlreadyPatched) {
      pendingPatchToApply = false;
      __lastUnpatchedBuildSig = '';
      const patchedPath = path.join(__dirname, 'app.asar.patched');
      if (inputsOutdated) {
        if (__lastInputsRebuildSig !== inputSig) {
          __lastInputsRebuildSig = inputSig;
          log(`Patched app.asar is behind updated auto_patcher.cjs / localization_injected.js (trigger=${trigger}); rebuilding app.asar.patched...`);
          rebuildPatchedAsarInBackground(false);
        } else if (fs.existsSync(patchedPath)) {
          spawnExitPatcher();
        }
        return;
      }
      if (fs.existsSync(patchedPath)) {
        if (trigger === 'boot') {
          log(`app.asar already contains localization patch; arming silent exit-patcher to sync latest app.asar.patched on close...`);
        }
        spawnExitPatcher();
      } else if (trigger === 'boot') {
        rebuildPatchedAsarInBackground(false);
      }
      return;
    }

    // Hash mismatch AND app.asar is unpatched: new Google version detected!
    pendingPatchToApply = true;
    signalHostStatus();
    if (trigger === 'periodic_asar_watch' && __lastUnpatchedBuildSig === curSig) {
      spawnExitPatcher();
      return;
    }
    __lastUnpatchedBuildSig = curSig;
    log(`AntiGravity update / clean install detected via SHA-256 mismatch (trigger=${trigger})! Rebuilding patch in background (100% hidden)...`);
    rebuildPatchedAsarInBackground(true, true);
  } catch(err) {
    log(`Hash check error: ${err.message}`);
  }
}

function checkCdpPortOpen() {
  return new Promise((resolve) => {
    const req = http.get('http://127.0.0.1:9222/json/version', { timeout: 1200 }, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

const OS_PATCH_NOTIFY_I18N = {
  en: ['AntiGravity Features updated', 'AntiGravity updated. Fully quit from the tray icon and reopen to restore the plugin.'],
  ru: ['AntiGravity Features готов', 'AntiGravity обновился. Полностью закройте его через трей (Quit) и откройте снова — плагин вернётся сам.'],
  uk: ['AntiGravity Features готовий', 'AntiGravity оновився. Повністю закрийте його через трей (Quit) і відкрийте знову — плагін повернеться сам.'],
  'zh-CN': ['AntiGravity Features 已就绪', 'AntiGravity 已更新。请从托盘完全退出 (Quit) 后重新打开以恢复插件。'],
  'zh-TW': ['AntiGravity Features 已就緒', 'AntiGravity 已更新。請從系統匣完全退出 (Quit) 後重新開啟以恢復外掛。'],
  ja: ['AntiGravity Features 準備完了', 'AntiGravity が更新されました。トレイから完全終了 (Quit) して再起動すると自動復元されます。'],
  ko: ['AntiGravity Features 준비됨', 'AntiGravity가 업데이트되었습니다. 트레이에서 완전히 종료(Quit) 후 다시 열면 자동 복원됩니다.'],
  de: ['AntiGravity Features bereit', 'AntiGravity wurde aktualisiert. Bitte über das Tray vollständig beenden (Quit) und neu öffnen.'],
  fr: ['AntiGravity Features prêt', 'AntiGravity a été mis à jour. Quittez complètement depuis la barre (Quit) puis rouvrez.'],
  es: ['AntiGravity Features listo', 'AntiGravity se actualizó. Ciérralo por completo desde la bandeja (Quit) y vuelve a abrirlo.'],
  'pt-BR': ['AntiGravity Features pronto', 'AntiGravity foi atualizado. Feche completamente pela bandeja (Quit) e abra novamente.'],
  tr: ['AntiGravity Features hazır', 'AntiGravity güncellendi. Eklentiyi geri getirmek için tepsiden tamamen çıkıp (Quit) yeniden açın.'],
};

const MAC_PATCH_INSTRUCTIONS = {
  en: 'Quit AntiGravity with ⌘Q, then reopen it to restore the plugin.',
  ru: 'Закройте AntiGravity сочетанием ⌘Q и откройте снова, чтобы восстановить плагин.',
  uk: 'Закрийте AntiGravity за допомогою ⌘Q і відкрийте знову, щоб відновити плагін.',
  'zh-CN': '按 ⌘Q 退出 AntiGravity，然后重新打开以恢复插件。',
  'zh-TW': '按 ⌘Q 結束 AntiGravity，然後重新開啟以恢復外掛。',
  ja: '⌘Q で AntiGravity を終了し、もう一度開くとプラグインが復元されます。',
  ko: '⌘Q로 AntiGravity를 종료한 다음 다시 열어 플러그인을 복원하세요.',
  de: 'AntiGravity mit ⌘Q beenden und erneut öffnen, um das Plugin wiederherzustellen.',
  fr: 'Quittez AntiGravity avec ⌘Q et rouvrez-le pour restaurer le module.',
  es: 'Cierra AntiGravity con ⌘Q y vuelve a abrirlo para restaurar el complemento.',
  'pt-BR': 'Encerre o AntiGravity com ⌘Q e abra novamente para restaurar o plugin.',
  tr: 'Eklentiyi geri yüklemek için AntiGravity uygulamasını ⌘Q ile kapatıp yeniden açın.',
};

function showOsPatchReadyNotification() {
  try {
    let origSha = '';
    if (fs.existsSync(HASH_FILE)) {
      const m = JSON.parse(fs.readFileSync(HASH_FILE, 'utf8'));
      origSha = String(m?.origSha256 || '');
    }
    const stampFile = path.join(__dirname, 'backups', 'last-os-notify.json');
    if (origSha && fs.existsSync(stampFile)) {
      try {
        const prev = JSON.parse(fs.readFileSync(stampFile, 'utf8'));
        if (prev && prev.origSha === origSha) return;
      } catch (parseErr) {}
    }
    if (origSha) {
      fs.mkdirSync(path.dirname(stampFile), { recursive: true });
      fs.writeFileSync(stampFile, JSON.stringify({ origSha, ts: Date.now() }), 'utf8');
    }
    const lang = resolveActiveUiLang();
    const locale = Object.hasOwn(OS_PATCH_NOTIFY_I18N, lang) ? lang : 'en';
    const [title, defaultBody] = OS_PATCH_NOTIFY_I18N[locale];
    const body = isMac ? MAC_PATCH_INSTRUCTIONS[locale] : defaultBody;
    if (isWin) {
      const psEsc = (s) => String(s).replace(/['‘’‚‛]/g, "''");
      const ps = `Add-Type -AssemblyName System.Windows.Forms; $n=New-Object System.Windows.Forms.NotifyIcon; $n.Icon=[System.Drawing.SystemIcons]::Information; $n.Visible=$true; $n.ShowBalloonTip(8000,'${psEsc(title)}','${psEsc(body)}',[System.Windows.Forms.ToolTipIcon]::Info); Start-Sleep -Seconds 9; $n.Dispose()`;
      const psB64 = Buffer.from(ps, 'utf16le').toString('base64');
      const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', psB64], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
      child.on('error', () => {});
      child.unref();
    } else if (isMac) {
      const asEsc = (s) => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      execFile('osascript', ['-e', `display notification "${asEsc(body)}" with title "${asEsc(title)}"`], { timeout: 5000 }, () => {});
    } else if (isLinux) {
      execFile('notify-send', ['-a', 'AntiGravity Features', '--', title, body], { timeout: 5000 }, () => {});
    }
  } catch (e) {}
}

function rebuildPatchedAsarInBackground(markPendingRestart = false, autoRestartIfCdpClosed = false) {
  if (__patchRebuildInFlight) {
    // Coalesce concurrent requests (e.g. GitHub update arriving during startup build) with OR-merged flags
    __patchRebuildQueued = {
      markPendingRestart: Boolean((__patchRebuildQueued && __patchRebuildQueued.markPendingRestart) || markPendingRestart),
      autoRestartIfCdpClosed: Boolean((__patchRebuildQueued && __patchRebuildQueued.autoRestartIfCdpClosed) || autoRestartIfCdpClosed),
    };
    log('Auto-patcher rebuild already in flight; coalescing rerun request.');
    return;
  }
  __patchRebuildInFlight = true;
  const finishAndDrain = () => {
    __patchRebuildInFlight = false;
    if (__patchRebuildQueued) {
      const next = __patchRebuildQueued;
      __patchRebuildQueued = null;
      rebuildPatchedAsarInBackground(next.markPendingRestart, next.autoRestartIfCdpClosed);
    }
  };
  // Always use --build-only while AntiGravity is running: Electron caches ASAR byte offsets
  // in RAM at startup, so overwriting resources/app.asar live corrupts preload.js & titlebar
  // if the user closes a window to tray and reopens it. exit_patcher.cjs applies on full exit.
  try {
    execFile(process.execPath, [path.join(__dirname, 'auto_patcher.cjs'), '--build-only'], { windowsHide: true, timeout: 120_000 }, async (err, stdout, stderr) => {
      try {
        if (err) {
          const errTail = String(stderr || '').trim().split(/\r?\n/).filter(Boolean).slice(-3).join(' | ');
          const outTail = String(stdout || '').trim().split(/\r?\n/).filter(Boolean).slice(-2).join(' | ');
          const meta = [
            err.killed ? 'timeout(120s)' : '',
            err.signal ? `signal=${err.signal}` : '',
            err.code != null ? `code=${err.code}` : '',
          ].filter(Boolean).join(' ');
          const baseMsg = String(err.message || err).trim().split(/\r?\n/)[0];
          const singleLineErr = [meta, errTail || outTail || baseMsg].filter(Boolean).join(' | ').replace(/\s{2,}/g, ' ').trim().slice(0, 600);
          log(`Auto-patcher error: ${singleLineErr}`);
        } else {
          // Check whether the currently active resources/app.asar already carries the base preload patch
          let directlyPatched = false;
          try {
            if (fs.existsSync(ASAR_PATH)) {
              const buf = fs.readFileSync(ASAR_PATH);
              directlyPatched = buf.includes('// BEGIN ANTIGRAVITY TRANSLATION INJECTION');
            }
          } catch (e) {}

          // An unpatched app.asar cannot inject the UI or open /api/context-events SSE.
          // Ignore stale/internal lastUiHeartbeatAt when active app.asar on disk is unpatched.
          const uiHeartbeatConnected = directlyPatched
            ? (contextStreams.size > 0 || (Date.now() - lastUiHeartbeatAt) < 15000)
            : (contextStreams.size > 0);
          const cdpOpen = uiHeartbeatConnected ? false : await checkCdpPortOpen();
          const uiConnected = uiHeartbeatConnected || cdpOpen;
          if (directlyPatched && uiConnected) {
            pendingPatchToApply = false;
          } else if (markPendingRestart) {
            pendingPatchToApply = true;
          }
          signalHostStatus();

          log(`Auto-patcher built app.asar.patched safely (--build-only, activeAsarPatched=${directlyPatched}, uiConnected=${uiConnected})! Arming silent exit-patcher...`);

          if (autoRestartIfCdpClosed && !uiConnected) {
            // Fresh official AntiGravity update launched without preload localization patch:
            // auto-restart once (with 5-minute cooldown guard) so localization loads immediately
            const cooldownFile = path.join(__dirname, 'backups', 'last-auto-restart.json');
            let canAutoRestart = true;
            try {
              if (fs.existsSync(cooldownFile)) {
                const lastData = JSON.parse(fs.readFileSync(cooldownFile, 'utf8'));
                if (lastData && lastData.timestamp && (Date.now() - lastData.timestamp) < 300000) {
                  canAutoRestart = false;
                }
              }
            } catch (e) {}

            if (canAutoRestart) {
              try {
                fs.mkdirSync(path.dirname(cooldownFile), { recursive: true });
                fs.writeFileSync(cooldownFile, JSON.stringify({ timestamp: Date.now() }), 'utf8');
              } catch (e) {}
              log("Fresh IDE update detected with CDP port 9222 closed. Triggering 1-time automatic restart to activate patched app.asar...");
              __patchRebuildQueued = null;
              spawnExitPatcher(['--restart']);
              setTimeout(() => {
                closeContextStreams();
                try { controlServer.close(); } catch (e) {}
                process.exit(0);
              }, 150);
              return;
            }
          }

          if (!directlyPatched && !uiConnected) {
            showOsPatchReadyNotification();
          }

          spawnExitPatcher();
        }
      } finally {
        finishAndDrain();
      }
    });
  } catch (spawnErr) {
    log(`Auto-patcher spawn error: ${spawnErr.message}`);
    finishAndDrain();
  }
}

// GitHub Auto-Update Engine (HTTPS Raw + V8 Syntax Validation + Live CDP Hot-Reload)
async function checkAndApplyGithubUpdate({ force = false, checkOnly = false } = {}) {
  if (isCheckingUpdate) {
    return { status: "busy", message: "Update check already in progress" };
  }
  isCheckingUpdate = true;
  const stagedFiles = [];
  let attemptedRemoteVersion = null;
  try {
    const localInfo = getLocalVersionInfo();
    const localVersion = localInfo.version || "2.1.0";
    const activeChannel = getSettings().updateChannel === "beta" ? "beta" : "stable";
    let activeBranch = GITHUB_BRANCH;
    const stableVersionUrl = `${GITHUB_RAW_BASE}/version.json?cb=${Date.now()}`;
    let remoteMeta;
    try {
      const rawStableJson = await fetchHttpsText(stableVersionUrl);
      remoteMeta = JSON.parse(rawStableJson);
    } catch (rawErr) {
      const releaseVersionUrl = `${GITHUB_RELEASE_DOWNLOAD_BASE.replace(/\/download$/, '/latest/download')}/version.json`;
      try {
        const fallbackJson = await fetchHttpsText(releaseVersionUrl);
        const parsedFallback = JSON.parse(fallbackJson);
        if (!parsedFallback || !parsedFallback.version) throw new Error('Invalid fallback manifest');
        remoteMeta = parsedFallback;
        log(`[AutoUpdater] Raw stable manifest unavailable (${formatNetworkError(rawErr)}); using releases/latest manifest.`);
      } catch {
        throw rawErr;
      }
    }

    if (activeChannel === "beta") {
      try {
        const betaVersionUrl = `https://raw.githubusercontent.com/${GITHUB_REPO}/beta/version.json?cb=${Date.now()}`;
        const rawBetaJson = await fetchHttpsText(betaVersionUrl);
        const betaMeta = JSON.parse(rawBetaJson);
        if (betaMeta && betaMeta.version && compareSemver(betaMeta.version, remoteMeta.version) > 0) {
          remoteMeta = betaMeta;
          activeBranch = "beta";
        }
      } catch (betaErr) {
        log(`[AutoUpdater] Beta channel manifest unavailable (${betaErr.message}); staying on stable manifest.`);
      }
    }
    const activeRawBase = `https://raw.githubusercontent.com/${GITHUB_REPO}/${activeBranch}`;

    lastUpdateCheckAt = new Date().toISOString();
    const cmp = compareSemver(remoteMeta.version, localVersion);
    latestRemoteVersion = cmp >= 0 ? (remoteMeta.version || localVersion) : localVersion;
    latestRemoteChangelog = cmp >= 0 ? (remoteMeta.changelog || "") : (localInfo.changelog || "");

    if (cmp < 0 || (cmp === 0 && !force)) {
      consecutiveUpdateFailures = 0;
      nextAutoUpdateAllowedAt = 0;
      lastFailedRemoteVersion = null;
      log(`[AutoUpdater] Local version v${localVersion} is up to date (GitHub: v${latestRemoteVersion}, cmp=${cmp}).`);
      return {
        status: "up_to_date",
        autoUpdate: getSettings().autoUpdate !== false,
        localVersion,
        remoteVersion: latestRemoteVersion,
        changelog: cmp >= 0 ? (remoteMeta.changelog || "") : (localInfo.changelog || "")
      };
    }

    if (checkOnly && !force) {
      log(`[AutoUpdater] Update v${remoteMeta.version} available on GitHub, but autoUpdate is disabled (checkOnly mode).`);
      return {
        status: "update_available",
        autoUpdate: false,
        localVersion,
        remoteVersion: latestRemoteVersion,
        changelog: remoteMeta.changelog || ""
      };
    }

    attemptedRemoteVersion = remoteMeta.version || null;
    if (attemptedRemoteVersion !== lastFailedRemoteVersion) {
      consecutiveUpdateFailures = 0;
      nextAutoUpdateAllowedAt = 0;
    }
    if (!force && nextAutoUpdateAllowedAt > Date.now()) {
      const retryAfterMs = nextAutoUpdateAllowedAt - Date.now();
      log(`[AutoUpdater] Backoff active for v${remoteMeta.version} after ${consecutiveUpdateFailures} failure(s); next retry in ${Math.ceil(retryAfterMs / 60000)}m.`);
      return {
        status: "backoff",
        localVersion,
        remoteVersion: latestRemoteVersion,
        retryAfterMs
      };
    }

    log(`[AutoUpdater] New GitHub release detected: v${localVersion} -> v${remoteMeta.version}! Downloading files...`);
    const rawFilesToUpdate = Array.isArray(remoteMeta.files) && remoteMeta.files.length > 0
      ? remoteMeta.files
      : ["auto_patcher.cjs", "index.js", "backup_manager.js", "exit_patcher.cjs", "launcher.js", "mac_updater.cjs", "localization_injected.js"];

    const isCounterAsset = (rel) => {
      const p = String(rel || "").replace(/\\/g, "/");
      return p === "localization_injected.js" || (isMac && p === "mac_updater.cjs") || (isLinux && p === "uninstall.sh");
    };
    // Download all non-counter files first (including index.js & backendApiVersion check) so failed/stale updates
    // never inflate GitHub Release Asset download counters.
    const filesToUpdate = [
      ...rawFilesToUpdate.filter((f) => !isCounterAsset(f)),
      ...rawFilesToUpdate.filter((f) => isCounterAsset(f))
    ];

    let autoPatcherChanged = false;
    let backendApiChanged = false;
    const oldPatcherPath = path.join(__dirname, "auto_patcher.cjs");
    const oldPatcherContent = fs.existsSync(oldPatcherPath) ? fs.readFileSync(oldPatcherPath, "utf8") : "";
    const extractBackendApiVer = (code) => {
      const m = String(code || "").match(/const\s+BACKEND_API_VERSION\s*=\s*(\d+)/);
      return m ? parseInt(m[1], 10) : 1;
    };

    const releaseTag = remoteMeta.version ? `v${String(remoteMeta.version).replace(/^v/i, '').trim()}` : '';
    for (const relFile of filesToUpdate) {
      // Prevent path traversal
      const safeRel = path.normalize(relFile).replace(/^(\.\.(\/|\\|$))+/, '');
      const relPosix = safeRel.replace(/\\/g, '/');
      const targetPath = path.join(__dirname, safeRel);
      const tmpPath = /(\.[^.\\/]+)$/.test(targetPath)
        ? targetPath.replace(/(\.[^.\\/]+)$/, '.tmp$1')
        : `${targetPath}.tmp`;
      const rawFileUrl = `${activeRawBase}/${relPosix}?cb=${Date.now()}`;
      const tagRawFileUrl = releaseTag
        ? `https://raw.githubusercontent.com/${GITHUB_REPO}/${encodeURIComponent(releaseTag)}/${relPosix}`
        : null;

      // Download primary release artifacts via GitHub Release Assets (with seamless fallback to raw.githubusercontent.com)
      // so GitHub natively tracks per-version update counts (Windows vs macOS via mac_updater.cjs vs Linux via uninstall.sh).
      // For all other files, prefer the immutable Git tag URL so Fastly's 300s /main/ cache can never mix old & new release files.
      const useReleaseAsset = !!releaseTag && (
        relPosix === "localization_injected.js" ||
        (isMac && relPosix === "mac_updater.cjs") ||
        (isLinux && relPosix === "uninstall.sh")
      );

      let downloadedContent;
      if (useReleaseAsset) {
        const releaseAssetUrl = `${GITHUB_RELEASE_DOWNLOAD_BASE}/${encodeURIComponent(releaseTag)}/${relPosix}`;
        try {
          downloadedContent = await fetchHttpsText(releaseAssetUrl);
        } catch (releaseErr) {
          log(`[AutoUpdater] Release asset unavailable for ${relPosix} (${releaseTag}): ${releaseErr.message}. Falling back to tag/main raw...`);
          try {
            downloadedContent = tagRawFileUrl ? await fetchHttpsText(tagRawFileUrl) : await fetchHttpsText(rawFileUrl);
          } catch {
            downloadedContent = await fetchHttpsText(rawFileUrl);
          }
        }
      } else if (tagRawFileUrl) {
        try {
          downloadedContent = await fetchHttpsText(tagRawFileUrl);
        } catch (tagErr) {
          log(`[AutoUpdater] Tag raw unavailable for ${relPosix} (${releaseTag}): ${tagErr.message}. Falling back to main raw...`);
          downloadedContent = await fetchHttpsText(rawFileUrl);
        }
      } else {
        downloadedContent = await fetchHttpsText(rawFileUrl);
      }
      if (safeRel.endsWith(".sh")) {
        downloadedContent = downloadedContent.replace(/\r\n/g, "\n");
      } else if (isWin && (safeRel === "localization_injected.js" || safeRel.endsWith(".bat"))) {
        downloadedContent = downloadedContent.replace(/\r?\n/g, "\r\n");
      }

      // Safeguard for macOS & Linux: if downloading system patcher/runner scripts and the remote file lacks OS support,
      // skip overwriting the local adapted script so we never regress to Windows-only paths.
      if (isMac && ["auto_patcher.cjs", "index.js", "exit_patcher.cjs", "mac_updater.cjs", "launcher.js", "backup_manager.js"].includes(safeRel)) {
        const hasMacSupport = /process\.platform\s*===\s*['"]darwin['"]/.test(downloadedContent) || downloadedContent.includes("/Applications/Antigravity");
        if (!hasMacSupport) {
          log(`[AutoUpdater] Safeguard: Remote ${safeRel} is Windows-only (lacks macOS support). Keeping local macOS-adapted version.`);
          continue;
        }
      }
      if (isLinux && ["auto_patcher.cjs", "index.js", "exit_patcher.cjs", "launcher.js", "uninstaller.cjs"].includes(safeRel)) {
        const hasLinuxSupport = /process\.platform\s*===\s*['"]linux['"]/.test(downloadedContent);
        if (!hasLinuxSupport) {
          log(`[AutoUpdater] Safeguard: Remote ${safeRel} lacks Linux support. Keeping local Linux-adapted version.`);
          continue;
        }
      }

      // Safeguard for macOS topbar positioning in localization_injected.js if upstream lacks dynamic syncTopbarPosition
      if (isMac && safeRel === "localization_injected.js" && !downloadedContent.includes("syncTopbarPosition")) {
        downloadedContent = downloadedContent
          .replace(/top:\s*5px;\s*(\r?\n\s*)right:\s*180px;/, "top: 6px;$1right: 210px;");
      }

      fs.mkdirSync(path.dirname(tmpPath), { recursive: true });
      fs.writeFileSync(tmpPath, downloadedContent, "utf8");

      // Validate JS/CJS syntax before accepting
      if (safeRel.endsWith(".js") || safeRel.endsWith(".cjs")) {
        try {
          execFileSync(process.execPath, ['--check', tmpPath], { stdio: 'ignore', windowsHide: true });
        } catch (syntaxErr) {
          try { fs.unlinkSync(tmpPath); } catch (e) {}
          throw new Error(`Syntax validation failed for downloaded file ${safeRel}: ${syntaxErr.message}`);
        }
      }

      if (safeRel === "auto_patcher.cjs" && downloadedContent.trim() !== oldPatcherContent.trim()) {
        autoPatcherChanged = true;
      }
      if (safeRel === "index.js") {
        const remoteApiVer = extractBackendApiVer(downloadedContent);
        const expectedApiVer = Number.isInteger(remoteMeta.backendApiVersion) ? remoteMeta.backendApiVersion : 0;
        if (expectedApiVer > 0 && remoteApiVer < expectedApiVer) {
          try { fs.unlinkSync(tmpPath); } catch (e) {}
          for (const prev of stagedFiles) {
            try { fs.unlinkSync(prev.tmpPath); } catch (e) {}
          }
          throw new Error(`Stale CDN index.js detected (got API v${remoteApiVer}, expected >= v${expectedApiVer}). Aborting atomic update; will retry automatically.`);
        }
        if (remoteApiVer > BACKEND_API_VERSION) {
          backendApiChanged = true;
        }
      }

      stagedFiles.push({ safeRel, targetPath, tmpPath });
    }

    // All files downloaded & validated — commit atomically
    for (const item of stagedFiles) {
      fs.copyFileSync(item.tmpPath, item.targetPath);
      try { fs.unlinkSync(item.tmpPath); } catch (e) {}
    }
    stagedFiles.length = 0;

    // Non-fatal skill refresh (kept outside version.json.files so legacy v2.2.x without mkdirSync auto-heals cleanly)
    await refreshAndSyncSkills(releaseTag);

    // Single-source-of-truth CrossMem sync directly from WiseYaroslav28/crossmem releases (dual-asset channel tracking!)
    let crossmemUpdated = false;
    if (remoteMeta.crossmemVersion) {
      let syncFn = syncCrossmemFromRelease;
      let healMcpFn = autoHealBundledCrossmemMcpOnce;
      try {
        const freshBridgeUrl = `${pathToFileURL(path.join(__dirname, 'crossmem_bridge.js')).href}?upd=${Date.now()}`;
        const freshBridge = await import(freshBridgeUrl);
        if (typeof freshBridge?.syncCrossmemFromRelease === 'function') syncFn = freshBridge.syncCrossmemFromRelease;
        if (typeof freshBridge?.autoHealBundledCrossmemMcpOnce === 'function') healMcpFn = freshBridge.autoHealBundledCrossmemMcpOnce;
      } catch {}
      const cmSyncRes = await syncFn(__dirname, remoteMeta.crossmemVersion, log);
      if (cmSyncRes?.updated) crossmemUpdated = true;
      healMcpFn(__dirname, log, { crossmemVersion: remoteMeta.crossmemVersion });
    }

    // Non-fatal zero-telemetry active locale refresh/marker (strictly paired 1:1 with real version upgrades cmp > 0)
    if (cmp > 0 && releaseTag) {
      await syncActiveLocaleReleaseAsset(releaseTag);
    }

    // Save new version.json and update package.json version
    fs.writeFileSync(VERSION_FILE, JSON.stringify(remoteMeta, null, 2) + "\n", "utf8");
    if (fs.existsSync(PACKAGE_FILE)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(PACKAGE_FILE, "utf8"));
        pkg.version = remoteMeta.version;
        fs.writeFileSync(PACKAGE_FILE, JSON.stringify(pkg, null, 2) + "\n", "utf8");
      } catch (e) {}
    }

    consecutiveUpdateFailures = 0;
    nextAutoUpdateAllowedAt = 0;
    lastFailedRemoteVersion = null;

    const transition = {
      from: localVersion,
      to: remoteMeta.version,
      changelog: remoteMeta.changelog || await translateCrossmemUi(resolveActiveUiLang(), 'defaultUpdateChangelog', null, 'Localization dictionary and system modules update.'),
      updatedAt: new Date().toISOString()
    };
    versionTransition = transition;

    // Immediately hot-reload localization into all open AntiGravity windows via CDP
    await forceHotReloadLocalization();

    // Rebuild app.asar.patched in background and arm exit_patcher.
    // ONLY auto_patcher.cjs / explicit requiresAsarRestart actually require an Electron IDE restart;
    // backend/CrossMem updates seamlessly hand off to a fresh --http-daemon in ~0.3s with ZERO IDE restart!
    const needsAsarRestart = autoPatcherChanged || !!remoteMeta.requiresAsarRestart;
    const needsBackendReload = backendApiChanged || crossmemUpdated || !!remoteMeta.requiresRestart || needsAsarRestart;
    rebuildPatchedAsarInBackground(needsAsarRestart);

    if (!needsAsarRestart) {
      hotUpdateNotice = transition;
      persistHotHandoffNotice(transition);
    }

    if (needsBackendReload && isPrimaryUiInstance) {
      // Delay briefly so /check-update response & immediate /localization.js pull finish before port handoff
      setTimeout(() => {
        void triggerHotBackendHandoff('github_auto_update', { immediate: true });
      }, 900);
    }

    const freshMeta = getLocalizationFileMeta(false);
    log(`[AutoUpdater] Successfully updated v${localVersion} -> v${remoteMeta.version} (needsAsarRestart=${needsAsarRestart}, hotBackendReload=${needsBackendReload}, hash=${freshMeta?.hash || 'none'}).`);
    return {
      status: "updated",
      from: localVersion,
      to: remoteMeta.version,
      changelog: transition.changelog,
      requiresRestart: needsAsarRestart,
      hotBackendReload: needsBackendReload,
      localizationHash: freshMeta ? freshMeta.hash : null
    };
  } catch (err) {
    for (const item of stagedFiles) {
      try { fs.unlinkSync(item.tmpPath); } catch (e) {}
    }
    const errDetail = formatNetworkError(err);
    if (attemptedRemoteVersion) {
      consecutiveUpdateFailures = Math.min(consecutiveUpdateFailures + 1, 6);
      lastFailedRemoteVersion = attemptedRemoteVersion;
      const delayMs = Math.min(4 * 60 * 60 * 1000, 30 * 60 * 1000 * Math.pow(2, consecutiveUpdateFailures));
      nextAutoUpdateAllowedAt = Date.now() + delayMs;
      log(`[AutoUpdater] Check/update error for v${attemptedRemoteVersion} (#${consecutiveUpdateFailures}, backoff ${Math.round(delayMs / 60000)}m): ${errDetail}`);
    } else if (isTransientNetworkErrorMessage(err)) {
      const brief = errDetail.replace(/\r?\n+/g, ' ').trim().slice(0, 220);
      log(`[AutoUpdater] Update check skipped (network unreachable or timeout): ${brief}`);
    } else {
      log(`[AutoUpdater] Check/update error: ${errDetail}`);
    }
    if (!attemptedRemoteVersion && isPrimaryUiInstance && !IS_TEST_MINIMAL &&
        (isTransientNetworkErrorMessage(err) || isTransientUpstreamHttpError(err)) &&
        !checkAndApplyGithubUpdate._recoveryTimer) {
      checkAndApplyGithubUpdate._recoveryTimer = schedulePrimaryOneShot(() => {
        checkAndApplyGithubUpdate._recoveryTimer = null;
        if (!isPrimaryUiInstance) return;
        const autoUpd = getSettings().autoUpdate !== false;
        checkAndApplyGithubUpdate({ checkOnly: !autoUpd }).catch(() => {});
      }, 90_000);
    }
    return { status: "error", error: errDetail };
  } finally {
    isCheckingUpdate = false;
    signalHostStatus();
  }
}

// Sync skill on startup (ASAR hash check runs inside primary controlServer.listen callback above)
if (!IS_HEADLESS_SUBAGENT_CALL && !IS_TEST_MINIMAL) {
  syncAntigravityMemorySkill();
}

// Initialize MCP Server
const server = new McpServer({
  name: "antigravity-features-v2",
  version: getLocalVersionInfo().version
});

// MCP Tool: Get Status
server.tool(
  "get_features_status",
  "Returns status of AntiGravity v2 Non-Invasive Localization, Version Info, and GitHub Auto-Update Service",
  {},
  async () => {
    const backupDir = path.join(__dirname, "backups");
    let backupFilesCount = 0;
    if (fs.existsSync(backupDir)) {
      try {
        backupFilesCount = fs.readdirSync(backupDir).length;
      } catch (e) {}
    }
    const localInfo = getLocalVersionInfo();
    const locMeta = getLocalizationFileMeta(false);
    let daemonStatus = null;
    if (__handedOffToDaemon) {
      try {
        const r = await fetch(`http://127.0.0.1:${CONTROL_PORT}/status?internal=1`);
        if (r.ok) daemonStatus = await r.json();
      } catch {}
    }
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "running",
              pid: daemonStatus?.pid || process.pid,
              mcpPid: process.pid,
              handedOffToDaemon: __handedOffToDaemon,
              hotHandoffSupported: true,
              version: daemonStatus?.version || localInfo.version,
              bootVersion: daemonStatus?.bootVersion || bootLocalVersion || localInfo.version,
              latestRemoteVersion: daemonStatus?.latestRemoteVersion || latestRemoteVersion || localInfo.version,
              lastUpdateCheckAt: daemonStatus?.lastUpdateCheckAt || lastUpdateCheckAt,
              versionTransition: daemonStatus?.versionTransition || versionTransition,
              updatePending: daemonStatus ? Boolean(daemonStatus.updatePending) : pendingPatchToApply,
              hotReloadTransport: "http",
              httpHotReloadUrl: `http://127.0.0.1:${CONTROL_PORT}/localization.js`,
              localizationHash: daemonStatus?.localizationHash || (locMeta ? locMeta.hash : null),
              uiHeartbeatConnected: daemonStatus ? (Number(daemonStatus.contextEventClients || 0) > 0) : (contextStreams.size > 0 || (Date.now() - lastUiHeartbeatAt) < 15000),
              lastUiVersion,
              cdpConnected,
              injectedTargetsCount: injectedTargets.size,
              backupFilesCount,
              githubRepo: `https://github.com/${GITHUB_REPO}`,
              autoUpdate: getSettings().autoUpdate !== false,
              autoUpdaterCompatible: true
            },
            null,
            2
          )
        }
      ]
    };
  }
);

// MCP Tool: Toggle Auto-Update
server.tool(
  "set_auto_update",
  "Enables or disables automatic background downloading and installation of localization updates from GitHub",
  {
    enabled: z.boolean().describe("Set true to enable automatic updates from GitHub, false to install updates only manually")
  },
  async ({ enabled }) => {
    const updated = saveSettings({ autoUpdate: !!enabled });
    log(`[Settings] Auto-update toggled via MCP tool: ${updated.autoUpdate}`);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ success: true, autoUpdate: updated.autoUpdate }, null, 2)
        }
      ]
    };
  }
);

// MCP Tool: Check & Apply GitHub Updates
server.tool(
  "check_github_updates",
  "Checks the public GitHub repository for a newer version of AntiGravity localization and automatically downloads & hot-applies it",
  {
    force: z.boolean().optional().describe("Force re-download and re-apply even if version number matches")
  },
  async ({ force }) => {
    if (__handedOffToDaemon) {
      try {
        const r = await fetch(`http://127.0.0.1:${CONTROL_PORT}/check-update${force ? '?force=1' : ''}`);
        if (r.ok) {
          const j = await r.json();
          return { content: [{ type: "text", text: JSON.stringify(j, null, 2) }] };
        }
      } catch {}
    }
    const result = await checkAndApplyGithubUpdate({ force: !!force });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  }
);

// MCP Tool: Force Backup
server.tool(
  "force_backup_sync",
  "Triggers an immediate backup of window state and agent configurations",
  {},
  async () => {
    runBackupCycle();
    return {
      content: [{ type: "text", text: "Backup cycle executed successfully." }]
    };
  }
);

// MCP Tool: Apply Update Patch
server.tool(
  "apply_update_patch",
  "Rebuilds the patched app.asar for the latest AntiGravity update and validates syntax",
  {},
  async () => {
    try {
      execFileSync(process.execPath, [path.join(__dirname, 'auto_patcher.cjs')], { stdio: 'ignore', windowsHide: true });
      pendingPatchToApply = true;
      return {
        content: [{ type: "text", text: "Patch successfully built and verified for the new AntiGravity version!" }]
      };
    } catch(e) {
      return {
        content: [{ type: "text", text: `Error building update patch: ${e.message}` }]
      };
    }
  }
);

// MCP Tool: Fast Hybrid Search across AntiGravity Conversations (SQLite FTS5 BM25+ + optional Local ONNX Semantic Vectors + Memory Graph)
server.tool(
  "search_conversations",
  "Fast local hybrid search (SQLite FTS5 BM25+ with RU/EN stemming & AND->OR fallback, plus optional Local ONNX Semantic Vector RRF and Conversation Relation Graph) across all AntiGravity chats or one conversation. Returns capability header + clean snippets with conversation links.",
  {
    query: z.string().min(1).describe("Search keywords or natural phrase"),
    conversationId: z.string().optional().describe("Optional UUID to search strictly inside one conversation"),
    scope: z.enum(["all", "current", "project"]).optional().describe("Use project with an exact workspace label, path or project key"),
    workspace: z.string().optional().describe("Optional project folder basename to boost matching workspace chats"),
    role: z.enum(["all", "user", "agent"]).optional().describe("Filter by speaker role (default: all)"),
    includeSubagents: z.boolean().optional().describe("Include background subagent transcripts (default: false)"),
    limit: z.number().int().min(1).max(30).optional().describe("Max hits to return (default: 8)")
  },
  async ({ query, conversationId, workspace, role, includeSubagents, limit, scope }) => {
    const savedTk = (getSettings().toolkitSettings || {});
    const smartEnabled = savedTk.smartSearch !== false;
    const graphEnabled = savedTk.graphEnabled !== false;
    const vectorEnabled = savedTk.vectorEnabled === true;
    const vectorModel = normalizeVectorProfile(savedTk.vectorModel);
    const rerankEnabled = savedTk.decisionRerankEnabled === true;
    const res = await searchConversationMemory({
      query,
      scope: conversationId ? 'current' : (scope || 'all'),
      convId: conversationId || '',
      workspace: workspace || '',
      smart: smartEnabled,
      graph: graphEnabled,
      vector: vectorEnabled,
      vectorModel,
      rerank: rerankEnabled,
      role: role || 'all',
      includeSubagents: !!includeSubagents,
      limit: limit || 8
    });
    if (!res.ok) return { isError: true, content: [{ type: 'text', text: res.error || 'Search unavailable' }] };
    const cap = res.capabilities || getSearchCapabilitiesSnapshot(smartEnabled, graphEnabled, null, false);
    const graphStats = graphEnabled ? await graphSummary() : null;
    const graphTag = cap.graph
      ? `ON${graphStats && graphStats.indexedChats ? ` (${graphStats.indexedChats} chats)` : ''}`
      : 'OFF';
    const vectorTag = cap.vector
      ? `ON (${cap.vectorModel || vectorModel}, ${cap.vectorIndexedDocs || 0} chunks)`
      : (vectorEnabled ? `PENDING (${vectorModel})` : 'OFF');
    const rerankTag = cap.rerank ? 'ON (' + (cap.rerankEngine || 'decision') + ')' : (rerankEnabled ? 'STANDBY' : 'OFF');
    const capLine = `Capabilities: fts5=${cap.fts5 ? 'ON' : 'OFF'}${cap.smartStemAndFallback ? ' (BM25+stemming+AND->OR)' : ' (strict)'}, vector=${vectorTag}, graph=${graphTag}, rerank=${rerankTag} | Mode: ${res.matchMode || 'exact'} | ${res.elapsedMs}ms`;
    if (!res.results.length) {
      return { content: [{ type: "text", text: `${capLine}\nNo matches for "${query}".` }] };
    }
    const lines = [capLine, `Found ${res.results.length} matches for "${query}":`, ''];
    for (let i = 0; i < res.results.length; i++) {
      const r = res.results[i];
      const dateStr = r.updatedAt ? String(r.updatedAt).slice(0, 16).replace('T', ' ') : '';
      const ws = r.workspace ? ` · ${r.workspace}` : '';
      const semTag = r.matchSource === 'reranked'
        ? ` · rerank ${r.rerankScore}/3`
        : ((r.matchSource === 'semantic' || r.matchSource === 'hybrid')
            ? ` · ${r.matchSource}${r.cosine ? ` ${r.cosine}` : ''}`
            : '');
      const snip = String(r.snippet || '').replace(/\[\[/g, '**').replace(/\]\]/g, '**');
      lines.push(`- [${r.title}](conversation://${r.convId}) (step ~${r.stepIndex}, ${r.role}${dateStr ? ', ' + dateStr : ''}${ws}${semTag})`);
      lines.push(`  > ${snip}`);
      if (graphEnabled && !conversationId && scope !== 'project' && i < 3) {
        const rel = await relatedConversationMemory(r.convId, { limit: 2 });
        if (rel.ok && rel.related && rel.related.length) {
          const relParts = rel.related.map((x) => {
            const why = x.reasons && x.reasons[0]
              ? (x.reasons[0].kind === 'cite' ? 'cited' : (x.reasons[0].labels || []).slice(0, 2).join(', '))
              : '';
            return `[${x.title}](conversation://${x.convId})${why ? ` (${why})` : ''}`;
          });
          lines.push(`  ↳ Related: ${relParts.join(' · ')}`);
        }
      }
    }
    return { content: [{ type: "text", text: lines.join('\n') }] };
  }
);

// MCP Tool: Find Related Conversations via Local Memory Graph (shared files, code entities, citations & session chains)
server.tool(
  "get_related_conversations",
  "Find past AntiGravity conversations related to a given conversationId via the local SQLite Memory Graph (shared code files, technical entities, conversation:// citations, and same-project session chains) in ~3ms.",
  {
    conversationId: z.string().describe("Source conversation UUID"),
    limit: z.number().int().min(1).max(12).optional().describe("Max related chats to return (default: 5)")
  },
  async ({ conversationId, limit }) => {
    const savedTk = (getSettings().toolkitSettings || {});
    if (savedTk.graphEnabled === false) {
      return { content: [{ type: "text", text: "Memory Graph layer is currently disabled in AntiGravity Features settings." }] };
    }
    const res = await relatedConversationMemory(conversationId, { limit: limit || 5 });
    if (!res.ok) {
      return { content: [{ type: "text", text: `Error querying Memory Graph: ${res.error}` }] };
    }
    if (!res.related.length) {
      return { content: [{ type: "text", text: `No related conversations found for ${conversationId} (${res.elapsedMs}ms).` }] };
    }
    const out = [`Found ${res.related.length} related conversations (${res.elapsedMs}ms):`, ''];
    for (const r of res.related) {
      const dt = r.updatedAt ? String(r.updatedAt).slice(0, 16).replace('T', ' ') : '';
      const ws = r.workspace ? ` · ${r.workspace}` : '';
      const reasonStr = (r.reasons || []).map((rs) => {
        if (rs.kind === 'cite') return 'direct link';
        if (rs.kind === 'file') return `files: ${rs.labels.join(', ')}`;
        if (rs.kind === 'entity') return `symbols: ${rs.labels.join(', ')}`;
        if (rs.kind === 'chain') return `session ±${rs.labels[0]}`;
        return '';
      }).filter(Boolean).join('; ');
      out.push(`- [${r.title}](conversation://${r.convId}) (score ${r.score}${dt ? ', ' + dt : ''}${ws})${reasonStr ? `\n  > ${reasonStr}` : ''}`);
    }
    return { content: [{ type: "text", text: out.join('\n') }] };
  }
);

// MCP Tool: Read Clean Conversation Turns around a stepIndex
export function formatConversationTurnsResponse(conversationId, res, maxChars) {
  const cap = maxChars !== undefined ? Math.max(500, Math.min(48000, Math.trunc(Number(maxChars)) || 12000)) : 12000;
  let used = 0;
  let truncated = false;
  const shown = [];
  for (const t of res.turns || []) {
    const budget = cap - used;
    if (budget <= 80) {
      truncated = true;
      break;
    }
    let text = String(t.text || '');
    if (text.length > budget) {
      text = `${text.slice(0, budget)}… [clipped]`;
      truncated = true;
    }
    used += text.length;
    shown.push({ ...t, text });
  }
  const truncSuffix = truncated ? ` (truncated at maxChars=${cap})` : '';
  const out = [`Conversation [${res.title || conversationId}](conversation://${conversationId}) — showing ${shown.length} of ${res.totalTurns} turns${truncSuffix}:`, ''];
  for (const t of shown) {
    const dt = t.time ? t.time.slice(0, 16).replace('T', ' ') : '';
    out.push(`### ${t.role === 'user' ? 'User' : 'Assistant'} (step ${t.stepIndex}${dt ? ', ' + dt : ''})`);
    out.push(t.text);
    out.push('');
  }
  return { text: out.join('\n'), truncated, returnedTurns: shown.length };
}

server.tool(
  "read_conversation_turns",
  "Read clean user/assistant messages from a local AntiGravity conversation around a given stepIndex (strips raw tool logs & system prompts).",
  {
    conversationId: z.string().describe("Conversation UUID (from search_conversations)"),
    aroundStep: z.number().int().optional().describe("Center step_index to read around; omit to read the latest turns"),
    limit: z.number().int().min(1).max(20).optional().describe("Number of clean turns to return (default: 6)"),
    maxChars: z.number().int().min(500).max(48000).optional().describe("Response character budget across returned turns (default: 12000)")
  },
  async ({ conversationId, aroundStep, limit, maxChars }) => {
    const res = await readConversationMemory({ convId: conversationId, aroundStep, limit: limit || 6, maxChars });
    if (!res.ok) {
      return { content: [{ type: "text", text: `Unable to read conversation ${conversationId}: ${res.error}` }] };
    }
    const formatted = formatConversationTurnsResponse(conversationId, res, maxChars);
    return { content: [{ type: "text", text: formatted.text }] };
  }
);

// MCP Tool: BYOK Gemini Decisions API (gemini-decision-2 + gemini-decision-1 reserve) — zero-output-token calibrated evaluation (up to 1000 questions per 1 RPD)
server.tool(
  "gemini_decide",
  "Evaluate up to 1,000 typed questions (noul Yes/No, choice multiple-choice, or score ordered rubric) against shared text or multimodal files (PNG/JPG/PDF/audio/video via local path) in ONE single zero-output-token pass using the user's BYOK Google AI Studio key (gemini-decision-2 primary with automatic gemini-decision-1 reserve fallback, up to 20K free RPD per key). Automatically tracks daily RPD (00:00 PT reset), RPM, TPM, and fails over across the user's key pool.",
  {
    input: z.union([
      z.string().min(1),
      z.array(z.union([
        z.string(),
        z.object({ type: z.literal("text"), text: z.string() }),
        z.object({ type: z.literal("file"), path: z.string() }),
        z.object({ type: z.enum(["image", "audio", "video", "document"]), data: z.string(), mime_type: z.string() })
      ])).min(1)
    ]).describe("Shared text prompt or array of multimodal parts ({type:'text', text} and/or {type:'file', path:'/abs/path.png'})"),
    questions: z.record(z.object({
      type: z.enum(["noul", "choice", "score"]).describe("noul=Yes/No prob, choice=single-select from criteria object, score=ordered rubric from criteria array"),
      instructions: z.string().min(1).describe("Clear question or evaluation criterion"),
      criteria: z.union([z.record(z.string()), z.array(z.string())]).optional().describe("Object {key: desc} for choice (2..255), or ordered string[] for score (2..255)")
    })).describe("Map of 1..1000 named questions evaluated in parallel in a single 1-RPD pass")
  },
  async ({ input, questions }) => {
    const res = await callGeminiDecisions(BYOK_SECRETS_FILE, BYOK_USAGE_FILE, { input, questions });
    if (!res.ok) {
      return {
        content: [{
          type: "text",
          text: `gemini_decide error (${res.code || 'ERROR'}): ${res.error}`
        }]
      };
    }
    const qNames = Object.keys(res.answers || {});
    const lines = [`Gemini Decisions (${res.model}, ${qNames.length} questions, ${res.elapsedMs}ms, ${res.usage?.total_input_tokens || 0} in / 0 out tokens):`, ''];
    for (const name of qNames) {
      const a = res.answers[name];
      if (!a) continue;
      const conf = typeof a.confidence === 'number' ? `${Math.round(a.confidence * 100)}%` : '';
      if (a.type === 'noul') {
        const p = Number(a.noul || 0);
        const verdict = p >= 0.5 ? 'YES' : 'NO';
        lines.push(`- **${name}** [noul]: **${verdict}** (p=${p.toFixed(3)}, conf=${conf})`);
      } else if (a.type === 'choice') {
        const topProbs = a.probabilities
          ? Object.entries(a.probabilities)
              .sort((x, y) => y[1] - x[1])
              .slice(0, 4)
              .map(([k, v]) => `${k}:${Number(v).toFixed(3)}`)
              .join(', ')
          : '';
        lines.push(`- **${name}** [choice]: **${a.choice}** (conf=${conf}${topProbs ? ` | ${topProbs}` : ''})`);
      } else if (a.type === 'score') {
        const maxLv = a.legend ? Math.max(1, Object.keys(a.legend).length - 1) : 1;
        const sc = Number(a.score || 0);
        lines.push(`- **${name}** [score]: **${sc.toFixed(2)} / ${maxLv}** (conf=${conf})`);
      } else {
        lines.push(`- **${name}**: ${JSON.stringify(a)}`);
      }
    }
    const ku = res.keyUsed;
    if (ku) {
      const tpmK = (ku.tpmUsed / 1000).toFixed(1);
      const tpmLimK = (ku.tpmLimit / 1000).toFixed(0);
      lines.push('');
      lines.push(`Quota: ${ku.rpdUsed}/${ku.rpdLimit} RPD · ${ku.rpmUsed}/${ku.rpmLimit} RPM · ${tpmK}k/${tpmLimK}k TPM (key "${ku.label}", resets 00:00 PT in ${ku.resetInLabel})`);
    }
    return { content: [{ type: "text", text: lines.join('\n') }] };
  }
);

// MCP Tool: Inspect BYOK Gemini Decisions Key Pool & Quota Status (never reveals raw secrets)
server.tool(
  "gemini_decision_status",
  "Check BYOK Gemini Decisions API configuration, active key pool health, daily RPD usage (00:00 PT reset), RPM/TPM windows, and reset countdown before running large batches. Never exposes raw API keys.",
  {},
  async () => {
    const savedTk = (getSettings().toolkitSettings || {});
    const st = getByokStatus(BYOK_SECRETS_FILE, BYOK_USAGE_FILE);
    return {
      content: [{
        type: "text",
        text: JSON.stringify({
          ...st,
          decisionRerankEnabled: savedTk.decisionRerankEnabled === true
        }, null, 2)
      }]
    };
  }
);

// Graceful termination handlers for MCP on Windows (clean exit with zero child processes spawned on refresh)
if (!IS_HTTP_DAEMON) {
  process.stdin.on("close", () => {
    if (!IS_HEADLESS_SUBAGENT_CALL) {
      log("MCP Stdio connection closed. Exiting process cleanly.");
    }
    process.exit(0);
  });

  process.stdin.on("end", async () => {
    try { await stopCrossmemCoreDaemonLease(); } catch {}
    if (!IS_HEADLESS_SUBAGENT_CALL) {
      log("MCP Stdio connection ended. Exiting process cleanly.");
    }
    process.exit(0);
  });

  // Connect MCP Transport FIRST to establish JSON-RPC handshake immediately
  const transport = new StdioServerTransport();
  await server.connect(transport);
  if (!IS_HEADLESS_SUBAGENT_CALL) {
    log("MCP Server connected and listening on stdio.");
  }
} else {
  if (!IS_HEADLESS_SUBAGENT_CALL) {
    log(`Standalone Control HTTP Daemon started on port ${CONTROL_PORT} (watchPid=${WATCH_PID || 'none'}).`);
  }
}

function startPrimaryLoops() {
  if (__primaryLoopsStarted || !isPrimaryUiInstance || IS_HEADLESS_SUBAGENT_CALL || IS_TEST_MINIMAL) return;
  __primaryLoopsStarted = true;
  const trackTimer = (id) => {
    if (id) {
      if (typeof id.unref === 'function') id.unref();
      __primaryTimers.push(id);
    }
    return id;
  };

  // Start background config backup loop
  trackTimer(startBackupLoop(30000));

  // Hydrate recent agy quota snapshot from disk, then refresh gently (every 3m while UI heartbeat is active)
  loadQuotaCacheFromDisk();
  trackTimer(setTimeout(() => {
    if (!isPrimaryUiInstance) return;
    if ((getSettings().toolkitSettings || {}).quotaEnabled === false) return;
    refreshQuotaUsage({ background: true }).catch(() => {});
  }, 7000));
  trackTimer(setInterval(() => {
    if (!isPrimaryUiInstance) return;
    if ((getSettings().toolkitSettings || {}).quotaEnabled === false) return;
    if (!contextStreams.size && (!lastUiHeartbeatAt || (Date.now() - lastUiHeartbeatAt) > 5 * 60 * 1000)) return;
    refreshQuotaUsage({ background: true }).catch(() => {});
  }, QUOTA_POLL_INTERVAL_MS));

  // Schedule automatic GitHub update checks (10s after boot, then every 30 minutes)
  trackTimer(setTimeout(() => {
    if (isPrimaryUiInstance) {
      const autoUpd = getSettings().autoUpdate !== false;
      checkAndApplyGithubUpdate({ checkOnly: !autoUpd }).catch(() => {});
    }
  }, 10000));

  // Periodically sync official AntiGravity model catalog & context ceilings into ~/.crossmem/agy_models_cache.json
  trackTimer(setTimeout(() => {
    if (isPrimaryUiInstance) {
      syncAntigravityModelMetadataQuietly().catch(() => {});
    }
  }, 16000));
  trackTimer(setInterval(() => {
    if (isPrimaryUiInstance) {
      syncAntigravityModelMetadataQuietly().catch(() => {});
    }
  }, 6 * 60 * 60 * 1000));

  // Backfill local skills/ files for legacy v2.2.x installs that auto-healed via flat version.json.files
  trackTimer(setTimeout(() => {
    if (isPrimaryUiInstance && MANAGED_SKILLS.some((sk) => !fs.existsSync(sk.localPath))) {
      const localVer = (getLocalVersionInfo().version || "").replace(/^v/i, "").trim();
      const tag = localVer ? `v${localVer}` : "";
      refreshAndSyncSkills(tag, { onlyIfMissing: true }).catch(() => {});
    }
    if (isPrimaryUiInstance) {
      autoHealBundledCrossmemMcpOnce(__dirname, log);
      const cmVer = String(getLocalVersionInfo().crossmemVersion || "").trim();
      if (cmVer) {
        syncCrossmemFromRelease(__dirname, cmVer, log).then((res) => {
          autoHealBundledCrossmemMcpOnce(__dirname, log, { crossmemVersion: cmVer });
          if (res?.updated && isPrimaryUiInstance) {
            void triggerHotBackendHandoff('startup_crossmem_sync');
          }
        }).catch(() => {});
      }
    }
  }, 14000));

  // Legacy local indexes are strictly a fallback for installations without CrossMem.
  if (!sharedMemory && process.env.CROSSMEM_NO_AUTO_SYNC !== '1') {
    // Schedule lightweight incremental Memory Graph sync (6s after boot, then every 5 minutes)
    trackTimer(setTimeout(() => {
      if (isPrimaryUiInstance && (getSettings().toolkitSettings || {}).graphEnabled !== false) {
        legacyGraph.syncMemoryGraph(MEMORY_GRAPH_DB).then((r) => {
          if (r && r.ok && r.updatedChats > 0) {
            log(`[MemoryGraph] Synced ${r.updatedChats} chats (${r.indexedChats} total, ${r.entityEdges} edges) in ${r.elapsedMs}ms.`);
          }
        }).catch(() => {});
      }
    }, 6000));

    trackTimer(setInterval(() => {
      if (isPrimaryUiInstance && (getSettings().toolkitSettings || {}).graphEnabled !== false) {
        legacyGraph.syncMemoryGraph(MEMORY_GRAPH_DB).catch(() => {});
      }
    }, 5 * 60 * 1000));

    // Schedule gentle incremental ONNX Vector sync ONLY when user explicitly opted in (vectorEnabled === true & model already cached)
    const maybeSyncVectorsQuietly = async (maxChunks) => {
      try {
        const tk = (getSettings().toolkitSettings || {});
        if (tk.vectorEnabled !== true) return;
        const model = normalizeVectorProfile(tk.vectorModel);
        const st = await legacyVectors.getVectorStatus(MEMORY_VECTOR_RUNTIME_DIR, MEMORY_VECTORS_DB, model);
        if (!st || !st.runtimeInstalled || !st.modelCached || st.busy) return;
        const r = await legacyVectors.syncVectorIndex(MEMORY_VECTOR_RUNTIME_DIR, MEMORY_VECTORS_DB, {
          modelProfile: model,
          maxChunks,
          yieldMs: 40
        });
        if (r && r.ok && r.added > 0) {
          log(`[Vector] Incrementally indexed ${r.added} chunks (${r.indexedDocs}/${r.totalDocs}, profile=${model}) in ${r.elapsedMs}ms.`);
        }
      } catch (e) {}
    };

    trackTimer(setTimeout(() => {
      if (isPrimaryUiInstance) void maybeSyncVectorsQuietly(24);
    }, 18000));

    trackTimer(setInterval(() => {
      if (isPrimaryUiInstance) void maybeSyncVectorsQuietly(16);
    }, 3 * 60 * 1000));
  }

  trackTimer(setInterval(() => {
    if (isPrimaryUiInstance) {
      const autoUpd = getSettings().autoUpdate !== false;
      checkAndApplyGithubUpdate({ checkOnly: !autoUpd }).catch(() => {});
    }
  }, 30 * 60 * 1000));

  // Automatic disk-drift detector (15s): if version.json or CrossMem package.json advanced on disk
  // outside autoUpdater (e.g. git pull / local install), seamlessly hand off to a fresh --http-daemon!
  trackTimer(setInterval(() => {
    if (!isPrimaryUiInstance || isCheckingUpdate || __handoffInFlight) return;
    try {
      const diskVer = String(getLocalVersionInfo().version || '');
      const diskCmVer = getDiskCrossmemVersion(__dirname);
      const verDrifted = Boolean(bootLocalVersion && diskVer && diskVer !== bootLocalVersion);
      const cmDrifted = Boolean(BOOT_CROSSMEM_VERSION && diskCmVer && diskCmVer !== BOOT_CROSSMEM_VERSION);
      if (verDrifted || cmDrifted) {
        log(`[HotHandoff] Disk drift detected (ver ${bootLocalVersion}->${diskVer}, crossmem ${BOOT_CROSSMEM_VERSION}->${diskCmVer}); scheduling seamless reload...`);
        trackTimer(setTimeout(() => {
          if (isPrimaryUiInstance && !isCheckingUpdate && !__handoffInFlight) {
            void triggerHotBackendHandoff('disk_version_drift');
          }
        }, 1500));
      }
    } catch {}
  }, 15_000));

  // Lightweight app.asar change detector (30s, ~0.05ms statSync only): catches official AntiGravity
  // updates on disk even when --http-daemon survives the IDE restart and holds port 39228.
  trackTimer(setInterval(() => {
    if (!isPrimaryUiInstance || isCheckingUpdate || __handoffInFlight || __patchRebuildInFlight) return;
    try {
      if (!fs.existsSync(ASAR_PATH)) return;
      const st = fs.statSync(ASAR_PATH);
      const sig = `${st.size}:${Math.trunc(st.mtimeMs)}`;
      if (sig !== __lastAsarStatSig) {
        checkAsarHashAndAutoBuildPatch({ trigger: 'periodic_asar_watch' });
      }
    } catch {}
  }, 30_000));

  if (isWin) {
    trackTimer(setTimeout(() => {
      if (isPrimaryUiInstance) repairInheritedWindowsTaskbarAumid(true);
    }, 1500));
  }
}

const ANTIGRAVITY_WIN_AUMID = "com.google.antigravity";
let __winAumidRepairRunning = false;
let __lastWinAumidRepairAt = 0;

/**
 * Prevents Windows 11 Taskbar from grouping AntiGravity windows under a foreign MSIX icon
 * (such as `OpenAI.Codex_2p2nqsd0c76g0!App` / ChatGPT) when `Antigravity.exe` was spawned
 * from inside Codex Desktop's terminal or "Open in Editor".
 * Stamps window-level `PKEY_AppUserModel_ID = "com.google.antigravity"` onto affected top-level HWNDs.
 */
function repairInheritedWindowsTaskbarAumid(force = false) {
  if (!isWin || IS_TEST_MINIMAL || IS_HEADLESS_SUBAGENT_CALL || __winAumidRepairRunning) return;
  const now = Date.now();
  if (!force && (now - __lastWinAumidRepairAt) < 60_000) return;
  __winAumidRepairRunning = true;
  __lastWinAumidRepairAt = now;

  const psLines = [
    '$procs = @(Get-Process Antigravity -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 })',
    'if ($procs.Count -eq 0) { exit 0 }',
    'Add-Type -TypeDefinition @"',
    'using System;',
    'using System.Text;',
    'using System.Runtime.InteropServices;',
    'public static class AgyTaskbarAumidGuard {',
    '  [StructLayout(LayoutKind.Sequential, Pack = 4)]',
    '  public struct PROPERTYKEY { public Guid fmtid; public uint pid; }',
    '  [StructLayout(LayoutKind.Explicit, Size = 24)]',
    '  public struct PROPVARIANT {',
    '    [FieldOffset(0)] public ushort vt;',
    '    [FieldOffset(8)] public IntPtr pszVal;',
    '  }',
    '  [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]',
    '  public interface IPropertyStore {',
    '    int GetCount(out uint cProps);',
    '    int GetAt(uint iProp, out PROPERTYKEY pkey);',
    '    int GetValue(ref PROPERTYKEY key, out PROPVARIANT pv);',
    '    int SetValue(ref PROPERTYKEY key, ref PROPVARIANT pv);',
    '    int Commit();',
    '  }',
    '  [DllImport("kernel32.dll")]',
    '  public static extern IntPtr OpenProcess(uint access, bool inherit, int pid);',
    '  [DllImport("kernel32.dll")]',
    '  public static extern bool CloseHandle(IntPtr h);',
    '  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)]',
    '  public static extern int GetApplicationUserModelId(IntPtr hProcess, ref uint len, StringBuilder sb);',
    '  [DllImport("shell32.dll")]',
    '  public static extern int SHGetPropertyStoreForWindow(IntPtr hwnd, ref Guid iid, out IPropertyStore store);',
    '  [DllImport("ole32.dll")]',
    '  public static extern int PropVariantClear(ref PROPVARIANT pvar);',
    '  public static string GetProcAumid(int pid) {',
    '    IntPtr h = OpenProcess(0x1000, false, pid);',
    '    if (h == IntPtr.Zero) return "";',
    '    try {',
    '      uint len = 260;',
    '      StringBuilder sb = new StringBuilder((int)len);',
    '      int rc = GetApplicationUserModelId(h, ref len, sb);',
    '      return rc == 0 ? sb.ToString() : "";',
    '    } finally { CloseHandle(h); }',
    '  }',
    '  public static bool EnsureWindowAumid(IntPtr hwnd, string expected) {',
    '    Guid iid = new Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99");',
    '    IPropertyStore store;',
    '    if (SHGetPropertyStoreForWindow(hwnd, ref iid, out store) != 0 || store == null) return false;',
    '    PROPERTYKEY pk = new PROPERTYKEY { fmtid = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), pid = 5 };',
    '    PROPVARIANT cur;',
    '    if (store.GetValue(ref pk, out cur) == 0 && cur.vt == 31 && cur.pszVal != IntPtr.Zero) {',
    '      string curStr = Marshal.PtrToStringUni(cur.pszVal);',
    '      PropVariantClear(ref cur);',
    '      if (string.Equals(curStr, expected, StringComparison.OrdinalIgnoreCase)) return false;',
    '    } else { PropVariantClear(ref cur); }',
    '    PROPVARIANT pv = new PROPVARIANT { vt = 31, pszVal = Marshal.StringToCoTaskMemUni(expected) };',
    '    int hr = store.SetValue(ref pk, ref pv);',
    '    if (hr == 0) hr = store.Commit();',
    '    PropVariantClear(ref pv);',
    '    return hr == 0;',
    '  }',
    '}',
    '"@ -ErrorAction Stop',
    '$fixed = @()',
    'foreach ($p in $procs) {',
    '  $pa = [AgyTaskbarAumidGuard]::GetProcAumid($p.Id)',
    `  if ($pa -and ($pa -ne '${ANTIGRAVITY_WIN_AUMID}')) {`,
    `    if ([AgyTaskbarAumidGuard]::EnsureWindowAumid($p.MainWindowHandle, '${ANTIGRAVITY_WIN_AUMID}')) {`,
    '      $fixed += "$($p.Id):$pa"',
    '    }',
    '  }',
    '}',
    'if ($fixed.Count -gt 0) { Write-Output ($fixed -join ",") }',
  ];
  const encoded = Buffer.from(psLines.join('\n'), 'utf16le').toString('base64');
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded], {
    windowsHide: true,
    timeout: 8000
  }, (err, stdout) => {
    __winAumidRepairRunning = false;
    const repaired = String(stdout || '').trim();
    if (!err && repaired) {
      log(`[TaskbarAUMID] Ungrouped AntiGravity window(s) from inherited MSIX AUMID (${repaired}) -> ${ANTIGRAVITY_WIN_AUMID}`);
    }
  });
}

if (isPrimaryUiInstance && controlServer.listening) {
  startPrimaryLoops();
}

// CDP Injection State
let cdpConnected = false;
let injectedTargets = new Set();

function isAntigravityHubTarget(target) {
  if (!target || target.type !== 'page' || !target.url) return false;
  const u = target.url;
  if (u.startsWith('vscode-file://') || u.startsWith('antigravity-ide://')) return true;
  if (/^https:\/\/(?:127\.0\.0\.1|localhost):\d+\//.test(u)) {
    if (target.title && target.title.includes('Antigravity')) return true;
    if (/^https:\/\/(?:127\.0\.0\.1|localhost):\d+\/(?:c\/|settings|customizations|plugins|projects|automations|sidecars|onboarding)/.test(u)) return true;
  }
  return false;
}

function isAntigravityUiTarget(target) {
  if (!target || !target.url) return false;
  if (isAntigravityHubTarget(target)) return true;
  const u = target.url;
  return u.startsWith('plugin://') || u.startsWith('vscode-webview://');
}

async function forceHotReloadLocalization() {
  try {
    const locCode = getLocalizationFileMeta(true)?.content;
    if (!locCode) return;
    const wrappedCode = `{\n${locCode}\n}`;

    injectedTargets.clear();
    const targets = await CDP.List({ port: 9222 });
    if (!targets || targets.length === 0) return;

    for (const target of targets) {
      if (!isAntigravityUiTarget(target)) continue;
      let client = null;
      try {
        client = await CDP({ target: target.id, port: 9222 });
        const { Page, Runtime } = client;
        await Page.enable();
        await Runtime.enable();
        await Page.addScriptToEvaluateOnNewDocument({ source: wrappedCode });
        await Runtime.evaluate({ expression: wrappedCode });
        injectedTargets.add(target.id);
        cdpConnected = true;
        log(`[HotReload] Live-updated localization in target: ${target.title} (${target.id})`);
      } catch (e) {
      } finally {
        if (client) {
          try { await client.close(); } catch (e) {}
        }
      }
    }
  } catch (e) {}
}

async function attemptCdpInjection() {
  try {
    const targets = await CDP.List({ port: 9222 });
    if (!targets || targets.length === 0) return;

    const activeIds = new Set(targets.map(t => t.id));
    for (const id of Array.from(injectedTargets)) {
      if (!activeIds.has(id)) injectedTargets.delete(id);
    }

    const localVer = getLocalVersionInfo().version;

    for (const target of targets) {
      if (!isAntigravityUiTarget(target)) continue;
      if (injectedTargets.has(target.id)) continue;

      let client = null;
      try {
        client = await CDP({ target: target.id, port: 9222 });
        const { Page, Runtime } = client;
        await Runtime.enable();

        // Skip redundant injection if native preload.js already booted the exact same local version
        const verCheck = await Runtime.evaluate({
          expression: "document.documentElement ? document.documentElement.getAttribute('data-ag-loc-ver') : null",
          returnByValue: true
        });
        if (verCheck && verCheck.result && verCheck.result.value === localVer) {
          injectedTargets.add(target.id);
          cdpConnected = true;
          continue;
        }

        const locCode = getLocalizationFileMeta(true)?.content;
        if (locCode) {
          await Page.enable();
          const wrappedCode = `{\n${locCode}\n}`;

          await Page.addScriptToEvaluateOnNewDocument({ source: wrappedCode });
          await Runtime.evaluate({ expression: wrappedCode });

          injectedTargets.add(target.id);
          cdpConnected = true;
          log(`Successfully injected localization into target: ${target.title} (${target.id})`);
        }
      } catch (errTarget) {
        // Target might be transient, ignore quietly
      } finally {
        if (client) {
          try { await client.close(); } catch (e) {}
        }
      }
    }
  } catch (err) {
    // Port 9222 not open yet
    cdpConnected = false;
  }
}

// Optional legacy CDP fallback check once after startup (only when UI HTTP heartbeat isn't active yet, e.g. pre-v2.2.0 transition)
if (!IS_HEADLESS_SUBAGENT_CALL && !IS_TEST_MINIMAL) {
  setTimeout(() => {
    if (!isPrimaryUiInstance) return;
    if (contextStreams.size || (Date.now() - lastUiHeartbeatAt) < 15000) return;
    attemptCdpInjection();
  }, 4000);
}
