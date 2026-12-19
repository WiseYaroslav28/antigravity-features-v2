const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync, execFileSync, spawn } = require('child_process');

// Защита от SIGTERM/SIGHUP со стороны macOS loginwindow и Linux-сессии после закрытия AntiGravity
if (process.platform === 'darwin' || process.platform === 'linux') {
  process.on('SIGTERM', () => {});
  process.on('SIGHUP', () => {});
  process.on('SIGINT', () => {});
}

const username = process.env.USERNAME || process.env.USER || path.basename(os.homedir());
const isMac = process.platform === 'darwin';
const isLinux = process.platform === 'linux';
const APP_DIR_CACHE_FILE = path.join(__dirname, 'backups', 'app-dir.json');

function resolveMacAppBundle() {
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
  return candidates.find(c => normalizeLinuxAppDir(c)) || '/usr/share/antigravity';
}

function resolveLinuxExePath(appDir) {
  const candidates = [
    path.join(appDir, 'antigravity'),
    path.join(appDir, 'Antigravity'),
    path.join(appDir, 'bin', 'antigravity'),
    '/usr/bin/antigravity',
    '/usr/local/bin/antigravity'
  ];
  return candidates.find(p => fs.existsSync(p)) || path.join(appDir, 'antigravity');
}

const APP_DIR = isMac
  ? resolveMacAppBundle()
  : (isLinux
      ? resolveLinuxAppDir()
      : path.join('C:', 'Users', username, 'AppData', 'Local', 'Programs', 'Antigravity'));
const EXE_PATH = isMac
  ? path.join(APP_DIR, 'Contents', 'MacOS', 'Antigravity')
  : (isLinux ? resolveLinuxExePath(APP_DIR) : path.join(APP_DIR, 'Antigravity.exe'));
const ASAR_PATH = isMac
  ? path.join(APP_DIR, 'Contents', 'Resources', 'app.asar')
  : path.join(APP_DIR, 'resources', 'app.asar');
const BAK_PATH = isMac
  ? path.join(APP_DIR, 'Contents', 'Resources', 'app.asar.bak')
  : path.join(APP_DIR, 'resources', 'app.asar.bak');
const PATCHED_PATH = path.join(__dirname, 'app.asar.patched');
const HASH_FILE = path.join(__dirname, 'backups', 'patch-hash.json');
const LOCALIZATION_FILE = path.join(__dirname, 'localization_injected.js');
const AUTO_PATCHER_FILE = path.join(__dirname, 'auto_patcher.cjs');
const LOG_FILE = path.join(__dirname, 'features_v2.log');
const PID_FILE = path.join(__dirname, 'backups', 'exit-patcher.pid');
const MAC_UPDATER_PID_FILE = path.join(__dirname, 'backups', 'mac-updater.pid');
const UNINSTALL_LOCK_FILE = path.join(__dirname, 'backups', 'uninstalling.lock');
const isRestartMode = process.argv.includes('--restart');

function isMacUpdaterActive() {
  if (!isMac || !fs.existsSync(MAC_UPDATER_PID_FILE)) return false;
  try {
    const macPid = parseInt(fs.readFileSync(MAC_UPDATER_PID_FILE, 'utf8').trim(), 10);
    if (macPid > 0 && macPid !== process.pid) {
      process.kill(macPid, 0);
      return true;
    }
  } catch (e) {}
  return false;
}

if (fs.existsSync(UNINSTALL_LOCK_FILE) || isMacUpdaterActive()) {
  process.exit(0);
}

