import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { listChronicleCardsByPlanes, reassignSessionProject, saveChronicleCard } from './chronicle.js';
import { compileCompactInstructions, extractSmartCompactPlan, seedChronicleFromSession } from './compact.js';
import { discoverSourceLocations, ensureCrossmemDirs, getPaths, loadConfig, saveConfig } from './config.js';
import { getDatabaseStats, openDatabase } from './db.js';
import { getMediaL1, registerMedia } from './media.js';
import { scanMediaSources } from './media_indexer.js';
import { indexAllSources } from './parsers/index.js';
import { resolveProjectKey } from './project_key.js';
import {
  describeMediaBatchWithProvider,
  describeMediaWithProvider,
  getCustomProviderSettings,
  getGeminiUsageReport,
  listOllamaModels,
  saveCustomProviderSettings,
  testProviderConnection,
} from './providers.js';
import { configureAntigravityRadarHook, getAntigravityRadarHookStatus } from './setup.js';
import { searchMemory } from './search.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_HUD_PORT = 39230;
const MAX_BODY_BYTES = 512 * 1024;
const ALLOWED_MODELS = new Set([
  'auto',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemma-4-31b-it',
  'gemma-4-26b-a4b-it',
]);

function getHudLockPath() {
  return path.join(getPaths().locksDir, 'hud.json');
}

function estimateContextLimitForModel(model, source) {
  const m = String(model || '').toLowerCase();
  if (/gemini-4|gemini-3|gemini-2\.5/.test(m)) return 512_000;
  if (/claude.*opus|claude.*sonnet|claude.*haiku/.test(m)) return 200_000;
  if (/gpt-6|astra/.test(m)) return 258_400;
  if (/gpt-5\.3|gpt-5\.2|gpt-5-codex|codex/.test(m)) return 272_000;
  if (/gpt-5|gpt-4\.1/.test(m)) return 256_000;
  if (/o3|o4/.test(m)) return 200_000;
  if (source === 'codex') return 258_400;
  if (source === 'claude') return 200_000;
  return 256_000;
}

function getCodexHomePath(cfg) {
  const loc = discoverSourceLocations(cfg);
  return loc?.codex?.home || loc?.codexHome || (process.env.CODEX_HOME || '').trim() || path.join(os.homedir(), '.codex');
}

const _rolloutTokCache = new Map();
/**
 * Reads the exact latest `token_count` event from the tail of a Codex rollout JSONL file.
 * Cached by `(size, mtimeMs)` so unchanged chats incur zero disk reads.
 * Returns `{ tokensUsed, contextLimit, percent, hasExactTokens }` or `null` when unavailable.
 */
export function readRolloutLastTokenUsage(rolloutPath, fallbackLimit = 258_400) {
  const rawPath = String(rolloutPath || '').trim();
  if (!rawPath) return null;
  const normalizedFallback = rawPath.replace(/^\\\\\?\\/, '');
  let targetPath = rawPath;
  let st = null;
  try {
    st = fs.statSync(targetPath);
  } catch {
    if (normalizedFallback !== targetPath) {
      try {
        targetPath = normalizedFallback;
        st = fs.statSync(targetPath);
      } catch {
        return null;
      }
    } else {
      return null;
    }
  }
  if (!st || !st.isFile() || st.size <= 0) {
    return { tokensUsed: 0, contextLimit: fallbackLimit, percent: 0, hasExactTokens: true };
  }
  const sig = `${st.size}:${Math.trunc(st.mtimeMs)}`;
  const cached = _rolloutTokCache.get(targetPath);
  if (cached && cached.sig === sig) return cached.val;

  let val = { tokensUsed: 0, contextLimit: fallbackLimit, percent: 0, hasExactTokens: true };
  let fd = null;
  try {
    const chunkSize = Math.min(st.size, 327_680);
    fd = fs.openSync(targetPath, 'r');
    const buf = Buffer.allocUnsafe(chunkSize);
    fs.readSync(fd, buf, 0, chunkSize, st.size - chunkSize);
    const lines = buf.toString('utf8').split(/\r?\n/);
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i];
      if (!line || !line.includes('token_count')) continue;
      try {
        const obj = JSON.parse(line);
        const p = obj?.payload || obj;
        if (p?.type === 'token_count' && p?.info) {
          const last = p.info.last_token_usage || null;
          const ctxLim = Math.max(1000, Number(p.info.model_context_window || fallbackLimit));
          if (last && typeof last === 'object') {
            const inputTok = Math.max(0, Number(last.input_tokens || 0));
            const outTok = Math.max(0, Number(last.output_tokens || 0));
            const totalTok = Math.max(0, Number(last.total_tokens || (inputTok + outTok)));
            val = {
              tokensUsed: totalTok,
              contextLimit: ctxLim,
              percent: Math.max(0, Math.min(99, Math.round((totalTok / ctxLim) * 100))),
              hasExactTokens: true,
            };
            break;
          }
        }
      } catch {}
    }
  } catch {
    return null;
  } finally {
    if (fd !== null) {
      try { fs.closeSync(fd); } catch {}
    }
  }
  if (_rolloutTokCache.size > 160) _rolloutTokCache.clear();
  _rolloutTokCache.set(targetPath, { sig, val });
  return val;
}

let _codexRouteCache = { key: '', sig: '', val: null };
/**
 * Reads Codex Desktop's currently open route (`desktop-last-route-v1`) and selected local project
 * from `.codex-global-state.sqlite` (strictly read-only, skips all auth/secret keys).
 */
