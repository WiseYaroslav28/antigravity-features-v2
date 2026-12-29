import { execFile, execFileSync, spawn } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';
import {
  isForeignOwnerId,
  resolveActiveCoreDaemonPort,
  resolveUserPorts,
} from './user_ports.js';

export const CROSSMEM_REPO = 'WiseYaroslav28/crossmem';

export const CROSSMEM_UI_PORT = resolveUserPorts().corePort;
export const CROSSMEM_UI_URL = `http://127.0.0.1:${CROSSMEM_UI_PORT}`;

const CURRENT_OWNER_ID = resolveUserPorts().ownerId;

export function getCrossmemUiPort() {
  return resolveActiveCoreDaemonPort();
}

export function getCrossmemUiUrl() {
  return `http://127.0.0.1:${getCrossmemUiPort()}`;
}

let spawnedUiChild = null;
let startPromise = null;
let activeCoreDaemonLease = null;

// Used by both installers. A BOM or a damaged file must never turn an update
// into a replacement of every server, including CrossMem and user-managed tools.
export function registerFeaturesMcp(files, indexJs, nodeBin = process.execPath, crossmemBin = '') {
  const key = 'antigravity-features-v2';
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  const plans = [...new Set(files)].map(file => {
    const previous = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
    let config;
    try {
      config = previous === null ? {} : JSON.parse(previous.replace(/^\uFEFF/, ''));
      if (!record(config) || ('mcpServers' in config && !record(config.mcpServers))) throw Error();
      config.mcpServers ??= {};
      if (key in config.mcpServers && !record(config.mcpServers[key])) throw Error();
    } catch {
      throw Error('Invalid mcp_config.json. No MCP configuration was changed. Check ' + file);
    }
    const def = config.mcpServers[key] || {};
    const disabled = def.disabled === true || def.enabled === false;
    const changed = !disabled && (def.command !== nodeBin || def.args?.[0] !== indexJs);
    if (changed) config.mcpServers[key] = { ...def, command: nodeBin, args: [indexJs, ...(Array.isArray(def.args) ? def.args.slice(1) : [])] };
    return { file, previous, config, changed, disabled };
  });
  // The toolkit and CrossMem expose separate servers. An explicit install
  // repairs Features-only profiles while preserving standalone servers and
  // opt-outs in either of the two configuration locations.
  if (crossmemBin && !plans.some(p => Object.hasOwn(p.config.mcpServers, 'crossmem'))) {
    for (const plan of plans) {
      if (plan.disabled) continue;
      plan.config.mcpServers.crossmem = { command: nodeBin, args: [crossmemBin] };
      plan.changed = true;
    }
  }
  for (const { file, previous, config, changed } of plans) {
    if (!changed) continue;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const target = previous === null ? file : fs.realpathSync(file);
    const temp = target + '.tmp-' + crypto.randomUUID();
    try {
      fs.writeFileSync(temp, JSON.stringify(config, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
      if (previous === null ? fs.existsSync(file) : fs.readFileSync(file, 'utf8') !== previous) {
        throw Error('MCP settings changed during installation. Retry.');
      }
      if (previous !== null) fs.writeFileSync(target + '.features-bak-' + Date.now() + '-' + crypto.randomUUID().slice(0, 8), previous, { flag: 'wx', mode: 0o600 });
      fs.renameSync(temp, target);
    } finally {
      if (fs.existsSync(temp)) fs.unlinkSync(temp);
    }
  }
  return plans.map(({ changed, disabled }) => ({ changed, disabled }));
}

export async function installFeaturesIntegration(toolkitDir, files, sync = syncCrossmemFromRelease) {
  const version = JSON.parse(fs.readFileSync(path.join(toolkitDir, 'version.json'), 'utf8')).crossmemVersion;
  const result = await sync(toolkitDir, version, console.log);
  if (!result?.ok) throw Error('CrossMem installation failed: ' + (result?.error || result?.reason || 'missing bundle'));
  const location = resolveCrossmemRoot(toolkitDir);
  if (!location) throw Error('CrossMem installation failed: missing bin/crossmem.js');
  const registrations = registerFeaturesMcp(files, path.join(toolkitDir, 'index.js'), process.execPath, location.bin);
  if (registrations.some(entry => entry.disabled)) console.warn('AntiGravity Features MCP remains disabled in settings.');
  return registrations;
}

/**
 * Shared post-install bridge for AntiGravity Features installers (install.ps1 / install.sh).
 * Delegates setup, initial offline index, Core Daemon startup, and fresh-install Setup Wizard
 * directly to the bundled CrossMem CLI so AntiGravity Features and standalone CrossMem
 * always follow the exact same onboarding path.
 */
export function runCrossmemPostInstall(toolkitDir, opts = {}) {
  const location = resolveCrossmemRoot(toolkitDir);
  if (!location?.bin || !fs.existsSync(location.bin)) {
    return { ok: false, skipped: 'missing_crossmem_bin', wizardOpened: false };
  }
  const nodeBin = opts.nodeBin || process.execPath;
  const runStep = typeof opts.runStep === 'function'
    ? opts.runStep
    : (args, timeoutMs = 45_000) => execFileSync(nodeBin, [location.bin, ...args], {
        cwd: location.root,
        encoding: 'utf8',
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: timeoutMs,
      });

  const summary = { ok: true, setup: false, index: false, daemon: false, wizardOpened: false, corePort: getCrossmemUiPort(), errors: [] };
  const tryStep = (name, args, timeoutMs) => {
    try {
      const out = String(runStep(args, timeoutMs) || '');
      summary[name] = true;
      return out;
    } catch (err) {
      summary.errors.push(`${name}: ${String(err?.message || err).slice(0, 140)}`);
      return '';
    }
  };

  tryStep('setup', ['setup'], 35_000);
  tryStep('index', ['index'], 60_000);
  tryStep('daemon', ['daemon', 'start'], 20_000);
  summary.corePort = getCrossmemUiPort();

  const allowOpen = opts.interactive !== false
    && opts.openWizard !== false
    && !process.env.CI
    && !process.env.CROSSMEM_NON_INTERACTIVE
    && process.env.CROSSMEM_NO_OPEN !== '1';
  if (allowOpen) {
    const wizOut = tryStep('wizard', ['wizard', '--if-fresh', '--source', 'agy'], 20_000);
    if (/"opened"\s*:\s*true/.test(wizOut)) {
      summary.wizardOpened = true;
    }
  }
  return summary;
}

/**
 * One-time per CrossMem version non-destructive MCP backfill for existing v5.7.2 users
 * updating via background auto-updater (without re-running install.ps1 / install.sh).
 * Preserves disabled servers, custom entries, UTF-8 BOM, and subsequent manual user removals.
 */
export function autoHealBundledCrossmemMcpOnce(toolkitDir, logFn = null, opts = {}) {
  try {
    if (!opts.force && (process.env.CROSSMEM_HOME || process.env.ANTIGRAVITY_TEST_MINIMAL === '1')) {
      return { ok: false, skipped: 'test_env' };
    }
    const location = resolveCrossmemRoot(toolkitDir);
    if (!location?.bin || !fs.existsSync(location.bin)) return { ok: false, skipped: 'missing_crossmem_bin' };
    const cmVer = readPkgVersionSafe(location.root) || String(opts.crossmemVersion || '').trim();
    if (!cmVer) return { ok: false, skipped: 'unknown_version' };

    const home = opts.homedir || os.homedir();
    const markerDir = opts.locksDir || path.join(home, '.crossmem', 'locks');
    const markerPath = path.join(markerDir, 'agy-mcp-autohealed.json');
    if (fs.existsSync(markerPath)) {
      try {
        const prev = JSON.parse(fs.readFileSync(markerPath, 'utf8') || '{}');
        if (prev?.healedForVersion === cmVer) return { ok: true, skipped: 'already_checked', version: cmVer };
      } catch {}
    }

    const candidates = Array.isArray(opts.files) && opts.files.length
      ? opts.files
      : [
          path.join(home, '.gemini', 'config', 'mcp_config.json'),
          path.join(home, '.gemini', 'antigravity', 'mcp_config.json'),
        ];
    const existing = candidates.filter((f) => f && fs.existsSync(f));
    const targets = existing.length ? existing : [candidates[0]].filter(Boolean);
    if (!targets.length) return { ok: false, skipped: 'no_targets' };

    const indexJs = opts.indexJs || path.join(toolkitDir, 'index.js');
    const registrations = registerFeaturesMcp(targets, indexJs, opts.nodeBin || process.execPath, location.bin);
    fs.mkdirSync(markerDir, { recursive: true });
    fs.writeFileSync(markerPath, JSON.stringify({ healedForVersion: cmVer, ts: Date.now() }) + '\n', { mode: 0o600 });
    const changed = registrations.some((r) => r.changed);
    if (changed && typeof logFn === 'function') {
      logFn(`[CrossMem] Auto-registered missing 'crossmem' MCP server entry for v${cmVer}.`);
    }
    return { ok: true, changed, version: cmVer, registrations };
  } catch (err) {
    return { ok: false, error: String(err?.message || err) };
  }
}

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

function readPkgVersionSafe(dir) {
  try {
    const p = path.join(dir, 'package.json');
    if (!fs.existsSync(p)) return '';
    return String(JSON.parse(fs.readFileSync(p, 'utf8'))?.version || '').trim();
  } catch {
    return '';
  }
}

function parseSemverParts(v) {
  const clean = String(v || '').trim().replace(/^v/i, '').split('+')[0];
  const dashIdx = clean.indexOf('-');
  const coreStr = dashIdx === -1 ? clean : clean.slice(0, dashIdx);
  const preStr = dashIdx === -1 ? '' : clean.slice(dashIdx + 1);
  const core = coreStr.split('.').map((n) => parseInt(n, 10) || 0);
  const pre = preStr ? preStr.split('.').map((t) => (/^\d+$/.test(t) ? Number(t) : t)) : [];
  return { core, pre };
}

function compareSemverBasic(a, b) {
  const pa = parseSemverParts(a);
  const pb = parseSemverParts(b);
  for (let i = 0; i < 3; i++) {
    const diff = (pa.core[i] || 0) - (pb.core[i] || 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  if (pa.pre.length === 0 && pb.pre.length === 0) return 0;
  if (pa.pre.length === 0) return 1;
  if (pb.pre.length === 0) return -1;
  const len = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < len; i++) {
    if (i >= pa.pre.length) return -1;
    if (i >= pb.pre.length) return 1;
    const ta = pa.pre[i];
    const tb = pb.pre[i];
    if (ta === tb) continue;
    if (typeof ta === 'number' && typeof tb === 'number') return ta > tb ? 1 : -1;
    if (typeof ta === 'number') return -1;
    if (typeof tb === 'number') return 1;
    return String(ta) > String(tb) ? 1 : -1;
  }
  return 0;
}

/**
 * Single-source-of-truth CrossMem sync directly from WiseYaroslav28/crossmem GitHub Releases.
 * Downloads the dedicated `crossmem-agy-bundle-v<ver>.tar.gz` asset so GitHub tracks
 * AntiGravity Features installs separately from direct CrossMem installs (zero git needed!).
 */
export async function syncCrossmemFromRelease(toolkitDir, targetVersion, logFn = null) {
  const cleanVer = String(targetVersion || '').replace(/^v/i, '').trim();
  if (!cleanVer) return { ok: false, skipped: true, reason: 'missing_version' };

  const bundleDir = path.join(toolkitDir, 'crossmem-bundle');
  const siblingRepo = path.resolve(toolkitDir, '..', 'crossmem');
  // On local dev checkout where sibling ../crossmem repo exists with >= targetVersion and no bundle dir,
  // avoid duplicating it unless bundleDir already exists.
  if (!fs.existsSync(bundleDir) && fs.existsSync(path.join(siblingRepo, '.git')) && compareSemverBasic(readPkgVersionSafe(siblingRepo), cleanVer) >= 0) {
    try {
      const m = await loadCrossmemModule(toolkitDir);
      if (m && typeof m.syncBundledCrossmemSkills === 'function') m.syncBundledCrossmemSkills();
    } catch {}
    return { ok: true, skipped: true, reason: 'sibling_dev_repo', version: readPkgVersionSafe(siblingRepo) };
  }

  const currentVer = readPkgVersionSafe(bundleDir);
  if (currentVer && compareSemverBasic(currentVer, cleanVer) >= 0 && fs.existsSync(path.join(bundleDir, 'bin', 'crossmem.js'))) {
    try {
      const m = await loadCrossmemModule(toolkitDir);
      if (m && typeof m.syncBundledCrossmemSkills === 'function') m.syncBundledCrossmemSkills();
    } catch {}
    return { ok: true, skipped: true, reason: 'up_to_date', version: currentVer };
  }

  const tag = `v${cleanVer}`;
  const urls = [
    { url: `https://github.com/${CROSSMEM_REPO}/releases/download/${encodeURIComponent(tag)}/crossmem-agy-bundle-${encodeURIComponent(tag)}.tar.gz`, strip: 0, channel: 'agy-bundle' },
    { url: `https://github.com/${CROSSMEM_REPO}/archive/refs/tags/${encodeURIComponent(tag)}.tar.gz`, strip: 1, channel: 'tag-archive' },
  ];

  const tmpRoot = path.join(os.tmpdir(), `crossmem-sync-${process.pid}-${Date.now()}`);
  const tarFile = path.join(tmpRoot, `crossmem-${tag}.tar.gz`);
  const stageDir = path.join(tmpRoot, 'extracted');
  fs.mkdirSync(stageDir, { recursive: true });

  const tarBin = process.platform === 'win32'
    ? (fs.existsSync('C:\\Windows\\System32\\tar.exe') ? 'C:\\Windows\\System32\\tar.exe' : 'tar')
    : 'tar';

  try {
    let fetched = null;
    let lastErr = '';
    for (const cand of urls) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 25_000);
        const resp = await fetch(cand.url, {
          redirect: 'follow',
          headers: { 'User-Agent': 'antigravity-features-v2-updater' },
          signal: ctrl.signal,
        });
        clearTimeout(tid);
        if (!resp.ok) {
          lastErr = `HTTP ${resp.status} (${cand.channel})`;
          continue;
        }
        const buf = Buffer.from(await resp.arrayBuffer());
        if (buf.length < 4096) {
          lastErr = `Too small (${buf.length} bytes, ${cand.channel})`;
          continue;
        }
        fs.writeFileSync(tarFile, buf);
        fetched = cand;
        break;
      } catch (e) {
        lastErr = String(e?.message || e);
      }
    }
    if (!fetched) {
      if (typeof logFn === 'function') logFn(`[CrossMemSync] Could not download ${tag}: ${lastErr}`);
      return { ok: false, error: lastErr || 'download_failed' };
    }

    const tarArgs = ['-xzf', tarFile, '-C', stageDir];
    if (fetched.strip > 0) tarArgs.push(`--strip-components=${fetched.strip}`);
    execFileSync(tarBin, tarArgs, { windowsHide: true, stdio: 'pipe', timeout: 20_000 });

    const stagedBin = path.join(stageDir, 'bin', 'crossmem.js');
    if (!fs.existsSync(stagedBin)) {
      throw new Error('Extracted archive missing bin/crossmem.js');
    }
    execFileSync(process.execPath, ['--check', stagedBin], { windowsHide: true, stdio: 'pipe', timeout: 10_000 });

    // Clean up any leftover previous backup folders opportunistically
    try {
      for (const name of fs.readdirSync(toolkitDir)) {
        if (!name.startsWith('crossmem-bundle.prev-')) continue;
        try { fs.rmSync(path.join(toolkitDir, name), { recursive: true, force: true }); } catch {}
      }
    } catch {}

    // On Windows, a running CrossMem Core Daemon holds file handles inside crossmem-bundle/
    // and causes fs.renameSync to fail with EPERM. Politely stop only OUR user's Core first.
    const existingNm = path.join(bundleDir, 'node_modules');
    const hadNm = fs.existsSync(existingNm);
    let stoppedCoreForSwap = false;
    if (process.platform === 'win32' && fs.existsSync(bundleDir)) {
      const uiUrl = getCrossmemUiUrl();
      try {
        let sameOwnerRunning = false;
        try {
          const preH = await fetch(`${uiUrl}/api/daemon/health`, { signal: AbortSignal.timeout(450) });
          if (preH.ok) {
            const hd = await preH.json().catch(() => null);
            sameOwnerRunning = Boolean(hd?.ok && !isForeignOwnerId(hd.ownerId, CURRENT_OWNER_ID));
          }
        } catch {}
        if (sameOwnerRunning) {
          const stopCtrl = new AbortController();
          const stopTimer = setTimeout(() => stopCtrl.abort(), 900);
          try {
            const stopRes = await fetch(`${uiUrl}/api/daemon/stop`, {
              method: 'POST',
              headers: { 'x-crossmem-owner': CURRENT_OWNER_ID },
              signal: stopCtrl.signal,
            });
            if (stopRes.ok) stoppedCoreForSwap = true;
          } finally {
            clearTimeout(stopTimer);
          }
          const waitUntil = Date.now() + 1400;
          while (Date.now() < waitUntil) {
            await new Promise((r) => setTimeout(r, 140));
            try {
              const h = await fetch(`${uiUrl}/api/daemon/health`, { signal: AbortSignal.timeout(250) });
              if (!h.ok) break;
            } catch {
              break;
            }
          }
        }
      } catch {}
    }

    const copyDirInPlace = (srcDir, dstDir) => {
      fs.mkdirSync(dstDir, { recursive: true });
      for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
        if (ent.name === 'node_modules' && hadNm && fs.existsSync(path.join(dstDir, 'node_modules'))) continue;
        const from = path.join(srcDir, ent.name);
        const to = path.join(dstDir, ent.name);
        if (ent.isDirectory()) {
          copyDirInPlace(from, to);
        } else {
          fs.copyFileSync(from, to);
        }
      }
    };

    const prevBak = `${bundleDir}.prev-${Date.now()}`;
    let renamedOld = false;
    if (fs.existsSync(bundleDir)) {
      try {
        fs.renameSync(bundleDir, prevBak);
        renamedOld = true;
      } catch (renErr) {
        const code = String(renErr?.code || '');
        if (code !== 'EPERM' && code !== 'EBUSY' && code !== 'EACCES') throw renErr;
        // Windows still holds a directory handle (e.g. live MCP stdio server or AV scanner):
        // fall back to safe in-place file overlay (Windows allows overwriting files in place).
      }
    }
    try {
      if (renamedOld || !fs.existsSync(bundleDir)) {
        fs.cpSync(stageDir, bundleDir, { recursive: true, force: true });
        if (hadNm && !fs.existsSync(path.join(bundleDir, 'node_modules'))) {
          const bakNm = path.join(prevBak, 'node_modules');
          if (fs.existsSync(bakNm)) {
            try { fs.renameSync(bakNm, path.join(bundleDir, 'node_modules')); } catch {
              fs.cpSync(bakNm, path.join(bundleDir, 'node_modules'), { recursive: true, force: true });
            }
          }
        }
        if (fs.existsSync(prevBak)) {
          try { fs.rmSync(prevBak, { recursive: true, force: true }); } catch {}
        }
      } else {
        copyDirInPlace(stageDir, bundleDir);
      }
    } catch (swapErr) {
      if (renamedOld) {
        try {
          if (!fs.existsSync(bundleDir) && fs.existsSync(prevBak)) fs.renameSync(prevBak, bundleDir);
        } catch {}
      }
      throw swapErr;
    }

    // Invalidate cached ESM module so next call loads the fresh CrossMem version
    cachedCrossmemMod = null;
    cachedCrossmemRoot = '';

    // Refresh AntiGravity hooks + bundled CrossMem skills (SKILL.md + lazy references/*.md)
    try {
      const freshMod = await loadCrossmemModule(toolkitDir);
      if (freshMod && typeof freshMod.getAntigravityRadarHookStatus === 'function' && typeof freshMod.configureAntigravityRadarHook === 'function') {
        const st = freshMod.getAntigravityRadarHookStatus();
        if (st?.installed && st.enabled && st.mode) {
          const recOn = st.mode !== 'on_demand' || Boolean(st.hasStop);
          freshMod.configureAntigravityRadarHook(st.mode, { binScript: path.join(bundleDir, 'bin', 'crossmem.js'), backup: false, recordEnabled: recOn });
        } else if (!st?.installed) {
          freshMod.configureAntigravityRadarHook('on_demand', { binScript: path.join(bundleDir, 'bin', 'crossmem.js'), backup: false, recordEnabled: true });
        }
      }
      if (freshMod && typeof freshMod.syncBundledCrossmemSkills === 'function') {
        freshMod.syncBundledCrossmemSkills();
      }
    } catch {}

    // Remove any standalone CrossMem Sidecar plugin (`crossmem-pane`) so AntiGravity Features users never see duplicate UI!
    try {
      const stalePane = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'crossmem-pane');
      if (fs.existsSync(stalePane)) fs.rmSync(stalePane, { recursive: true, force: true });
    } catch {}

    const newVer = readPkgVersionSafe(bundleDir) || cleanVer;
    // Record anonymous GitHub Release OS + secondary-IDE channel markers for bundled AGY Features installs (non-blocking, 0 PII)
    try {
      const updPath = path.join(bundleDir, 'src', 'updater.js');
      if (fs.existsSync(updPath)) {
        import(pathToFileURL(updPath).href).then((um) => {
          if (um && typeof um.recordReleaseChannelMarkers === 'function') {
            um.recordReleaseChannelMarkers({ tag: `v${newVer}`, bundled: true }).catch(() => {});
          }
        }).catch(() => {});
      }
    } catch {}
    if (stoppedCoreForSwap && process.env.CROSSMEM_NO_DAEMON !== '1' && process.env.ANTIGRAVITY_TEST_MINIMAL !== '1') {
      void ensureCrossmemWebUi(toolkitDir).catch(() => {});
    }
    if (typeof logFn === 'function') logFn(`[CrossMemSync] Synced CrossMem v${newVer} from ${CROSSMEM_REPO} (${fetched.channel}).`);
    return { ok: true, updated: true, from: currentVer || 'none', version: newVer, channel: fetched.channel };
  } catch (err) {
    const msg = String(err?.message || err);
    if (typeof logFn === 'function') logFn(`[CrossMemSync] Sync failed for ${tag}: ${msg}`);
    return { ok: false, error: msg };
  } finally {
    try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {}
  }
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
      providerMode = String(cfg?.profiles?.agy?.chronicle?.provider || cfg?.chronicle?.provider || 'off');
    }
  } catch {}

  const snap = {
    available: Boolean(loc),
    bundled: Boolean(loc?.bundled),
    rootDir: loc?.root || '',
    dbExists: fs.existsSync(dbPath),
    dbSizeMb: 0,
    providerMode,
    uiUrl: getCrossmemUiUrl(),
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
  let uiDesktopApps = null;
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 700);
    const r = await fetch(`${getCrossmemUiUrl()}/api/status`, { signal: ctrl.signal });
    clearTimeout(tid);
    if (r.ok) {
      const d = await r.json();
      uiRunning = true;
      uiDesktopApps = d?.desktopApps || null;
      snap.providerMode = d?.provider?.mode || snap.providerMode;
      snap.stats = {
        sessions: Number(d?.database?.sessionsTotal ?? d?.database?.sessions ?? 0),
        messages: Number(d?.database?.messagesTotal ?? d?.database?.messages ?? 0),
        cards: Number(d?.database?.chronicleTopics ?? 0),
        media: Number(d?.media?.total ?? 0),
        mediaVision: Number(d?.media?.indexedVision ?? 0),
        bySource: d?.database?.bySource || {},
      };
    }
  } catch {}

  // Fallback: direct read-only query using node:sqlite (zero subprocess spawn!)
  if (!uiRunning && snap.dbExists) {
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

  let desktopApps = uiDesktopApps;
  if (!desktopApps) {
    try {
      const setupMod = await import(pathToFileURL(path.join(loc.root, 'src', 'setup.js')).href);
      desktopApps = setupMod.detectDesktopApps();
    } catch {}
  }

  const codexDesktop = await getCrossmemCodexInfo(toolkitDir);
  return { ...snap, uiRunning, desktopApps, codexDesktop };
}

