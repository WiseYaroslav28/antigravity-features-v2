// ---------------------------------------------------------------------------
// AntiGravity Features (Toolkit) v3.0 — Modular Multi-Language Engine & OS Auto-Detect
// ---------------------------------------------------------------------------
const AGY_TOOLKIT_VERSION = (typeof AGY_BUILD_VERSION === 'string' && AGY_BUILD_VERSION) ? AGY_BUILD_VERSION : '5.4.0';
const AGY_LOCALE_CACHE_REV = 16;
const AGY_GITHUB_REPO = 'WiseYaroslav28/antigravity-features-v2';

// Per-OS-user isolated localhost ports (Issue #42): bit-identical FNV-1a math to user_ports.js.
// Falls back to legacy 39228/39229 in pure browser shells without Electron process.env or __AGY_RUNTIME_PORTS__.
function __agyFnv1a32(input) {
    const str = String(input || '');
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
}

function __agyComputeOwnerId(userKey) {
    const norm = String(userKey || '').trim();
    if (!norm) return 'legacy-default';
    return __agyFnv1a32('cm-owner-a:' + norm).toString(16).padStart(8, '0')
        + __agyFnv1a32('cm-owner-b:' + norm).toString(16).padStart(8, '0');
}

function __agyComputeUserPortSet(userKey, step) {
    const norm = String(userKey || '').trim();
    if (!norm) {
        return { agyPort: 39228, corePort: 39229, ownerId: 'legacy-default', userKey: '', step: 0, isLegacy: true };
    }
    const baseSlot = __agyFnv1a32('crossmem-ports-v1:' + norm) % 1000;
    const cleanStep = Math.max(0, Math.floor(Number(step) || 0));
    const slot = (baseSlot + (cleanStep % 1000)) % 1000;
    const basePort = 39300 + slot * 10;
    return {
        agyPort: basePort,
        corePort: basePort + 1,
        ownerId: __agyComputeOwnerId(norm),
        userKey: norm,
        step: cleanStep,
        isLegacy: false,
    };
}

function __agyResolveBrowserUserKey() {
    try {
        if (typeof window !== 'undefined' && window.__AGY_RUNTIME_PORTS__ && typeof window.__AGY_RUNTIME_PORTS__.userKey === 'string' && window.__AGY_RUNTIME_PORTS__.userKey.trim()) {
            return window.__AGY_RUNTIME_PORTS__.userKey.trim();
        }
        if (typeof process !== 'undefined' && process && process.env) {
            const env = process.env;
            if (env.CROSSMEM_FIXED_DEFAULT_PORTS === '1' || env.AGY_FIXED_DEFAULT_PORTS === '1') return '';
            const plat = process.platform || '';
            if (plat === 'win32') {
                const up = String(env.USERPROFILE || '').replace(/[\\/]+$/, '');
                const upBase = up.slice(Math.max(up.lastIndexOf('\\'), up.lastIndexOf('/')) + 1);
                const u = String(env.USERNAME || upBase || '').trim().toLowerCase();
                const d = String(env.USERDOMAIN || '').trim().toLowerCase();
                if (u) return d ? ('win32:' + d + '\\' + u) : ('win32:' + u);
            } else if (plat) {
                const hp = String(env.HOME || '').replace(/\/+$/, '');
                const hpBase = hp.slice(hp.lastIndexOf('/') + 1);
                const u = String(env.USER || env.LOGNAME || hpBase || '').trim();
                if (u) return plat + ':' + u;
            }
        }
    } catch (e) {}
    return '';
}

const __agyPortState = (() => {
    let runtime = null;
    try {
        if (typeof window !== 'undefined' && window.__AGY_RUNTIME_PORTS__ && typeof window.__AGY_RUNTIME_PORTS__ === 'object') {
            runtime = window.__AGY_RUNTIME_PORTS__;
        } else if (typeof document !== 'undefined' && document.documentElement && document.documentElement.dataset.agyRuntimePorts) {
            runtime = JSON.parse(document.documentElement.dataset.agyRuntimePorts);
        }
    } catch (e) {}
    const userKey = (runtime && typeof runtime.userKey === 'string' && runtime.userKey.trim())
        ? runtime.userKey.trim()
        : __agyResolveBrowserUserKey();
    const base = __agyComputeUserPortSet(userKey, 0);
    let agyPort = (runtime && Number(runtime.agyPort) >= 1024 && Number(runtime.agyPort) <= 65535) ? Number(runtime.agyPort) : base.agyPort;
    let corePort = (runtime && Number(runtime.corePort) >= 1024 && Number(runtime.corePort) <= 65535) ? Number(runtime.corePort) : base.corePort;
    const ownerId = (runtime && typeof runtime.ownerId === 'string' && runtime.ownerId.trim()) ? runtime.ownerId.trim() : base.ownerId;
    try {
        if (typeof process !== 'undefined' && process && process.env) {
            if (Number(process.env.AGY_CONTROL_PORT) >= 1024) agyPort = Number(process.env.AGY_CONTROL_PORT);
            if (Number(process.env.CROSSMEM_DAEMON_PORT) >= 1024) corePort = Number(process.env.CROSSMEM_DAEMON_PORT);
        }
    } catch (e) {}
    const state = { agyPort, corePort, ownerId, userKey, step: 0 };
    try {
        if (typeof window !== 'undefined') window.__AGY_RUNTIME_PORTS__ = Object.assign({}, state);
        if (typeof document !== 'undefined' && document.documentElement) {
            document.documentElement.dataset.agyRuntimePorts = JSON.stringify(state);
        }
    } catch (e) {}
    return state;
})();

function getAgyHostOrigin() {
    return 'http://127.0.0.1:' + __agyPortState.agyPort;
}

function getAgyCoreOrigin() {
    return 'http://127.0.0.1:' + __agyPortState.corePort;
}

function __agySyncRuntimePortsOut() {
    try {
        const snap = {
            agyPort: __agyPortState.agyPort,
            corePort: __agyPortState.corePort,
            ownerId: __agyPortState.ownerId,
            userKey: __agyPortState.userKey,
        };
        if (typeof window !== 'undefined') window.__AGY_RUNTIME_PORTS__ = snap;
        if (typeof document !== 'undefined' && document.documentElement) {
            document.documentElement.dataset.agyRuntimePorts = JSON.stringify(snap);
        }
    } catch (e) {}
}

let __agyStepProbePromise = null;
async function __agyStepCandidatePorts(maxProbes = 6) {
    if (!__agyPortState.userKey || !__agyPortState.ownerId || __agyPortState.ownerId === 'legacy-default') return false;
    if (__agyStepProbePromise) return __agyStepProbePromise;
    __agyStepProbePromise = (async () => {
        try {
            for (let step = 0; step < maxProbes; step++) {
                const cand = __agyComputeUserPortSet(__agyPortState.userKey, step);
                try {
                    const r = await fetch('http://127.0.0.1:' + cand.agyPort + '/status?internal=1', { cache: 'no-store' });
                    if (!r.ok) continue;
                    const data = await r.json().catch(() => null);
                    if (!data || typeof data.version !== 'string') continue;
                    if (data.ownerId && data.ownerId !== 'legacy-default' && data.ownerId !== __agyPortState.ownerId) continue;
                    const changed = (__agyPortState.agyPort !== cand.agyPort)
                        || (Number(data.corePort) >= 1024 && __agyPortState.corePort !== Number(data.corePort));
                    __agyPortState.agyPort = cand.agyPort;
                    __agyPortState.corePort = (Number(data.corePort) >= 1024 && Number(data.corePort) <= 65535)
                        ? Number(data.corePort)
                        : cand.corePort;
                    __agyPortState.step = step;
                    __agySyncRuntimePortsOut();
                    return changed || step > 0;
                } catch (e) {}
            }
            return false;
        } finally {
            __agyStepProbePromise = null;
        }
    })();
    return __agyStepProbePromise;
}

if (typeof window !== 'undefined') {
    window.__agy_get_host_origin = getAgyHostOrigin;
    window.__agy_get_core_origin = getAgyCoreOrigin;
    window.__agy_get_expected_owner_id = () => __agyPortState.ownerId;
    window.__agy_set_core_port = (port) => {
        const p = Number(port);
        if (Number.isInteger(p) && p >= 1024 && p <= 65535 && __agyPortState.corePort !== p) {
            __agyPortState.corePort = p;
            __agySyncRuntimePortsOut();
        }
    };
    window.__agy_adopt_runtime_ports = (rp) => {
        if (!rp || typeof rp !== 'object') return false;
        const incomingOwner = typeof rp.ownerId === 'string' ? rp.ownerId.trim() : '';
        if (__agyPortState.ownerId && __agyPortState.ownerId !== 'legacy-default'
            && incomingOwner && incomingOwner !== 'legacy-default'
            && incomingOwner !== __agyPortState.ownerId) {
            return false;
        }
        let changed = false;
        const nextAgy = Number(rp.agyPort);
        if (Number.isInteger(nextAgy) && nextAgy >= 1024 && nextAgy <= 65535 && __agyPortState.agyPort !== nextAgy) {
            __agyPortState.agyPort = nextAgy;
            changed = true;
        }
        const nextCore = Number(rp.corePort);
        if (Number.isInteger(nextCore) && nextCore >= 1024 && nextCore <= 65535 && __agyPortState.corePort !== nextCore) {
            __agyPortState.corePort = nextCore;
            changed = true;
        }
        if (incomingOwner && (!__agyPortState.ownerId || __agyPortState.ownerId === 'legacy-default')) {
            __agyPortState.ownerId = incomingOwner;
        }
        if (changed) {
            __agySyncRuntimePortsOut();
            try { window.dispatchEvent(new Event('agy-host-changed')); } catch (e) {}
        }
        return changed;
    };
    window.__agy_step_candidate_ports = __agyStepCandidatePorts;
    window.__agy_compute_user_ports = __agyComputeUserPortSet;
}

// Native AntiGravity Electron Disk Storage helpers (StorageManager in appStorage.json):
// Survives random localhost ports, macOS & Windows restarts, and works even without HTTP/cookies.
function getDirectNativeStorageApi() {
    try {
        if (typeof window === 'undefined') return null;
        if (window.__antigravity_native_storage && typeof window.__antigravity_native_storage.updateItems === 'function') {
            return window.__antigravity_native_storage;
        }
        if (window.nativeStorage && typeof window.nativeStorage.updateItems === 'function') {
            return window.nativeStorage;
        }
    } catch (e) {}
    return null;
}

function readAgyNativeStorageSyncAll() {
    try {
        if (typeof window !== 'undefined' && window.__agy_native_storage_cache && typeof window.__agy_native_storage_cache === 'object') {
            return window.__agy_native_storage_cache;
        }
        const api = getDirectNativeStorageApi();
        if (api && typeof api.getItemsSync === 'function') {
            const items = api.getItemsSync();
            if (items && typeof items === 'object') {
                if (typeof window !== 'undefined') window.__agy_native_storage_cache = Object.assign({}, items);
                return items;
            }
        }
        if (typeof document !== 'undefined' && document.documentElement && document.documentElement.dataset.agyNativeStorageData) {
            const parsed = JSON.parse(document.documentElement.dataset.agyNativeStorageData);
            if (parsed && typeof parsed === 'object') {
                if (typeof window !== 'undefined') window.__agy_native_storage_cache = Object.assign({}, parsed);
                return parsed;
            }
        }
    } catch (e) {}
    return null;
}

function readAgyNativeStorageKey(key) {
    try {
        const all = readAgyNativeStorageSyncAll();
        if (all && Object.prototype.hasOwnProperty.call(all, key) && all[key] != null) {
            return String(all[key]);
        }
    } catch (e) {}
    return null;
}

function mergeAgyNativeStorageCache(items) {
    if (!items || typeof items !== 'object' || typeof window === 'undefined') return;
    if (!window.__agy_native_storage_cache || typeof window.__agy_native_storage_cache !== 'object') {
        window.__agy_native_storage_cache = {};
    }
    const keys = Object.keys(items);
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (items[k] === null) delete window.__agy_native_storage_cache[k];
        else if (items[k] !== undefined) window.__agy_native_storage_cache[k] = items[k];
    }
}

function flushPendingAgyNativeWrites() {
    try {
        if (typeof window === 'undefined' || !window.__agy_native_storage_pending_writes) return false;
        const pending = window.__agy_native_storage_pending_writes;
        if (!pending || typeof pending !== 'object' || Object.keys(pending).length === 0) return false;
        const api = getDirectNativeStorageApi();
        if (api && typeof api.updateItems === 'function') {
            window.__agy_native_storage_pending_writes = null;
            const res = api.updateItems(pending);
            if (res && typeof res.catch === 'function') res.catch(() => {});
            return true;
        }
        if (typeof document !== 'undefined' && document.documentElement && document.documentElement.dataset.agyMainBridgeVer === '3') {
            window.__agy_native_storage_pending_writes = null;
            document.documentElement.dataset.agyNativeStorageWrite = JSON.stringify(pending);
            document.dispatchEvent(new Event('agy-native-storage-write-v3'));
            return true;
        }
    } catch (e) {}
    return false;
}

function writeAgyNativeStorage(changes) {
    if (!changes || typeof changes !== 'object') return false;
    mergeAgyNativeStorageCache(changes);
    try {
        const api = getDirectNativeStorageApi();
        if (api && typeof api.updateItems === 'function') {
            const res = api.updateItems(changes);
            if (res && typeof res.catch === 'function') res.catch(() => {});
            return true;
        }
        if (typeof document !== 'undefined' && document.documentElement && document.documentElement.dataset.agyMainBridgeVer === '3') {
            document.documentElement.dataset.agyNativeStorageWrite = JSON.stringify(changes);
            document.dispatchEvent(new Event('agy-native-storage-write-v3'));
            return true;
        }
        if (typeof window !== 'undefined') {
            window.__agy_native_storage_pending_writes = Object.assign(
                {},
                window.__agy_native_storage_pending_writes || {},
                changes
            );
        }
    } catch (e) {}
    return false;
}