if (isRestartMode && fs.existsSync(PID_FILE)) {
  // Disarm any running silent exit-patcher so --restart does not race with it on exit
  try {
    const oldPid = parseInt(fs.readFileSync(PID_FILE, 'utf8').trim(), 10);
    if (oldPid > 0 && oldPid !== process.pid) {
      try { process.kill(oldPid, 'SIGTERM'); } catch (e) {}
    }
    fs.unlinkSync(PID_FILE);
  } catch (e) {}
} else if (!isRestartMode && fs.existsSync(PID_FILE)) {
  try {
    const existingPid = parseInt(fs.readFileSync(PID_FILE, 'utf8').trim(), 10);
    if (existingPid > 0 && existingPid !== process.pid) {
      process.kill(existingPid, 0);
      process.exit(0);
    }
  } catch (e) {}
}
if (!isRestartMode) {
  try {
    fs.mkdirSync(path.dirname(PID_FILE), { recursive: true });
    fs.writeFileSync(PID_FILE, String(process.pid), 'utf8');
  } catch (e) {}
  process.on('exit', cleanupPidFile);
}

function log(msg) {
  try {
    const timestamp = new Date().toISOString();
    fs.appendFileSync(LOG_FILE, `[${timestamp}] [ExitPatcher] ${msg}\n`);
  } catch (e) {}
}

let trackedWinPids = null;

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    // EPERM means the process still exists under different privileges
    return Boolean(e && e.code === 'EPERM');
  }
}

function fetchWindowsAntigravityPids() {
  // Primary: PowerShell Get-Process uses NtQuerySystemInformation directly — ZERO WMI / ZERO WmiPrvSE.exe CPU!
  try {
    const out = execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        "(Get-Process -Name 'Antigravity' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Id) -join ','"
      ],
      { encoding: 'utf8', windowsHide: true, timeout: 5000 }
    );
    const pids = String(out || '')
      .trim()
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => Number.isInteger(n) && n > 0);
    return { ok: true, pids };
  } catch (psErr) {
    // Fallback ONLY if powershell.exe is blocked by corporate policy: parse tasklist CSV once
    try {
      const output = execFileSync(
        'tasklist',
        ['/FI', 'IMAGENAME eq Antigravity.exe', '/FO', 'CSV', '/NH'],
        { encoding: 'utf8', windowsHide: true, timeout: 4000 }
      );
      const pids = [];
      for (const line of String(output || '').split(/\r?\n/)) {
        const m = line.match(/^"Antigravity\.exe"\s*,\s*"(\d+)"/i);
        if (m) {
          const n = parseInt(m[1], 10);
          if (Number.isInteger(n) && n > 0) pids.push(n);
        }
      }
      return { ok: true, pids };
    } catch (tlErr) {
      return { ok: false, pids: [] };
    }
  }
}

function isAntigravityRunning() {
  try {
    if (isMac || isLinux) {
      const out = execSync(`pgrep -f "${EXE_PATH}"`, { encoding: 'utf8' }).trim();
      return out.length > 0;
    } else {
      // Fast path (~0.01ms, 0 child processes, 0 WMI): check cached Antigravity.exe PIDs via process.kill(pid, 0)
      if (Array.isArray(trackedWinPids) && trackedWinPids.length > 0) {
        trackedWinPids = trackedWinPids.filter(isPidAlive);
        if (trackedWinPids.length > 0) return true;
      }
      // Refresh PID list ONLY on first start or after all tracked PIDs exited (catches secondary windows)
      const res = fetchWindowsAntigravityPids();
      if (!res.ok) return true; // Fail safe: transient errors must never trigger false exit in silent mode
      trackedWinPids = res.pids;
      return trackedWinPids.length > 0;
    }
  } catch (e) {
    // On POSIX, pgrep exits with code 1 when no process matches; on Windows, transient errors fail safe.
    if ((isMac || isLinux) && e && e.status === 1) return false;
    return true;
  }
}

function relaunchAntigravity() {
  log("Relaunching AntiGravity cleanly (HTTP hot-reload mode, no CDP port needed)...");
  if (isMac) {
    const child = spawn('open', ['-a', APP_DIR], {
      detached: true,
      stdio: 'ignore'
    });
    child.unref();
  } else if (fs.existsSync(EXE_PATH)) {
    if (!isLinux) {
      // Activate via Windows Shell (`explorer.exe`) so Antigravity.exe never inherits
      // a foreign MSIX ProcessAUMID (such as OpenAI.Codex_2p2nqsd0c76g0!App) onto the taskbar.
      try {
        const child = spawn('explorer.exe', [EXE_PATH], {
          detached: true,
          stdio: 'ignore',
          windowsHide: false
        });
        child.unref();
        return;
      } catch (e) {}
    }
    const child = spawn(EXE_PATH, [], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false
    });
    child.unref();
  }
}