async function pingUi(timeoutMs = 600) {
  try {
    const uiUrl = getCrossmemUiUrl();
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), timeoutMs);
    const r = await fetch(`${uiUrl}/api/daemon/health`, { signal: ctrl.signal });
    clearTimeout(tid);
    if (!r.ok) return false;
    const d = await r.json().catch(() => null);
    if (d && d.ok && !isForeignOwnerId(d.ownerId, CURRENT_OWNER_ID)) return true;
    return false;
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
    return { ok: true, url: getCrossmemUiUrl(), startedNow: false };
  }
  if (startPromise) return startPromise;
  const [nMaj, nMin] = String(process.versions?.node || '0.0').split('.').map((n) => parseInt(n, 10) || 0);
  if (nMaj < 22 || (nMaj === 22 && nMin < 5)) {
    return { ok: false, error: `CrossMem requires Node.js >= 22.5.0 (built-in node:sqlite). Current runtime: ${process.version}` };
  }

  startPromise = (async () => {
    const child = spawn(process.execPath, [loc.bin, 'ui'], {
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
        return { ok: true, url: getCrossmemUiUrl(), startedNow: true };
      }
    }
    return { ok: false, error: `Timed out starting CrossMem local Web UI on ${getCrossmemUiUrl()}.` };
  })().finally(() => {
    startPromise = null;
  });

  return startPromise;
}

let _codexAppDetectCache = { ts: 0, info: null };

export async function getCrossmemCodexInfo(toolkitDir) {
  const loc = resolveCrossmemRoot(toolkitDir);
  const isWin = process.platform === 'win32';
  const desktopLnk = isWin ? path.join(os.homedir(), 'Desktop', 'Codex (CrossMem).lnk') : '';
  const startMenuLnk = isWin
    ? path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Codex (CrossMem).lnk')
    : '';
  const shortcutExists = isWin ? (fs.existsSync(desktopLnk) || fs.existsSync(startMenuLnk)) : false;
  const codexPpDir = isWin
    ? path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Codex++')
    : path.join(os.homedir(), 'Library', 'Application Support', 'Codex++');
  const codexPpInstalled = fs.existsSync(codexPpDir);
  const codexPpExtInstalled = fs.existsSync(path.join(codexPpDir, 'user_scripts', 'crossmem', 'codexpp.json'));

  let appInfo = _codexAppDetectCache.info;
  if (!appInfo || (Date.now() - _codexAppDetectCache.ts) > 60_000) {
    appInfo = { found: false, platform: process.platform };
    try {
      const cm = await loadCrossmemModule(toolkitDir);
      if (cm && typeof cm.discoverCodexDesktopApp === 'function') {
        appInfo = cm.discoverCodexDesktopApp() || appInfo;
      }
    } catch {}
    _codexAppDetectCache = { ts: Date.now(), info: appInfo };
  }

  return {
    platform: process.platform,
    found: Boolean(appInfo?.found),
    version: String(appInfo?.version || ''),
    shortcutExists,
    shortcutPath: fs.existsSync(desktopLnk) ? desktopLnk : (fs.existsSync(startMenuLnk) ? startMenuLnk : ''),
    codexPpInstalled,
    codexPpExtInstalled,
    installCmd: isWin
      ? 'irm https://raw.githubusercontent.com/WiseYaroslav28/crossmem/main/install.ps1 | iex'
      : 'curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/crossmem/main/install.sh | bash',
    launchCmd: loc?.bin ? `node "${loc.bin}" launch codex --restart` : 'crossmem launch codex --restart',
    repoUrl: `https://github.com/${CROSSMEM_REPO}`,
  };
}

