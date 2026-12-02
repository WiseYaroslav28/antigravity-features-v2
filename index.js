import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import CDP from 'chrome-remote-interface';
import fs from "fs";
import path from "path";
import http from "http";
import https from "https";
import os from "os";
import { fileURLToPath } from 'url';
import { exec, execSync, spawn } from 'child_process';
import crypto from "crypto";
import { startBackupLoop, runBackupCycle } from "./backup_manager.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOCALIZATION_FILE = path.join(__dirname, "localization_injected.js");
const LOCALES_DIR = path.join(__dirname, "locales");
const VERSION_FILE = path.join(__dirname, "version.json");
const PACKAGE_FILE = path.join(__dirname, "package.json");
const LOG_FILE = path.join(__dirname, "features_v2.log");
const GEOMETRY_FILE = path.join(__dirname, "backups", "window-geometry.json");
const ANTIGRAVITY_BRAIN_DIR = path.join(os.homedir(), ".gemini", "antigravity", "brain");
const ALLOWED_EXTERNAL_LOCALES = new Set(["zh-CN", "zh-TW", "es", "pt-BR", "ja", "ko", "de", "fr", "uk", "tr"]);
const UUID_V4_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const BACKEND_API_VERSION = 2; // Bump whenever index.js adds/changes HTTP routes or JSON fields consumed by the UI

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
const BOOKMARKS_FILE = path.join(__dirname, "backups", "bookmarks.json");
const UNINSTALL_LOCK_FILE = path.join(__dirname, "backups", "uninstalling.lock");

const VALID_UI_LANGS = new Set(["en", "ru", "zh-CN", "zh-TW", "es", "pt-BR", "ja", "ko", "de", "fr", "uk", "tr"]);
const DEFAULT_TOOLKIT_SETTINGS = {
  contextEnabled: true,
  contextShowMiniBar: true,
  contextAutoPopup: true,
  contextThreshold: 80,
  chatWidth: "default",
  promptNavEnabled: true,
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
    promptNavEnabled: merged.promptNavEnabled !== false,
    starPromptDone: merged.starPromptDone === true,
    firstSeenAt: Number.isFinite(fsa) && fsa > 0 ? Math.floor(fsa) : 0
  };
}

function getSettings() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8"));
      if (parsed && typeof parsed === "object") {
        const out = {
          ...parsed,
          autoUpdate: parsed.autoUpdate !== false
        };
        if (parsed.toolkitSettings && typeof parsed.toolkitSettings === "object") {
          out.toolkitSettings = sanitizeToolkitSettings(parsed.toolkitSettings);
        } else {
          delete out.toolkitSettings;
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
    }
  } catch (e) {}
  return { autoUpdate: true };
}

function saveSettings(patch) {
  const cur = getSettings();
  const next = { ...cur };
  if (patch && typeof patch === "object") {
    if (typeof patch.autoUpdate === "boolean") {
      next.autoUpdate = patch.autoUpdate;
    }
    if (patch.toolkitSettings && typeof patch.toolkitSettings === "object") {
      next.toolkitSettings = sanitizeToolkitSettings({
        ...(cur.toolkitSettings || DEFAULT_TOOLKIT_SETTINGS),
        ...patch.toolkitSettings
      });
    }
    if (typeof patch.uiLang === "string" && VALID_UI_LANGS.has(patch.uiLang)) {
      next.uiLang = patch.uiLang;
    }
    if (typeof patch.preferredLocale === "string" && patch.preferredLocale !== "en" && VALID_UI_LANGS.has(patch.preferredLocale)) {
      next.preferredLocale = patch.preferredLocale;
    }
  }
  try {
    fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true });
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(next, null, 2) + "\n", "utf8");
  } catch (e) {}
  return next;
}

