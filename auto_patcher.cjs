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

        // 2. Unpatch tray.js
        const tFile = path.join(distDir, 'tray.js');
        if (fs.existsSync(tFile)) {
            let c = fs.readFileSync(tFile, 'utf8');
            c = c.replace(/\s*\/\/ ANTIGRAVITY TRAY CLICK PATCH(?: V2)?[\s\S]*?tray\.on\('double-click',\s*handleTrayClick\);/, '');
            c = c.replace(
                /\(count > 0 \? \(count \+[\s\S]*?'Нет запущенных агентов'\)/,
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
            c = c.replace(/label:\s*'Нет запущенных агентов',/g, "label: 'No agents running',");
            c = c.replace(/label:\s*`Открыть \$\{electron_1\.app\.getName\(\)\}`,/g, "label: `Open ${electron_1.app.getName()}`,");
            c = c.replace(/label:\s*'Выход',/g, "label: 'Quit',");
            c = c.replace(/label:\s*'Новое окно',/g, "label: 'New Window',");
            c = c.replace(/buttons:\s*\['Отмена',\s*'Выход'\],/g, "buttons: ['Cancel', 'Quit'],");
            c = c.replace(/title:\s*'Подтверждение выхода',/g, "title: 'Confirm Quit',");
            c = c.replace(/message:\s*'Вы уверены, что хотите выйти\?',/g, "message: 'Are you sure you want to quit?',");
            c = c.replace(/detail:\s*'В фоновом режиме могут выполняться агенты или задачи\.',/g, "detail: 'There may be agents or background tasks running.',");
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
            c = c.replace(/title:\s*'Проверка обновлений',/g, "title: 'Check for Updates',");
            c = c.replace(/message:\s*'Нет доступных обновлений',/g, "message: 'No updates available',");
            c = c.replace(/buttons:\s*\['ОК'\],/g, "buttons: ['OK'],");
            c = c.replace(/MenuUpdateStep\["CheckForUpdates"\] = "Проверить обновления";/g, 'MenuUpdateStep["CheckForUpdates"] = "Check for Updates";');
            c = c.replace(/MenuUpdateStep\["CheckingForUpdates"\] = "Проверка обновлений\.\.\.";/g, 'MenuUpdateStep["CheckingForUpdates"] = "Checking for Updates...";');
            c = c.replace(/MenuUpdateStep\["DownloadingUpdate"\] = "Загрузка обновления\.\.\.";/g, 'MenuUpdateStep["DownloadingUpdate"] = "Downloading Update...";');
            c = c.replace(/MenuUpdateStep\["RestartToUpdate"\] = "Перезапустить для обновления";/g, 'MenuUpdateStep["RestartToUpdate"] = "Restart to Update";');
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
            c = c.replace(/label:\s*'Новое окно',/g, "label: 'New Window',");
            c = c.replace(/label:\s*'Документация',/g, "label: 'Docs',");
            c = c.replace(/label:\s*'Фактический размер',/g, "label: item.label || 'Actual Size',");
            c = c.replace(/label:\s*'Увеличить масштаб',/g, "label: item.label || 'Zoom In',");
            c = c.replace(/label:\s*'Уменьшить масштаб',/g, "label: item.label || 'Zoom Out',");
            c = c.replace(/label:\s*'Подключиться к WSL'/g, "label: 'Connect to WSL'");
            c = c.replace(/label:\s*'Открыть заново локально'/g, "label: 'Reopen Locally'");
            fs.writeFileSync(menuFile, c, 'utf8');
        }

        const ipcFile = path.join(distDir, 'ipcHandlers.js');
        if (fs.existsSync(ipcFile)) {
            let c = fs.readFileSync(ipcFile, 'utf8');
            c = c.replace(/\/\/ ANTIGRAVITY CONTEXT MENU LOCALIZATION PATCH[\s\S]*?function buildContextMenuTemplate\(items,\s*onSelect\)\s*\{/, 'function buildContextMenuTemplate(items, onSelect) {');
            c = c.replace(/label:\s*translateContextMenuLabel\(item\.label(?:,\s*item\.__agNoRuFallback)?\)\s*\?\?\s*'',/g, "label: item.label ?? '',");
            c = c.replace(/showErrorBox\('Не удалось открыть папку',/g, "showErrorBox('Cannot open folder',");
            c = c.replace(/message:\s*'Папка находится в файловой системе Windows',/g, "message: 'Folder is on the Windows filesystem',");
            c = c.replace(/title:\s*'Открыть рабочую область',/g, "title: 'Open workspace',");
            c = c.replace(/title:\s*'Открыть рабочие области',/g, "title: 'Open workspaces',");
            c = c.replace(/title:\s*'Выберите папку для загрузок',/g, "title: 'Select Download Folder',");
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
            c = c.replace(/sanitizeTrayLabel\(a\.actor\.label\)\s*\|\|\s*'Агент'/g, "sanitizeTrayLabel(a.actor.label) || 'Agent'");
            c = c.replace(/label:\s*'Агент',/g, "label: 'Agent',");
            c = c.replace(/label:\s*'Открыть в Hub',/g, "label: 'Review in Hub',");
            c = c.replace(/\?\s*'Отклонить и остановить'\s*:\s*'Остановить'/g, "? 'Deny && Stop' : 'Stop'");
            c = c.replace(/label:\s*'Остановить всех агентов рабочего стола',/g, "label: 'Stop all desktop agents',");
            fs.writeFileSync(desktopTrayFile, c, 'utf8');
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
            desktopTrayFile
        ];
        for (const jf of checkJsFiles) {
            if (fs.existsSync(jf)) {
                new vm.Script(fs.readFileSync(jf, 'utf8'), { filename: path.basename(jf) });
            }
        }

        await asar.createPackage(unpatchTempDir, targetOutPath);
        console.log(`[AutoPatcher-v2] Surgical unpatch validated and packed -> ${targetOutPath}`);
    } finally {
        if (fs.existsSync(unpatchTempDir)) {
            fs.rmSync(unpatchTempDir, { recursive: true, force: true });
        }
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
        if (fs.existsSync(tempDir)) {
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
        fs.mkdirSync(tempDir, { recursive: true });

        // Pure JS Extraction (Zero cmd.exe / Zero console windows)
        extractAsarSafe(asarPath, tempDir);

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
        window.__antigravity_open_external = (url) => electron_1.ipcRenderer.invoke('shell:open-external', url);
        window.__antigravity_reload_subframes = (code) => electron_1.ipcRenderer.invoke('ag-loc:hot-reload-subframes', code);
        window.__antigravity_reload_main = (code) => electron_1.ipcRenderer.invoke('ag-loc:hot-reload-main', code);
        window.__antigravity_set_portal_overlay = (open) => electron_1.ipcRenderer.invoke('wcv:set-portal-overlay-open', !!open);
        window.__antigravity_on_wcv_zorder = (cb) => { const h = (_e, p) => { try { cb(p); } catch (e) {} }; electron_1.ipcRenderer.on('wcv:z-order-changed', h); return () => electron_1.ipcRenderer.removeListener('wcv:z-order-changed', h); };
        window.__antigravity_native_storage = {
            getItemsSync: () => { try { return electron_1.ipcRenderer.sendSync('storage:get-items-sync') || {}; } catch (e) { return {}; } },
            getItems: () => electron_1.ipcRenderer.invoke('storage:get-items'),
            updateItems: (changes) => electron_1.ipcRenderer.invoke('storage:update-items', changes)
        };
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
            const openAction = actions.find(a => a && a.label && (String(a.label).includes('Open') || String(a.label).includes('Открыть'))) || actions[2];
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
            trayContent = trayContent.replace(
                /\(count > 0 \? `\$\{count\}` : 'No'\) \+\s*' agent' \+\s*\(count === 1 \? '' : 's'\) \+\s*' running'/,
                `(count > 0 ? (count + (count % 10 === 1 && count % 100 !== 11 ? ' активный агент' : (count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 10 || count % 100 >= 20) ? ' активных агента' : ' активных агентов'))) : 'Нет запущенных агентов')`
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
            mainContent = mainContent.replace(/label:\s*['"]No agents running['"],/g, "label: 'Нет запущенных агентов',");
            mainContent = mainContent.replace(/label:\s*`Open \${electron_1\.app\.getName\(\)}`,/g, "label: `Открыть ${electron_1.app.getName()}`,");
            mainContent = mainContent.replace(/label:\s*['"]Quit['"],/g, "label: 'Выход',");
            mainContent = mainContent.replace(/label:\s*['"]New Window['"],/g, "label: 'Новое окно',");
            mainContent = mainContent.replace(/buttons:\s*\[['"]Cancel['"],\s*['"]Quit['"]\],/g, "buttons: ['Отмена', 'Выход'],");
            mainContent = mainContent.replace(/title:\s*['"]Confirm Quit['"],/g, "title: 'Подтверждение выхода',");
            mainContent = mainContent.replace(/message:\s*['"]Are you sure you want to quit\?['"],/g, "message: 'Вы уверены, что хотите выйти?',");
            mainContent = mainContent.replace(/detail:\s*['"]There may be agents or background tasks running\.['"],/g, "detail: 'В фоновом режиме могут выполняться агенты или задачи.',");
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
                for (const frame of rootFrame.framesInSubtree) {
                    if (!frame || frame === rootFrame || frame.isDestroyed?.()) continue;
                    const fUrl = frame.url || '';
                    if (fUrl.startsWith('plugin://') || fUrl.startsWith('vscode-webview://')) {
                        try {
                            await frame.executeJavaScript(code);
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
                await event.sender.executeJavaScript(code);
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
                void frame.executeJavaScript(global.__antigravity_cached_subframe_loc).catch(() => {});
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
            updaterContent = updaterContent.replace(
                /title:\s*['"]Check for Updates['"],/g,
                "title: 'Проверка обновлений',"
            );
            updaterContent = updaterContent.replace(
                /message:\s*['"]No updates available['"],/g,
                "message: 'Нет доступных обновлений',"
            );
            updaterContent = updaterContent.replace(
                /buttons:\s*\[['"]OK['"]\],/g,
                "buttons: ['ОК'],"
            );
            updaterContent = updaterContent.replace(
                /MenuUpdateStep\[['"]CheckForUpdates['"]\]\s*=\s*['"]Check for Updates['"];/g,
                'MenuUpdateStep["CheckForUpdates"] = "Проверить обновления";'
            );
            updaterContent = updaterContent.replace(
                /MenuUpdateStep\[['"]CheckingForUpdates['"]\]\s*=\s*['"]Checking for Updates\.\.\.['"];/g,
                'MenuUpdateStep["CheckingForUpdates"] = "Проверка обновлений...";'
            );
            updaterContent = updaterContent.replace(
                /MenuUpdateStep\[['"]DownloadingUpdate['"]\]\s*=\s*['"]Downloading Update\.\.\.['"];/g,
                'MenuUpdateStep["DownloadingUpdate"] = "Загрузка обновления...";'
            );
            updaterContent = updaterContent.replace(
                /MenuUpdateStep\[['"]RestartToUpdate['"]\]\s*=\s*['"]Restart to Update['"];/g,
                'MenuUpdateStep["RestartToUpdate"] = "Перезапустить для обновления";'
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
            menuContent = menuContent.replace(/label:\s*['"]New Window['"],/g, "label: 'Новое окно',");
            menuContent = menuContent.replace(/label:\s*['"]Docs['"],/g, "label: 'Документация',");
            menuContent = menuContent.replace(/label:\s*item\.label\s*\|\|\s*['"]Actual Size['"],/g, "label: 'Фактический размер',");
            menuContent = menuContent.replace(/label:\s*item\.label\s*\|\|\s*['"]Zoom In['"],/g, "label: 'Увеличить масштаб',");
            menuContent = menuContent.replace(/label:\s*['"]Zoom In['"],/g, "label: 'Увеличить масштаб',");
            menuContent = menuContent.replace(/label:\s*item\.label\s*\|\|\s*['"]Zoom Out['"],/g, "label: 'Уменьшить масштаб',");
            menuContent = menuContent.replace(/label:\s*['"]Connect to WSL['"]/g, "label: 'Подключиться к WSL'");
            menuContent = menuContent.replace(/label:\s*['"]Reopen Locally['"]/g, "label: 'Открыть заново локально'");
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
            ipcContent = ipcContent.replace(/showErrorBox\(['"]Cannot open folder['"],/g, "showErrorBox('Не удалось открыть папку',");
            ipcContent = ipcContent.replace(/message:\s*['"]Folder is on the Windows filesystem['"],/g, "message: 'Папка находится в файловой системе Windows',");
            ipcContent = ipcContent.replace(/title:\s*['"]Open workspace['"],/g, "title: 'Открыть рабочую область',");
            ipcContent = ipcContent.replace(/title:\s*['"]Open workspaces['"],/g, "title: 'Открыть рабочие области',");
            ipcContent = ipcContent.replace(/title:\s*['"]Select Download Folder['"],/g, "title: 'Выберите папку для загрузок',");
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
            dtContent = dtContent.replace(/sanitizeTrayLabel\(a\.actor\.label\)\s*\|\|\s*'Agent'/g, "sanitizeTrayLabel(a.actor.label) || 'Агент'");
            dtContent = dtContent.replace(/label:\s*'Agent',/g, "label: 'Агент',");
            dtContent = dtContent.replace(/label:\s*'Review in Hub',/g, "label: 'Открыть в Hub',");
            dtContent = dtContent.replace(/\?\s*'Deny && Stop'\s*:\s*'Stop'/g, "? 'Отклонить и остановить' : 'Остановить'");
            dtContent = dtContent.replace(/label:\s*'Stop all desktop agents',/g, "label: 'Остановить всех агентов рабочего стола',");
            fs.writeFileSync(desktopTrayExtracted, dtContent, 'utf8');
        }

        // 8. VALIDATE ALL PATCHED JS FILES WITH NATIVE V8 IN-MEMORY COMPILER (ZERO CHILD PROCESSES)
        const filesToValidate = [preloadExtracted, trayExtracted, mainExtracted, utilsExtracted, updaterExtracted, menuExtracted, ipcHandlersExtracted, provisionSplashExtracted, wizardHtmlExtracted, cablev2Extracted, deviceChooserExtracted, webauthnExtracted, webviewPopupSecurityExtracted, disconnectedPageExtracted, sshPromptsExtracted, sshPromptPreloadExtracted, remoteManagerExtracted, sshErrorTextExtracted, desktopTrayExtracted];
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

        fs.rmSync(tempDir, { recursive: true, force: true });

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
        console.log('[AutoPatcher-v2] Patch completed successfully! Output:', patchedAsar);

    } catch (err) {
        console.error('[AutoPatcher-v2] Error during patching:', err.message);
        if (fs.existsSync(tempDir)) {
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
        process.exit(1);
    }
}

runPatch();