// Cross-port host-scoped cookie helpers (secondary fast fallback)
function readAgyCookie(name) {
    try {
        if (typeof document === 'undefined' || !document.cookie) return null;
        const prefix = name + '=';
        const parts = document.cookie.split(';');
        for (let i = 0; i < parts.length; i++) {
            const p = parts[i].trim();
            if (p.startsWith(prefix)) {
                return decodeURIComponent(p.slice(prefix.length));
            }
        }
    } catch (e) {}
    return null;
}

function writeAgyCookie(name, value, maxAgeSec = 31536000) {
    try {
        if (typeof document === 'undefined') return;
        const isHttps = typeof window !== 'undefined' && window.location && window.location.protocol === 'https:';
        const secure = isHttps ? '; Secure' : '';
        document.cookie = `${name}=${encodeURIComponent(String(value))}; path=/; max-age=${maxAgeSec}; SameSite=Lax${secure}`;
    } catch (e) {}
}

function deleteAgyCookie(name) {
    try {
        if (typeof document === 'undefined') return;
        const isHttps = typeof window !== 'undefined' && window.location && window.location.protocol === 'https:';
        const secure = isHttps ? '; Secure' : '';
        document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax${secure}`;
    } catch (e) {}
}

const SUPPORTED_LOCALES = [
    { code: 'en',    short: 'EN',    native: 'English',           english: 'English' },
    { code: 'ru',    short: 'RU',    native: 'Русский',           english: 'Russian' },
    { code: 'zh-CN', short: '简体',  native: '简体中文',          english: 'Chinese (Simplified)' },
    { code: 'zh-TW', short: '繁體',  native: '繁體中文',          english: 'Chinese (Traditional)' },
    { code: 'es',    short: 'ES',    native: 'Español',           english: 'Spanish' },
    { code: 'pt-BR', short: 'PT',    native: 'Português (BR)',    english: 'Portuguese (Brazil)' },
    { code: 'ja',    short: 'JA',    native: '日本語',            english: 'Japanese' },
    { code: 'ko',    short: 'KO',    native: '한국어',            english: 'Korean' },
    { code: 'de',    short: 'DE',    native: 'Deutsch',           english: 'German' },
    { code: 'fr',    short: 'FR',    native: 'Français',          english: 'French' },
    { code: 'uk',    short: 'UK',    native: 'Українська',        english: 'Ukrainian' },
    { code: 'tr',    short: 'TR',    native: 'Türkçe',            english: 'Turkish' }
];

const SUPPORTED_LOCALE_CODES = new Set(SUPPORTED_LOCALES.map(l => l.code));

function getLocaleMeta(code) {
    return SUPPORTED_LOCALES.find(l => l.code === code) || SUPPORTED_LOCALES[0];
}

function normalizeSystemLocaleTag(rawTag) {
    if (!rawTag || typeof rawTag !== 'string') return null;
    const tag = rawTag.trim().replace(/_/g, '-').toLowerCase();
    if (!tag) return null;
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

function detectSystemLocale() {
    try {
        const candidates = [];
        if (typeof navigator !== 'undefined') {
            if (Array.isArray(navigator.languages)) {
                for (const l of navigator.languages) candidates.push(l);
            }
            if (navigator.language) candidates.push(navigator.language);
        }
        try {
            const intlLoc = Intl.DateTimeFormat().resolvedOptions().locale;
            if (intlLoc) candidates.push(intlLoc);
        } catch (e) {}

        for (const cand of candidates) {
            const matched = normalizeSystemLocaleTag(cand);
            if (matched && SUPPORTED_LOCALE_CODES.has(matched)) {
                return matched;
            }
        }
    } catch (e) {}
    return 'en';
}

const DETECTED_OS_LOCALE = detectSystemLocale();

function hasNativeAgyI18nRuntime() {
    try {
        if (typeof document !== 'undefined' && document.documentElement && document.documentElement.dataset.agyHasNativeI18n === '1') {
            return true;
        }
        if (typeof window !== 'undefined' && window.chrome && window.chrome.i18n && typeof window.chrome.i18n.getUILanguage === 'function') {
            return true;
        }
        if (readAgyNativeStorageKey('agy.locale')) {
            return true;
        }
    } catch (e) {}
    return false;
}

function getNativeAgyRawLocale() {
    try {
        let raw = '';
        if (typeof document !== 'undefined' && document.documentElement && document.documentElement.dataset.agyNativeUiLang) {
            raw = String(document.documentElement.dataset.agyNativeUiLang || '').trim();
        }
        if (!raw && typeof window !== 'undefined' && window.chrome && window.chrome.i18n && typeof window.chrome.i18n.getUILanguage === 'function') {
            raw = String(window.chrome.i18n.getUILanguage() || '').trim();
        }
        if (!raw) {
            raw = String(readAgyNativeStorageKey('agy.locale') || '').trim();
        }
        if (!raw || raw.toLowerCase() === 'auto') return '';
        return raw;
    } catch (e) {}
    return '';
}

function isUnsupportedNativeAgyLocale() {
    const raw = getNativeAgyRawLocale();
    if (!raw) return false;
    return normalizeSystemLocaleTag(raw) === null;
}

function getSavedLanguage() {
    try {
        if (window !== window.top && window.__antigravity_subframe_lang) {
            if (SUPPORTED_LOCALE_CODES.has(window.__antigravity_subframe_lang)) {
                return window.__antigravity_subframe_lang;
            }
        }
    } catch (e) {}
    try {
        const nativeRaw = getNativeAgyRawLocale();
        if (nativeRaw) {
            const mapped = normalizeSystemLocaleTag(nativeRaw);
            if (!mapped) {
                if (typeof window !== 'undefined' && window.__agy_explicit_widget_lang && SUPPORTED_LOCALE_CODES.has(window.__agy_explicit_widget_lang)) {
                    return window.__agy_explicit_widget_lang;
                }
                return 'en';
            }
            if (SUPPORTED_LOCALE_CODES.has(mapped)) {
                const lastSeenNative = (typeof localStorage !== 'undefined') ? localStorage.getItem('antigravity_last_native_locale') : null;
                if (lastSeenNative !== mapped) {
                    try {
                        if (typeof localStorage !== 'undefined') {
                            localStorage.setItem('antigravity_last_native_locale', mapped);
                            localStorage.setItem('antigravity_ui_lang', mapped);
                            localStorage.setItem('antigravity_lang', mapped);
                        }
                    } catch (e) {}
                    return mapped;
                }
            }
        }
    } catch (e) {}
    try {
        if (window.name && window.name.includes('antigravity_lang=')) {
            const m = window.name.match(/antigravity_lang=([a-zA-Z0-9-]+)/);
            if (m && SUPPORTED_LOCALE_CODES.has(m[1])) return m[1];
        }
    } catch (e) {}
    try {
        if (typeof localStorage !== 'undefined') {
            const explicit = localStorage.getItem('antigravity_ui_lang');
            if (explicit && SUPPORTED_LOCALE_CODES.has(explicit)) return explicit;
            // Backward compatibility for existing v2.x users
            const legacy = localStorage.getItem('antigravity_lang');
            if (legacy && SUPPORTED_LOCALE_CODES.has(legacy)) return legacy;
        }
    } catch (e) {}
    try {
        const nativeLang = readAgyNativeStorageKey('agy_ui_lang');
        if (nativeLang && SUPPORTED_LOCALE_CODES.has(nativeLang)) {
            try {
                if (typeof localStorage !== 'undefined') {
                    localStorage.setItem('antigravity_ui_lang', nativeLang);
                    localStorage.setItem('antigravity_lang', nativeLang);
                }
            } catch (e) {}
            return nativeLang;
        }
    } catch (e) {}
    try {
        const cookieLang = readAgyCookie('agy_ui_lang');
        if (cookieLang && SUPPORTED_LOCALE_CODES.has(cookieLang)) {
            try {
                if (typeof localStorage !== 'undefined') {
                    localStorage.setItem('antigravity_ui_lang', cookieLang);
                    localStorage.setItem('antigravity_lang', cookieLang);
                }
            } catch (e) {}
            return cookieLang;
        }
    } catch (e) {}
    // First-time launch with no manual choice yet -> automatically match OS language
    return DETECTED_OS_LOCALE;
}
if (typeof window !== 'undefined') {
    window.__antigravity_get_lang = getSavedLanguage;
}

function getPreferredNonEnLanguage() {
    try {
        const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('antigravity_preferred_locale') : null;
        if (saved && saved !== 'en' && SUPPORTED_LOCALE_CODES.has(saved)) return saved;
    } catch (e) {}
    try {
        const nativePref = readAgyNativeStorageKey('agy_pref_locale');
        if (nativePref && nativePref !== 'en' && SUPPORTED_LOCALE_CODES.has(nativePref)) {
            try {
                if (typeof localStorage !== 'undefined') {
                    localStorage.setItem('antigravity_preferred_locale', nativePref);
                }
            } catch (e) {}
            return nativePref;
        }
    } catch (e) {}
    try {
        const cookiePref = readAgyCookie('agy_pref_locale');
        if (cookiePref && cookiePref !== 'en' && SUPPORTED_LOCALE_CODES.has(cookiePref)) {
            try {
                if (typeof localStorage !== 'undefined') {
                    localStorage.setItem('antigravity_preferred_locale', cookiePref);
                }
            } catch (e) {}
            return cookiePref;
        }
    } catch (e) {}
    const active = getSavedLanguage();
    if (active && active !== 'en') return active;
    if (DETECTED_OS_LOCALE && DETECTED_OS_LOCALE !== 'en') return DETECTED_OS_LOCALE;
    return null;
}

function setSavedLanguage(lang, opts) {
    const safeLang = SUPPORTED_LOCALE_CODES.has(lang) ? lang : 'en';
    const skipServerSync = !!(opts && opts.skipServerSync);
    const skipNativeSync = !!(opts && (opts.skipNativeSync || opts.fromNativeIdeSync));
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem('antigravity_ui_lang', safeLang);
            localStorage.setItem('antigravity_lang', safeLang);
            localStorage.setItem('antigravity_last_native_locale', safeLang);
            if (safeLang !== 'en') {
                localStorage.setItem('antigravity_preferred_locale', safeLang);
            }
        }
        writeAgyCookie('agy_ui_lang', safeLang);
        const nativePatch = { agy_ui_lang: safeLang, 'agy.locale': safeLang };
        if (safeLang !== 'en') {
            writeAgyCookie('agy_pref_locale', safeLang);
            nativePatch.agy_pref_locale = safeLang;
        }
        if (!skipNativeSync) {
            writeAgyNativeStorage(nativePatch);
        }
        window.name = 'antigravity_lang=' + safeLang;
    } catch (e) {}
    if (!skipServerSync && typeof fetch === 'function') {
        try {
            const payload = { uiLang: safeLang };
            if (safeLang !== 'en') payload.preferredLocale = safeLang;
            // Zero-preflight GET request (never blocked by Chromium Private Network Access / CORS preflight)
            fetch(getAgyHostOrigin() + '/set-toolkit-settings?data=' + encodeURIComponent(JSON.stringify(payload)), {
                cache: 'no-store'
            }).catch(() => {});
        } catch (e) {}
    }
    return safeLang;
}

// Проверяет, включён ли DOM-перевод интерфейса AntiGravity (при отключении остаётся нативный язык IDE)
function isDomTranslationEnabled() {
    try {
        if (isUnsupportedNativeAgyLocale()) return false;
    } catch (e) {}
    try {
        if (typeof window !== 'undefined' && window.__agy_toolkit_api && typeof window.__agy_toolkit_api.getSettings === 'function') {
            return window.__agy_toolkit_api.getSettings().domTranslationEnabled !== false;
        }
    } catch (e) {}
    try {
        if (typeof window !== 'undefined' && window !== window.top && typeof window.__antigravity_subframe_dom_translation === 'boolean') {
            return window.__antigravity_subframe_dom_translation;
        }
    } catch (e) {}
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem('antigravity_toolkit_settings');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed.domTranslationEnabled === 'boolean') return parsed.domTranslationEnabled;
            }
        }
    } catch (e) {}
    try {
        const nativeRaw = readAgyNativeStorageKey('agy_toolkit_settings');
        if (nativeRaw) {
            const parsed = JSON.parse(nativeRaw);
            if (parsed && typeof parsed.domTranslationEnabled === 'boolean') return parsed.domTranslationEnabled;
        }
    } catch (e) {}
    try {
        const cookieRaw = readAgyCookie('agy_toolkit_settings');
        if (cookieRaw) {
            const parsed = JSON.parse(cookieRaw);
            if (parsed && typeof parsed.domTranslationEnabled === 'boolean') return parsed.domTranslationEnabled;
        }
    } catch (e) {}
    return true;
}

function isEnglishMode() {
    return getSavedLanguage() === 'en' || !isDomTranslationEnabled();
}

function isRussianMode() {
    return getSavedLanguage() === 'ru';
}

// ---------------------------------------------------------------------------
// Lazy Locale Pack Cache (Memory + IndexedDB + Local HTTP Server + GitHub Fallback)
// ---------------------------------------------------------------------------
const __agyLocaleCache = window.__agy_locale_cache || (window.__agy_locale_cache = {});
const __agyLocalePromises = {};

function openLocaleDb() {
    return new Promise((resolve) => {
        try {
            if (typeof indexedDB === 'undefined') return resolve(null);
            const req = indexedDB.open('antigravity_toolkit_i18n', 1);
            req.onupgradeneeded = () => {
                try {
                    const db = req.result;
                    if (!db.objectStoreNames.contains('locales')) {
                        db.createObjectStore('locales', { keyPath: 'code' });
                    }
                } catch (e) {}
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
        } catch (e) {
            resolve(null);
        }
    });
}

async function readLocaleFromDb(code) {
    const db = await openLocaleDb();
    if (!db) return null;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction('locales', 'readonly');
            const store = tx.objectStore('locales');
            const req = store.get(code);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => resolve(null);
        } catch (e) {
            resolve(null);
        }
    });
}

async function writeLocaleToDb(code, dict, rev) {
    const db = await openLocaleDb();
    if (!db) return;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction('locales', 'readwrite');
            const store = tx.objectStore('locales');
            store.put({ code, dict, rev: rev || AGY_LOCALE_CACHE_REV, ver: AGY_TOOLKIT_VERSION, savedAt: Date.now() });
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
        } catch (e) {
            resolve();
        }
    });
}

function lookupDictValue(dict, lowerKey) {
    if (!dict || !lowerKey) return null;
    if (dict[lowerKey]) return dict[lowerKey];
    const normApos = lowerKey.replace(/[\u2018\u2019\u2032]/g, "'").replace(/[\u201c\u201d]/g, '"');
    if (normApos !== lowerKey && dict[normApos]) return dict[normApos];
    if (normApos.includes('…')) {
        const dots = normApos.replace(/…/g, '...');
        if (dict[dots]) return dict[dots];
    } else if (normApos.includes('...')) {
        const ellip = normApos.replace(/\.\.\./g, '…');
        if (dict[ellip]) return dict[ellip];
    }
    return null;
}

function getActiveDictionary() {
    const lang = getSavedLanguage();
    if (lang === 'en') return null;
    if (lang === 'ru') return typeof translationDictionary !== 'undefined' ? translationDictionary : null;
    return __agyLocaleCache[lang] || null;
}

async function ensureLocaleLoaded(langCode, onFreshLoaded) {
    if (!langCode || langCode === 'en' || langCode === 'ru') return true;
    if (!SUPPORTED_LOCALE_CODES.has(langCode)) return false;
    if (__agyLocaleCache[langCode] && __agyLocaleCache[langCode].__rev === AGY_LOCALE_CACHE_REV && Object.keys(__agyLocaleCache[langCode]).length > 5000) {
        return true;
    }
    if (__agyLocalePromises[langCode]) {
        return __agyLocalePromises[langCode];
    }

    __agyLocalePromises[langCode] = (async () => {
        let loadedFromCache = false;
        try {
            const cached = await readLocaleFromDb(langCode);
            if (cached && cached.rev === AGY_LOCALE_CACHE_REV && cached.dict && Object.keys(cached.dict).length > 5000) {
                cached.dict.__rev = AGY_LOCALE_CACHE_REV;
                __agyLocaleCache[langCode] = cached.dict;
                loadedFromCache = true;
                if (typeof onFreshLoaded === 'function') {
                    try { onFreshLoaded(langCode, true); } catch (e) {}
                }
            }
        } catch (e) {}

        // Fetch fresh locale pack from local HTTP daemon first, then GitHub raw fallback
        const urls = [
            `${getAgyHostOrigin()}/locales/${encodeURIComponent(langCode)}.json?rev=${AGY_LOCALE_CACHE_REV}`,
            `https://raw.githubusercontent.com/${AGY_GITHUB_REPO}/main/locales/${encodeURIComponent(langCode)}.json?rev=${AGY_LOCALE_CACHE_REV}`
        ];
        for (const url of urls) {
            try {
                const resp = await fetch(url, { cache: 'no-store' });
                if (!resp.ok) continue;
                const payload = await resp.json();
                const dict = (payload && typeof payload.dict === 'object' && payload.dict) ? payload.dict : payload;
                if (dict && typeof dict === 'object' && Object.keys(dict).length > 50) {
                    const normalizedDict = {};
                    for (const [k, v] of Object.entries(dict)) {
                        if (k && typeof v === 'string' && v.trim()) {
                            normalizedDict[k.toLowerCase()] = v.trim();
                        }
                    }
                    const packRev = (payload && payload.meta && payload.meta.rev) || AGY_LOCALE_CACHE_REV;
                    normalizedDict.__rev = packRev;
                    __agyLocaleCache[langCode] = normalizedDict;
                    writeLocaleToDb(langCode, normalizedDict, packRev);
                    if (typeof onFreshLoaded === 'function') {
                        try { onFreshLoaded(langCode, false); } catch (e) {}
                    }
                    return true;
                }
            } catch (e) {}
        }
        return loadedFromCache;
    })();

    try {
        return await __agyLocalePromises[langCode];
    } finally {
        delete __agyLocalePromises[langCode];
    }
}