function getBookmarksStore() {
  try {
    if (fs.existsSync(BOOKMARKS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(BOOKMARKS_FILE, "utf8"));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (e) {}
  return {};
}

function saveBookmarksStore(rawStore) {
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
let lastUpdateCheckAt = null;
let isCheckingUpdate = false;
let versionTransition = null;
let hotUpdateNotice = null;
let lastUiHeartbeatAt = 0;
let lastUiVersion = null;
let cachedLocMeta = { mtimeMs: 0, size: 0, hash: null, content: null };

function getLocalizationFileMeta(includeContent = false) {
  try {
    if (!fs.existsSync(LOCALIZATION_FILE)) return null;
    const st = fs.statSync(LOCALIZATION_FILE);
    if (
      cachedLocMeta.mtimeMs !== st.mtimeMs ||
      cachedLocMeta.size !== st.size ||
      !cachedLocMeta.hash ||
      (includeContent && cachedLocMeta.content === null)
    ) {
      const content = fs.readFileSync(LOCALIZATION_FILE, 'utf8');
      const hash = crypto.createHash('sha256').update(content).digest('hex').slice(0, 16);
      cachedLocMeta = { mtimeMs: st.mtimeMs, size: st.size, hash, content };
    }
    return includeContent
      ? cachedLocMeta
      : { mtimeMs: cachedLocMeta.mtimeMs, size: cachedLocMeta.size, hash: cachedLocMeta.hash };
  } catch (e) {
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
  const cleanA = String(vA || "0.0.0").replace(/^v/i, '').trim().split('.').map(n => parseInt(n, 10) || 0);
  const cleanB = String(vB || "0.0.0").replace(/^v/i, '').trim().split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(cleanA.length, cleanB.length); i++) {
    const a = cleanA[i] || 0;
    const b = cleanB[i] || 0;
    if (a > b) return 1;
    if (a < b) return -1;
  }
  return 0;
}

function fetchHttpsText(url, redirectsLeft = 5) {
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
          fetchHttpsText(nextUrl, redirectsLeft - 1).then(resolve).catch(reject);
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

log(`Starting AntiGravity Features v2 Service (v${getLocalVersionInfo().version})...`);

function spawnExitPatcher(extraArgs = []) {
  const exitPatcherPath = path.join(__dirname, 'exit_patcher.cjs');
  const child = (isMac || isLinux)
    ? spawn('/bin/sh', ['-c', 'trap "" TERM HUP INT; exec "$0" "$@"', process.execPath, exitPatcherPath, ...extraArgs], {
        detached: true,
        stdio: 'ignore',
      })
    : spawn(process.execPath, [exitPatcherPath, ...extraArgs], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
  child.unref();
}

// Fast local transcript reader for Context Window Monitor (<2ms tail-read, zero external API calls)
function inferContextCeiling(modelName, currentUsed) {
  const m = String(modelName || '').toLowerCase();
  let limit = 256000;
  if (m.includes('gemini-4') || m.includes('gemini-3') || m.includes('gemini-2.5')) {
    // AntiGravity triggers auto-compaction around ~512k tokens on Gemini 4 / 3.8
    limit = 512000;
  } else if (m.includes('claude')) {
    limit = 200000;
  } else if (m.includes('gpt-oss') || m.includes('gpt-4') || m.includes('gpt-5')) {
    limit = 128000;
  }
  if (currentUsed > limit * 1.05) {
    if (currentUsed <= 512000) limit = 512000;
    else if (currentUsed <= 1000000) limit = 1000000;
    else limit = 2000000;
  }
  return limit;
}

const __contextUsageCache = new Map();

function readConversationContextUsage(convId) {
  try {
    if (!convId || !UUID_V4_RE.test(convId)) return { available: false, reason: 'invalid_conv_id' };
    const tPath = path.join(ANTIGRAVITY_BRAIN_DIR, convId, '.system_generated', 'logs', 'transcript.jsonl');
    if (!fs.existsSync(tPath)) return { available: false, reason: 'no_transcript' };
    const st = fs.statSync(tPath);
    if (!st.size) return { available: false, reason: 'empty_transcript' };

    const cacheKey = `${convId}:${st.size}:${Math.floor(st.mtimeMs)}`;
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
    res.writeHead(200, {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-AG-Loc-Version': localInfo.version || '2.2.0',
      'X-AG-Loc-Hash': meta.hash || ''
    });
    res.end(meta.content);
    return;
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
      if (fs.existsSync(localLocalePath)) {
        const content = fs.readFileSync(localLocalePath, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-cache'
        });
        res.end(content);
        return;
      }
      // On-demand download & local cache from GitHub if user upgraded from v2.x without locales/ yet
      const remoteUrl = `${GITHUB_RAW_BASE}/locales/${encodeURIComponent(langCode)}.json?cb=${Date.now()}`;
      const downloaded = await fetchHttpsText(remoteUrl);
      JSON.parse(downloaded); // validate JSON
      fs.mkdirSync(LOCALES_DIR, { recursive: true });
      fs.writeFileSync(localLocalePath, downloaded, 'utf8');
      log(`[Locales] Cached ${langCode}.json on demand (${(downloaded.length / 1024).toFixed(1)} KB)`);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-cache'
      });
      res.end(downloaded);
      return;
    } catch (err) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
      return;
    }
  }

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
          body.promptNavEnabled !== undefined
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
            body.promptNavEnabled !== undefined ||
            body.starPromptDone !== undefined ||
            body.firstSeenAt !== undefined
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
        const saved = saveBookmarksStore(incoming);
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
    const store = getBookmarksStore();
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify({ bookmarks: store }));
    return;
  }

  if (reqPath === '/status') {
    lastUiHeartbeatAt = Date.now();
    try {
      const parsedUrl = new URL(req.url, 'http://127.0.0.1:39228');
      const verParam = parsedUrl.searchParams.get('ver');
      if (verParam) lastUiVersion = verParam;
    } catch (e) {}
    const localInfo = getLocalVersionInfo();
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
      updatePending: pendingPatchToApply,
      asarUnpatched: pendingPatchToApply,
      version: localInfo.version,
      latestRemoteVersion: effectiveRemoteVersion,
      lastUpdateCheckAt,
      versionTransition,
      hotUpdateNotice,
      autoUpdate: settings.autoUpdate !== false,
      toolkitSettings: settings.toolkitSettings || null,
      uiLang: settings.uiLang || null,
      preferredLocale: settings.preferredLocale || null,
      localizationHash: locMeta ? locMeta.hash : null,
      hotReloadTransport: 'http',
      httpHotReloadUrl: 'http://127.0.0.1:39228/localization.js'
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

  if (req.url === '/uninstall') {
    log("1-Click Uninstall requested from UI widget! Launching uninstaller.cjs --from-ui...");
    try {
      const uninstallerPath = path.join(__dirname, 'uninstaller.cjs');
      execSync(`"${process.execPath}" "${uninstallerPath}" --from-ui`, { windowsHide: true, stdio: 'ignore' });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, message: "Uninstalling localization and restarting clean AntiGravity..." }));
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
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true }));
    return;
  }

  if (req.url && req.url.startsWith('/check-update')) {
    const isForce = req.url.includes('force=1') || req.url.includes('force=true');
    const result = await checkAndApplyGithubUpdate({ force: isForce });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(result));
    return;
  }

  if (req.url === '/restart') {
    log("1-Click Restart requested from UI widget! Launching exit_patcher.cjs --restart...");
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, message: "Restarting AntiGravity..." }));

    spawnExitPatcher(['--restart']);
    return;
  }

  res.writeHead(404);
  res.end();
});

