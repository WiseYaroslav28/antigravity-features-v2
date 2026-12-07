import { execFile, spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';

export const CROSSMEM_UI_PORT = 39229;
export const CROSSMEM_UI_URL = `http://127.0.0.1:${CROSSMEM_UI_PORT}`;

let spawnedUiChild = null;
let startPromise = null;

export function resolveCrossmemRoot(toolkitDir) {
  const candidates = [
    path.join(toolkitDir, 'crossmem-bundle'),
    path.join(toolkitDir, 'modules', 'crossmem'),
    path.resolve(toolkitDir, '..', 'crossmem'),
  ];
  for (const dir of candidates) {
    const bin = path.join(dir, 'bin', 'crossmem.js');
    if (fs.existsSync(bin)) {
      return { root: dir, bin, bundled: dir.startsWith(toolkitDir) };
    }
  }
  return null;
}

export function loadModulesRegistry(toolkitDir, toolkitSettings = {}) {
  const regPath = path.join(toolkitDir, 'modules.json');
  let raw = { schemaVersion: 1, modules: [] };
  try {
    if (fs.existsSync(regPath)) {
      raw = JSON.parse(fs.readFileSync(regPath, 'utf8'));
    }
  } catch {}

  const savedMap = (toolkitSettings && typeof toolkitSettings.modules === 'object' && toolkitSettings.modules)
    ? toolkitSettings.modules
    : {};

  const modules = (Array.isArray(raw.modules) ? raw.modules : []).map((m) => {
    let enabled = m.defaultEnabled !== false;
    if (m.settingKey && typeof toolkitSettings[m.settingKey] === 'boolean') {
      enabled = toolkitSettings[m.settingKey];
    } else if (typeof savedMap[m.id] === 'boolean') {
      enabled = savedMap[m.id];
    }
    return {
      ...m,
      enabled,
    };
  });

  return { schemaVersion: raw.schemaVersion || 1, modules };
}

export function getCrossmemLocalSnapshot(toolkitDir) {
  const loc = resolveCrossmemRoot(toolkitDir);
  const cmHome = (process.env.CROSSMEM_HOME || '').trim() || path.join(os.homedir(), '.crossmem');
  const dbPath = path.join(cmHome, 'memory.db');
  const cfgPath = path.join(cmHome, 'config.json');

  let providerMode = 'off';
  try {
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      providerMode = String(cfg?.chronicle?.provider || 'off');
    }
  } catch {}

  const snap = {
    available: Boolean(loc),
    bundled: Boolean(loc?.bundled),
    rootDir: loc?.root || '',
    dbExists: fs.existsSync(dbPath),
    dbSizeMb: 0,
    providerMode,
    uiUrl: CROSSMEM_UI_URL,
    stats: { sessions: 0, messages: 0, cards: 0, media: 0, bySource: {} },
  };

  if (snap.dbExists) {
    try {
      snap.dbSizeMb = Number((fs.statSync(dbPath).size / 1048576).toFixed(1));
    } catch {}
  }

  return snap;
}