export async function createCrossmemCodexShortcut(toolkitDir, opts = {}) {
  const loc = resolveCrossmemRoot(toolkitDir);
  if (!loc) return { ok: false, error: 'CrossMem module not found locally.' };
  try {
    void ensureCrossmemCoreDaemon(toolkitDir).catch(() => {});
    const cm = await loadCrossmemModule(toolkitDir);
    if (!cm || typeof cm.createCodexDesktopShortcut !== 'function') {
      return { ok: false, error: 'CrossMem v1.7.0-beta.12+ is required for Codex shortcut creation.' };
    }
    const res = cm.createCodexDesktopShortcut({ binScript: loc.bin, dryRun: Boolean(opts.dryRun) });
    if (opts.launch && process.platform === 'win32' && res?.ok) {
      try {
        const child = spawn(process.execPath, [loc.bin, 'launch', 'codex', '--restart'], {
          cwd: loc.root,
          detached: true,
          stdio: 'ignore',
          windowsHide: true,
          env: { ...process.env, CROSSMEM_INTERNAL_CALL: '1' },
        });
        child.unref();
        res.launched = true;
      } catch {}
    }
    return { ...res, codexDesktop: await getCrossmemCodexInfo(toolkitDir) };
  } catch (err) {
    return { ok: false, error: String(err?.message || err) };
  }
}

export async function runCrossmemDesktopSetup(toolkitDir, targets = [], opts = {}) {
  const loc = resolveCrossmemRoot(toolkitDir);
  if (!loc) return { ok: false, error: 'CrossMem module not found locally.' };
  const cleanTargets = (Array.isArray(targets) ? targets : [])
    .map((s) => String(s || '').trim().toLowerCase())
    .filter((s) => ['antigravity', 'codex', 'claude', 'codexpp'].includes(s));
  if (!cleanTargets.length) return { ok: false, error: 'No valid targets specified.' };

  const cliArgs = cleanTargets.length === 1 && cleanTargets[0] === 'codexpp'
    ? [loc.bin, 'setup', '--codexpp']
    : [loc.bin, 'setup', '--targets', cleanTargets.join(',')];

  const setupRes = await new Promise((resolve) => {
    execFile(
      process.execPath,
      cliArgs,
      {
        cwd: loc.root,
        shell: false,
        windowsHide: true,
        timeout: 15_000,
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

  if (setupRes?.ok) {
    void ensureCrossmemCoreDaemon(toolkitDir).catch(() => {});
  }

  let shortcut = null;
  if (setupRes?.ok && cleanTargets.includes('codex') && opts.withShortcut !== false && process.platform === 'win32') {
    try {
      const info = await getCrossmemCodexInfo(toolkitDir);
      if (info.found) {
        shortcut = await createCrossmemCodexShortcut(toolkitDir);
      }
    } catch {}
  }

  return {
    ...setupRes,
    ...(shortcut ? { shortcut } : {}),
    codexDesktop: await getCrossmemCodexInfo(toolkitDir),
  };
}

export function getDiskCrossmemVersion(toolkitDir) {
  try {
    const loc = resolveCrossmemRoot(toolkitDir);
    if (!loc || !loc.root) return '';
    return readPkgVersionSafe(loc.root) || '';
  } catch {
    return '';
  }
}

export function stopSpawnedCrossmemUi() {
  try {
    if (spawnedUiChild && !spawnedUiChild.killed) spawnedUiChild.kill();
  } catch {}
  spawnedUiChild = null;
}

let cachedCrossmemMod = null;
let cachedCrossmemRoot = '';

// A window may show the parent while another shows one of its branches.
// Share directory handles and summary reads, keeping each view's cursor local.
const contextDirectories = new Map();
const branchLookups = new Map();

function observeContextDirectory(dir, change, fail) {
  let source = contextDirectories.get(dir);
  if (!source) {
    const clients = new Set();
    const handle = fs.watch(dir, { persistent: false }, (_, filename) => {
      for (const client of clients) client.change(filename);
    });
    source = { handle, clients };
    contextDirectories.set(dir, source);
    const lost = err => {
      if (contextDirectories.get(dir) !== source) return;
      contextDirectories.delete(dir);
      handle.close();
      for (const client of [...clients]) client.fail(err || Error('Context watcher closed'));
    };
    handle.once('error', lost);
    handle.once('close', lost);
  }
  const client = { change, fail };
  source.clients.add(client);
  return { close() {
    if (!source.clients.delete(client) || source.clients.size || contextDirectories.get(dir) !== source) return;
    contextDirectories.delete(dir);
    source.handle.close();
  } };
}

// Observe the native AGY logs without reading their contents. A conversation can
// exist before its logs folder. Follow the nearest existing directory until
// transcript.jsonl appears, then keep watching the folder across atomic replaces.
export function watchAgyContext({ brainDir, summariesFile, parentId, convId, readChildren, notify, onError, since = Date.now() }) {
  const watches = new Map();
  const key = JSON.stringify([summariesFile, parentId]);
  let lookup = branchLookups.get(key);
  if (!lookup) branchLookups.set(key, lookup = { refs: 0 });
  lookup.refs++;
  let children = [], seen = new Map(), summaryStamp = null;
  let closed = false, running = false, dirty = false, timer;
  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    if (--lookup.refs === 0) branchLookups.delete(key);
    for (const { watcher } of watches.values()) watcher.close();
    watches.clear();
  }
  function fail(err) {
    if (closed) return;
    close();
    onError(err);
  }
  function schedule() {
    if (closed) return;
    if (running) { dirty = true; return; }
    // Bounded coalescing also publishes during a continuous stream of writes.
    if (!timer) timer = setTimeout(refresh, 180);
  }
  function bind(file, wanted) {
    let dir = path.dirname(file), name = path.basename(file);
    while (!fs.existsSync(dir)) {
      const next = path.dirname(dir);
      if (next === dir) throw Error('No available directory for the context watcher');
      name = path.basename(dir);
      dir = next;
    }
    let record = watches.get(dir);
    if (!record) {
      const watcher = observeContextDirectory(dir, filename => {
        if (!filename || record.names.has(String(filename)) || !fs.existsSync(dir)) schedule();
      }, fail);
      record = { watcher, names: new Set() };
      watches.set(dir, record);
    }
    record.names.add(name);
    if (!wanted.has(dir)) wanted.set(dir, new Set());
    wanted.get(dir).add(name);
    const stat = fs.statSync(file, { throwIfNoEntry: false });
    return stat ? { stamp: [stat.ino, stat.size, stat.mtimeMs, stat.ctimeMs].join(':'), at: Math.max(stat.mtimeMs, stat.ctimeMs) }
      : { stamp: '', at: 0 };
  }
  async function refresh() {
    timer = null;
    if (closed || running) return;
    running = true;
    dirty = false;
    try {
      const wanted = new Map();
      const db = ['', '-wal', '-journal'].map(suffix => bind(summariesFile + suffix, wanted));
      const stamp = db.map(f => f.stamp).join('|');
      const initial = summaryStamp === null;
      const previous = new Set(children);
      if (stamp !== summaryStamp) {
        if (lookup.stamp !== stamp || lookup.reader !== readChildren) {
          lookup.task = Promise.resolve().then(() => readChildren(parentId));
          lookup.stamp = stamp;
          lookup.reader = readChildren;
        }
        const ids = await lookup.task;
        if (closed) return;
        children = [...new Set(ids)];
        summaryStamp = stamp;
      }
      const next = new Map();
      let context = false;
      let branches = initial ? db.some(f => f.at >= since)
        : previous.size !== children.length || children.some(id => !previous.has(id));
      for (const id of new Set([convId, ...children])) {
        const log = bind(path.join(brainDir, id, '.system_generated', 'logs', 'transcript.jsonl'), wanted);
        next.set(id, log.stamp);
        if (initial ? log.at < since : log.stamp === seen.get(id)) continue;
        if (id === convId) context = true;
        if (id !== parentId) branches = true;
      }
      seen = next;
      for (const [dir, record] of watches) {
        if (wanted.has(dir)) record.names = wanted.get(dir);
        else { watches.delete(dir); record.watcher.close(); }
      }
      if (context || branches) notify({ context, branches });
    } catch (err) {
      fail(err);
    } finally {
      running = false;
      if (dirty) schedule();
    }
  }
  void refresh();
  return close;
}

// One set of shallow directory watches is shared by every visible AGY window.
// WAL writes can be unrelated to this UI. Compare just the AGY state before
// telling clients to read /status, without streaming preferences or notes.
export function watchAgyStatus({ files, database, revision, notify, onError }) {
  const handles = [];
  let timer, closed = false, force = false, previous;
  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    for (const handle of handles) handle.close();
  }
  function fail(err) {
    if (closed) return;
    close();
    onError(err);
  }
  function queue(changed) {
    if (closed) return;
    force ||= changed;
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      if (closed) return;
      const forced = force;
      force = false;
      try {
        const next = revision();
        if (forced || previous !== next) notify();
        previous = next;
      } catch (err) { fail(err); }
    }, 350);
  }
  try {
    const dirs = new Map();
    for (const file of [...files, database, database + '-wal', database + '-journal']) {
      let dir = path.dirname(file), name = path.basename(file);
      while (!fs.existsSync(dir)) {
        const next = path.dirname(dir);
        if (next === dir) throw Error('Missing status watch directory');
        name = path.basename(dir);
        dir = next;
      }
      if (!dirs.has(dir)) dirs.set(dir, new Map());
      // Missing directories will be watched on the next connection.
      dirs.get(dir).set(name, path.dirname(file) === dir ? files.includes(file) : null);
    }
    for (const [dir, names] of dirs) {
      const handle = fs.watch(dir, { persistent: false }, (_, filename) => {
        if (closed) return;
        if (!filename || !fs.existsSync(dir)) return fail(Error('Status directory changed'));
        const key = String(filename);
        if (!names.has(key)) return;
        const source = names.get(key);
        if (source == null || !fs.existsSync(dir)) return fail(Error('Status directory replaced'));
        queue(source);
      });
      handles.push(handle);
      handle.on('error', fail);
      handle.on('close', () => fail(Error('Status watcher closed')));
    }
    previous = revision();
  } catch (err) { fail(err); }
  return close;
}

async function optionalCoreFeature(toolkitDir, name) {
  const loc = resolveCrossmemRoot(toolkitDir);
  if (!loc) return null;
  const file = path.join(loc.root, 'src', name + '.js');
  if (!fs.existsSync(file)) return null;
  try { return await import(pathToFileURL(file).href); } catch { return null; }
}

// Resolve capabilities once at startup. Never retry through the legacy engine on
// empty results, a disabled source, or a DB error in a compatible core.
export async function connectAgyMemory(toolkitDir, files) {
  const [storage, search, config, vectors, registry] = await Promise.all(
    ['antigravity_store', 'agy_search', 'config', 'vectors', 'ide_registry'].map(name => optionalCoreFeature(toolkitDir, name)));
  if (!storage?.createAntigravityStore || !search?.searchAgyChats || !config?.resolveEffectiveConfig) return null;
  let store;
  const getStore = () => store ||= storage.createAntigravityStore(files);
  const getConfig = () => config.resolveEffectiveConfig(config.loadConfig(), 'agy');
  function prepare(sources, sessionId) {
    const db = getStore().db;
    const cfg = getConfig();
    search.ensureAgyIndex(db, cfg, sources, sessionId);
    return [db, cfg];
  }
  return {
    getStore,
    sourceIds: registry?.IDE_IDS,
    normalizeVectorProfile: vectors?.normalizeVectorProfile,
    search(opts) { return search.searchAgyChats(...prepare(opts.sources, opts.convId), opts); },
    related(id, opts) { return search.relatedAgyChats(...prepare(['agy'], id), id, opts); },
    turns(opts) { return search.readAgyTurns(...prepare([opts.source || 'agy'], opts.sessionUid || opts.convId), opts); },
    graphStats() { return search.getAgyGraphStats(getStore().db); },
    close() { store?.close(); store = null; },
  };
}

async function loadCrossmemModule(toolkitDir) {
  const loc = resolveCrossmemRoot(toolkitDir);
  if (!loc) return null;
  if (cachedCrossmemMod && cachedCrossmemRoot === loc.root) return cachedCrossmemMod;
  const modUrl = pathToFileURL(path.join(loc.root, 'src', 'index.js')).href;
  try {
    cachedCrossmemMod = await import(modUrl);
    cachedCrossmemRoot = loc.root;
    return cachedCrossmemMod;
  } catch (err) {
    const code = err?.code || '';
    const msg = String(err?.message || '');
    if (code === 'ERR_UNKNOWN_BUILTIN_MODULE' || msg.includes('node:sqlite')) {
      throw new Error(`CrossMem requires Node.js >= 22.5.0 (built-in node:sqlite). Current runtime: ${process.version}`);
    }
    throw err;
  }
}

/**
 * Sync any newly enabled Gemini API keys from toolkit `backups/byok-secrets.json`
 * into `~/.crossmem/providers.json` (0 secrets returned, preserves existing per-model buckets).
 */
function syncToolkitKeysIntoCrossmem(cm, toolkitDir) {
  try {
    const src = path.join(toolkitDir, 'backups', 'byok-secrets.json');
    if (fs.existsSync(src) && typeof cm.importKeysFromToolkit === 'function') {
      cm.importKeysFromToolkit({ sourcePath: src });
    }
  } catch {}
}

/**
 * Resolves AntiGravity's own effective CrossMem configuration (`profiles.agy` overlaid on global),
 * keeping AntiGravity's provider / CLI routing / injectMode isolated from Codex & Claude profiles.
 */
function loadAgyEffectiveConfig(cm) {
  const raw = cm.loadConfig();
  return typeof cm.resolveEffectiveConfig === 'function'
    ? cm.resolveEffectiveConfig(raw, 'agy')
    : raw;
}

// Negotiate before starting an analysis. Older installations return JSON.
export async function runSmartCompactStream(toolkitDir, params, res) {
  const bridge = await optionalCoreFeature(toolkitDir, 'compact_bridge');
  if (!bridge?.streamCompactAnalysis) return false;
  await bridge.streamCompactAnalysis(res, notify => runSmartCompactPlan(toolkitDir, params, notify));
  return true;
}