const IS_HEADLESS_SUBAGENT_CALL = (
  process.env.VITC_DISABLE_UI_LOCALIZER === "1" ||
  process.env.VITC_INTERNAL_CLI_CALL === "1" ||
  process.env.VITC_SUBAGENT_SESSION === "1"
);
let isPrimaryUiInstance = !IS_HEADLESS_SUBAGENT_CALL;

controlServer.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    isPrimaryUiInstance = false;
  }
  log(`Control HTTP server port 39228 notice: ${err.message}`);
});

if (!IS_HEADLESS_SUBAGENT_CALL) {
  controlServer.listen(39228, '127.0.0.1', () => {
    log("Control HTTP server listening on 127.0.0.1:39228");
  });
}

// Fast SHA-256 hash comparison: verifies if app.asar is already our patched version with zero file scanning
function checkAsarHashAndAutoBuildPatch() {
  try {
    if (fs.existsSync(UNINSTALL_LOCK_FILE)) return;
    if (!fs.existsSync(ASAR_PATH)) return;
    
    let savedHash = null;
    if (fs.existsSync(HASH_FILE)) {
      try {
        savedHash = JSON.parse(fs.readFileSync(HASH_FILE, 'utf8'));
      } catch(e) {}
    }

    const stats = fs.statSync(ASAR_PATH);
    if (savedHash && savedHash.size === stats.size) {
      pendingPatchToApply = false;
      return;
    }

    const currentBuffer = fs.readFileSync(ASAR_PATH);
    const currentHash = crypto.createHash('sha256').update(currentBuffer).digest('hex');

    if (savedHash && savedHash.sha256 === currentHash) {
      pendingPatchToApply = false;
      return;
    }

    const isAlreadyPatched = currentBuffer.includes('// BEGIN ANTIGRAVITY TRANSLATION INJECTION');
    if (isAlreadyPatched) {
      pendingPatchToApply = false;
      const patchedPath = path.join(__dirname, 'app.asar.patched');
      if (fs.existsSync(patchedPath)) {
        log(`app.asar already contains localization patch; arming silent exit-patcher to sync latest app.asar.patched on close...`);
        spawnExitPatcher();
      } else {
        rebuildPatchedAsarInBackground(false);
      }
      return;
    }

    // Hash mismatch AND app.asar is unpatched: new Google version detected!
    pendingPatchToApply = true;
    log(`AntiGravity update / clean install detected via SHA-256 mismatch! Rebuilding patch in background (100% hidden)...`);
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

function rebuildPatchedAsarInBackground(markPendingRestart = false, autoRestartIfCdpClosed = false) {
  exec(`"${process.execPath}" "${path.join(__dirname, 'auto_patcher.cjs')}"`, { windowsHide: true }, async (err) => {
    if (err) {
      log(`Auto-patcher error: ${err.message}`);
    } else {
      // Check if auto_patcher.cjs already directly updated resources/app.asar on disk
      let directlyPatched = false;
      try {
        if (fs.existsSync(ASAR_PATH)) {
          const buf = fs.readFileSync(ASAR_PATH);
          directlyPatched = buf.includes('// BEGIN ANTIGRAVITY TRANSLATION INJECTION');
        }
      } catch (e) {}

      const uiHeartbeatConnected = (Date.now() - lastUiHeartbeatAt) < 15000;
      const cdpOpen = uiHeartbeatConnected ? false : await checkCdpPortOpen();
      const uiConnected = uiHeartbeatConnected || cdpOpen;
      if (directlyPatched && uiConnected) {
        pendingPatchToApply = false;
      } else if (markPendingRestart) {
        pendingPatchToApply = true;
      }

      log(`Auto-patcher built app.asar.patched successfully (directlyPatched=${directlyPatched}, uiConnected=${uiConnected})! Arming silent exit-patcher...`);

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
          spawnExitPatcher(['--restart']);
          return;
        }
      }

      spawnExitPatcher();
    }
  });
}