// ---------------------------------------------------------------------------
// Lazy Templates + 71 Plugin READMEs Pack Loader & O(1)-Bucketed Matcher (11 non-EN locales)
// ---------------------------------------------------------------------------
const __agyPackCache = window.__agy_pack_cache || (window.__agy_pack_cache = {});
const __agyPackPromises = {};

function selectPackPluralForm(lang, numVal, forms) {
    if (!Array.isArray(forms) || forms.length === 0) return '';
    if (forms.length === 1) return forms[0];
    const n = Math.abs(parseInt(numVal, 10) || 0);
    if (lang === 'ru' || lang === 'uk') {
        const mod100 = n % 100;
        const mod10 = n % 10;
        if (mod100 >= 11 && mod100 <= 19) return forms[2] || forms[forms.length - 1];
        if (mod10 === 1) return forms[0];
        if (mod10 >= 2 && mod10 <= 4) return forms[1] || forms[0];
        return forms[2] || forms[forms.length - 1];
    }
    return n === 1 ? forms[0] : (forms[1] || forms[0]);
}

function escapePackRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function compilePackPayload(payload, langCode) {
    const blocks = {};
    const richTemplates = [];
    const rawBlocks = (payload && typeof payload.blocks === 'object' && payload.blocks) ? payload.blocks : {};
    for (const [k, v] of Object.entries(rawBlocks)) {
        if (!k || typeof v !== 'string' || !v.trim()) continue;
        const lk = k.toLowerCase();
        if (/\{\d+\}/.test(lk)) {
            const phIdxList = [];
            const escaped = escapePackRegex(lk).replace(/\\\{(\d+)\\\}/g, (_, idxStr) => {
                phIdxList.push(parseInt(idxStr, 10));
                return '(.+?)';
            });
            try {
                richTemplates.push({
                    re: new RegExp('^' + escaped + '$', 'i'),
                    phIdxList,
                    tr: v.trim(),
                    litLen: lk.replace(/\{\d+\}/g, '').length
                });
            } catch (e) {}
        } else {
            blocks[lk] = v.trim();
        }
    }
    richTemplates.sort((a, b) => b.litLen - a.litLen);

    const byFirst = new Map();
    const byNum = [];
    const bySuffix = new Map();
    const byWild = [];
    const rawTemplates = Array.isArray(payload && payload.templates) ? payload.templates : [];
    for (let i = 0; i < rawTemplates.length; i++) {
        const entry = rawTemplates[i];
        if (!Array.isArray(entry) || entry.length < 2) continue;
        const enPat = String(entry[0] || '').trim();
        const trPat = String(entry[1] || '').trim();
        const countIdx = (entry.length >= 3 && typeof entry[2] === 'number') ? entry[2] : -1;
        if (!enPat || !trPat) continue;
        const phIdxList = [];
        const escaped = escapePackRegex(enPat).replace(/\\\{(\d+)\\\}/g, (_, idxStr) => {
            const pIdx = parseInt(idxStr, 10);
            phIdxList.push(pIdx);
            return pIdx === countIdx ? '(\\d+)' : '(.+?)';
        });
        let re;
        try { re = new RegExp('^' + escaped + '$', 'i'); } catch (e) { continue; }
        const forms = countIdx >= 0 ? trPat.split('|') : null;
        const litOnly = enPat.replace(/\{\d+\}/g, '').replace(/[^a-zA-Z0-9]+/g, ' ').trim();
        const litWords = litOnly ? litOnly.split(/\s+/).length : 0;
        const rule = {
            re,
            phIdxList,
            tr: trPat,
            forms,
            countIdx,
            litLen: litOnly.length,
            isShortGeneric: countIdx < 0 && (litOnly.length <= 14 && litWords <= 2) && !enPat.includes(':')
        };
        const mFirst = enPat.match(/^([a-z0-9]+)/i);
        if (mFirst) {
            const fk = mFirst[1].toLowerCase();
            if (!byFirst.has(fk)) byFirst.set(fk, []);
            byFirst.get(fk).push(rule);
        } else if (enPat.startsWith('{0}') && countIdx === 0) {
            byNum.push(rule);
        } else {
            const mLast = enPat.match(/([a-z0-9]+)[^a-z0-9{}]*$/i);
            if (mLast && !/\{\d+\}[^a-z0-9]*$/i.test(enPat)) {
                const sk = mLast[1].toLowerCase();
                if (!bySuffix.has(sk)) bySuffix.set(sk, []);
                bySuffix.get(sk).push(rule);
            } else {
                byWild.push(rule);
            }
        }
    }
    const sortBySpecificity = (arr) => arr.sort((a, b) => b.litLen - a.litLen);
    for (const arr of byFirst.values()) sortBySpecificity(arr);
    sortBySpecificity(byNum);
    for (const arr of bySuffix.values()) sortBySpecificity(arr);
    sortBySpecificity(byWild);

    return {
        __rev: (payload && payload.meta && payload.meta.rev) || AGY_LOCALE_CACHE_REV,
        lang: langCode,
        blocks,
        richTemplates,
        byFirst,
        byNum,
        bySuffix,
        byWild
    };
}

function getActivePack(langCode) {
    const lang = langCode || getSavedLanguage();
    if (!lang || lang === 'en') return null;
    return __agyPackCache[lang] || null;
}

function applyPackTemplateRule(rule, match, langCode) {
    const values = {};
    for (let i = 0; i < rule.phIdxList.length; i++) {
        const val = match[i + 1];
        if (rule.isShortGeneric && typeof val === 'string') {
            // Prevent short 1-2 word templates (e.g. "Add {0}", "Open {0}") from mangling English prose sentences
            if (val.length > 44 || /[.?!;]\s/.test(val)) return null;
            const lowerProseWords = (val.match(/\b[a-z]{2,}\b/g) || []).length;
            if (lowerProseWords >= 3) return null;
        }
        values[rule.phIdxList[i]] = val;
    }
    const tpl = (rule.countIdx >= 0 && rule.forms)
        ? selectPackPluralForm(langCode, values[rule.countIdx], rule.forms)
        : rule.tr;
    if (!tpl) return null;
    return tpl.replace(/\{(\d+)\}/g, (_, idxStr) => {
        const v = values[parseInt(idxStr, 10)];
        return v !== undefined ? v : '';
    });
}

function translateWithPackTemplates(langCode, normalized) {
    const pack = getActivePack(langCode);
    if (!pack || !normalized || normalized.length > 420) return null;
    if (normalized.includes('[[') || normalized.includes('{{c')) return null;
    const normStr = normalized.replace(/[\u2018\u2019\u2032]/g, "'").replace(/[\u201c\u201d]/g, '"');
    const tryBucket = (arr) => {
        if (!arr || !arr.length) return null;
        for (let i = 0; i < arr.length; i++) {
            const r = arr[i];
            const m = normStr.match(r.re);
            if (m) {
                const out = applyPackTemplateRule(r, m, pack.lang);
                if (out && out !== normalized) return out;
            }
        }
        return null;
    };
    const mFirst = normStr.match(/^([a-z0-9]+)/i);
    if (mFirst) {
        const hit = tryBucket(pack.byFirst.get(mFirst[1].toLowerCase()));
        if (hit) return hit;
    }
    if (/^\d/.test(normStr)) {
        const hit = tryBucket(pack.byNum);
        if (hit) return hit;
    }
    const mLast = normStr.match(/([a-z0-9]+)[^a-z0-9]*$/i);
    if (mLast) {
        const hit = tryBucket(pack.bySuffix.get(mLast[1].toLowerCase()));
        if (hit) return hit;
    }
    return tryBucket(pack.byWild);
}

function lookupPackBlock(langCode, lowerKey) {
    const pack = getActivePack(langCode);
    if (!pack || !lowerKey) return null;
    const direct = lookupDictValue(pack.blocks, lowerKey);
    if (direct) return direct;
    if (pack.richTemplates && pack.richTemplates.length && (lowerKey.includes('[[') || lowerKey.includes('{{c'))) {
        const normKey = lowerKey.replace(/[\u2018\u2019\u2032]/g, "'").replace(/[\u201c\u201d]/g, '"');
        for (let i = 0; i < pack.richTemplates.length; i++) {
            const rt = pack.richTemplates[i];
            const m = normKey.match(rt.re);
            if (m) {
                const values = {};
                for (let j = 0; j < rt.phIdxList.length; j++) {
                    values[rt.phIdxList[j]] = m[j + 1];
                }
                return rt.tr.replace(/\{(\d+)\}/g, (_, idxStr) => {
                    const v = values[parseInt(idxStr, 10)];
                    return v !== undefined ? v : '';
                });
            }
        }
    }
    return null;
}