export async function getCrossmemDetailedStatus(toolkitDir) {
  const snap = getCrossmemLocalSnapshot(toolkitDir);
  const loc = resolveCrossmemRoot(toolkitDir);
  if (!loc) return { ...snap, uiRunning: false, desktopApps: null };

  // Fast ping if Web UI is already alive
  let uiRunning = false;
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 700);
    const r = await fetch(`${CROSSMEM_UI_URL}/api/status`, { signal: ctrl.signal });
    clearTimeout(tid);
    if (r.ok) {
      const d = await r.json();
      uiRunning = true;
      snap.providerMode = d?.provider?.mode || snap.providerMode;
      snap.stats = {
        sessions: Number(d?.database?.sessionsTotal ?? d?.database?.sessions ?? 0),
        messages: Number(d?.database?.messagesTotal ?? d?.database?.messages ?? 0),
        cards: Number(d?.database?.chronicleTopics ?? 0),
        media: Number(d?.media?.total ?? 0),
        mediaVision: Number(d?.media?.indexedVision ?? 0),
        bySource: d?.database?.bySource || {},
      };
      return { ...snap, uiRunning, desktopApps: d?.desktopApps || null };
    }
  } catch {}

  // Fallback: direct read-only query using node:sqlite (zero subprocess spawn!)
  if (snap.dbExists) {
    try {
      const { DatabaseSync } = await import('node:sqlite');
      const db = new DatabaseSync(path.join((process.env.CROSSMEM_HOME || '').trim() || path.join(os.homedir(), '.crossmem'), 'memory.db'), { readOnly: true });
      try {
        const sCnt = Number(db.prepare('SELECT COUNT(*) AS c FROM sessions').get()?.c || 0);
        const mCnt = Number(db.prepare('SELECT COUNT(*) AS c FROM messages').get()?.c || 0);
        const cCnt = Number(db.prepare('SELECT COUNT(*) AS c FROM chronicle_topics').get()?.c || 0);
        const medCnt = Number(db.prepare('SELECT COUNT(*) AS c FROM media_index').get()?.c || 0);
        const medVis = Number(db.prepare("SELECT COUNT(*) AS c FROM media_index WHERE status = 'indexed_vision'").get()?.c || 0);
        const bySource = {};
        for (const r of db.prepare('SELECT source, COUNT(*) AS c FROM sessions GROUP BY source').all()) {
          bySource[r.source] = Number(r.c);
        }
        snap.stats = { sessions: sCnt, messages: mCnt, cards: cCnt, media: medCnt, mediaVision: medVis, bySource };
      } finally {
        db.close();
      }
    } catch {}
  }

  let desktopApps = null;
  try {
    const setupMod = await import(pathToFileURL(path.join(loc.root, 'src', 'setup.js')).href);
    desktopApps = setupMod.detectDesktopApps();
  } catch {}

  return { ...snap, uiRunning, desktopApps };
}

async function pingUi(timeoutMs = 600) {
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), timeoutMs);
    const r = await fetch(`${CROSSMEM_UI_URL}/api/status`, { signal: ctrl.signal });
    clearTimeout(tid);
    return r.ok;
  } catch {
    return false;
  }
}

export async function ensureCrossmemWebUi(toolkitDir) {
  const loc = resolveCrossmemRoot(toolkitDir);
  if (!loc) {
    return { ok: false, error: 'CrossMem module not found locally.' };
  }
  if (await pingUi(500)) {
    return { ok: true, url: CROSSMEM_UI_URL, startedNow: false };
  }
  if (startPromise) return startPromise;

  startPromise = (async () => {
    const child = spawn(process.execPath, [loc.bin, 'ui', '--port', String(CROSSMEM_UI_PORT)], {
      cwd: loc.root,
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      shell: false,
      env: {
        ...process.env,
        CROSSMEM_INTERNAL_CALL: '1',
        VITC_INTERNAL_CLI_CALL: '1',
      },
    });
    child.unref();
    spawnedUiChild = child;

    for (let i = 0; i < 16; i++) {
      await new Promise((r) => setTimeout(r, 180));
      if (await pingUi(400)) {
        return { ok: true, url: CROSSMEM_UI_URL, startedNow: true };
      }
    }
    return { ok: false, error: 'Timed out starting CrossMem local Web UI on 127.0.0.1:39229.' };
  })().finally(() => {
    startPromise = null;
  });

  return startPromise;
}

export async function runCrossmemDesktopSetup(toolkitDir, targets = []) {
  const loc = resolveCrossmemRoot(toolkitDir);
  if (!loc) return { ok: false, error: 'CrossMem module not found locally.' };
  const cleanTargets = (Array.isArray(targets) ? targets : [])
    .map((s) => String(s || '').trim().toLowerCase())
    .filter((s) => ['antigravity', 'codex', 'claude'].includes(s));
  if (!cleanTargets.length) return { ok: false, error: 'No valid targets specified.' };

  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [loc.bin, 'setup', '--targets', cleanTargets.join(',')],
      {
        cwd: loc.root,
        shell: false,
        windowsHide: true,
        timeout: 12_000,
        env: { ...process.env, CROSSMEM_INTERNAL_CALL: '1' },
      },
      (err, stdout, stderr) => {
        if (err) {
          resolve({ ok: false, error: String(stderr || err.message || 'setup failed').slice(0, 220) });
          return;
        }
        try {
          resolve(JSON.parse(String(stdout || '{}')));
        } catch {
          resolve({ ok: true, raw: String(stdout || '').slice(0, 300) });
        }
      }
    );
  });
}