// GitHub Auto-Update Engine (HTTPS Raw + V8 Syntax Validation + Live CDP Hot-Reload)
async function checkAndApplyGithubUpdate({ force = false, checkOnly = false } = {}) {
  if (isCheckingUpdate) {
    return { status: "busy", message: "Update check already in progress" };
  }
  isCheckingUpdate = true;
  try {
    const localInfo = getLocalVersionInfo();
    const localVersion = localInfo.version || "2.1.0";
    const versionUrl = `${GITHUB_RAW_BASE}/version.json?cb=${Date.now()}`;
    const rawVersionJson = await fetchHttpsText(versionUrl);
    const remoteMeta = JSON.parse(rawVersionJson);

    lastUpdateCheckAt = new Date().toISOString();
    const cmp = compareSemver(remoteMeta.version, localVersion);
    latestRemoteVersion = cmp >= 0 ? (remoteMeta.version || localVersion) : localVersion;

    if (cmp < 0 || (cmp === 0 && !force)) {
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

    log(`[AutoUpdater] New GitHub release detected: v${localVersion} -> v${remoteMeta.version}! Downloading files...`);
    const filesToUpdate = Array.isArray(remoteMeta.files) && remoteMeta.files.length > 0
      ? remoteMeta.files
      : ["localization_injected.js", "auto_patcher.cjs", "index.js", "backup_manager.js", "exit_patcher.cjs", "mac_updater.cjs", "launcher.js"];

    let autoPatcherChanged = false;
    let backendApiChanged = false;
    const oldPatcherPath = path.join(__dirname, "auto_patcher.cjs");
    const oldPatcherContent = fs.existsSync(oldPatcherPath) ? fs.readFileSync(oldPatcherPath, "utf8") : "";
    const extractBackendApiVer = (code) => {
      const m = String(code || "").match(/const\s+BACKEND_API_VERSION\s*=\s*(\d+)/);
      return m ? parseInt(m[1], 10) : 1;
    };

    const releaseTag = remoteMeta.version ? `v${String(remoteMeta.version).replace(/^v/i, '').trim()}` : '';
    const stagedFiles = [];
    for (const relFile of filesToUpdate) {
      // Prevent path traversal
      const safeRel = path.normalize(relFile).replace(/^(\.\.(\/|\\|$))+/, '');
      const relPosix = safeRel.replace(/\\/g, '/');
      const targetPath = path.join(__dirname, safeRel);
      const tmpPath = targetPath.replace(/(\.[^.]+)$/, '.tmp$1');
      const rawFileUrl = `${GITHUB_RAW_BASE}/${relPosix}?cb=${Date.now()}`;

      // Download primary release artifacts via GitHub Release Assets (with seamless fallback to raw.githubusercontent.com)
      // so GitHub natively tracks per-version update counts (and macOS vs Windows breakdown via mac_updater.cjs).
      const useReleaseAsset = !!releaseTag && (
        relPosix === "localization_injected.js" ||
        (isMac && relPosix === "mac_updater.cjs")
      );

      let downloadedContent;
      if (useReleaseAsset) {
        const releaseAssetUrl = `${GITHUB_RELEASE_DOWNLOAD_BASE}/${encodeURIComponent(releaseTag)}/${relPosix}`;
        try {
          downloadedContent = await fetchHttpsText(releaseAssetUrl);
        } catch (releaseErr) {
          log(`[AutoUpdater] Release asset unavailable for ${relPosix} (${releaseTag}): ${releaseErr.message}. Falling back to raw.githubusercontent.com...`);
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
          execSync(`"${process.execPath}" --check "${tmpPath}"`, { stdio: "ignore", windowsHide: true });
        } catch (syntaxErr) {
          try { fs.unlinkSync(tmpPath); } catch (e) {}
          throw new Error(`Syntax validation failed for downloaded file ${safeRel}: ${syntaxErr.message}`);
        }
      }

      if (safeRel === "auto_patcher.cjs" && downloadedContent.trim() !== oldPatcherContent.trim()) {
        autoPatcherChanged = true;
      }
      if (safeRel === "index.js" && extractBackendApiVer(downloadedContent) > BACKEND_API_VERSION) {
        backendApiChanged = true;
      }

      stagedFiles.push({ safeRel, targetPath, tmpPath });
    }

    // All files downloaded & validated — commit atomically
    for (const item of stagedFiles) {
      fs.copyFileSync(item.tmpPath, item.targetPath);
      try { fs.unlinkSync(item.tmpPath); } catch (e) {}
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

    const transition = {
      from: localVersion,
      to: remoteMeta.version,
      changelog: remoteMeta.changelog || "Обновление словаря локализации и системных модулей.",
      updatedAt: new Date().toISOString()
    };
    versionTransition = transition;

    // Immediately hot-reload localization into all open AntiGravity windows via CDP
    await forceHotReloadLocalization();

    // Rebuild app.asar.patched in background and arm exit_patcher
    const needsRestart = !!remoteMeta.requiresRestart || autoPatcherChanged || backendApiChanged;
    rebuildPatchedAsarInBackground(needsRestart);

    if (!needsRestart) {
      hotUpdateNotice = transition;
    }

    const freshMeta = getLocalizationFileMeta(false);
    log(`[AutoUpdater] Successfully updated v${localVersion} -> v${remoteMeta.version} (needsRestart=${needsRestart}, hash=${freshMeta?.hash || 'none'}).`);
    return {
      status: "updated",
      from: localVersion,
      to: remoteMeta.version,
      changelog: transition.changelog,
      requiresRestart: needsRestart,
      localizationHash: freshMeta ? freshMeta.hash : null
    };
  } catch (err) {
    log(`[AutoUpdater] Check/update error: ${err.message}`);
    return { status: "error", error: err.message };
  } finally {
    isCheckingUpdate = false;
  }
}

// Check ASAR hash on startup silently in background (primary UI instance only)
if (!IS_HEADLESS_SUBAGENT_CALL) {
  checkAsarHashAndAutoBuildPatch();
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
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "running",
              version: localInfo.version,
              latestRemoteVersion: latestRemoteVersion || localInfo.version,
              lastUpdateCheckAt,
              versionTransition,
              updatePending: pendingPatchToApply,
              hotReloadTransport: "http",
              httpHotReloadUrl: "http://127.0.0.1:39228/localization.js",
              localizationHash: locMeta ? locMeta.hash : null,
              uiHeartbeatConnected: (Date.now() - lastUiHeartbeatAt) < 15000,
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
      execSync(`node "${path.join(__dirname, 'auto_patcher.cjs')}"`, { stdio: 'ignore', windowsHide: true });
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

// Graceful termination handlers for MCP on Windows (clean exit with zero child processes spawned on refresh)
if (process.env.VITC_STANDALONE_DAEMON !== "1") {
  process.stdin.on("close", () => {
    log("MCP Stdio connection closed. Exiting process cleanly.");
    process.exit(0);
  });

  process.stdin.on("end", () => {
    log("MCP Stdio connection ended. Exiting process cleanly.");
    process.exit(0);
  });

  // Connect MCP Transport FIRST to establish JSON-RPC handshake immediately
  const transport = new StdioServerTransport();
  await server.connect(transport);
  log("MCP Server connected and listening on stdio.");
} else {
  log("Standalone Control HTTP Daemon started on port 39228.");
}

if (isPrimaryUiInstance && !IS_HEADLESS_SUBAGENT_CALL) {
  // Start background config backup loop
  startBackupLoop(30000);

  // Schedule automatic GitHub update checks (10s after boot, then every 30 minutes)
  setTimeout(() => {
    if (isPrimaryUiInstance) {
      const autoUpd = getSettings().autoUpdate !== false;
      checkAndApplyGithubUpdate({ checkOnly: !autoUpd }).catch(() => {});
    }
  }, 10000);

  setInterval(() => {
    if (isPrimaryUiInstance) {
      const autoUpd = getSettings().autoUpdate !== false;
      checkAndApplyGithubUpdate({ checkOnly: !autoUpd }).catch(() => {});
    }
  }, 30 * 60 * 1000);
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
    if (!fs.existsSync(LOCALIZATION_FILE)) return;
    const locCode = fs.readFileSync(LOCALIZATION_FILE, 'utf8');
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

        if (fs.existsSync(LOCALIZATION_FILE)) {
          await Page.enable();
          const locCode = fs.readFileSync(LOCALIZATION_FILE, 'utf8');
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
if (!IS_HEADLESS_SUBAGENT_CALL) {
  setTimeout(() => {
    if (!isPrimaryUiInstance) return;
    if ((Date.now() - lastUiHeartbeatAt) < 15000) return;
    attemptCdpInjection();
  }, 4000);
}