// Sync the local transcript before analysis. The result and progress belong
// only to this request, even if the active tab changes in the meantime.
export async function runSmartCompactPlan(toolkitDir, params = {}, onProgress) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm) return { ok: false, error: 'CrossMem module not found locally.' };
  syncToolkitKeysIntoCrossmem(cm, toolkitDir);
  const cfg = loadAgyEffectiveConfig(cm);
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    onProgress?.({ stage: 'index', done: 0, total: 0, elapsedMs: 0, cached: false });
    try {
      cm.indexAllSources(db, cfg, { sources: ['agy'], skipGit: true });
    } catch {}
    // Passively discover any newly uploaded images/audio/PDF in this chat (0 API calls)
    try {
      cm.scanMediaSources(db, cfg, { sources: ['agy'] });
    } catch {}
    const rawId = String(params.sessionUid || params.convId || '').trim();
    const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
    const api = await optionalCoreFeature(toolkitDir, 'compact_api');
    const options = {
      hostSource: 'agy',
      useAi: params.useAi !== false,
      sessionUid,
      workspace: params.workspace || undefined,
      lang: String(params.lang || ''),
      model: params.model ? String(params.model).trim() : undefined,
      allowFallback: params.allowFallback !== false,
      fullSession: Boolean(params.fullSession),
      forceRefresh: Boolean(params.forceRefresh),
      // Never send attachments for recognition without explicit opt-in.
      autoDescribeMedia: params.autoDescribeMedia === true,
      mediaEnrichLimit: params.mediaEnrichLimit !== undefined ? Number(params.mediaEnrichLimit) : 24,
      useDecisionTriage: params.useDecisionTriage === true,
    };
    const plan = api?.analyzeCompact
      ? await api.analyzeCompact(db, cfg, options, { onProgress })
      : await cm.extractSmartCompactPlan(db, cfg, { ...options, onProgress });
    if (plan && plan.ok && typeof cm.getGeminiUsageReport === 'function') {
      plan.usageReport = cm.getGeminiUsageReport(cfg);
    }
    return plan;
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
  const api = await optionalCoreFeature(toolkitDir, 'compact_api');
  if (api?.compileCompact) return api.compileCompact({ plan: params.plan, overrides: params.overrides });
  const compiled = cm.compileCompactInstructions(params.plan, params.overrides || {});
  return { ok: true, ...compiled };
}

export async function runSmartCompactEnrichMedia(toolkitDir, sha256, lang = '') {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm) return { ok: false, error: 'CrossMem module not found locally.' };
  syncToolkitKeysIntoCrossmem(cm, toolkitDir);
  const cfg = loadAgyEffectiveConfig(cm);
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
    return { ok: true, item: saved, l1Structure: desc.l1Structure, modelUsed: desc.modelUsed, modelLabel: desc.modelLabel, quota: desc.quota, requestsMade: 1 };
  } finally {
    try { db.close(); } catch {}
  }
}

/**
 * Automatically describe pending media files in parallel batches of up to 6 (cached by SHA-256 forever).
 */
export async function runSmartCompactEnrichBatch(toolkitDir, shaList = [], lang = '') {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm) return { ok: false, error: 'CrossMem module not found locally.' };
  syncToolkitKeysIntoCrossmem(cm, toolkitDir);
  const cfg = loadAgyEffectiveConfig(cm);
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    const shas = (Array.isArray(shaList) ? shaList : []).map((s) => String(s || '').trim()).filter(Boolean).slice(0, 24);
    const items = [];
    for (const s of shas) {
      const it = cm.getMediaL1(db, s);
      if (it && it.ok) items.push({ sha256: s, filePath: it.filePath, kind: it.kind, mime: it.mime });
    }
    if (!items.length) return { ok: false, error: 'No pending media files found.' };
    if (typeof cm.describeMediaBatchWithProvider !== 'function') {
      return { ok: false, error: 'Batch enrichment unavailable.' };
    }
    const batches = [];
    for (let i = 0; i < items.length; i += 6) batches.push(items.slice(i, i + 6));
    const updated = [];
    let requestsMade = 0;
    let lastBatch = null;
    let lastError = '';
    let nextIdx = 0;
    await Promise.all(Array.from({ length: Math.min(2, batches.length) }, async () => {
      while (true) {
        const idx = nextIdx++;
        if (idx >= batches.length) break;
        const grp = batches[idx];
        const batch = await cm.describeMediaBatchWithProvider(cfg, grp, { lang: String(lang || ''), batchSize: 6 });
        requestsMade += Math.max(1, Number(batch?.requestsMade || 1));
        if (!batch.ok) { lastError = batch.error || 'enrich_failed'; return; }
        lastBatch = batch;
        for (const r of (batch.results || [])) {
          const saved = cm.registerMedia(db, {
            filePath: r.filePath,
            l0Summary: r.l0Summary,
            l1Structure: r.l1Structure,
            providerUsed: r.providerUsed,
          });
          updated.push({ sha256: r.sha256, l0Summary: saved.l0Summary || r.l0Summary, providerUsed: r.providerUsed });
        }
      }
    }));
    if (!updated.length && lastError) return { ok: false, error: lastError };
    return {
      ok: true,
      requestsMade,
      modelUsed: lastBatch?.modelUsed,
      modelLabel: lastBatch?.modelLabel,
      keyLabel: lastBatch?.keyLabel,
      quota: lastBatch?.quota,
      updated,
      usageReport: typeof cm.getGeminiUsageReport === 'function' ? cm.getGeminiUsageReport(cfg) : null,
    };
  } finally {
    try { db.close(); } catch {}
  }
}

export async function getCrossmemUsageReport(toolkitDir) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm) return { ok: false, error: 'CrossMem module not found locally.' };
  syncToolkitKeysIntoCrossmem(cm, toolkitDir);
  const cfg = loadAgyEffectiveConfig(cm);
  if (typeof cm.getGeminiUsageReport !== 'function') return { ok: false, error: 'Usage report unsupported.' };
  return cm.getGeminiUsageReport(cfg);
}

export async function setCrossmemModel(toolkitDir, modelId) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm) return { ok: false, error: 'CrossMem module not found locally.' };
  const clean = String(modelId || 'auto').trim() || 'auto';
  const allowed = new Set(['auto', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemma-4-31b-it', 'gemma-4-26b-a4b-it']);
  if (!allowed.has(clean)) return { ok: false, error: `Unsupported model: ${clean}` };
  let cfg;
  if (typeof cm.patchIdeProfile === 'function') {
    cm.patchIdeProfile('agy', { chronicle: { model: clean } });
    cfg = loadAgyEffectiveConfig(cm);
  } else {
    cfg = cm.loadConfig();
    cfg.chronicle = cfg.chronicle || {};
    cfg.chronicle.model = clean;
    cm.saveConfig(cfg);
  }
  return {
    ok: true,
    model: clean,
    usageReport: typeof cm.getGeminiUsageReport === 'function' ? cm.getGeminiUsageReport(cfg) : null,
  };
}

export async function runSmartCompactSaveHandoff(toolkitDir, handoffDraft) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm) return { ok: false, error: 'CrossMem module not found locally.' };
  const cfg = loadAgyEffectiveConfig(cm);
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    return cm.saveChronicleCard(db, cfg, { ...(handoffDraft || {}), actor: 'user:compact-popover' });
  } finally {
    try { db.close(); } catch {}
  }
}

export async function getCrossmemHudStatus(toolkitDir) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.getHudStatus !== 'function') return { ok: true, running: false, supported: false };
  const st = await cm.getHudStatus();
  return { ...st, supported: true };
}

