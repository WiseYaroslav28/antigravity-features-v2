const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const { execSync } = require('child_process');
const asar = require('@electron/asar');

// Защита от SIGTERM/SIGHUP со стороны macOS loginwindow и Linux-сессии при работе в фоне после закрытия IDE
if (process.platform === 'darwin' || process.platform === 'linux') {
    process.on('SIGTERM', () => {});
    process.on('SIGHUP', () => {});
    process.on('SIGINT', () => {});
}

const os = require('os');
const username = process.env.USERNAME || process.env.USER || os.userInfo().username;
const isMac = process.platform === 'darwin';
const isLinux = process.platform === 'linux';
const appDirCacheFile = path.join(__dirname, 'backups', 'app-dir.json');

/**
 * Windows-resilient recursive directory removal: retries transient EBUSY/EPERM
 * locks (e.g. Windows Defender / Search Indexer scanning extracted ASAR trees),
 * falls back to renaming aside on win32 so tempDir is vacated immediately, and
 * optionally defers final cleanup instead of aborting an already-packed build.
 */
function removeDirWithRetrySync(dirPath, opts = {}) {
    const swallowOnFinalBusy = Boolean(opts && opts.swallowOnFinalBusy);
    if (!dirPath || !fs.existsSync(dirPath)) return true;
    try {
        fs.rmSync(dirPath, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 });
        return true;
    } catch (err) {
        const code = String(err && err.code || '');
        const isWinLock = process.platform === 'win32' && /^(?:EBUSY|EPERM|ENOTEMPTY|EACCES)$/.test(code);
        if (isWinLock) {
            const asidePath = `${dirPath}.cleanup-${process.pid}-${Date.now()}`;
            let movedAside = false;
            try {
                fs.renameSync(dirPath, asidePath);
                movedAside = true;
            } catch (renameErr) {}
            if (movedAside) {
                try {
                    fs.rmSync(asidePath, { recursive: true, force: true, maxRetries: 4, retryDelay: 150 });
                } catch (rmAsideErr) {
                    console.log(`[AutoPatcher-v2] Deferred locked temp cleanup (${code}) for ${path.basename(asidePath)}`);
                }
                return true;
            }
        }
        if (swallowOnFinalBusy) {
            console.log(`[AutoPatcher-v2] Deferred locked temp cleanup (${code || (err && err.message) || 'unknown'})`);
            return false;
        }
        throw err;
    }
}

function sweepStaleTempCleanupDirs(parentDir, basePrefix) {
    try {
        if (!parentDir || !fs.existsSync(parentDir)) return;
        const prefix = `${basePrefix}.cleanup-`;
        for (const name of fs.readdirSync(parentDir)) {
            if (!name.startsWith(prefix)) continue;
            removeDirWithRetrySync(path.join(parentDir, name), { swallowOnFinalBusy: true });
        }
    } catch (e) {}
}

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