export function readLiveCodexActiveRoute(cfg) {
  const empty = {
    route: '',
    threadId: '',
    isNewEmptyChat: false,
    projectId: '',
    projectName: '',
    projectRoot: '',
    projectKey: '',
    projectNameByKey: {},
  };
  try {
    const codexHome = getCodexHomePath(cfg);
    if (!codexHome) return empty;
    const gsPath = path.join(codexHome, '.codex-global-state.sqlite');
    if (!fs.existsSync(gsPath)) return empty;
    let sig = '';
    try {
      const s1 = fs.statSync(gsPath);
      sig = `${s1.size}:${Math.trunc(s1.mtimeMs)}`;
      const wal = gsPath + '-wal';
      if (fs.existsSync(wal)) {
        const s2 = fs.statSync(wal);
        sig += `|${s2.size}:${Math.trunc(s2.mtimeMs)}`;
      }
    } catch {}
    if (_codexRouteCache.key === gsPath && _codexRouteCache.sig === sig && _codexRouteCache.val) {
      return _codexRouteCache.val;
    }

    const db = new DatabaseSync(gsPath, { open: true, readOnly: true });
    try {
      const rows = db.prepare(`
        SELECT scope, key, value FROM settings
        WHERE key = 'desktop-last-route-v1'
           OR key = 'local-projects'
           OR key LIKE 'electron-owner-value:selected-project:%'
      `).all();

      let route = '';
      let localProjects = {};
      let selectedProjectId = '';
      for (const r of rows) {
        const k = String(r.key || '');
        if (k === 'desktop-last-route-v1') {
          try {
            const parsed = JSON.parse(String(r.value || '""'));
            if (typeof parsed === 'string' && parsed.trim()) {
              // Prefer signed-in owner scope over signed-out scope
              if (!route || !String(r.scope || '').includes('signed-out')) {
                route = parsed.trim();
              }
            }
          } catch {}
        } else if (k === 'local-projects') {
          try {
            const obj = JSON.parse(String(r.value || '{}'));
            if (obj && typeof obj === 'object') localProjects = obj;
          } catch {}
        } else if (k.startsWith('electron-owner-value:selected-project:') && !k.endsWith(':signed-out')) {
          try {
            const obj = JSON.parse(String(r.value || '{}'));
            if (obj?.projectId) selectedProjectId = String(obj.projectId);
          } catch {}
        }
      }

      const projectNameByKey = {};
      for (const p of Object.values(localProjects)) {
        if (!p || typeof p !== 'object') continue;
        const roots = Array.isArray(p.rootPaths) ? p.rootPaths : [];
        const pname = String(p.name || '').trim();
        for (const rt of roots) {
          if (!rt || !pname) continue;
          const rk = resolveProjectKey(String(rt), { skipGit: true });
          if (rk?.projectKey && rk.projectKey !== 'global-unassigned') {
            projectNameByKey[rk.projectKey] = pname;
          }
        }
      }

      // Parse active route: "/local/<uuid>" | "/thread/<uuid>" | "/codex/<uuid>" vs "/" | "/new" | "/local/client-new-thread:..."
      let threadId = '';
      let isNewEmptyChat = false;
      if (route) {
        const mUuid = route.match(/\/(?:local|thread|threads|codex|c)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:[/?#]|$)/i);
        if (mUuid) {
          threadId = mUuid[1].toLowerCase();
        } else if (
          route === '/' ||
          /^\/(?:new|home|local\/new|local\/client-new-thread:|project\/|projects\/)/i.test(route)
        ) {
          isNewEmptyChat = true;
        }
      }

      const selProj = selectedProjectId && localProjects[selectedProjectId] ? localProjects[selectedProjectId] : null;
      const projectRoot = Array.isArray(selProj?.rootPaths) && selProj.rootPaths[0] ? String(selProj.rootPaths[0]) : '';
      const resolvedSel = projectRoot ? resolveProjectKey(projectRoot, { skipGit: true }) : null;
      const val = {
        route,
        threadId,
        isNewEmptyChat,
        projectId: selectedProjectId,
        projectName: String(selProj?.name || resolvedSel?.label || '').trim(),
        projectRoot,
        projectKey: resolvedSel?.projectKey || '',
        projectNameByKey,
      };
      _codexRouteCache = { key: gsPath, sig, val };
      return val;
    } finally {
      try { db.close(); } catch {}
    }
  } catch {
    return empty;
  }
}

/**
 * Safely reads live Codex Desktop thread tokens & model from `state_*.sqlite` + rollout JSONL tail (read-only).
 * Never mutates Codex files or touches auth/secret files.
 */
export function readLiveCodexThreads(cfg, limit = 10, opts = {}) {
  try {
    const codexHome = getCodexHomePath(cfg);
    if (!codexHome || !fs.existsSync(codexHome)) return [];
    const files = fs.readdirSync(codexHome).filter((f) => /^state_\d+\.sqlite$/.test(f)).sort((a, b) => {
      const na = parseInt(a.replace(/\D+/g, ''), 10) || 0;
      const nb = parseInt(b.replace(/\D+/g, ''), 10) || 0;
      return nb - na;
    });
    if (!files.length) return [];
    const dbPath = path.join(codexHome, files[0]);
    const projectNameByKey = (opts && opts.projectNameByKey) || {};
    const includeThreadId = String(opts?.includeThreadId || '').trim().toLowerCase();
    const cdb = new DatabaseSync(dbPath, { open: true, readOnly: true });
    try {
      const rows = cdb.prepare(`
        SELECT id, title, name, preview, first_user_message, model, tokens_used, cwd, git_branch,
               rollout_path, updated_at_ms, recency_at_ms, created_at_ms, archived
        FROM threads
        WHERE coalesce(archived, 0) = 0
          AND coalesce(model, '') NOT LIKE '%auto-review%'
          AND coalesce(title, '') != 'Guardian review'
        ORDER BY coalesce(updated_at_ms, recency_at_ms, created_at_ms, 0) DESC
        LIMIT ?
      `).all(Math.max(1, Math.min(30, Number(limit) || 10)));

      if (includeThreadId && !rows.some((r) => String(r.id || '').toLowerCase() === includeThreadId)) {
        const extra = cdb.prepare(`
          SELECT id, title, name, preview, first_user_message, model, tokens_used, cwd, git_branch,
                 rollout_path, updated_at_ms, recency_at_ms, created_at_ms, archived
          FROM threads
          WHERE lower(id) = ?
          LIMIT 1
        `).get(includeThreadId);
        if (extra) rows.unshift(extra);
      }

      return rows.map((r) => {
        const rawTitle = String(r.name || r.title || r.preview || r.first_user_message || r.id || '').replace(/\s+/g, ' ').trim();
        const rawTok = Math.max(0, Number(r.tokens_used || 0));
        const model = String(r.model || '').trim();
        let contextLimit = estimateContextLimitForModel(model, 'codex');
        let tokensUsed = 0;
        let percent = 0;
        let hasExactTokens = false;

        // 1. Best source: exact latest `token_count.info.last_token_usage` in rollout JSONL tail!
        const liveRollout = r.rollout_path ? readRolloutLastTokenUsage(r.rollout_path, contextLimit) : null;
        if (liveRollout) {
          tokensUsed = liveRollout.tokensUsed;
          contextLimit = liveRollout.contextLimit;
          percent = liveRollout.percent;
          hasExactTokens = true;
        } else if (rawTok === 0) {
          // Brand-new thread with 0 billed tokens -> honestly 0%!
          tokensUsed = 0;
          percent = 0;
          hasExactTokens = true;
        } else if (rawTok <= contextLimit) {
          tokensUsed = rawTok;
          percent = Math.min(99, Math.round((rawTok / contextLimit) * 100));
          hasExactTokens = true;
        }

        const cleanCwd = String(r.cwd || '').replace(/^\\\\\?\\/, '');
        const pkInfo = cleanCwd ? resolveProjectKey(cleanCwd, { skipGit: true }) : { projectKey: 'global-unassigned', label: 'Без проекта' };
        const projectKey = pkInfo.projectKey || 'global-unassigned';
        const projectLabel = projectNameByKey[projectKey] || pkInfo.label || 'Без проекта';
        const updatedAtMs = Number(r.updated_at_ms || r.recency_at_ms || r.created_at_ms || 0);
        return {
          sessionUid: `codex:${r.id}`,
          rawId: String(r.id),
          source: 'codex',
          title: rawTitle.slice(0, 96) || `Codex #${String(r.id).slice(0, 8)}`,
          model: model || 'codex',
          tokensUsed,
          cumulativeTokens: rawTok,
          contextLimit,
          percent,
          hasExactTokens,
          cwd: cleanCwd,
          projectKey,
          projectLabel,
          gitBranch: String(r.git_branch || ''),
          updatedAtMs,
        };
      });
    } finally {
      try { cdb.close(); } catch {}
    }
  } catch {
    return [];
  }
}

export function readRecentIndexedSessions(db, limit = 12) {
  try {
    const rows = db.prepare(`
      SELECT s.session_uid, s.source, s.project_key, s.title, s.git_branch, s.last_activity_at, s.turn_count, p.label AS project_label
      FROM sessions s
      LEFT JOIN projects p ON p.project_key = s.project_key
      WHERE coalesce(s.is_subagent, 0) = 0
      ORDER BY s.last_activity_at DESC
      LIMIT ?
    `).all(Math.max(1, Math.min(40, Number(limit) || 12)));
    return rows.map((r) => {
      const updatedAtMs = Date.parse(r.last_activity_at || '') || 0;
      const turns = Number(r.turn_count || 0);
      const estTokens = turns * 420;
      const contextLimit = estimateContextLimitForModel('', r.source);
      let projLbl = String(r.project_label || r.project_key || '');
      if (projLbl.includes('%')) {
        try { projLbl = decodeURIComponent(projLbl); } catch {}
      }
      return {
        sessionUid: r.session_uid,
        source: r.source,
        projectKey: String(r.project_key || 'global-unassigned'),
        projectLabel: projLbl || 'Без проекта',
        title: String(r.title || projLbl || r.session_uid).replace(/\s+/g, ' ').trim().slice(0, 96),
        model: r.source,
        tokensUsed: estTokens,
        contextLimit,
        percent: turns === 0 ? 0 : Math.min(99, Math.round((estTokens / contextLimit) * 100)),
        hasExactTokens: turns === 0,
        cwd: projLbl,
        gitBranch: String(r.git_branch || ''),
        turnCount: turns,
        updatedAtMs,
      };
    });
  } catch {
    return [];
  }
}

function isAllowedOrigin(originHeader, port) {
  if (!originHeader) return true;
  try {
    const u = new URL(originHeader);
    return (u.hostname === '127.0.0.1' || u.hostname === 'localhost') && String(u.port || '') === String(port);
  } catch {
    return false;
  }
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const ch of req) {
    total += ch.length;
    if (total > MAX_BODY_BYTES) throw new Error('Payload too large');
    chunks.push(ch);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(obj));
}

export function createHudServer(opts = {}) {
  const port = opts.port !== undefined && opts.port !== null ? Number(opts.port) : DEFAULT_HUD_PORT;
  const htmlPath = path.join(__dirname, 'hud.html');
  const shellState = {
    mode: 'pill', // 'pill' | 'panel'
    activeTab: '', // 'search' | 'compact' | 'chronicle' | 'usage'
    width: 500,
    height: 600,
    chromeTop: 0,  // measured Edge internal caption bar height in physical px
    chromeLeft: 0, // measured Edge left invisible resize border in physical px
    pillLeft: 0,   // measured .pill-bar rect inside client viewport (physical px)
    pillTop: 0,
    pillWidth: 0,
    pillHeight: 0,
    uiReady: false,
    pinned: Boolean(opts.pin),
    foregroundApp: '',
    dockedApp: '',
    windowTitle: '',
    activeSessionUid: '',
    activeProjectKey: 'global-unassigned',
    activeProjectLabel: '',
    activeRoute: '',
    isNewEmptyChat: false,
    activePercent: 0,
    activeTokensUsed: 0,
    activeContextLimit: 258_400,
    hasExactTokens: false,
    activeLabel: '',
    plane1Count: 0,
    lastCompanionPingAt: 0,
    updatedAt: Date.now(),
    wantShutdown: false,
  };
  let lastBadgeRefreshAt = 0;
  function refreshPillBadgeCache(force = false) {
    const now = Date.now();
    if (!force && now - lastBadgeRefreshAt < 1200) return;
    lastBadgeRefreshAt = now;
    try {
      const cfg = loadConfig();
      const { dbPath } = getPaths();
      const routeInfo = readLiveCodexActiveRoute(cfg);
      const liveCodex = readLiveCodexThreads(cfg, 8, {
        includeThreadId: routeInfo.threadId,
        projectNameByKey: routeInfo.projectNameByKey,
      });
      const db = openDatabase(dbPath);
      try {
        const fg = String(shellState.foregroundApp || shellState.dockedApp || '').toLowerCase();
        const dbRecent = readRecentIndexedSessions(db, 8);
        let pick = null;
        if (fg.includes('claude')) {
          pick = dbRecent.find((s) => s.source === 'claude') || null;
        } else if (routeInfo.isNewEmptyChat) {
          const pk = routeInfo.projectKey || 'global-unassigned';
          pick = {
            sessionUid: 'codex:new',
            source: 'codex',
            isNewEmptyChat: true,
            title: 'Новый чат',
            tokensUsed: 0,
            contextLimit: 258_400,
            percent: 0,
            hasExactTokens: true,
            projectKey: pk,
            projectLabel: routeInfo.projectName || (pk === 'global-unassigned' ? 'Без проекта' : pk),
          };
        } else if (routeInfo.threadId) {
          pick = liveCodex.find((c) => c.rawId.toLowerCase() === routeInfo.threadId) || null;
        }
        if (!pick && liveCodex.length) {
          pick = { ...liveCodex[0] };
        }
        if (!pick) pick = dbRecent[0] || null;

        let activeProjKey = pick?.projectKey || routeInfo.projectKey || 'global-unassigned';
        let activeProjLabel = pick?.projectLabel || routeInfo.projectName || '';
        if (pick?.sessionUid && pick.sessionUid !== 'codex:new') {
          const sr = db.prepare(`
            SELECT s.project_key, p.label FROM sessions s
            LEFT JOIN projects p ON p.project_key = s.project_key
            WHERE s.session_uid = ? LIMIT 1
          `).get(pick.sessionUid);
          if (sr?.project_key && (!activeProjKey || activeProjKey === 'global-unassigned')) {
            activeProjKey = sr.project_key;
          }
          if (!activeProjLabel && sr?.label) {
            activeProjLabel = sr.label.includes('%') ? (() => { try { return decodeURIComponent(sr.label); } catch { return sr.label; } })() : sr.label;
          }
        }
        const groupedCnt = listChronicleCardsByPlanes(db, { projectKey: activeProjKey, cfg });
        shellState.plane1Count = Number(groupedCnt?.counts?.plane1 || 0);
        shellState.activeRoute = routeInfo.route || '';
        shellState.activeProjectKey = activeProjKey;
        shellState.activeProjectLabel = activeProjLabel;
        if (pick) {
          shellState.activeSessionUid = String(pick.sessionUid || '');
          shellState.isNewEmptyChat = Boolean(pick.isNewEmptyChat);
          shellState.activePercent = Math.max(0, Math.min(99, Number(pick.percent || 0)));
          shellState.activeTokensUsed = Math.max(0, Number(pick.tokensUsed || 0));
          shellState.activeContextLimit = Math.max(1000, Number(pick.contextLimit || 258_400));
          shellState.hasExactTokens = Boolean(pick.hasExactTokens);
          shellState.activeLabel = String(pick.title || '').slice(0, 60);
        }
      } finally {
        try { db.close(); } catch {}
      }
    } catch {}
  }

  let shutdownCb = typeof opts.onShutdown === 'function' ? opts.onShutdown : null;

  const server = http.createServer(async (req, res) => {
    const addrObj = server.address();
    const activePort = (addrObj && typeof addrObj === 'object' && addrObj.port) ? addrObj.port : port;
    const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${activePort}`);
    const pathname = reqUrl.pathname;

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      if (!isAllowedOrigin(req.headers.origin, activePort)) {
        sendJson(res, 403, { ok: false, error: 'Cross-origin request blocked.' });
        return;
      }
    }

    if (pathname === '/' && req.method === 'GET') {
      const html = fs.existsSync(htmlPath)
        ? fs.readFileSync(htmlPath, 'utf8')
        : '<!doctype html><html><body>hud.html missing</body></html>';
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Content-Security-Policy': "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none';",
      });
      res.end(html);
      return;
    }

    if (pathname === '/api/hud/health' && req.method === 'GET') {
      const companionAlive = shellState.lastCompanionPingAt > 0 && (Date.now() - shellState.lastCompanionPingAt) < 5500;
      sendJson(res, 200, {
        ok: true,
        pid: process.pid,
        port: activePort,
        mode: shellState.mode,
        pinned: shellState.pinned,
        companionAlive,
        dockedApp: companionAlive ? shellState.dockedApp : '',
        foregroundApp: shellState.foregroundApp,
        logPath: path.join(getPaths().locksDir, 'hud-companion.log'),
      });
      return;
    }

    if (pathname === '/api/hud/shell-state' && req.method === 'GET') {
      const fg = reqUrl.searchParams.get('fg');
      const wt = reqUrl.searchParams.get('title');
      const docked = reqUrl.searchParams.get('docked');
      const hb = reqUrl.searchParams.get('hb');
      if (fg !== null) shellState.foregroundApp = String(fg).slice(0, 64);
      if (wt !== null) shellState.windowTitle = String(wt).slice(0, 160);
      if (docked !== null) shellState.dockedApp = String(docked).slice(0, 32);
      if (hb === '1' || fg !== null) {
        shellState.lastCompanionPingAt = Date.now();
        refreshPillBadgeCache();
      }
      sendJson(res, 200, { ok: true, ...shellState });
      return;
    }

    if (pathname === '/api/hud/open-tab' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const tab = String(body.tab || '').trim();
        const allowedTabs = new Set(['search', 'compact', 'chronicle', 'usage', '']);
        if (!allowedTabs.has(tab)) {
          sendJson(res, 400, { ok: false, error: 'Invalid tab' });
          return;
        }
        if (!tab || (body.toggle && shellState.mode === 'panel' && shellState.activeTab === tab)) {
          shellState.mode = 'pill';
          shellState.activeTab = '';
        } else {
          shellState.mode = 'panel';
          shellState.activeTab = tab;
          shellState.width = Math.max(420, Math.min(620, Number(body.width || 520)));
          shellState.height = Math.max(420, Math.min(760, Number(body.height || 620)));
        }
        shellState.updatedAt = Date.now();
        sendJson(res, 200, { ok: true, ...shellState });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/hud/respawn-companion' && req.method === 'POST') {
      if (process.platform !== 'win32') {
        sendJson(res, 200, { ok: false, reason: 'win32_only' });
        return;
      }
      try {
        const body = await readJsonBody(req);
        const sp = spawnWindowsHudCompanion({
          port: activePort,
          pin: typeof body.pin === 'boolean' ? body.pin : shellState.pinned,
          includeTerminals: Boolean(body.includeTerminals),
        });
        sendJson(res, sp.ok ? 200 : 500, sp);
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/hud/resize' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        if (body.mode === 'panel' || body.mode === 'pill') {
          shellState.mode = body.mode;
          if (body.mode === 'pill') shellState.activeTab = '';
        }
        if (typeof body.activeTab === 'string') shellState.activeTab = body.activeTab.slice(0, 24);
        if (Number.isFinite(Number(body.width)) && Number(body.width) >= 220) {
          shellState.width = Math.max(220, Math.min(640, Number(body.width)));
        }
        if (Number.isFinite(Number(body.height)) && Number(body.height) >= 40) {
          shellState.height = Math.max(40, Math.min(780, Number(body.height)));
        }
        if (Number.isFinite(Number(body.chromeTop))) {
          shellState.chromeTop = Math.max(0, Math.min(160, Math.round(Number(body.chromeTop))));
        }
        if (Number.isFinite(Number(body.chromeLeft))) {
          shellState.chromeLeft = Math.max(0, Math.min(40, Math.round(Number(body.chromeLeft))));
        }
        if (body.pillRect && typeof body.pillRect === 'object') {
          if (Number.isFinite(Number(body.pillRect.left))) shellState.pillLeft = Math.max(0, Math.round(Number(body.pillRect.left)));
          if (Number.isFinite(Number(body.pillRect.top))) shellState.pillTop = Math.max(0, Math.round(Number(body.pillRect.top)));
          if (Number.isFinite(Number(body.pillRect.width)) && Number(body.pillRect.width) >= 120) {
            shellState.pillWidth = Math.min(900, Math.round(Number(body.pillRect.width)));
          }
          if (Number.isFinite(Number(body.pillRect.height)) && Number(body.pillRect.height) >= 18) {
            shellState.pillHeight = Math.min(120, Math.round(Number(body.pillRect.height)));
          }
        }
        if (body.ready === true) shellState.uiReady = true;
        if (typeof body.pinned === 'boolean') shellState.pinned = body.pinned;
        shellState.updatedAt = Date.now();
        sendJson(res, 200, { ok: true, ...shellState });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/hud/shutdown' && req.method === 'POST') {
      shellState.wantShutdown = true;
      sendJson(res, 200, { ok: true, shuttingDown: true });
      setTimeout(() => {
        try { server.close(); } catch {}
        if (shutdownCb) shutdownCb();
      }, 80);
      return;
    }

    const cfg = loadConfig();
    const { dbPath } = getPaths();

    if (pathname === '/api/hud/state' && req.method === 'GET') {
      const requestedUid = String(reqUrl.searchParams.get('session') || '').trim();
      const routeInfo = readLiveCodexActiveRoute(cfg);
      const liveCodex = readLiveCodexThreads(cfg, 12, {
        includeThreadId: routeInfo.threadId,
        projectNameByKey: routeInfo.projectNameByKey,
      });
      const db = openDatabase(dbPath);
      try {
        const dbSessions = readRecentIndexedSessions(db, 14);
        const merged = [];
        const seen = new Set();
        for (const c of liveCodex) {
          seen.add(c.sessionUid);
          merged.push(c);
        }
        for (const s of dbSessions) {
          if (seen.has(s.sessionUid)) continue;
          seen.add(s.sessionUid);
          merged.push(s);
        }
        merged.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
        const recent = merged.slice(0, 14);

        const fgLow = String(shellState.foregroundApp || shellState.dockedApp || '').toLowerCase();
        const emptyChatObj = routeInfo.isNewEmptyChat ? {
          sessionUid: 'codex:new',
          rawId: 'new',
          source: 'codex',
          isNewEmptyChat: true,
          title: 'Новый чат (пустой)',
          model: 'codex',
          tokensUsed: 0,
          contextLimit: 258_400,
          percent: 0,
          hasExactTokens: true,
          projectKey: routeInfo.projectKey || 'global-unassigned',
          projectLabel: routeInfo.projectName || (routeInfo.projectKey ? routeInfo.projectKey : 'Без проекта'),
          updatedAtMs: Date.now(),
        } : null;

        // Live auto-detected session (always follows currently open Codex route!)
        let autoActive = null;
        if (fgLow.includes('claude')) {
          autoActive = recent.find((x) => x.source === 'claude') || null;
        } else if (emptyChatObj) {
          autoActive = emptyChatObj;
        } else if (routeInfo.threadId) {
          autoActive = liveCodex.find((x) => x.rawId.toLowerCase() === routeInfo.threadId) || null;
          if (autoActive && !recent.some((x) => x.sessionUid === autoActive.sessionUid)) {
            recent.unshift(autoActive);
          }
        }
        if (!autoActive) autoActive = liveCodex[0] || recent[0] || null;

        let active = null;
        if (requestedUid === 'codex:new' && emptyChatObj) {
          active = emptyChatObj;
        } else if (requestedUid) {
          active = recent.find((x) => x.sessionUid === requestedUid) || liveCodex.find((x) => x.sessionUid === requestedUid) || null;
        }
        if (!active) active = autoActive;

        const activeProjectKey = active?.projectKey || routeInfo.projectKey || 'global-unassigned';
        const activeProjectLabel = active?.projectLabel || routeInfo.projectName || (activeProjectKey === 'global-unassigned' ? 'Без проекта' : activeProjectKey);
        const groupedCnt2 = listChronicleCardsByPlanes(db, { projectKey: activeProjectKey, sessionUid: active?.sessionUid || '', cfg });
        const plane1Count = Number(groupedCnt2?.counts?.plane1 || 0);
        shellState.plane1Count = plane1Count;
        shellState.activeProjectKey = activeProjectKey;
        shellState.activeProjectLabel = activeProjectLabel;
        if (active) {
          shellState.activePercent = active.percent;
          shellState.hasExactTokens = Boolean(active.hasExactTokens);
          shellState.activeTokensUsed = active.tokensUsed;
          shellState.activeContextLimit = active.contextLimit;
          shellState.activeLabel = active.title;
        }

        const stats = getDatabaseStats(db);
        const usage = getGeminiUsageReport(cfg);
        sendJson(res, 200, {
          ok: true,
          active,
          autoActiveSessionUid: autoActive?.sessionUid || '',
          codexRoute: routeInfo.route || '',
          isNewEmptyChat: Boolean(active?.isNewEmptyChat),
          activeProjectKey,
          activeProjectLabel,
          plane1Count,
          recent: emptyChatObj ? [emptyChatObj, ...recent] : recent,
          stats,
          shell: {
            mode: shellState.mode,
            activeTab: shellState.activeTab,
            pinned: shellState.pinned,
            foregroundApp: shellState.foregroundApp,
          },
          usage: {
            configuredModel: usage.configuredModel,
            totalRequestsToday: usage.totalRequestsToday,
            keyCount: usage.keyCount,
            resetInLabel: usage.resetInLabel,
          },
        });
      } finally {
        try { db.close(); } catch {}
      }
      return;
    }

    if (pathname === '/api/hud/search' && req.method === 'GET') {
      const q = String(reqUrl.searchParams.get('q') || '').trim();
      const rawSrc = String(reqUrl.searchParams.get('sources') || '').trim();
      const sources = rawSrc ? rawSrc.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
      const limit = Math.max(1, Math.min(20, Number(reqUrl.searchParams.get('limit') || 10)));
      if (!q) {
        sendJson(res, 200, { ok: true, query: '', hits: [], total: 0 });
        return;
      }
      const db = openDatabase(dbPath);
      try {
        const resSearch = searchMemory(db, cfg, { query: q, sources, scope: 'all', limit });
        sendJson(res, 200, resSearch);
      } finally {
        try { db.close(); } catch {}
      }
      return;
    }

    if (pathname === '/api/hud/usage' && req.method === 'GET') {
      sendJson(res, 200, {
        ...getGeminiUsageReport(cfg),
        providerSettings: getCustomProviderSettings(cfg),
        hookStatus: getAntigravityRadarHookStatus(),
      });
      return;
    }

    if (pathname === '/api/hud/providers' && req.method === 'GET') {
      sendJson(res, 200, {
        ...getCustomProviderSettings(cfg),
        hookStatus: getAntigravityRadarHookStatus(),
      });
      return;
    }

    if (pathname === '/api/hud/providers' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const saved = saveCustomProviderSettings(body || {});
        if (!saved.ok) { sendJson(res, 400, saved); return; }
        let hookResult = null;
        if (body && typeof body.injectMode === 'string') {
          hookResult = configureAntigravityRadarHook(saved.injectMode);
        }
        sendJson(res, 200, { ...saved, hookStatus: hookResult || getAntigravityRadarHookStatus() });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/hud/providers/test' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const out = await testProviderConnection(loadConfig(), body || {});
        sendJson(res, out.ok ? 200 : 400, out);
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/hud/ollama/models' && req.method === 'GET') {
      const customUrl = String(reqUrl.searchParams.get('url') || '').trim();
      const out = await listOllamaModels(customUrl);
      sendJson(res, out.ok ? 200 : 502, out);
      return;
    }

    if (pathname === '/api/hud/chronicle/assign-project' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const db = openDatabase(dbPath);
        try {
          const out = reassignSessionProject(db, cfg, body || {});
          lastBadgeRefreshAt = 0;
          sendJson(res, out.ok ? 200 : 400, out);
        } finally {
          try { db.close(); } catch {}
        }
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/hud/set-model' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const m = String(body.model || 'auto').trim() || 'auto';
        if (!ALLOWED_MODELS.has(m)) {
          sendJson(res, 400, { ok: false, error: `Unsupported model: ${m}` });
          return;
        }
        cfg.chronicle = cfg.chronicle || {};
        cfg.chronicle.model = m;
        saveConfig(cfg);
        sendJson(res, 200, { ok: true, model: m, usage: getGeminiUsageReport(cfg) });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/hud/compact/plan' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const db = openDatabase(dbPath);
        try {
          const src = String(body.source || '').trim();
          const indexSrc = ['agy', 'codex', 'claude'].includes(src) ? [src] : ['codex', 'claude', 'agy'];
          try { indexAllSources(db, cfg, { sources: indexSrc, skipGit: true }); } catch {}
          try { scanMediaSources(db, cfg, { sources: indexSrc }); } catch {}
          const plan = await extractSmartCompactPlan(db, cfg, {
            sessionUid: String(body.sessionUid || '').trim(),
            lang: String(body.lang || 'ru'),
            fullSession: Boolean(body.fullSession),
            forceRefresh: Boolean(body.forceRefresh),
            autoDescribeMedia: body.autoDescribeMedia !== false,
            mediaEnrichLimit: body.mediaEnrichLimit !== undefined ? Number(body.mediaEnrichLimit) : 24,
            useDecisionTriage: false,
          });
          if (plan && plan.ok) plan.usageReport = getGeminiUsageReport(cfg);
          sendJson(res, plan.ok ? 200 : 400, plan);
        } finally {
          try { db.close(); } catch {}
        }
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/hud/compact/compile' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        if (!body.plan) {
          sendJson(res, 400, { ok: false, error: 'plan is required' });
          return;
        }
        sendJson(res, 200, { ok: true, ...compileCompactInstructions(body.plan, body.overrides || {}) });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/hud/compact/enrich-batch' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const shas = (Array.isArray(body.shaList) ? body.shaList : []).map(String).filter(Boolean).slice(0, 24);
        const lang = String(body.lang || 'ru');
        const db = openDatabase(dbPath);
        try {
          const items = [];
          for (const s of shas) {
            const it = getMediaL1(db, s);
            if (it && it.ok) items.push({ sha256: s, filePath: it.filePath, kind: it.kind, mime: it.mime });
          }
          if (!items.length) {
            sendJson(res, 400, { ok: false, error: 'No pending files found.' });
            return;
          }
          const updated = [];
          let reqs = 0;
          let lastModelLabel = 'Gemini';
          let lastErr = '';
          const batches = [];
          for (let i = 0; i < items.length; i += 6) batches.push(items.slice(i, i + 6));
          let bi = 0;
          await Promise.all(Array.from({ length: Math.min(2, batches.length) }, async () => {
            while (true) {
              const idx = bi++;
              if (idx >= batches.length) break;
              const grp = batches[idx];
              const batch = grp.length === 1
                ? await describeMediaWithProvider(cfg, { filePath: grp[0].filePath, kind: grp[0].kind, mime: grp[0].mime, lang })
                : await describeMediaBatchWithProvider(cfg, grp, { lang, batchSize: 6 });
              reqs++;
              if (!batch.ok) { lastErr = batch.error || batch.code || 'enrich_failed'; return; }
              if (batch.modelLabel) lastModelLabel = batch.modelLabel;
              const list = grp.length === 1
                ? [{ sha256: grp[0].sha256, filePath: grp[0].filePath, l0Summary: batch.l0Summary, l1Structure: batch.l1Structure, providerUsed: batch.providerUsed }]
                : (batch.results || []);
              for (const r of list) {
                const saved = registerMedia(db, {
                  filePath: r.filePath,
                  l0Summary: r.l0Summary,
                  l1Structure: r.l1Structure,
                  providerUsed: r.providerUsed,
                });
                updated.push({ sha256: r.sha256, l0Summary: saved.l0Summary || r.l0Summary });
              }
            }
          }));
          if (!updated.length && lastErr) {
            sendJson(res, 400, { ok: false, error: lastErr });
            return;
          }
          sendJson(res, 200, { ok: true, requestsMade: reqs, modelLabel: lastModelLabel, updated, usageReport: getGeminiUsageReport(cfg) });
        } finally {
          try { db.close(); } catch {}
        }
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/hud/compact/save-handoff' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const db = openDatabase(dbPath);
        try {
          const saved = saveChronicleCard(db, cfg, { ...(body.handoffDraft || body), actor: 'user:crossmem-hud' });
          lastBadgeRefreshAt = 0;
          sendJson(res, saved.ok ? 200 : 400, saved);
        } finally {
          try { db.close(); } catch {}
        }
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/hud/chronicle' && req.method === 'GET') {
      const rawProj = String(reqUrl.searchParams.get('projectKey') || '').trim();
      const sessUid = String(reqUrl.searchParams.get('sessionUid') || '').trim();
      const db = openDatabase(dbPath);
      try {
        let proj = rawProj;
        if (!proj || proj === 'current') {
          if (sessUid && sessUid !== 'codex:new') {
            const sr = db.prepare('SELECT project_key FROM sessions WHERE session_uid = ? LIMIT 1').get(sessUid);
            if (sr?.project_key) proj = sr.project_key;
          }
          if (!proj || proj === 'current') {
            proj = shellState.activeProjectKey || 'global-unassigned';
          }
        }
        const data = listChronicleCardsByPlanes(db, { projectKey: proj, sessionUid: sessUid, cfg });
        const routeInfo = readLiveCodexActiveRoute(cfg);
        const friendlyLabel = (proj !== 'all' && routeInfo.projectNameByKey?.[data.filterProjectKey])
          || data.filterProjectLabel
          || (data.filterProjectKey === 'global-unassigned' ? 'Без проекта' : data.filterProjectKey);
        sendJson(res, 200, {
          ...data,
          activeProjectKey: data.filterProjectKey,
          activeProjectLabel: friendlyLabel,
          providerMode: String(cfg?.chronicle?.provider || 'off'),
          recordEnabled: cfg?.chronicle?.recordEnabled !== false,
          injectMode: String(cfg?.chronicle?.injectMode || 'on_demand'),
          twoPhase: cfg?.chronicle?.twoPhase !== false,
          hookStatus: getAntigravityRadarHookStatus(),
        });
      } finally {
        try { db.close(); } catch {}
      }
      return;
    }

    if (pathname === '/api/hud/chronicle/action' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const db = openDatabase(dbPath);
        try {
          let pk = String(body?.projectKey || '').trim();
          const sUid = String(body?.sessionUid || '').trim();
          if (!pk && sUid && sUid !== 'codex:new') {
            const sr = db.prepare('SELECT project_key FROM sessions WHERE session_uid = ? LIMIT 1').get(sUid);
            if (sr?.project_key) pk = sr.project_key;
          }
          if (!pk && shellState.activeProjectKey) pk = shellState.activeProjectKey;
          const resAct = saveChronicleCard(db, cfg, {
            ...(body || {}),
            ...(pk ? { projectKey: pk } : {}),
            actor: 'user:crossmem-hud',
          });
          lastBadgeRefreshAt = 0;
          sendJson(res, resAct.ok ? 200 : 400, resAct);
        } finally {
          try { db.close(); } catch {}
        }
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/hud/chronicle/extract' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const db = openDatabase(dbPath);
        try {
          try { indexAllSources(db, cfg, { sources: ['codex', 'claude', 'agy'], skipGit: true }); } catch {}
          const out = await seedChronicleFromSession(db, cfg, {
            sessionUid: String(body.sessionUid || '').trim(),
            lang: String(body.lang || 'ru'),
            interactive: true,
          });
          lastBadgeRefreshAt = 0;
          sendJson(res, out.ok ? 200 : 400, out);
        } finally {
          try { db.close(); } catch {}
        }
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message });
      }
      return;
    }

    sendJson(res, 404, { ok: false, error: 'Not found' });
  });

  return {
    server,
    shellState,
    setShutdownCallback: (fn) => { shutdownCb = fn; },
  };
}

export async function startHudServer(opts = {}) {
  ensureCrossmemDirs();
  const port = opts.port !== undefined && opts.port !== null ? Number(opts.port) : DEFAULT_HUD_PORT;
  const { server, shellState, setShutdownCallback } = createHudServer({ ...opts, port });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      server.removeListener('error', reject);
      resolve();
    });
  });
  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  const lockPath = getHudLockPath();
  if (opts.writeLock !== false) {
    try {
      fs.writeFileSync(lockPath, JSON.stringify({ pid: process.pid, port: actualPort, startedAt: Date.now(), pinned: Boolean(opts.pin) }, null, 2));
    } catch {}
  }
  const cleanup = () => {
    if (opts.writeLock !== false) {
      try {
        if (fs.existsSync(lockPath)) {
          const cur = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
          if (cur.pid === process.pid) fs.unlinkSync(lockPath);
        }
      } catch {}
    }
  };
  server.once('close', cleanup);
  return {
    server,
    port: actualPort,
    url: `http://127.0.0.1:${actualPort}`,
    shellState,
    setShutdownCallback,
    cleanup,
  };
}

export async function getHudStatus(port = DEFAULT_HUD_PORT) {
  let lock = null;
  const lockPath = getHudLockPath();
  try {
    if (fs.existsSync(lockPath)) lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  } catch {}
  const checkPort = Number(lock?.port || port || DEFAULT_HUD_PORT);
  try {
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), 3000);
    try {
      const r = await fetch(`http://127.0.0.1:${checkPort}/api/hud/health`, { signal: ctrl.signal });
      if (r.ok) {
        const d = await r.json();
        return {
          ok: true,
          running: true,
          port: checkPort,
          url: `http://127.0.0.1:${checkPort}`,
          pid: d.pid,
          pinned: Boolean(d.pinned),
          mode: d.mode,
          companionAlive: Boolean(d.companionAlive),
          dockedApp: String(d.dockedApp || ''),
          logPath: String(d.logPath || ''),
        };
      }
    } finally {
      clearTimeout(tm);
    }
  } catch {}
  return { ok: true, running: false, port: checkPort, url: `http://127.0.0.1:${checkPort}` };
}