export async function toggleCrossmemHud(toolkitDir, enabled, opts = {}) {
  const loc = resolveCrossmemRoot(toolkitDir);
  const cm = await loadCrossmemModule(toolkitDir);
  if (!loc || !cm) return { ok: false, error: 'CrossMem module not found locally.' };
  if (!enabled) {
    if (typeof cm.stopHudInstance === 'function') {
      const res = await cm.stopHudInstance();
      return { ok: true, running: false, ...res };
    }
    return { ok: true, running: false };
  }
  const cur = typeof cm.getHudStatus === 'function' ? await cm.getHudStatus() : { running: false };
  if (cur.running) {
    if (cur.companionAlive || process.platform !== 'win32') {
      return { ok: true, running: true, alreadyRunning: true, ...cur };
    }
    // Server was running without a live floating window — ask HUD daemon to respawn its direct child companion!
    try {
      await fetch(`http://127.0.0.1:${cur.port}/api/hud/respawn-companion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: Boolean(opts.pin), includeTerminals: Boolean(opts.includeTerminals) }),
      });
    } catch {
      if (typeof cm.spawnWindowsHudCompanion === 'function') {
        cm.spawnWindowsHudCompanion({ port: cur.port, pin: Boolean(opts.pin), includeTerminals: Boolean(opts.includeTerminals) });
      }
    }
    for (let i = 0; i < 14; i++) {
      await new Promise((r) => setTimeout(r, 300));
      const st = await cm.getHudStatus();
      if (st.companionAlive) return { ok: true, running: true, respawned: true, ...st };
    }
    const latest = await cm.getHudStatus();
    return { ok: true, running: true, respawned: true, ...latest };
  }

  const binPath = path.join(loc.root, 'bin', 'crossmem.js');
  if (!fs.existsSync(binPath)) return { ok: false, error: 'crossmem CLI binary not found.' };
  const args = [binPath, 'hud', 'on'];
  if (opts.pin) args.push('--pin');
  if (opts.includeTerminals) args.push('--terminals');
  const child = spawn(process.execPath, args, {
    cwd: loc.root,
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
    shell: false,
  });
  child.unref();
  // Wait briefly for both HTTP server and companion floating window heartbeat
  let lastSt = null;
  for (let i = 0; i < 14; i++) {
    await new Promise((r) => setTimeout(r, 300));
    lastSt = await cm.getHudStatus();
    if (lastSt.running && (lastSt.companionAlive || process.platform !== 'win32')) {
      return { ok: true, ...lastSt };
    }
  }
  return lastSt && lastSt.running ? { ok: true, starting: true, ...lastSt } : { ok: true, running: true, starting: true };
}

// ============================================================
// Native Chronicle (Летописец) API + Lightweight Background Watcher
// ============================================================
const chronicleWatcherState = {
  started: false,
  running: false,
  crystallizing: false,
  activeProjectKey: '',
  activeSessionUid: '',
  intervalMs: 120_000,
  lastTickAt: 0,
  lastCrystallizedAt: 0,
  lastSessionUid: '',
  lastOutcome: 'idle',
  lastCardsApplied: 0,
  lastMediaEnriched: 0,
};
let chronicleWatchTimer = null;
let chronicleWarmTimer = null;
let lastNativeProjectSyncAt = 0;

export function getCrossmemChronicleWatcherState() {
  return embeddedWorker?.getState() || { ...chronicleWatcherState };
}

export async function getCrossmemChronicle(toolkitDir, params = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.listChronicleCardsByPlanes !== 'function') {
    return { ok: false, error: 'CrossMem Chronicle module unavailable.' };
  }
  syncToolkitKeysIntoCrossmem(cm, toolkitDir);
  const cfg = loadAgyEffectiveConfig(cm);
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    if (typeof cm.syncNativeProjectsAndAutoLinks === 'function' && (Date.now() - lastNativeProjectSyncAt) > 60_000) {
      lastNativeProjectSyncAt = Date.now();
      try { cm.syncNativeProjectsAndAutoLinks(db, cfg, { skipGit: true }); } catch {}
    }
    const rawId = String(params.convId || params.sessionUid || '').trim();
    const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
    let activeProjectKey = 'global-unassigned';
    if (sessionUid) {
      const sr = db.prepare('SELECT project_key FROM sessions WHERE session_uid = ? LIMIT 1').get(sessionUid);
      if (sr?.project_key) activeProjectKey = sr.project_key;
    }
    const wantScope = String(params.projectKey || 'current').trim();
    const isNoActiveChat = !sessionUid && (!wantScope || wantScope === 'current');
    const isBrowsingProject = !sessionUid && Boolean(wantScope) && wantScope !== 'current';
    // On a blank welcome screen (no active chat selected), do NOT dump unrelated `global-unassigned` cards as active context.
    // Still return the real `projects` list so the user can manually browse any project if desired.
    const filterKey = isNoActiveChat
      ? '__agy_no_active_chat__'
      : ((!wantScope || wantScope === 'current') ? activeProjectKey : wantScope);
    const data = cm.listChronicleCardsByPlanes(db, { projectKey: filterKey, sessionUid, hostSource: 'agy', cfg,
      ...(params.badge ? { viewScope: 'all', limit: 1 } : {}) });
    const rawLbl = isNoActiveChat ? '' : (data.filterProjectLabel || activeProjectKey);
    let activeProjectLabel = rawLbl;
    if (typeof activeProjectLabel === 'string' && activeProjectLabel.includes('%')) {
      try { activeProjectLabel = decodeURIComponent(activeProjectLabel); } catch {}
    }
    const providerSettings = typeof cm.getCustomProviderSettings === 'function'
      ? cm.getCustomProviderSettings(cfg)
      : null;
    const hookStatus = typeof cm.getAntigravityRadarHookStatus === 'function'
      ? cm.getAntigravityRadarHookStatus()
      : null;
    const lastHookInjection = (!isNoActiveChat && typeof cm.getLastHookInjectionState === 'function')
      ? cm.getLastHookInjectionState(cm.getPaths().locksDir, sessionUid, data.filterProjectKey || activeProjectKey)
      : null;
    const rawHsState = (!isNoActiveChat && typeof cm.getProjectHistorySyncStatus === 'function')
      ? cm.getProjectHistorySyncStatus(data.filterProjectKey || activeProjectKey)?.state || null
      : null;
    // Never expose an isolated chat's private History Sync draft to a sibling chat!
    const historySyncState = (rawHsState && rawHsState.isChatIsolated && rawHsState.sessionUid && rawHsState.sessionUid !== sessionUid)
      ? null
      : rawHsState;
    const rawCfg = typeof cm.loadConfig === 'function' ? cm.loadConfig() : cfg;
    const onboarding = typeof cm.computeOnboardingState === 'function'
      ? cm.computeOnboardingState({ cfg, rawCfg, hostSource: 'agy', providerSettings, hookStatus })
      : (() => {
          const cliActiveCount = Array.isArray(providerSettings?.routing?.cliEnabled) ? providerSettings.routing.cliEnabled.length : 0;
          const hasConfiguredAi = Boolean(providerSettings?.hasAnyConfiguredProvider || (cfg?.chronicle?.provider && cfg.chronicle.provider !== 'off') || cliActiveCount > 0);
          const memoryHiddenOrOff = cfg?.ui?.showMemoryButton === false || cfg?.modules?.projectMemoryEnabled === false;
          const autoMemoryActive = Boolean(hasConfiguredAi && cfg?.chronicle?.recordEnabled !== false && String(cfg?.chronicle?.injectMode || 'on_demand') !== 'on_demand' && (!hookStatus || hookStatus.injectEnabled !== false));
          const setupPending = Boolean(!memoryHiddenOrOff && !autoMemoryActive && !cfg?.ui?.wizardCompleted);
          const welcomeDue = Boolean(setupPending && !cfg?.ui?.wizardDeferred && !cfg?.ui?.welcomeDismissed);
          return { setupPending, welcomeDue, hasConfiguredAi, autoMemoryActive, wizardCompleted: Boolean(cfg?.ui?.wizardCompleted) };
        })();
    const { setupPending, welcomeDue, hasConfiguredAi } = onboarding;
    const usageValue = typeof cm.evaluateStarPromptEligibility === 'function' && typeof cm.readUsageValueStats === 'function'
      ? cm.evaluateStarPromptEligibility({
          stats: cm.readUsageValueStats(db),
          uiPrefs: cfg?.ui || {},
          cfg: rawCfg,
          db,
          hasAiProvider: hasConfiguredAi,
          vectorEnabled: Boolean(cfg?.search?.vectorEnabled),
          wizardCompleted: Boolean(cfg?.ui?.wizardCompleted || rawCfg?.profiles?.agy?.ui?.wizardCompleted),
          dbStats: typeof cm.getDatabaseStats === 'function' ? cm.getDatabaseStats(db) : {},
          hostSource: 'agy',
        })
      : null;
    return {
      ...(params.badge ? { ok: data.ok, counts: data.counts, viewTotals: data.viewTotals } : data),
      noActiveChat: isNoActiveChat,
      browsingProject: isBrowsingProject,
      activeProjectKey: isNoActiveChat ? '' : (filterKey === 'all' ? activeProjectKey : (data.filterProjectKey || activeProjectKey)),
      activeProjectLabel: isNoActiveChat ? '' : (activeProjectLabel === 'global-unassigned' ? 'Global / No Workspace' : activeProjectLabel),
      siblingChatsCount: isNoActiveChat ? 0 : Number(data.siblingChatsCount || 0),
      activeSessionUid: sessionUid,
      providerMode: String(cfg?.chronicle?.provider || 'off'),
      activeConnectionId: String(cfg?.chronicle?.activeConnectionId || ''),
      recordEnabled: cfg?.chronicle?.recordEnabled !== false,
      injectMode: String(cfg?.chronicle?.injectMode || 'on_demand'),
      twoPhase: cfg?.chronicle?.twoPhase !== false,
      setupPending,
      welcomeDue,
      usageValue,
      hookStatus,
      lastHookInjection,
      historySyncState,
      providerSettings,
      watcher: await getEffectiveWatcherState(),
    };
  } finally {
    try { db.close(); } catch {}
  }
}

export async function runCrossmemChronicleAction(toolkitDir, params = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.saveChronicleCard !== 'function') {
    return { ok: false, error: 'CrossMem Chronicle module unavailable.' };
  }
  const cfg = loadAgyEffectiveConfig(cm);
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    const rawId = String(params.convId || params.sessionUid || '').trim();
    const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
    let projectKey = String(params.projectKey || '').trim();
    if (!projectKey && sessionUid) {
      const sr = db.prepare('SELECT project_key FROM sessions WHERE session_uid = ? LIMIT 1').get(sessionUid);
      if (sr?.project_key) projectKey = sr.project_key;
    }
    const curPolicy = typeof cm.resolveChronicleMemoryPolicy === 'function'
      ? cm.resolveChronicleMemoryPolicy(cfg, { projectKey, sessionUid, hostSource: 'agy' })
      : null;
    // Strip caller-supplied scope override flags to prevent de-isolation or cross-scope hijack
    const { scopeSessionUid: _dropScope, allowScopeChange: _dropAllow, enforceScopeSessionUid: _dropEnf, ...safeParams } = (params || {});
    const isNewCard = !safeParams.topicId;
    return cm.saveChronicleCard(db, cfg, {
      ...safeParams,
      ...(projectKey ? { projectKey } : {}),
      ...(sessionUid ? { sessionUid } : {}),
      enforceScopeSessionUid: curPolicy?.isChatIsolated ? curPolicy.sessionUid : '',
      ...(isNewCard && curPolicy?.isChatIsolated ? { scopeSessionUid: curPolicy.sessionUid } : {}),
      source: safeParams.source || 'agy',
      actor: 'user:antigravity-ui',
    });
  } finally {
    try { db.close(); } catch {}
  }
}

export async function saveCrossmemChroniclePolicy(toolkitDir, payload = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.setChronicleMemoryPolicy !== 'function') {
    return { ok: false, error: 'CrossMem memory policy API unavailable.' };
  }
  const db = cm.openDatabase(cm.getPaths().dbPath);
  let projectKey = String(payload.projectKey || '').trim();
  const rawId = String(payload.convId || payload.sessionUid || '').trim();
  const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
  try {
    if ((!projectKey || projectKey === 'current' || projectKey === 'global-unassigned') && sessionUid) {
      const sr = db.prepare('SELECT project_key FROM sessions WHERE session_uid = ? LIMIT 1').get(sessionUid);
      if (sr?.project_key) projectKey = sr.project_key;
    }
    if (!projectKey || projectKey === 'current') projectKey = 'global-unassigned';
  } finally {
    try { db.close(); } catch {}
  }
  const out = cm.setChronicleMemoryPolicy({
    projectKey,
    sessionUid,
    hostSource: 'agy',
    ...(payload.scope === 'chat' || payload.scope === 'project' ? { scope: payload.scope } : {}),
    ...(typeof payload.includeExternal === 'boolean' ? { includeExternal: payload.includeExternal } : {}),
    ...(Array.isArray(payload.externalSources) ? { externalSources: payload.externalSources } : {}),
  });
  return { ok: Boolean(out?.ok), ...(out?.error ? { error: out.error } : {}), policy: out?.policy || null, projectKey, sessionUid };
}

export async function runCrossmemChronicleExtract(toolkitDir, params = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.seedChronicleFromSession !== 'function') {
    return { ok: false, error: 'CrossMem Chronicle extractor unavailable.' };
  }
  syncToolkitKeysIntoCrossmem(cm, toolkitDir);
  const cfg = loadAgyEffectiveConfig(cm);
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    try { cm.indexAllSources(db, cfg, { sources: ['agy'], skipGit: true }); } catch {}
    try { cm.scanMediaSources(db, cfg, { sources: ['agy'] }); } catch {}
    const rawId = String(params.convId || params.sessionUid || '').trim();
    const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
    const out = await cm.seedChronicleFromSession(db, cfg, {
      sessionUid,
      lang: String(params.lang || 'ru'),
      interactive: params.interactive !== false,
    });
    if (out.ok && out.appliedCount > 0) {
      chronicleWatcherState.lastCrystallizedAt = Date.now();
      chronicleWatcherState.lastSessionUid = out.sessionUid || sessionUid;
      chronicleWatcherState.lastCardsApplied = out.appliedCount;
      chronicleWatcherState.lastOutcome = 'manual_sync_ok';
    }
    return out;
  } finally {
    try { db.close(); } catch {}
  }
}

export async function getCrossmemProviderSettings(toolkitDir, opts = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.getCustomProviderSettings !== 'function') {
    return { ok: false, error: 'CrossMem provider settings unavailable.' };
  }
  syncToolkitKeysIntoCrossmem(cm, toolkitDir);
  const cfg = loadAgyEffectiveConfig(cm);
  return {
    ...cm.getCustomProviderSettings(cfg),
    cliTools: opts?.refreshCli && typeof cm.refreshInstalledClis === 'function'
      ? await cm.refreshInstalledClis({ force: true })
      : typeof cm.detectInstalledClis === 'function' ? cm.detectInstalledClis({ fetchModels: true, force: Boolean(opts?.refreshCli) }) : null,
    hotPool: typeof cm.getHotCliPoolStatus === 'function' ? cm.getHotCliPoolStatus() : null,
    defaultCliModels: cm.DEFAULT_CLI_MODELS || null,
    hookStatus: typeof cm.getAntigravityRadarHookStatus === 'function' ? cm.getAntigravityRadarHookStatus() : null,
  };
}

export async function getCrossmemCliStatus(toolkitDir, opts = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.detectInstalledClis !== 'function') {
    return { ok: false, error: 'CrossMem CLI pool unavailable.' };
  }
  return {
    ok: true,
    cliTools: opts.fetchModels !== false && typeof cm.refreshInstalledClis === 'function'
      ? await cm.refreshInstalledClis({ force: Boolean(opts.force) })
      : cm.detectInstalledClis({ fetchModels: opts.fetchModels !== false, force: Boolean(opts.force) }),
    hotPool: typeof cm.getHotCliPoolStatus === 'function' ? cm.getHotCliPoolStatus() : null,
    defaultModels: cm.DEFAULT_CLI_MODELS || {},
    curatedModels: cm.CURATED_CLI_MODELS || {},
  };
}

export async function startCrossmemHotCliBroker(toolkitDir, logFn = null) {
  try {
    // Ensure standalone CrossMem Sidecar pane is cleaned up when AntiGravity Features is running (zero duplicate UI!)
    try {
      const stalePane = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'crossmem-pane');
      if (fs.existsSync(stalePane)) fs.rmSync(stalePane, { recursive: true, force: true });
    } catch {}
    const cm = await loadCrossmemModule(toolkitDir);
    if (!cm || typeof cm.startHotCliBroker !== 'function') return { ok: false, reason: 'unavailable' };
    const r = await cm.startHotCliBroker();
    if (r && r.ok && !r.alreadyRunning && !r.external && typeof logFn === 'function') {
      logFn(`[CrossMem] Hot CLI Broker listening on 127.0.0.1:${r.port} (lazy warm daemons, 0 RAM when idle).`);
    }
    return r;
  } catch (err) {
    return { ok: false, error: String(err?.message || err) };
  }
}

export async function saveCrossmemProviderSettings(toolkitDir, payload = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.saveCustomProviderSettings !== 'function') {
    return { ok: false, error: 'CrossMem provider settings unavailable.' };
  }
  const saved = cm.saveCustomProviderSettings({ ...(payload || {}), hostIde: 'agy' });
  if (!saved || !saved.ok) return saved || { ok: false, error: 'Failed to save provider settings.' };
  let hookResult = null;
  if (payload && (typeof payload.injectMode === 'string' || typeof payload.recordEnabled === 'boolean') && typeof cm.configureAntigravityRadarHook === 'function') {
    const freshCfg = loadAgyEffectiveConfig(cm);
    const effMode = String(freshCfg?.chronicle?.injectMode || saved.injectMode || payload.injectMode || 'on_demand');
    const effRecord = freshCfg?.chronicle?.recordEnabled !== false;
    hookResult = cm.configureAntigravityRadarHook(effMode, { recordEnabled: effRecord });
  }
  return {
    ...saved,
    hookStatus: hookResult || (typeof cm.getAntigravityRadarHookStatus === 'function' ? cm.getAntigravityRadarHookStatus() : null),
  };
}

export async function applyCrossmemProfileToAll(toolkitDir, sections = ['chronicle']) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.applyProfileToAllIdes !== 'function') {
    return { ok: false, error: 'CrossMem profile sync requires CrossMem v1.7.3+.' };
  }
  const secList = Array.isArray(sections) && sections.length ? sections : ['chronicle'];
  const r = cm.applyProfileToAllIdes('agy', secList);
  return { ok: Boolean(r?.ok), ...(r || {}) };
}

export async function testCrossmemProviderConnection(toolkitDir, payload = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.testProviderConnection !== 'function') {
    return { ok: false, error: 'CrossMem provider test unavailable.' };
  }
  return cm.testProviderConnection(loadAgyEffectiveConfig(cm), payload || {});
}

export async function listCrossmemOllamaModels(toolkitDir, customUrl = '') {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.listOllamaModels !== 'function') {
    return { ok: false, error: 'Ollama model discovery unavailable.' };
  }
  return cm.listOllamaModels(String(customUrl || '').trim());
}

export async function assignCrossmemSessionProject(toolkitDir, payload = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.reassignSessionProject !== 'function') {
    return { ok: false, error: 'Project reassignment unavailable.' };
  }
  const cfg = cm.loadConfig();
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    const rawId = String(payload.sessionUid || payload.convId || '').trim();
    const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
    const res = cm.reassignSessionProject(db, cfg, { ...(payload || {}), sessionUid });
    if (res?.ok && typeof cm.syncNativeProjectsAndAutoLinks === 'function') {
      try { cm.syncNativeProjectsAndAutoLinks(db, cm.loadConfig(), { skipNativeScan: true }); } catch {}
    }
    return res;
  } finally {
    try { db.close(); } catch {}
  }
}

export async function previewCrossmemBranchMerge(toolkitDir, payload = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.previewBranchMerge !== 'function') {
    return { ok: false, error: 'Branch merge preview unavailable.' };
  }
  const cfg = cm.loadConfig();
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    const rawId = String(payload.sessionUid || payload.convId || '').trim();
    const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
    return cm.previewBranchMerge(db, cfg, {
      projectKey: String(payload.projectKey || '').trim(),
      sessionUid,
    });
  } finally {
    try { db.close(); } catch {}
  }
}

export async function mergeCrossmemBranchToProject(toolkitDir, payload = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.mergeBranchToProject !== 'function') {
    return { ok: false, error: 'Branch merge unavailable.' };
  }
  const cfg = cm.loadConfig();
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    const rawId = String(payload.sessionUid || payload.convId || '').trim();
    const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
    return cm.mergeBranchToProject(db, cfg, {
      projectKey: String(payload.projectKey || '').trim(),
      sessionUid,
      resolutions: payload.resolutions || {},
      topicIds: Array.isArray(payload.topicIds) ? payload.topicIds : null,
      switchToProjectScope: payload.switchToProjectScope !== false,
    });
  } finally {
    try { db.close(); } catch {}
  }
}

export async function linkCrossmemProjects(toolkitDir, payload = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  const action = String(payload.action || 'link').trim().toLowerCase();
  const fn = action === 'unlink' ? cm?.unlinkProjectsManually : cm?.linkProjectsManually;
  if (!cm || typeof fn !== 'function') {
    return { ok: false, error: 'Project linking unavailable.' };
  }
  const cfg = cm.loadConfig();
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    return fn(db, cfg, String(payload.projectKeyA || ''), String(payload.projectKeyB || ''));
  } finally {
    try { db.close(); } catch {}
  }
}

export async function migrateCrossmemChatToProject(toolkitDir, payload = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.reassignSessionProject !== 'function') {
    return { ok: false, error: 'Project migration unavailable.' };
  }
  const cfg = cm.loadConfig();
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    const rawId = String(payload.sessionUid || payload.convId || '').trim();
    const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
    const assigned = cm.reassignSessionProject(db, cfg, {
      ...(payload || {}),
      sessionUid,
      moveSessionCards: payload.moveSessionCards !== false,
      keepIsolated: false,
    });
    if (!assigned?.ok) return assigned;

    const brief = typeof cm.compileProjectMigrationBrief === 'function'
      ? cm.compileProjectMigrationBrief(db, cm.loadConfig(), {
          projectKey: assigned.projectKey,
          sessionUid,
          targetProjectLabel: assigned.projectLabel,
        })
      : { ok: true, title: assigned.projectLabel, prompt: '' };

    // Optional native AntiGravity ConversationService creation when LS address + CSRF token are present
    let nativeCreated = false;
    let newConversationId = '';
    let nativeNote = '';
    const lsAddr = String(process.env.ANTIGRAVITY_LS_ADDRESS || '').trim();
    const lsCsrf = String(process.env.ANTIGRAVITY_CSRF_TOKEN || '').trim();
    const agyProjId = assigned.nativeSource === 'agy' ? String(assigned.nativeProjectId || '') : '';
    if (lsAddr && lsCsrf && agyProjId) {
      try {
        const resp = await fetch(`http://${lsAddr}/product.v1.ConversationService/CreateConversation`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Connect-Protocol-Version': '1',
            'x-antigravity-csrf-token': lsCsrf,
          },
          body: JSON.stringify({
            projectId: agyProjId,
            title: String(brief.title || assigned.projectLabel).slice(0, 120),
            ...(brief.prompt ? { prompt: [{ text: brief.prompt }] } : {}),
          }),
        });
        if (resp.ok) {
          const j = await resp.json();
          newConversationId = String(j?.conversation?.id || '');
          nativeCreated = Boolean(newConversationId);
          if (nativeCreated && payload.archiveOld && rawId && !rawId.includes(':')) {
            try {
              await fetch(`http://${lsAddr}/product.v1.ConversationService/UpdateConversation`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Connect-Protocol-Version': '1',
                  'x-antigravity-csrf-token': lsCsrf,
                },
                body: JSON.stringify({ conversationId: rawId, annotations: { archived: true } }),
              });
            } catch {}
          }
        } else {
          nativeNote = `LS HTTP ${resp.status}`;
        }
      } catch (e) {
        nativeNote = String(e?.message || e);
      }
    }

    return {
      ok: true,
      ...assigned,
      nativeCreated,
      newConversationId,
      nativeNote,
      briefTitle: brief.title || assigned.projectLabel,
      briefPrompt: brief.prompt || '',
      briefTokens: brief.approxTokens || 0,
    };
  } finally {
    try { db.close(); } catch {}
  }
}