async function ensurePackLoaded(langCode, onFreshLoaded) {
    if (!langCode || langCode === 'en') return false;
    if (!SUPPORTED_LOCALE_CODES.has(langCode)) return false;
    if (__agyPackCache[langCode] && __agyPackCache[langCode].__rev >= AGY_LOCALE_CACHE_REV) {
        return true;
    }
    if (__agyPackPromises[langCode]) {
        return __agyPackPromises[langCode];
    }
    const dbKey = 'pack:' + langCode;
    __agyPackPromises[langCode] = (async () => {
        let loadedFromCache = false;
        try {
            const cached = await readLocaleFromDb(dbKey);
            if (cached && cached.rev >= AGY_LOCALE_CACHE_REV && cached.dict && typeof cached.dict === 'object') {
                __agyPackCache[langCode] = compilePackPayload(cached.dict, langCode);
                loadedFromCache = true;
                if (typeof onFreshLoaded === 'function') {
                    try { onFreshLoaded(langCode, true); } catch (e) {}
                }
            }
        } catch (e) {}

        const assetName = `pack-${encodeURIComponent(langCode)}.json`;
        // Fetch strictly through local HTTP daemon (which handles disk cache + release/raw download);
        // never poll githubusercontent.com directly from the renderer shell.
        const urls = [
            `${getAgyHostOrigin()}/locales/packs/${assetName}?rev=${AGY_LOCALE_CACHE_REV}`
        ];
        for (const url of urls) {
            try {
                const resp = await fetch(url, { cache: 'no-store' });
                if (!resp.ok) continue;
                const payload = await resp.json();
                if (payload && (Array.isArray(payload.templates) || (payload.blocks && typeof payload.blocks === 'object'))) {
                    const packRev = (payload.meta && payload.meta.rev) || AGY_LOCALE_CACHE_REV;
                    __agyPackCache[langCode] = compilePackPayload(payload, langCode);
                    __agyPackCache[langCode].__rev = packRev;
                    writeLocaleToDb(dbKey, payload, packRev);
                    if (typeof onFreshLoaded === 'function') {
                        try { onFreshLoaded(langCode, false); } catch (e) {}
                    }
                    return true;
                }
            } catch (e) {}
        }
        return loadedFromCache;
    })();
    try {
        return await __agyPackPromises[langCode];
    } finally {
        delete __agyPackPromises[langCode];
    }
}