export function stopSpawnedCrossmemUi() {
  try {
    if (spawnedUiChild && !spawnedUiChild.killed) spawnedUiChild.kill();
  } catch {}
  spawnedUiChild = null;
}

let cachedCrossmemMod = null;
let cachedCrossmemRoot = '';

async function loadCrossmemModule(toolkitDir) {
  const loc = resolveCrossmemRoot(toolkitDir);
  if (!loc) return null;
  if (cachedCrossmemMod && cachedCrossmemRoot === loc.root) return cachedCrossmemMod;
  const modUrl = pathToFileURL(path.join(loc.root, 'src', 'index.js')).href;
  cachedCrossmemMod = await import(modUrl);
  cachedCrossmemRoot = loc.root;
  return cachedCrossmemMod;
}

/**
 * In-process Smart Compact LLM thesis extraction (ZERO external browser/Web UI needed!).
 * Syncs the AntiGravity transcript tail first so the latest turns are always analyzed.
 */
export async function runSmartCompactPlan(toolkitDir, params = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm) return { ok: false, error: 'CrossMem module not found locally.' };
  const cfg = cm.loadConfig();
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    try {
      cm.indexAllSources(db, cfg, { sources: ['agy'], skipGit: true });
    } catch {}
    // Also passively discover any newly uploaded images/audio/PDF in this chat (0 API calls)
    try {
      cm.scanMediaSources(db, cfg, { sources: ['agy'] });
    } catch {}
    const rawId = String(params.sessionUid || params.convId || '').trim();
    const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
    return await cm.extractSmartCompactPlan(db, cfg, {
      sessionUid,
      workspace: params.workspace || undefined,
      lang: String(params.lang || ''),
      fullSession: Boolean(params.fullSession),
      autoDescribeMedia: params.autoDescribeMedia !== false,
      mediaEnrichLimit: params.mediaEnrichLimit !== undefined ? Number(params.mediaEnrichLimit) : 4,
      useDecisionTriage: params.useDecisionTriage !== false,
    });
  } finally {
    try { db.close(); } catch {}
  }
}

export async function runSmartCompactCompile(toolkitDir, params = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm) return { ok: false, error: 'CrossMem module not found locally.' };
  if (!params.plan || typeof params.plan !== 'object') {
    return { ok: false, error: 'plan is required' };
  }
  const compiled = cm.compileCompactInstructions(params.plan, params.overrides || {});
  return { ok: true, ...compiled };
}

export async function runSmartCompactEnrichMedia(toolkitDir, sha256, lang = '') {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm) return { ok: false, error: 'CrossMem module not found locally.' };
  const cfg = cm.loadConfig();
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    const item = cm.getMediaL1(db, sha256);
    if (!item.ok) return item;
    const desc = await cm.describeMediaWithProvider(cfg, {
      filePath: item.filePath,
      kind: item.kind,
      mime: item.mime,
      lang: String(lang || ''),
    });
    if (!desc.ok) return desc;
    const saved = cm.registerMedia(db, {
      filePath: item.filePath,
      l0Summary: desc.l0Summary,
      l1Structure: desc.l1Structure,
      providerUsed: desc.providerUsed,
    });
    return { ok: true, item: saved, l1Structure: desc.l1Structure };
  } finally {
    try { db.close(); } catch {}
  }
}

export async function runSmartCompactSaveHandoff(toolkitDir, handoffDraft) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm) return { ok: false, error: 'CrossMem module not found locally.' };
  const cfg = cm.loadConfig();
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    return cm.saveChronicleCard(db, cfg, { ...(handoffDraft || {}), actor: 'user:compact-popover' });
  } finally {
    try { db.close(); } catch {}
  }
}