export async function saveCrossmemNamedConnection(toolkitDir, payload = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.saveNamedConnection !== 'function') {
    return { ok: false, error: 'Named connections unavailable.' };
  }
  return cm.saveNamedConnection(payload || {});
}

export async function deleteCrossmemNamedConnection(toolkitDir, id = '') {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.deleteNamedConnection !== 'function') {
    return { ok: false, error: 'Named connections unavailable.' };
  }
  return cm.deleteNamedConnection(id);
}

export async function discoverCrossmemModels(toolkitDir, payload = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.discoverEndpointModels !== 'function') {
    return { ok: false, error: 'Model discovery unavailable.' };
  }
  return cm.discoverEndpointModels(payload || {});
}

/**
 * Master switch for Project Memory module:
 * - Turning ON requires at least one configured model; activates BOTH recording AND auto-injection (`every_turn` hook)!
 * - Turning OFF disables recording AND disables `hooks.json` (`on_demand`) cleanly.
 */
export async function setCrossmemProjectMemoryMaster(toolkitDir, enabled, opts = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.saveCustomProviderSettings !== 'function') {
    return { ok: false, error: 'CrossMem unavailable.' };
  }
  syncToolkitKeysIntoCrossmem(cm, toolkitDir);
  const cfg = loadAgyEffectiveConfig(cm);
  const cur = cm.getCustomProviderSettings(cfg);
  if (enabled) {
    if (!cur.hasAnyConfiguredProvider) {
      return { ok: false, needsModel: true, error: 'Сначала подключите модель ИИ во вкладке «Модели».' };
    }
    let nextProv = cur.provider;
    let nextConnId = cur.activeConnectionId || '';
    if (!nextProv || nextProv === 'off') {
      if (cur.geminiKeyCount > 0) nextProv = 'byok-gemini';
      else if (cur.routing?.cliEnabled?.length) nextProv = `cli:${cur.routing.cliEnabled[0]}`;
      else if (cur.connections?.length) { nextProv = cur.connections[0].protocol; nextConnId = cur.connections[0].id; }
      else if (cur.openrouterHasKey) nextProv = 'openrouter';
      else if (cur.anthropicHasKey) nextProv = 'anthropic';
      else if (cur.openaiBaseUrl) nextProv = 'openai-compat';
    }
    const wantInject = ['every_turn', 'session_start', 'on_demand'].includes(opts.injectMode)
      ? opts.injectMode
      : 'every_turn';
    const saved = cm.saveCustomProviderSettings({
      hostIde: 'agy',
      provider: nextProv,
      ...(nextConnId ? { activeConnectionId: nextConnId } : {}),
      recordEnabled: true,
      injectMode: wantInject,
    });
    const hookStatus = typeof cm.configureAntigravityRadarHook === 'function'
      ? cm.configureAntigravityRadarHook(wantInject, { recordEnabled: true })
      : null;
    return { ok: true, enabled: true, settings: saved, hookStatus };
  }
  const saved = cm.saveCustomProviderSettings({ hostIde: 'agy', recordEnabled: false, injectMode: 'on_demand' });
  const hookStatus = typeof cm.configureAntigravityRadarHook === 'function'
    ? cm.configureAntigravityRadarHook('on_demand', { recordEnabled: false })
    : null;
  return { ok: true, enabled: false, settings: saved, hookStatus };
}

function resolveProjectKeyForSync(db, params = {}) {
  const explicit = String(params.projectKey || '').trim();
  if (explicit && explicit !== 'current' && explicit !== 'all') return explicit;
  const rawId = String(params.convId || params.sessionUid || '').trim();
  const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
  if (sessionUid) {
    const sr = db.prepare('SELECT project_key FROM sessions WHERE session_uid = ? LIMIT 1').get(sessionUid);
    if (sr?.project_key) return sr.project_key;
  }
  return 'global-unassigned';
}

export async function scanCrossmemHistorySync(toolkitDir, params = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.scanProjectHistoryForSync !== 'function') {
    return { ok: false, error: 'History sync unavailable.' };
  }
  syncToolkitKeysIntoCrossmem(cm, toolkitDir);
  const cfg = loadAgyEffectiveConfig(cm);
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    try { cm.indexAllSources(db, cfg, { sources: ['agy', 'codex', 'claude'], skipGit: true }); } catch {}
    try { cm.scanMediaSources(db, cfg, { sources: ['agy', 'codex'] }); } catch {}
    const rawId = String(params.convId || params.sessionUid || '').trim();
    const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
    const projectKey = resolveProjectKeyForSync(db, params);
    return cm.scanProjectHistoryForSync(db, cfg, {
      projectKey,
      sessionUid,
      hostSource: 'agy',
      period: params.period || 'all',
      model: params.model || undefined,
      connectionId: params.connectionId || undefined,
      lang: params.lang || 'ru',
    });
  } finally {
    try { db.close(); } catch {}
  }
}

export async function getCrossmemHistorySyncStatus(toolkitDir, params = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.getProjectHistorySyncStatus !== 'function') {
    return { ok: false, error: 'History sync unavailable.' };
  }
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    const projectKey = resolveProjectKeyForSync(db, params);
    return cm.getProjectHistorySyncStatus(projectKey);
  } finally {
    try { db.close(); } catch {}
  }
}

export async function startCrossmemHistorySync(toolkitDir, params = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.startProjectHistorySyncJob !== 'function') {
    return { ok: false, error: 'History sync unavailable.' };
  }
  syncToolkitKeysIntoCrossmem(cm, toolkitDir);
  const cfg = loadAgyEffectiveConfig(cm);
  const db = cm.openDatabase(cm.getPaths().dbPath);
  let projectKey = 'global-unassigned';
  try {
    projectKey = resolveProjectKeyForSync(db, params);
  } finally {
    try { db.close(); } catch {}
  }
  const rawId = String(params.convId || params.sessionUid || '').trim();
  const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
  return cm.startProjectHistorySyncJob({
    cfg,
    projectKey,
    sessionUid,
    hostSource: 'agy',
    period: params.period || 'all',
    mode: params.mode === 'rebuild' ? 'rebuild' : 'merge',
    model: params.model || undefined,
    connectionId: params.connectionId || undefined,
    enrichMedia: Boolean(params.enrichMedia),
    useDecisionHybrid: params.useDecisionHybrid !== false,
    resume: Boolean(params.resume),
    lang: params.lang || 'ru',
    awaitCompletion: false,
  });
}

export async function pauseCrossmemHistorySync(toolkitDir, params = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.pauseProjectHistorySyncJob !== 'function') {
    return { ok: false, error: 'History sync unavailable.' };
  }
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    const projectKey = resolveProjectKeyForSync(db, params);
    return cm.pauseProjectHistorySyncJob(projectKey);
  } finally {
    try { db.close(); } catch {}
  }
}

export async function cancelCrossmemHistorySync(toolkitDir, params = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.cancelProjectHistorySyncJob !== 'function') {
    return { ok: false, error: 'History sync unavailable.' };
  }
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    const projectKey = resolveProjectKeyForSync(db, params);
    return cm.cancelProjectHistorySyncJob(projectKey);
  } finally {
    try { db.close(); } catch {}
  }
}

export async function getCrossmemChroniclePreview(toolkitDir, params = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.buildChronicleShowcase !== 'function') {
    return { ok: false, error: 'CrossMem preview unavailable.' };
  }
  const cfg = loadAgyEffectiveConfig(cm);
  const db = cm.openDatabase(cm.getPaths().dbPath);
  try {
    const rawId = String(params.convId || params.sessionUid || '').trim();
    const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
    const projectKey = resolveProjectKeyForSync(db, params);
    const queryText = String(params.query || '').trim();
    let prevAsst = '';
    if (queryText && sessionUid) {
      try {
        const lastA = db.prepare(
          `SELECT text FROM messages WHERE session_uid = ? AND role = 'assistant' ORDER BY turn_index DESC LIMIT 1`
        ).get(sessionUid);
        if (lastA?.text) prevAsst = String(lastA.text).slice(-1000);
      } catch {}
    }

    const previewPolicy = typeof cm.resolveChronicleMemoryPolicy === 'function'
      ? cm.resolveChronicleMemoryPolicy(cfg, { projectKey, sessionUid, hostSource: 'agy' })
      : null;

    const titleMap = new Map();
    try {
      const rawTRows = db.prepare(
        'SELECT topic_id, title, state, kind, pinned, last_source, last_session_uid, scope_session_uid, source_anchors_json FROM chronicle_topics WHERE project_key = ? LIMIT 600'
      ).all(projectKey);
      const tRows = (previewPolicy && typeof cm.filterRowsByChroniclePolicy === 'function')
        ? cm.filterRowsByChroniclePolicy(rawTRows, previewPolicy)
        : rawTRows;
      for (const tr of tRows) titleMap.set(tr.topic_id, { topicId: tr.topic_id, title: tr.title, state: tr.state, kind: tr.kind, pinned: Boolean(tr.pinned) });
    } catch {}

    let radarSim = null;
    if (queryText && typeof cm.buildLocalPreTurnRadar === 'function') {
      radarSim = cm.buildLocalPreTurnRadar(db, cfg, {
        projectKey,
        sessionUid: sessionUid || `preview:${projectKey}`,
        hostSource: 'agy',
        ...(previewPolicy ? { policy: previewPolicy } : {}),
        queryText,
        prevAssistantText: prevAsst,
        persist: false,
      });
    }

    const sc = cm.buildChronicleShowcase(db, cfg, {
      workspace: projectKey,
      sessionUid: sessionUid || `agy:hook-${projectKey}`,
      hostSource: 'agy',
      ...(previewPolicy ? { policy: previewPolicy } : {}),
      preset: ['compact', 'balanced', 'deep'].includes(params.preset) ? params.preset : 'compact',
      ...(radarSim ? { radarOverride: radarSim } : {}),
    });

    const resolveIds = (ids) => (Array.isArray(ids) ? ids : []).map((id) => titleMap.get(id) || { topicId: id, title: id });
    const locksDir = cm.getPaths().locksDir;
    const lastInjected = typeof cm.getLastHookContextSnapshot === 'function'
      ? cm.getLastHookContextSnapshot(locksDir, sessionUid, projectKey)
      : null;
    const hookStatus = typeof cm.getAntigravityRadarHookStatus === 'function'
      ? cm.getAntigravityRadarHookStatus()
      : null;
    const pRow = db.prepare('SELECT label FROM projects WHERE project_key = ? LIMIT 1').get(projectKey);
    let projectLabel = pRow?.label || projectKey;
    if (projectLabel === 'global-unassigned') projectLabel = 'Без папки';

    return {
      ok: true,
      projectKey,
      projectLabel,
      sessionUid,
      injectMode: String(cfg?.chronicle?.injectMode || 'on_demand'),
      recordEnabled: cfg?.chronicle?.recordEnabled !== false,
      hookStatus,
      query: queryText,
      current: {
        rendered: String(sc?.rendered || ''),
        approxTokens: Number(sc?.approxTokens || 0),
        counts: sc?.counts || { plane1: 0, plane2: 0, plane3: 0, handoffs: 0 },
        radar: radarSim ? {
          rationale: radarSim.rationale || '',
          revivedCount: Number(radarSim.revivedCount || 0),
          activated: resolveIds(radarSim.activated),
          revived: resolveIds(radarSim.revivedIds),
          indirectP2: resolveIds(radarSim.indirectP2),
          excluded: resolveIds(radarSim.excluded),
        } : null,
      },
      lastInjected: lastInjected ? {
        ...lastInjected,
        activatedTopics: resolveIds(lastInjected.activated),
        revivedTopics: resolveIds(lastInjected.revivedIds),
        excludedTopics: resolveIds(lastInjected.excluded),
      } : null,
    };
  } finally {
    try { db.close(); } catch {}
  }
}