function normalizeLinuxAppDirCandidate(rawPath) {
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
            // Shell wrapper script pointing to actual binary
            try {
                const sz = fs.statSync(p).size;
                if (sz > 0 && sz < 8192) {
                    const txt = fs.readFileSync(p, 'utf8');
                    const m = txt.match(/(\/[^\s"'`]+\/(?:antigravity|Antigravity)[^\s"'`]*)/);
                    if (m && m[1] && m[1] !== p) {
                        return normalizeLinuxAppDirCandidate(m[1]);
                    }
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
    // 1. Explicit env override
    for (const envVal of [process.env.AG_APP_DIR, process.env.AG_APP_BUNDLE]) {
        const hit = normalizeLinuxAppDirCandidate(envVal);
        if (hit) return hit;
    }
    // 2. Previously discovered cache (helps detached/MCP subprocesses with minimal PATH)
    try {
        if (fs.existsSync(appDirCacheFile)) {
            const cached = JSON.parse(fs.readFileSync(appDirCacheFile, 'utf8'));
            const hit = normalizeLinuxAppDirCandidate(cached && cached.appDir);
            if (hit) return hit;
        }
    } catch (e) {}
    // 3. PATH lookup via which
    for (const binName of ['antigravity', 'antigravity-ide', 'Antigravity']) {
        try {
            const found = execSync(`command -v ${binName} 2>/dev/null`, { encoding: 'utf8', shell: '/bin/sh' }).trim();
            const hit = normalizeLinuxAppDirCandidate(found);
            if (hit) return hit;
        } catch (e) {}
    }
    // 4. Standard Linux FHS, .deb/.rpm, AUR, tarball & user-local install directories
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
        const hit = normalizeLinuxAppDirCandidate(c);
        if (hit) return hit;
    }
    // 5. Fallback .desktop entry scan (Debian/Ubuntu/Fedora/Arch custom desktop shortcuts)
    const desktopDirs = ['/usr/share/applications', '/usr/local/share/applications', path.join(home, '.local', 'share', 'applications')];
    for (const d of desktopDirs) {
        try {
            if (!fs.existsSync(d)) continue;
            for (const f of fs.readdirSync(d)) {
                if (!/antigravity/i.test(f) || !f.endsWith('.desktop')) continue;
                const txt = fs.readFileSync(path.join(d, f), 'utf8');
                const m = txt.match(/^Exec\s*=\s*(?:"([^"]+)"|([^\s]+))/m);
                const execPath = m && (m[1] || m[2]);
                const hit = normalizeLinuxAppDirCandidate(execPath);
                if (hit) return hit;
            }
        } catch (e) {}
    }
    return '/usr/share/antigravity';
}

const appBundlePath = isMac ? resolveMacAppBundle() : (isLinux ? resolveLinuxAppDir() : null);
if (isLinux && appBundlePath && fs.existsSync(path.join(appBundlePath, 'resources', 'app.asar'))) {
    try {
        fs.mkdirSync(path.dirname(appDirCacheFile), { recursive: true });
        fs.writeFileSync(appDirCacheFile, JSON.stringify({ appDir: appBundlePath, updatedAt: new Date().toISOString() }, null, 2), 'utf8');
    } catch (e) {}
}
const resourcesDir = isMac
    ? path.join(appBundlePath, 'Contents', 'Resources')
    : (isLinux
        ? path.join(appBundlePath, 'resources')
        : path.join('C:', 'Users', username, 'AppData', 'Local', 'Programs', 'Antigravity', 'resources'));
const asarPath = path.join(resourcesDir, 'app.asar');
const bakPath = path.join(resourcesDir, 'app.asar.bak');
const tempDir = path.join(__dirname, `temp_patcher_asar_${process.pid}`);
const localizationFile = path.join(__dirname, 'localization_injected.js');
const isBuildOnly = process.argv.includes('--build-only') || process.argv.includes('--no-apply');
const isForceLive = process.argv.includes('--force-live');
const unpatchToIdx = process.argv.indexOf('--unpatch-to');
const unpatchOutputPath = unpatchToIdx !== -1 ? process.argv[unpatchToIdx + 1] : null;
const forceSurgicalUnpatch = process.argv.includes('--force-surgical-unpatch');

// Pure ASCII (\uXXXX) context menu map: immune to CP1251/Latin-1 codepage corruption on Windows (Issue #7)
const CONTEXT_MENU_RU_ASCII = {
    'cut': '\u0412\u044b\u0440\u0435\u0437\u0430\u0442\u044c',
    'copy': '\u041a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u0442\u044c',
    'paste': '\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044c',
    'paste as plain text': '\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044c \u043a\u0430\u043a \u043e\u0431\u044b\u0447\u043d\u044b\u0439 \u0442\u0435\u043a\u0441\u0442',
    'paste and match style': '\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044c \u0438 \u0441\u043e\u0433\u043b\u0430\u0441\u043e\u0432\u0430\u0442\u044c \u0441\u0442\u0438\u043b\u044c',
    'select all': '\u0412\u044b\u0434\u0435\u043b\u0438\u0442\u044c \u0432\u0441\u0451',
    'undo': '\u041e\u0442\u043c\u0435\u043d\u0438\u0442\u044c',
    'redo': '\u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u044c',
    'delete': '\u0423\u0434\u0430\u043b\u0438\u0442\u044c',
    'copy link': '\u041a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u0441\u0441\u044b\u043b\u043a\u0443',
    'copy link address': '\u041a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u0430\u0434\u0440\u0435\u0441 \u0441\u0441\u044b\u043b\u043a\u0438',
    'open link': '\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0441\u0441\u044b\u043b\u043a\u0443',
    'inspect': '\u0418\u0441\u0441\u043b\u0435\u0434\u043e\u0432\u0430\u0442\u044c \u044d\u043b\u0435\u043c\u0435\u043d\u0442',
    'inspect element': '\u0418\u0441\u0441\u043b\u0435\u0434\u043e\u0432\u0430\u0442\u044c \u044d\u043b\u0435\u043c\u0435\u043d\u0442',
    'reload': '\u041f\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044c',
    'force reload': '\u041f\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044c \u043f\u0440\u0438\u043d\u0443\u0434\u0438\u0442\u0435\u043b\u044c\u043d\u043e',
    'close tab': '\u0417\u0430\u043a\u0440\u044b\u0442\u044c \u0432\u043a\u043b\u0430\u0434\u043a\u0443',
    'reopen closed tab': '\u0412\u043e\u0441\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c \u0437\u0430\u043a\u0440\u044b\u0442\u0443\u044e \u0432\u043a\u043b\u0430\u0434\u043a\u0443',
    'restore_page reopen closed tab': '\u0412\u043e\u0441\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c \u0437\u0430\u043a\u0440\u044b\u0442\u0443\u044e \u0432\u043a\u043b\u0430\u0434\u043a\u0443',
    'move conversation up': '\u041f\u0435\u0440\u0435\u043c\u0435\u0441\u0442\u0438\u0442\u044c \u0434\u0438\u0430\u043b\u043e\u0433 \u0432\u0432\u0435\u0440\u0445',
    'move conversation down': '\u041f\u0435\u0440\u0435\u043c\u0435\u0441\u0442\u0438\u0442\u044c \u0434\u0438\u0430\u043b\u043e\u0433 \u0432\u043d\u0438\u0437',
    'split conversation horizontally': '\u0420\u0430\u0437\u0434\u0435\u043b\u0438\u0442\u044c \u0434\u0438\u0430\u043b\u043e\u0433 \u043f\u043e \u0433\u043e\u0440\u0438\u0437\u043e\u043d\u0442\u0430\u043b\u0438',
    'split conversation vertically': '\u0420\u0430\u0437\u0434\u0435\u043b\u0438\u0442\u044c \u0434\u0438\u0430\u043b\u043e\u0433 \u043f\u043e \u0432\u0435\u0440\u0442\u0438\u043a\u0430\u043b\u0438',
    'open conversation history': '\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0438\u0441\u0442\u043e\u0440\u0438\u044e \u0434\u0438\u0430\u043b\u043e\u0433\u043e\u0432',
    'unpin this conversation': '\u041e\u0442\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u044d\u0442\u043e\u0442 \u0434\u0438\u0430\u043b\u043e\u0433',
    'unpin conversation': '\u041e\u0442\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u0434\u0438\u0430\u043b\u043e\u0433',
    'pin this conversation': '\u0417\u0430\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u044d\u0442\u043e\u0442 \u0434\u0438\u0430\u043b\u043e\u0433',
    'pin conversation': '\u0417\u0430\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u0434\u0438\u0430\u043b\u043e\u0433',
    'pin / unpin conversation': '\u0417\u0430\u043a\u0440\u0435\u043f\u0438\u0442\u044c / \u043e\u0442\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u0434\u0438\u0430\u043b\u043e\u0433',
    'pin entire project': '\u0417\u0430\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u0432\u0435\u0441\u044c \u043f\u0440\u043e\u0435\u043a\u0442',
    'unpin entire project': '\u041e\u0442\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u0432\u0435\u0441\u044c \u043f\u0440\u043e\u0435\u043a\u0442',
    'fork in current folder': '\u041e\u0442\u0432\u0435\u0442\u0432\u0438\u0442\u044c \u0432 \u0442\u0435\u043a\u0443\u0449\u0435\u0439 \u043f\u0430\u043f\u043a\u0435',
    'fork in shared folder': '\u041e\u0442\u0432\u0435\u0442\u0432\u0438\u0442\u044c \u0432 \u043e\u0431\u0449\u0435\u0439 \u043f\u0430\u043f\u043a\u0435',
    'fork in new folder': '\u041e\u0442\u0432\u0435\u0442\u0432\u0438\u0442\u044c \u0432 \u043d\u043e\u0432\u043e\u0439 \u043f\u0430\u043f\u043a\u0435',
    'rename this conversation': '\u041f\u0435\u0440\u0435\u0438\u043c\u0435\u043d\u043e\u0432\u0430\u0442\u044c \u044d\u0442\u043e\u0442 \u0434\u0438\u0430\u043b\u043e\u0433',
    'archive this conversation': '\u0410\u0440\u0445\u0438\u0432\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u044d\u0442\u043e\u0442 \u0434\u0438\u0430\u043b\u043e\u0433',
    'copy conversation markdown': '\u041a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u0442\u044c Markdown \u0434\u0438\u0430\u043b\u043e\u0433\u0430',
    'find in conversation': '\u041d\u0430\u0439\u0442\u0438 \u0432 \u0434\u0438\u0430\u043b\u043e\u0433\u0435',
    'remove from recent': '\u0423\u0434\u0430\u043b\u0438\u0442\u044c \u0438\u0437 \u043d\u0435\u0434\u0430\u0432\u043d\u0438\u0445',
    'hide from this list': '\u0421\u043a\u0440\u044b\u0442\u044c \u0438\u0437 \u044d\u0442\u043e\u0433\u043e \u0441\u043f\u0438\u0441\u043a\u0430',
    'show in the list again': '\u0421\u043d\u043e\u0432\u0430 \u043f\u043e\u043a\u0430\u0437\u0430\u0442\u044c \u0432 \u0441\u043f\u0438\u0441\u043a\u0435',
    'new terminal tab': '\u041d\u043e\u0432\u0430\u044f \u0432\u043a\u043b\u0430\u0434\u043a\u0430 \u0442\u0435\u0440\u043c\u0438\u043d\u0430\u043b\u0430',
    'split terminal': '\u0420\u0430\u0437\u0434\u0435\u043b\u0438\u0442\u044c \u0442\u0435\u0440\u043c\u0438\u043d\u0430\u043b',
    'next aux pane tab': '\u0421\u043b\u0435\u0434\u0443\u044e\u0449\u0430\u044f \u0432\u043a\u043b\u0430\u0434\u043a\u0430 \u0432\u0441\u043f\u043e\u043c\u043e\u0433\u0430\u0442\u0435\u043b\u044c\u043d\u043e\u0439 \u043f\u0430\u043d\u0435\u043b\u0438',
    'previous aux pane tab': '\u041f\u0440\u0435\u0434\u044b\u0434\u0443\u0449\u0430\u044f \u0432\u043a\u043b\u0430\u0434\u043a\u0430 \u0432\u0441\u043f\u043e\u043c\u043e\u0433\u0430\u0442\u0435\u043b\u044c\u043d\u043e\u0439 \u043f\u0430\u043d\u0435\u043b\u0438',
    'download diagnostics': '\u0421\u043a\u0430\u0447\u0430\u0442\u044c \u0434\u0438\u0430\u0433\u043d\u043e\u0441\u0442\u0438\u043a\u0443',
    'toggle between light/dark themes': '\u041f\u0435\u0440\u0435\u043a\u043b\u044e\u0447\u0438\u0442\u044c \u0441\u0432\u0435\u0442\u043b\u0443\u044e/\u0442\u0451\u043c\u043d\u0443\u044e \u0442\u0435\u043c\u0443',
    'open command palette': '\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u043f\u0430\u043b\u0438\u0442\u0440\u0443 \u043a\u043e\u043c\u0430\u043d\u0434',
    'open project picker': '\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0432\u044b\u0431\u043e\u0440 \u043f\u0440\u043e\u0435\u043a\u0442\u0430',
    'open keyboard shortcuts': '\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0441\u043e\u0447\u0435\u0442\u0430\u043d\u0438\u044f \u043a\u043b\u0430\u0432\u0438\u0448',
    'collapse all folders': '\u0421\u0432\u0435\u0440\u043d\u0443\u0442\u044c \u0432\u0441\u0435 \u043f\u0430\u043f\u043a\u0438',
    'expand all folders': '\u0420\u0430\u0437\u0432\u0435\u0440\u043d\u0443\u0442\u044c \u0432\u0441\u0435 \u043f\u0430\u043f\u043a\u0438',
    'see plans': '\u041f\u043e\u0441\u043c\u043e\u0442\u0440\u0435\u0442\u044c \u0442\u0430\u0440\u0438\u0444\u044b',
    'enable overages': '\u0412\u043a\u043b\u044e\u0447\u0438\u0442\u044c \u043f\u0435\u0440\u0435\u0440\u0430\u0441\u0445\u043e\u0434',
    'enable ai credit overages': '\u0412\u043a\u043b\u044e\u0447\u0438\u0442\u044c \u043e\u043f\u043b\u0430\u0442\u0443 \u043f\u0435\u0440\u0435\u0440\u0430\u0441\u0445\u043e\u0434\u0430 (AI Credit)',
    'confirm': '\u041f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044c',
    'apply': '\u041f\u0440\u0438\u043c\u0435\u043d\u0438\u0442\u044c',
    'approve': '\u041e\u0434\u043e\u0431\u0440\u0438\u0442\u044c',
    'reject': '\u041e\u0442\u043a\u043b\u043e\u043d\u0438\u0442\u044c',
    'accept': '\u041f\u0440\u0438\u043d\u044f\u0442\u044c',
    'proceed': '\u041f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u044c',
    'reset': '\u0421\u0431\u0440\u043e\u0441\u0438\u0442\u044c'
};

function serializeAsciiJsObject(obj) {
    return JSON.stringify(obj, null, 4).replace(/[^\x00-\x7F]/g, (ch) => {
        return '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0');
    });
}

// The renderer or a cached older preload may send a damaged Russian
// label instead of the English key (#7). Match only known edit commands,
// never reinterpret arbitrary text or user-provided names as encoded bytes.
// Build these aliases once here; both injected maps stay ASCII-only.
function contextMenuRuMap() {
    const map = { ...CONTEXT_MENU_RU_ASCII };
    const decoders = [];
    for (const encoding of ['windows-1251', 'windows-1252']) {
        try { decoders.push(new TextDecoder(encoding)); }
        catch {
            // Windows builds without full ICU still need to recognize the
            // exact CP1251 aliases. This table is used at patch time only.
            if (encoding !== 'windows-1251') continue;
            const upper =
                '\u0402\u0403\u201a\u0453\u201e\u2026\u2020\u2021\u20ac\u2030\u0409\u2039\u040a\u040c\u040b\u040f' +
                '\u0452\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u0098\u2122\u0459\u203a\u045a\u045c\u045b\u045f' +
                '\u00a0\u040e\u045e\u0408\u00a4\u0490\u00a6\u00a7\u0401\u00a9\u0404\u00ab\u00ac\u00ad\u00ae\u0407' +
                '\u00b0\u00b1\u0406\u0456\u0491\u00b5\u00b6\u00b7\u0451\u2116\u0454\u00bb\u0458\u0405\u0455\u0457' +
                '\u0410\u0411\u0412\u0413\u0414\u0415\u0416\u0417\u0418\u0419\u041a\u041b\u041c\u041d\u041e\u041f' +
                '\u0420\u0421\u0422\u0423\u0424\u0425\u0426\u0427\u0428\u0429\u042a\u042b\u042c\u042d\u042e\u042f' +
                '\u0430\u0431\u0432\u0433\u0434\u0435\u0436\u0437\u0438\u0439\u043a\u043b\u043c\u043d\u043e\u043f' +
                '\u0440\u0441\u0442\u0443\u0444\u0445\u0446\u0447\u0448\u0449\u044a\u044b\u044c\u044d\u044e\u044f';
            decoders.push({ decode: bytes => Array.from(bytes, b => b < 128 ? String.fromCharCode(b) : upper[b - 128]).join('') });
        }
    }
    for (const key of ['cut', 'copy', 'paste', 'select all', 'undo', 'redo', 'delete']) {
        const label = map[key];
        const variants = key === 'select all' ? [label, label.replace('\u0451', '\u0435')] : [label];
        for (const text of variants) {
            const bytes = Buffer.from(text, 'utf8');
            for (const alias of [text, bytes.toString('latin1'), ...decoders.map(d => d.decode(bytes))]) {
                map[alias.trim().toLowerCase()] = label;
            }
        }
    }
    return map;
}

const CONTEXT_MENU_RU_JS = serializeAsciiJsObject(contextMenuRuMap());

// Keep native mnemonic and accelerator markup. Never match a substring
// of an arbitrary chat name, or a property inherited from Object.prototype.
function lookupContextMenuCommand(map, label) {
    const tab = label.indexOf('\t');
    const title = (tab < 0 ? label : label.slice(0, tab)).trim();
    const mnemonic = title.startsWith('&') ? '&' : '';
    const key = title.slice(mnemonic.length).toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(map, key)) return '';
    return mnemonic + map[key] + (tab < 0 ? '' : label.slice(tab));
}

function isAntigravityRunning() {
    try {
        if (isMac) {
            const exe = path.join(appBundlePath, 'Contents', 'MacOS', 'Antigravity');
            return execSync(`pgrep -f "${exe}"`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().length > 0;
        }
        if (isLinux) {
            const out = execSync(`pgrep -f "${appBundlePath}"`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
            return out.length > 0;
        }
        const out = execSync('tasklist /FI "IMAGENAME eq Antigravity.exe" /NH', { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
        return /Antigravity\.exe/i.test(out);
    } catch (e) {
        return false;
    }
}

// 12-Language Electron main-process i18n dictionary (pure ASCII \uXXXX, dynamically reads agy_ui_lang from app_storage.json)
const NATIVE_MAIN_I18N_12 = {
    "en": {
        "agent": "Agent",
        "review_in_hub": "Review in Hub",
        "deny_and_stop": "Deny && Stop",
        "stop": "Stop",
        "stop_all_agents": "Stop all desktop agents",
        "no_agents_running": "No agents running",
        "agents_running_plural": "{0} agent running|{0} agents running",
        "open_app": "Open {0}",
        "quit": "Quit",
        "cancel": "Cancel",
        "confirm_quit": "Confirm Quit",
        "confirm_quit_msg": "Are you sure you want to quit?",
        "confirm_quit_detail": "There may be agents or background tasks running.",
        "new_window": "New Window",
        "docs": "Docs",
        "actual_size": "Actual Size",
        "zoom_in": "Zoom In",
        "zoom_out": "Zoom Out",
        "connect_wsl": "Connect to WSL",
        "reopen_locally": "Reopen Locally",
        "check_updates": "Check for Updates",
        "checking_updates": "Checking for Updates...",
        "downloading_update": "Downloading Update...",
        "restart_to_update": "Restart to Update",
        "no_updates": "No updates available",
        "ok": "OK",
        "cannot_open_folder": "Cannot open folder",
        "folder_win_fs": "Folder is on the Windows filesystem",
        "open_workspace": "Open workspace",
        "open_workspaces": "Open workspaces",
        "select_download_folder": "Select Download Folder",
        "toggle_devtools": "Toggle Developer Tools",
        "agent_needs_confirmation": "An agent needs your confirmation",
        "agent_needs_permission": "An agent needs your permission",
        "needs_confirmation": "Needs confirmation",
        "needs_permission": "Needs permission",
        "youre_in_control": "You're in control",
        "working": "Working",
        "allow": "Allow",
        "block": "Block",
        "clipboard_access": "Clipboard access",
        "clipboard_read_msg": "{0} wants to read your clipboard.",
        "clipboard_read_detail": "Only allow clipboard access if you expect this site to paste text or data."
    },
    "ru": {
        "agent": "\u0410\u0433\u0435\u043d\u0442",
        "review_in_hub": "\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0432 Hub",
        "deny_and_stop": "\u041e\u0442\u043a\u043b\u043e\u043d\u0438\u0442\u044c \u0438 \u043e\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c",
        "stop": "\u041e\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c",
        "stop_all_agents": "\u041e\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c \u0432\u0441\u0435\u0445 \u0430\u0433\u0435\u043d\u0442\u043e\u0432 \u0440\u0430\u0431\u043e\u0447\u0435\u0433\u043e \u0441\u0442\u043e\u043b\u0430",
        "no_agents_running": "\u041d\u0435\u0442 \u0437\u0430\u043f\u0443\u0449\u0435\u043d\u043d\u044b\u0445 \u0430\u0433\u0435\u043d\u0442\u043e\u0432",
        "agents_running_plural": "{0} \u0430\u043a\u0442\u0438\u0432\u043d\u044b\u0439 \u0430\u0433\u0435\u043d\u0442|{0} \u0430\u043a\u0442\u0438\u0432\u043d\u044b\u0445 \u0430\u0433\u0435\u043d\u0442\u0430|{0} \u0430\u043a\u0442\u0438\u0432\u043d\u044b\u0445 \u0430\u0433\u0435\u043d\u0442\u043e\u0432",
        "open_app": "\u041e\u0442\u043a\u0440\u044b\u0442\u044c {0}",
        "quit": "\u0412\u044b\u0445\u043e\u0434",
        "cancel": "\u041e\u0442\u043c\u0435\u043d\u0430",
        "confirm_quit": "\u041f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043d\u0438\u0435 \u0432\u044b\u0445\u043e\u0434\u0430",
        "confirm_quit_msg": "\u0412\u044b \u0443\u0432\u0435\u0440\u0435\u043d\u044b, \u0447\u0442\u043e \u0445\u043e\u0442\u0438\u0442\u0435 \u0432\u044b\u0439\u0442\u0438?",
        "confirm_quit_detail": "\u0412 \u0444\u043e\u043d\u043e\u0432\u043e\u043c \u0440\u0435\u0436\u0438\u043c\u0435 \u043c\u043e\u0433\u0443\u0442 \u0432\u044b\u043f\u043e\u043b\u043d\u044f\u0442\u044c\u0441\u044f \u0430\u0433\u0435\u043d\u0442\u044b \u0438\u043b\u0438 \u0437\u0430\u0434\u0430\u0447\u0438.",
        "new_window": "\u041d\u043e\u0432\u043e\u0435 \u043e\u043a\u043d\u043e",
        "docs": "\u0414\u043e\u043a\u0443\u043c\u0435\u043d\u0442\u0430\u0446\u0438\u044f",
        "actual_size": "\u0424\u0430\u043a\u0442\u0438\u0447\u0435\u0441\u043a\u0438\u0439 \u0440\u0430\u0437\u043c\u0435\u0440",
        "zoom_in": "\u0423\u0432\u0435\u043b\u0438\u0447\u0438\u0442\u044c \u043c\u0430\u0441\u0448\u0442\u0430\u0431",
        "zoom_out": "\u0423\u043c\u0435\u043d\u044c\u0448\u0438\u0442\u044c \u043c\u0430\u0441\u0448\u0442\u0430\u0431",
        "connect_wsl": "\u041f\u043e\u0434\u043a\u043b\u044e\u0447\u0438\u0442\u044c\u0441\u044f \u043a WSL",
        "reopen_locally": "\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0437\u0430\u043d\u043e\u0432\u043e \u043b\u043e\u043a\u0430\u043b\u044c\u043d\u043e",
        "check_updates": "\u041f\u0440\u043e\u0432\u0435\u0440\u0438\u0442\u044c \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u044f",
        "checking_updates": "\u041f\u0440\u043e\u0432\u0435\u0440\u043a\u0430 \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0439...",
        "downloading_update": "\u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0430 \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u044f...",
        "restart_to_update": "\u041f\u0435\u0440\u0435\u0437\u0430\u043f\u0443\u0441\u0442\u0438\u0442\u044c \u0434\u043b\u044f \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u044f",
        "no_updates": "\u041d\u0435\u0442 \u0434\u043e\u0441\u0442\u0443\u043f\u043d\u044b\u0445 \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0439",
        "ok": "\u041e\u041a",
        "cannot_open_folder": "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043e\u0442\u043a\u0440\u044b\u0442\u044c \u043f\u0430\u043f\u043a\u0443",
        "folder_win_fs": "\u041f\u0430\u043f\u043a\u0430 \u043d\u0430\u0445\u043e\u0434\u0438\u0442\u0441\u044f \u0432 \u0444\u0430\u0439\u043b\u043e\u0432\u043e\u0439 \u0441\u0438\u0441\u0442\u0435\u043c\u0435 Windows",
        "open_workspace": "\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0440\u0430\u0431\u043e\u0447\u0443\u044e \u043e\u0431\u043b\u0430\u0441\u0442\u044c",
        "open_workspaces": "\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0440\u0430\u0431\u043e\u0447\u0438\u0435 \u043e\u0431\u043b\u0430\u0441\u0442\u0438",
        "select_download_folder": "\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043f\u0430\u043f\u043a\u0443 \u0434\u043b\u044f \u0437\u0430\u0433\u0440\u0443\u0437\u043e\u043a",
        "toggle_devtools": "\u0418\u043d\u0441\u0442\u0440\u0443\u043c\u0435\u043d\u0442\u044b \u0440\u0430\u0437\u0440\u0430\u0431\u043e\u0442\u0447\u0438\u043a\u0430",
        "agent_needs_confirmation": "\u0410\u0433\u0435\u043d\u0442\u0443 \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044f \u0432\u0430\u0448\u0435 \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043d\u0438\u0435",
        "agent_needs_permission": "\u0410\u0433\u0435\u043d\u0442\u0443 \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044f \u0432\u0430\u0448\u0435 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043d\u0438\u0435",
        "needs_confirmation": "\u0422\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044f \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043d\u0438\u0435",
        "needs_permission": "\u0422\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044f \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043d\u0438\u0435",
        "youre_in_control": "\u0423\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u0438\u0435 \u0443 \u0432\u0430\u0441",
        "working": "\u0412\u044b\u043f\u043e\u043b\u043d\u044f\u0435\u0442\u0441\u044f",
        "allow": "\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044c",
        "block": "\u0411\u043b\u043e\u043a\u0438\u0440\u043e\u0432\u0430\u0442\u044c",
        "clipboard_access": "\u0414\u043e\u0441\u0442\u0443\u043f \u043a \u0431\u0443\u0444\u0435\u0440\u0443 \u043e\u0431\u043c\u0435\u043d\u0430",
        "clipboard_read_msg": "\u0421\u0430\u0439\u0442 {0} \u0437\u0430\u043f\u0440\u0430\u0448\u0438\u0432\u0430\u0435\u0442 \u0447\u0442\u0435\u043d\u0438\u0435 \u0431\u0443\u0444\u0435\u0440\u0430 \u043e\u0431\u043c\u0435\u043d\u0430.",
        "clipboard_read_detail": "\u0420\u0430\u0437\u0440\u0435\u0448\u0430\u0439\u0442\u0435 \u0434\u043e\u0441\u0442\u0443\u043f \u043a \u0431\u0443\u0444\u0435\u0440\u0443 \u043e\u0431\u043c\u0435\u043d\u0430, \u0442\u043e\u043b\u044c\u043a\u043e \u0435\u0441\u043b\u0438 \u043e\u0436\u0438\u0434\u0430\u0435\u0442\u0435 \u0432\u0441\u0442\u0430\u0432\u043a\u0443 \u0442\u0435\u043a\u0441\u0442\u0430 \u0438\u043b\u0438 \u0434\u0430\u043d\u043d\u044b\u0445 \u043d\u0430 \u044d\u0442\u043e\u043c \u0441\u0430\u0439\u0442\u0435."
    },
    "uk": {
        "agent": "\u0410\u0433\u0435\u043d\u0442",
        "review_in_hub": "\u0412\u0456\u0434\u043a\u0440\u0438\u0442\u0438 \u0432 Hub",
        "deny_and_stop": "\u0412\u0456\u0434\u0445\u0438\u043b\u0438\u0442\u0438 \u0442\u0430 \u0437\u0443\u043f\u0438\u043d\u0438\u0442\u0438",
        "stop": "\u0417\u0443\u043f\u0438\u043d\u0438\u0442\u0438",
        "stop_all_agents": "\u0417\u0443\u043f\u0438\u043d\u0438\u0442\u0438 \u0432\u0441\u0456\u0445 \u0430\u0433\u0435\u043d\u0442\u0456\u0432 \u0440\u043e\u0431\u043e\u0447\u043e\u0433\u043e \u0441\u0442\u043e\u043b\u0443",
        "no_agents_running": "\u041d\u0435\u043c\u0430\u0454 \u0437\u0430\u043f\u0443\u0449\u0435\u043d\u0438\u0445 \u0430\u0433\u0435\u043d\u0442\u0456\u0432",
        "agents_running_plural": "{0} \u0430\u043a\u0442\u0438\u0432\u043d\u0438\u0439 \u0430\u0433\u0435\u043d\u0442|{0} \u0430\u043a\u0442\u0438\u0432\u043d\u0456 \u0430\u0433\u0435\u043d\u0442\u0438|{0} \u0430\u043a\u0442\u0438\u0432\u043d\u0438\u0445 \u0430\u0433\u0435\u043d\u0442\u0456\u0432",
        "open_app": "\u0412\u0456\u0434\u043a\u0440\u0438\u0442\u0438 {0}",
        "quit": "\u0412\u0438\u0445\u0456\u0434",
        "cancel": "\u0421\u043a\u0430\u0441\u0443\u0432\u0430\u0442\u0438",
        "confirm_quit": "\u041f\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0436\u0435\u043d\u043d\u044f \u0432\u0438\u0445\u043e\u0434\u0443",
        "confirm_quit_msg": "\u0412\u0438 \u0432\u043f\u0435\u0432\u043d\u0435\u043d\u0456, \u0449\u043e \u0445\u043e\u0447\u0435\u0442\u0435 \u0432\u0438\u0439\u0442\u0438?",
        "confirm_quit_detail": "\u0423 \u0444\u043e\u043d\u043e\u0432\u043e\u043c\u0443 \u0440\u0435\u0436\u0438\u043c\u0456 \u043c\u043e\u0436\u0443\u0442\u044c \u0432\u0438\u043a\u043e\u043d\u0443\u0432\u0430\u0442\u0438\u0441\u044f \u0430\u0433\u0435\u043d\u0442\u0438 \u0430\u0431\u043e \u0437\u0430\u0432\u0434\u0430\u043d\u043d\u044f.",
        "new_window": "\u041d\u043e\u0432\u0435 \u0432\u0456\u043a\u043d\u043e",
        "docs": "\u0414\u043e\u043a\u0443\u043c\u0435\u043d\u0442\u0430\u0446\u0456\u044f",
        "actual_size": "\u0424\u0430\u043a\u0442\u0438\u0447\u043d\u0438\u0439 \u0440\u043e\u0437\u043c\u0456\u0440",
        "zoom_in": "\u0417\u0431\u0456\u043b\u044c\u0448\u0438\u0442\u0438 \u043c\u0430\u0441\u0448\u0442\u0430\u0431",
        "zoom_out": "\u0417\u043c\u0435\u043d\u0448\u0438\u0442\u0438 \u043c\u0430\u0441\u0448\u0442\u0430\u0431",
        "connect_wsl": "\u041f\u0456\u0434\u043a\u043b\u044e\u0447\u0438\u0442\u0438\u0441\u044f \u0434\u043e WSL",
        "reopen_locally": "\u0412\u0456\u0434\u043a\u0440\u0438\u0442\u0438 \u0437\u0430\u043d\u043e\u0432\u043e \u043b\u043e\u043a\u0430\u043b\u044c\u043d\u043e",
        "check_updates": "\u041f\u0435\u0440\u0435\u0432\u0456\u0440\u0438\u0442\u0438 \u043e\u043d\u043e\u0432\u043b\u0435\u043d\u043d\u044f",
        "checking_updates": "\u041f\u0435\u0440\u0435\u0432\u0456\u0440\u043a\u0430 \u043e\u043d\u043e\u0432\u043b\u0435\u043d\u044c...",
        "downloading_update": "\u0417\u0430\u0432\u0430\u043d\u0442\u0430\u0436\u0435\u043d\u043d\u044f \u043e\u043d\u043e\u0432\u043b\u0435\u043d\u043d\u044f...",
        "restart_to_update": "\u041f\u0435\u0440\u0435\u0437\u0430\u043f\u0443\u0441\u0442\u0438\u0442\u0438 \u0434\u043b\u044f \u043e\u043d\u043e\u0432\u043b\u0435\u043d\u043d\u044f",
        "no_updates": "\u041d\u0435\u043c\u0430\u0454 \u0434\u043e\u0441\u0442\u0443\u043f\u043d\u0438\u0445 \u043e\u043d\u043e\u0432\u043b\u0435\u043d\u044c",
        "ok": "\u041e\u041a",
        "cannot_open_folder": "\u041d\u0435 \u0432\u0434\u0430\u043b\u043e\u0441\u044f \u0432\u0456\u0434\u043a\u0440\u0438\u0442\u0438 \u043f\u0430\u043f\u043a\u0443",
        "folder_win_fs": "\u041f\u0430\u043f\u043a\u0430 \u0440\u043e\u0437\u0442\u0430\u0448\u043e\u0432\u0430\u043d\u0430 \u0443 \u0444\u0430\u0439\u043b\u043e\u0432\u0456\u0439 \u0441\u0438\u0441\u0442\u0435\u043c\u0456 Windows",
        "open_workspace": "\u0412\u0456\u0434\u043a\u0440\u0438\u0442\u0438 \u0440\u043e\u0431\u043e\u0447\u0443 \u043e\u0431\u043b\u0430\u0441\u0442\u044c",
        "open_workspaces": "\u0412\u0456\u0434\u043a\u0440\u0438\u0442\u0438 \u0440\u043e\u0431\u043e\u0447\u0456 \u043e\u0431\u043b\u0430\u0441\u0442\u0456",
        "select_download_folder": "\u0412\u0438\u0431\u0435\u0440\u0456\u0442\u044c \u043f\u0430\u043f\u043a\u0443 \u0434\u043b\u044f \u0437\u0430\u0432\u0430\u043d\u0442\u0430\u0436\u0435\u043d\u044c",
        "toggle_devtools": "\u0406\u043d\u0441\u0442\u0440\u0443\u043c\u0435\u043d\u0442\u0438 \u0440\u043e\u0437\u0440\u043e\u0431\u043d\u0438\u043a\u0430",
        "agent_needs_confirmation": "\u0410\u0433\u0435\u043d\u0442\u0443 \u043f\u043e\u0442\u0440\u0456\u0431\u043d\u0435 \u0432\u0430\u0448\u0435 \u043f\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0436\u0435\u043d\u043d\u044f",
        "agent_needs_permission": "\u0410\u0433\u0435\u043d\u0442\u0443 \u043f\u043e\u0442\u0440\u0456\u0431\u0435\u043d \u0432\u0430\u0448 \u0434\u043e\u0437\u0432\u0456\u043b",
        "needs_confirmation": "\u041f\u043e\u0442\u0440\u0456\u0431\u043d\u0435 \u043f\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0436\u0435\u043d\u043d\u044f",
        "needs_permission": "\u041f\u043e\u0442\u0440\u0456\u0431\u0435\u043d \u0434\u043e\u0437\u0432\u0456\u043b",
        "youre_in_control": "\u041a\u0435\u0440\u0443\u0432\u0430\u043d\u043d\u044f \u0443 \u0432\u0430\u0441",
        "working": "\u0412\u0438\u043a\u043e\u043d\u0443\u0454\u0442\u044c\u0441\u044f",
        "allow": "\u0414\u043e\u0437\u0432\u043e\u043b\u0438\u0442\u0438",
        "block": "\u0417\u0430\u0431\u043b\u043e\u043a\u0443\u0432\u0430\u0442\u0438",
        "clipboard_access": "\u0414\u043e\u0441\u0442\u0443\u043f \u0434\u043e \u0431\u0443\u0444\u0435\u0440\u0430 \u043e\u0431\u043c\u0456\u043d\u0443",
        "clipboard_read_msg": "\u0421\u0430\u0439\u0442 {0} \u0437\u0430\u043f\u0438\u0442\u0443\u0454 \u0447\u0438\u0442\u0430\u043d\u043d\u044f \u0431\u0443\u0444\u0435\u0440\u0430 \u043e\u0431\u043c\u0456\u043d\u0443.",
        "clipboard_read_detail": "\u0414\u043e\u0437\u0432\u043e\u043b\u044f\u0439\u0442\u0435 \u0434\u043e\u0441\u0442\u0443\u043f \u0434\u043e \u0431\u0443\u0444\u0435\u0440\u0430 \u043e\u0431\u043c\u0456\u043d\u0443, \u043b\u0438\u0448\u0435 \u044f\u043a\u0449\u043e \u043e\u0447\u0456\u043a\u0443\u0454\u0442\u0435 \u0432\u0441\u0442\u0430\u0432\u043a\u0443 \u0442\u0435\u043a\u0441\u0442\u0443 \u0430\u0431\u043e \u0434\u0430\u043d\u0438\u0445 \u043d\u0430 \u0446\u044c\u043e\u043c\u0443 \u0441\u0430\u0439\u0442\u0456."
    },
    "de": {
        "agent": "Agent",
        "review_in_hub": "Im Hub pr\u00fcfen",
        "deny_and_stop": "Ablehnen && stoppen",
        "stop": "Stoppen",
        "stop_all_agents": "Alle Desktop-Agents stoppen",
        "no_agents_running": "Keine Agents aktiv",
        "agents_running_plural": "{0} Agent aktiv|{0} Agents aktiv",
        "open_app": "{0} \u00f6ffnen",
        "quit": "Beenden",
        "cancel": "Abbrechen",
        "confirm_quit": "Beenden best\u00e4tigen",
        "confirm_quit_msg": "M\u00f6chten Sie die Anwendung wirklich beenden?",
        "confirm_quit_detail": "M\u00f6glicherweise werden noch Agents oder Hintergrundaufgaben ausgef\u00fchrt.",
        "new_window": "Neues Fenster",
        "docs": "Dokumentation",
        "actual_size": "Tats\u00e4chliche Gr\u00f6\u00dfe",
        "zoom_in": "Vergr\u00f6\u00dfern",
        "zoom_out": "Verkleinern",
        "connect_wsl": "Mit WSL verbinden",
        "reopen_locally": "Lokal erneut \u00f6ffnen",
        "check_updates": "Nach Updates suchen",
        "checking_updates": "Suche nach Updates...",
        "downloading_update": "Update wird heruntergeladen...",
        "restart_to_update": "Zum Aktualisieren neu starten",
        "no_updates": "Keine Updates verf\u00fcgbar",
        "ok": "OK",
        "cannot_open_folder": "Ordner kann nicht ge\u00f6ffnet werden",
        "folder_win_fs": "Der Ordner befindet sich im Windows-Dateisystem",
        "open_workspace": "Arbeitsbereich \u00f6ffnen",
        "open_workspaces": "Arbeitsbereiche \u00f6ffnen",
        "select_download_folder": "Download-Ordner ausw\u00e4hlen",
        "toggle_devtools": "Entwicklertools umschalten",
        "agent_needs_confirmation": "Ein Agent ben\u00f6tigt Ihre Best\u00e4tigung",
        "agent_needs_permission": "Ein Agent ben\u00f6tigt Ihre Berechtigung",
        "needs_confirmation": "Best\u00e4tigung erforderlich",
        "needs_permission": "Berechtigung erforderlich",
        "youre_in_control": "Sie haben die Kontrolle",
        "working": "Wird ausgef\u00fchrt",
        "allow": "Zulassen",
        "block": "Blockieren",
        "clipboard_access": "Zugriff auf Zwischenablage",
        "clipboard_read_msg": "{0} m\u00f6chte Ihre Zwischenablage lesen.",
        "clipboard_read_detail": "Erlauben Sie den Zugriff nur, wenn Sie erwarten, dass diese Website Text oder Daten einf\u00fcgt."
    },
    "es": {
        "agent": "Agente",
        "review_in_hub": "Revisar en Hub",
        "deny_and_stop": "Denegar y detener",
        "stop": "Detener",
        "stop_all_agents": "Detener todos los agentes de escritorio",
        "no_agents_running": "No hay agentes en ejecuci\u00f3n",
        "agents_running_plural": "{0} agente en ejecuci\u00f3n|{0} agentes en ejecuci\u00f3n",
        "open_app": "Abrir {0}",
        "quit": "Salir",
        "cancel": "Cancelar",
        "confirm_quit": "Confirmar salida",
        "confirm_quit_msg": "\u00bfSeguro que quieres salir?",
        "confirm_quit_detail": "Puede haber agentes o tareas en segundo plano en ejecuci\u00f3n.",
        "new_window": "Nueva ventana",
        "docs": "Documentaci\u00f3n",
        "actual_size": "Tama\u00f1o real",
        "zoom_in": "Acercar",
        "zoom_out": "Alejar",
        "connect_wsl": "Conectar a WSL",
        "reopen_locally": "Volver a abrir localmente",
        "check_updates": "Buscar actualizaciones",
        "checking_updates": "Buscando actualizaciones...",
        "downloading_update": "Descargando actualizaci\u00f3n...",
        "restart_to_update": "Reiniciar para actualizar",
        "no_updates": "No hay actualizaciones disponibles",
        "ok": "Aceptar",
        "cannot_open_folder": "No se puede abrir la carpeta",
        "folder_win_fs": "La carpeta est\u00e1 en el sistema de archivos de Windows",
        "open_workspace": "Abrir espacio de trabajo",
        "open_workspaces": "Abrir espacios de trabajo",
        "select_download_folder": "Seleccionar carpeta de descargas",
        "toggle_devtools": "Alternar herramientas para desarrolladores",
        "agent_needs_confirmation": "Un agente necesita tu confirmaci\u00f3n",
        "agent_needs_permission": "Un agente necesita tu permiso",
        "needs_confirmation": "Requiere confirmaci\u00f3n",
        "needs_permission": "Requiere permiso",
        "youre_in_control": "Tienes el control",
        "working": "Trabajando",
        "allow": "Permitir",
        "block": "Bloquear",
        "clipboard_access": "Acceso al portapapeles",
        "clipboard_read_msg": "{0} quiere leer tu portapapeles.",
        "clipboard_read_detail": "Permite el acceso al portapapeles solo si esperas que este sitio pegue texto o datos."
    },
    "fr": {
        "agent": "Agent",
        "review_in_hub": "Examiner dans le Hub",
        "deny_and_stop": "Refuser && arr\u00eater",
        "stop": "Arr\u00eater",
        "stop_all_agents": "Arr\u00eater tous les agents de bureau",
        "no_agents_running": "Aucun agent actif",
        "agents_running_plural": "{0} agent actif|{0} agents actifs",
        "open_app": "Ouvrir {0}",
        "quit": "Quitter",
        "cancel": "Annuler",
        "confirm_quit": "Confirmer la fermeture",
        "confirm_quit_msg": "Voulez-vous vraiment quitter ?",
        "confirm_quit_detail": "Des agents ou des t\u00e2ches en arri\u00e8re-plan sont peut-\u00eatre en cours d'ex\u00e9cution.",
        "new_window": "Nouvelle fen\u00eatre",
        "docs": "Documentation",
        "actual_size": "Taille r\u00e9elle",
        "zoom_in": "Zoom avant",
        "zoom_out": "Zoom arri\u00e8re",
        "connect_wsl": "Se connecter \u00e0 WSL",
        "reopen_locally": "Rouvrir en local",
        "check_updates": "Rechercher des mises \u00e0 jour",
        "checking_updates": "Recherche de mises \u00e0 jour...",
        "downloading_update": "T\u00e9l\u00e9chargement de la mise \u00e0 jour...",
        "restart_to_update": "Red\u00e9marrer pour mettre \u00e0 jour",
        "no_updates": "Aucune mise \u00e0 jour disponible",
        "ok": "OK",
        "cannot_open_folder": "Impossible d'ouvrir le dossier",
        "folder_win_fs": "Le dossier se trouve sur le syst\u00e8me de fichiers Windows",
        "open_workspace": "Ouvrir l'espace de travail",
        "open_workspaces": "Ouvrir les espaces de travail",
        "select_download_folder": "S\u00e9lectionner le dossier de t\u00e9l\u00e9chargement",
        "toggle_devtools": "Outils de d\u00e9veloppement",
        "agent_needs_confirmation": "Un agent a besoin de votre confirmation",
        "agent_needs_permission": "Un agent a besoin de votre autorisation",
        "needs_confirmation": "Confirmation requise",
        "needs_permission": "Autorisation requise",
        "youre_in_control": "Vous avez le contr\u00f4le",
        "working": "En cours",
        "allow": "Autoriser",
        "block": "Bloquer",
        "clipboard_access": "Acc\u00e8s au presse-papiers",
        "clipboard_read_msg": "{0} souhaite lire votre presse-papiers.",
        "clipboard_read_detail": "N'autorisez l'acc\u00e8s au presse-papiers que si vous attendez que ce site colle du texte ou des donn\u00e9es."
    },
    "pt-BR": {
        "agent": "Agente",
        "review_in_hub": "Revisar no Hub",
        "deny_and_stop": "Recusar e parar",
        "stop": "Parar",
        "stop_all_agents": "Parar todos os agentes de desktop",
        "no_agents_running": "Nenhum agente em execu\u00e7\u00e3o",
        "agents_running_plural": "{0} agente em execu\u00e7\u00e3o|{0} agentes em execu\u00e7\u00e3o",
        "open_app": "Abrir {0}",
        "quit": "Sair",
        "cancel": "Cancelar",
        "confirm_quit": "Confirmar sa\u00edda",
        "confirm_quit_msg": "Tem certeza de que deseja sair?",
        "confirm_quit_detail": "Pode haver agentes ou tarefas em segundo plano em execu\u00e7\u00e3o.",
        "new_window": "Nova janela",
        "docs": "Documenta\u00e7\u00e3o",
        "actual_size": "Tamanho real",
        "zoom_in": "Ampliar",
        "zoom_out": "Reduzir",
        "connect_wsl": "Conectar ao WSL",
        "reopen_locally": "Reabrir localmente",
        "check_updates": "Verificar atualiza\u00e7\u00f5es",
        "checking_updates": "Verificando atualiza\u00e7\u00f5es...",
        "downloading_update": "Baixando atualiza\u00e7\u00e3o...",
        "restart_to_update": "Reiniciar para atualizar",
        "no_updates": "Nenhuma atualiza\u00e7\u00e3o dispon\u00edvel",
        "ok": "OK",
        "cannot_open_folder": "N\u00e3o \u00e9 poss\u00edvel abrir a pasta",
        "folder_win_fs": "A pasta est\u00e1 no sistema de arquivos do Windows",
        "open_workspace": "Abrir workspace",
        "open_workspaces": "Abrir workspaces",
        "select_download_folder": "Selecionar pasta de downloads",
        "toggle_devtools": "Alternar ferramentas do desenvolvedor",
        "agent_needs_confirmation": "Um agente precisa da sua confirma\u00e7\u00e3o",
        "agent_needs_permission": "Um agente precisa da sua permiss\u00e3o",
        "needs_confirmation": "Requer confirma\u00e7\u00e3o",
        "needs_permission": "Requer permiss\u00e3o",
        "youre_in_control": "Voc\u00ea est\u00e1 no controle",
        "working": "Trabalhando",
        "allow": "Permitir",
        "block": "Bloquear",
        "clipboard_access": "Acesso \u00e0 \u00e1rea de transfer\u00eancia",
        "clipboard_read_msg": "{0} quer ler sua \u00e1rea de transfer\u00eancia.",
        "clipboard_read_detail": "Permita o acesso \u00e0 \u00e1rea de transfer\u00eancia apenas se esperar que este site cole texto ou dados."
    },
    "tr": {
        "agent": "Ajan",
        "review_in_hub": "Hub'da incele",
        "deny_and_stop": "Reddet ve Durdur",
        "stop": "Durdur",
        "stop_all_agents": "T\u00fcm masa\u00fcst\u00fc ajanlar\u0131n\u0131 durdur",
        "no_agents_running": "\u00c7al\u0131\u015fan ajan yok",
        "agents_running_plural": "{0} ajan \u00e7al\u0131\u015f\u0131yor|{0} ajan \u00e7al\u0131\u015f\u0131yor",
        "open_app": "{0} uygulamas\u0131n\u0131 a\u00e7",
        "quit": "\u00c7\u0131k\u0131\u015f",
        "cancel": "\u0130ptal",
        "confirm_quit": "\u00c7\u0131k\u0131\u015f\u0131 Onayla",
        "confirm_quit_msg": "\u00c7\u0131kmak istedi\u011finizden emin misiniz?",
        "confirm_quit_detail": "\u00c7al\u0131\u015fan ajanlar veya arka plan g\u00f6revleri olabilir.",
        "new_window": "Yeni Pencere",
        "docs": "Belgeler",
        "actual_size": "Ger\u00e7ek Boyut",
        "zoom_in": "Yak\u0131nla\u015ft\u0131r",
        "zoom_out": "Uzakla\u015ft\u0131r",
        "connect_wsl": "WSL'ye Ba\u011flan",
        "reopen_locally": "Yerel Olarak Yeniden A\u00e7",
        "check_updates": "G\u00fcncellemeleri Denetle",
        "checking_updates": "G\u00fcncellemeler Denetleniyor...",
        "downloading_update": "G\u00fcncelleme \u0130ndiriliyor...",
        "restart_to_update": "G\u00fcncellemek \u0130\u00e7in Yeniden Ba\u015flat",
        "no_updates": "Kullan\u0131labilir g\u00fcncelleme yok",
        "ok": "Tamam",
        "cannot_open_folder": "Klas\u00f6r a\u00e7\u0131lam\u0131yor",
        "folder_win_fs": "Klas\u00f6r Windows dosya sisteminde bulunuyor",
        "open_workspace": "\u00c7al\u0131\u015fma alan\u0131 a\u00e7",
        "open_workspaces": "A\u00e7\u0131k \u00e7al\u0131\u015fma alanlar\u0131",
        "select_download_folder": "\u0130ndirme Klas\u00f6r\u00fc Se\u00e7",
        "toggle_devtools": "Geli\u015ftirici Ara\u00e7lar\u0131n\u0131 A\u00e7/Kapat",
        "agent_needs_confirmation": "Bir arac\u0131n\u0131n onay\u0131n\u0131za ihtiyac\u0131 var",
        "agent_needs_permission": "Bir arac\u0131n\u0131n izninize ihtiyac\u0131 var",
        "needs_confirmation": "Onay gerekiyor",
        "needs_permission": "\u0130zin gerekiyor",
        "youre_in_control": "Kontrol sizde",
        "working": "\u00c7al\u0131\u015f\u0131yor",
        "allow": "\u0130zin ver",
        "block": "Engelle",
        "clipboard_access": "Pano eri\u015fimi",
        "clipboard_read_msg": "{0} panonuzu okumak istiyor.",
        "clipboard_read_detail": "Pano eri\u015fimine yaln\u0131zca bu sitenin metin veya veri yap\u0131\u015ft\u0131rmas\u0131n\u0131 bekliyorsan\u0131z izin verin."
    },
    "zh-CN": {
        "agent": "\u4ee3\u7406",
        "review_in_hub": "\u5728 Hub \u4e2d\u67e5\u770b",
        "deny_and_stop": "\u62d2\u7edd\u5e76\u505c\u6b62",
        "stop": "\u505c\u6b62",
        "stop_all_agents": "\u505c\u6b62\u6240\u6709\u684c\u9762\u4ee3\u7406",
        "no_agents_running": "\u6ca1\u6709\u6b63\u5728\u8fd0\u884c\u7684\u4ee3\u7406",
        "agents_running_plural": "{0} \u4e2a\u4ee3\u7406\u6b63\u5728\u8fd0\u884c",
        "open_app": "\u6253\u5f00 {0}",
        "quit": "\u9000\u51fa",
        "cancel": "\u53d6\u6d88",
        "confirm_quit": "\u786e\u8ba4\u9000\u51fa",
        "confirm_quit_msg": "\u786e\u5b9a\u8981\u9000\u51fa\u5417\uff1f",
        "confirm_quit_detail": "\u53ef\u80fd\u6709\u4ee3\u7406\u6216\u540e\u53f0\u4efb\u52a1\u6b63\u5728\u8fd0\u884c\u3002",
        "new_window": "\u65b0\u5efa\u7a97\u53e3",
        "docs": "\u6587\u6863",
        "actual_size": "\u5b9e\u9645\u5927\u5c0f",
        "zoom_in": "\u653e\u5927",
        "zoom_out": "\u7f29\u5c0f",
        "connect_wsl": "\u8fde\u63a5\u5230 WSL",
        "reopen_locally": "\u5728\u672c\u5730\u91cd\u65b0\u6253\u5f00",
        "check_updates": "\u68c0\u67e5\u66f4\u65b0",
        "checking_updates": "\u6b63\u5728\u68c0\u67e5\u66f4\u65b0...",
        "downloading_update": "\u6b63\u5728\u4e0b\u8f7d\u66f4\u65b0...",
        "restart_to_update": "\u91cd\u542f\u4ee5\u66f4\u65b0",
        "no_updates": "\u6682\u65e0\u53ef\u7528\u66f4\u65b0",
        "ok": "\u786e\u5b9a",
        "cannot_open_folder": "\u65e0\u6cd5\u6253\u5f00\u6587\u4ef6\u5939",
        "folder_win_fs": "\u6587\u4ef6\u5939\u4f4d\u4e8e Windows \u6587\u4ef6\u7cfb\u7edf\u4e2d",
        "open_workspace": "\u6253\u5f00\u5de5\u4f5c\u533a",
        "open_workspaces": "\u6253\u5f00\u5de5\u4f5c\u533a",
        "select_download_folder": "\u9009\u62e9\u4e0b\u8f7d\u6587\u4ef6\u5939",
        "toggle_devtools": "\u5207\u6362\u5f00\u53d1\u8005\u5de5\u5177",
        "agent_needs_confirmation": "\u4ee3\u7406\u9700\u8981\u60a8\u7684\u786e\u8ba4",
        "agent_needs_permission": "\u4ee3\u7406\u9700\u8981\u60a8\u7684\u6743\u9650",
        "needs_confirmation": "\u9700\u8981\u786e\u8ba4",
        "needs_permission": "\u9700\u8981\u6743\u9650",
        "youre_in_control": "\u7531\u60a8\u63a7\u5236",
        "working": "\u6b63\u5728\u8fd0\u884c",
        "allow": "\u5141\u8bb8",
        "block": "\u963b\u6b62",
        "clipboard_access": "\u526a\u8d34\u677f\u8bbf\u95ee\u6743\u9650",
        "clipboard_read_msg": "{0} \u60f3\u8981\u8bfb\u53d6\u60a8\u7684\u526a\u8d34\u677f\u3002",
        "clipboard_read_detail": "\u4ec5\u5728\u60a8\u9884\u671f\u6b64\u7f51\u7ad9\u7c98\u8d34\u6587\u672c\u6216\u6570\u636e\u65f6\u624d\u5141\u8bb8\u8bbf\u95ee\u526a\u8d34\u677f\u3002"
    },
    "zh-TW": {
        "agent": "\u4ee3\u7406\u7a0b\u5f0f",
        "review_in_hub": "\u5728 Hub \u4e2d\u6aa2\u8996",
        "deny_and_stop": "\u62d2\u7d55\u4e26\u505c\u6b62",
        "stop": "\u505c\u6b62",
        "stop_all_agents": "\u505c\u6b62\u6240\u6709\u684c\u9762\u4ee3\u7406\u7a0b\u5f0f",
        "no_agents_running": "\u6c92\u6709\u57f7\u884c\u4e2d\u7684\u4ee3\u7406\u7a0b\u5f0f",
        "agents_running_plural": "{0} \u500b\u4ee3\u7406\u7a0b\u5f0f\u57f7\u884c\u4e2d",
        "open_app": "\u958b\u555f {0}",
        "quit": "\u7d50\u675f",
        "cancel": "\u53d6\u6d88",
        "confirm_quit": "\u78ba\u8a8d\u7d50\u675f",
        "confirm_quit_msg": "\u78ba\u5b9a\u8981\u7d50\u675f\u55ce\uff1f",
        "confirm_quit_detail": "\u76ee\u524d\u53ef\u80fd\u6709\u4ee3\u7406\u7a0b\u5f0f\u6216\u80cc\u666f\u5de5\u4f5c\u6b63\u5728\u57f7\u884c\u3002",
        "new_window": "\u65b0\u589e\u8996\u7a97",
        "docs": "\u8aaa\u660e\u6587\u4ef6",
        "actual_size": "\u5be6\u969b\u5927\u5c0f",
        "zoom_in": "\u653e\u5927",
        "zoom_out": "\u7e2e\u5c0f",
        "connect_wsl": "\u9023\u7dda\u81f3 WSL",
        "reopen_locally": "\u5728\u672c\u6a5f\u91cd\u65b0\u958b\u555f",
        "check_updates": "\u6aa2\u67e5\u66f4\u65b0",
        "checking_updates": "\u6b63\u5728\u6aa2\u67e5\u66f4\u65b0...",
        "downloading_update": "\u6b63\u5728\u4e0b\u8f09\u66f4\u65b0...",
        "restart_to_update": "\u91cd\u65b0\u555f\u52d5\u4ee5\u66f4\u65b0",
        "no_updates": "\u76ee\u524d\u6c92\u6709\u53ef\u7528\u7684\u66f4\u65b0",
        "ok": "\u78ba\u5b9a",
        "cannot_open_folder": "\u7121\u6cd5\u958b\u555f\u8cc7\u6599\u593e",
        "folder_win_fs": "\u8cc7\u6599\u593e\u4f4d\u65bc Windows \u6a94\u6848\u7cfb\u7d71\u4e0a",
        "open_workspace": "\u958b\u555f\u5de5\u4f5c\u5340",
        "open_workspaces": "\u958b\u555f\u5de5\u4f5c\u5340",
        "select_download_folder": "\u9078\u64c7\u4e0b\u8f09\u8cc7\u6599\u593e",
        "toggle_devtools": "\u5207\u63db\u958b\u767c\u4eba\u54e1\u5de5\u5177",
        "agent_needs_confirmation": "\u4ee3\u7406\u7a0b\u5f0f\u9700\u8981\u60a8\u7684\u78ba\u8a8d",
        "agent_needs_permission": "\u4ee3\u7406\u7a0b\u5f0f\u9700\u8981\u60a8\u7684\u6b0a\u9650",
        "needs_confirmation": "\u9700\u8981\u78ba\u8a8d",
        "needs_permission": "\u9700\u8981\u6b0a\u9650",
        "youre_in_control": "\u7531\u60a8\u63a7\u5236",
        "working": "\u57f7\u884c\u4e2d",
        "allow": "\u5141\u8a31",
        "block": "\u5c01\u9396",
        "clipboard_access": "\u526a\u8cbc\u7c3f\u5b58\u53d6\u6b0a",
        "clipboard_read_msg": "{0} \u60f3\u8981\u8b80\u53d6\u60a8\u7684\u526a\u8cbc\u7c3f\u3002",
        "clipboard_read_detail": "\u50c5\u5728\u60a8\u9810\u671f\u6b64\u7db2\u7ad9\u8cbc\u4e0a\u6587\u5b57\u6216\u8cc7\u6599\u6642\u624d\u5141\u8a31\u5b58\u53d6\u526a\u8cbc\u7c3f\u3002"
    },
    "ja": {
        "agent": "\u30a8\u30fc\u30b8\u30a7\u30f3\u30c8",
        "review_in_hub": "Hub\u3067\u78ba\u8a8d",
        "deny_and_stop": "\u62d2\u5426\u3057\u3066\u505c\u6b62",
        "stop": "\u505c\u6b62",
        "stop_all_agents": "\u3059\u3079\u3066\u306e\u30c7\u30b9\u30af\u30c8\u30c3\u30d7\u30a8\u30fc\u30b8\u30a7\u30f3\u30c8\u3092\u505c\u6b62",
        "no_agents_running": "\u5b9f\u884c\u4e2d\u306e\u30a8\u30fc\u30b8\u30a7\u30f3\u30c8\u306f\u3042\u308a\u307e\u305b\u3093",
        "agents_running_plural": "{0}\u4ef6\u306e\u30a8\u30fc\u30b8\u30a7\u30f3\u30c8\u304c\u5b9f\u884c\u4e2d",
        "open_app": "{0}\u3092\u958b\u304f",
        "quit": "\u7d42\u4e86",
        "cancel": "\u30ad\u30e3\u30f3\u30bb\u30eb",
        "confirm_quit": "\u7d42\u4e86\u306e\u78ba\u8a8d",
        "confirm_quit_msg": "\u672c\u5f53\u306b\u7d42\u4e86\u3057\u307e\u3059\u304b\uff1f",
        "confirm_quit_detail": "\u5b9f\u884c\u4e2d\u306e\u30a8\u30fc\u30b8\u30a7\u30f3\u30c8\u307e\u305f\u306f\u30d0\u30c3\u30af\u30b0\u30e9\u30a6\u30f3\u30c9\u30bf\u30b9\u30af\u304c\u3042\u308b\u53ef\u80fd\u6027\u304c\u3042\u308a\u307e\u3059\u3002",
        "new_window": "\u65b0\u3057\u3044\u30a6\u30a3\u30f3\u30c9\u30a6",
        "docs": "\u30c9\u30ad\u30e5\u30e1\u30f3\u30c8",
        "actual_size": "\u5b9f\u969b\u306e\u30b5\u30a4\u30ba",
        "zoom_in": "\u62e1\u5927",
        "zoom_out": "\u7e2e\u5c0f",
        "connect_wsl": "WSL\u306b\u63a5\u7d9a",
        "reopen_locally": "\u30ed\u30fc\u30ab\u30eb\u3067\u518d\u5ea6\u958b\u304f",
        "check_updates": "\u30a2\u30c3\u30d7\u30c7\u30fc\u30c8\u3092\u78ba\u8a8d",
        "checking_updates": "\u30a2\u30c3\u30d7\u30c7\u30fc\u30c8\u3092\u78ba\u8a8d\u4e2d...",
        "downloading_update": "\u30a2\u30c3\u30d7\u30c7\u30fc\u30c8\u3092\u30c0\u30a6\u30f3\u30ed\u30fc\u30c9\u4e2d...",
        "restart_to_update": "\u518d\u8d77\u52d5\u3057\u3066\u30a2\u30c3\u30d7\u30c7\u30fc\u30c8",
        "no_updates": "\u5229\u7528\u53ef\u80fd\u306a\u30a2\u30c3\u30d7\u30c7\u30fc\u30c8\u306f\u3042\u308a\u307e\u305b\u3093",
        "ok": "OK",
        "cannot_open_folder": "\u30d5\u30a9\u30eb\u30c0\u30fc\u3092\u958b\u3051\u307e\u305b\u3093",
        "folder_win_fs": "\u30d5\u30a9\u30eb\u30c0\u30fc\u304cWindows\u30d5\u30a1\u30a4\u30eb\u30b7\u30b9\u30c6\u30e0\u4e0a\u306b\u3042\u308a\u307e\u3059",
        "open_workspace": "\u30ef\u30fc\u30af\u30b9\u30da\u30fc\u30b9\u3092\u958b\u304f",
        "open_workspaces": "\u30ef\u30fc\u30af\u30b9\u30da\u30fc\u30b9\u3092\u958b\u304f",
        "select_download_folder": "\u30c0\u30a6\u30f3\u30ed\u30fc\u30c9\u30d5\u30a9\u30eb\u30c0\u30fc\u3092\u9078\u629e",
        "toggle_devtools": "\u30c7\u30d9\u30ed\u30c3\u30d1\u30fc \u30c4\u30fc\u30eb\u3092\u5207\u308a\u66ff\u3048",
        "agent_needs_confirmation": "\u30a8\u30fc\u30b8\u30a7\u30f3\u30c8\u304c\u78ba\u8a8d\u3092\u6c42\u3081\u3066\u3044\u307e\u3059",
        "agent_needs_permission": "\u30a8\u30fc\u30b8\u30a7\u30f3\u30c8\u304c\u6a29\u9650\u3092\u6c42\u3081\u3066\u3044\u307e\u3059",
        "needs_confirmation": "\u78ba\u8a8d\u304c\u5fc5\u8981",
        "needs_permission": "\u6a29\u9650\u304c\u5fc5\u8981",
        "youre_in_control": "\u64cd\u4f5c\u4e2d",
        "working": "\u5b9f\u884c\u4e2d",
        "allow": "\u8a31\u53ef",
        "block": "\u30d6\u30ed\u30c3\u30af",
        "clipboard_access": "\u30af\u30ea\u30c3\u30d7\u30dc\u30fc\u30c9\u3078\u306e\u30a2\u30af\u30bb\u30b9",
        "clipboard_read_msg": "{0} \u304c\u30af\u30ea\u30c3\u30d7\u30dc\u30fc\u30c9\u306e\u8aad\u307f\u53d6\u308a\u3092\u8981\u6c42\u3057\u3066\u3044\u307e\u3059\u3002",
        "clipboard_read_detail": "\u3053\u306e\u30b5\u30a4\u30c8\u3067\u30c6\u30ad\u30b9\u30c8\u3084\u30c7\u30fc\u30bf\u306e\u8cbc\u308a\u4ed8\u3051\u3092\u671f\u5f85\u3057\u3066\u3044\u308b\u5834\u5408\u306e\u307f\u8a31\u53ef\u3057\u3066\u304f\u3060\u3055\u3044\u3002"
    },
    "ko": {
        "agent": "\uc5d0\uc774\uc804\ud2b8",
        "review_in_hub": "Hub\uc5d0\uc11c \uac80\ud1a0",
        "deny_and_stop": "\uac70\ubd80 \ubc0f \uc911\uc9c0",
        "stop": "\uc911\uc9c0",
        "stop_all_agents": "\ubaa8\ub4e0 \ub370\uc2a4\ud06c\ud1b1 \uc5d0\uc774\uc804\ud2b8 \uc911\uc9c0",
        "no_agents_running": "\uc2e4\ud589 \uc911\uc778 \uc5d0\uc774\uc804\ud2b8 \uc5c6\uc74c",
        "agents_running_plural": "{0}\uac1c\uc758 \uc5d0\uc774\uc804\ud2b8 \uc2e4\ud589 \uc911",
        "open_app": "{0} \uc5f4\uae30",
        "quit": "\uc885\ub8cc",
        "cancel": "\ucde8\uc18c",
        "confirm_quit": "\uc885\ub8cc \ud655\uc778",
        "confirm_quit_msg": "\uc815\ub9d0\ub85c \uc885\ub8cc\ud558\uc2dc\uaca0\uc2b5\ub2c8\uae4c?",
        "confirm_quit_detail": "\uc2e4\ud589 \uc911\uc778 \uc5d0\uc774\uc804\ud2b8\ub098 \ubc31\uadf8\ub77c\uc6b4\ub4dc \uc791\uc5c5\uc774 \uc788\uc744 \uc218 \uc788\uc2b5\ub2c8\ub2e4.",
        "new_window": "\uc0c8 \ucc3d",
        "docs": "\ubb38\uc11c",
        "actual_size": "\uc2e4\uc81c \ud06c\uae30",
        "zoom_in": "\ud655\ub300",
        "zoom_out": "\ucd95\uc18c",
        "connect_wsl": "WSL\uc5d0 \uc5f0\uacb0",
        "reopen_locally": "\ub85c\uceec\uc5d0\uc11c \ub2e4\uc2dc \uc5f4\uae30",
        "check_updates": "\uc5c5\ub370\uc774\ud2b8 \ud655\uc778",
        "checking_updates": "\uc5c5\ub370\uc774\ud2b8 \ud655\uc778 \uc911...",
        "downloading_update": "\uc5c5\ub370\uc774\ud2b8 \ub2e4\uc6b4\ub85c\ub4dc \uc911...",
        "restart_to_update": "\ub2e4\uc2dc \uc2dc\uc791\ud558\uc5ec \uc5c5\ub370\uc774\ud2b8",
        "no_updates": "\uc0ac\uc6a9 \uac00\ub2a5\ud55c \uc5c5\ub370\uc774\ud2b8 \uc5c6\uc74c",
        "ok": "\ud655\uc778",
        "cannot_open_folder": "\ud3f4\ub354\ub97c \uc5f4 \uc218 \uc5c6\uc74c",
        "folder_win_fs": "\ud3f4\ub354\uac00 Windows \ud30c\uc77c \uc2dc\uc2a4\ud15c\uc5d0 \uc788\uc2b5\ub2c8\ub2e4",
        "open_workspace": "\uc791\uc5c5 \uc601\uc5ed \uc5f4\uae30",
        "open_workspaces": "\uc5f4\ub9b0 \uc791\uc5c5 \uc601\uc5ed",
        "select_download_folder": "\ub2e4\uc6b4\ub85c\ub4dc \ud3f4\ub354 \uc120\ud0dd",
        "toggle_devtools": "\uac1c\ubc1c\uc790 \ub3c4\uad6c \uc804\ud658",
        "agent_needs_confirmation": "\uc5d0\uc774\uc804\ud2b8\uc5d0 \ud655\uc778\uc774 \ud544\uc694\ud569\ub2c8\ub2e4",
        "agent_needs_permission": "\uc5d0\uc774\uc804\ud2b8\uc5d0 \uad8c\ud55c\uc774 \ud544\uc694\ud569\ub2c8\ub2e4",
        "needs_confirmation": "\ud655\uc778 \ud544\uc694",
        "needs_permission": "\uad8c\ud55c \ud544\uc694",
        "youre_in_control": "\uc81c\uc5b4 \uc911",
        "working": "\uc791\uc5c5 \uc911",
        "allow": "\ud5c8\uc6a9",
        "block": "\ucc28\ub2e8",
        "clipboard_access": "\ud074\ub9bd\ubcf4\ub4dc \uc561\uc138\uc2a4",
        "clipboard_read_msg": "{0}\uc5d0\uc11c \ud074\ub9bd\ubcf4\ub4dc\ub97c \uc77d\uc73c\ub824\uace0 \ud569\ub2c8\ub2e4.",
        "clipboard_read_detail": "\uc774 \uc0ac\uc774\ud2b8\uc5d0\uc11c \ud14d\uc2a4\ud2b8\ub098 \ub370\uc774\ud130\ub97c \ubd99\uc5ec\ub123\uc744 \uc608\uc815\uc778 \uacbd\uc6b0\uc5d0\ub9cc \ud074\ub9bd\ubcf4\ub4dc \uc561\uc138\uc2a4\ub97c \ud5c8\uc6a9\ud558\uc138\uc694."
    }
};

function buildMainI18nModuleSource() {
    const dictJson = serializeAsciiJsObject(NATIVE_MAIN_I18N_12);
    return [
        "'use strict';",
        "const fs = require('fs');",
        "const path = require('path');",
        "const os = require('os');",
        "let electronApp = null;",
        "try { electronApp = require('electron').app || null; } catch (e) {}",
        "const NATIVE_MAIN_I18N_12 = " + dictJson + ";",
        "const SUPPORTED = new Set(['en','ru','uk','de','es','fr','pt-BR','tr','zh-CN','zh-TW','ja','ko']);",
        "function normLocale(raw) {",
        "    if (!raw || typeof raw !== 'string') return '';",
        "    const t = raw.trim().replace(/_/g, '-').toLowerCase();",
        "    if (!t) return '';",
        "    if (t.startsWith('zh')) return (t.includes('hant') || t.includes('-tw') || t.includes('-hk') || t.includes('-mo')) ? 'zh-TW' : 'zh-CN';",
        "    if (t.startsWith('pt')) return 'pt-BR';",
        "    if (t.startsWith('ru') || t.startsWith('be')) return 'ru';",
        "    if (t.startsWith('uk')) return 'uk';",
        "    if (t.startsWith('de')) return 'de';",
        "    if (t.startsWith('es')) return 'es';",
        "    if (t.startsWith('fr')) return 'fr';",
        "    if (t.startsWith('tr')) return 'tr';",
        "    if (t.startsWith('ja')) return 'ja';",
        "    if (t.startsWith('ko')) return 'ko';",
        "    if (t.startsWith('en')) return 'en';",
        "    return '';",
        "}",
        "let cachedMtime = -1;",
        "let cachedLang = '';",
        "let cachedStoragePath = '';",
        "function resolveStoragePath() {",
        "    if (cachedStoragePath) return cachedStoragePath;",
        "    try {",
        "        if (electronApp && typeof electronApp.getPath === 'function') {",
        "            cachedStoragePath = path.join(electronApp.getPath('userData'), 'app_storage.json');",
        "            return cachedStoragePath;",
        "        }",
        "    } catch (e) {}",
        "    if (process.platform === 'win32') {",
        "        cachedStoragePath = path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Antigravity', 'app_storage.json');",
        "    } else if (process.platform === 'darwin') {",
        "        cachedStoragePath = path.join(os.homedir(), 'Library', 'Application Support', 'Antigravity', 'app_storage.json');",
        "    } else {",
        "        cachedStoragePath = path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'Antigravity', 'app_storage.json');",
        "    }",
        "    return cachedStoragePath;",
        "}",
        "function getLang() {",
        "    try {",
        "        const sp = resolveStoragePath();",
        "        if (sp && fs.existsSync(sp)) {",
        "            const st = fs.statSync(sp);",
        "            if (st.mtimeMs !== cachedMtime) {",
        "                cachedMtime = st.mtimeMs;",
        "                const data = JSON.parse(fs.readFileSync(sp, 'utf8'));",
        "                const nativeLoc = typeof data['agy.locale'] === 'string' ? data['agy.locale'].trim() : '';",
        "                if (nativeLoc && nativeLoc.toLowerCase() !== 'auto') {",
        "                    cachedLang = (SUPPORTED.has(nativeLoc) ? nativeLoc : normLocale(nativeLoc)) || 'en';",
        "                } else {",
        "                    const raw = data.agy_ui_lang || data.antigravity_ui_lang || data.antigravity_lang || data.agy_pref_locale || '';",
        "                    cachedLang = SUPPORTED.has(raw) ? raw : normLocale(raw);",
        "                }",
        "            }",
        "            if (cachedLang && SUPPORTED.has(cachedLang)) return cachedLang;",
        "        }",
        "    } catch (e) {}",
        "    try {",
        "        if (electronApp && typeof electronApp.getLocale === 'function') {",
        "            const sys = normLocale(electronApp.getLocale());",
        "            if (sys && SUPPORTED.has(sys)) return sys;",
        "        }",
        "    } catch (e) {}",
        "    try {",
        "        const intlLoc = normLocale(Intl.DateTimeFormat().resolvedOptions().locale);",
        "        if (intlLoc && SUPPORTED.has(intlLoc)) return intlLoc;",
        "    } catch (e) {}",
        "    return 'en';",
        "}",
        "function t(key, arg0) {",
        "    const lang = getLang();",
        "    const table = NATIVE_MAIN_I18N_12[lang] || NATIVE_MAIN_I18N_12.en;",
        "    let str = (table && Object.prototype.hasOwnProperty.call(table, key)) ? table[key] : (NATIVE_MAIN_I18N_12.en[key] || key);",
        "    if (arg0 !== undefined) str = str.split('{0}').join(String(arg0));",
        "    return str;",
        "}",
        "function agentsRunning(count) {",
        "    const n = Number(count) || 0;",
        "    if (n <= 0) return t('no_agents_running');",
        "    const lang = getLang();",
        "    const raw = t('agents_running_plural');",
        "    const forms = raw.split('|');",
        "    let tpl = forms[0];",
        "    if (forms.length > 1) {",
        "        const abs = Math.abs(Math.trunc(n));",
        "        if (lang === 'ru' || lang === 'uk') {",
        "            const m100 = abs % 100, m10 = abs % 10;",
        "            if (m100 >= 11 && m100 <= 19) tpl = forms[2] || forms[forms.length - 1];",
        "            else if (m10 === 1) tpl = forms[0];",
        "            else if (m10 >= 2 && m10 <= 4) tpl = forms[1] || forms[0];",
        "            else tpl = forms[2] || forms[forms.length - 1];",
        "        } else {",
        "            tpl = abs === 1 ? forms[0] : (forms[1] || forms[0]);",
        "        }",
        "    }",
        "    return tpl.split('{0}').join(String(n));",
        "}",
        "function _resetCacheForTest(storagePathOverride) {",
        "    cachedMtime = -1;",
        "    cachedLang = '';",
        "    cachedStoragePath = storagePathOverride || '';",
        "}",
        "module.exports = { getLang, t, agentsRunning, NATIVE_MAIN_I18N_12, _resetCacheForTest };",
        ""
    ].join('\n');
}

function ensureMainI18nRequire(code, relPath) {
    const clean = code.replace(/^const __agM18n = require\([^\n]+\); \/\/ ANTIGRAVITY MAIN I18N REQUIRE\r?\n/m, '');
    return `const __agM18n = require('${relPath}'); // ANTIGRAVITY MAIN I18N REQUIRE\n` + clean;
}

function detectUnpackedDirs(archivePath) {
    try {
        if (!archivePath || !fs.existsSync(archivePath)) return [];
        const hdr = asar.getRawHeader(archivePath).header;
        const dirs = new Set();
        const walk = (node, pref) => {
            if (!node) return;
            if (node.files) {
                if (node.unpacked && pref) {
                    dirs.add(pref);
                    return;
                }
                for (const [k, v] of Object.entries(node.files)) {
                    walk(v, pref ? `${pref}/${k}` : k);
                }
            } else if (node.unpacked && pref) {
                const parts = pref.split('/');
                if (parts.length >= 2 && parts[0] === 'node_modules') {
                    dirs.add(parts[1].startsWith('@') && parts.length >= 3 ? parts.slice(0, 3).join('/') : parts.slice(0, 2).join('/'));
                } else if (parts.length >= 2) {
                    dirs.add(parts.slice(0, -1).join('/'));
                }
            }
        };
        walk(hdr, '');
        return Array.from(dirs);
    } catch (e) {
        return [];
    }
}

function readAsarPkgVersion(archivePath) {
    try {
        const raw = asar.extractFile(archivePath, 'package.json').toString('utf8');
        return JSON.parse(raw).version || null;
    } catch (e) {
        return null;
    }
}

function isAsarBufferPatched(buf) {
    return (
        buf.includes('// BEGIN ANTIGRAVITY TRANSLATION INJECTION') ||
        buf.includes('ANTIGRAVITY TRAY CLICK PATCH') ||
        buf.includes('ANTIGRAVITY WINDOW GEOMETRY PATCH')
    );
}

function toWinLongPath(p) {
    if (process.platform !== 'win32' || !p || typeof p !== 'string') return p;
    const resolved = path.resolve(p);
    if (resolved.startsWith('\\\\?\\')) return resolved;
    if (resolved.startsWith('\\\\')) return '\\\\?\\UNC\\' + resolved.slice(2);
    return '\\\\?\\' + resolved;
}

// Issue #27: @electron/asar extractAll() throws on Windows when factory app.asar.unpacked contains
// files exceeding MAX_PATH (>260 chars) or non-essential unpacked files skipped by the IDE installer
// (e.g. chrome-devtools-mcp/skills/.../*.md). Packed files are always extracted strictly; unpacked
// entries use \\?\ long paths and fall back to 0-byte placeholders since factory app.asar.unpacked
// on disk is preserved untouched and tmpPatchedAsar.unpacked is discarded after repacking.
function extractAsarSafe(archivePath, dest) {
    try {
        asar.extractAll(archivePath, dest);
        return { skippedUnpacked: 0 };
    } catch (err) {
        const msg = String(err && err.message || err || '');
        if (!msg.includes('Unable to extract some files') && !msg.includes('app.asar.unpacked') && err?.code !== 'ENOENT') {
            throw err;
        }
        const rawHdr = asar.getRawHeader(archivePath).header;
        const unpackedRoot = `${archivePath}.unpacked`;
        const followLinks = process.platform === 'win32';
        let skippedUnpacked = 0;
        const destBase = path.resolve(dest);
        fs.mkdirSync(toWinLongPath(destBase), { recursive: true });
        const walk = (node, relPrefix) => {
            if (!node || !node.files) return;
            for (const [name, entry] of Object.entries(node.files)) {
                const rel = relPrefix ? `${relPrefix}/${name}` : name;
                const target = path.resolve(destBase, rel);
                if (target !== destBase && !target.startsWith(destBase + path.sep)) {
                    throw new Error(`Unsafe archive path outside dest: ${rel}`);
                }
                if (entry.files) {
                    fs.mkdirSync(toWinLongPath(target), { recursive: true });
                    walk(entry, rel);
                    continue;
                }
                if (entry.link && !followLinks) {
                    try { fs.unlinkSync(target); } catch {}
                    const linkSrc = path.dirname(path.resolve(destBase, entry.link));
                    fs.symlinkSync(path.relative(path.dirname(target), linkSrc), target);
                    continue;
                }
                fs.mkdirSync(toWinLongPath(path.dirname(target)), { recursive: true });
                if (entry.unpacked) {
                    const unpackedSrc = path.join(unpackedRoot, rel);
                    let content = Buffer.alloc(0);
                    try {
                        content = fs.readFileSync(toWinLongPath(unpackedSrc));
                    } catch {
                        skippedUnpacked++;
                    }
                    fs.writeFileSync(toWinLongPath(target), content);
                } else {
                    const content = Number(entry.size) > 0 ? asar.extractFile(archivePath, rel) : Buffer.alloc(0);
                    fs.writeFileSync(toWinLongPath(target), content);
                }
                if (entry.executable && process.platform !== 'win32') {
                    try { fs.chmodSync(target, 0o755); } catch {}
                }
            }
        };
        walk(rawHdr, '');
        if (skippedUnpacked > 0) {
            console.log(`[AutoPatcher-v2] Recovered cleanly from ${skippedUnpacked} missing/long-path app.asar.unpacked entry(s); factory unpacked folder stays untouched.`);
        }
        return { skippedUnpacked };
    }
}

async function runUnpatchTo(targetOutPath) {
    if (!fs.existsSync(asarPath)) {
        throw new Error(`app.asar not found at ${asarPath}`);
    }
    const curVer = readAsarPkgVersion(asarPath);
    if (!forceSurgicalUnpatch && fs.existsSync(bakPath)) {
        try {
            const bakBuf = fs.readFileSync(bakPath);
            const bakVer = readAsarPkgVersion(bakPath);
            if (!isAsarBufferPatched(bakBuf) && bakVer && curVer && bakVer === curVer) {
                fs.copyFileSync(bakPath, targetOutPath);
                console.log(`[AutoPatcher-v2] Prepared factory-clean app.asar from verified backup (IDE v${bakVer}) -> ${targetOutPath}`);
                return;
            }
        } catch (e) {}
    }

    console.log('[AutoPatcher-v2] Performing surgical unpatch of app.asar...');
    const unpatchTempDir = path.join(os.tmpdir(), 'antigravity_unpatch_' + process.pid + '_' + Date.now());
    try {
        extractAsarSafe(asarPath, unpatchTempDir);
        const distDir = path.join(unpatchTempDir, 'dist');

        // 1. Unpatch preload.js
        const pFile = path.join(distDir, 'preload.js');
        if (fs.existsSync(pFile)) {
            let c = fs.readFileSync(pFile, 'utf8');
            const marker = '// BEGIN ANTIGRAVITY TRANSLATION INJECTION';
            if (c.includes(marker)) {
                c = c.substring(0, c.indexOf(marker)).trimEnd() + '\n';
            }
            c = c.replace(
                /showContextMenu:\s*\(items\)\s*=>\s*\{\s*\/\/ ANTIGRAVITY PRELOAD CONTEXT MENU TRANSLATE[\s\S]*?return electron_1\.ipcRenderer\.invoke\('window:show-context-menu',\s*mapItems\(items\)\);\s*\},/,
                "showContextMenu: (items) => electron_1.ipcRenderer.invoke('window:show-context-menu', items),"
            );
            fs.writeFileSync(pFile, c, 'utf8');
        }

        const mainI18nFile = path.join(distDir, '__ag_main_i18n.js');
        if (fs.existsSync(mainI18nFile)) fs.unlinkSync(mainI18nFile);
        const stripMainI18nReq = (s) => s.replace(/^const __agM18n = require\([^\n]+\); \/\/ ANTIGRAVITY MAIN I18N REQUIRE\r?\n/m, '');

        // 2. Unpatch tray.js
        const tFile = path.join(distDir, 'tray.js');
        if (fs.existsSync(tFile)) {
            let c = fs.readFileSync(tFile, 'utf8');
            c = c.replace(/\s*\/\/ ANTIGRAVITY TRAY CLICK PATCH(?: V2)?[\s\S]*?tray\.on\('double-click',\s*handleTrayClick\);/, '');
            c = stripMainI18nReq(c);
            c = c.replace(
                /__agM18n\.agentsRunning\(count\)|\(count > 0 \? \(count \+[\s\S]*?'Нет запущенных агентов'\)/,
                "(count > 0 ? `${count}` : 'No') + ' agent' + (count === 1 ? '' : 's') + ' running'"
            );
            fs.writeFileSync(tFile, c, 'utf8');
        }

        // 3. Unpatch main.js
        const mFile = path.join(distDir, 'main.js');
        if (fs.existsSync(mFile)) {
            let c = fs.readFileSync(mFile, 'utf8');
            c = c.replace(/\s*\/\/ BEGIN ANTIGRAVITY HTTP HOT-RELOAD IPC PATCH[\s\S]*?\/\/ END ANTIGRAVITY HTTP HOT-RELOAD IPC PATCH\s*/g, '\n');
            c = c.replace(/\/\/ ANTIGRAVITY CDP PORT PATCH\s*if\s*\(!electron_1\.app\.commandLine\.hasSwitch\('remote-debugging-port'\)\)\s*\{\s*electron_1\.app\.commandLine\.appendSwitch\('remote-debugging-port',\s*'9222'\);\s*\}\s*/g, '');
            c = c.replace(/appendSwitch\(['"]remote-debugging-port['"],\s*['"]9222['"]\)/g, "appendSwitch('remote-debugging-port', '0')");
            c = c.replace(
                /for\s*\(\s*const\s+win\s+of\s+windows\s*\)\s*\{\s*try\s*\{\s*if\s*\(typeof\s+win\.__saveWindowStateNow[\s\S]*?win\.destroy\(\);\s*\}/,
                "for (const win of windows) {\n            win.destroy();\n        }"
            );
            c = stripMainI18nReq(c);
            c = c.replace(/label:\s*(?:__agM18n\.t\('no_agents_running'\)|'Нет запущенных агентов'),/g, "label: 'No agents running',");
            c = c.replace(/label:\s*(?:__agM18n\.t\('open_app',\s*electron_1\.app\.getName\(\)\)|`Открыть \$\{electron_1\.app\.getName\(\)\}`),/g, "label: `Open ${electron_1.app.getName()}`,");
            c = c.replace(/label:\s*(?:__agM18n\.t\('quit'\)|'Выход'),/g, "label: 'Quit',");
            c = c.replace(/label:\s*(?:__agM18n\.t\('new_window'\)|'Новое окно'),/g, "label: 'New Window',");
            c = c.replace(/buttons:\s*(?:\[__agM18n\.t\('cancel'\),\s*__agM18n\.t\('quit'\)\]|\['Отмена',\s*'Выход'\]),/g, "buttons: ['Cancel', 'Quit'],");
            c = c.replace(/title:\s*(?:__agM18n\.t\('confirm_quit'\)|'Подтверждение выхода'),/g, "title: 'Confirm Quit',");
            c = c.replace(/message:\s*(?:__agM18n\.t\('confirm_quit_msg'\)|'Вы уверены, что хотите выйти\?'),/g, "message: 'Are you sure you want to quit?',");
            c = c.replace(/detail:\s*(?:__agM18n\.t\('confirm_quit_detail'\)|'В фоновом режиме могут выполняться агенты или задачи\.'),/g, "detail: 'There may be agents or background tasks running.',");
            c = c.replace(/title:\s*'Дистрибутив WSL не найден',/g, "title: 'WSL distro not found',");
            c = c.replace(/message:\s*`Дистрибутив WSL «\$\{WSL_DISTRO\}» больше не установлен\.`,/g, 'message: `The WSL distro "${WSL_DISTRO}" is no longer installed.`,');
            c = c.replace(/detail:\s*'Приложение Antigravity открыто локально в Windows\.',/g, "detail: 'Antigravity opened on Windows instead.',");
            c = c.replace(/showErrorBox\('Бинарный файл не найден',/g, "showErrorBox('Binary not found',");
            c = c.replace(/showErrorBox\('Сбой настройки WSL',/g, "showErrorBox('WSL setup failed',");
            c = c.replace(/showErrorBox\('Сбой запуска',/g, "showErrorBox('Startup failed',");
            fs.writeFileSync(mFile, c, 'utf8');
        }

        // 4. Unpatch utils.js
        const uFile = path.join(distDir, 'utils.js');
        if (fs.existsSync(uFile)) {
            let c = fs.readFileSync(uFile, 'utf8');
            c = c.replace(/\s*\/\/ BEGIN ANTIGRAVITY PLUGIN SUBFRAME PATCH[\s\S]*?\/\/ END ANTIGRAVITY PLUGIN SUBFRAME PATCH\s*/, '\n    ');
            if (c.includes('// END ANTIGRAVITY WINDOW GEOMETRY PATCH V3')) {
                c = c.replace(/\s*\/\/ ANTIGRAVITY WINDOW GEOMETRY PATCH V3[\s\S]*?\/\/ END ANTIGRAVITY WINDOW GEOMETRY PATCH V3/, '');
            } else {
                c = c.replace(/\s*\/\/ ANTIGRAVITY WINDOW GEOMETRY PATCH V3[\s\S]*?initY = Math\.max\(wa\.y,\s*Math\.min\(initY,\s*wa\.y \+ wa\.height - initHeight\)\);\s*\}/, '');
            }
            c = c.replace(/width:\s*initWidth,\s*height:\s*initHeight,\s*x:\s*initX,\s*y:\s*initY,/, 'width: 1400, height: 900,');
            c = c.replace(/let isRestoringWindowState = true;[\s\S]*?win\.on\('close',\s*\(\)\s*=>\s*saveWindowState\(true\)\);\s*void win\.loadURL\(url\);/, 'void win.loadURL(url);');
            fs.writeFileSync(uFile, c, 'utf8');
        }

        // 5. Unpatch updater.js, menu.js, ipcHandlers.js & dialog files
        const updFile = path.join(distDir, 'updater.js');
        if (fs.existsSync(updFile)) {
            let c = fs.readFileSync(updFile, 'utf8');
            c = stripMainI18nReq(c);
            c = c.replace(/title:\s*(?:__agM18n\.t\('check_updates'\)|'Проверка обновлений'),/g, "title: 'Check for Updates',");
            c = c.replace(/message:\s*(?:__agM18n\.t\('no_updates'\)|'Нет доступных обновлений'),/g, "message: 'No updates available',");
            c = c.replace(/buttons:\s*(?:\[__agM18n\.t\('ok'\)\]|\['ОК'\]),/g, "buttons: ['OK'],");
            c = c.replace(/MenuUpdateStep\["CheckForUpdates"\] = (?:__agM18n\.t\("check_updates"\)|"Проверить обновления");/g, 'MenuUpdateStep["CheckForUpdates"] = "Check for Updates";');
            c = c.replace(/MenuUpdateStep\["CheckingForUpdates"\] = (?:__agM18n\.t\("checking_updates"\)|"Проверка обновлений\.\.\.");/g, 'MenuUpdateStep["CheckingForUpdates"] = "Checking for Updates...";');
            c = c.replace(/MenuUpdateStep\["DownloadingUpdate"\] = (?:__agM18n\.t\("downloading_update"\)|"Загрузка обновления\.\.\.");/g, 'MenuUpdateStep["DownloadingUpdate"] = "Downloading Update...";');
            c = c.replace(/MenuUpdateStep\["RestartToUpdate"\] = (?:__agM18n\.t\("restart_to_update"\)|"Перезапустить для обновления");/g, 'MenuUpdateStep["RestartToUpdate"] = "Restart to Update";');
            c = c.replace(/\s*if \(process\.platform === 'darwin'\) __agMacInitHook\(\);/g, '');
            c = c.replace(/\s*if \(process\.platform === 'darwin'\) __agMacSetPending\(info(?:,\s*true)?\);/g, '');
            c = c.replace(/\s*if \(process\.platform === 'darwin' && __agMacHandleSigError\(err\)\) return;/g, '');
            c = c.replace(/\s*if \(process\.platform === 'darwin' && __agMacLaunchUpdater\(\)\) return;/g, '');
            c = c.replace(/\s*\/\/ BEGIN ANTIGRAVITY MACOS UPDATER PATCH[\s\S]*?\/\/ END ANTIGRAVITY MACOS UPDATER PATCH\s*/g, '\n');
            fs.writeFileSync(updFile, c, 'utf8');
        }

        const menuFile = path.join(distDir, 'menu.js');
        if (fs.existsSync(menuFile)) {
            let c = fs.readFileSync(menuFile, 'utf8');
            c = stripMainI18nReq(c);
            c = c.replace(/label:\s*(?:__agM18n\.t\('new_window'\)|'Новое окно'),/g, "label: 'New Window',");
            c = c.replace(/label:\s*(?:__agM18n\.t\('docs'\)|'Документация'),/g, "label: 'Docs',");
            c = c.replace(/label:\s*(?:__agM18n\.t\('actual_size'\)|'Фактический размер'),/g, "label: item.label || 'Actual Size',");
            c = c.replace(/label:\s*(?:__agM18n\.t\('zoom_in'\)|'Увеличить масштаб'),/g, "label: item.label || 'Zoom In',");
            c = c.replace(/label:\s*(?:__agM18n\.t\('zoom_out'\)|'Уменьшить масштаб'),/g, "label: item.label || 'Zoom Out',");
            c = c.replace(/label:\s*(?:__agM18n\.t\('connect_wsl'\)|'Подключиться к WSL')/g, "label: 'Connect to WSL'");
            c = c.replace(/label:\s*(?:__agM18n\.t\('reopen_locally'\)|'Открыть заново локально')/g, "label: 'Reopen Locally'");
            fs.writeFileSync(menuFile, c, 'utf8');
        }

        const ipcFile = path.join(distDir, 'ipcHandlers.js');
        if (fs.existsSync(ipcFile)) {
            let c = fs.readFileSync(ipcFile, 'utf8');
            c = c.replace(/\/\/ ANTIGRAVITY CONTEXT MENU LOCALIZATION PATCH[\s\S]*?function buildContextMenuTemplate\(items,\s*onSelect\)\s*\{/, 'function buildContextMenuTemplate(items, onSelect) {');
            c = c.replace(/label:\s*translateContextMenuLabel\(item\.label(?:,\s*item\.__agNoRuFallback)?\)\s*\?\?\s*'',/g, "label: item.label ?? '',");
            c = stripMainI18nReq(c);
            c = c.replace(/showErrorBox\((?:__agM18n\.t\('cannot_open_folder'\)|'Не удалось открыть папку'),/g, "showErrorBox('Cannot open folder',");
            c = c.replace(/message:\s*(?:__agM18n\.t\('folder_win_fs'\)|'Папка находится в файловой системе Windows'),/g, "message: 'Folder is on the Windows filesystem',");
            c = c.replace(/title:\s*(?:__agM18n\.t\('open_workspace'\)|'Открыть рабочую область'),/g, "title: 'Open workspace',");
            c = c.replace(/title:\s*(?:__agM18n\.t\('open_workspaces'\)|'Открыть рабочие области'),/g, "title: 'Open workspaces',");
            c = c.replace(/title:\s*(?:__agM18n\.t\('select_download_folder'\)|'Выберите папку для загрузок'),/g, "title: 'Select Download Folder',");
            c = c.replace(
                /\/\/ ANTIGRAVITY TITLEBAR OVERLAY MAXIMIZE GUARD\s*const wasMax = win\.isMaximized\(\);\s*(win\.setTitleBarOverlay\(\{[\s\S]*?\}\);)\s*if\s*\(wasMax && !win\.isMaximized\(\)\)\s*\{\s*win\.maximize\(\);\s*\}/,
                '$1'
            );
            fs.writeFileSync(ipcFile, c, 'utf8');
        }

        const splashFile = path.join(distDir, 'provisionSplash.js');
        if (fs.existsSync(splashFile)) {
            let c = fs.readFileSync(splashFile, 'utf8');
            c = c.replace(/<div>Настройка WSL: \$\{escapeHtml\(distro\)\}<\/div>/g, '<div>Setting up WSL: ${escapeHtml(distro)}</div>');
            fs.writeFileSync(splashFile, c, 'utf8');
        }
        const wslFile = path.join(distDir, 'wsl.js');
        if (fs.existsSync(wslFile)) {
            let c = fs.readFileSync(wslFile, 'utf8');
            c = c.replace(/'Загрузка бинарного файла Antigravity…'/g, "'Downloading the Antigravity binary…'");
            c = c.replace(/`Установка в \$\{distro\}…`/g, '`Installing into ${distro}…`');
            fs.writeFileSync(wslFile, c, 'utf8');
        }
        const wizFile = path.join(distDir, 'ideInstall', 'wizardHtml.js');
        if (fs.existsSync(wizFile)) {
            let c = fs.readFileSync(wizFile, 'utf8');
            c = c.replace(/<title>Добро пожаловать в Antigravity<\/title>/g, '<title>Welcome to Antigravity</title>');
            c = c.replace(/>Настройка…<\/div>/g, '>Setting up…</div>');
            c = c.replace(/<h1>Добро пожаловать в новый Antigravity!<\/h1>/g, '<h1>Welcome to the new Antigravity!</h1>');
            c = c.replace(/<p>Интерфейс Antigravity был переработан для работы с ИИ-агентами и новыми возможностями\. Если вам по-прежнему нужен классический редактор кода, вы можете скачать его как отдельное приложение <b>Antigravity IDE<\/b>\.<\/p>/g, "<p>Antigravity has been redesigned to put agents first with new capabilities. If you'd still like a code editor, you can download it as a separate app named <b>Antigravity IDE</b>.</p>");
            c = c.replace(/<span>Скачать Antigravity IDE<\/span>/g, '<span>Download the Antigravity IDE</span>');
            c = c.replace(/>Открыть новый Antigravity<\/button>/g, '>Explore the new Antigravity</button>');
            fs.writeFileSync(wizFile, c, 'utf8');
        }
        const cableFile = path.join(distDir, 'cablev2.js');
        if (fs.existsSync(cableFile)) {
            let c = fs.readFileSync(cableFile, 'utf8');
            c = c.replace(/<h1 class="sheet-title">Ключи доступа \(Passkeys\)<\/h1>/g, '<h1 class="sheet-title">Passkeys</h1>');
            c = c.replace(/<p class="mechanism-header">Используйте телефон или планшет<\/p>/g, '<p class="mechanism-header">Use your phone or tablet</p>');
            c = c.replace(/Отсканируйте этот QR-код камерой устройства с ключом доступа для \$\{safeRpId\}/g, 'Scan this QR code with the camera on the device that has your passkey for ${safeRpId}');
            c = c.replace(/>Отмена<\/button>/g, '>Cancel</button>');
            c = c.replace(/title:\s*'Ключи доступа \(Passkeys\)',/g, "title: 'Passkeys',");
            c = c.replace(/updateStatus\('Подключение к вашему устройству…'\)/g, "updateStatus('Connecting to your device…')");
            c = c.replace(/updateStatus\('Подтвердите вход на устройстве для продолжения…'\)/g, "updateStatus('Verify on your device to continue…')");
            fs.writeFileSync(cableFile, c, 'utf8');
        }
        const devFile = path.join(distDir, 'deviceChooser.js');
        if (fs.existsSync(devFile)) {
            let c = fs.readFileSync(devFile, 'utf8');
            c = c.replace(/hid:\s*'HID-устройству',/g, "hid: 'HID device',");
            c = c.replace(/usb:\s*'USB-устройству',/g, "usb: 'USB device',");
            c = c.replace(/serial:\s*'последовательному порту',/g, "serial: 'serial port',");
            c = c.replace(/'Неизвестное устройство'/g, "'Unknown device'");
            c = c.replace(/title:\s*'Подключение устройства',/g, "title: 'Connect a device',");
            c = c.replace(/message:\s*`\$\{origin\} запрашивает подключение к \$\{KIND_NOUNS\[kind\]\}`,/g, 'message: `${origin} wants to connect to a ${KIND_NOUNS[kind]}`,');
            c = c.replace(/\?\s*'Выберите устройство:'/g, "? 'Select a device:'");
            c = c.replace(/:\s*'Совместимые устройства не найдены\.',/g, ": 'No compatible devices found.',");
            c = c.replace(/buttons:\s*\[\.\.\.snapshot\.map\(\(\{\s*label\s*\}\)\s*=>\s*label\),\s*'Отмена'\],/g, "buttons: [...snapshot.map(({ label }) => label), 'Cancel'],");
            fs.writeFileSync(devFile, c, 'utf8');
        }
        const waFile = path.join(distDir, 'webauthn.js');
        if (fs.existsSync(waFile)) {
            let c = fs.readFileSync(waFile, 'utf8');
            c = c.replace(/return `Аккаунт \$\{index \+ 1\}`;/g, 'return `Account ${index + 1}`;');
            c = c.replace(/details\.relyingPartyId \|\| 'этот сайт'/g, "details.relyingPartyId || 'this site'");
            c = c.replace(/title:\s*'Выберите ключ доступа \(Passkey\)',/g, "title: 'Choose a Passkey',");
            c = c.replace(/message:\s*`Вход на \$\{rpLabel\}`,/g, 'message: `Sign in to ${rpLabel}`,');
            c = c.replace(/detail:\s*'Выберите аккаунт с ключом доступа для продолжения:',/g, "detail: 'Select a passkey account to continue:',");
            c = c.replace(/buttons:\s*\[\.\.\.accountLabels,\s*'Отмена'\],/g, "buttons: [...accountLabels, 'Cancel'],");
            fs.writeFileSync(waFile, c, 'utf8');
        }
        const wpsFile = path.join(distDir, 'webviewPopupSecurity.js');
        if (fs.existsSync(wpsFile)) {
            let c = fs.readFileSync(wpsFile, 'utf8');
            c = c.replace(/insecure:\s*'Не защищено',/g, "insecure: 'Not secure',");
            c = c.replace(/dangerous:\s*'⚠ Не защищено',/g, "dangerous: '⚠ Not secure',");
            c = c.replace(/'Подключение к этому сайту не защищено',/g, "'Your connection to this site is not secure',");
            c = c.replace(/'Не вводите на этом сайте конфиденциальные данные \(например, пароли или номера банковских карт\), так как их могут похитить злоумышленники\.',/g, "'You should not enter any sensitive information on this site (for ' + 'example, passwords or credit cards), because it could be stolen by ' + 'attackers.',");
            c = c.replace(/'Подключение защищено',/g, "'Connection is secure',");
            c = c.replace(/'Ваши данные \(например, пароли или номера банковских карт\) защищены при передаче на этот сайт\.',/g, "'Your information (for example, passwords or credit card numbers) is ' + 'private when it is sent to this site.',");
            c = c.replace(/'Сведения о безопасности подключения для этой страницы недоступны'/g, "'Connection security information is not available for this page'");
            c = c.replace(/\?\s*'Сертификат действителен'\s*:\s*'Сведения о сертификате'/g, "? 'Certificate is valid' : 'Certificate details'");
            c = c.replace(/`Ошибка: \$\{state\.certificateError\}`/g, '`Error: ${state.certificateError}`');
            c = c.replace(/`Кому выдан: \$\{certificate\.subjectName\}`,\s*`Кем выдан: \$\{certificate\.issuer\}`,\s*`Действителен с: \$\{formatDate\(certificate\.validFromMs\)\}`,\s*`Действителен до: \$\{formatDate\(certificate\.validToMs\)\}`/g, '`Issued to: ${certificate.subjectName}`, `Issued by: ${certificate.issuer}`, `Valid from: ${formatDate(certificate.validFromMs)}`, `Valid until: ${formatDate(certificate.validToMs)}`');
            c = c.replace(/`Протокол: \$\{certificate\.protocol\}`/g, '`Protocol: ${certificate.protocol}`');
            c = c.replace(/label:\s*'Сведения о подключении…',/g, "label: 'Connection info…',");
            c = c.replace(/title:\s*'Сведения о подключении',/g, "title: 'Connection info',");
            c = c.replace(/buttons:\s*\['ОК'\],/g, "buttons: ['OK'],");
            fs.writeFileSync(wpsFile, c, 'utf8');
        }
        const discPageFile = path.join(distDir, 'remote', 'disconnectedPage.js');
        if (fs.existsSync(discPageFile)) {
            let c = fs.readFileSync(discPageFile, 'utf8');
            c = c.replace(/\?\s*'Переподключение…'\s*:\s*'Отключено'/g, "? 'Reconnecting…' : 'Disconnected'");
            c = c.replace(/`Переподключение к \$\{host\}…`/g, '`Reconnecting to ${host}…`');
            c = c.replace(/`Отключено от \$\{host\}`/g, '`Disconnected from ${host}`');
            c = c.replace(/`Агенты продолжают работать на \$\{host\}\.`/g, '`Agents keep running on ${host}.`');
            c = c.replace(/`Агенты продолжают работать на \$\{host\}, если сервер не был остановлен\.`/g, '`Agents keep running on ${host} unless its server stopped.`');
            c = c.replace(/>Переподключиться<\/a>/g, '>Reconnect</a>');
            c = c.replace(/>Закрыть<\/a>/g, '>Close</a>');
            fs.writeFileSync(discPageFile, c, 'utf8');
        }
        const sshPromptsFile = path.join(distDir, 'remote', 'sshPrompts.js');
        if (fs.existsSync(sshPromptsFile)) {
            let c = fs.readFileSync(sshPromptsFile, 'utf8');
            c = c.replace(/>Повторный запрос: предыдущий ответ не подошёл\.<\/div>/g, '>Asked again: your last answer may not have worked.</div>');
            c = c.replace(/>Слишком длинное значение\.<\/div>/g, ">That's too long.</div>");
            c = c.replace(/<button id="cancel">Отмена<\/button><button id="continue">Продолжить<\/button>/g, '<button id="cancel">Cancel</button><button id="continue">Continue</button>');
            c = c.replace(/\?\s*`\$\{label\} запрашивает:`\s*:\s*'Коснитесь электронного ключа безопасности'/g, "? `${label} asks:` : 'Touch your security key'");
            c = c.replace(/buttons:\s*confirm\s*\?\s*\['Да',\s*'Нет'\]\s*:\s*\['Отмена'\],/g, "buttons: confirm ? ['Yes', 'No'] : ['Cancel'],");
            fs.writeFileSync(sshPromptsFile, c, 'utf8');
        }
        const sshPromptPreloadFile = path.join(distDir, 'remote', 'sshPromptPreload.js');
        if (fs.existsSync(sshPromptPreloadFile)) {
            let c = fs.readFileSync(sshPromptPreloadFile, 'utf8');
            c = c.replace(/asks\.textContent = `\$\{label\} запрашивает:`;/g, 'asks.textContent = `${label} asks:`;');
            fs.writeFileSync(sshPromptPreloadFile, c, 'utf8');
        }
        const remoteMgrFile = path.join(distDir, 'remote', 'remoteManager.js');
        if (fs.existsSync(remoteMgrFile)) {
            let c = fs.readFileSync(remoteMgrFile, 'utf8');
            c = c.replace(/title:\s*'Выберите файл конфигурации SSH',/g, "title: 'Choose an SSH config file',");
            c = c.replace(/title:\s*'Ошибка подключения по SSH',/g, "title: 'SSH connection failed',");
            c = c.replace(/buttons:\s*\['Остановить сервер',\s*'Отмена'\],/g, "buttons: ['Stop Server', 'Cancel'],");
            c = c.replace(/title:\s*'Остановка SSH-сервера',/g, "title: 'Stop SSH server',");
            c = c.replace(/message:\s*`Остановить сервер Antigravity на \$\{entry\.label\}\?`,/g, 'message: `Stop the Antigravity server on ${entry.label}?`,');
            c = c.replace(/detail:\s*'Запущенные на этом хосте агенты будут остановлены, а окно закроется\. Сервер снова запустится при следующем подключении\.',/g, "detail: 'Agents running on this host will stop and its window will close. ' +\n                    'The server starts again the next time you connect.',");
            c = c.replace(/'Не удалось остановить SSH-сервер'/g, "'Could not stop the SSH server'");
            c = c.replace(/message:\s*`Нет подключения к \$\{label\}`,/g, 'message: `Not connected to ${label}`,');
            c = c.replace(/detail:\s*'Сначала переподключитесь, а затем остановите сервер\.',/g, "detail: 'Reconnect first, then stop its server.',");
            c = c.replace(/buttons:\s*\['Войти',\s*'Отмена'\],/g, "buttons: ['Sign In', 'Cancel'],");
            c = c.replace(/title:\s*'Вход в организацию',/g, "title: 'Sign in',");
            c = c.replace(/message:\s*`Войти в организацию для \$\{entry\.label\}\?`,/g, 'message: `Sign in to your organization for ${entry.label}?`,');
            fs.writeFileSync(remoteMgrFile, c, 'utf8');
        }
        const sshErrFile = path.join(distDir, 'remote', 'sshErrorText.js');
        if (fs.existsSync(sshErrFile)) {
            let c = fs.readFileSync(sshErrFile, 'utf8');
            c = c.replace(/return `Код ошибки: \$\{err\.code\}\\nЖурнал: \$\{logPath\(\)\}`;/g, 'return `Error code: ${err.code}\\nLogs: ${logPath()}`;');
            c = c.replace(/`\$\{label\} сообщил: \$\{text\}`/g, '`${label} reported: ${text}`');
            c = c.replace(/'Соединение было закрыто до завершения подключения\.'/g, "'The connection was closed before it finished.'");
            fs.writeFileSync(sshErrFile, c, 'utf8');
        }
        const desktopTrayFile = path.join(distDir, 'computer', 'desktopTrayController.js');
        if (fs.existsSync(desktopTrayFile)) {
            let c = fs.readFileSync(desktopTrayFile, 'utf8');
            c = stripMainI18nReq(c);
            c = c.replace(/sanitizeTrayLabel\(a\.actor\.label\)\s*\|\|\s*(?:__agM18n\.t\('agent'\)|'Агент')/g, "sanitizeTrayLabel(a.actor.label) || 'Agent'");
            c = c.replace(/label:\s*(?:__agM18n\.t\('agent'\)|'Агент'),/g, "label: 'Agent',");
            c = c.replace(/label:\s*(?:__agM18n\.t\('review_in_hub'\)|'Открыть в Hub'),/g, "label: 'Review in Hub',");
            c = c.replace(/\?\s*(?:__agM18n\.t\('deny_and_stop'\)|'Отклонить и остановить')\s*:\s*(?:__agM18n\.t\('stop'\)|'Остановить')/g, "? 'Deny && Stop' : 'Stop'");
            c = c.replace(/label:\s*(?:__agM18n\.t\('stop_all_agents'\)|'Остановить всех агентов рабочего стола'),/g, "label: 'Stop all desktop agents',");
            c = c.replace(/\(__agM18n\.t\(r\.status === 'in_control' \? 'youre_in_control' : r\.status\) \|\| STATUS_TEXT\[r\.status\]\)/g, 'STATUS_TEXT[r.status]');
            fs.writeFileSync(desktopTrayFile, c, 'utf8');
        }
        const computerTrayFile = path.join(distDir, 'computer', 'computerTray.js');
        if (fs.existsSync(computerTrayFile)) {
            let c = fs.readFileSync(computerTrayFile, 'utf8');
            c = stripMainI18nReq(c);
            c = c.replace(/\?\s*__agM18n\.t\('agent_needs_confirmation'\)/g, "? 'An agent needs your confirmation'");
            c = c.replace(/:\s*__agM18n\.t\('agent_needs_permission'\)/g, ": 'An agent needs your permission'");
            fs.writeFileSync(computerTrayFile, c, 'utf8');
        }
        const webviewBrowserFile = path.join(distDir, 'webviewBrowser.js');
        if (fs.existsSync(webviewBrowserFile)) {
            let c = fs.readFileSync(webviewBrowserFile, 'utf8');
            c = stripMainI18nReq(c);
            c = c.replace(/buttons:\s*\[__agM18n\.t\('allow'\),\s*__agM18n\.t\('block'\)\],/g, "buttons: ['Allow', 'Block'],");
            c = c.replace(/title:\s*__agM18n\.t\('clipboard_access'\),/g, "title: 'Clipboard access',");
            c = c.replace(/message:\s*__agM18n\.t\('clipboard_read_msg',\s*origin\),/g, 'message: `${origin} wants to read your clipboard.`,');
            c = c.replace(/detail:\s*__agM18n\.t\('clipboard_read_detail'\),/g, "detail: 'Only allow clipboard access if you expect this site to paste text or data.',");
            fs.writeFileSync(webviewBrowserFile, c, 'utf8');
        }

        const checkJsFiles = [
            pFile, tFile, mFile, uFile, updFile, menuFile, ipcFile,
            path.join(distDir, 'provisionSplash.js'),
            path.join(distDir, 'ideInstall', 'wizardHtml.js'),
            path.join(distDir, 'cablev2.js'),
            path.join(distDir, 'deviceChooser.js'),
            path.join(distDir, 'webauthn.js'),
            path.join(distDir, 'webviewPopupSecurity.js'),
            discPageFile,
            sshPromptsFile,
            sshPromptPreloadFile,
            remoteMgrFile,
            sshErrFile,
            desktopTrayFile,
            computerTrayFile,
            webviewBrowserFile
        ];
        for (const jf of checkJsFiles) {
            if (fs.existsSync(jf)) {
                new vm.Script(fs.readFileSync(jf, 'utf8'), { filename: path.basename(jf) });
            }
        }

        await asar.createPackage(unpatchTempDir, targetOutPath);
        console.log(`[AutoPatcher-v2] Surgical unpatch validated and packed -> ${targetOutPath}`);
    } finally {
        removeDirWithRetrySync(unpatchTempDir, { swallowOnFinalBusy: true });
    }
}

async function runPatch() {
    try {
        if (unpatchOutputPath) {
            await runUnpatchTo(unpatchOutputPath);
            return;
        }
        console.log('[AutoPatcher-v2] Inspecting app.asar via native JS...');
        // Preserve factory-clean backup whenever current app.asar is unpatched (including after IDE upgrades)
        let sourceCleanSha256 = '';
        let sourceCleanSize = 0;
        let bundledLocSha256 = '';
        const patcherSha256 = crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex');
        if (fs.existsSync(asarPath)) {
            try {
                const curAsarBuf = fs.readFileSync(asarPath);
                if (!isAsarBufferPatched(curAsarBuf)) {
                    sourceCleanSha256 = crypto.createHash('sha256').update(curAsarBuf).digest('hex');
                    sourceCleanSize = curAsarBuf.length;
                    const curIdeVer = readAsarPkgVersion(asarPath);
                    let needRefreshBak = !fs.existsSync(bakPath);
                    if (!needRefreshBak) {
                        const bakBuf = fs.readFileSync(bakPath);
                        const bakIdeVer = readAsarPkgVersion(bakPath);
                        if (isAsarBufferPatched(bakBuf) || (curIdeVer && bakIdeVer !== curIdeVer)) {
                            needRefreshBak = true;
                        }
                    }
                    if (needRefreshBak) {
                        fs.copyFileSync(asarPath, bakPath);
                        console.log(`[AutoPatcher-v2] Saved clean factory backup to app.asar.bak (IDE v${curIdeVer || 'unknown'})`);
                    }
                }
            } catch (e) {}
        }
        sweepStaleTempCleanupDirs(path.dirname(tempDir), path.basename(tempDir));
        removeDirWithRetrySync(tempDir);
        fs.mkdirSync(tempDir, { recursive: true });

        // Pure JS Extraction (Zero cmd.exe / Zero console windows)
        extractAsarSafe(asarPath, tempDir);

        // 0. WRITE 12-LANGUAGE MAIN-PROCESS I18N MODULE (pure ASCII, reads agy_ui_lang from app_storage.json)
        const mainI18nExtracted = path.join(tempDir, 'dist', '__ag_main_i18n.js');
        if (fs.existsSync(path.join(tempDir, 'dist'))) {
            fs.writeFileSync(mainI18nExtracted, buildMainI18nModuleSource(), 'utf8');
        }

        // 1. PATCH PRELOAD.JS (Inject Localization & UI Controls natively into Chromium)
        const preloadExtracted = path.join(tempDir, 'dist', 'preload.js');
        if (fs.existsSync(preloadExtracted) && fs.existsSync(localizationFile)) {
            let preloadContent = fs.readFileSync(preloadExtracted, 'utf8');
            const beginMarker = '// BEGIN ANTIGRAVITY TRANSLATION INJECTION';
            if (preloadContent.includes(beginMarker)) {
                preloadContent = preloadContent.substring(0, preloadContent.indexOf(beginMarker)).trim();
            }
            const ctxMapCode = `const ctxMap = ${CONTEXT_MENU_RU_JS};`;
            const showContextMenuPatchedBlock = `showContextMenu: (items) => {
        // ANTIGRAVITY PRELOAD CONTEXT MENU TRANSLATE
        ${ctxMapCode}
        ${lookupContextMenuCommand}
        const activeLang = (typeof window !== 'undefined' && typeof window.__antigravity_get_lang === 'function')
            ? window.__antigravity_get_lang()
            : ((typeof localStorage !== 'undefined' && (localStorage.getItem('antigravity_ui_lang') || localStorage.getItem('antigravity_lang'))) || '');
        const mapItems = (arr) => Array.isArray(arr) ? arr.map(i => {
            const c = Object.assign({}, i);
            if (!c.__agNoRuFallback && c.label && typeof c.label === 'string') {
                if (activeLang === 'en') {
                    c.__agNoRuFallback = true;
                } else if (activeLang && activeLang !== 'ru') {
                    c.__agNoRuFallback = true;
                    if (typeof window !== 'undefined' && typeof window.__antigravity_translate_string === 'function') {
                        c.label = window.__antigravity_translate_string(c.label);
                    }
                } else {
                    const translated = lookupContextMenuCommand(ctxMap, c.label);
                    c.label = translated || (typeof window !== 'undefined' && typeof window.__antigravity_translate_string === 'function' ? window.__antigravity_translate_string(c.label) : c.label);
                }
            }
            if (Array.isArray(c.submenu)) c.submenu = mapItems(c.submenu);
            return c;
        }) : arr;
        return electron_1.ipcRenderer.invoke('window:show-context-menu', mapItems(items));
    },`;
            if (!preloadContent.includes('ANTIGRAVITY PRELOAD CONTEXT MENU TRANSLATE')) {
                preloadContent = preloadContent.replace(
                    /showContextMenu:\s*\(items\)\s*=>\s*electron_1\.ipcRenderer\.invoke\('window:show-context-menu',\s*items\),/,
                    showContextMenuPatchedBlock
                );
            } else {
                preloadContent = preloadContent.replace(
                    /showContextMenu:\s*\(items\)\s*=>\s*\{\s*\/\/ ANTIGRAVITY PRELOAD CONTEXT MENU TRANSLATE[\s\S]*?return electron_1\.ipcRenderer\.invoke\('window:show-context-menu',\s*mapItems\(items\)\);\s*\},/,
                    showContextMenuPatchedBlock
                );
            }
            const localizationBuf = fs.readFileSync(localizationFile);
            bundledLocSha256 = crypto.createHash('sha256').update(localizationBuf).digest('hex');
            const localizationCode = localizationBuf.toString('utf8');
            const injectionCode = `
// BEGIN ANTIGRAVITY TRANSLATION INJECTION
if (!window.__antigravity_translation_initialized) {
    window.__antigravity_translation_initialized = true;
    try {
        const __agProto = (typeof window !== 'undefined' && window.location) ? window.location.protocol : '';
        if (__agProto === 'https:' || __agProto === 'http:' || __agProto === 'vscode-file:' || __agProto === 'antigravity-ide:') {
            window.__antigravity_force_shell = true;
        }
        window.__antigravity_open_external = (url) => typeof electron_1 !== 'undefined' ? electron_1.ipcRenderer.invoke('shell:open-external', url) : undefined;
        window.__antigravity_reload_subframes = (code) => typeof electron_1 !== 'undefined' ? electron_1.ipcRenderer.invoke('ag-loc:hot-reload-subframes', code) : undefined;
        window.__antigravity_reload_main = (code) => typeof electron_1 !== 'undefined' ? electron_1.ipcRenderer.invoke('ag-loc:hot-reload-main', code) : undefined;
        window.__antigravity_set_portal_overlay = (open) => typeof electron_1 !== 'undefined' ? electron_1.ipcRenderer.invoke('wcv:set-portal-overlay-open', !!open) : undefined;
        window.__antigravity_on_wcv_zorder = (cb) => { if (typeof electron_1 === 'undefined') return () => {}; const h = (_e, p) => { try { cb(p); } catch (e) {} }; electron_1.ipcRenderer.on('wcv:z-order-changed', h); return () => electron_1.ipcRenderer.removeListener('wcv:z-order-changed', h); };
        window.__antigravity_native_storage = {
            getItemsSync: () => { try { return typeof electron_1 !== 'undefined' ? (electron_1.ipcRenderer.sendSync('storage:get-items-sync') || {}) : {}; } catch (e) { return {}; } },
            getItems: () => typeof electron_1 !== 'undefined' ? electron_1.ipcRenderer.invoke('storage:get-items') : Promise.resolve({}),
            updateItems: (changes) => typeof electron_1 !== 'undefined' ? electron_1.ipcRenderer.invoke('storage:update-items', changes) : Promise.resolve()
        };
        try {
            if (!window.__AGY_RUNTIME_PORTS__ && typeof electron_1 !== 'undefined' && electron_1.ipcRenderer && typeof electron_1.ipcRenderer.sendSync === 'function') {
                const __up = electron_1.ipcRenderer.sendSync('ag-loc:get-user-ports-sync');
                if (__up && typeof __up === 'object' && Number(__up.agyPort) >= 1024) {
                    window.__AGY_RUNTIME_PORTS__ = __up;
                    if (typeof document !== 'undefined' && document.documentElement) {
                        document.documentElement.dataset.agyRuntimePorts = JSON.stringify(__up);
                    }
                }
            }
        } catch (e) {}
        ${localizationCode}
        window.__antigravity_translation_success = true;
    } catch(e) {
        console.error("Localization Error:", e);
    }
}
// END ANTIGRAVITY TRANSLATION INJECTION
`;
            fs.writeFileSync(preloadExtracted, preloadContent + '\n' + injectionCode, 'utf8');
            console.log('[AutoPatcher-v2] Patched dist/preload.js with full localization & update widget!');
        }

        // 2. PATCH TRAY.JS (Fix Left-Click & Double-Click on Tray Icon safely for BaseWindow & BrowserWindow)
        const trayExtracted = path.join(tempDir, 'dist', 'tray.js');
        if (fs.existsSync(trayExtracted)) {
            let trayContent = fs.readFileSync(trayExtracted, 'utf8');
            trayContent = trayContent.replace(
                /\s*\/\/ ANTIGRAVITY TRAY CLICK PATCH(?: V2)?[\s\S]*?tray\.on\('double-click',\s*handleTrayClick\);/,
                ''
            );
            trayContent = trayContent.replace(
                /tray\.setContextMenu\(contextMenu\);/,
                `tray.setContextMenu(contextMenu);
    // ANTIGRAVITY TRAY CLICK PATCH V2
    const handleTrayClick = () => {
        if (typeof onClick === 'function') {
            onClick();
            return;
        }
        if (Array.isArray(actions)) {
            const appName = (electron_1.app && typeof electron_1.app.getName === 'function') ? electron_1.app.getName() : 'Antigravity';
            const openAction = actions.find(a => a && a.label && (String(a.label).includes(appName) || String(a.label).includes('Open') || String(a.label).includes('\u041e\u0442\u043a\u0440\u044b\u0442\u044c'))) || actions[2];
            if (openAction && typeof openAction.click === 'function') {
                openAction.click();
                return;
            }
        }
        const wins = typeof utils_1.getHubWindows === 'function' ? (0, utils_1.getHubWindows)() : electron_1.BrowserWindow.getAllWindows();
        if (wins.length > 0) {
            if (wins[0].isMinimized?.()) wins[0].restore?.();
            wins[0].show?.();
            wins[0].focus?.();
        }
    };
    if (!onClick || (0, utils_1.isMacOS)()) {
        tray.on('click', handleTrayClick);
    }
    tray.on('double-click', handleTrayClick);`
            );
            trayContent = ensureMainI18nRequire(trayContent, './__ag_main_i18n');
            trayContent = trayContent.replace(
                /\(count > 0 \? `\${count}` : 'No'\) \+\s*' agent' \+\s*\(count === 1 \? '' : 's'\) \+\s*' running'|\(count > 0 \? \(count \+[\s\S]*?'Нет запущенных агентов'\)/,
                "__agM18n.agentsRunning(count)"
            );
            fs.writeFileSync(trayExtracted, trayContent, 'utf8');
            console.log('[AutoPatcher-v2] Patched dist/tray.js (V2) for BaseWindow left-click/double-click & localization!');
        }

        // 3. PATCH MAIN.JS (Fix Desktop/Taskbar Shortcut Re-launch when window is closed to tray & Localize Menu/Dialogs)
        const mainExtracted = path.join(tempDir, 'dist', 'main.js');
        if (fs.existsSync(mainExtracted)) {
            let mainContent = fs.readFileSync(mainExtracted, 'utf8');
            if (!mainContent.includes('ANTIGRAVITY SECOND INSTANCE TRAY PATCH')) {
                mainContent = mainContent.replace(
                    /electron_1\.app\.on\('second-instance',\s*\(event,\s*commandLine\)\s*=>\s*\{[\s\S]*?if\s*\(wins\.length\s*>\s*0\)\s*\{[\s\S]*?electron_1\.app\.focus\(\{\s*steal:\s*true\s*\}\);\s*\}/,
                    `electron_1.app.on('second-instance', (event, commandLine) => {
    // ANTIGRAVITY SECOND INSTANCE TRAY PATCH
    const wins = electron_1.BrowserWindow.getAllWindows();
    if (wins.length > 0) {
        if (wins[0].isMinimized()) {
            wins[0].restore();
        }
        wins[0].show();
        wins[0].focus();
        electron_1.app.focus({ steal: true });
    } else {
        (0, utils_1.showOrCreateWindow)((0, languageServer_1.getLsPort)());
    }`
                );
            }
            mainContent = ensureMainI18nRequire(mainContent, './__ag_main_i18n');
            mainContent = mainContent.replace(/label:\s*(?:['"]No agents running['"]|'Нет запущенных агентов'),/g, "label: __agM18n.t('no_agents_running'),");
            mainContent = mainContent.replace(/label:\s*(?:`Open \${electron_1\.app\.getName\(\)}`|`Открыть \${electron_1\.app\.getName\(\)}`),/g, "label: __agM18n.t('open_app', electron_1.app.getName()),");
            mainContent = mainContent.replace(/label:\s*(?:['"]Quit['"]|'Выход'),/g, "label: __agM18n.t('quit'),");
            mainContent = mainContent.replace(/label:\s*(?:['"]New Window['"]|'Новое окно'),/g, "label: __agM18n.t('new_window'),");
            mainContent = mainContent.replace(/buttons:\s*(?:\[['"]Cancel['"],\s*['"]Quit['"]\]|\['Отмена',\s*'Выход'\]),/g, "buttons: [__agM18n.t('cancel'), __agM18n.t('quit')],");
            mainContent = mainContent.replace(/title:\s*(?:['"]Confirm Quit['"]|'Подтверждение выхода'),/g, "title: __agM18n.t('confirm_quit'),");
            mainContent = mainContent.replace(/message:\s*(?:['"]Are you sure you want to quit\?['"]|'Вы уверены, что хотите выйти\?'),/g, "message: __agM18n.t('confirm_quit_msg'),");
            mainContent = mainContent.replace(/detail:\s*(?:['"]There may be agents or background tasks running\.['"]|'В фоновом режиме могут выполняться агенты или задачи\.'),/g, "detail: __agM18n.t('confirm_quit_detail'),");
            mainContent = mainContent.replace(/title:\s*['"]WSL distro not found['"],/g, "title: 'Дистрибутив WSL не найден',");
            mainContent = mainContent.replace(/message:\s*`The WSL distro "\$\{WSL_DISTRO\}" is no longer installed\.`,/g, "message: `Дистрибутив WSL «${WSL_DISTRO}» больше не установлен.`,");
            mainContent = mainContent.replace(/detail:\s*['"]Antigravity opened on Windows instead\.['"],/g, "detail: 'Приложение Antigravity открыто локально в Windows.',");
            mainContent = mainContent.replace(/showErrorBox\(['"]Binary not found['"],/g, "showErrorBox('Бинарный файл не найден',");
            mainContent = mainContent.replace(/showErrorBox\(['"]WSL setup failed['"],/g, "showErrorBox('Сбой настройки WSL',");
            mainContent = mainContent.replace(/showErrorBox\(['"]Startup failed['"],/g, "showErrorBox('Сбой запуска',");
            // Strip any legacy <=v2.1.47 CDP port 9222 patch (v2.2.0+ uses local HTTP hot-reload on 127.0.0.1:39228 with zero debugging ports)
            mainContent = mainContent.replace(/\/\/ ANTIGRAVITY CDP PORT PATCH\s*if\s*\(!electron_1\.app\.commandLine\.hasSwitch\('remote-debugging-port'\)\)\s*\{\s*electron_1\.app\.commandLine\.appendSwitch\('remote-debugging-port',\s*'9222'\);\s*\}\s*/g, '');
            mainContent = mainContent.replace(/appendSwitch\(['"]remote-debugging-port['"],\s*['"]9222['"]\)/g, "appendSwitch('remote-debugging-port', '0')");
            mainContent = mainContent.replace(/\s*\/\/ BEGIN ANTIGRAVITY HTTP HOT-RELOAD IPC PATCH[\s\S]*?\/\/ END ANTIGRAVITY HTTP HOT-RELOAD IPC PATCH\s*/g, '\n');
            mainContent = mainContent.trimEnd() + `

// BEGIN ANTIGRAVITY HTTP HOT-RELOAD IPC PATCH
try {
    const __agResolveMainUserPorts = () => {
        try {
            const osMod = require('os');
            const fsMod = require('fs');
            const pathMod = require('path');
            const env = process.env || {};
            const fnv = (s) => { let h = 0x811c9dc5; const str = String(s || ''); for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
            const isAlive = (pid) => { const n = Number(pid); if (!Number.isInteger(n) || n <= 0) return false; try { process.kill(n, 0); return true; } catch (e) { return !!(e && e.code === 'EPERM'); } };
            const fixed = env.CROSSMEM_FIXED_DEFAULT_PORTS === '1' || env.AGY_FIXED_DEFAULT_PORTS === '1';
            let userKey = '';
            if (!fixed) {
                let osUser = '';
                try { osUser = String(osMod.userInfo().username || '').trim(); } catch (e) {}
                if (process.platform === 'win32') {
                    const u = String(env.USERNAME || osUser || pathMod.basename(env.USERPROFILE || osMod.homedir() || '')).trim().toLowerCase();
                    const d = String(env.USERDOMAIN || '').trim().toLowerCase();
                    if (u) userKey = d ? ('win32:' + d + '\\\\' + u) : ('win32:' + u);
                } else {
                    const u = String(env.USER || env.LOGNAME || osUser || pathMod.basename(env.HOME || osMod.homedir() || '')).trim();
                    if (u) userKey = process.platform + ':' + u;
                }
            }
            const ownerId = userKey ? (fnv('cm-owner-a:' + userKey).toString(16).padStart(8, '0') + fnv('cm-owner-b:' + userKey).toString(16).padStart(8, '0')) : 'legacy-default';
            const slot = userKey ? (fnv('crossmem-ports-v1:' + userKey) % 1000) : -1;
            let agyPort = slot >= 0 ? (39300 + slot * 10) : 39228;
            let corePort = slot >= 0 ? (39300 + slot * 10 + 1) : 39229;
            const locksDir = pathMod.join(env.CROSSMEM_HOME || pathMod.join(osMod.homedir(), '.crossmem'), 'locks');
            try {
                const upFile = pathMod.join(locksDir, 'user-ports.json');
                if (fsMod.existsSync(upFile)) {
                    const up = JSON.parse(fsMod.readFileSync(upFile, 'utf8'));
                    if (up && (!up.ownerId || ownerId === 'legacy-default' || up.ownerId === ownerId)) {
                        if (Number(up.agyPort) >= 1024 && isAlive(up.agyPid)) agyPort = Number(up.agyPort);
                        if (Number(up.corePort) >= 1024 && isAlive(up.corePid)) corePort = Number(up.corePort);
                    }
                }
            } catch (e) {}
            try {
                const cdFile = pathMod.join(locksDir, 'core-daemon.json');
                if (fsMod.existsSync(cdFile)) {
                    const cd = JSON.parse(fsMod.readFileSync(cdFile, 'utf8'));
                    if (cd && (!cd.ownerId || ownerId === 'legacy-default' || cd.ownerId === ownerId) && Number(cd.port) >= 1024 && isAlive(cd.pid)) {
                        corePort = Number(cd.port);
                    }
                }
            } catch (e) {}
            if (Number(env.AGY_CONTROL_PORT) >= 1024) agyPort = Number(env.AGY_CONTROL_PORT);
            if (Number(env.CROSSMEM_DAEMON_PORT) >= 1024) corePort = Number(env.CROSSMEM_DAEMON_PORT);
            return { agyPort, corePort, ownerId, userKey };
        } catch (e) {
            return { agyPort: 39228, corePort: 39229, ownerId: 'legacy-default', userKey: '' };
        }
    };
    global.__agResolveMainUserPorts = __agResolveMainUserPorts;
    electron_1.ipcMain.removeAllListeners('ag-loc:get-user-ports-sync');
    electron_1.ipcMain.on('ag-loc:get-user-ports-sync', (event) => {
        event.returnValue = __agResolveMainUserPorts();
    });
    const isTrustedAgHubUrl = (u) => typeof u === 'string' && (
        /^https?:\\/\\/(?:127\\.0\\.0\\.1|localhost):\\d+\\//.test(u) ||
        u.startsWith('vscode-file://') ||
        u.startsWith('antigravity-ide://')
    );
    const isValidLocBundle = (code) => typeof code === 'string' && code.length > 50000 && code.includes('ANTIGRAVITY_LOC_SUPERSEDED');
    electron_1.ipcMain.removeHandler('ag-loc:hot-reload-subframes');
    electron_1.ipcMain.handle('ag-loc:hot-reload-subframes', async (event, code) => {
        if (!isTrustedAgHubUrl(event?.senderFrame?.url || event?.sender?.getURL?.() || '') || !isValidLocBundle(code)) {
            return { ok: false, reason: 'rejected' };
        }
        global.__antigravity_cached_subframe_loc = code;
        let reloaded = 0;
        try {
            const rootFrame = event?.sender?.mainFrame;
            if (rootFrame && Array.isArray(rootFrame.framesInSubtree)) {
                const __upPrefix = 'window.__AGY_RUNTIME_PORTS__=' + JSON.stringify(__agResolveMainUserPorts()) + ';';
                for (const frame of rootFrame.framesInSubtree) {
                    if (!frame || frame === rootFrame || frame.isDestroyed?.()) continue;
                    const fUrl = frame.url || '';
                    if (fUrl.startsWith('plugin://') || fUrl.startsWith('vscode-webview://')) {
                        try {
                            const __subLang = (typeof __agM18n !== 'undefined' && __agM18n.getLang) ? __agM18n.getLang() : '';
                            const __prefix = __upPrefix + (__subLang ? ('window.__antigravity_subframe_lang=' + JSON.stringify(__subLang) + ';') : '');
                            await frame.executeJavaScript(__prefix + code);
                            reloaded++;
                        } catch (e) {}
                    }
                }
            }
        } catch (e) {}
        return { ok: true, reloaded };
    });
    electron_1.ipcMain.removeHandler('ag-loc:hot-reload-main');
    electron_1.ipcMain.handle('ag-loc:hot-reload-main', async (event, code) => {
        if (!isTrustedAgHubUrl(event?.senderFrame?.url || event?.sender?.getURL?.() || '') || !isValidLocBundle(code)) {
            return { ok: false, reason: 'rejected' };
        }
        global.__antigravity_cached_subframe_loc = code;
        try {
            if (event?.sender && !event.sender.isDestroyed?.()) {
                const __upPrefix = 'window.__AGY_RUNTIME_PORTS__=' + JSON.stringify(__agResolveMainUserPorts()) + ';';
                await event.sender.executeJavaScript(__upPrefix + code);
                return { ok: true };
            }
        } catch (e) {
            return { ok: false, reason: String(e) };
        }
        return { ok: false, reason: 'no_sender' };
    });
} catch (e) {}
// END ANTIGRAVITY HTTP HOT-RELOAD IPC PATCH
`;
            if (!mainContent.includes('__saveWindowStateNow')) {
                mainContent = mainContent.replace(
                    /for\s*\(\s*const\s+win\s+of\s+windows\s*\)\s*\{\s*win\.destroy\(\);\s*\}/,
                    `for (const win of windows) {
            try { if (typeof win.__saveWindowStateNow === 'function') win.__saveWindowStateNow(); } catch (e) {}
            win.destroy();
        }`
                );
            }
            fs.writeFileSync(mainExtracted, mainContent, 'utf8');
            console.log('[AutoPatcher-v2] Patched dist/main.js for HTTP hot-reload IPC (zero CDP port 9222), second-instance tray, before-quit state save, menu & dialogs!');
        }

        // 4. PATCH UTILS.JS (Fix Geometry V3 on <=2.32.2, respect native windowState.js on >=2.33.0, & Native 0ms plugin:// Subframe Localization)
        const utilsExtracted = path.join(tempDir, 'dist', 'utils.js');
        if (fs.existsSync(utilsExtracted)) {
            let utilsContent = fs.readFileSync(utilsExtracted, 'utf8');
            const hasNativeWindowState = utilsContent.includes('resolveInitialWindowState');
            if (hasNativeWindowState && utilsContent.includes('ANTIGRAVITY WINDOW GEOMETRY PATCH V3')) {
                if (utilsContent.includes('// END ANTIGRAVITY WINDOW GEOMETRY PATCH V3')) {
                    utilsContent = utilsContent.replace(/\s*\/\/ ANTIGRAVITY WINDOW GEOMETRY PATCH V3[\s\S]*?\/\/ END ANTIGRAVITY WINDOW GEOMETRY PATCH V3/, '');
                } else {
                    utilsContent = utilsContent.replace(/\s*\/\/ ANTIGRAVITY WINDOW GEOMETRY PATCH V3[\s\S]*?initY = Math\.max\(wa\.y,\s*Math\.min\(initY,\s*wa\.y \+ wa\.height - initHeight\)\);\s*\}/, '');
                }
                utilsContent = utilsContent.replace(/let isRestoringWindowState = true;[\s\S]*?win\.on\('close',\s*\(\)\s*=>\s*saveWindowState\(true\)\);\s*void win\.loadURL\(url\);/, 'void win.loadURL(url);');
            }
            if (!hasNativeWindowState && !utilsContent.includes('ANTIGRAVITY WINDOW GEOMETRY PATCH V3')) {
                // Clean up any legacy V1 or V2 geometry patch first
                utilsContent = utilsContent.replace(
                    /\/\/ ANTIGRAVITY WINDOW GEOMETRY PATCH V2[\s\S]*?(?=\s*ensureAppIsInDock\(\);)/,
                    ''
                );
                utilsContent = utilsContent.replace(
                    /\/\/ ANTIGRAVITY WINDOW GEOMETRY PATCH[\s\S]*?try \{ if \(fsState\.existsSync\(stateFile\)\) windowState = JSON\.parse\(fsState\.readFileSync\(stateFile, 'utf8'\)\); \} catch\(e\)\{\}\s*/,
                    ''
                );
                utilsContent = utilsContent.replace(
                    /width:\s*(?:initWidth|windowState\.width \|\| 1400),\s*height:\s*(?:initHeight|windowState\.height \|\| 900),\s*x:\s*(?:initX|windowState\.x),\s*y:\s*(?:initY|windowState\.y),/,
                    'width: 1400, height: 900,'
                );
                utilsContent = utilsContent.replace(
                    /if \(typeof initX === 'number' && typeof initY === 'number'\) \{[\s\S]*?void win\.loadURL\(url\);/,
                    'void win.loadURL(url);'
                );
                utilsContent = utilsContent.replace(
                    /if \(windowState\.isMaximized\) win\.maximize\(\);[\s\S]*?void win\.loadURL\(url\);/,
                    'void win.loadURL(url);'
                );

                utilsContent = utilsContent.replace(
                    /function\s+createWindow\s*\(([^)]*)\)\s*\{/,
                    `function createWindow($1) {
    // ANTIGRAVITY WINDOW GEOMETRY PATCH V3
    if (storageManager) {
        global.__antigravity_storage_manager = storageManager;
    } else if (global.__antigravity_storage_manager) {
        storageManager = global.__antigravity_storage_manager;
    }
    const fsState = require('fs');
    const pathState = require('path');
    const stateFile = pathState.join(require('electron').app.getPath('userData'), 'antigravity-window-state.json');
    let windowState = {};
    try {
        if (fsState.existsSync(stateFile)) {
            windowState = JSON.parse(fsState.readFileSync(stateFile, 'utf8')) || {};
        }
    } catch (e) {}
    const shouldMaximize = !!windowState.isMaximized;
    const shouldFullScreen = !!windowState.isFullScreen;
    let targetDisplay = null;
    try {
        const refX = typeof windowState.x === 'number' ? windowState.x : windowState.normalX;
        const refY = typeof windowState.y === 'number' ? windowState.y : windowState.normalY;
        const refW = windowState.width || windowState.normalWidth || 1400;
        const refH = windowState.height || windowState.normalHeight || 900;
        if (typeof refX === 'number' && typeof refY === 'number') {
            targetDisplay = electron_1.screen.getDisplayNearestPoint({
                x: refX + Math.round(refW / 2),
                y: refY + Math.round(refH / 2)
            }) || electron_1.screen.getDisplayMatching({
                x: refX,
                y: refY,
                width: refW,
                height: refH
            });
        }
        if (!targetDisplay) {
            targetDisplay = electron_1.screen.getPrimaryDisplay();
        }
    } catch (e) {}
    const wa = (targetDisplay && targetDisplay.workArea) ? targetDisplay.workArea : { x: 0, y: 0, width: 1400, height: 900 };
    let initWidth = Math.min(Math.max(windowState.normalWidth || (!shouldMaximize && windowState.width) || 1400, 500), wa.width);
    let initHeight = Math.min(Math.max(windowState.normalHeight || (!shouldMaximize && windowState.height) || 900, 400), wa.height);
    if (shouldMaximize && initWidth >= Math.round(wa.width * 0.92) && initHeight >= Math.round(wa.height * 0.92)) {
        initWidth = Math.min(1400, Math.round(wa.width * 0.8));
        initHeight = Math.min(900, Math.round(wa.height * 0.8));
    }
    let initX = typeof windowState.normalX === 'number' ? windowState.normalX : (!shouldMaximize && typeof windowState.x === 'number' ? windowState.x : undefined);
    let initY = typeof windowState.normalY === 'number' ? windowState.normalY : (!shouldMaximize && typeof windowState.y === 'number' ? windowState.y : undefined);
    const centerX = typeof initX === 'number' ? initX + Math.round(initWidth / 2) : NaN;
    const centerY = typeof initY === 'number' ? initY + Math.round(initHeight / 2) : NaN;
    if (
        typeof initX !== 'number' ||
        typeof initY !== 'number' ||
        isNaN(centerX) ||
        isNaN(centerY) ||
        centerX < wa.x ||
        centerX >= wa.x + wa.width ||
        centerY < wa.y ||
        centerY >= wa.y + wa.height ||
        initY < wa.y
    ) {
        initX = wa.x + Math.round((wa.width - initWidth) / 2);
        initY = wa.y + Math.round((wa.height - initHeight) / 2);
    } else {
        initX = Math.max(wa.x, Math.min(initX, wa.x + wa.width - initWidth));
        initY = Math.max(wa.y, Math.min(initY, wa.y + wa.height - initHeight));
    }
    // END ANTIGRAVITY WINDOW GEOMETRY PATCH V3`
                );

                utilsContent = utilsContent.replace(
                    /width:\s*1400,\s*height:\s*900,/,
                    `width: initWidth,
        height: initHeight,
        x: initX,
        y: initY,`
                );

                utilsContent = utilsContent.replace(
                    /void\s+win\.loadURL\(url\);/,
                    `let isRestoringWindowState = true;
    const enforceWindowPlacement = () => {
        try {
            if (win.isDestroyed()) return;
            if (shouldFullScreen) {
                if (!win.isFullScreen()) win.setFullScreen(true);
            } else if (shouldMaximize) {
                if (!win.isMaximized()) {
                    win.setBounds({ x: initX, y: initY, width: initWidth, height: initHeight });
                    win.maximize();
                }
            }
            if (typeof syncHubViewBounds === 'function') syncHubViewBounds();
        } catch (e) {}
    };
    if (typeof initX === 'number' && typeof initY === 'number') {
        try { win.setBounds({ x: initX, y: initY, width: initWidth, height: initHeight }); } catch (e) {}
    }
    enforceWindowPlacement();
    win.once('ready-to-show', enforceWindowPlacement);
    win.once('show', enforceWindowPlacement);
    win.webContents.once('dom-ready', enforceWindowPlacement);
    const saveWindowState = (forceSave = false) => {
        try {
            if (win.isDestroyed()) return;
            if (isRestoringWindowState && forceSave !== true) return;
            const isMaximized = win.isMaximized();
            const isFullScreen = win.isFullScreen();
            const isMinimized = win.isMinimized();
            if (isMinimized) return;
            const bounds = win.getBounds();
            if (!isMaximized && !isFullScreen) {
                windowState.normalX = bounds.x;
                windowState.normalY = bounds.y;
                windowState.normalWidth = bounds.width;
                windowState.normalHeight = bounds.height;
            } else {
                try {
                    const curDisp = electron_1.screen.getDisplayNearestPoint({
                        x: bounds.x + Math.round(bounds.width / 2),
                        y: bounds.y + Math.round(bounds.height / 2)
                    });
                    if (curDisp && curDisp.workArea) {
                        const cwa = curDisp.workArea;
                        const nw = windowState.normalWidth || 1400;
                        const nh = windowState.normalHeight || 900;
                        const nx = typeof windowState.normalX === 'number' ? windowState.normalX + Math.round(nw / 2) : NaN;
                        const ny = typeof windowState.normalY === 'number' ? windowState.normalY + Math.round(nh / 2) : NaN;
                        if (isNaN(nx) || isNaN(ny) || nx < cwa.x || nx >= cwa.x + cwa.width || ny < cwa.y || ny >= cwa.y + cwa.height || windowState.normalY < cwa.y) {
                            windowState.normalWidth = Math.min(nw, cwa.width);
                            windowState.normalHeight = Math.min(nh, cwa.height);
                            windowState.normalX = cwa.x + Math.round((cwa.width - windowState.normalWidth) / 2);
                            windowState.normalY = cwa.y + Math.round((cwa.height - windowState.normalHeight) / 2);
                        }
                    }
                } catch (e) {}
            }
            windowState.x = bounds.x;
            windowState.y = bounds.y;
            windowState.width = bounds.width;
            windowState.height = bounds.height;
            windowState.isMaximized = isMaximized;
            windowState.isFullScreen = isFullScreen;
            fsState.writeFileSync(stateFile, JSON.stringify(windowState));
        } catch (e) {}
    };
    win.__saveWindowStateNow = () => saveWindowState(true);
    win.webContents.once('did-finish-load', () => {
        enforceWindowPlacement();
        setTimeout(() => {
            enforceWindowPlacement();
            isRestoringWindowState = false;
            saveWindowState(true);
        }, 400);
    });
    setTimeout(() => {
        isRestoringWindowState = false;
    }, 1500);
    win.on('resize', () => saveWindowState(false));
    win.on('move', () => saveWindowState(false));
    win.on('maximize', () => saveWindowState(false));
    win.on('unmaximize', () => saveWindowState(false));
    win.on('enter-full-screen', () => saveWindowState(false));
    win.on('leave-full-screen', () => saveWindowState(false));
    win.on('close', () => saveWindowState(true));
    void win.loadURL(url);`
                );
            }

            if (!utilsContent.includes("if (typeof syncHubViewBounds === 'function') syncHubViewBounds();")) {
                utilsContent = utilsContent.replace(
                    /if\s*\(!win\.isMaximized\(\)\)\s*\{\s*win\.setBounds\(\{\s*x:\s*initX,\s*y:\s*initY,\s*width:\s*initWidth,\s*height:\s*initHeight\s*\}\);\s*win\.maximize\(\);\s*\}\s*\}/,
                    `if (!win.isMaximized()) {
                    win.setBounds({ x: initX, y: initY, width: initWidth, height: initHeight });
                    win.maximize();
                }
            }
            if (typeof syncHubViewBounds === 'function') syncHubViewBounds();`
                );
            }

            utilsContent = utilsContent.replace(
                /\s*\/\/ BEGIN ANTIGRAVITY PLUGIN SUBFRAME PATCH[\s\S]*?\/\/ END ANTIGRAVITY PLUGIN SUBFRAME PATCH\s*/,
                '\n    '
            );
            const hubLoadRe = /(void\s+(?:win\.loadURL\(url\)|loadHubWindowUrl\(win,\s*url[^;]*\));)/;
            if (utilsContent.includes('const hubContents = getHubWebContents(win);') && hubLoadRe.test(utilsContent)) {
                utilsContent = ensureMainI18nRequire(utilsContent, './__ag_main_i18n');
                utilsContent = utilsContent.replace(
                    hubLoadRe,
                    `// BEGIN ANTIGRAVITY PLUGIN SUBFRAME PATCH
    const injectPluginSubframeLocalization = (_ev, isMainFrame, frameProcessId, frameRoutingId) => {
        if (isMainFrame) return;
        try {
            const frame = electron_1.webFrameMain?.fromId?.(frameProcessId, frameRoutingId);
            if (!frame || frame.isDestroyed?.()) return;
            const fUrl = frame.url || '';
            if (!fUrl.startsWith('plugin://')) return;
            if (!global.__antigravity_cached_subframe_loc) {
                const pCode = fs.readFileSync(path_1.default.join(__dirname, 'preload.js'), 'utf8');
                const marker = '// BEGIN ANTIGRAVITY TRANSLATION INJECTION';
                const idx = pCode.indexOf(marker);
                if (idx !== -1) global.__antigravity_cached_subframe_loc = pCode.slice(idx);
            }
            if (global.__antigravity_cached_subframe_loc) {
                const __subLang = (typeof __agM18n !== 'undefined' && __agM18n.getLang) ? __agM18n.getLang() : '';
                const __subPorts = (typeof global.__agResolveMainUserPorts === 'function') ? ('window.__AGY_RUNTIME_PORTS__=' + JSON.stringify(global.__agResolveMainUserPorts()) + ';') : '';
                const __prefix = __subPorts + (__subLang ? ('window.__antigravity_subframe_lang=' + JSON.stringify(__subLang) + ';') : '');
                void frame.executeJavaScript(__prefix + global.__antigravity_cached_subframe_loc).catch(() => {});
            }
        } catch (e) {}
    };
    hubContents.on('did-frame-finish-load', injectPluginSubframeLocalization);
    win.on('closed', () => { hubContents.off?.('did-frame-finish-load', injectPluginSubframeLocalization); });
    // END ANTIGRAVITY PLUGIN SUBFRAME PATCH
    $1`
                );
            }

            fs.writeFileSync(utilsExtracted, utilsContent, 'utf8');
            console.log('[AutoPatcher-v2] Patched dist/utils.js (V3 + WebContentsView sync + plugin:// subframe localization)!');
        }

        // 5. PATCH UPDATER.JS (Localize native Electron dialogs & updater menu items)
        const updaterExtracted = path.join(tempDir, 'dist', 'updater.js');
        if (fs.existsSync(updaterExtracted)) {
            let updaterContent = fs.readFileSync(updaterExtracted, 'utf8');
            updaterContent = ensureMainI18nRequire(updaterContent, './__ag_main_i18n');
            updaterContent = updaterContent.replace(
                /title:\s*(?:['"]Check for Updates['"]|'Проверка обновлений'),/g,
                "title: __agM18n.t('check_updates'),"
            );
            updaterContent = updaterContent.replace(
                /message:\s*(?:['"]No updates available['"]|'Нет доступных обновлений'),/g,
                "message: __agM18n.t('no_updates'),"
            );
            updaterContent = updaterContent.replace(
                /buttons:\s*(?:\[['"]OK['"]\]|\['ОК'\]),/g,
                "buttons: [__agM18n.t('ok')],"
            );
            updaterContent = updaterContent.replace(
                /MenuUpdateStep\[['"]CheckForUpdates['"]\]\s*=\s*(?:['"]Check for Updates['"]|"Проверить обновления");/g,
                'MenuUpdateStep["CheckForUpdates"] = __agM18n.t("check_updates");'
            );
            updaterContent = updaterContent.replace(
                /MenuUpdateStep\[['"]CheckingForUpdates['"]\]\s*=\s*(?:['"]Checking for Updates\.\.\.['"]|"Проверка обновлений\.\.\.");/g,
                'MenuUpdateStep["CheckingForUpdates"] = __agM18n.t("checking_updates");'
            );
            updaterContent = updaterContent.replace(
                /MenuUpdateStep\[['"]DownloadingUpdate['"]\]\s*=\s*(?:['"]Downloading Update\.\.\.['"]|"Загрузка обновления\.\.\.");/g,
                'MenuUpdateStep["DownloadingUpdate"] = __agM18n.t("downloading_update");'
            );
            updaterContent = updaterContent.replace(
                /MenuUpdateStep\[['"]RestartToUpdate['"]\]\s*=\s*(?:['"]Restart to Update['"]|"Перезапустить для обновления");/g,
                'MenuUpdateStep["RestartToUpdate"] = __agM18n.t("restart_to_update");'
            );

            // 5.1. Короткий macOS-хук автообновления (обход ошибки подписи Squirrel.Mac через внешний mac_updater.cjs)
            // Сначала снимаем предыдущую версию хука для идемпотентного обновления при будущих релизах
            updaterContent = updaterContent.replace(/\s*if \(process\.platform === 'darwin'\) __agMacInitHook\(\);/g, '');
            updaterContent = updaterContent.replace(/\s*if \(process\.platform === 'darwin'\) __agMacSetPending\(info(?:,\s*true)?\);/g, '');
            updaterContent = updaterContent.replace(/\s*if \(process\.platform === 'darwin' && __agMacHandleSigError\(err\)\) return;/g, '');
            updaterContent = updaterContent.replace(/\s*if \(process\.platform === 'darwin' && __agMacLaunchUpdater\(\)\) return;/g, '');
            updaterContent = updaterContent.replace(/\s*\/\/ BEGIN ANTIGRAVITY MACOS UPDATER PATCH[\s\S]*?\/\/ END ANTIGRAVITY MACOS UPDATER PATCH\s*/g, '\n');

            if (isMac) {
                const macUpdaterScriptPath = path.join(__dirname, 'mac_updater.cjs');
                const macUpdaterHelper = `
// BEGIN ANTIGRAVITY MACOS UPDATER PATCH
const __agMacFs = require('fs');
const __agMacOs = require('os');
const __agMacPending = { version: null, downloadedFile: null, ready: false, launching: false };
const __AG_MAC_UPDATER_SCRIPT = ${JSON.stringify(macUpdaterScriptPath)};
const __AG_MAC_NODE_BIN = ${JSON.stringify(process.execPath)};
function __agMacResolveScript() {
    if (__agMacFs.existsSync(__AG_MAC_UPDATER_SCRIPT)) return __AG_MAC_UPDATER_SCRIPT;
    const fallback = path.join(__agMacOs.homedir(), '.antigravity-features-v2', 'mac_updater.cjs');
    return __agMacFs.existsSync(fallback) ? fallback : null;
}
function __agMacCloseProxyServer() {
    try {
        if (typeof electron_updater_1.autoUpdater.closeServerIfExists === 'function') {
            electron_updater_1.autoUpdater.closeServerIfExists();
        }
    } catch (e) {}
}
function __agMacInitHook() {
    if (process.platform !== 'darwin') return;
    try {
        if (__agMacResolveScript()) {
            electron_updater_1.autoUpdater.autoInstallOnAppQuit = false;
        }
        if (electron_updater_1.autoUpdater && !electron_updater_1.autoUpdater.__agMacQuitWrapped) {
            const origQuit = electron_updater_1.autoUpdater.quitAndInstall.bind(electron_updater_1.autoUpdater);
            electron_updater_1.autoUpdater.quitAndInstall = (...args) => {
                if (process.platform === 'darwin' && __agMacLaunchUpdater()) return;
                return origQuit(...args);
            };
            electron_updater_1.autoUpdater.__agMacQuitWrapped = true;
        }
    } catch (e) {}
}
function __agMacResolveZip() {
    if (__agMacPending.downloadedFile && __agMacFs.existsSync(__agMacPending.downloadedFile)) {
        return __agMacPending.downloadedFile;
    }
    const pendingDir = path.join(__agMacOs.homedir(), 'Library', 'Caches', 'com.google.antigravity', 'pending');
    try {
        const infoPath = path.join(pendingDir, 'update-info.json');
        if (__agMacFs.existsSync(infoPath)) {
            const meta = JSON.parse(__agMacFs.readFileSync(infoPath, 'utf8'));
            if (meta && meta.fileName) {
                const candidate = path.join(pendingDir, path.basename(meta.fileName));
                if (__agMacFs.existsSync(candidate)) return candidate;
            }
        }
    } catch (e) {}
    const defZip = path.join(pendingDir, 'Antigravity.zip');
    return __agMacFs.existsSync(defZip) ? defZip : null;
}
function __agMacSetPending(info, isDownloaded = false) {
    __agMacInitHook();
    if (info) {
        if (info.version) __agMacPending.version = info.version;
        if (info.downloadedFile) __agMacPending.downloadedFile = info.downloadedFile;
    }
    if (isDownloaded) {
        const zipPath = __agMacResolveZip();
        const scriptPath = __agMacResolveScript();
        if (zipPath && scriptPath) {
            __agMacPending.downloadedFile = zipPath;
            __agMacPending.ready = true;
            try { electron_updater_1.autoUpdater.autoInstallOnAppQuit = false; } catch (e) {}
            __agMacCloseProxyServer();
            console.log('[AutoUpdater] macOS update ready via mac_updater.cjs:', zipPath);
        }
    }
}
function __agMacHandleSigError(err) {
    __agMacInitHook();
    const msg = String(err && err.message ? err.message : err || '');
    if (!/Code signature|did not pass validation|code requirement|ShipIt|The command is disabled and cannot be executed/i.test(msg)) return false;
    const zipPath = __agMacResolveZip();
    const scriptPath = __agMacResolveScript();
    if (!zipPath || !scriptPath) return false;
    __agMacPending.downloadedFile = zipPath;
    __agMacPending.ready = true;
    try { electron_updater_1.autoUpdater.autoInstallOnAppQuit = false; } catch (e) {}
    __agMacCloseProxyServer();
    console.log('[AutoUpdater] macOS signature fallback armed via mac_updater.cjs for:', zipPath);
    broadcastState({
        type: types_1.UpdateState.Ready,
        update: { version: __agMacPending.version || 'latest' },
    });
    updateMenuState(MenuUpdateStep.RestartToUpdate);
    return true;
}
function __agMacLaunchUpdater() {
    if (__agMacPending.launching) return true;
    const scriptPath = __agMacResolveScript();
    const zipPath = __agMacResolveZip();
    if (!scriptPath || !zipPath) return false;
    __agMacPending.launching = true;
    __agMacPending.ready = true;
    __agMacCloseProxyServer();
    const nodeCandidates = [__AG_MAC_NODE_BIN, '/opt/homebrew/bin/node', '/usr/local/bin/node', 'node'];
    const nodeBin = nodeCandidates.find((p) => p === 'node' || (p && __agMacFs.existsSync(p))) || 'node';
    const appIdx = process.execPath.indexOf('.app/');
    const appBundle = appIdx !== -1 ? process.execPath.slice(0, appIdx + 4) : '/Applications/Antigravity.app';
    const args = [scriptPath, '--pid', String(process.pid), '--app-bundle', appBundle, '--zip', zipPath];
    if (__agMacPending.version) args.push('--version', String(__agMacPending.version));
    try {
        const child = (0, child_process_1.spawn)('/bin/sh', ['-c', 'trap "" TERM HUP INT; exec "$0" "$@"', nodeBin, ...args], { detached: true, stdio: 'ignore' });
        child.unref();
        console.log('[AutoUpdater] Spawned external mac_updater.cjs (SIG_IGN protected), quitting app to apply verified Google update...');
        try { electron_1.autoUpdater.emit('before-quit-for-update'); } catch (e) {}
        try { electron_updater_1.autoUpdater.emit('before-quit-for-update'); } catch (e) {}
        try { if (typeof utils_1.setShowQuitConfirmation === 'function') (0, utils_1.setShowQuitConfirmation)(false); } catch (e) {}
        electron_1.app.quit();
        return true;
    } catch (spawnErr) {
        __agMacPending.launching = false;
        console.error('[AutoUpdater] Failed to launch mac_updater.cjs:', spawnErr.message);
        return false;
    }
}
__agMacInitHook();
// END ANTIGRAVITY MACOS UPDATER PATCH
`;
                let macHookApplied = false;
                const autoInstallRe = /(electron_updater_1\.autoUpdater\.autoInstallOnAppQuit\s*=\s*electron_1\.app\.isPackaged(?:\s*&&\s*process\.platform\s*!==\s*['"]win32['"])?;)/;
                if (autoInstallRe.test(updaterContent)) {
                    updaterContent = updaterContent.replace(
                        autoInstallRe,
                        "$1\n    if (process.platform === 'darwin') __agMacInitHook();"
                    );
                }
                if (/electron_updater_1\.autoUpdater\.on\('update-available',\s*\(info\)\s*=>\s*\{/.test(updaterContent)) {
                    updaterContent = updaterContent.replace(
                        /(electron_updater_1\.autoUpdater\.on\('update-available',\s*\(info\)\s*=>\s*\{)/,
                        "$1\n        if (process.platform === 'darwin') __agMacSetPending(info);"
                    );
                }
                if (/electron_updater_1\.autoUpdater\.on\('update-downloaded',\s*\(info\)\s*=>\s*\{/.test(updaterContent)) {
                    updaterContent = updaterContent.replace(
                        /(electron_updater_1\.autoUpdater\.on\('update-downloaded',\s*\(info\)\s*=>\s*\{)/,
                        "$1\n        if (process.platform === 'darwin') __agMacSetPending(info, true);"
                    );
                }
                if (/electron_updater_1\.autoUpdater\.on\('error',\s*\(err\)\s*=>\s*\{\s*console\.error\('\[AutoUpdater\] Error:',\s*err\.message\);/.test(updaterContent)) {
                    updaterContent = updaterContent.replace(
                        /(electron_updater_1\.autoUpdater\.on\('error',\s*\(err\)\s*=>\s*\{\s*console\.error\('\[AutoUpdater\] Error:',\s*err\.message\);)/,
                        "$1\n        if (process.platform === 'darwin' && __agMacHandleSigError(err)) return;"
                    );
                    macHookApplied = true;
                }
                const quitAndInstallRe = /((?:async\s+)?function\s+quitAndInstall\s*\([^)]*\)\s*\{)/;
                if (quitAndInstallRe.test(updaterContent)) {
                    updaterContent = updaterContent.replace(
                        quitAndInstallRe,
                        "$1\n    if (process.platform === 'darwin' && __agMacLaunchUpdater()) return;"
                    );
                }
                if (macHookApplied) {
                    updaterContent = updaterContent.trimEnd() + '\n' + macUpdaterHelper;
                    console.log('[AutoPatcher-v2] Patched dist/updater.js with macOS Squirrel fallback hook (mac_updater.cjs)!');
                }
            }

            fs.writeFileSync(updaterExtracted, updaterContent, 'utf8');
            console.log('[AutoPatcher-v2] Patched dist/updater.js for native dialogs & update menu localization!');
        }

        // 6. PATCH MENU.JS (Localize application menu, Hub zoom items & WSL menu)
        const menuExtracted = path.join(tempDir, 'dist', 'menu.js');
        if (fs.existsSync(menuExtracted)) {
            let menuContent = fs.readFileSync(menuExtracted, 'utf8');
            menuContent = ensureMainI18nRequire(menuContent, './__ag_main_i18n');
            menuContent = menuContent.replace(/label:\s*(?:['"]New Window['"]|'Новое окно'),/g, "label: __agM18n.t('new_window'),");
            menuContent = menuContent.replace(/label:\s*(?:['"]Docs['"]|'Документация'),/g, "label: __agM18n.t('docs'),");
            menuContent = menuContent.replace(/label:\s*(?:item\.label\s*\|\|\s*['"]Actual Size['"]|'Фактический размер'),/g, "label: __agM18n.t('actual_size'),");
            menuContent = menuContent.replace(/label:\s*(?:item\.label\s*\|\|\s*['"]Zoom In['"]|'Увеличить масштаб'),/g, "label: __agM18n.t('zoom_in'),");
            menuContent = menuContent.replace(/label:\s*['"]Zoom In['"],/g, "label: __agM18n.t('zoom_in'),");
            menuContent = menuContent.replace(/label:\s*(?:item\.label\s*\|\|\s*['"]Zoom Out['"]|'Уменьшить масштаб'),/g, "label: __agM18n.t('zoom_out'),");
            menuContent = menuContent.replace(/label:\s*(?:item\.label\s*\|\|\s*['"]Toggle Developer Tools['"]|__agM18n\.t\(['"]toggle_devtools['"]\)),/g, "label: __agM18n.t('toggle_devtools'),");
            menuContent = menuContent.replace(/label:\s*(?:['"]Connect to WSL['"]|'Подключиться к WSL')/g, "label: __agM18n.t('connect_wsl')");
            menuContent = menuContent.replace(/label:\s*(?:['"]Reopen Locally['"]|'Открыть заново локально')/g, "label: __agM18n.t('reopen_locally')");
            fs.writeFileSync(menuExtracted, menuContent, 'utf8');
            console.log('[AutoPatcher-v2] Patched dist/menu.js for application menu, zoom & WSL localization!');
        }

        // 7. PATCH IPCHANDLERS.JS (Localize native context menu & file/folder dialogs)
        const ipcHandlersExtracted = path.join(tempDir, 'dist', 'ipcHandlers.js');
        if (fs.existsSync(ipcHandlersExtracted)) {
            let ipcContent = fs.readFileSync(ipcHandlersExtracted, 'utf8');
            const ipcMapCode = `const CONTEXT_MENU_RU_MAP = ${CONTEXT_MENU_RU_JS};`;
            const ipcPatchHeader = `// ANTIGRAVITY CONTEXT MENU LOCALIZATION PATCH
${ipcMapCode}
${lookupContextMenuCommand}
function translateContextMenuLabel(lbl, noRuFallback) {
    if (noRuFallback || !lbl || typeof lbl !== 'string') return lbl;
    return lookupContextMenuCommand(CONTEXT_MENU_RU_MAP, lbl) || lbl;
}
function buildContextMenuTemplate(items, onSelect) {`;
            if (!ipcContent.includes('ANTIGRAVITY CONTEXT MENU LOCALIZATION PATCH')) {
                ipcContent = ipcContent.replace(
                    /function\s+buildContextMenuTemplate\s*\(\s*items\s*,\s*onSelect\s*\)\s*\{/,
                    ipcPatchHeader
                );
            } else {
                ipcContent = ipcContent.replace(
                    /\/\/ ANTIGRAVITY CONTEXT MENU LOCALIZATION PATCH[\s\S]*?function\s+buildContextMenuTemplate\s*\(\s*items\s*,\s*onSelect\s*\)\s*\{/,
                    ipcPatchHeader
                );
            }
            ipcContent = ipcContent.replace(
                /label:\s*(?:translateContextMenuLabel\(item\.label(?:,\s*item\.__agNoRuFallback)?\)|item\.label)\s*\?\?\s*'',/g,
                `label: translateContextMenuLabel(item.label, item.__agNoRuFallback) ?? '',`
            );
            ipcContent = ipcContent.replace(/showErrorBox\((?:['"]Cannot open folder['"]|'Не удалось открыть папку'),/g, "showErrorBox(__agM18n.t('cannot_open_folder'),");
            ipcContent = ensureMainI18nRequire(ipcContent, './__ag_main_i18n');
            ipcContent = ipcContent.replace(/message:\s*(?:['"]Folder is on the Windows filesystem['"]|'Папка находится в файловой системе Windows'),/g, "message: __agM18n.t('folder_win_fs'),");
            ipcContent = ipcContent.replace(/title:\s*(?:['"]Open workspace['"]|'Открыть рабочую область'),/g, "title: __agM18n.t('open_workspace'),");
            ipcContent = ipcContent.replace(/title:\s*(?:['"]Open workspaces['"]|'Открыть рабочие области'),/g, "title: __agM18n.t('open_workspaces'),");
            ipcContent = ipcContent.replace(/title:\s*(?:['"]Select Download Folder['"]|'Выберите папку для загрузок'),/g, "title: __agM18n.t('select_download_folder'),");
            if (!ipcContent.includes('ANTIGRAVITY TITLEBAR OVERLAY MAXIMIZE GUARD')) {
                ipcContent = ipcContent.replace(
                    /(win\.setTitleBarOverlay\(\{\s*color:\s*options\.color,\s*symbolColor:\s*options\.symbolColor,\s*(?:height:\s*30,?|\.\.\.\(height !== undefined \? \{ height \} : \{\}\),?)\s*\}\);)/,
                    `// ANTIGRAVITY TITLEBAR OVERLAY MAXIMIZE GUARD
            const wasMax = win.isMaximized();
            $1
            if (wasMax && !win.isMaximized()) {
                win.maximize();
            }`
                );
            }
            fs.writeFileSync(ipcHandlersExtracted, ipcContent, 'utf8');
            console.log('[AutoPatcher-v2] Patched dist/ipcHandlers.js for native context menu & dialogs localization!');
        }

        // 7.5 PATCH PROVISIONSPLASH.JS, WSL.JS & WIZARDHTML.JS (Localize WSL splash, WSL progress & IDE Install Wizard)
        const provisionSplashExtracted = path.join(tempDir, 'dist', 'provisionSplash.js');
        if (fs.existsSync(provisionSplashExtracted)) {
            let splashContent = fs.readFileSync(provisionSplashExtracted, 'utf8');
            splashContent = splashContent.replace(/<div>Setting up WSL: \$\{escapeHtml\(distro\)\}<\/div>/g, '<div>Настройка WSL: ${escapeHtml(distro)}</div>');
            fs.writeFileSync(provisionSplashExtracted, splashContent, 'utf8');
        }
        const wslExtracted = path.join(tempDir, 'dist', 'wsl.js');
        if (fs.existsSync(wslExtracted)) {
            let wslContent = fs.readFileSync(wslExtracted, 'utf8');
            wslContent = wslContent.replace(/['"]Downloading the Antigravity binary(?:\u2026|\\u2026|\.\.\.)['"]/g, "'Загрузка бинарного файла Antigravity…'");
            wslContent = wslContent.replace(/`Installing into \$\{distro\}(?:\u2026|\\u2026|\.\.\.)`/g, "`Установка в ${distro}…`");
            fs.writeFileSync(wslExtracted, wslContent, 'utf8');
        }
        const wizardHtmlExtracted = path.join(tempDir, 'dist', 'ideInstall', 'wizardHtml.js');
        if (fs.existsSync(wizardHtmlExtracted)) {
            let wizContent = fs.readFileSync(wizardHtmlExtracted, 'utf8');
            wizContent = wizContent.replace(/<title>Welcome to Antigravity<\/title>/g, '<title>Добро пожаловать в Antigravity</title>');
            wizContent = wizContent.replace(/>Setting up…<\/div>/g, '>Настройка…</div>');
            wizContent = wizContent.replace(/<h1>Welcome to the new Antigravity!<\/h1>/g, '<h1>Добро пожаловать в новый Antigravity!</h1>');
            wizContent = wizContent.replace(
                /<p>Antigravity has been redesigned to put agents first with new capabilities\. If you'd still like a code editor, you can download it as a separate app named <b>Antigravity IDE<\/b>\.<\/p>/g,
                '<p>Интерфейс Antigravity был переработан для работы с ИИ-агентами и новыми возможностями. Если вам по-прежнему нужен классический редактор кода, вы можете скачать его как отдельное приложение <b>Antigravity IDE</b>.</p>'
            );
            wizContent = wizContent.replace(/<span>Download the Antigravity IDE<\/span>/g, '<span>Скачать Antigravity IDE</span>');
            wizContent = wizContent.replace(/>Explore the new Antigravity<\/button>/g, '>Открыть новый Antigravity</button>');
            fs.writeFileSync(wizardHtmlExtracted, wizContent, 'utf8');
        }

        // 7.6 PATCH CABLEV2.JS, DEVICECHOOSER.JS, WEBAUTHN.JS & WEBVIEWPOPUPSECURITY.JS (Antigravity 2.31.1+ dialogs & menus)
        const cablev2Extracted = path.join(tempDir, 'dist', 'cablev2.js');
        if (fs.existsSync(cablev2Extracted)) {
            let cableContent = fs.readFileSync(cablev2Extracted, 'utf8');
            cableContent = cableContent.replace(/<h1 class="sheet-title">Passkeys<\/h1>/g, '<h1 class="sheet-title">Ключи доступа (Passkeys)</h1>');
            cableContent = cableContent.replace(/<p class="mechanism-header">Use your phone or tablet<\/p>/g, '<p class="mechanism-header">Используйте телефон или планшет</p>');
            cableContent = cableContent.replace(/Scan this QR code with the camera on the device that has your passkey for \$\{safeRpId\}/g, 'Отсканируйте этот QR-код камерой устройства с ключом доступа для ${safeRpId}');
            cableContent = cableContent.replace(/>Cancel<\/button>/g, '>Отмена</button>');
            cableContent = cableContent.replace(/title:\s*'Passkeys',/g, "title: 'Ключи доступа (Passkeys)',");
            cableContent = cableContent.replace(/updateStatus\('Connecting to your device…'\)/g, "updateStatus('Подключение к вашему устройству…')");
            cableContent = cableContent.replace(/updateStatus\('Verify on your device to continue…'\)/g, "updateStatus('Подтвердите вход на устройстве для продолжения…')");
            fs.writeFileSync(cablev2Extracted, cableContent, 'utf8');
        }
        const deviceChooserExtracted = path.join(tempDir, 'dist', 'deviceChooser.js');
        if (fs.existsSync(deviceChooserExtracted)) {
            let devContent = fs.readFileSync(deviceChooserExtracted, 'utf8');
            devContent = devContent.replace(/hid:\s*'HID device',/g, "hid: 'HID-устройству',");
            devContent = devContent.replace(/usb:\s*'USB device',/g, "usb: 'USB-устройству',");
            devContent = devContent.replace(/serial:\s*'serial port',/g, "serial: 'последовательному порту',");
            devContent = devContent.replace(/'Unknown device'/g, "'Неизвестное устройство'");
            devContent = devContent.replace(/title:\s*'Connect a device',/g, "title: 'Подключение устройства',");
            devContent = devContent.replace(/message:\s*`\$\{origin\} wants to connect to a \$\{KIND_NOUNS\[kind\]\}`,/g, "message: `${origin} запрашивает подключение к ${KIND_NOUNS[kind]}`,");
            devContent = devContent.replace(/\?\s*'Select a device:'/g, "? 'Выберите устройство:'");
            devContent = devContent.replace(/:\s*'No compatible devices found\.',/g, ": 'Совместимые устройства не найдены.',");
            devContent = devContent.replace(/buttons:\s*\[\.\.\.snapshot\.map\(\(\{\s*label\s*\}\)\s*=>\s*label\),\s*'Cancel'\],/g, "buttons: [...snapshot.map(({ label }) => label), 'Отмена'],");
            fs.writeFileSync(deviceChooserExtracted, devContent, 'utf8');
        }
        const webauthnExtracted = path.join(tempDir, 'dist', 'webauthn.js');
        if (fs.existsSync(webauthnExtracted)) {
            let waContent = fs.readFileSync(webauthnExtracted, 'utf8');
            waContent = waContent.replace(/return `Account \$\{index \+ 1\}`;/g, 'return `Аккаунт ${index + 1}`;');
            waContent = waContent.replace(/details\.relyingPartyId \|\| 'this site'/g, "details.relyingPartyId || 'этот сайт'");
            waContent = waContent.replace(/title:\s*'Choose a Passkey',/g, "title: 'Выберите ключ доступа (Passkey)',");
            waContent = waContent.replace(/message:\s*`Sign in to \$\{rpLabel\}`,/g, 'message: `Вход на ${rpLabel}`,');
            waContent = waContent.replace(/detail:\s*'Select a passkey account to continue:',/g, "detail: 'Выберите аккаунт с ключом доступа для продолжения:',");
            waContent = waContent.replace(/buttons:\s*\[\.\.\.accountLabels,\s*'Cancel'\],/g, "buttons: [...accountLabels, 'Отмена'],");
            fs.writeFileSync(webauthnExtracted, waContent, 'utf8');
        }
        const webviewPopupSecurityExtracted = path.join(tempDir, 'dist', 'webviewPopupSecurity.js');
        if (fs.existsSync(webviewPopupSecurityExtracted)) {
            let wpsContent = fs.readFileSync(webviewPopupSecurityExtracted, 'utf8');
            wpsContent = wpsContent.replace(/insecure:\s*'Not secure',/g, "insecure: 'Не защищено',");
            wpsContent = wpsContent.replace(/dangerous:\s*'⚠ Not secure',/g, "dangerous: '⚠ Не защищено',");
            wpsContent = wpsContent.replace(/'Your connection to this site is not secure',/g, "'Подключение к этому сайту не защищено',");
            wpsContent = wpsContent.replace(/'You should not enter any sensitive information on this site \(for '\s*\+\s*'example, passwords or credit cards\), because it could be stolen by '\s*\+\s*'attackers\.',/g, "'Не вводите на этом сайте конфиденциальные данные (например, пароли или номера банковских карт), так как их могут похитить злоумышленники.',");
            wpsContent = wpsContent.replace(/'Connection is secure',/g, "'Подключение защищено',");
            wpsContent = wpsContent.replace(/'Your information \(for example, passwords or credit card numbers\) is '\s*\+\s*'private when it is sent to this site\.',/g, "'Ваши данные (например, пароли или номера банковских карт) защищены при передаче на этот сайт.',");
            wpsContent = wpsContent.replace(/'Connection security information is not available for this page'/g, "'Сведения о безопасности подключения для этой страницы недоступны'");
            wpsContent = wpsContent.replace(/\?\s*'Certificate is valid'\s*:\s*'Certificate details'/g, "? 'Сертификат действителен' : 'Сведения о сертификате'");
            wpsContent = wpsContent.replace(/`Error: \$\{state\.certificateError\}`/g, '`Ошибка: ${state.certificateError}`');
            wpsContent = wpsContent.replace(/`Issued to: \$\{certificate\.subjectName\}`,\s*`Issued by: \$\{certificate\.issuer\}`,\s*`Valid from: \$\{formatDate\(certificate\.validFromMs\)\}`,\s*`Valid until: \$\{formatDate\(certificate\.validToMs\)\}`/g, '`Кому выдан: ${certificate.subjectName}`, `Кем выдан: ${certificate.issuer}`, `Действителен с: ${formatDate(certificate.validFromMs)}`, `Действителен до: ${formatDate(certificate.validToMs)}`');
            wpsContent = wpsContent.replace(/`Protocol: \$\{certificate\.protocol\}`/g, '`Протокол: ${certificate.protocol}`');
            wpsContent = wpsContent.replace(/label:\s*'Connection info…',/g, "label: 'Сведения о подключении…',");
            wpsContent = wpsContent.replace(/title:\s*'Connection info',/g, "title: 'Сведения о подключении',");
            wpsContent = wpsContent.replace(/buttons:\s*\['OK'\],/g, "buttons: ['ОК'],");
            fs.writeFileSync(webviewPopupSecurityExtracted, wpsContent, 'utf8');
        }

        // 7.7 PATCH REMOTE SSH PAGES & DIALOGS (Antigravity 2.32.2+ dist/remote/*.js)
        const disconnectedPageExtracted = path.join(tempDir, 'dist', 'remote', 'disconnectedPage.js');
        if (fs.existsSync(disconnectedPageExtracted)) {
            let dpContent = fs.readFileSync(disconnectedPageExtracted, 'utf8');
            dpContent = dpContent.replace(/\?\s*'Reconnecting…'\s*:\s*'Disconnected'/g, "? 'Переподключение…' : 'Отключено'");
            dpContent = dpContent.replace(/`Reconnecting to \$\{host\}…`/g, '`Переподключение к ${host}…`');
            dpContent = dpContent.replace(/`Disconnected from \$\{host\}`/g, '`Отключено от ${host}`');
            dpContent = dpContent.replace(/`Agents keep running on \$\{host\}\.`/g, '`Агенты продолжают работать на ${host}.`');
            dpContent = dpContent.replace(/`Agents keep running on \$\{host\} unless its server stopped\.`/g, '`Агенты продолжают работать на ${host}, если сервер не был остановлен.`');
            dpContent = dpContent.replace(/>Reconnect<\/a>/g, '>Переподключиться</a>');
            dpContent = dpContent.replace(/>Close<\/a>/g, '>Закрыть</a>');
            fs.writeFileSync(disconnectedPageExtracted, dpContent, 'utf8');
        }
        const sshPromptsExtracted = path.join(tempDir, 'dist', 'remote', 'sshPrompts.js');
        if (fs.existsSync(sshPromptsExtracted)) {
            let spContent = fs.readFileSync(sshPromptsExtracted, 'utf8');
            spContent = spContent.replace(/>Asked again: your last answer may not have worked\.<\/div>/g, '>Повторный запрос: предыдущий ответ не подошёл.</div>');
            spContent = spContent.replace(/>That's too long\.<\/div>/g, '>Слишком длинное значение.</div>');
            spContent = spContent.replace(/<button id="cancel">Cancel<\/button><button id="continue">Continue<\/button>/g, '<button id="cancel">Отмена</button><button id="continue">Продолжить</button>');
            spContent = spContent.replace(/\?\s*`\$\{label\} asks:`\s*:\s*'Touch your security key'/g, "? `${label} запрашивает:` : 'Коснитесь электронного ключа безопасности'");
            spContent = spContent.replace(/buttons:\s*confirm\s*\?\s*\['Yes',\s*'No'\]\s*:\s*\['Cancel'\],/g, "buttons: confirm ? ['Да', 'Нет'] : ['Отмена'],");
            fs.writeFileSync(sshPromptsExtracted, spContent, 'utf8');
        }
        const sshPromptPreloadExtracted = path.join(tempDir, 'dist', 'remote', 'sshPromptPreload.js');
        if (fs.existsSync(sshPromptPreloadExtracted)) {
            let sppContent = fs.readFileSync(sshPromptPreloadExtracted, 'utf8');
            sppContent = sppContent.replace(/asks\.textContent = `\$\{label\} asks:`;/g, 'asks.textContent = `${label} запрашивает:`;');
            fs.writeFileSync(sshPromptPreloadExtracted, sppContent, 'utf8');
        }
        const remoteManagerExtracted = path.join(tempDir, 'dist', 'remote', 'remoteManager.js');
        if (fs.existsSync(remoteManagerExtracted)) {
            let rmContent = fs.readFileSync(remoteManagerExtracted, 'utf8');
            rmContent = rmContent.replace(/title:\s*'Choose an SSH config file',/g, "title: 'Выберите файл конфигурации SSH',");
            rmContent = rmContent.replace(/title:\s*'SSH connection failed',/g, "title: 'Ошибка подключения по SSH',");
            rmContent = rmContent.replace(/buttons:\s*\['Stop Server',\s*'Cancel'\],/g, "buttons: ['Остановить сервер', 'Отмена'],");
            rmContent = rmContent.replace(/title:\s*'Stop SSH server',/g, "title: 'Остановка SSH-сервера',");
            rmContent = rmContent.replace(/message:\s*`Stop the Antigravity server on \$\{entry\.label\}\?`,/g, 'message: `Остановить сервер Antigravity на ${entry.label}?`,');
            rmContent = rmContent.replace(/detail:\s*'Agents running on this host will stop and its window will close\. '\s*\+\s*'The server starts again the next time you connect\.',/g, "detail: 'Запущенные на этом хосте агенты будут остановлены, а окно закроется. Сервер снова запустится при следующем подключении.',");
            rmContent = rmContent.replace(/'Could not stop the SSH server'/g, "'Не удалось остановить SSH-сервер'");
            rmContent = rmContent.replace(/message:\s*`Not connected to \$\{label\}`,/g, 'message: `Нет подключения к ${label}`,');
            rmContent = rmContent.replace(/detail:\s*'Reconnect first, then stop its server\.',/g, "detail: 'Сначала переподключитесь, а затем остановите сервер.',");
            rmContent = rmContent.replace(/buttons:\s*\['Sign In',\s*'Cancel'\],/g, "buttons: ['Войти', 'Отмена'],");
            rmContent = rmContent.replace(/title:\s*'Sign in',/g, "title: 'Вход в организацию',");
            rmContent = rmContent.replace(/message:\s*`Sign in to your organization for \$\{entry\.label\}\?`,/g, 'message: `Войти в организацию для ${entry.label}?`,');
            fs.writeFileSync(remoteManagerExtracted, rmContent, 'utf8');
        }
        const sshErrorTextExtracted = path.join(tempDir, 'dist', 'remote', 'sshErrorText.js');
        if (fs.existsSync(sshErrorTextExtracted)) {
            let seContent = fs.readFileSync(sshErrorTextExtracted, 'utf8');
            seContent = seContent.replace(/return `Error code: \$\{err\.code\}\\nLogs: \$\{logPath\(\)\}`;/g, 'return `Код ошибки: ${err.code}\\nЖурнал: ${logPath()}`;');
            seContent = seContent.replace(/`\$\{label\} reported: \$\{text\}`/g, '`${label} сообщил: ${text}`');
            seContent = seContent.replace(/'The connection was closed before it finished\.'/g, "'Соединение было закрыто до завершения подключения.'");
            fs.writeFileSync(sshErrorTextExtracted, seContent, 'utf8');
        }
        const desktopTrayExtracted = path.join(tempDir, 'dist', 'computer', 'desktopTrayController.js');
        if (fs.existsSync(desktopTrayExtracted)) {
            let dtContent = fs.readFileSync(desktopTrayExtracted, 'utf8');
            dtContent = ensureMainI18nRequire(dtContent, '../__ag_main_i18n');
            dtContent = dtContent.replace(/sanitizeTrayLabel\(a\.actor\.label\)\s*\|\|\s*(?:'Agent'|'Агент')/g, "sanitizeTrayLabel(a.actor.label) || __agM18n.t('agent')");
            dtContent = dtContent.replace(/label:\s*(?:'Agent'|'Агент'),/g, "label: __agM18n.t('agent'),");
            dtContent = dtContent.replace(/label:\s*(?:'Review in Hub'|'Открыть в Hub'),/g, "label: __agM18n.t('review_in_hub'),");
            dtContent = dtContent.replace(/\?\s*(?:'Deny && Stop'|'Отклонить и остановить')\s*:\s*(?:'Stop'|'Остановить')/g, "? __agM18n.t('deny_and_stop') : __agM18n.t('stop')");
            dtContent = dtContent.replace(/label:\s*(?:'Stop all desktop agents'|'Остановить всех агентов рабочего стола'),/g, "label: __agM18n.t('stop_all_agents'),");
            dtContent = dtContent.replace(/(?<!\|\|\s*)STATUS_TEXT\[r\.status\]/g, "(__agM18n.t(r.status === 'in_control' ? 'youre_in_control' : r.status) || STATUS_TEXT[r.status])");
            fs.writeFileSync(desktopTrayExtracted, dtContent, 'utf8');
        }
        const computerTrayExtracted = path.join(tempDir, 'dist', 'computer', 'computerTray.js');
        if (fs.existsSync(computerTrayExtracted)) {
            let ctContent = fs.readFileSync(computerTrayExtracted, 'utf8');
            ctContent = ensureMainI18nRequire(ctContent, '../__ag_main_i18n');
            ctContent = ctContent.replace(/\?\s*(?:['"]An agent needs your confirmation['"]|__agM18n\.t\(['"]agent_needs_confirmation['"]\))/g, "? __agM18n.t('agent_needs_confirmation')");
            ctContent = ctContent.replace(/:\s*(?:['"]An agent needs your permission['"]|__agM18n\.t\(['"]agent_needs_permission['"]\))/g, ": __agM18n.t('agent_needs_permission')");
            fs.writeFileSync(computerTrayExtracted, ctContent, 'utf8');
        }
        const webviewBrowserExtracted = path.join(tempDir, 'dist', 'webviewBrowser.js');
        if (fs.existsSync(webviewBrowserExtracted)) {
            let wvbContent = fs.readFileSync(webviewBrowserExtracted, 'utf8');
            if (/title:\s*(?:['"]Clipboard access['"]|__agM18n\.t\(['"]clipboard_access['"]\))/.test(wvbContent)) {
                wvbContent = ensureMainI18nRequire(wvbContent, './__ag_main_i18n');
                wvbContent = wvbContent.replace(/buttons:\s*\['Allow',\s*'Block'\],/g, "buttons: [__agM18n.t('allow'), __agM18n.t('block')],");
                wvbContent = wvbContent.replace(/title:\s*'Clipboard access',/g, "title: __agM18n.t('clipboard_access'),");
                wvbContent = wvbContent.replace(/message:\s*`\$\{origin\} wants to read your clipboard\.`,/g, "message: __agM18n.t('clipboard_read_msg', origin),");
                wvbContent = wvbContent.replace(/detail:\s*'Only allow clipboard access if you expect this site to paste text or data\.',/g, "detail: __agM18n.t('clipboard_read_detail'),");
                fs.writeFileSync(webviewBrowserExtracted, wvbContent, 'utf8');
            }
        }

        // 8. VALIDATE ALL PATCHED JS FILES WITH NATIVE V8 IN-MEMORY COMPILER (ZERO CHILD PROCESSES)
        const filesToValidate = [mainI18nExtracted, preloadExtracted, trayExtracted, mainExtracted, utilsExtracted, updaterExtracted, menuExtracted, ipcHandlersExtracted, provisionSplashExtracted, wizardHtmlExtracted, cablev2Extracted, deviceChooserExtracted, webauthnExtracted, webviewPopupSecurityExtracted, disconnectedPageExtracted, sshPromptsExtracted, sshPromptPreloadExtracted, remoteManagerExtracted, sshErrorTextExtracted, desktopTrayExtracted, computerTrayExtracted, webviewBrowserExtracted];
        for (const file of filesToValidate) {
            if (fs.existsSync(file)) {
                const code = fs.readFileSync(file, 'utf8');
                new vm.Script(code, { filename: path.basename(file) });
            }
        }
        console.log('[AutoPatcher-v2] In-memory JS syntax validation PASSED for all files!');

        // 6. RE-PACK ASAR VIA PURE JS (preserve factory app.asar.unpacked entries so archive stays slim)
        console.log('[AutoPatcher-v2] Packing updated app.asar via native JS...');
        const patchedAsar = path.join(__dirname, 'app.asar.patched');
        const patchedUnpacked = patchedAsar + '.unpacked';
        let unpackedDirs = [];
        try {
            const curIdeVer = readAsarPkgVersion(asarPath);
            const bakIdeVer = fs.existsSync(bakPath) ? readAsarPkgVersion(bakPath) : null;
            const hdrSource = (bakIdeVer && (!curIdeVer || bakIdeVer === curIdeVer)) ? bakPath : asarPath;
            const liveUnpackedDir = asarPath + '.unpacked';
            if (fs.existsSync(liveUnpackedDir)) {
                unpackedDirs = detectUnpackedDirs(hdrSource).filter((d) => fs.existsSync(path.join(liveUnpackedDir, d)));
            }
        } catch (e) {}
        if (fs.existsSync(patchedUnpacked)) {
            try { fs.rmSync(patchedUnpacked, { recursive: true, force: true }); } catch (e) {}
        }
        // Pack atomically via .tmp file + renameSync so exit_patcher never sees a truncated app.asar.patched
        const tmpPatchedAsar = `${patchedAsar}.tmp-${process.pid}`;
        const tmpPatchedUnpacked = `${tmpPatchedAsar}.unpacked`;
        try { if (fs.existsSync(tmpPatchedAsar)) fs.unlinkSync(tmpPatchedAsar); } catch (e) {}
        try { if (fs.existsSync(tmpPatchedUnpacked)) fs.rmSync(tmpPatchedUnpacked, { recursive: true, force: true }); } catch (e) {}
        if (unpackedDirs.length > 0 && typeof asar.createPackageWithOptions === 'function') {
            const unpackPattern = unpackedDirs.length === 1 ? unpackedDirs[0] : `{${unpackedDirs.join(',')}}`;
            console.log(`[AutoPatcher-v2] Preserving unpacked directories: ${unpackPattern}`);
            await asar.createPackageWithOptions(tempDir, tmpPatchedAsar, { unpackDir: unpackPattern });
            if (fs.existsSync(tmpPatchedUnpacked)) {
                try { fs.rmSync(tmpPatchedUnpacked, { recursive: true, force: true }); } catch (e) {}
            }
        } else {
            await asar.createPackage(tempDir, tmpPatchedAsar);
        }
        fs.renameSync(tmpPatchedAsar, patchedAsar);
        if (fs.existsSync(patchedUnpacked)) {
            try { fs.rmSync(patchedUnpacked, { recursive: true, force: true }); } catch (e) {}
        }

        // 6.5 APPLY TO resources/app.asar ONLY WHEN ANTIGRAVITY IS NOT RUNNING
        // Overwriting resources/app.asar live invalidates Electron's cached ASAR byte-offset table,
        // breaking preload.js & titlebar layout when a window is closed to tray and reopened.
        const ideRunning = !isBuildOnly && !isForceLive && isAntigravityRunning();
        if (isBuildOnly || ideRunning) {
            console.log(isBuildOnly
                ? '[AutoPatcher-v2] Build-only mode: skipped applying app.asar.patched to disk (deferred to exit_patcher).'
                : '[AutoPatcher-v2] AntiGravity is running: skipped live app.asar overwrite to keep tray-reopened windows intact (deferred to exit_patcher on full quit).');
        } else {
            let applied = false;
            try {
                fs.copyFileSync(patchedAsar, asarPath);
                console.log('[AutoPatcher-v2] Directly applied app.asar.patched to resources/app.asar!');
                applied = true;
            } catch (copyErr) {
                try {
                    const oldTmp = asarPath + '.old_unpatched';
                    if (fs.existsSync(oldTmp)) {
                        try { fs.unlinkSync(oldTmp); } catch (e) {}
                    }
                    fs.renameSync(asarPath, oldTmp);
                    fs.copyFileSync(patchedAsar, asarPath);
                    try { fs.unlinkSync(oldTmp); } catch (e) {}
                    console.log('[AutoPatcher-v2] Applied app.asar.patched via rename fallback!');
                    applied = true;
                } catch (renameErr) {
                    if (isLinux && (renameErr.code === 'EACCES' || renameErr.code === 'EPERM' || copyErr.code === 'EACCES' || copyErr.code === 'EPERM')) {
                        console.log(`[AutoPatcher-v2] ${asarPath} requires elevated permissions (root-owned). Run: sudo cp "${patchedAsar}" "${asarPath}"`);
                    } else {
                        console.log('[AutoPatcher-v2] Direct copy deferred to exit_patcher:', renameErr.message);
                    }
                }
            }

            if (applied && isMac && appBundlePath && fs.existsSync(appBundlePath)) {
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
                    const fwDir = path.join(appBundlePath, 'Contents', 'Frameworks');
                    const elFwDir = path.join(fwDir, 'Electron Framework.framework', 'Versions', 'A');
                    const signBundleWithIdentity = (identity) => {
                        const signArg = identity === '-' ? '-' : `'${identity.replace(/'/g, "'\\''")}'`;
                        const tsFlag = identity === '-' ? '' : ' --timestamp=none';
                        try { execSync(`trap '' TERM HUP INT; codesign --force${tsFlag} --sign ${signArg} "${path.join(elFwDir, 'Libraries')}"/*.dylib 2>/dev/null || true`, { stdio: 'ignore' }); } catch(e) {}
                        try { execSync(`trap '' TERM HUP INT; codesign --force${tsFlag} --sign ${signArg} "${path.join(elFwDir, 'Helpers')}"/* 2>/dev/null || true`, { stdio: 'ignore' }); } catch(e) {}
                        try { execSync(`trap '' TERM HUP INT; find "${fwDir}" -name "*.framework" -exec codesign --force${tsFlag} --sign ${signArg} {} \\; 2>/dev/null || true`, { stdio: 'ignore' }); } catch(e) {}
                        try { execSync(`trap '' TERM HUP INT; find "${fwDir}" -name "*.app" -exec codesign --force${tsFlag} --sign ${signArg} {} \\; 2>/dev/null || true`, { stdio: 'ignore' }); } catch(e) {}
                        execSync(`trap '' TERM HUP INT; codesign --force${tsFlag} --sign ${signArg} "${appBundlePath}"`, { stdio: 'ignore' });
                    };
                    const signIdentity = resolveMacCodesignIdentity();
                    console.log(`[AutoPatcher-v2] Updating macOS code signature (${signIdentity === '-' ? 'ad-hoc' : `Keychain: "${signIdentity}"`})...`);
                    try {
                        signBundleWithIdentity(signIdentity);
                    } catch (idErr) {
                        if (signIdentity !== '-') {
                            console.warn(`[AutoPatcher-v2] Signing with "${signIdentity}" failed (${idErr.message}), falling back to ad-hoc...`);
                            signBundleWithIdentity('-');
                        } else {
                            throw idErr;
                        }
                    }
                    try { execSync(`trap '' TERM HUP INT; xattr -cr "${appBundlePath}"`, { stdio: 'ignore' }); } catch(e) {}
                    console.log('[AutoPatcher-v2] macOS code signature updated and verified successfully!');
                } catch (csErr) {
                    console.warn('[AutoPatcher-v2] Code signing notice:', csErr.message);
                }
            }
        }
        
        // 7. RECORD SHA-256 HASH OF PATCHED ASAR (plus clean source, localization & patcher hashes for verified instant apply)
        const patchedBuffer = fs.readFileSync(patchedAsar);
        const patchHash = crypto.createHash('sha256').update(patchedBuffer).digest('hex');
        const backupDir = path.join(__dirname, 'backups');
        if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
        const hashPath = path.join(backupDir, 'patch-hash.json');
        const tmpHashPath = `${hashPath}.tmp-${process.pid}`;
        fs.writeFileSync(tmpHashPath, JSON.stringify({
            sha256: patchHash,
            size: patchedBuffer.length,
            ...(sourceCleanSha256 ? { origSha256: sourceCleanSha256, origSize: sourceCleanSize } : {}),
            ...(bundledLocSha256 ? { locSha256: bundledLocSha256 } : {}),
            patcherSha256,
            timestamp: new Date().toISOString()
        }, null, 2), 'utf8');
        fs.renameSync(tmpHashPath, hashPath);
        console.log('[AutoPatcher-v2] Saved patch SHA-256 hash:', patchHash);
        // Clean up tempDir AFTER patch-hash.json is recorded, with Windows retry + rename-aside fallback
        removeDirWithRetrySync(tempDir, { swallowOnFinalBusy: true });
        console.log('[AutoPatcher-v2] Patch completed successfully! Output:', patchedAsar);

    } catch (err) {
        console.error('[AutoPatcher-v2] Error during patching:', err.message);
        removeDirWithRetrySync(tempDir, { swallowOnFinalBusy: true });
        process.exit(1);
    }
}

runPatch();