function applyAsarWithRetry() {
  if (fs.existsSync(UNINSTALL_LOCK_FILE)) {
    log("Uninstall lock detected; aborting exit-patcher.");
    return false;
  }
  if (isMacUpdaterActive()) {
    log("mac_updater.cjs is actively updating AntiGravity.app; deferring patching to mac_updater.");
    return false;
  }
  let currentIsAlreadyPatched = false;
  let readAsarOk = false;
  let savedHash = null;
  const loadSavedHash = () => {
    try {
      if (fs.existsSync(HASH_FILE)) return JSON.parse(fs.readFileSync(HASH_FILE, 'utf8'));
    } catch (e) {}
    return null;
  };
  let preloadedPatchedBuf = null;
  try {
    if (fs.existsSync(ASAR_PATH)) {
      const currentBuf = fs.readFileSync(ASAR_PATH);
      readAsarOk = true;
      currentIsAlreadyPatched = currentBuf.includes('// BEGIN ANTIGRAVITY TRANSLATION INJECTION');
      if (!currentIsAlreadyPatched) {
        let canReusePrebuilt = false;
        savedHash = loadSavedHash();
        try {
          if (savedHash && savedHash.origSha256 && savedHash.sha256 && fs.existsSync(PATCHED_PATH)) {
            const curSha = crypto.createHash('sha256').update(currentBuf).digest('hex');
            const locSha = fs.existsSync(LOCALIZATION_FILE)
              ? crypto.createHash('sha256').update(fs.readFileSync(LOCALIZATION_FILE)).digest('hex')
              : '';
            const patcherSha = fs.existsSync(AUTO_PATCHER_FILE)
              ? crypto.createHash('sha256').update(fs.readFileSync(AUTO_PATCHER_FILE)).digest('hex')
              : '';
            const locMatches = Boolean(savedHash.locSha256 && locSha && savedHash.locSha256 === locSha);
            const patcherMatches = Boolean(savedHash.patcherSha256 && patcherSha && savedHash.patcherSha256 === patcherSha);
            if (savedHash.origSha256 === curSha && locMatches && patcherMatches) {
              const pBuf = fs.readFileSync(PATCHED_PATH);
              const pSha = crypto.createHash('sha256').update(pBuf).digest('hex');
              if (pBuf.length === savedHash.size && pSha === savedHash.sha256) {
                preloadedPatchedBuf = pBuf;
                canReusePrebuilt = true;
                log("Reusing SHA-256 verified prebuilt app.asar.patched matching current app.asar (instant apply).");
              }
            }
          }
        } catch (e) {}
        if (!canReusePrebuilt) {
          log("Detected fresh unpatched app.asar on exit; rebuilding app.asar.patched from new version first...");
          try {
            execFileSync(process.execPath, [AUTO_PATCHER_FILE, '--build-only'], { stdio: 'ignore', windowsHide: true, timeout: 120_000 });
            savedHash = loadSavedHash();
            preloadedPatchedBuf = null;
          } catch (rebuildErr) {
            log(`Rebuild failed for fresh app.asar (${rebuildErr.message}); aborting copy to avoid overwriting new IDE version with stale app.asar.patched.`);
            return false;
          }
        }
      }
    }
  } catch (e) {
    log(`Failed to read current app.asar (${e.message}); aborting copy for safety.`);
    return false;
  }

  if (!fs.existsSync(PATCHED_PATH)) {
    log("No app.asar.patched found; skipping copy.");
    return false;
  }
  try {
    if (!savedHash) savedHash = loadSavedHash();
    const pBuf = preloadedPatchedBuf || fs.readFileSync(PATCHED_PATH);
    if (!pBuf.includes('// BEGIN ANTIGRAVITY TRANSLATION INJECTION')) {
      log("app.asar.patched missing injection marker; aborting copy to protect app.asar.");
      return false;
    }
    if (savedHash && savedHash.sha256) {
      const actualSha = crypto.createHash('sha256').update(pBuf).digest('hex');
      if (actualSha !== savedHash.sha256 || (savedHash.size && pBuf.length !== savedHash.size)) {
        log("app.asar.patched SHA-256 mismatch against patch-hash.json (incomplete/corrupt build); aborting copy.");
        return false;
      }
    }
  } catch (e) {
    log(`Failed to verify app.asar.patched: ${e.message}`);
    return false;
  }
  if (readAsarOk && !currentIsAlreadyPatched && fs.existsSync(ASAR_PATH)) {
    try { fs.copyFileSync(ASAR_PATH, BAK_PATH); } catch (e) {}
  }
  const tryApplyViaPkexec = () => {
    if (!isLinux || !isRestartMode) return false;
    if (!process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) return false;
    try {
      execFileSync('pkexec', ['cp', PATCHED_PATH, ASAR_PATH], { stdio: 'ignore', timeout: 30000 });
      log('Successfully applied app.asar.patched to system app.asar via pkexec!');
      return true;
    } catch (pkErr) {
      log(`Linux pkexec apply skipped or cancelled (${pkErr.code || pkErr.message}).`);
      return false;
    }
  };
  let lastCopyErr = null;
  for (let i = 0; i < 12; i++) {
    try {
      fs.copyFileSync(PATCHED_PATH, ASAR_PATH);
      log(`Successfully applied app.asar.patched to app.asar (attempt ${i + 1})!`);
      if (isMac && fs.existsSync(APP_DIR)) {
        try {
          // Поиск постоянного локального сертификата Code Signing в Keychain (сохраняет TCC-доступы macOS)
          const resolveMacCodesignIdentity = () => {
            const preferred = (process.env.AGY_CODESIGN_IDENTITY || '').trim();
            const candidates = [
              ...(preferred ? [preferred] : []),
              'Antigravity Local',
              'Antigravity Patcher',
              'Antigravity Code Signing'
            ];
            try {
              const out = execSync('security find-identity -v -p codesigning 2>/dev/null || true', { encoding: 'utf8', timeout: 5000 });
              for (const name of candidates) {
                const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                if (new RegExp(`"${escaped}"`).test(out)) return name;
              }
            } catch (e) {}
            return '-';
          };
          const fwDir = path.join(APP_DIR, 'Contents', 'Frameworks');
          const elFwDir = path.join(fwDir, 'Electron Framework.framework', 'Versions', 'A');
          const signBundleWithIdentity = (identity) => {
            const signArg = identity === '-' ? '-' : `'${identity.replace(/'/g, "'\\''")}'`;
            const tsFlag = identity === '-' ? '' : ' --timestamp=none';
            try { execSync(`trap '' TERM HUP INT; codesign --force${tsFlag} --sign ${signArg} "${path.join(elFwDir, 'Libraries')}"/*.dylib 2>/dev/null || true`, { stdio: 'ignore' }); } catch(e) {}
            try { execSync(`trap '' TERM HUP INT; codesign --force${tsFlag} --sign ${signArg} "${path.join(elFwDir, 'Helpers')}"/* 2>/dev/null || true`, { stdio: 'ignore' }); } catch(e) {}
            try { execSync(`trap '' TERM HUP INT; find "${fwDir}" -name "*.framework" -exec codesign --force${tsFlag} --sign ${signArg} {} \\; 2>/dev/null || true`, { stdio: 'ignore' }); } catch(e) {}
            try { execSync(`trap '' TERM HUP INT; find "${fwDir}" -name "*.app" -exec codesign --force${tsFlag} --sign ${signArg} {} \\; 2>/dev/null || true`, { stdio: 'ignore' }); } catch(e) {}
            execSync(`trap '' TERM HUP INT; codesign --force${tsFlag} --sign ${signArg} "${APP_DIR}"`, { stdio: 'ignore' });
          };
          const signIdentity = resolveMacCodesignIdentity();
          try {
            signBundleWithIdentity(signIdentity);
          } catch (idErr) {
            if (signIdentity !== '-') {
              log(`Signing with "${signIdentity}" failed (${idErr.message}), falling back to ad-hoc...`);
              signBundleWithIdentity('-');
            } else {
              throw idErr;
            }
          }
          try { execSync(`trap '' TERM HUP INT; xattr -cr "${APP_DIR}"`, { stdio: 'ignore' }); } catch(e) {}
          log(`Successfully re-signed app bundle via inside-out codesign (${signIdentity === '-' ? 'ad-hoc' : `Keychain: "${signIdentity}"`})!`);
        } catch (csErr) {
          log(`codesign warning: ${csErr.message}`);
        }
      }
      return true;
    } catch (err) {
      lastCopyErr = err;
      // Issue #34: On Linux, EACCES/EPERM on system-owned app.asar will never clear via retries.
      if (isLinux && (err.code === 'EACCES' || err.code === 'EPERM')) {
        if (tryApplyViaPkexec()) return true;
        log("Skipping automatic app.asar apply: system install requires root permissions (EACCES). Run 'sudo bash ~/.antigravity-features-v2/install.sh' once to apply.");
        return false;
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
    }
  }
  log(`Failed to copy app.asar.patched after 12 attempts: ${lastCopyErr ? (lastCopyErr.code || lastCopyErr.message) : 'unknown error'}`);
  return false;
}

function cleanupPidFile() {
  if (isRestartMode) return;
  try {
    if (fs.existsSync(PID_FILE) && String(fs.readFileSync(PID_FILE, 'utf8')).trim() === String(process.pid)) {
      fs.unlinkSync(PID_FILE);
    }
  } catch (e) {}
}

if (isRestartMode) {
  log("1-Click Restart mode initiated! Closing AntiGravity...");
  setTimeout(() => {
    try {
      if (isMac) {
        execSync(`pkill -f "${EXE_PATH}" || killall Antigravity`, { stdio: 'ignore' });
      } else if (isLinux) {
        execSync(`pkill -f "${EXE_PATH}" || true`, { stdio: 'ignore' });
      } else {
        // NEVER pass /T here: exit_patcher.cjs lives inside Antigravity.exe -> language_server -> node(index.js),
        // so /T kills exit_patcher.cjs itself before applyAsarWithRetry() or relaunchAntigravity() can run!
        execFileSync('taskkill', ['/F', '/IM', 'Antigravity.exe'], { stdio: 'ignore', windowsHide: true, timeout: 8000 });
      }
    } catch (e) {}

    // Prime PID cache once after taskkill so subsequent ticks use 0.01ms process.kill(pid, 0)
    trackedWinPids = null;
    let attempts = 0;
    const waitInterval = setInterval(() => {
      attempts++;
      if (!isAntigravityRunning() || attempts >= 15) {
        clearInterval(waitInterval);
        applyAsarWithRetry();
        relaunchAntigravity();
        process.exit(0);
      }
    }, 400);
  }, 300);
} else {
  log("Silent exit-patcher armed (zero-WMI PID monitor). Waiting for AntiGravity to close normally...");
  let consecutiveStopped = 0;
  const checkInterval = setInterval(() => {
    try {
      if (!isAntigravityRunning()) {
        consecutiveStopped++;
        if (consecutiveStopped >= 2) {
          clearInterval(checkInterval);
          log("AntiGravity closed by user. Applying app.asar.patched now...");
          applyAsarWithRetry();
          cleanupPidFile();
          process.exit(0);
        }
      } else {
        consecutiveStopped = 0;
      }
    } catch (e) {}
  }, 2000);
}