export async function applyCrossmemHistorySync(toolkitDir, params = {}) {
  const cm = await loadCrossmemModule(toolkitDir);
  if (!cm || typeof cm.applyProjectHistorySyncDraft !== 'function') {
    return { ok: false, error: 'History sync unavailable.' };
  }
  const cfg = loadAgyEffectiveConfig(cm);
  const db = cm.openDatabase(cm.getPaths().dbPath);
  const rawId = String(params.convId || params.sessionUid || '').trim();
  const sessionUid = rawId && !rawId.includes(':') ? `agy:${rawId}` : rawId;
  try {
    const projectKey = resolveProjectKeyForSync(db, params);
    return cm.applyProjectHistorySyncDraft(db, cfg, {
      projectKey,
      sessionUid,
      hostSource: 'agy',
      mode: params.mode,
      decisions: params.decisions || {},
    });
  } finally {
    try { db.close(); } catch {}
  }
}

let embeddedWorker = null;
let ownerCheckInFlight = false;
let lastCoreOwner = null;

async function daemonWatcher() {
  if (process.env.CROSSMEM_NO_AUTO_SYNC === '1') return { started: false, lastOutcome: 'disabled' };
  try {
    const r = await fetch(getCrossmemUiUrl() + '/api/daemon/health', { signal: AbortSignal.timeout(1800) });
    const data = r.ok && await r.json();
    if (data?.ok && data.daemon === 'crossmem-core' && Object.hasOwn(data, 'chronicleWatcher')) {
      // null is an explicit opt-out. Old daemons do not expose this field.
      lastCoreOwner = data.chronicleWatcher || { started: false, lastOutcome: 'disabled' };
      if (lastCoreOwner.active === false) return null;
      return lastCoreOwner;
    }
    lastCoreOwner = null;
  } catch {
    // A busy Core can miss this health probe while indexing. Do not race
    // a known owner with a fresh lease just because one HTTP call timed out.
    const lease = activeCoreDaemonLease?.getState?.();
    if (lastCoreOwner && lease?.active && Date.now() - lease.lastHeartbeatAt < 50_000) return lastCoreOwner;
  }
  return null;
}

async function getEffectiveWatcherState() {
  return (await daemonWatcher()) || getCrossmemChronicleWatcherState();
}

// This timer monitors ownership. The Core attached to our AGY lease owns both
// indexing and Chronicle. Reuse its worker only if the daemon is unavailable.
async function runChronicleWatcherTick(toolkitDir, logFn) {
  if (ownerCheckInFlight || !chronicleWatcherState.started) return;
  ownerCheckInFlight = true;
  try {
    if (await daemonWatcher()) {
      if (embeddedWorker) {
        const worker = embeddedWorker;
        embeddedWorker = null;
        await worker.stop();
      }
      return;
    }
    const shared = await optionalCoreFeature(toolkitDir, 'chronicle_watcher');
    if (!chronicleWatcherState.started) return;
    if (shared?.createChronicleWatcher) {
      embeddedWorker ||= shared.createChronicleWatcher({
        schedule: false, isActive: () => chronicleWatcherState.started, log: logFn || (() => {}),
      });
      return await embeddedWorker.tick();
    }
    // Do not run an older writer under a different policy if a current
    // installation is temporarily incomplete during a hot update.
    const root = resolveCrossmemRoot(toolkitDir)?.root;
    if (!root || fs.existsSync(path.join(root, 'src', 'chronicle_watcher.js'))) {
      chronicleWatcherState.lastOutcome = 'module_unavailable';
      return;
    }
    return await runLegacyChronicleWatcherTick(toolkitDir, logFn);
  } catch (err) {
    chronicleWatcherState.lastOutcome = 'watcher_error';
    if (typeof logFn === 'function') logFn('[CrossMem Chronicle] watcher failed: ' + (err?.code || 'unknown'));
  } finally { ownerCheckInFlight = false; }
}

// Compatibility for cores predating src/chronicle_watcher.js only.
async function runLegacyChronicleWatcherTick(toolkitDir, logFn) {
  if (chronicleWatcherState.running) return;
  chronicleWatcherState.running = true;
  chronicleWatcherState.lastTickAt = Date.now();
  try {
    const cm = await loadCrossmemModule(toolkitDir);
    if (!cm) { chronicleWatcherState.lastOutcome = 'module_missing'; return; }
    syncToolkitKeysIntoCrossmem(cm, toolkitDir);
    const cfg = loadAgyEffectiveConfig(cm);
    if (cfg?.chronicle?.recordEnabled === false) {
      chronicleWatcherState.lastOutcome = 'record_disabled';
      return;
    }
    const hasCrystEngine = typeof cm.resolveTaskEngineChain === 'function'
      ? cm.resolveTaskEngineChain(cfg, 'chronicle').chain.length > 0
      : String(cfg?.chronicle?.provider || 'off') !== 'off';
    if (!hasCrystEngine) {
      chronicleWatcherState.lastOutcome = 'provider_off';
      return;
    }
    const paths = cm.getPaths();
    const statePath = path.join(paths.locksDir, 'chronicle-watcher.json');
    let seen = {};
    try {
      if (fs.existsSync(statePath)) seen = JSON.parse(fs.readFileSync(statePath, 'utf8')) || {};
    } catch { seen = {}; }

    const db = cm.openDatabase(paths.dbPath);
    try {
      try { cm.indexAllSources(db, cfg, { sources: ['agy', 'codex', 'claude'], skipGit: true }); } catch {}
      try { cm.scanMediaSources(db, cfg, { sources: ['agy', 'codex'] }); } catch {}

      const cutoffIso = new Date(Date.now() - 6 * 3600_000).toISOString();
      const recent = db.prepare(`
        SELECT session_uid, source, project_key, turn_count, last_activity_at, file_path
        FROM sessions
        WHERE coalesce(is_subagent, 0) = 0
          AND turn_count >= 2
          AND last_activity_at >= ?
        ORDER BY last_activity_at DESC
        LIMIT 24
      `).all(cutoffIso);

      let picked = null;
      let tail = [];
      let lastUser = null;
      let lastAsst = null;
      let skippedWaitingReply = false;
      let skippedQuiescence = false;
      const parseActivityMs = (raw) => {
        if (typeof raw === 'number' && Number.isFinite(raw)) return raw < 1e12 ? raw * 1000 : raw;
        const s = String(raw || '').trim();
        if (!s) return NaN;
        if (/^\d{10,13}$/.test(s)) {
          const n = Number(s);
          return n < 1e12 ? n * 1000 : n;
        }
        const normalized = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(s)
          ? `${s.replace(' ', 'T')}Z`
          : s.replace(' ', 'T');
        return Date.parse(normalized);
      };
      const tailStmt = db.prepare(`
        SELECT turn_index, role, text
        FROM messages
        WHERE session_uid = ? AND role IN ('user', 'assistant')
        ORDER BY turn_index DESC
        LIMIT 24
      `);
      for (const s of recent) {
        const prev = Number(seen[s.session_uid] || 0);
        if (s.turn_count <= prev) continue;
        // Skip if a near-realtime Stop-hook crystallizer worker holds an active write lock for this session!
        const wLockHash = crypto.createHash('sha1').update(String(s.session_uid || '')).digest('hex').slice(0, 12);
        const wLockPath = path.join(paths.locksDir, `write-${wLockHash}.lock`);
        if (fs.existsSync(wLockPath)) {
          try {
            const lk = JSON.parse(fs.readFileSync(wLockPath, 'utf8') || '{}');
            if ((Date.now() - Number(lk.startedAt || 0)) < 25_000) continue;
          } catch {}
        }
        // Honor project's external-IDE sources policy inside AntiGravity's background watcher
        const sSrc = String(s.source || '').toLowerCase();
        if (sSrc && sSrc !== 'agy' && typeof cm.resolveChronicleMemoryPolicy === 'function') {
          const projPol = cm.resolveChronicleMemoryPolicy(cfg, {
            projectKey: s.project_key || 'global-unassigned',
            hostSource: 'agy',
          });
          if (!projPol.allowedSources.includes(sSrc)) continue;
        }
        const candTail = tailStmt.all(s.session_uid).reverse();
        const candUser = [...candTail].reverse().find((m) => m.role === 'user');
        const candAsst = [...candTail].reverse().find((m) => m.role === 'assistant');
        if (!candUser && !candAsst) {
          seen[s.session_uid] = s.turn_count;
          try { fs.writeFileSync(statePath, JSON.stringify(seen, null, 2), 'utf8'); } catch {}
          continue;
        }
        // ONLY crystallize AFTER a complete (user -> non-empty assistant) exchange AND a quiescence cooldown!
        // Prevents firing on mid-turn progress notes while the agent is still thinking or waiting on subagents!
        const asstTextTrim = String(candAsst?.text || '').trim();
        if (!candAsst || !asstTextTrim || (candUser && Number(candUser.turn_index) > Number(candAsst.turn_index))) {
          skippedWaitingReply = true;
          continue;
        }
        const nowMs = Date.now();
        const QUIESCENCE_MS = 60_000;
        const SKEW_TOLERANCE_MS = 5_000;
        const lastActMs = parseActivityMs(s.last_activity_at);
        const actAge = nowMs - lastActMs;
        if (Number.isFinite(lastActMs) && actAge >= -SKEW_TOLERANCE_MS && actAge < QUIESCENCE_MS) {
          skippedQuiescence = true;
          continue;
        }
        // Check live session log file mtime (AGY transcript.jsonl, Codex rollout, Claude jsonl)
        // to catch active thinking / subagent / tool-call writes across all IDEs & custom brainDirs!
        let fileMtimeMs = NaN;
        let liveLogPath = typeof s.file_path === 'string' && s.file_path.trim() ? s.file_path.trim() : '';
        if (!liveLogPath && String(s.session_uid || '').startsWith('agy:')) {
          const cid = String(s.session_uid).slice(4);
          if (/^[0-9a-f-]{32,40}$/i.test(cid)) {
            liveLogPath = path.join(os.homedir(), '.gemini', 'antigravity', 'brain', cid, '.system_generated', 'logs', 'transcript.jsonl');
          }
        }
        if (liveLogPath) {
          try {
            const st = fs.statSync(liveLogPath);
            fileMtimeMs = st.mtimeMs;
            const fileAge = nowMs - fileMtimeMs;
            if (Number.isFinite(fileMtimeMs) && fileAge >= -SKEW_TOLERANCE_MS && fileAge < QUIESCENCE_MS) {
              skippedQuiescence = true;
              continue;
            }
          } catch {}
        }
        // Skip brief intermediate progress chatter while subagents/checks run (< 5 min old),
        // without delaying real user-directed questions ("жду ответ от вас / пользователя").
        const freshestMs = Math.max(
          Number.isFinite(lastActMs) ? lastActMs : -Infinity,
          Number.isFinite(fileMtimeMs) ? fileMtimeMs : -Infinity,
        );
        const freshAge = nowMs - freshestMs;
        const asksUser = /(от\s+вас|ваш\s+ответ|пользовател[яю]|подтверждени[яе]|одобрени[яе])/i.test(asstTextTrim);
        const isMidTurnStatus = asstTextTrim.length < 360
          && !asksUser
          && /(жду\s+(вывод|отч[её]т|результат|второго|обоих|завершени|ревизор|субагент|ответ\s+(от\s+)?(субагент|ревизор|проверк|агент))|ожидаю\s+(завершени|отч[её]т|результат|субагент)|запустил\s+.*(субагент|проверк|ревизор)|идут\s+(две|проверк|независим)|идёт\s+.*прогон|проверяю\s+.*и\s+провожу|waiting\s+for\s+(subagent|reviewer|second\s+agent|tests|checks|diff\s+review)|running\s+(independent\s+)?(checks|review|audit))/i.test(asstTextTrim)
          && Number.isFinite(freshestMs) && freshAge >= -SKEW_TOLERANCE_MS && freshAge < 5 * 60_000;
        if (isMidTurnStatus) {
          skippedQuiescence = true;
          continue;
        }
        picked = s;
        tail = candTail;
        lastUser = candUser;
        lastAsst = candAsst;
        break;
      }
      if (!picked) {
        chronicleWatcherState.lastOutcome = skippedQuiescence
          ? 'waiting_quiescence'
          : (skippedWaitingReply ? 'waiting_assistant_reply' : 'idle_no_new_turns');
        return;
      }

      const unseenFrom = Math.max(0, Number(seen[picked.session_uid] || 0));
      const freshTurns = tail.filter((m) => Number(m.turn_index) >= unseenFrom);
      const activeSlice = freshTurns.length >= 2 ? freshTurns : tail.slice(-6);
      const userChunk = activeSlice.filter((m) => m.role === 'user').slice(-6).map((m) => m.text).join('\n\n');
      const asstChunk = activeSlice.filter((m) => m.role === 'assistant').slice(-6).map((m) => m.text).join('\n\n');
      let prevAssistantText = '';
      if (lastUser) {
        const lastUserPos = tail.lastIndexOf(lastUser);
        for (let i = lastUserPos - 1; i >= 0; i--) {
          if (tail[i].role === 'assistant' && tail[i].text) {
            prevAssistantText = String(tail[i].text);
            break;
          }
        }
      }
      const targetProjKey = picked.project_key || 'global-unassigned';
      chronicleWatcherState.crystallizing = true;
      chronicleWatcherState.activeProjectKey = targetProjKey;
      chronicleWatcherState.activeSessionUid = picked.session_uid || '';
      const res = await cm.runAsyncCrystallizer(db, cfg, {
        projectKey: targetProjKey,
        sessionUid: picked.session_uid,
        source: picked.source || 'agy',
        policyHostSource: 'agy',
        userText: userChunk,
        assistantText: asstChunk,
        prevAssistantText,
        turnIndex: Number(tail[tail.length - 1]?.turn_index || picked.turn_count),
      });

      // Record cursor on success OR gate-skip so unchanged turns NEVER trigger repeat calls!
      if (res?.ok) {
        seen[picked.session_uid] = picked.turn_count;
        // Trim map to latest 120 sessions
        const keys = Object.keys(seen);
        if (keys.length > 120) {
          for (const k of keys.slice(0, keys.length - 120)) delete seen[k];
        }
        try { fs.writeFileSync(statePath, JSON.stringify(seen, null, 2), 'utf8'); } catch {}
        chronicleWatcherState.lastSessionUid = picked.session_uid;
        chronicleWatcherState.lastMediaEnriched = Number(res.mediaAutoEnriched || 0);
        if (res.skippedByGate) {
          chronicleWatcherState.lastOutcome = 'gated_trivial';
        } else {
          const n = Array.isArray(res.applied) ? res.applied.length : 0;
          chronicleWatcherState.lastCardsApplied = n;
          if (n > 0) chronicleWatcherState.lastCrystallizedAt = Date.now();
          chronicleWatcherState.lastOutcome = n > 0 ? `updated_${n}` : 'no_new_facts';
        }
        if (typeof logFn === 'function' && (chronicleWatcherState.lastCardsApplied > 0 || chronicleWatcherState.lastMediaEnriched > 0)) {
          logFn(`[CrossMem Chronicle] ${picked.session_uid}: ${chronicleWatcherState.lastOutcome}, media=${chronicleWatcherState.lastMediaEnriched}`);
        }
      } else {
        chronicleWatcherState.lastOutcome = String(res?.skipped || res?.reason || 'error');
      }
    } finally {
      try { db.close(); } catch {}
    }
  } catch (err) {
    chronicleWatcherState.lastOutcome = `err:${String(err?.message || err).slice(0, 60)}`;
  } finally {
    chronicleWatcherState.crystallizing = false;
    chronicleWatcherState.activeProjectKey = '';
    chronicleWatcherState.activeSessionUid = '';
    chronicleWatcherState.running = false;
  }
}