export async function stopHudInstance(port = DEFAULT_HUD_PORT) {
  const st = await getHudStatus(port);
  if (!st.running) return { ok: true, stopped: false, reason: 'not_running' };
  try {
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), 1800);
    try {
      await fetch(`http://127.0.0.1:${st.port}/api/hud/shutdown`, { method: 'POST', signal: ctrl.signal });
    } finally {
      clearTimeout(tm);
    }
  } catch {}
  try {
    const lp = getHudLockPath();
    if (fs.existsSync(lp)) fs.unlinkSync(lp);
  } catch {}
  return { ok: true, stopped: true, port: st.port };
}

export function spawnWindowsHudCompanion(opts = {}) {
  if (process.platform !== 'win32') return { ok: false, reason: 'win32_only' };
  const psScript = path.resolve(__dirname, '..', 'scripts', 'hud-windows.ps1');
  if (!fs.existsSync(psScript)) return { ok: false, reason: 'missing_script' };
  ensureCrossmemDirs();
  const logPath = path.join(getPaths().locksDir, 'hud-companion.log');
  const sysRoot = process.env.SystemRoot || 'C:\\Windows';
  const fullPsExe = path.join(sysRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const psExe = fs.existsSync(fullPsExe) ? fullPsExe : 'powershell.exe';
  const port = Number(opts.port || DEFAULT_HUD_PORT);
  const psArgs = [
    '-NoProfile',
    '-ExecutionPolicy', 'Bypass',
    '-WindowStyle', 'Hidden',
    '-File', psScript,
    '-Port', String(port),
    '-LogPath', logPath,
  ];
  if (opts.pin) psArgs.push('-Pinned');
  if (opts.includeTerminals) psArgs.push('-IncludeTerminals');
  // Truncate old log cleanly BEFORE spawning so powershell.exe owns exclusive write access (no Windows handle lock!)
  // NOTE: On Windows Node.js v24 + libuv, `detached: true` + `windowsHide: true` crashes powershell.exe 5.1 before
  // line 1 runs (`DETACHED_PROCESS` with no console handle). Keeping `detached: false` attaches it cleanly to the
  // already-detached long-running `crossmem hud on` daemon (and cleans it up automatically on stop!).
  try { fs.writeFileSync(logPath, '', 'utf8'); } catch {}
  const child = spawn(psExe, psArgs, {
    detached: false,
    stdio: 'ignore',
    windowsHide: true,
    shell: false,
  });
  if (typeof child.unref === 'function') child.unref();
  return { ok: true, pid: child.pid, script: psScript, logPath };
}