// ---------------------------------------------------------------------------
// Universal Dynamic Templates for Non-Russian Locales
// ---------------------------------------------------------------------------
const GENERIC_DYN_PACKS = {
    'zh-CN': {
        d: '天', h: '小时', m: '分钟', s: '秒', w: '周', mo: '个月', y: '年',
        justNow: '刚刚', yesterday: '昨天', today: '今天', ago: (v) => `${v}前`,
        left: (p) => `剩余 ${p}%`, resetsIn: (t) => `${t}后重置`,
        weeklyLimit: '每周限额', weeklyResets: (t) => `每周限额，${t}后重置`,
        fiveHourLimit: '5小时限额',
        usedWeekly: (t) => `您已使用部分每周限额，将在 ${t} 后完全刷新。`,
        usedFiveHour: (t) => `您已使用部分 5 小时限额，将在 ${t} 后完全刷新。`,
        hitWeekly: (t) => `您已达到每周限额，将在 ${t} 后刷新。`,
        sendFeedbackAs: (e) => `以 ${e} 身份发送反馈`,
        updatedAt: (t) => `更新于 ${t}`,
        thoughtFor: (t) => `思考了 ${t}`, workedFor: (t) => `运行了 ${t}`,
        showEarlier: (n) => `显示前 ${n} 个步骤`, viewMore: (n) => `查看更多 (${n})`,
        leavingOn: (m, d) => `将于 ${m} ${d} 日下线。`,
        useBetter: (mdl) => `使用 ${mdl} 可获得更高质量并消耗更少配额。`,
        quotaReached: (mdl) => `您的 ${mdl} 配额已用尽。请切换到其他可用模型继续。`,
        quotaResetOn: (mdl, dt) => `您的 ${mdl} 配额将于 ${dt} 重置。请切换到其他可用模型继续。`,
        baselineRefresh: (dt) => `您的套餐基础配额将于 ${dt} 刷新。`,
        effort: { low: '低', medium: '中', high: '高', 'extra high': '超高', extra: '极高', max: '最高', minimal: '极简' },
        files: (n) => `${n} 个文件`, comments: (n) => `${n} 条评论`, pinned: (n) => `${n} 个已置顶`,
        stepOf: (a, b) => `第 ${a}/${b} 步`, turnOf: (a, b) => `第 ${a}/${b} 轮`,
        usedPct: (p) => `已使用 ${p}%`, version: (v) => `版本 ${v}`, mode: (v) => `模式：${v}`,
        authAs: (v) => `已登录为 ${v}`, pluginsEnv: (v, off) => `插件环境：${v}${off ? '（离线）' : ''}`,
        pluginInstalled: (v) => `已安装插件：${v}`, noSettingsMatch: (v) => `没有匹配 ${v} 的设置`,
        nothingOnPort: (p) => `端口 ${p} 上没有运行任何服务`, confirmReq: (v) => `需要确认：${v}`,
        questionOf: (a, b) => `第 ${a}/${b} 个问题`, itemsSelected: (n) => `已选择 ${n} 项`,
        subagents: (n) => `（${n} 个子代理）`, managedBy: (v) => `由 ${v} 管理`,
        browserNum: (n) => `浏览器 ${n}`, videoNum: (n) => `视频 ${n}`, topic: (v) => `主题：${v}`
    },
    'zh-TW': {
        d: '天', h: '小時', m: '分鐘', s: '秒', w: '週', mo: '個月', y: '年',
        justNow: '剛剛', yesterday: '昨天', today: '今天', ago: (v) => `${v}前`,
        left: (p) => `剩餘 ${p}%`, resetsIn: (t) => `${t}後重設`,
        weeklyLimit: '每週限額', weeklyResets: (t) => `每週限額，${t}後重設`,
        fiveHourLimit: '5小時限額',
        usedWeekly: (t) => `您已使用部分每週限額，將在 ${t} 後完全重新整理。`,
        usedFiveHour: (t) => `您已使用部分 5 小時限額，將在 ${t} 後完全重新整理。`,
        hitWeekly: (t) => `您已達到每週限額，將在 ${t} 後重新整理。`,
        sendFeedbackAs: (e) => `以 ${e} 身分傳送意見回饋`,
        updatedAt: (t) => `更新於 ${t}`,
        thoughtFor: (t) => `思考了 ${t}`, workedFor: (t) => `執行了 ${t}`,
        showEarlier: (n) => `顯示前 ${n} 個步驟`, viewMore: (n) => `檢視更多 (${n})`,
        leavingOn: (m, d) => `將於 ${m} ${d} 日下線。`,
        useBetter: (mdl) => `使用 ${mdl} 可獲得更佳品質並消耗更少配額。`,
        quotaReached: (mdl) => `您的 ${mdl} 配額已用完。請切換至其他可用模型繼續。`,
        quotaResetOn: (mdl, dt) => `您的 ${mdl} 配額將於 ${dt} 重設。請切換至其他可用模型繼續。`,
        baselineRefresh: (dt) => `您的方案基礎配額將於 ${dt} 重新整理。`,
        effort: { low: '低', medium: '中', high: '高', 'extra high': '超高', extra: '極高', max: '最高', minimal: '極簡' },
        files: (n) => `${n} 個檔案`, comments: (n) => `${n} 則評論`, pinned: (n) => `${n} 個已釘選`,
        stepOf: (a, b) => `第 ${a}/${b} 步`, turnOf: (a, b) => `第 ${a}/${b} 輪`,
        usedPct: (p) => `已使用 ${p}%`, version: (v) => `版本 ${v}`, mode: (v) => `模式：${v}`,
        authAs: (v) => `已登入為 ${v}`, pluginsEnv: (v, off) => `外掛環境：${v}${off ? '（離線）' : ''}`,
        pluginInstalled: (v) => `已安裝外掛：${v}`, noSettingsMatch: (v) => `沒有符合 ${v} 的設定`,
        nothingOnPort: (p) => `連接埠 ${p} 上沒有執行任何服務`, confirmReq: (v) => `需要確認：${v}`,
        questionOf: (a, b) => `第 ${a}/${b} 個問題`, itemsSelected: (n) => `已選取 ${n} 項`,
        subagents: (n) => `（${n} 個子代理）`, managedBy: (v) => `由 ${v} 管理`,
        browserNum: (n) => `瀏覽器 ${n}`, videoNum: (n) => `影片 ${n}`, topic: (v) => `主題：${v}`
    },
    es: {
        d: 'd', h: 'h', m: 'min', s: 's', w: 'sem', mo: 'mes', y: 'a',
        justNow: 'ahora mismo', yesterday: 'ayer', today: 'hoy', ago: (v) => `hace ${v}`,
        left: (p) => `${p}% restante`, resetsIn: (t) => `Se restablece en ${t}`,
        weeklyLimit: 'Límite semanal', weeklyResets: (t) => `Límite semanal, se restablece en ${t}`,
        fiveHourLimit: 'Límite de 5 horas',
        usedWeekly: (t) => `Has usado parte de tu límite semanal; se renovará por completo en ${t}.`,
        usedFiveHour: (t) => `Has usado parte de tu límite de 5 horas; se renovará por completo en ${t}.`,
        hitWeekly: (t) => `Has alcanzado tu límite semanal; se renovará en ${t}.`,
        sendFeedbackAs: (e) => `Enviar comentarios como ${e}`,
        updatedAt: (t) => `Actualizado ${t}`,
        thoughtFor: (t) => `Pensó durante ${t}`, workedFor: (t) => `Trabajó durante ${t}`,
        showEarlier: (n) => `Mostrar ${n} pasos anteriores`, viewMore: (n) => `Ver ${n} más`,
        leavingOn: (m, d) => `Se retirará el ${d} de ${m}.`,
        useBetter: (mdl) => `Usa ${mdl} para mejor calidad y menor consumo de cuota.`,
        quotaReached: (mdl) => `Se alcanzó tu cuota de ${mdl}. Cambia a otro modelo disponible para continuar.`,
        quotaResetOn: (mdl, dt) => `Tu cuota de ${mdl} se restablecerá el ${dt}. Cambia a otro modelo para continuar.`,
        baselineRefresh: (dt) => `La cuota base de tu plan se renovará el ${dt}.`,
        effort: { low: 'Bajo', medium: 'Medio', high: 'Alto', 'extra high': 'Extra alto', extra: 'Extra', max: 'Máx.', minimal: 'Mínimo' },
        files: (n) => `${n} archivos`, comments: (n) => `${n} comentarios`, pinned: (n) => `${n} fijados`,
        stepOf: (a, b) => `Paso ${a} de ${b}`, turnOf: (a, b) => `${a} de ${b}`,
        usedPct: (p) => `${p}% usado`, version: (v) => `Versión ${v}`, mode: (v) => `Modo: ${v}`,
        authAs: (v) => `Autenticado como ${v}`, pluginsEnv: (v, off) => `Entorno de plugins: ${v}${off ? ' (Sin conexión)' : ''}`,
        pluginInstalled: (v) => `Plugin instalado: ${v}`, noSettingsMatch: (v) => `Ningún ajuste coincide con ${v}`,
        nothingOnPort: (p) => `No hay nada ejecutándose en el puerto ${p}`, confirmReq: (v) => `Confirmación requerida: ${v}`,
        questionOf: (a, b) => `Pregunta ${a} de ${b}`, itemsSelected: (n) => `${n} elemento(s) seleccionado(s)`,
        subagents: (n) => `(${n} subagente(s))`, managedBy: (v) => `Administrado por ${v}`,
        browserNum: (n) => `Navegador ${n}`, videoNum: (n) => `Vídeo ${n}`, topic: (v) => `Tema: ${v}`
    },
    'pt-BR': {
        d: 'd', h: 'h', m: 'min', s: 's', w: 'sem', mo: 'mês', y: 'a',
        justNow: 'agora mesmo', yesterday: 'ontem', today: 'hoje', ago: (v) => `há ${v}`,
        left: (p) => `${p}% restante`, resetsIn: (t) => `Redefine em ${t}`,
        weeklyLimit: 'Limite semanal', weeklyResets: (t) => `Limite semanal, redefine em ${t}`,
        fiveHourLimit: 'Limite de 5 horas',
        usedWeekly: (t) => `Você usou parte do seu limite semanal; ele será totalmente renovado em ${t}.`,
        usedFiveHour: (t) => `Você usou parte do seu limite de 5 horas; ele será totalmente renovado em ${t}.`,
        hitWeekly: (t) => `Você atingiu seu limite semanal; ele será renovado em ${t}.`,
        sendFeedbackAs: (e) => `Enviar feedback como ${e}`,
        updatedAt: (t) => `Atualizado ${t}`,
        thoughtFor: (t) => `Pensou por ${t}`, workedFor: (t) => `Trabalhou por ${t}`,
        showEarlier: (n) => `Mostrar ${n} etapas anteriores`, viewMore: (n) => `Ver mais ${n}`,
        leavingOn: (m, d) => `Será removido em ${d} de ${m}.`,
        useBetter: (mdl) => `Use ${mdl} para melhor qualidade com menor uso de cota.`,
        quotaReached: (mdl) => `Sua cota para ${mdl} foi atingida. Troque para outro modelo disponível para continuar.`,
        quotaResetOn: (mdl, dt) => `Sua cota para ${mdl} será redefinida em ${dt}. Troque para outro modelo para continuar.`,
        baselineRefresh: (dt) => `A cota base do seu plano será renovada em ${dt}.`,
        effort: { low: 'Baixo', medium: 'Médio', high: 'Alto', 'extra high': 'Extra alto', extra: 'Extra', max: 'Máx.', minimal: 'Mínimo' },
        files: (n) => `${n} arquivos`, comments: (n) => `${n} comentários`, pinned: (n) => `${n} fixados`,
        stepOf: (a, b) => `Etapa ${a} de ${b}`, turnOf: (a, b) => `${a} de ${b}`,
        usedPct: (p) => `${p}% usado`, version: (v) => `Versão ${v}`, mode: (v) => `Modo: ${v}`,
        authAs: (v) => `Autenticado como ${v}`, pluginsEnv: (v, off) => `Ambiente de plugins: ${v}${off ? ' (Offline)' : ''}`,
        pluginInstalled: (v) => `Plugin instalado: ${v}`, noSettingsMatch: (v) => `Nenhuma configuração corresponde a ${v}`,
        nothingOnPort: (p) => `Nada está em execução na porta ${p}`, confirmReq: (v) => `Confirmação necessária: ${v}`,
        questionOf: (a, b) => `Pergunta ${a} de ${b}`, itemsSelected: (n) => `${n} item(ns) selecionado(s)`,
        subagents: (n) => `(${n} subagente(s))`, managedBy: (v) => `Gerenciado por ${v}`,
        browserNum: (n) => `Navegador ${n}`, videoNum: (n) => `Vídeo ${n}`, topic: (v) => `Tópico: ${v}`
    },
    ja: {
        d: '日', h: '時間', m: '分', s: '秒', w: '週間', mo: 'か月', y: '年',
        justNow: 'たった今', yesterday: '昨日', today: '今日', ago: (v) => `${v}前`,
        left: (p) => `残り ${p}%`, resetsIn: (t) => `${t}後にリセット`,
        weeklyLimit: '週間制限', weeklyResets: (t) => `週間制限（${t}後にリセット）`,
        fiveHourLimit: '5時間制限',
        usedWeekly: (t) => `週間制限の一部を使用しました。${t}後に完全にリセットされます。`,
        usedFiveHour: (t) => `5時間制限の一部を使用しました。${t}後に完全にリセットされます。`,
        hitWeekly: (t) => `週間制限に達しました。${t}後にリセットされます。`,
        sendFeedbackAs: (e) => `${e} としてフィードバックを送信`,
        updatedAt: (t) => `${t}に更新`,
        thoughtFor: (t) => `${t}思考`, workedFor: (t) => `${t}処理`,
        showEarlier: (n) => `前の ${n} ステップを表示`, viewMore: (n) => `他 ${n} 件を表示`,
        leavingOn: (m, d) => `${m} ${d}日に提供終了予定。`,
        useBetter: (mdl) => `${mdl} を使うと高品質かつクォータ消費を抑えられます。`,
        quotaReached: (mdl) => `${mdl} のクォータ上限に達しました。別のモデルに切り替えて続行してください。`,
        quotaResetOn: (mdl, dt) => `${mdl} のクォータは ${dt} にリセットされます。別のモデルに切り替えて続行してください。`,
        baselineRefresh: (dt) => `プランの基本クォータは ${dt} にリセットされます。`,
        effort: { low: '低', medium: '中', high: '高', 'extra high': '特高', extra: 'エクストラ', max: '最大', minimal: '最小' },
        files: (n) => `${n} 件のファイル`, comments: (n) => `${n} 件のコメント`, pinned: (n) => `${n} 件ピン留め`,
        stepOf: (a, b) => `ステップ ${a}/${b}`, turnOf: (a, b) => `${a}/${b}`,
        usedPct: (p) => `${p}% 使用済み`, version: (v) => `バージョン ${v}`, mode: (v) => `モード: ${v}`,
        authAs: (v) => `${v} として認証済み`, pluginsEnv: (v, off) => `プラグイン環境: ${v}${off ? ' (オフライン)' : ''}`,
        pluginInstalled: (v) => `プラグインをインストールしました: ${v}`, noSettingsMatch: (v) => `${v} に一致する設定はありません`,
        nothingOnPort: (p) => `ポート ${p} で実行中のプロセスはありません`, confirmReq: (v) => `確認が必要です: ${v}`,
        questionOf: (a, b) => `質問 ${a}/${b}`, itemsSelected: (n) => `${n} 件選択中`,
        subagents: (n) => `(${n} サブエージェント)`, managedBy: (v) => `${v} による管理`,
        browserNum: (n) => `ブラウザ ${n}`, videoNum: (n) => `動画 ${n}`, topic: (v) => `トピック: ${v}`
    },
    ko: {
        d: '일', h: '시간', m: '분', s: '초', w: '주', mo: '개월', y: '년',
        justNow: '방금 전', yesterday: '어제', today: '오늘', ago: (v) => `${v} 전`,
        left: (p) => `${p}% 남음`, resetsIn: (t) => `${t} 후 초기화`,
        weeklyLimit: '주간 한도', weeklyResets: (t) => `주간 한도, ${t} 후 초기화`,
        fiveHourLimit: '5시간 한도',
        usedWeekly: (t) => `주간 한도의 일부를 사용했으며 ${t} 후 완전히 초기화됩니다.`,
        usedFiveHour: (t) => `5시간 한도의 일부를 사용했으며 ${t} 후 완전히 초기화됩니다.`,
        hitWeekly: (t) => `주간 한도에 도달했으며 ${t} 후 초기화됩니다.`,
        sendFeedbackAs: (e) => `${e} 계정으로 피드백 보내기`,
        updatedAt: (t) => `${t} 업데이트됨`,
        thoughtFor: (t) => `${t} 동안 생각함`, workedFor: (t) => `${t} 동안 작업함`,
        showEarlier: (n) => `이전 단계 ${n}개 표시`, viewMore: (n) => `${n}개 더 보기`,
        leavingOn: (m, d) => `${m} ${d}일 지원 종료 예정.`,
        useBetter: (mdl) => `${mdl}을(를) 사용하면 더 높은 품질과 적은 할당량으로 작업할 수 있습니다.`,
        quotaReached: (mdl) => `${mdl} 할당량에 도달했습니다. 계속하려면 다른 모델로 전환하세요.`,
        quotaResetOn: (mdl, dt) => `${mdl} 할당량이 ${dt}에 초기화됩니다. 계속하려면 다른 모델로 전환하세요.`,
        baselineRefresh: (dt) => `요금제의 기본 할당량이 ${dt}에 새로고침됩니다.`,
        effort: { low: '낮음', medium: '중간', high: '높음', 'extra high': '매우 높음', extra: '엑스트라', max: '최대', minimal: '최소' },
        files: (n) => `파일 ${n}개`, comments: (n) => `댓글 ${n}개`, pinned: (n) => `고정됨 ${n}개`,
        stepOf: (a, b) => `${a}/${b} 단계`, turnOf: (a, b) => `${a}/${b}`,
        usedPct: (p) => `${p}% 사용됨`, version: (v) => `버전 ${v}`, mode: (v) => `모드: ${v}`,
        authAs: (v) => `${v}(으)로 인증됨`, pluginsEnv: (v, off) => `플러그인 환경: ${v}${off ? ' (오프라인)' : ''}`,
        pluginInstalled: (v) => `플러그인 설치됨: ${v}`, noSettingsMatch: (v) => `${v}와(과) 일치하는 설정이 없습니다`,
        nothingOnPort: (p) => `포트 ${p}에서 실행 중인 항목이 없습니다`, confirmReq: (v) => `확인 필요: ${v}`,
        questionOf: (a, b) => `질문 ${a}/${b}`, itemsSelected: (n) => `${n}개 항목 선택됨`,
        subagents: (n) => `(하위 에이전트 ${n}개)`, managedBy: (v) => `${v}에서 관리`,
        browserNum: (n) => `브라우저 ${n}`, videoNum: (n) => `동영상 ${n}`, topic: (v) => `주제: ${v}`
    },
    de: {
        d: 'T.', h: 'Std.', m: 'Min.', s: 'Sek.', w: 'Wo.', mo: 'Mon.', y: 'J.',
        justNow: 'gerade eben', yesterday: 'gestern', today: 'heute', ago: (v) => `vor ${v}`,
        left: (p) => `${p}% übrig`, resetsIn: (t) => `Zurücksetzung in ${t}`,
        weeklyLimit: 'Wochenlimit', weeklyResets: (t) => `Wochenlimit, Zurücksetzung in ${t}`,
        fiveHourLimit: '5-Stunden-Limit',
        usedWeekly: (t) => `Du hast einen Teil deines Wochenlimits verbraucht; es wird in ${t} vollständig zurückgesetzt.`,
        usedFiveHour: (t) => `Du hast einen Teil deines 5-Stunden-Limits verbraucht; es wird in ${t} vollständig zurückgesetzt.`,
        hitWeekly: (t) => `Du hast dein Wochenlimit erreicht; es wird in ${t} zurückgesetzt.`,
        sendFeedbackAs: (e) => `Feedback senden als ${e}`,
        updatedAt: (t) => `Aktualisiert ${t}`,
        thoughtFor: (t) => `Nachgedacht (${t})`, workedFor: (t) => `Bearbeitet (${t})`,
        showEarlier: (n) => `${n} frühere Schritte anzeigen`, viewMore: (n) => `${n} weitere anzeigen`,
        leavingOn: (m, d) => `Wird am ${d}. ${m} entfernt.`,
        useBetter: (mdl) => `Nutze ${mdl} für höhere Qualität bei geringerem Kontingentverbrauch.`,
        quotaReached: (mdl) => `Dein Kontingent für ${mdl} ist erschöpft. Wechsle zu einem anderen Modell, um fortzufahren.`,
        quotaResetOn: (mdl, dt) => `Dein Kontingent für ${mdl} wird am ${dt} zurückgesetzt. Wechsle zum Fortfahren das Modell.`,
        baselineRefresh: (dt) => `Das Basiskontingent deines Plans wird am ${dt} aktualisiert.`,
        effort: { low: 'Niedrig', medium: 'Mittel', high: 'Hoch', 'extra high': 'Extra hoch', extra: 'Extra', max: 'Max.', minimal: 'Minimal' },
        files: (n) => `${n} Dateien`, comments: (n) => `${n} Kommentare`, pinned: (n) => `${n} angeheftet`,
        stepOf: (a, b) => `Schritt ${a} von ${b}`, turnOf: (a, b) => `${a} von ${b}`,
        usedPct: (p) => `${p}% genutzt`, version: (v) => `Version ${v}`, mode: (v) => `Modus: ${v}`,
        authAs: (v) => `Angemeldet als ${v}`, pluginsEnv: (v, off) => `Plugin-Umgebung: ${v}${off ? ' (Offline)' : ''}`,
        pluginInstalled: (v) => `Plugin installiert: ${v}`, noSettingsMatch: (v) => `Keine Einstellungen für ${v}`,
        nothingOnPort: (p) => `Auf Port ${p} läuft nichts`, confirmReq: (v) => `Bestätigung erforderlich: ${v}`,
        questionOf: (a, b) => `Frage ${a} von ${b}`, itemsSelected: (n) => `${n} Element(e) ausgewählt`,
        subagents: (n) => `(${n} Subagent(en))`, managedBy: (v) => `Verwaltet von ${v}`,
        browserNum: (n) => `Browser ${n}`, videoNum: (n) => `Video ${n}`, topic: (v) => `Thema: ${v}`
    },
    fr: {
        d: 'j', h: 'h', m: 'min', s: 's', w: 'sem.', mo: 'mois', y: 'an',
        justNow: "à l'instant", yesterday: 'hier', today: "aujourd'hui", ago: (v) => `il y a ${v}`,
        left: (p) => `${p}% restant`, resetsIn: (t) => `Réinitialisation dans ${t}`,
        weeklyLimit: 'Limite hebdomadaire', weeklyResets: (t) => `Limite hebdomadaire, réinitialisation dans ${t}`,
        fiveHourLimit: 'Limite de 5 heures',
        usedWeekly: (t) => `Vous avez utilisé une partie de votre limite hebdomadaire ; elle sera réinitialisée dans ${t}.`,
        usedFiveHour: (t) => `Vous avez utilisé une partie de votre limite de 5 heures ; elle sera réinitialisée dans ${t}.`,
        hitWeekly: (t) => `Vous avez atteint votre limite hebdomadaire ; elle sera réinitialisée dans ${t}.`,
        sendFeedbackAs: (e) => `Envoyer un commentaire en tant que ${e}`,
        updatedAt: (t) => `Mis à jour ${t}`,
        thoughtFor: (t) => `A réfléchi pendant ${t}`, workedFor: (t) => `A travaillé pendant ${t}`,
        showEarlier: (n) => `Afficher ${n} étapes précédentes`, viewMore: (n) => `Voir ${n} de plus`,
        leavingOn: (m, d) => `Retrait prévu le ${d} ${m}.`,
        useBetter: (mdl) => `Utilisez ${mdl} pour une meilleure qualité avec moins de quota.`,
        quotaReached: (mdl) => `Votre quota pour ${mdl} est atteint. Changez de modèle pour continuer.`,
        quotaResetOn: (mdl, dt) => `Votre quota pour ${mdl} sera réinitialisé le ${dt}. Changez de modèle pour continuer.`,
        baselineRefresh: (dt) => `Le quota de base de votre forfait sera renouvelé le ${dt}.`,
        effort: { low: 'Faible', medium: 'Moyen', high: 'Élevé', 'extra high': 'Très élevé', extra: 'Extra', max: 'Max', minimal: 'Minimal' },
        files: (n) => `${n} fichiers`, comments: (n) => `${n} commentaires`, pinned: (n) => `${n} épinglés`,
        stepOf: (a, b) => `Étape ${a} sur ${b}`, turnOf: (a, b) => `${a} sur ${b}`,
        usedPct: (p) => `${p}% utilisé`, version: (v) => `Version ${v}`, mode: (v) => `Mode : ${v}`,
        authAs: (v) => `Authentifié en tant que ${v}`, pluginsEnv: (v, off) => `Environnement des plugins : ${v}${off ? ' (Hors ligne)' : ''}`,
        pluginInstalled: (v) => `Plugin installé : ${v}`, noSettingsMatch: (v) => `Aucun paramètre ne correspond à ${v}`,
        nothingOnPort: (p) => `Rien ne s'exécute sur le port ${p}`, confirmReq: (v) => `Confirmation requise : ${v}`,
        questionOf: (a, b) => `Question ${a} sur ${b}`, itemsSelected: (n) => `${n} élément(s) sélectionné(s)`,
        subagents: (n) => `(${n} sous-agent(s))`, managedBy: (v) => `Géré par ${v}`,
        browserNum: (n) => `Navigateur ${n}`, videoNum: (n) => `Vidéo ${n}`, topic: (v) => `Sujet : ${v}`
    },
    uk: {
        d: 'дн', h: 'год', m: 'хв', s: 'сек', w: 'тиж', mo: 'міс', y: 'р.',
        justNow: 'щойно', yesterday: 'вчора', today: 'сьогодні', ago: (v) => `${v} тому`,
        left: (p) => `Залишилось ${p}%`, resetsIn: (t) => `Скидання через ${t}`,
        weeklyLimit: 'Тижневий ліміт', weeklyResets: (t) => `Тижневий ліміт, скидання через ${t}`,
        fiveHourLimit: '5-годинний ліміт',
        usedWeekly: (t) => `Ви використали частину тижневого ліміту; він повністю оновиться через ${t}.`,
        usedFiveHour: (t) => `Ви використали частину 5-годинного ліміту; він повністю оновиться через ${t}.`,
        hitWeekly: (t) => `Ви вичерпали тижневий ліміт; він оновиться через ${t}.`,
        sendFeedbackAs: (e) => `Надіслати відгук від імені ${e}`,
        updatedAt: (t) => `Оновлено ${t}`,
        thoughtFor: (t) => `Міркував ${t}`, workedFor: (t) => `Працював ${t}`,
        showEarlier: (n) => `Показати попередні кроки (${n})`, viewMore: (n) => `Показати ще ${n}`,
        leavingOn: (m, d) => `Буде прибрано ${d} ${m}.`,
        useBetter: (mdl) => `Використовуйте ${mdl} для кращої якості та меншої витрати квоти.`,
        quotaReached: (mdl) => `Ваш ліміт для ${mdl} вичерпано. Перемкніться на іншу модель, щоб продовжити.`,
        quotaResetOn: (mdl, dt) => `Ваш ліміт для ${mdl} оновиться ${dt}. Перемкніться на іншу модель, щоб продовжити.`,
        baselineRefresh: (dt) => `Базова квота вашого тарифу оновиться ${dt}.`,
        effort: { low: 'Низький', medium: 'Середній', high: 'Високий', 'extra high': 'Екстра', extra: 'Екстра', max: 'Макс.', minimal: 'Мінімальний' },
        files: (n) => `${n} файлів`, comments: (n) => `${n} коментарів`, pinned: (n) => `${n} закріплено`,
        stepOf: (a, b) => `Крок ${a} з ${b}`, turnOf: (a, b) => `${a} з ${b}`,
        usedPct: (p) => `Використано ${p}%`, version: (v) => `Версія ${v}`, mode: (v) => `Режим: ${v}`,
        authAs: (v) => `Авторизовано як ${v}`, pluginsEnv: (v, off) => `Середовище плагінів: ${v}${off ? ' (Офлайн)' : ''}`,
        pluginInstalled: (v) => `Плагін встановлено: ${v}`, noSettingsMatch: (v) => `Немає налаштувань для ${v}`,
        nothingOnPort: (p) => `На порту ${p} нічого не запущено`, confirmReq: (v) => `Потрібне підтвердження: ${v}`,
        questionOf: (a, b) => `Питання ${a} з ${b}`, itemsSelected: (n) => `Вибрано: ${n}`,
        subagents: (n) => `(${n} субагент.)`, managedBy: (v) => `Керується ${v}`,
        browserNum: (n) => `Браузер ${n}`, videoNum: (n) => `Відео ${n}`, topic: (v) => `Тема: ${v}`
    },
    tr: {
        d: 'g', h: 'sa', m: 'dk', s: 'sn', w: 'hf', mo: 'ay', y: 'yıl',
        justNow: 'az önce', yesterday: 'dün', today: 'bugün', ago: (v) => `${v} önce`,
        left: (p) => `%${p} kaldı`, resetsIn: (t) => `${t} içinde sıfırlanır`,
        weeklyLimit: 'Haftalık limit', weeklyResets: (t) => `Haftalık limit, ${t} içinde sıfırlanır`,
        fiveHourLimit: '5 saatlik limit',
        usedWeekly: (t) => `Haftalık limitinizin bir kısmını kullandınız; ${t} içinde tamamen yenilenecek.`,
        usedFiveHour: (t) => `5 saatlik limitinizin bir kısmını kullandınız; ${t} içinde tamamen yenilenecek.`,
        hitWeekly: (t) => `Haftalık limitinize ulaştınız; ${t} içinde yenilenecek.`,
        sendFeedbackAs: (e) => `${e} olarak geri bildirim gönder`,
        updatedAt: (t) => `${t} güncellendi`,
        thoughtFor: (t) => `${t} düşündü`, workedFor: (t) => `${t} çalıştı`,
        showEarlier: (n) => `Önceki ${n} adımı göster`, viewMore: (n) => `${n} tane daha göster`,
        leavingOn: (m, d) => `${m} ${d} tarihinde kaldırılacak.`,
        useBetter: (mdl) => `Daha az kota ile daha iyi kalite için ${mdl} kullanın.`,
        quotaReached: (mdl) => `${mdl} kotanıza ulaşıldı. Devam etmek için başka bir modele geçin.`,
        quotaResetOn: (mdl, dt) => `${mdl} kotanız ${dt} tarihinde sıfırlanacak. Devam etmek için başka bir modele geçin.`,
        baselineRefresh: (dt) => `Planınızın temel kotası ${dt} tarihinde yenilenecek.`,
        effort: { low: 'Düşük', medium: 'Orta', high: 'Yüksek', 'extra high': 'Çok Yüksek', extra: 'Ekstra', max: 'Maks.', minimal: 'Minimal' },
        files: (n) => `${n} dosya`, comments: (n) => `${n} yorum`, pinned: (n) => `${n} sabitlendi`,
        stepOf: (a, b) => `Adım ${a} / ${b}`, turnOf: (a, b) => `${a} / ${b}`,
        usedPct: (p) => `%${p} kullanıldı`, version: (v) => `Sürüm ${v}`, mode: (v) => `Mod: ${v}`,
        authAs: (v) => `${v} olarak oturum açıldı`, pluginsEnv: (v, off) => `Eklenti ortamı: ${v}${off ? ' (Çevrimdışı)' : ''}`,
        pluginInstalled: (v) => `Eklenti yüklendi: ${v}`, noSettingsMatch: (v) => `${v} ile eşleşen ayar yok`,
        nothingOnPort: (p) => `${p} bağlantı noktasında çalışan bir şey yok`, confirmReq: (v) => `Onay gerekiyor: ${v}`,
        questionOf: (a, b) => `Soru ${a} / ${b}`, itemsSelected: (n) => `${n} öğe seçildi`,
        subagents: (n) => `(${n} alt ajan)`, managedBy: (v) => `${v} tarafından yönetiliyor`,
        browserNum: (n) => `Tarayıcı ${n}`, videoNum: (n) => `Video ${n}`, topic: (v) => `Konu: ${v}`
    }
};