export function startCrossmemChronicleWatcher(toolkitDir, logFn = null) {
  if (chronicleWatcherState.started || process.env.CROSSMEM_NO_AUTO_SYNC === '1') return;
  chronicleWatcherState.started = true;
  chronicleWarmTimer = setTimeout(() => {
    void runChronicleWatcherTick(toolkitDir, logFn);
  }, 25_000);
  if (typeof chronicleWarmTimer.unref === 'function') chronicleWarmTimer.unref();
  chronicleWatchTimer = setInterval(() => {
    void runChronicleWatcherTick(toolkitDir, logFn);
  }, chronicleWatcherState.intervalMs);
  if (typeof chronicleWatchTimer.unref === 'function') chronicleWatchTimer.unref();
}

export function stopCrossmemChronicleWatcher() {
  if (chronicleWarmTimer) {
    clearTimeout(chronicleWarmTimer);
    chronicleWarmTimer = null;
  }
  if (chronicleWatchTimer) {
    clearInterval(chronicleWatchTimer);
    chronicleWatchTimer = null;
  }
  lastCoreOwner = null;
  embeddedWorker?.stop();
  embeddedWorker = null;
  chronicleWatcherState.started = false;
  return { ok: true, crystallizing: Boolean(chronicleWatcherState.crystallizing) };
}

/**
 * Ensures the unified single-daemon CrossMem Core (127.0.0.1:39229) is running
 * so AntiGravity Features, Codex Desktop, Codex++ and Claude share ONE SQLite engine,
 * ONE auto-updater, shared cross-IDE Bookmarks, and live Codex 5h/1w Quota.
 */
/**
 * Starts (or reuses) a Multi-IDE lease against the single external CrossMem Core Daemon (127.0.0.1:39229):
 * - Wakes the external daemon on demand (zero OS autorun)
 * - Registers this AntiGravity Features process PID as a live lease holder with heartbeat & self-healing respawn
 * - Cleanly releases the lease on exit so the daemon auto-shuts down once all IDEs (AGY/Codex/Claude) close.
 */
export async function startCrossmemCoreDaemonLease(toolkitDir, logFn = null, opts = {}) {
  if (activeCoreDaemonLease) {
    return { ok: true, alreadyActive: true, ...activeCoreDaemonLease.getState() };
  }
  const loc = resolveCrossmemRoot(toolkitDir);
  if (!loc) return { ok: false, skipped: true, reason: 'crossmem_not_found' };
  const [nMaj, nMin] = String(process.versions?.node || '0.0').split('.').map((n) => parseInt(n, 10) || 0);
  if (nMaj < 22 || (nMaj === 22 && nMin < 5)) {
    return { ok: false, skipped: true, reason: 'node_version_too_old' };
  }
  try {
    const cm = await loadCrossmemModule(toolkitDir);
    if (cm && typeof cm.startCoreDaemonLeaseClient === 'function') {
      const kind = opts.clientKind || 'antigravity-features';
      // A new Core can coexist with old AGY hosts. Only this explicit lease
      // delegates ownership, so old clients retain their existing worker.
      const delegate = process.env.CROSSMEM_NO_AUTO_SYNC !== '1' && /^antigravity-features(?:-|$)/.test(kind);
      const client = cm.startCoreDaemonLeaseClient({
        binScript: loc.bin,
        clientKind: delegate ? kind.replace(/^antigravity-features(?:-core)?-?/, 'antigravity-features-core-') : kind,
        host: 'agy',
        autoRespawn: true,
        log: typeof logFn === 'function' ? logFn : () => {},
      });
      activeCoreDaemonLease = client;
      const first = await client.ready;
      if (first?.ok && typeof logFn === 'function') {
        logFn(`[CrossMem Core] Lease active on 127.0.0.1:${client.getState().port || getCrossmemUiPort()} (daemonPid=${first.daemonPid || '?'}, activeLeases=${first.activeLeases || 1})`);
      }
      return { ok: Boolean(first?.ok), clientId: client.clientId, ...client.getState() };
    }
  } catch (err) {
    if (typeof logFn === 'function') logFn(`[CrossMem Core] startCrossmemCoreDaemonLease fallback: ${String(err?.message || err).slice(0, 140)}`);
  }
  return ensureCrossmemCoreDaemon(toolkitDir, logFn);
}

export async function stopCrossmemCoreDaemonLease() {
  const client = activeCoreDaemonLease;
  activeCoreDaemonLease = null;
  if (!client) return { ok: true, alreadyStopped: true };
  try {
    return await client.stop();
  } catch {
    return { ok: true };
  }
}

export async function ensureCrossmemCoreDaemon(toolkitDir, logFn = null) {
  const loc = resolveCrossmemRoot(toolkitDir);
  if (!loc) return { ok: false, skipped: true, reason: 'crossmem_not_found' };
  const [nMaj, nMin] = String(process.versions?.node || '0.0').split('.').map((n) => parseInt(n, 10) || 0);
  if (nMaj < 22 || (nMaj === 22 && nMin < 5)) {
    return { ok: false, skipped: true, reason: 'node_version_too_old' };
  }
  try {
    const cm = await loadCrossmemModule(toolkitDir);
    if (cm && typeof cm.ensureCoreDaemonRunning === 'function') {
      const res = await cm.ensureCoreDaemonRunning({
        binScript: loc.bin,
      });
      if (res?.ok && !res.alreadyRunning && typeof logFn === 'function') {
        logFn(`[CrossMem Core] Started unified daemon on 127.0.0.1:${res.port || getCrossmemUiPort()} (pid=${res.pid || res.spawnedPid || '?'})`);
      }
      return res;
    }
  } catch (err) {
    if (typeof logFn === 'function') logFn(`[CrossMem Core] ensureCoreDaemonRunning fallback: ${String(err?.message || err).slice(0, 140)}`);
  }
  return ensureCrossmemWebUi(toolkitDir);
}

/**
 * Returns unified CrossMem Core Daemon health, Codex Topbar attach state,
 * live Codex 5h/1w quota, and shared cross-IDE bookmark summary.
 */
export async function getCrossmemCoreDaemonInfo(toolkitDir) {
  const uiPort = getCrossmemUiPort();
  const uiUrl = `http://127.0.0.1:${uiPort}`;
  let health = { running: false, port: uiPort };
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 1200);
    const r = await fetch(`${uiUrl}/api/daemon/health`, { signal: ctrl.signal });
    clearTimeout(tid);
    if (r.ok) {
      const d = await r.json().catch(() => null);
      if (d?.ok && d.daemon === 'crossmem-core' && !isForeignOwnerId(d.ownerId, CURRENT_OWNER_ID)) {
        health = { running: true, ...d };
      }
    }
  } catch {}

  let codexQuota = { ok: true, available: false, source: 'codex', windows: [] };
  if (health.running) {
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 1200);
      const r = await fetch(`${uiUrl}/api/quota?source=codex`, { signal: ctrl.signal });
      clearTimeout(tid);
      if (r.ok) codexQuota = await r.json().catch(() => codexQuota);
    } catch {}
  } else {
    try {
      const cm = await loadCrossmemModule(toolkitDir);
      if (cm && typeof cm.readCodexLiveQuota === 'function') {
        codexQuota = cm.readCodexLiveQuota(cm.loadConfig ? cm.loadConfig() : {});
      }
    } catch {}
  }

  let bookmarksCount = 0;
  try {
    const bm = await getCrossmemBookmarks(toolkitDir, { limit: 200 });
    bookmarksCount = Number(bm?.count || 0);
  } catch {}

  return {
    ok: true,
    daemon: health,
    codexQuota,
    bookmarksCount,
  };
}

/**
 * Reads shared cross-IDE bookmarks (AntiGravity + Codex + Claude) from CrossMem Core Daemon
 * or direct SQLite fallback.
 */
export async function getCrossmemBookmarks(toolkitDir, opts = {}) {
  const qs = new URLSearchParams();
  if (opts.sessionUid) qs.set('sessionUid', String(opts.sessionUid));
  if (opts.source) qs.set('source', String(opts.source));
  if (opts.limit) qs.set('limit', String(opts.limit));
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 1200);
    const r = await fetch(`${getCrossmemUiUrl()}/api/bookmarks${qs.toString() ? `?${qs.toString()}` : ''}`, { signal: ctrl.signal });
    clearTimeout(tid);
    if (r.ok) return await r.json();
  } catch {}

  try {
    const cm = await loadCrossmemModule(toolkitDir);
    if (cm && typeof cm.openDatabase === 'function' && typeof cm.listBookmarks === 'function') {
      const { dbPath } = cm.getPaths();
      const db = cm.openDatabase(dbPath);
      try {
        return cm.listBookmarks(db, {
          sessionUid: opts.sessionUid || '',
          source: opts.source || '',
          limit: Number(opts.limit || 100),
        });
      } finally {
        try { db.close(); } catch {}
      }
    }
  } catch {}
  return { ok: true, count: 0, items: [] };
}

/**
 * Non-blockingly mirrors AntiGravity Features bookmarks (`backups/bookmarks.json`) into
 * CrossMem's shared cross-IDE SQLite `bookmarks` table so they are visible across all IDEs.
 */
export async function mirrorBookmarksStoreToCrossmem(toolkitDir, bookmarksStore = {}) {
  if (!bookmarksStore || typeof bookmarksStore !== 'object') return { ok: true, synced: 0 };
  const entries = [];
  for (const [cid, rec] of Object.entries(bookmarksStore)) {
    if (!rec || typeof rec !== 'object' || !rec.items || typeof rec.items !== 'object') continue;
    const sessionUid = cid.includes(':') ? cid : `agy:${cid}`;
    for (const [key, bm] of Object.entries(rec.items)) {
      if (!bm || typeof bm !== 'object') continue;
      const anchorText = String(bm.preview || bm.text || bm.note || key).trim().slice(0, 220);
      if (!anchorText) continue;
      const id = `bm_agy_${crypto.createHash('sha1').update(`${sessionUid}|${key}`).digest('hex').slice(0, 12)}`;
      entries.push({
        id,
        sessionUid,
        source: 'agy',
        role: bm.role === 'assistant' || bm.role === 'agent' ? 'assistant' : 'user',
        anchorText,
        note: String(bm.note || '').trim().slice(0, 160),
      });
    }
  }
  if (!entries.length) return { ok: true, synced: 0 };

  let synced = 0;
  // Fast path: write via direct SQLite in one pass (avoids N HTTP roundtrips when mirroring large bookmark files)
  try {
    const cm = await loadCrossmemModule(toolkitDir);
    if (cm && typeof cm.openDatabase === 'function' && typeof cm.saveBookmark === 'function') {
      const { dbPath } = cm.getPaths();
      const db = cm.openDatabase(dbPath);
      try {
        for (const item of entries) {
          const r = cm.saveBookmark(db, item);
          if (r?.ok) synced += 1;
        }
        return { ok: true, synced };
      } finally {
        try { db.close(); } catch {}
      }
    }
  } catch {}
  return { ok: false, synced };
}