function formatGenericDuration(pack, raw) {
    return raw
        .replace(/,\s*/g, ' ')
        .replace(/(\d+)\s*(?:days?|d)\b/gi, `$1 ${pack.d}`)
        .replace(/(\d+)\s*(?:hours?|hrs?|h)\b/gi, `$1 ${pack.h}`)
        .replace(/(\d+)\s*(?:minutes?|mins?|m)\b/gi, `$1 ${pack.m}`)
        .replace(/(\d+)\s*(?:seconds?|secs?|s)\b/gi, `$1 ${pack.s}`)
        .replace(/(\d+)\s*(?:weeks?|wks?|w)\b/gi, `$1 ${pack.w}`)
        .replace(/(\d+)\s*(?:months?|mos?)\b/gi, `$1 ${pack.mo}`)
        .replace(/(\d+)\s*(?:years?|yrs?|y)\b/gi, `$1 ${pack.y}`)
        .replace(/\s+/g, ' ')
        .replace(/\.$/, '')
        .trim();
}

function translateDynamicGeneric(langCode, norm) {
    const pack = GENERIC_DYN_PACKS[langCode];
    if (!pack || !norm) return null;
    const low = norm.toLowerCase();

    if (low === 'just now' || low === 'now') return pack.justNow;
    if (low === 'yesterday') return pack.yesterday;
    if (low === 'today') return pack.today;
    if (low === 'weekly limit') return pack.weeklyLimit;
    if (low === '5-hour limit' || low === '5 hour limit') return pack.fiveHourLimit;

    let m;
    if ((m = norm.match(/^(\d+(?:\.\d+)?)%\s+left$/i))) {
        return pack.left(m[1]);
    }
    if ((m = norm.match(/^You have used some of your weekly limit,?\s+it will fully refresh in\s+(.+?)\.?$/i))) {
        return pack.usedWeekly(formatGenericDuration(pack, m[1]));
    }
    if ((m = norm.match(/^You have used some of your 5-hour limit,?\s+it will fully refresh in\s+(.+?)\.?$/i))) {
        return pack.usedFiveHour(formatGenericDuration(pack, m[1]));
    }
    if ((m = norm.match(/^You have hit your weekly limit.*?(?:fully\s+)?refresh(?:es)?\s+in\s+(.+?)(?:\.\s*If on.*)?\.?$/i))) {
        return pack.hitWeekly(formatGenericDuration(pack, m[1]));
    }
    if ((m = norm.match(/^Send feedback as\s+(.+)$/i))) {
        return pack.sendFeedbackAs(m[1].trim());
    }
    if ((m = norm.match(/^Updated\s+(\d+\s*(?:s|sec|secs|seconds?|m|min|mins|minutes?|h|hr|hrs|hours?|d|days?|w|wk|wks|weeks?)\s+ago|just now|yesterday|today)$/i))) {
        const rel = translateDynamicGeneric(langCode, m[1]) || m[1];
        return pack.updatedAt(rel);
    }
    if ((m = norm.match(/^Weekly limit,?\s+resets in\s+(.+)$/i))) {
        return pack.weeklyResets(formatGenericDuration(pack, m[1]));
    }
    if ((m = norm.match(/^Resets in\s+(.+)$/i))) {
        return pack.resetsIn(formatGenericDuration(pack, m[1]));
    }
    if ((m = norm.match(/^Thought for\s+(.+)$/i))) {
        return pack.thoughtFor(formatGenericDuration(pack, m[1]));
    }
    if ((m = norm.match(/^Worked for\s+(.+)$/i))) {
        return pack.workedFor(formatGenericDuration(pack, m[1]));
    }
    if ((m = norm.match(/^Show\s+(\d+)\s+earlier\s+steps?$/i))) {
        return pack.showEarlier(m[1]);
    }
    if ((m = norm.match(/^(?:View|Show)\s+(\d+)\s+more(?:\.{3}|…)?$/i))) {
        return pack.viewMore(m[1]);
    }
    if ((m = norm.match(/^Use\s+(.+?)\s+for better quality with lower quota usage\.?(?:\s+Leaving on\s+([A-Za-z]+)\s+(\d+)(?:,\s*(\d{4}))?\.?)?$/i))) {
        const part1 = pack.useBetter(m[1].trim());
        return m[2] ? `${part1} ${pack.leavingOn(m[2], m[3])}` : part1;
    }
    if ((m = norm.match(/^Leaving on\s+([A-Za-z]+)\s+(\d+)(?:,\s*\d{4})?\.?$/i))) {
        return pack.leavingOn(m[1], m[2]);
    }
    if ((m = norm.match(/^Your quota for\s+(.+?)\s+has been reached\.\s*Switch to another available model to continue\.?$/i))) {
        return pack.quotaReached(m[1].trim());
    }
    if ((m = norm.match(/^Your quota for\s+(.+?)\s+will reset on\s+(.+?)\.\s*Switch to another available model to continue\.?$/i))) {
        return pack.quotaResetOn(m[1].trim(), m[2].trim());
    }
    if ((m = norm.match(/^Your plan['’]s baseline quota will refresh on\s+(.+?)\.?$/i))) {
        return pack.baselineRefresh(m[1].trim());
    }
    if ((m = norm.match(/^((?:Gemini|Claude)\s+[^\n()]+?)\s+(Extra\s+High|Low|Medium|High|Extra|Max|Minimal)$/i))) {
        const effKey = m[2].toLowerCase().replace(/\s+/g, ' ');
        return `${m[1].trim()} ${pack.effort[effKey] || m[2]}`;
    }
    if ((m = norm.match(/^(\d+\s*(?:s|sec|secs|seconds?|m|min|mins|minutes?|h|hr|hrs|hours?|d|days?|w|wk|wks|weeks?|mo|mos|months?|y|yr|yrs|years?))\s+ago$/i))) {
        return pack.ago(formatGenericDuration(pack, m[1]));
    }
    if ((m = norm.match(/^(\d+)\s+files?$/i))) return pack.files(m[1]);
    if ((m = norm.match(/^(\d+)\s+comments?$/i))) return pack.comments(m[1]);
    if ((m = norm.match(/^(\d+)\s+pinned(?:\s+conversations?)?$/i))) return pack.pinned(m[1]);
    if ((m = norm.match(/^Step\s+(\d+)\s+of\s+(\d+)$/i))) return pack.stepOf(m[1], m[2]);
    if ((m = norm.match(/^(\d+)\s+of\s+(\d+)$/i))) return pack.turnOf(m[1], m[2]);
    if ((m = norm.match(/^(\d+(?:\.\d+)?)%\s+used$/i))) return pack.usedPct(m[1]);
    if ((m = norm.match(/^Version\s+([0-9][^\s]*)$/i))) return pack.version(m[1]);
    if ((m = norm.match(/^Mode:\s+(.+)$/i))) return pack.mode(m[1].trim());
    if ((m = norm.match(/^Authenticated as\s+(.+)$/i))) return pack.authAs(m[1].trim());
    if ((m = norm.match(/^Plugins environment:\s+(.+?)(\s*\(Offline\))?$/i))) return pack.pluginsEnv(m[1].trim(), !!m[2]);
    if ((m = norm.match(/^Plugin installed:\s+(.+)$/i))) return pack.pluginInstalled(m[1].trim());
    if ((m = norm.match(/^No settings match\s+(.+)$/i))) return pack.noSettingsMatch(m[1].trim());
    if ((m = norm.match(/^Nothing is running on port\s+(\d+)$/i))) return pack.nothingOnPort(m[1]);
    if ((m = norm.match(/^Confirmation required:\s+(.+)$/i))) return pack.confirmReq(m[1].trim());
    if ((m = norm.match(/^Question\s+(\d+)\s+of\s+(\d+)$/i))) return pack.questionOf(m[1], m[2]);
    if ((m = norm.match(/^(\d+)\s+items?\s+selected$/i))) return pack.itemsSelected(m[1]);
    if ((m = norm.match(/^\((\d+)\s+subagents?\)$/i))) return pack.subagents(m[1]);
    if ((m = norm.match(/^Managed by\s+(.+)$/i))) return pack.managedBy(m[1].trim());
    if ((m = norm.match(/^Browser\s+(\d+)$/i))) return pack.browserNum(m[1]);
    if ((m = norm.match(/^Video\s+(\d+)$/i))) return pack.videoNum(m[1]);
    if ((m = norm.match(/^Topic:\s+(.+)$/i))) return pack.topic(m[1].trim());

    return null;
}

// ---------------------------------------------------------------------------
// Localized UI Strings for AntiGravity Features (Toolkit) own controls (12 locales)
// ---------------------------------------------------------------------------
const TOOLKIT_I18N = {
    en: {
        langMenuTitle: 'Interface Language',
        langAutoOs: 'OS auto',
        domTranslationToggle: 'Translate IDE UI',
        ctxTitle: "Chat Memory",
        ctxLoading: 'Updating chat context…',
        ctxCopyCompact: 'Copy /compact',
        ctxCopied: 'Copied /compact!',
        starTitle: "Enjoying AntiGravity Features?",
        starBody: "This toolkit is 100% free & open source. If it saves you time, a Star on GitHub helps others discover it!",
        starCta: "Star on GitHub",
        starAlready: "Already starred",
        starThanks: "Thank you for your support!",
        searchChatsBtn: "Search chats",
        hideUpgrade: "Hide Upgrade banner",
        btnUpgradePlan: "Google AI Plan / Upgrade",
        ctxAlertTitle: 'Chat context at {pct}%',
        ctxAlertBody: '{used} / {limit} tokens used. Auto-compaction will trigger soon — you can wrap up or run /compact.',
        ctxDismiss: 'Dismiss',
        promptNav: 'Chat message bookmarks',
        quotaTitle: 'Model Quotas',
        quota5h: '5-hour limit',
        quota7d: 'Weekly limit',
        quotaLoading: 'Loading quotas…',
        quotaUnavailable: 'Unavailable (check agy CLI sign-in)',
        quotaReset: 'Resets in {time}',
        quotaFull: 'Full · countdown not started',
        quotaUpdated: 'Updated {time}',
        quotaJustNow: 'just now',
        quotaRefresh: 'Refresh quotas',
        quotaSecAgo: '{n}s ago',
        quotaMinAgo: '{n}m ago',
        quotaHrAgo: '{n}h ago',
        quotaDayHours: '{d}d {h}h',
        quotaHourMin: '{h}h {m}m',
        quotaMin: '{m}m',
        quotaLtMin: '<1m',
        navBookmarks: 'Bookmarks',
        navNoBookmarks: 'No bookmarks yet — hover any message or AI reply in the chat and click the bookmark icon.',
        navBmAdd: 'Bookmark message',
        navBmRemove: 'Remove bookmark',
        navBmEditNote: 'Add / edit label',
        navBmNotePlaceholder: 'Optional label (Enter to save)…',
        navBmSave: 'Save',
        navRoleUser: 'You',
        navRoleAgent: 'AI',
        updAvailable: 'Update available v{ver}',
    },
    ru: {
        langMenuTitle: 'Язык интерфейса',
        langAutoOs: 'язык ОС',
        domTranslationToggle: 'Перевод интерфейса IDE',
        ctxTitle: "Память чата",
        ctxLoading: 'Обновление данных чата…',
        ctxCopyCompact: 'Скопировать /compact',
        ctxCopied: '/compact скопирован!',
        starTitle: "Нравится AntiGravity Features?",
        starBody: "Тулкит полностью бесплатный и с открытым кодом. Если он экономит вам время — поддержите проект звёздочкой на GitHub!",
        starCta: "Поставить звезду",
        starAlready: "Уже поставил",
        starThanks: "Спасибо за поддержку!",
        searchChatsBtn: "Поиск по чатам",
        hideUpgrade: "Скрыть баннер Upgrade",
        btnUpgradePlan: "Тариф Google AI / Upgrade",
        ctxAlertTitle: 'Контекст чата заполнен на {pct}%',
        ctxAlertBody: 'Использовано {used} из {limit} токенов. Скоро сработает авто-сжатие истории — можно завершить этап или вызвать /compact.',
        ctxDismiss: 'Понятно',
        promptNav: 'Закладки сообщений в чате',
        quotaTitle: 'Квоты моделей',
        quota5h: '5-часовой лимит',
        quota7d: 'Недельный лимит',
        quotaLoading: 'Загрузка квот…',
        quotaUnavailable: 'Недоступно (проверьте вход в agy CLI)',
        quotaReset: 'Сброс через {time}',
        quotaFull: 'Полный · отсчёт ещё не начат',
        quotaUpdated: 'Обновлено {time}',
        quotaJustNow: 'только что',
        quotaRefresh: 'Обновить квоты',
        quotaSecAgo: '{n} сек назад',
        quotaMinAgo: '{n} мин назад',
        quotaHrAgo: '{n} ч назад',
        quotaDayHours: '{d}д {h}ч',
        quotaHourMin: '{h}ч {m}м',
        quotaMin: '{m}м',
        quotaLtMin: '<1м',
        navBookmarks: 'Закладки',
        navNoBookmarks: 'Закладок пока нет — наведите на любое сообщение или ответ в чате и нажмите флажок справа.',
        navBmAdd: 'Добавить в закладки',
        navBmRemove: 'Убрать из закладок',
        navBmEditNote: 'Добавить или изменить подпись',
        navBmNotePlaceholder: 'Подпись к закладке (необязательно)…',
        navBmSave: 'Сохранить',
        navRoleUser: 'Вы',
        navRoleAgent: 'ИИ',
        updAvailable: 'Доступно обновление v{ver}',
    },
    'zh-CN': {
        langMenuTitle: '界面语言',
        langAutoOs: '跟随系统',
        domTranslationToggle: '翻译 IDE 界面',
        ctxTitle: '当前对话上下文',
        ctxLoading: '正在加载对话上下文…',
        ctxCopyCompact: '复制 /compact',
        ctxCopied: '已复制 /compact!',
        starTitle: "喜欢 AntiGravity Features 吗？",
        starBody: "本工具箱 100% 免费开源。如果它为你节省了时间，欢迎在 GitHub 点一颗 Star 支持项目！",
        starCta: "去 GitHub 点 Star",
        starAlready: "已经点过了",
        starThanks: "感谢你的支持！",
        searchChatsBtn: "搜索对话",
        hideUpgrade: "隐藏升级横幅",
        btnUpgradePlan: "Google AI 套餐 / 升级",
        ctxAlertTitle: '对话上下文已达 {pct}%',
        ctxAlertBody: '已使用 {used} / {limit} tokens，即将触发自动压缩。可提前总结或运行 /compact。',
        ctxDismiss: '知道了',
        promptNav: '对话消息书签',
        navBookmarks: '书签',
        navNoBookmarks: '暂无书签 — 将鼠标悬停在聊天中的任意消息或回复上，点击右侧书签图标即可添加。',
        navBmAdd: '添加书签',
        navBmRemove: '移除书签',
        navBmEditNote: '添加或编辑备注',
        navBmNotePlaceholder: '可选备注（回车保存）…',
        navBmSave: '保存',
        navRoleUser: '我',
        navRoleAgent: 'AI',
        updAvailable: '发现新版本 v{ver}',
    },
    'zh-TW': {
        langMenuTitle: '介面語言',
        langAutoOs: '跟隨系統',
        domTranslationToggle: '翻譯 IDE 介面',
        ctxTitle: '目前對話上下文',
        ctxLoading: '正在載入對話上下文…',
        ctxCopyCompact: '複製 /compact',
        ctxCopied: '已複製 /compact!',
        starTitle: "喜歡 AntiGravity Features 嗎？",
        starBody: "本工具包 100% 免費開源。如果它為你節省了時間，歡迎到 GitHub 點一顆 Star 支持專案！",
        starCta: "前往 GitHub 給 Star",
        starAlready: "已經給過了",
        starThanks: "感謝你的支持！",
        searchChatsBtn: "搜尋對話",
        hideUpgrade: "隱藏升級橫幅",
        btnUpgradePlan: "Google AI 方案 / 升級",
        ctxAlertTitle: '對話上下文已達 {pct}%',
        ctxAlertBody: '已使用 {used} / {limit} tokens，即將觸發自動壓縮。可提前整理或執行 /compact。',
        ctxDismiss: '知道了',
        promptNav: '對話訊息書籤',
        navBookmarks: '書籤',
        navNoBookmarks: '尚無書籤 — 將游標移至對話中的任意訊息或回覆上，點擊右側書籤圖示即可加入。',
        navBmAdd: '加入書籤',
        navBmRemove: '移除書籤',
        navBmEditNote: '新增或編輯備註',
        navBmNotePlaceholder: '選填備註（按 Enter 儲存）…',
        navBmSave: '儲存',
        navRoleUser: '我',
        navRoleAgent: 'AI',
        updAvailable: '有可用更新 v{ver}',
    },
    es: {
        langMenuTitle: 'Idioma de la interfaz',
        langAutoOs: 'auto SO',
        domTranslationToggle: 'Traducir interfaz IDE',
        ctxTitle: 'Contexto del chat actual',
        ctxLoading: 'Actualizando contexto…',
        ctxCopyCompact: 'Copiar /compact',
        ctxCopied: '¡/compact copiado!',
        starTitle: "¿Te resulta útil AntiGravity Features?",
        starBody: "Este toolkit es 100% gratuito y open source. Si te ahorra tiempo, ¡una estrella en GitHub ayuda mucho al proyecto!",
        starCta: "Dar estrella en GitHub",
        starAlready: "Ya la di",
        starThanks: "¡Gracias por tu apoyo!",
        searchChatsBtn: "Buscar chats",
        hideUpgrade: "Ocultar banner Upgrade",
        btnUpgradePlan: "Plan Google AI / Upgrade",
        ctxAlertTitle: 'Contexto del chat al {pct}%',
        ctxAlertBody: '{used} / {limit} tokens usados. Pronto se compactará el historial — puedes ejecutar /compact.',
        ctxDismiss: 'Entendido',
        promptNav: 'Marcadores de mensajes',
        navBookmarks: 'Marcadores',
        navNoBookmarks: 'Sin marcadores aún — pasa el cursor sobre cualquier mensaje o respuesta y pulsa el marcador.',
        navBmAdd: 'Guardar marcador',
        navBmRemove: 'Quitar marcador',
        navBmEditNote: 'Añadir / editar etiqueta',
        navBmNotePlaceholder: 'Etiqueta opcional (Enter para guardar)…',
        navBmSave: 'Guardar',
        navRoleUser: 'Tú',
        navRoleAgent: 'IA',
        updAvailable: 'Actualización disponible v{ver}',
    },
    'pt-BR': {
        langMenuTitle: 'Idioma da interface',
        langAutoOs: 'auto SO',
        domTranslationToggle: 'Traduzir interface IDE',
        ctxTitle: 'Contexto do chat atual',
        ctxLoading: 'Atualizando contexto…',
        ctxCopyCompact: 'Copiar /compact',
        ctxCopied: '/compact copiado!',
        starTitle: "Gostando do AntiGravity Features?",
        starBody: "Este toolkit é 100% gratuito e open source. Se está economizando seu tempo, uma estrela no GitHub ajuda muito o projeto!",
        starCta: "Dar estrela no GitHub",
        starAlready: "Já dei estrela",
        starThanks: "Obrigado pelo apoio!",
        searchChatsBtn: "Buscar chats",
        hideUpgrade: "Ocultar banner Upgrade",
        btnUpgradePlan: "Plano Google AI / Upgrade",
        ctxAlertTitle: 'Contexto do chat em {pct}%',
        ctxAlertBody: '{used} / {limit} tokens usados. A compactação automática acontecerá em breve — use /compact.',
        ctxDismiss: 'Entendi',
        promptNav: 'Favoritos de mensagens',
        navBookmarks: 'Favoritos',
        navNoBookmarks: 'Sem favoritos ainda — passe o mouse sobre qualquer mensagem ou resposta e clique no marcador.',
        navBmAdd: 'Salvar marcador',
        navBmRemove: 'Remover marcador',
        navBmEditNote: 'Adicionar / editar rótulo',
        navBmNotePlaceholder: 'Rótulo opcional (Enter para salvar)…',
        navBmSave: 'Salvar',
        navRoleUser: 'Você',
        navRoleAgent: 'IA',
        updAvailable: 'Atualização disponível v{ver}',
    },
    ja: {
        langMenuTitle: '表示言語',
        langAutoOs: 'OS自動',
        domTranslationToggle: 'IDE UIを翻訳',
        ctxTitle: '現在のチャットコンテキスト',
        ctxLoading: 'コンテキストを読み込み中…',
        ctxCopyCompact: '/compact をコピー',
        ctxCopied: '/compact をコピーしました',
        starTitle: "AntiGravity Features はお役に立っていますか？",
        starBody: "完全無料・オープンソースのツールキットです。時短に役立っていれば、GitHub で Star をいただけると励みになります！",
        starCta: "GitHub で Star する",
        starAlready: "すでに Star 済み",
        starThanks: "応援ありがとうございます！",
        searchChatsBtn: "チャット検索",
        hideUpgrade: "アップグレード表示を隠す",
        btnUpgradePlan: "Google AI プラン / アップグレード",
        ctxAlertTitle: 'コンテキスト使用率 {pct}%',
        ctxAlertBody: '{used} / {limit} トークン使用中。まもなく自動圧縮されます。/compact の実行をおすすめします。',
        ctxDismiss: '閉じる',
        promptNav: 'チャットメッセージのブックマーク',
        navBookmarks: 'ブックマーク',
        navNoBookmarks: 'ブックマークはまだありません — チャットのメッセージや回答にカーソルを合わせて右のしおりを押してください。',
        navBmAdd: 'ブックマークに追加',
        navBmRemove: 'ブックマークを解除',
        navBmEditNote: 'メモを追加・編集',
        navBmNotePlaceholder: '任意のメモ（Enterで保存）…',
        navBmSave: '保存',
        navRoleUser: 'あなた',
        navRoleAgent: 'AI',
        updAvailable: 'アップデートあり v{ver}',
    },
    ko: {
        langMenuTitle: '인터페이스 언어',
        langAutoOs: 'OS 자동',
        domTranslationToggle: 'IDE UI 번역',
        ctxTitle: '현재 채팅 컨텍스트',
        ctxLoading: '컨텍스트 불러오는 중…',
        ctxCopyCompact: '/compact 복사',
        ctxCopied: '/compact 복사됨!',
        starTitle: "AntiGravity Features가 도움이 되셨나요?",
        starBody: "100% 무료 오픈소스 툴킷입니다. 시간을 아껴 주었다면 GitHub에 Star를 눌러 응원해 주세요!",
        starCta: "GitHub에 Star 누르기",
        starAlready: "이미 눌렀어요",
        starThanks: "응원해 주셔서 감사합니다!",
        searchChatsBtn: "채팅 검색",
        hideUpgrade: "업그레이드 배너 숨기기",
        btnUpgradePlan: "Google AI 요금제 / 업그레이드",
        ctxAlertTitle: '채팅 컨텍스트 {pct}% 도달',
        ctxAlertBody: '{used} / {limit} 토큰 사용 중. 곧 자동 압축이 실행됩니다 — /compact 를 실행할 수 있습니다.',
        ctxDismiss: '닫기',
        promptNav: '채팅 메시지 북마크',
        navBookmarks: '북마크',
        navNoBookmarks: '아직 북마크가 없습니다 — 채팅 메시지나 AI 답변 위에 마우스를 올리고 오른쪽 북마크 아이콘을 누르세요.',
        navBmAdd: '북마크 추가',
        navBmRemove: '북마크 제거',
        navBmEditNote: '메모 추가 / 편집',
        navBmNotePlaceholder: '선택 메모 (Enter로 저장)…',
        navBmSave: '저장',
        navRoleUser: '나',
        navRoleAgent: 'AI',
        updAvailable: '업데이트 가능 v{ver}',
    },
    de: {
        langMenuTitle: 'Oberflächensprache',
        langAutoOs: 'OS auto',
        domTranslationToggle: 'IDE-UI übersetzen',
        ctxTitle: 'Aktueller Chat-Kontext',
        ctxLoading: 'Kontext wird aktualisiert…',
        ctxCopyCompact: '/compact kopieren',
        ctxCopied: '/compact kopiert!',
        starTitle: "Gefällt dir AntiGravity Features?",
        starBody: "Dieses Toolkit ist 100% kostenlos & Open Source. Wenn es dir Zeit spart, hilft ein Stern auf GitHub dem Projekt enorm!",
        starCta: "Auf GitHub bewerten",
        starAlready: "Schon vergeben",
        starThanks: "Vielen Dank für deine Unterstützung!",
        searchChatsBtn: "Chats durchsuchen",
        hideUpgrade: "Upgrade-Banner ausblenden",
        btnUpgradePlan: "Google AI Tarif / Upgrade",
        ctxAlertTitle: 'Chat-Kontext bei {pct}%',
        ctxAlertBody: '{used} / {limit} Tokens belegt. Bald erfolgt automatische Komprimierung — /compact empfohlen.',
        ctxDismiss: 'OK',
        promptNav: 'Chat-Lesezeichen',
        navBookmarks: 'Lesezeichen',
        navNoBookmarks: 'Noch keine Lesezeichen — fahre über eine Nachricht oder Antwort im Chat und klicke rechts auf das Lesezeichen.',
        navBmAdd: 'Lesezeichen setzen',
        navBmRemove: 'Lesezeichen entfernen',
        navBmEditNote: 'Notiz hinzufügen / bearbeiten',
        navBmNotePlaceholder: 'Optionale Notiz (Enter zum Speichern)…',
        navBmSave: 'Speichern',
        navRoleUser: 'Du',
        navRoleAgent: 'KI',
        updAvailable: 'Update verfügbar v{ver}',
    },
    fr: {
        langMenuTitle: "Langue de l'interface",
        langAutoOs: 'auto OS',
        domTranslationToggle: "Traduire l'UI IDE",
        ctxTitle: 'Contexte du chat actuel',
        ctxLoading: 'Mise à jour du contexte…',
        ctxCopyCompact: 'Copier /compact',
        ctxCopied: '/compact copié !',
        starTitle: "Vous aimez AntiGravity Features ?",
        starBody: "Ce toolkit est 100% gratuit et open source. S'il vous fait gagner du temps, une étoile sur GitHub aide beaucoup le projet !",
        starCta: "Mettre une étoile",
        starAlready: "Déjà fait",
        starThanks: "Merci pour votre soutien !",
        searchChatsBtn: "Rechercher dans les chats",
        hideUpgrade: "Masquer la bannière Upgrade",
        btnUpgradePlan: "Forfait Google AI / Upgrade",
        ctxAlertTitle: 'Contexte du chat à {pct}%',
        ctxAlertBody: '{used} / {limit} tokens utilisés. Compression automatique imminente — utilisez /compact.',
        ctxDismiss: 'Fermer',
        promptNav: 'Signets des messages du chat',
        navBookmarks: 'Signets',
        navNoBookmarks: 'Aucun signet — survolez un message ou une réponse dans le chat et cliquez sur le marque-page à droite.',
        navBmAdd: 'Ajouter aux signets',
        navBmRemove: 'Retirer des signets',
        navBmEditNote: 'Ajouter / modifier un libellé',
        navBmNotePlaceholder: 'Libellé facultatif (Entrée pour enregistrer)…',
        navBmSave: 'Enregistrer',
        navRoleUser: 'Vous',
        navRoleAgent: 'IA',
        updAvailable: 'Mise à jour disponible v{ver}',
    },
    uk: {
        langMenuTitle: 'Мова інтерфейсу',
        langAutoOs: 'мова ОС',
        domTranslationToggle: 'Переклад інтерфейсу IDE',
        ctxTitle: "Памʼять чату",
        ctxLoading: 'Оновлення даних чату…',
        ctxCopyCompact: 'Скопіювати /compact',
        ctxCopied: '/compact скопійовано!',
        starTitle: "Подобається AntiGravity Features?",
        starBody: "Тулкіт повністю безкоштовний і з відкритим кодом. Якщо він економить ваш час — підтримайте проєкт зірочкою на GitHub!",
        starCta: "Поставити зірку",
        starAlready: "Вже поставив",
        starThanks: "Дякуємо за підтримку!",
        searchChatsBtn: "Пошук по чатах",
        hideUpgrade: "Сховати банер Upgrade",
        btnUpgradePlan: "Тариф Google AI / Upgrade",
        ctxAlertTitle: 'Контекст чату заповнено на {pct}%',
        ctxAlertBody: 'Використано {used} з {limit} токенів. Незабаром спрацює авто-стиснення — можна виконати /compact.',
        ctxDismiss: 'Зрозуміло',
        promptNav: 'Закладки повідомлень у чаті',
        navBookmarks: 'Закладки',
        navNoBookmarks: 'Закладок поки немає — наведіть на будь-яке повідомлення чи відповідь у чаті та натисніть прапорець праворуч.',
        navBmAdd: 'Додати до закладок',
        navBmRemove: 'Прибрати із закладок',
        navBmEditNote: 'Додати або змінити підпис',
        navBmNotePlaceholder: 'Підпис до закладки (необов\'язково)…',
        navBmSave: 'Зберегти',
        navRoleUser: 'Ви',
        navRoleAgent: 'ШІ',
        updAvailable: 'Доступне оновлення v{ver}',
    },
    tr: {
        langMenuTitle: 'Arayüz Dili',
        langAutoOs: 'OS oto',
        domTranslationToggle: 'IDE arayüzünü çevir',
        ctxTitle: 'Mevcut Sohbet Bağlamı',
        ctxLoading: 'Bağlam güncelleniyor…',
        ctxCopyCompact: '/compact kopyala',
        ctxCopied: '/compact kopyalandı!',
        starTitle: "AntiGravity Features işinize yarıyor mu?",
        starBody: "Bu araç seti %100 ücretsiz ve açık kaynaklıdır. Size zaman kazandırıyorsa GitHub'da bir yıldız vererek destek olabilirsiniz!",
        starCta: "GitHub'da Yıldız Ver",
        starAlready: "Zaten verdim",
        starThanks: "Desteğiniz için teşekkürler!",
        searchChatsBtn: "Sohbetlerde ara",
        hideUpgrade: "Upgrade bannerını gizle",
        btnUpgradePlan: "Google AI Planı / Upgrade",
        ctxAlertTitle: 'Sohbet bağlamı %{pct} dolu',
        ctxAlertBody: '{used} / {limit} token kullanıldı. Yakında otomatik sıkıştırma çalışacak — /compact kullanabilirsiniz.',
        ctxDismiss: 'Tamam',
        promptNav: 'Sohbet mesajı yer imleri',
        navBookmarks: 'Yer İmleri',
        navNoBookmarks: 'Henüz yer imi yok — sohbetteki herhangi bir mesajın veya yanıtın üzerine gelip sağdaki yer imi simgesine tıklayın.',
        navBmAdd: 'Yer imi ekle',
        navBmRemove: 'Yer imini kaldır',
        navBmEditNote: 'Etiket ekle / düzenle',
        navBmNotePlaceholder: 'İsteğe bağlı etiket (Kaydetmek için Enter)…',
        navBmSave: 'Kaydet',
        navRoleUser: 'Sen',
        navRoleAgent: 'YZ',
        updAvailable: 'Yeni sürüm mevcut v{ver}',
    }
};

// The native controls can mount before CrossMem. Retain their translated
// boot labels and prefer the shared dictionary once the panel is available.
const SHARED_TOOLKIT_KEYS = { ctxTitle: 'cmCtxTitle', ctxLoading: 'cmCtxLoading',
    ctxAlertTitle: 'ctxAlertTitle', promptNav: 'chatBookmarksLbl', starCta: 'starCta',
    starAlready: 'starAlready', starThanks: 'starThanks' };
function tk(key, vars) {
    const lang = getSavedLanguage();
    const pack = TOOLKIT_I18N[lang] || TOOLKIT_I18N.en;
    const shared = window.CROSSMEM_I18N?.strings?.[lang];
    let str = shared?.[SHARED_TOOLKIT_KEYS[key]] || pack[key] || TOOLKIT_I18N.en[key] || key;
    if (vars && typeof vars === 'object') {
        for (const [k, v] of Object.entries(vars)) {
            str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v));
        }
    }
    return str;
}
