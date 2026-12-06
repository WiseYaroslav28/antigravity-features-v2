// ---------------------------------------------------------------------------
// AntiGravity Features (Toolkit) v3.0 — Modular Multi-Language Engine & OS Auto-Detect
// ---------------------------------------------------------------------------
const AGY_TOOLKIT_VERSION = '3.10.3';
const AGY_LOCALE_CACHE_REV = 5;
const AGY_TRIBUTE_URL = 'https://web.tribute.tg/d/SGR';
const AGY_GITHUB_REPO = 'WiseYaroslav28/antigravity-features-v2';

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

function getSavedLanguage() {
    try {
        if (window !== window.top && window.__antigravity_subframe_lang) {
            if (SUPPORTED_LOCALE_CODES.has(window.__antigravity_subframe_lang)) {
                return window.__antigravity_subframe_lang;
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
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem('antigravity_ui_lang', safeLang);
            localStorage.setItem('antigravity_lang', safeLang);
            if (safeLang !== 'en') {
                localStorage.setItem('antigravity_preferred_locale', safeLang);
            }
        }
        writeAgyCookie('agy_ui_lang', safeLang);
        const nativePatch = { agy_ui_lang: safeLang };
        if (safeLang !== 'en') {
            writeAgyCookie('agy_pref_locale', safeLang);
            nativePatch.agy_pref_locale = safeLang;
        }
        if (!(opts && opts.skipNativeSync)) {
            writeAgyNativeStorage(nativePatch);
        }
        window.name = 'antigravity_lang=' + safeLang;
    } catch (e) {}
    if (!skipServerSync && typeof fetch === 'function') {
        try {
            const payload = { uiLang: safeLang };
            if (safeLang !== 'en') payload.preferredLocale = safeLang;
            // Zero-preflight GET request (never blocked by Chromium Private Network Access / CORS preflight)
            fetch('http://127.0.0.1:39228/set-toolkit-settings?data=' + encodeURIComponent(JSON.stringify(payload)), {
                cache: 'no-store'
            }).catch(() => {});
        } catch (e) {}
    }
    return safeLang;
}

function isEnglishMode() {
    return getSavedLanguage() === 'en';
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
            `http://127.0.0.1:39228/locales/${encodeURIComponent(langCode)}.json?rev=${AGY_LOCALE_CACHE_REV}`,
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
        stepOf: (a, b) => `第 ${a}/${b} 步`, turnOf: (a, b) => `第 ${a}/${b} 轮`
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
        stepOf: (a, b) => `第 ${a}/${b} 步`, turnOf: (a, b) => `第 ${a}/${b} 輪`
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
        stepOf: (a, b) => `Paso ${a} de ${b}`, turnOf: (a, b) => `${a} de ${b}`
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
        stepOf: (a, b) => `Etapa ${a} de ${b}`, turnOf: (a, b) => `${a} de ${b}`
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
        stepOf: (a, b) => `ステップ ${a}/${b}`, turnOf: (a, b) => `${a}/${b}`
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
        stepOf: (a, b) => `${a}/${b} 단계`, turnOf: (a, b) => `${a}/${b}`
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
        stepOf: (a, b) => `Schritt ${a} von ${b}`, turnOf: (a, b) => `${a} von ${b}`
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
        stepOf: (a, b) => `Étape ${a} sur ${b}`, turnOf: (a, b) => `${a} sur ${b}`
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
        stepOf: (a, b) => `Крок ${a} з ${b}`, turnOf: (a, b) => `${a} з ${b}`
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
        stepOf: (a, b) => `Adım ${a} / ${b}`, turnOf: (a, b) => `${a} / ${b}`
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

    return null;
}

// ---------------------------------------------------------------------------
// Localized UI Strings for AntiGravity Features (Toolkit) own controls (12 locales)
// ---------------------------------------------------------------------------
const TOOLKIT_I18N = {
    en: {
        brand: 'AntiGravity Features (Toolkit)',
        tabToolkit: 'Toolkit',
        tabUpdates: 'Updates',
        langMenuTitle: 'Interface Language',
        langAutoOs: 'OS auto',
        langLoading: 'Loading language…',
        ctxSection: "Chat Context",
        ctxEnable: 'Monitor chat context usage',
        ctxShowMiniBar: "Topbar indicator",
        ctxAutoPopup: "Auto-alert",
        ctxThreshold: "Alert threshold",
        ctxTitle: "Chat Memory",
        ctxLoading: 'Updating chat context…',
        ctxNoChat: 'Open a chat to see live context usage',
        ctxTokens: 'Tokens',
        ctxModel: 'Model',
        ctxCacheHit: 'Cache hit',
        ctxLastOut: 'Last reply',
        ctxCopyCompact: 'Copy /compact',
        ctxCopied: 'Copied /compact!',
        ctxXray: "Context breakdown",
        ctxCached: "Cached",
        ctxFresh: "Fresh",
        ctxSegBase: "System",
        ctxSegChat: "Chat",
        ctxSegTools: "Tools",
        ctxSegMedia: "Images",
        ctxAfterCompact: "After /compact",
        ctxFreed: "-{pct}% freed",
        starTitle: "Enjoying AntiGravity Features?",
        starBody: "This toolkit is 100% free & open source. If it saves you time, a Star on GitHub helps others discover it!",
        starCta: "Star on GitHub",
        starAlready: "Already starred",
        starThanks: "Thank you for your support!",
        ctxStatusOk: "Normal",
        ctxStatusWarn: "Moderate",
        ctxStatusCrit: "Compact soon",
        ctxExpandDetails: "Expand breakdown",
        ctxCollapseDetails: "Hide details",
        ctxRestartForBreakdown: "Restart IDE to enable category breakdown",
        searchChatsBtn: "Search chats",
        searchPlaceholder: "Search this chat or all past conversations…",
        searchScopeAll: "All chats",
        searchScopeCurrent: "This chat",
        searchRoleAll: "All",
        searchRoleUser: "You",
        searchRoleAgent: "AI",
        searchSubagents: "Subagents",
        searchHintEmpty: "Type any keyword, error, or code snippet to search",
        searchNoResults: "No matches found",
        searchCurrentBadge: "This chat",
        searchShowContext: "Context",
        searchHideContext: "Hide",
        searchOpenChat: "Open",
        searchCopy: "Copy",
        searchCopied: "Copied",
        searchRestartHint: "Restart IDE once to enable instant FTS5 search",
        searchMatchesMeta: "{count} matches · {ms} ms",
        memSection: "Search & Memory",
        memSmartSearch: "Smart search (BM25+)",
        memSmartSearchHint: "Word forms, natural phrases & AI agent MCP skill",
        memGraph: "Chat relation graph",
        memGraphHint: "Links chats by shared files, symbols & projects (~3 ms)",
        searchRelatedBtn: "Links",
        searchRelatedTitle: "Related to this chat",
        searchRelatedNone: "No linked chats yet",
        searchReasonCite: "direct link",
        searchReasonFiles: "files",
        searchReasonSymbols: "code",
        searchReasonChain: "session",
        memVector: "AI semantic search",
        memVectorHint: "Finds chats by meaning & synonyms (local ONNX)",
        vecFast: "Fast · 130 MB",
        vecAccurate: "Accurate · 210 MB",
        vecNotInstalled: "Optional · 0 MB until downloaded",
        vecInstallingRt: "Installing local ONNX runtime…",
        vecDownloading: "Downloading model… {pct}%",
        vecIndexing: "Indexing chats: {done}/{total} ({pct}%)",
        vecReady: "Ready · {count} chunks",
        vecDownloadBtn: "Download & Index",
        vecSyncBtn: "Sync",
        vecRemoveBtn: "Remove model",
        searchAiBadge: "AI",
        searchHybridBadge: "Hybrid",
        searchRerankBadge: "Rerank",
        byokSection: "Gemini Decisions · BYOK",
        byokHint: "gemini-decision-1 · 10k RPD free · MCP & Rerank",
        byokOff: "OFF",
        byokQuotaLine: "{used} / {limit} RPD · resets in {reset}",
        byokLabelPh: "e.g. Primary — to tell multiple keys apart",
        byokAddBtn: "Verify & Save key",
        byokVerifying: "Verifying…",
        byokVerifiedOk: "✓ Key verified ({ms} ms)",
        byokRemoveKey: "Remove key",
        byokRotation: "Switching between keys",
        byokFailover: "Failover",
        byokRoundRobin: "Round-robin",
        byokDailyCap: "Daily limit per key",
        byokRerank: "Rerank chat search",
        byokRerankHint: "Re-orders top 12 chats via Gemini (1 request per search)",
        hideUpgrade: "Hide Upgrade banner",
        hideUpgradeHint: "Hides AI Ultra promo card (moves link to Info tab)",
        hideLangCapsule: "Hide language switcher",
        hideLangCapsuleHint: "Hides topbar capsule (switch inside Info tab)",
        btnInfoLang: "Interface language",
        btnUpgradePlan: "Google AI Plan / Upgrade",
        btnWrapped: "Wrapped 2026 — Year in Review",
        btnWrappedSub: "100% local · 13 slides + 1080×1920 PNG",
        byokExamplesTitle: "Not just search: prompt examples",
        byokExamplesSub: "Any agent can call gemini_decide (0 output tokens)",
        byokEx1Lbl: "Ask agent what fits this project",
        byokEx1Prompt: "Read the antigravity-decisions skill, check my quota via gemini_decision_status, and suggest which routine checks or routing steps in this project we should offload to gemini_decide.",
        byokEx2Lbl: "Audit git diff in 1 pass",
        byokEx2Prompt: "Run my current git diff through gemini_decide in one single call: check for leaked API keys, raw SQL injection, leftover debug logs, breaking API changes, and rate code quality 1-5.",
        byokEx3Lbl: "Visual QA on a UI screenshot",
        byokEx3Prompt: "Check screenshot.png directly from disk via gemini_decide (no base64): verify zero overlapping text, readable contrast, and clear primary CTA button.",
        byokEx4Lbl: "Checklist over PDF / document",
        byokEx4Prompt: "Evaluate document.pdf in one gemini_decide call against a checklist: auto-renewal traps, penalties, IP ownership, hidden fees, and overall risk score 1-5.",
        copiedShort: "Copied",
        tabChat: "Chat",
        tabSearch: "Search",
        tabAi: "AI",
        tabInfo: "Info",
        searchRerankSetupBtn: "Setup →",
        searchRerankNeedKey: "Add a free API key in the AI tab to enable",
        byokFreePill: "10k / day",
        byokIntroDesc: "Free Google AI Studio key gives AI agents up to 10,000 fast checks/day (0 quota tokens) and search Rerank. Stored locally on your PC only.",
        byokGetKeyLink: "Get free key in Google AI Studio ↗",
        byokKeyLbl: "Google AI Studio API key",
        byokKeyPh: "Paste AIza... key",
        byokNameLbl: "Key name (optional)",
        byokAddMoreBtn: "+ Add another key",
        byokCapVal: "{n} / day",
        byokCapHintLow: "Economy limit: 5,000 requests/day per key",
        byokCapHintFree: "Safe ceiling for a free key (10,000/day free tier)",
        byokCapHintPaid: "For a paid Google AI Studio key (Tier 1)",
        byokRotHintFail: "Uses 1st key until limit/error, then switches to backup",
        byokRotHintRR: "Alternates keys in turn to spread per-minute load",
        ctxThresholdShort: "Limit {pct}%",
        ctxHintBase: "System prompt, MCP, skills & summary",
        ctxHintChat: "Your messages & AI replies",
        ctxHintTools: "Read files, terminal & tool logs",
        ctxHintMedia: "Screenshots & visual attachments",
        ctxMiniBarHint: "Compact % indicator in topbar",
        ctxAutoDisabledHint: "Off while topbar indicator is visible",
        ctxAutoEnabledHint: "Popup card when threshold is reached",
        autoUpdateHint: "Silently install new releases",
        btnCheckShort: "Check updates",
        btnInstallVer: "Install v{ver}",
        btnRestartShort: "Restart",
        btnStarShort: "GitHub Star",
        btnSupportShort: "Support",
        checkedAt: "checked at {time}",
        ctxAlertTitle: 'Chat context at {pct}%',
        ctxAlertBody: '{used} / {limit} tokens used. Auto-compaction will trigger soon — you can wrap up or run /compact.',
        ctxDismiss: 'Dismiss',
        uxSection: "Chat Interface",
        chatWidth: "Column width",
        wDefault: 'Std',
        wWide: '960px',
        wWider: '1200px',
        wFull: 'Full',
        promptNav: 'Chat message bookmarks',
        exportChat: "Export chat to Markdown",
        exporting: 'Exporting…',
        exported: 'Exported!',
        exportEmpty: 'No messages to export',
        navTitle: 'Conversation Prompts',
        navTop: 'Top',
        navBottom: 'Bottom',
        navAll: 'All',
        navBookmarks: 'Bookmarks',
        navNoBookmarks: 'No bookmarks yet — hover any message or AI reply in the chat and click the bookmark icon.',
        navBmAdd: 'Bookmark message',
        navBmRemove: 'Remove bookmark',
        navBmEditNote: 'Add / edit label',
        navBmNotePlaceholder: 'Optional label (Enter to save)…',
        navBmSave: 'Save',
        navRoleUser: 'You',
        navRoleAgent: 'AI',
        updLatest: 'Up to date',
        updAvailable: 'Update available v{ver}',
        updPending: 'Restart required',
        updHotDone: 'Updated to v{ver}',
        updChecking: 'Checking GitHub…',
        updVersionBadge: 'Version: v{local} • GitHub: v{remote}',
        btnCheckUpdate: 'Check & install updates',
        btnRestart: 'Restart AntiGravity',
        btnStar: 'Star on GitHub',
        btnSupport: 'Support project (Tribute)',
        btnFeedback: 'Suggest feature / Report bug',
        autoUpdate: 'Auto-update from GitHub',
        on: 'On',
        off: 'Off',
        btnUninstall: 'Uninstall toolkit…',
        uninstallWarn: 'Click EN above to switch back temporarily. Full uninstall removes the toolkit, app.asar patch and MCP service, then restarts clean AntiGravity.',
        btnConfirmUninstall: 'Yes, uninstall',
        btnCancel: 'Cancel'
    },
    ru: {
        brand: 'AntiGravity Features (Toolkit)',
        tabToolkit: 'Инструменты',
        tabUpdates: 'Обновления',
        langMenuTitle: 'Язык интерфейса',
        langAutoOs: 'язык ОС',
        langLoading: 'Загрузка языка…',
        ctxSection: "Память чата",
        ctxEnable: 'Отслеживать память чата',
        ctxShowMiniBar: "Индикатор в верхней панели",
        ctxAutoPopup: "Авто-предупреждение",
        ctxThreshold: "Порог предупреждения",
        ctxTitle: "Память чата",
        ctxLoading: 'Обновление данных чата…',
        ctxNoChat: 'Откройте диалог для отслеживания контекста',
        ctxTokens: 'Токены',
        ctxModel: 'Модель',
        ctxCacheHit: 'Кэш-хит',
        ctxLastOut: 'Последний ответ',
        ctxCopyCompact: 'Скопировать /compact',
        ctxCopied: '/compact скопирован!',
        ctxXray: "Состав контекста",
        ctxCached: "В кэше",
        ctxFresh: "Свежий",
        ctxSegBase: "Система",
        ctxSegChat: "Чат",
        ctxSegTools: "Логи/тулы",
        ctxSegMedia: "Картинки",
        ctxAfterCompact: "После /compact",
        ctxFreed: "−{pct}% свободно",
        starTitle: "Нравится AntiGravity Features?",
        starBody: "Тулкит полностью бесплатный и с открытым кодом. Если он экономит вам время — поддержите проект звёздочкой на GitHub!",
        starCta: "Поставить звезду",
        starAlready: "Уже поставил",
        starThanks: "Спасибо за поддержку!",
        ctxStatusOk: "Норма",
        ctxStatusWarn: "Средне",
        ctxStatusCrit: "Пора сжать",
        ctxExpandDetails: "Развернуть по категориям",
        ctxCollapseDetails: "Свернуть детали",
        ctxRestartForBreakdown: "Перезапустите IDE для разбивки по категориям",
        searchChatsBtn: "Поиск по чатам",
        searchPlaceholder: "Поиск в текущем чате или по всей истории диалогов…",
        searchScopeAll: "Все чаты",
        searchScopeCurrent: "Текущий чат",
        searchRoleAll: "Все",
        searchRoleUser: "Вы",
        searchRoleAgent: "ИИ",
        searchSubagents: "Субагенты",
        searchHintEmpty: "Введите слово, ошибку или фрагмент кода для поиска",
        searchNoResults: "Ничего не найдено",
        searchCurrentBadge: "Этот чат",
        searchShowContext: "Контекст",
        searchHideContext: "Скрыть",
        searchOpenChat: "Открыть",
        searchCopy: "Копировать",
        searchCopied: "Скопировано",
        searchRestartHint: "Перезапустите IDE один раз, чтобы включить мгновенный поиск",
        searchMatchesMeta: "{count} совп. · {ms} мс",
        memSection: "Поиск и память",
        memSmartSearch: "Умный поиск (BM25+)",
        memSmartSearchHint: "Падежи, длинные фразы и MCP-скилл для агентов",
        memGraph: "Граф связей чатов",
        memGraphHint: "Связывает чаты по общим файлам, коду и проектам (~3 мс)",
        searchRelatedBtn: "Связи",
        searchRelatedTitle: "Связанные с этим чатом",
        searchRelatedNone: "Связанных чатов пока нет",
        searchReasonCite: "прямая ссылка",
        searchReasonFiles: "файлы",
        searchReasonSymbols: "код",
        searchReasonChain: "сессия",
        memVector: "AI-поиск по смыслу",
        memVectorHint: "Ищет по смыслу и синонимам (локальный ONNX)",
        vecFast: "Быстрая · 130 МБ",
        vecAccurate: "Точная · 210 МБ",
        vecNotInstalled: "Опционально · 0 МБ до загрузки",
        vecInstallingRt: "Установка ONNX-движка…",
        vecDownloading: "Загрузка модели… {pct}%",
        vecIndexing: "Индексация чатов: {done}/{total} ({pct}%)",
        vecReady: "Готово · {count} фрагм.",
        vecDownloadBtn: "Скачать и индексировать",
        vecSyncBtn: "Доиндексировать",
        vecRemoveBtn: "Удалить модель",
        searchAiBadge: "AI",
        searchHybridBadge: "Гибрид",
        searchRerankBadge: "Rerank",
        byokSection: "Gemini Decisions · BYOK",
        byokHint: "gemini-decision-1 · 10k RPD · MCP и Rerank",
        byokOff: "ВЫКЛ",
        byokQuotaLine: "{used} / {limit} RPD · сброс через {reset}",
        byokLabelPh: "Напр. «Основной» — чтобы различать 2+ ключа",
        byokAddBtn: "Проверить и сохранить ключ",
        byokVerifying: "Проверка…",
        byokVerifiedOk: "✓ Ключ проверен ({ms} мс)",
        byokRemoveKey: "Удалить ключ",
        byokRotation: "Переключение между ключами",
        byokFailover: "Резерв (Failover)",
        byokRoundRobin: "По очереди",
        byokDailyCap: "Дневной лимит на ключ",
        byokRerank: "Точный Rerank поиска",
        byokRerankHint: "Уточняет порядок топ-12 чатов через Gemini (1 запрос за поиск)",
        hideUpgrade: "Скрыть баннер Upgrade",
        hideUpgradeHint: "Убирает плашку AI Ultra (ссылка остаётся в «Инфо»)",
        hideLangCapsule: "Скрыть капсулу языка",
        hideLangCapsuleHint: "Убирает переключатель в шапке (выбор в «Инфо»)",
        btnInfoLang: "Язык интерфейса",
        btnUpgradePlan: "Тариф Google AI / Upgrade",
        btnWrapped: "Итоги 2026 (Wrapped)",
        btnWrappedSub: "100% локально · 13 слайдов + PNG для сторис",
        byokExamplesTitle: "Не только поиск: примеры для чата",
        byokExamplesSub: "Любой агент умеет вызывать gemini_decide (0 токенов вывода)",
        byokEx1Lbl: "Спросить агента, что ускорить в проекте",
        byokEx1Prompt: "Почитай скилл antigravity-decisions, проверь статус квоты через gemini_decision_status и предложи простыми словами, какие рутинные проверки в этом проекте стоит перевести на gemini_decide.",
        byokEx2Lbl: "Аудит git diff за 1 запрос",
        byokEx2Prompt: "Прогони мой текущий git diff через gemini_decide одним запросом: проверь утечку API-ключей, SQL-инъекции, забытые логи, ломающие изменения API и оцени чистоту кода от 1 до 5.",
        byokEx3Lbl: "Визуальный QA скриншота UI",
        byokEx3Prompt: "Проверь скриншот screen.png прямо с диска через gemini_decide (без base64): не наехал ли текст на кнопки, хватает ли контраста и видна ли главная кнопка CTA.",
        byokEx4Lbl: "Чеклист по PDF / договору",
        byokEx4Prompt: "Отдай contract.pdf в gemini_decide одним запросом и проверь по чеклисту: автопродление, штрафы, передача прав, скрытые платежи и общий уровень риска от 1 до 5.",
        copiedShort: "Готово",
        tabChat: "Чат",
        tabSearch: "Поиск",
        tabAi: "AI",
        tabInfo: "Инфо",
        searchRerankSetupBtn: "Настроить →",
        searchRerankNeedKey: "Добавьте бесплатный ключ во вкладке AI",
        byokFreePill: "10k / сут",
        byokIntroDesc: "Бесплатный ключ Google AI Studio даёт агентам до 10 000 быстрых проверок/сут (0 токенов вашей квоты) и точный Rerank поиска. Ключ хранится только на вашем ПК.",
        byokGetKeyLink: "Получить бесплатный ключ в Google AI Studio ↗",
        byokKeyLbl: "API-ключ Google AI Studio",
        byokKeyPh: "Вставьте ключ AIza...",
        byokNameLbl: "Имя ключа (необязательно)",
        byokAddMoreBtn: "+ Добавить ещё ключ",
        byokCapVal: "{n} / сут",
        byokCapHintLow: "Экономный лимит: 5 000 запросов в сутки на ключ",
        byokCapHintFree: "Безопасный потолок для бесплатного ключа (до 10 000/сут)",
        byokCapHintPaid: "Для платного ключа Google AI Studio (Tier 1)",
        byokRotHintFail: "Работает 1-й ключ до лимита или ошибки, потом включается резервный",
        byokRotHintRR: "Чередует ключи по кругу, снижая нагрузку в минуту",
        ctxThresholdShort: "Порог {pct}%",
        ctxHintBase: "Промпт, MCP, скиллы и сводка",
        ctxHintChat: "Сообщения и ответы агента",
        ctxHintTools: "Файлы, команды и инструменты",
        ctxHintMedia: "Скриншоты и вложения",
        ctxMiniBarHint: "Компактная шкала % в топбаре",
        ctxAutoDisabledHint: "Отключено, пока виден индикатор",
        ctxAutoEnabledHint: "Всплывать карточкой у порога",
        autoUpdateHint: "Тихая установка свежих версий",
        btnCheckShort: "Проверить обновления",
        btnInstallVer: "Установить v{ver}",
        btnRestartShort: "Рестарт",
        btnStarShort: "Звезда GitHub",
        btnSupportShort: "Поддержать",
        checkedAt: "проверено в {time}",
        ctxAlertTitle: 'Контекст чата заполнен на {pct}%',
        ctxAlertBody: 'Использовано {used} из {limit} токенов. Скоро сработает авто-сжатие истории — можно завершить этап или вызвать /compact.',
        ctxDismiss: 'Понятно',
        uxSection: "Интерфейс чата",
        chatWidth: "Ширина колонки",
        wDefault: 'Станд.',
        wWide: '960px',
        wWider: '1200px',
        wFull: 'Макс',
        promptNav: 'Закладки сообщений в чате',
        exportChat: "Экспорт диалога в Markdown",
        exporting: 'Экспорт…',
        exported: 'Сохранено!',
        exportEmpty: 'В этом чате пока нет сообщений',
        navTitle: 'Ваши сообщения в чате',
        navTop: 'Вверх',
        navBottom: 'Вниз',
        navAll: 'Все',
        navBookmarks: 'Закладки',
        navNoBookmarks: 'Закладок пока нет — наведите на любое сообщение или ответ в чате и нажмите флажок справа.',
        navBmAdd: 'Добавить в закладки',
        navBmRemove: 'Убрать из закладок',
        navBmEditNote: 'Добавить или изменить подпись',
        navBmNotePlaceholder: 'Подпись к закладке (необязательно)…',
        navBmSave: 'Сохранить',
        navRoleUser: 'Вы',
        navRoleAgent: 'ИИ',
        updLatest: 'Установлена последняя версия',
        updAvailable: 'Доступно обновление v{ver}',
        updPending: 'Требуется перезапуск',
        updHotDone: 'Обновлено до v{ver}',
        updChecking: 'Проверка GitHub…',
        updVersionBadge: 'Версия: v{local} • GitHub: v{remote}',
        btnCheckUpdate: 'Проверить и установить обновления',
        btnRestart: 'Перезапустить AntiGravity',
        btnStar: 'Поддержать звездой на GitHub',
        btnSupport: 'Поддержать проект (Tribute)',
        btnFeedback: 'Предложить идею / Сообщить об ошибке',
        autoUpdate: 'Автообновление с GitHub',
        on: 'Вкл',
        off: 'Выкл',
        btnUninstall: 'Удалить AntiGravity Features…',
        uninstallWarn: 'Для временного возврата оригинала нажмите EN сверху. Полное удаление уберёт перевод, патч app.asar и MCP-сервер и перезапустит чистую IDE.',
        btnConfirmUninstall: 'Да, удалить',
        btnCancel: 'Отмена'
    },
    'zh-CN': {
        brand: 'AntiGravity Features (Toolkit)',
        tabToolkit: '工具箱',
        tabUpdates: '更新',
        langMenuTitle: '界面语言',
        langAutoOs: '跟随系统',
        langLoading: '正在加载语言…',
        ctxSection: '上下文窗口监控',
        ctxEnable: '监控对话上下文占用',
        ctxShowMiniBar: '在语言切换前显示迷你进度条',
        ctxAutoPopup: '达到阈值时自动弹窗提醒',
        ctxThreshold: '提醒阈值',
        ctxTitle: '当前对话上下文',
        ctxLoading: '正在加载对话上下文…',
        ctxNoChat: '打开对话即可查看实时上下文占用',
        ctxTokens: 'Tokens',
        ctxModel: '模型',
        ctxCacheHit: '缓存命中',
        ctxLastOut: '上次输出',
        ctxCopyCompact: '复制 /compact',
        ctxCopied: '已复制 /compact!',
        ctxXray: "上下文构成",
        ctxCached: "已缓存",
        ctxFresh: "新增",
        ctxSegBase: "系统",
        ctxSegChat: "对话",
        ctxSegTools: "工具日志",
        ctxSegMedia: "图片",
        ctxAfterCompact: "压缩后预计",
        ctxFreed: "释放 {pct}%",
        starTitle: "喜欢 AntiGravity Features 吗？",
        starBody: "本工具箱 100% 免费开源。如果它为你节省了时间，欢迎在 GitHub 点一颗 Star 支持项目！",
        starCta: "去 GitHub 点 Star",
        starAlready: "已经点过了",
        starThanks: "感谢你的支持！",
        ctxStatusOk: "正常",
        ctxStatusWarn: "偏高",
        ctxStatusCrit: "建议压缩",
        ctxExpandDetails: "展开分类详情",
        ctxCollapseDetails: "收起详情",
        ctxRestartForBreakdown: "重启 IDE 以启用分类明细",
        searchChatsBtn: "搜索对话",
        searchPlaceholder: "搜索当前对话或全部历史对话…",
        searchScopeAll: "全部对话",
        searchScopeCurrent: "当前对话",
        searchRoleAll: "全部",
        searchRoleUser: "你",
        searchRoleAgent: "AI",
        searchSubagents: "子代理",
        searchHintEmpty: "输入关键词、报错信息或代码片段进行搜索",
        searchNoResults: "未找到匹配结果",
        searchCurrentBadge: "当前对话",
        searchShowContext: "上下文",
        searchHideContext: "收起",
        searchOpenChat: "打开",
        searchCopy: "复制",
        searchCopied: "已复制",
        searchRestartHint: "重启一次 IDE 以启用即时全文搜索",
        searchMatchesMeta: "{count} 条匹配 · {ms} 毫秒",
        memSection: "搜索与记忆",
        memSmartSearch: "智能搜索 (BM25+)",
        memSmartSearchHint: "词形变化、自然短语及 AI 代理 MCP 技能",
        memGraph: "对话关系图谱",
        memGraphHint: "按共享文件、代码符号与项目关联对话 (~3 毫秒)",
        searchRelatedBtn: "关联",
        searchRelatedTitle: "与当前对话相关",
        searchRelatedNone: "暂无关联对话",
        searchReasonCite: "直接引用",
        searchReasonFiles: "文件",
        searchReasonSymbols: "代码",
        searchReasonChain: "会话",
        memVector: "AI 语义搜索",
        memVectorHint: "按语义和同义词搜索对话（本地 ONNX）",
        vecFast: "快速 · 130 MB",
        vecAccurate: "精准 · 210 MB",
        vecNotInstalled: "可选 · 下载前占 0 MB",
        vecInstallingRt: "正在安装本地 ONNX 运行时…",
        vecDownloading: "正在下载模型… {pct}%",
        vecIndexing: "正在索引对话：{done}/{total} ({pct}%)",
        vecReady: "就绪 · {count} 个片段",
        vecDownloadBtn: "下载并建立索引",
        vecSyncBtn: "同步",
        vecRemoveBtn: "移除模型",
        searchAiBadge: "AI",
        searchHybridBadge: "混合",
        searchRerankBadge: "重排",
        byokSection: "Gemini Decisions · BYOK",
        byokHint: "gemini-decision-1 · 10k RPD 免费 · MCP 与重排",
        byokOff: "关闭",
        byokQuotaLine: "{used} / {limit} RPD · {reset} 后重置",
        byokLabelPh: "如「主密钥」，用于区分多个密钥",
        byokAddBtn: "验证并保存密钥",
        byokVerifying: "验证中…",
        byokVerifiedOk: "✓ 密钥有效 ({ms} 毫秒)",
        byokRemoveKey: "移除密钥",
        byokRotation: "多密钥切换模式",
        byokFailover: "故障转移",
        byokRoundRobin: "轮询",
        byokDailyCap: "单密钥每日上限",
        byokRerank: "搜索结果重排",
        byokRerankHint: "用 Gemini 精排前 12 条结果（每次搜索 1 次请求）",
        hideUpgrade: "隐藏升级横幅",
        hideUpgradeHint: "隐藏 AI Ultra 推广卡片（链接移至“信息”标签页）",
        hideLangCapsule: "隐藏语言切换胶囊",
        hideLangCapsuleHint: "隐藏顶栏语言按钮（可在“信息”标签页切换）",
        btnInfoLang: "界面语言",
        btnUpgradePlan: "Google AI 套餐 / 升级",
        btnWrapped: "2026 年度回顾 (Wrapped)",
        btnWrappedSub: "100% 本地 · 13 页故事 + 1080×1920 PNG",
        byokExamplesTitle: "不止搜索：聊天提示词示例",
        byokExamplesSub: "任意 Agent 都可调用 gemini_decide（0 输出 Token）",
        byokEx1Lbl: "让 Agent 推荐本项目用法",
        byokEx1Prompt: "请阅读 antigravity-decisions 技能，用 gemini_decision_status 检查配额，并列出本项目中适合交给 gemini_decide 处理的常规检查或路由步骤。",
        byokEx2Lbl: "一次调用审计 git diff",
        byokEx2Prompt: "用一次 gemini_decide 调用检查当前 git diff：是否泄露 API 密钥、SQL 注入、残留调试日志、破坏性 API 变更，并给代码质量打 1-5 分。",
        byokEx3Lbl: "UI 截图视觉质检",
        byokEx3Prompt: "通过 gemini_decide 直接从磁盘检查 screenshot.png（不用 base64）：文字是否重叠、对比度是否清晰、主按钮是否可见。",
        byokEx4Lbl: "PDF / 合同清单检查",
        byokEx4Prompt: "用一次 gemini_decide 调用评估 document.pdf：自动续费、违约金、知识产权归属、隐藏费用及 1-5 风险评分。",
        copiedShort: "已复制",
        tabChat: "聊天",
        tabSearch: "搜索",
        tabAi: "AI",
        tabInfo: "信息",
        searchRerankSetupBtn: "去配置 →",
        searchRerankNeedKey: "请在 AI 标签页添加免费密钥",
        byokFreePill: "10k / 天",
        byokIntroDesc: "免费 Google AI Studio 密钥可提供每天 10,000 次快速判断（零主模型配额）及搜索精排。密钥仅保存在本机。",
        byokGetKeyLink: "在 Google AI Studio 获取免费密钥 ↗",
        byokKeyLbl: "Google AI Studio API 密钥",
        byokKeyPh: "粘贴 AIza... 密钥",
        byokNameLbl: "密钥名称（可选）",
        byokAddMoreBtn: "+ 添加备用密钥",
        byokCapVal: "{n} / 天",
        byokCapHintLow: "节省限额：每密钥每天 5,000 次请求",
        byokCapHintFree: "免费密钥安全上限（免费额度 10,000 次/天）",
        byokCapHintPaid: "适用于付费 Google AI Studio 密钥 (Tier 1)",
        byokRotHintFail: "优先使用第 1 个密钥，达到上限或报错时切换备用",
        byokRotHintRR: "轮流使用密钥以分散每分钟请求压力",
        ctxThresholdShort: "阈值 {pct}%",
        ctxHintBase: "系统提示词、MCP、技能与摘要",
        ctxHintChat: "你的消息与 AI 回复",
        ctxHintTools: "代码文件、终端与工具日志",
        ctxHintMedia: "截图与图片附件",
        ctxMiniBarHint: "顶栏紧凑百分比进度条",
        ctxAutoDisabledHint: "显示顶栏进度条时自动关闭",
        ctxAutoEnabledHint: "达到阈值时弹出提醒卡片",
        autoUpdateHint: "后台静默安装新版本",
        btnCheckShort: "检查更新",
        btnInstallVer: "安装 v{ver}",
        btnRestartShort: "重启",
        btnStarShort: "GitHub Star",
        btnSupportShort: "赞助支持",
        checkedAt: "检查于 {time}",
        ctxAlertTitle: '对话上下文已达 {pct}%',
        ctxAlertBody: '已使用 {used} / {limit} tokens，即将触发自动压缩。可提前总结或运行 /compact。',
        ctxDismiss: '知道了',
        uxSection: '对话排版与工具',
        chatWidth: '对话列宽',
        wDefault: '默认',
        wWide: '960px',
        wWider: '1200px',
        wFull: '宽屏',
        promptNav: '对话消息书签',
        exportChat: "导出对话为 Markdown",
        exporting: '正在导出…',
        exported: '已导出!',
        exportEmpty: '当前对话暂无消息',
        navTitle: '对话提问目录',
        navTop: '顶部',
        navBottom: '底部',
        navAll: '全部',
        navBookmarks: '书签',
        navNoBookmarks: '暂无书签 — 将鼠标悬停在聊天中的任意消息或回复上，点击右侧书签图标即可添加。',
        navBmAdd: '添加书签',
        navBmRemove: '移除书签',
        navBmEditNote: '添加或编辑备注',
        navBmNotePlaceholder: '可选备注（回车保存）…',
        navBmSave: '保存',
        navRoleUser: '我',
        navRoleAgent: 'AI',
        updLatest: '已是最新版本',
        updAvailable: '发现新版本 v{ver}',
        updPending: '需要重启生效',
        updHotDone: '已更新至 v{ver}',
        updChecking: '正在检查 GitHub…',
        updVersionBadge: '当前: v{local} • GitHub: v{remote}',
        btnCheckUpdate: '检查并安装更新',
        btnRestart: '重启 AntiGravity',
        btnStar: '在 GitHub 上点 Star',
        btnSupport: '赞助支持项目 (Tribute)',
        btnFeedback: '提交建议 / 反馈问题',
        autoUpdate: '从 GitHub 自动更新',
        on: '开',
        off: '关',
        btnUninstall: '卸载工具箱…',
        uninstallWarn: '点击上方 EN 可临时切回英文。完全卸载将移除翻译、app.asar 补丁和 MCP 服务并重启原版 IDE。',
        btnConfirmUninstall: '确认卸载',
        btnCancel: '取消'
    },
    'zh-TW': {
        brand: 'AntiGravity Features (Toolkit)',
        tabToolkit: '工具箱',
        tabUpdates: '更新',
        langMenuTitle: '介面語言',
        langAutoOs: '跟隨系統',
        langLoading: '正在載入語言…',
        ctxSection: '上下文視窗監控',
        ctxEnable: '監控對話上下文佔用',
        ctxShowMiniBar: '在語言切換前顯示迷你進度條',
        ctxAutoPopup: '達到閾值時自動彈窗提醒',
        ctxThreshold: '提醒閾值',
        ctxTitle: '目前對話上下文',
        ctxLoading: '正在載入對話上下文…',
        ctxNoChat: '開啟對話即可檢視即時上下文佔用',
        ctxTokens: 'Tokens',
        ctxModel: '模型',
        ctxCacheHit: '快取命中',
        ctxLastOut: '上次輸出',
        ctxCopyCompact: '複製 /compact',
        ctxCopied: '已複製 /compact!',
        ctxXray: "上下文構成",
        ctxCached: "已快取",
        ctxFresh: "新增",
        ctxSegBase: "系統",
        ctxSegChat: "對話",
        ctxSegTools: "工具日誌",
        ctxSegMedia: "圖片",
        ctxAfterCompact: "壓縮後預估",
        ctxFreed: "釋放 {pct}%",
        starTitle: "喜歡 AntiGravity Features 嗎？",
        starBody: "本工具包 100% 免費開源。如果它為你節省了時間，歡迎到 GitHub 點一顆 Star 支持專案！",
        starCta: "前往 GitHub 給 Star",
        starAlready: "已經給過了",
        starThanks: "感謝你的支持！",
        ctxStatusOk: "正常",
        ctxStatusWarn: "偏高",
        ctxStatusCrit: "建議壓縮",
        ctxExpandDetails: "展開分類詳情",
        ctxCollapseDetails: "收合詳情",
        ctxRestartForBreakdown: "重啟 IDE 以啟用分類明細",
        searchChatsBtn: "搜尋對話",
        searchPlaceholder: "搜尋目前對話或全部歷史對話…",
        searchScopeAll: "全部對話",
        searchScopeCurrent: "目前對話",
        searchRoleAll: "全部",
        searchRoleUser: "你",
        searchRoleAgent: "AI",
        searchSubagents: "子代理",
        searchHintEmpty: "輸入關鍵字、錯誤訊息或程式碼片段進行搜尋",
        searchNoResults: "找不到相符結果",
        searchCurrentBadge: "目前對話",
        searchShowContext: "上下文",
        searchHideContext: "收合",
        searchOpenChat: "開啟",
        searchCopy: "複製",
        searchCopied: "已複製",
        searchRestartHint: "重新啟動一次 IDE 以啟用即時全文搜尋",
        searchMatchesMeta: "{count} 筆相符 · {ms} 毫秒",
        memSection: "搜尋與記憶",
        memSmartSearch: "智慧搜尋 (BM25+)",
        memSmartSearchHint: "詞形變化、自然語句與 AI 代理 MCP 技能",
        memGraph: "對話關聯圖譜",
        memGraphHint: "依共享檔案、程式碼符號與專案關聯對話 (~3 毫秒)",
        searchRelatedBtn: "關聯",
        searchRelatedTitle: "與目前對話相關",
        searchRelatedNone: "尚無關聯對話",
        searchReasonCite: "直接引用",
        searchReasonFiles: "檔案",
        searchReasonSymbols: "程式碼",
        searchReasonChain: "工作階段",
        memVector: "AI 語意搜尋",
        memVectorHint: "依語意與同義詞搜尋對話（本地 ONNX）",
        vecFast: "快速 · 130 MB",
        vecAccurate: "精準 · 210 MB",
        vecNotInstalled: "選用 · 下載前佔 0 MB",
        vecInstallingRt: "正在安裝本地 ONNX 執行階段…",
        vecDownloading: "正在下載模型… {pct}%",
        vecIndexing: "正在索引對話：{done}/{total} ({pct}%)",
        vecReady: "就緒 · {count} 個片段",
        vecDownloadBtn: "下載並建立索引",
        vecSyncBtn: "同步",
        vecRemoveBtn: "移除模型",
        searchAiBadge: "AI",
        searchHybridBadge: "混合",
        searchRerankBadge: "重排",
        byokSection: "Gemini Decisions · BYOK",
        byokHint: "gemini-decision-1 · 10k RPD 免費 · MCP 與重排",
        byokOff: "關閉",
        byokQuotaLine: "{used} / {limit} RPD · {reset} 後重設",
        byokLabelPh: "如「主金鑰」，用於區分多組金鑰",
        byokAddBtn: "驗證並儲存金鑰",
        byokVerifying: "驗證中…",
        byokVerifiedOk: "✓ 金鑰有效 ({ms} 毫秒)",
        byokRemoveKey: "移除金鑰",
        byokRotation: "多金鑰切換模式",
        byokFailover: "容錯備援",
        byokRoundRobin: "輪詢",
        byokDailyCap: "單金鑰每日上限",
        byokRerank: "搜尋結果重排",
        byokRerankHint: "透過 Gemini 精排前 12 筆結果（每次搜尋 1 次請求）",
        hideUpgrade: "隱藏升級橫幅",
        hideUpgradeHint: "隱藏 AI Ultra 推廣卡片（連結移至「資訊」分頁）",
        hideLangCapsule: "隱藏語言切換膠囊",
        hideLangCapsuleHint: "隱藏頂欄語言按鈕（可在「資訊」分頁切換）",
        btnInfoLang: "介面語言",
        btnUpgradePlan: "Google AI 方案 / 升級",
        btnWrapped: "2026 年度回顧 (Wrapped)",
        btnWrappedSub: "100% 本機 · 13 頁故事 + 1080×1920 PNG",
        byokExamplesTitle: "不只搜尋：對話提示詞範例",
        byokExamplesSub: "任何 Agent 皆可呼叫 gemini_decide（0 輸出 Token）",
        byokEx1Lbl: "請 Agent 推薦本專案用法",
        byokEx1Prompt: "請閱讀 antigravity-decisions 技能，透過 gemini_decision_status 檢查額度，並建議本專案哪些常規檢查或路由可交給 gemini_decide。",
        byokEx2Lbl: "單次呼叫稽核 git diff",
        byokEx2Prompt: "用單次 gemini_decide 呼叫檢查目前 git diff：是否外洩 API 金鑰、SQL 注入、殘留日誌、破壞性 API 變更，並評分 1-5。",
        byokEx3Lbl: "UI 截圖視覺 QA",
        byokEx3Prompt: "透過 gemini_decide 直接從磁碟檢查 screenshot.png（免 base64）：文字是否重疊、對比度是否清晰、主要 CTA 是否可見。",
        byokEx4Lbl: "PDF / 合約清單檢查",
        byokEx4Prompt: "用單次 gemini_decide 呼叫評估 document.pdf：自動續約、違約金、智慧財產權、隱藏費用與 1-5 風險評分。",
        copiedShort: "已複製",
        tabChat: "聊天",
        tabSearch: "搜尋",
        tabAi: "AI",
        tabInfo: "資訊",
        searchRerankSetupBtn: "前往設定 →",
        searchRerankNeedKey: "請在 AI 分頁新增免費金鑰",
        byokFreePill: "10k / 天",
        byokIntroDesc: "免費 Google AI Studio 金鑰提供每日 10,000 次快速判斷（不扣主模型額度）與搜尋精排。金鑰僅儲存於本機。",
        byokGetKeyLink: "在 Google AI Studio 取得免費金鑰 ↗",
        byokKeyLbl: "Google AI Studio API 金鑰",
        byokKeyPh: "貼上 AIza... 金鑰",
        byokNameLbl: "金鑰名稱（選填）",
        byokAddMoreBtn: "+ 新增備用金鑰",
        byokCapVal: "{n} / 天",
        byokCapHintLow: "節省限額：每組金鑰每日 5,000 次請求",
        byokCapHintFree: "免費金鑰安全上限（免費額度 10,000 次/天）",
        byokCapHintPaid: "適用於付費 Google AI Studio 金鑰 (Tier 1)",
        byokRotHintFail: "優先使用第 1 組金鑰，達上限或錯誤時切換備援",
        byokRotHintRR: "輪流使用金鑰以分散每分鐘負載",
        ctxThresholdShort: "閾值 {pct}%",
        ctxHintBase: "系統提示詞、MCP、技能與摘要",
        ctxHintChat: "你的訊息與 AI 回覆",
        ctxHintTools: "程式碼檔案、終端與工具紀錄",
        ctxHintMedia: "截圖與圖片附件",
        ctxMiniBarHint: "頂欄緊湊百分比進度條",
        ctxAutoDisabledHint: "顯示頂欄進度條時自動停用",
        ctxAutoEnabledHint: "達到閾值時彈出提醒卡片",
        autoUpdateHint: "背景靜默安裝新版本",
        btnCheckShort: "檢查更新",
        btnInstallVer: "安裝 v{ver}",
        btnRestartShort: "重啟",
        btnStarShort: "GitHub Star",
        btnSupportShort: "贊助支持",
        checkedAt: "檢查於 {time}",
        ctxAlertTitle: '對話上下文已達 {pct}%',
        ctxAlertBody: '已使用 {used} / {limit} tokens，即將觸發自動壓縮。可提前整理或執行 /compact。',
        ctxDismiss: '知道了',
        uxSection: '對話排版與工具',
        chatWidth: '對話欄寬',
        wDefault: '預設',
        wWide: '960px',
        wWider: '1200px',
        wFull: '全寬',
        promptNav: '對話訊息書籤',
        exportChat: "匯出對話為 Markdown",
        exporting: '正在匯出…',
        exported: '已匯出!',
        exportEmpty: '目前對話尚無訊息',
        navTitle: '對話提問目錄',
        navTop: '頂部',
        navBottom: '底部',
        navAll: '全部',
        navBookmarks: '書籤',
        navNoBookmarks: '尚無書籤 — 將游標移至對話中的任意訊息或回覆上，點擊右側書籤圖示即可加入。',
        navBmAdd: '加入書籤',
        navBmRemove: '移除書籤',
        navBmEditNote: '新增或編輯備註',
        navBmNotePlaceholder: '選填備註（按 Enter 儲存）…',
        navBmSave: '儲存',
        navRoleUser: '我',
        navRoleAgent: 'AI',
        updLatest: '已是最新版本',
        updAvailable: '有可用更新 v{ver}',
        updPending: '需要重新啟動',
        updHotDone: '已更新至 v{ver}',
        updChecking: '正在檢查 GitHub…',
        updVersionBadge: '版本: v{local} • GitHub: v{remote}',
        btnCheckUpdate: '檢查並安裝更新',
        btnRestart: '重新啟動 AntiGravity',
        btnStar: '在 GitHub 給顆星',
        btnSupport: '贊助支持專案 (Tribute)',
        btnFeedback: '提出建議 / 回報問題',
        autoUpdate: '從 GitHub 自動更新',
        on: '開',
        off: '關',
        btnUninstall: '解除安裝工具箱…',
        uninstallWarn: '點選上方 EN 可暫時切回英文。完整移除將清除翻譯、app.asar 修補與 MCP 服務並重啟原版 IDE。',
        btnConfirmUninstall: '確認移除',
        btnCancel: '取消'
    },
    es: {
        brand: 'AntiGravity Features (Toolkit)',
        tabToolkit: 'Herramientas',
        tabUpdates: 'Actualizaciones',
        langMenuTitle: 'Idioma de la interfaz',
        langAutoOs: 'auto SO',
        langLoading: 'Cargando idioma…',
        ctxSection: 'Monitor de contexto',
        ctxEnable: 'Supervisar memoria del chat',
        ctxShowMiniBar: 'Mostrar barra antes del idioma',
        ctxAutoPopup: 'Aviso automático al alcanzar umbral',
        ctxThreshold: 'Umbral de alerta',
        ctxTitle: 'Contexto del chat actual',
        ctxLoading: 'Actualizando contexto…',
        ctxNoChat: 'Abre un chat para ver el contexto en vivo',
        ctxTokens: 'Tokens',
        ctxModel: 'Modelo',
        ctxCacheHit: 'Caché',
        ctxLastOut: 'Última respuesta',
        ctxCopyCompact: 'Copiar /compact',
        ctxCopied: '¡/compact copiado!',
        ctxXray: "Desglose del contexto",
        ctxCached: "En caché",
        ctxFresh: "Nuevo",
        ctxSegBase: "Sistema",
        ctxSegChat: "Chat",
        ctxSegTools: "Herram.",
        ctxSegMedia: "Imágenes",
        ctxAfterCompact: "Tras /compact",
        ctxFreed: "-{pct}% libre",
        starTitle: "¿Te resulta útil AntiGravity Features?",
        starBody: "Este toolkit es 100% gratuito y open source. Si te ahorra tiempo, ¡una estrella en GitHub ayuda mucho al proyecto!",
        starCta: "Dar estrella en GitHub",
        starAlready: "Ya la di",
        starThanks: "¡Gracias por tu apoyo!",
        ctxStatusOk: "Normal",
        ctxStatusWarn: "Medio",
        ctxStatusCrit: "Comprimir pronto",
        ctxExpandDetails: "Ver desglose por tipo",
        ctxCollapseDetails: "Ocultar detalles",
        ctxRestartForBreakdown: "Reinicia el IDE para ver el desglose",
        searchChatsBtn: "Buscar chats",
        searchPlaceholder: "Buscar en este chat o en todo el historial…",
        searchScopeAll: "Todos",
        searchScopeCurrent: "Este chat",
        searchRoleAll: "Todo",
        searchRoleUser: "Tú",
        searchRoleAgent: "IA",
        searchSubagents: "Subagentes",
        searchHintEmpty: "Escribe cualquier palabra, error o fragmento de código",
        searchNoResults: "Sin resultados",
        searchCurrentBadge: "Actual",
        searchShowContext: "Contexto",
        searchHideContext: "Ocultar",
        searchOpenChat: "Abrir",
        searchCopy: "Copiar",
        searchCopied: "Copiado",
        searchRestartHint: "Reinicia el IDE una vez para activar la búsqueda rápida",
        searchMatchesMeta: "{count} coincidencias · {ms} ms",
        memSection: "Búsqueda y memoria",
        memSmartSearch: "Búsqueda inteligente (BM25+)",
        memSmartSearchHint: "Variantes, frases naturales y skill MCP para agentes",
        memGraph: "Grafo de relaciones",
        memGraphHint: "Conecta chats por archivos, símbolos y proyectos (~3 ms)",
        searchRelatedBtn: "Vínculos",
        searchRelatedTitle: "Relacionados con este chat",
        searchRelatedNone: "Sin chats vinculados aún",
        searchReasonCite: "enlace directo",
        searchReasonFiles: "archivos",
        searchReasonSymbols: "código",
        searchReasonChain: "sesión",
        memVector: "Búsqueda semántica IA",
        memVectorHint: "Encuentra chats por significado y sinónimos (ONNX local)",
        vecFast: "Rápida · 130 MB",
        vecAccurate: "Precisa · 210 MB",
        vecNotInstalled: "Opcional · 0 MB hasta descargar",
        vecInstallingRt: "Instalando motor ONNX local…",
        vecDownloading: "Descargando modelo… {pct}%",
        vecIndexing: "Indexando chats: {done}/{total} ({pct}%)",
        vecReady: "Listo · {count} fragmentos",
        vecDownloadBtn: "Descargar e indexar",
        vecSyncBtn: "Sincronizar",
        vecRemoveBtn: "Eliminar modelo",
        searchAiBadge: "IA",
        searchHybridBadge: "Híbrido",
        searchRerankBadge: "Rerank",
        byokSection: "Gemini Decisions · BYOK",
        byokHint: "gemini-decision-1 · 10k RPD gratis · MCP y Rerank",
        byokOff: "OFF",
        byokQuotaLine: "{used} / {limit} RPD · reinicio en {reset}",
        byokLabelPh: "Ej. Principal — para distinguir varias claves",
        byokAddBtn: "Verificar y guardar clave",
        byokVerifying: "Verificando…",
        byokVerifiedOk: "✓ Clave verificada ({ms} ms)",
        byokRemoveKey: "Eliminar clave",
        byokRotation: "Cambio entre claves",
        byokFailover: "Failover",
        byokRoundRobin: "Por turnos",
        byokDailyCap: "Límite diario por clave",
        byokRerank: "Reordenar búsqueda",
        byokRerankHint: "Reevalúa los 12 mejores chats con Gemini (1 petición)",
        hideUpgrade: "Ocultar banner Upgrade",
        hideUpgradeHint: "Oculta el aviso AI Ultra (enlace en la pestaña Info)",
        hideLangCapsule: "Ocultar selector de idioma",
        hideLangCapsuleHint: "Oculta la cápsula superior (cambia en la pestaña Info)",
        btnInfoLang: "Idioma de la interfaz",
        btnUpgradePlan: "Plan Google AI / Upgrade",
        btnWrapped: "Wrapped 2026 — Resumen anual",
        btnWrappedSub: "100% local · 13 slides + PNG 1080×1920",
        byokExamplesTitle: "No solo búsqueda: ejemplos de prompts",
        byokExamplesSub: "Cualquier agente usa gemini_decide (0 tokens de salida)",
        byokEx1Lbl: "Preguntar cómo usarlo en el proyecto",
        byokEx1Prompt: "Lee el skill antigravity-decisions, revisa mi cuota con gemini_decision_status y sugiere qué validaciones o rutas de este proyecto conviene pasar a gemini_decide.",
        byokEx2Lbl: "Auditar git diff en 1 llamada",
        byokEx2Prompt: "Revisa mi git diff actual con una sola llamada a gemini_decide: claves API filtradas, inyección SQL, logs olvidados, cambios incompatibles y nota del 1 al 5.",
        byokEx3Lbl: "QA visual de una captura UI",
        byokEx3Prompt: "Evalúa screenshot.png desde disco con gemini_decide (sin base64): texto superpuesto, contraste legible y visibilidad del botón CTA.",
        byokEx4Lbl: "Checklist sobre PDF / documento",
        byokEx4Prompt: "Analiza document.pdf en una llamada a gemini_decide: renovación automática, penalizaciones, propiedad intelectual, comisiones ocultas y riesgo 1-5.",
        copiedShort: "Copiado",
        tabChat: "Chat",
        tabSearch: "Buscar",
        tabAi: "IA",
        tabInfo: "Info",
        searchRerankSetupBtn: "Configurar →",
        searchRerankNeedKey: "Añade una clave gratis en la pestaña IA",
        byokFreePill: "10k / día",
        byokIntroDesc: "Una clave gratis de Google AI Studio da hasta 10 000 evaluaciones/día (0 tokens de tu cuota) y Rerank de búsqueda. Guardada solo en tu PC.",
        byokGetKeyLink: "Obtener clave gratis en Google AI Studio ↗",
        byokKeyLbl: "Clave API de Google AI Studio",
        byokKeyPh: "Pega la clave AIza...",
        byokNameLbl: "Nombre de clave (opcional)",
        byokAddMoreBtn: "+ Añadir otra clave",
        byokCapVal: "{n} / día",
        byokCapHintLow: "Límite ahorrador: 5 000 peticiones/día por clave",
        byokCapHintFree: "Tope seguro para clave gratuita (10 000/día)",
        byokCapHintPaid: "Para clave de pago de Google AI Studio (Tier 1)",
        byokRotHintFail: "Usa la 1.ª clave hasta límite/error y pasa a respaldo",
        byokRotHintRR: "Alterna las claves para repartir la carga por minuto",
        ctxThresholdShort: "Umbral {pct}%",
        ctxHintBase: "Prompt del sistema, MCP, skills y resumen",
        ctxHintChat: "Tus mensajes y respuestas de IA",
        ctxHintTools: "Archivos leídos, terminal y herramientas",
        ctxHintMedia: "Capturas e imágenes adjuntas",
        ctxMiniBarHint: "Barra % compacta en la barra superior",
        ctxAutoDisabledHint: "Inactivo mientras la barra es visible",
        ctxAutoEnabledHint: "Mostrar aviso al alcanzar el umbral",
        autoUpdateHint: "Instalar nuevas versiones en segundo plano",
        btnCheckShort: "Buscar actualizaciones",
        btnInstallVer: "Instalar v{ver}",
        btnRestartShort: "Reiniciar",
        btnStarShort: "Estrella GitHub",
        btnSupportShort: "Apoyar",
        checkedAt: "revisado a las {time}",
        ctxAlertTitle: 'Contexto del chat al {pct}%',
        ctxAlertBody: '{used} / {limit} tokens usados. Pronto se compactará el historial — puedes ejecutar /compact.',
        ctxDismiss: 'Entendido',
        uxSection: 'Diseño y utilidades',
        chatWidth: 'Ancho de columna del chat',
        wDefault: 'Est.',
        wWide: '960px',
        wWider: '1200px',
        wFull: 'Máx',
        promptNav: 'Marcadores de mensajes',
        exportChat: "Exportar chat a Markdown",
        exporting: 'Exportando…',
        exported: '¡Exportado!',
        exportEmpty: 'No hay mensajes para exportar',
        navTitle: 'Tus mensajes en el chat',
        navTop: 'Arriba',
        navBottom: 'Abajo',
        navAll: 'Todos',
        navBookmarks: 'Marcadores',
        navNoBookmarks: 'Sin marcadores aún — pasa el cursor sobre cualquier mensaje o respuesta y pulsa el marcador.',
        navBmAdd: 'Guardar marcador',
        navBmRemove: 'Quitar marcador',
        navBmEditNote: 'Añadir / editar etiqueta',
        navBmNotePlaceholder: 'Etiqueta opcional (Enter para guardar)…',
        navBmSave: 'Guardar',
        navRoleUser: 'Tú',
        navRoleAgent: 'IA',
        updLatest: 'Versión actualizada',
        updAvailable: 'Actualización disponible v{ver}',
        updPending: 'Reinicio necesario',
        updHotDone: 'Actualizado a v{ver}',
        updChecking: 'Comprobando GitHub…',
        updVersionBadge: 'Versión: v{local} • GitHub: v{remote}',
        btnCheckUpdate: 'Buscar e instalar actualizaciones',
        btnRestart: 'Reiniciar AntiGravity',
        btnStar: 'Dar estrella en GitHub',
        btnSupport: 'Apoyar el proyecto (Tribute)',
        btnFeedback: 'Sugerir mejora / Reportar error',
        autoUpdate: 'Actualización automática',
        on: 'Sí',
        off: 'No',
        btnUninstall: 'Desinstalar toolkit…',
        uninstallWarn: 'Pulsa EN arriba para volver temporalmente al inglés. La desinstalación completa elimina el parche y reinicia AntiGravity limpio.',
        btnConfirmUninstall: 'Sí, desinstalar',
        btnCancel: 'Cancelar'
    },
    'pt-BR': {
        brand: 'AntiGravity Features (Toolkit)',
        tabToolkit: 'Ferramentas',
        tabUpdates: 'Atualizações',
        langMenuTitle: 'Idioma da interface',
        langAutoOs: 'auto SO',
        langLoading: 'Carregando idioma…',
        ctxSection: 'Monitor de contexto',
        ctxEnable: 'Monitorar memória do chat',
        ctxShowMiniBar: 'Mostrar mini barra antes do idioma',
        ctxAutoPopup: 'Alerta automático no limite',
        ctxThreshold: 'Limite de alerta',
        ctxTitle: 'Contexto do chat atual',
        ctxLoading: 'Atualizando contexto…',
        ctxNoChat: 'Abra um chat para ver o contexto ao vivo',
        ctxTokens: 'Tokens',
        ctxModel: 'Modelo',
        ctxCacheHit: 'Cache',
        ctxLastOut: 'Última resposta',
        ctxCopyCompact: 'Copiar /compact',
        ctxCopied: '/compact copiado!',
        ctxXray: "Raio-X do contexto",
        ctxCached: "Em cache",
        ctxFresh: "Novo",
        ctxSegBase: "Sistema",
        ctxSegChat: "Chat",
        ctxSegTools: "Ferram.",
        ctxSegMedia: "Imagens",
        ctxAfterCompact: "Após /compact",
        ctxFreed: "-{pct}% livre",
        starTitle: "Gostando do AntiGravity Features?",
        starBody: "Este toolkit é 100% gratuito e open source. Se está economizando seu tempo, uma estrela no GitHub ajuda muito o projeto!",
        starCta: "Dar estrela no GitHub",
        starAlready: "Já dei estrela",
        starThanks: "Obrigado pelo apoio!",
        ctxStatusOk: "Normal",
        ctxStatusWarn: "Moderado",
        ctxStatusCrit: "Compactar logo",
        ctxExpandDetails: "Expandir por categoria",
        ctxCollapseDetails: "Recolher detalhes",
        ctxRestartForBreakdown: "Reinicie a IDE para ver o detalhamento",
        searchChatsBtn: "Buscar chats",
        searchPlaceholder: "Buscar neste chat ou em todo o histórico…",
        searchScopeAll: "Todos",
        searchScopeCurrent: "Este chat",
        searchRoleAll: "Tudo",
        searchRoleUser: "Você",
        searchRoleAgent: "IA",
        searchSubagents: "Subagentes",
        searchHintEmpty: "Digite uma palavra, erro ou trecho de código para buscar",
        searchNoResults: "Nenhum resultado encontrado",
        searchCurrentBadge: "Atual",
        searchShowContext: "Contexto",
        searchHideContext: "Ocultar",
        searchOpenChat: "Abrir",
        searchCopy: "Copiar",
        searchCopied: "Copiado",
        searchRestartHint: "Reinicie a IDE uma vez para ativar a busca instantânea",
        searchMatchesMeta: "{count} resultados · {ms} ms",
        memSection: "Busca e memória",
        memSmartSearch: "Busca inteligente (BM25+)",
        memSmartSearchHint: "Flexões, frases naturais e skill MCP para agentes",
        memGraph: "Grafo de conexões",
        memGraphHint: "Liga chats por arquivos, símbolos e projetos (~3 ms)",
        searchRelatedBtn: "Conexões",
        searchRelatedTitle: "Relacionados a este chat",
        searchRelatedNone: "Nenhum chat conectado ainda",
        searchReasonCite: "link direto",
        searchReasonFiles: "arquivos",
        searchReasonSymbols: "código",
        searchReasonChain: "sessão",
        memVector: "Busca semântica IA",
        memVectorHint: "Encontra chats por significado e sinônimos (ONNX local)",
        vecFast: "Rápida · 130 MB",
        vecAccurate: "Precisa · 210 MB",
        vecNotInstalled: "Opcional · 0 MB antes de baixar",
        vecInstallingRt: "Instalando runtime ONNX local…",
        vecDownloading: "Baixando modelo… {pct}%",
        vecIndexing: "Indexando chats: {done}/{total} ({pct}%)",
        vecReady: "Pronto · {count} trechos",
        vecDownloadBtn: "Baixar e indexar",
        vecSyncBtn: "Sincronizar",
        vecRemoveBtn: "Remover modelo",
        searchAiBadge: "IA",
        searchHybridBadge: "Híbrido",
        searchRerankBadge: "Rerank",
        byokSection: "Gemini Decisions · BYOK",
        byokHint: "gemini-decision-1 · 10k RPD grátis · MCP e Rerank",
        byokOff: "OFF",
        byokQuotaLine: "{used} / {limit} RPD · reinicia em {reset}",
        byokLabelPh: "Ex: Principal — para diferenciar várias chaves",
        byokAddBtn: "Verificar e salvar chave",
        byokVerifying: "Verificando…",
        byokVerifiedOk: "✓ Chave verificada ({ms} ms)",
        byokRemoveKey: "Remover chave",
        byokRotation: "Troca entre chaves",
        byokFailover: "Failover",
        byokRoundRobin: "Alternado",
        byokDailyCap: "Limite diário por chave",
        byokRerank: "Reordenar busca",
        byokRerankHint: "Reavalia os 12 melhores chats com Gemini (1 req/busca)",
        hideUpgrade: "Ocultar banner Upgrade",
        hideUpgradeHint: "Oculta o cartão AI Ultra (link vai para a aba Info)",
        hideLangCapsule: "Ocultar seletor de idioma",
        hideLangCapsuleHint: "Oculta a cápsula superior (altere na aba Info)",
        btnInfoLang: "Idioma da interface",
        btnUpgradePlan: "Plano Google AI / Upgrade",
        btnWrapped: "Wrapped 2026 — Retrospectiva",
        btnWrappedSub: "100% local · 13 slides + PNG 1080×1920",
        byokExamplesTitle: "Não só busca: exemplos de prompts",
        byokExamplesSub: "Qualquer agente usa gemini_decide (0 tokens de saída)",
        byokEx1Lbl: "Perguntar como usar neste projeto",
        byokEx1Prompt: "Leia a skill antigravity-decisions, verifique minha cota com gemini_decision_status e sugira quais checagens ou roteamentos deste projeto mover para gemini_decide.",
        byokEx2Lbl: "Auditar git diff em 1 chamada",
        byokEx2Prompt: "Verifique meu git diff atual em uma chamada gemini_decide: chaves vazadas, SQL injection, logs esquecidos, breaking changes e nota de 1 a 5.",
        byokEx3Lbl: "QA visual em captura de tela",
        byokEx3Prompt: "Avalie screenshot.png direto do disco via gemini_decide (sem base64): sobreposição de texto, contraste e visibilidade do botão CTA.",
        byokEx4Lbl: "Checklist em PDF / contrato",
        byokEx4Prompt: "Analise document.pdf em uma chamada gemini_decide: renovação automática, multas, propriedade intelectual, taxas ocultas e risco de 1 a 5.",
        copiedShort: "Copiado",
        tabChat: "Chat",
        tabSearch: "Busca",
        tabAi: "IA",
        tabInfo: "Info",
        searchRerankSetupBtn: "Configurar →",
        searchRerankNeedKey: "Adicione uma chave grátis na aba IA",
        byokFreePill: "10k / dia",
        byokIntroDesc: "Chave grátis do Google AI Studio libera até 10.000 verificações/dia (0 tokens da sua cota) e Rerank na busca. Salva apenas no seu PC.",
        byokGetKeyLink: "Obter chave grátis no Google AI Studio ↗",
        byokKeyLbl: "Chave API do Google AI Studio",
        byokKeyPh: "Cole a chave AIza...",
        byokNameLbl: "Nome da chave (opcional)",
        byokAddMoreBtn: "+ Adicionar outra chave",
        byokCapVal: "{n} / dia",
        byokCapHintLow: "Limite econômico: 5.000 requisições/dia por chave",
        byokCapHintFree: "Teto seguro para chave grátis (10.000/dia)",
        byokCapHintPaid: "Para chave paga do Google AI Studio (Tier 1)",
        byokRotHintFail: "Usa a 1ª chave até limite/erro e muda para backup",
        byokRotHintRR: "Alterna entre chaves para dividir carga por minuto",
        ctxThresholdShort: "Limite {pct}%",
        ctxHintBase: "Prompt do sistema, MCP, skills e resumo",
        ctxHintChat: "Suas mensagens e respostas da IA",
        ctxHintTools: "Arquivos, terminal e logs de ferramentas",
        ctxHintMedia: "Capturas de tela e anexos visuais",
        ctxMiniBarHint: "Indicador % compacto na barra superior",
        ctxAutoDisabledHint: "Desativado enquanto o indicador está visível",
        ctxAutoEnabledHint: "Mostrar aviso ao atingir o limite",
        autoUpdateHint: "Instalar atualizações automaticamente",
        btnCheckShort: "Verificar atualizações",
        btnInstallVer: "Instalar v{ver}",
        btnRestartShort: "Reiniciar",
        btnStarShort: "Estrela GitHub",
        btnSupportShort: "Apoiar",
        checkedAt: "verificado às {time}",
        ctxAlertTitle: 'Contexto do chat em {pct}%',
        ctxAlertBody: '{used} / {limit} tokens usados. A compactação automática acontecerá em breve — use /compact.',
        ctxDismiss: 'Entendi',
        uxSection: 'Layout e utilitários',
        chatWidth: 'Largura da coluna do chat',
        wDefault: 'Padrão',
        wWide: '960px',
        wWider: '1200px',
        wFull: 'Máx',
        promptNav: 'Favoritos de mensagens',
        exportChat: "Exportar chat para Markdown",
        exporting: 'Exportando…',
        exported: 'Exportado!',
        exportEmpty: 'Nenhuma mensagem para exportar',
        navTitle: 'Seus prompts no chat',
        navTop: 'Topo',
        navBottom: 'Fim',
        navAll: 'Todos',
        navBookmarks: 'Favoritos',
        navNoBookmarks: 'Sem favoritos ainda — passe o mouse sobre qualquer mensagem ou resposta e clique no marcador.',
        navBmAdd: 'Salvar marcador',
        navBmRemove: 'Remover marcador',
        navBmEditNote: 'Adicionar / editar rótulo',
        navBmNotePlaceholder: 'Rótulo opcional (Enter para salvar)…',
        navBmSave: 'Salvar',
        navRoleUser: 'Você',
        navRoleAgent: 'IA',
        updLatest: 'Tudo atualizado',
        updAvailable: 'Atualização disponível v{ver}',
        updPending: 'Reinicialização necessária',
        updHotDone: 'Atualizado para v{ver}',
        updChecking: 'Verificando GitHub…',
        updVersionBadge: 'Versão: v{local} • GitHub: v{remote}',
        btnCheckUpdate: 'Verificar e instalar atualizações',
        btnRestart: 'Reiniciar AntiGravity',
        btnStar: 'Dar estrela no GitHub',
        btnSupport: 'Apoiar o projeto (Tribute)',
        btnFeedback: 'Sugerir ideia / Reportar erro',
        autoUpdate: 'Atualização automática',
        on: 'Ativ.',
        off: 'Desl.',
        btnUninstall: 'Desinstalar toolkit…',
        uninstallWarn: 'Clique em EN acima para voltar ao inglês temporariamente. A desinstalação completa remove o patch e reinicia o IDE limpo.',
        btnConfirmUninstall: 'Sim, desinstalar',
        btnCancel: 'Cancelar'
    },
    ja: {
        brand: 'AntiGravity Features (Toolkit)',
        tabToolkit: 'ツール',
        tabUpdates: '更新',
        langMenuTitle: '表示言語',
        langAutoOs: 'OS自動',
        langLoading: '言語を読み込み中…',
        ctxSection: 'コンテキスト使用量モニター',
        ctxEnable: 'チャットのコンテキストを監視',
        ctxShowMiniBar: '言語切替の前にミニバーを表示',
        ctxAutoPopup: 'しきい値到達時に自動通知',
        ctxThreshold: '通知しきい値',
        ctxTitle: '現在のチャットコンテキスト',
        ctxLoading: 'コンテキストを読み込み中…',
        ctxNoChat: 'チャットを開くと使用量を表示します',
        ctxTokens: 'トークン',
        ctxModel: 'モデル',
        ctxCacheHit: 'キャッシュ率',
        ctxLastOut: '前回の出力',
        ctxCopyCompact: '/compact をコピー',
        ctxCopied: '/compact をコピーしました',
        ctxXray: "コンテキスト内訳",
        ctxCached: "キャッシュ",
        ctxFresh: "新規入力",
        ctxSegBase: "システム",
        ctxSegChat: "会話",
        ctxSegTools: "ツール",
        ctxSegMedia: "画像",
        ctxAfterCompact: "/compact 後",
        ctxFreed: "-{pct}% 削減",
        starTitle: "AntiGravity Features はお役に立っていますか？",
        starBody: "完全無料・オープンソースのツールキットです。時短に役立っていれば、GitHub で Star をいただけると励みになります！",
        starCta: "GitHub で Star する",
        starAlready: "すでに Star 済み",
        starThanks: "応援ありがとうございます！",
        ctxStatusOk: "正常",
        ctxStatusWarn: "注意",
        ctxStatusCrit: "圧縮推奨",
        ctxExpandDetails: "内訳を展開",
        ctxCollapseDetails: "詳細を閉じる",
        ctxRestartForBreakdown: "カテゴリ別内訳を表示するにはIDEを再起動",
        searchChatsBtn: "チャット検索",
        searchPlaceholder: "現在のチャットや過去の全履歴を検索…",
        searchScopeAll: "すべて",
        searchScopeCurrent: "このチャット",
        searchRoleAll: "すべて",
        searchRoleUser: "あなた",
        searchRoleAgent: "AI",
        searchSubagents: "サブエージェント",
        searchHintEmpty: "キーワード・エラー・コード断片を入力して検索",
        searchNoResults: "一致する結果がありません",
        searchCurrentBadge: "現在",
        searchShowContext: "前後の文脈",
        searchHideContext: "閉じる",
        searchOpenChat: "開く",
        searchCopy: "コピー",
        searchCopied: "コピー済み",
        searchRestartHint: "高速全文検索を有効にするにはIDEを一度再起動してください",
        searchMatchesMeta: "{count}件一致 · {ms}ms",
        memSection: "検索とメモリ",
        memSmartSearch: "スマート検索 (BM25+)",
        memSmartSearchHint: "語形変化・自然な文章検索・エージェント用 MCP スキル",
        memGraph: "チャット関連グラフ",
        memGraphHint: "共通ファイル・シンボル・プロジェクトで関連付け (~3ms)",
        searchRelatedBtn: "関連",
        searchRelatedTitle: "このチャットに関連",
        searchRelatedNone: "関連チャットはまだありません",
        searchReasonCite: "直接リンク",
        searchReasonFiles: "ファイル",
        searchReasonSymbols: "コード",
        searchReasonChain: "セッション",
        memVector: "AIセマンティック検索",
        memVectorHint: "意味や類義語でチャットを検索（ローカルONNX）",
        vecFast: "高速 · 130 MB",
        vecAccurate: "高精度 · 210 MB",
        vecNotInstalled: "任意 · ダウンロード前は 0 MB",
        vecInstallingRt: "ローカルONNXランタイムを導入中…",
        vecDownloading: "モデルをダウンロード中… {pct}%",
        vecIndexing: "チャットを索引中: {done}/{total} ({pct}%)",
        vecReady: "準備完了 · {count} チャンク",
        vecDownloadBtn: "ダウンロード＆索引作成",
        vecSyncBtn: "同期",
        vecRemoveBtn: "モデルを削除",
        searchAiBadge: "AI",
        searchHybridBadge: "ハイブリッド",
        searchRerankBadge: "リランク",
        byokSection: "Gemini Decisions · BYOK",
        byokHint: "gemini-decision-1 · 10k RPD 無料 · MCP & リランク",
        byokOff: "OFF",
        byokQuotaLine: "{used} / {limit} RPD · {reset}後にリセット",
        byokLabelPh: "例: メイン（複数キーの区別用）",
        byokAddBtn: "検証してキーを保存",
        byokVerifying: "検証中…",
        byokVerifiedOk: "✓ キーを確認しました ({ms}ms)",
        byokRemoveKey: "キーを削除",
        byokRotation: "複数キーの切替方式",
        byokFailover: "フェイルオーバー",
        byokRoundRobin: "順番に切替",
        byokDailyCap: "1キーあたりの日次上限",
        byokRerank: "チャット検索リランク",
        byokRerankHint: "上位12件を Gemini で再評価（検索1回につき1リクエスト）",
        hideUpgrade: "アップグレード表示を隠す",
        hideUpgradeHint: "AI Ultra 案内を非表示（情報タブへ移動）",
        hideLangCapsule: "言語スイッチャーを隠す",
        hideLangCapsuleHint: "上部カプセルを非表示（情報タブから切替可）",
        btnInfoLang: "表示言語",
        btnUpgradePlan: "Google AI プラン / アップグレード",
        btnWrapped: "Wrapped 2026 — 年間まとめ",
        btnWrappedSub: "100% ローカル · 13スライド + 1080×1920 PNG",
        byokExamplesTitle: "検索だけじゃない：プロンプト例",
        byokExamplesSub: "全エージェントが gemini_decide を利用可能（出力0トークン）",
        byokEx1Lbl: "このプロジェクトでの活用法を聞く",
        byokEx1Prompt: "antigravity-decisions スキルを読み、gemini_decision_status で枠を確認した上で、このプロジェクトで gemini_decide に任せられる定型チェックを提案してください。",
        byokEx2Lbl: "git diff を1回で一括監査",
        byokEx2Prompt: "現在の git diff を1回の gemini_decide で確認してください：APIキー漏洩、SQLインジェクション、デバッグログ残留、破壊的変更、品質スコア1〜5。",
        byokEx3Lbl: "UIスクショのビジュアルQA",
        byokEx3Prompt: "screenshot.png をディスクから直接 gemini_decide で検証（base64不要）：文字の重なり、コントラスト、主要CTAボタンの視認性。",
        byokEx4Lbl: "PDF / 契約書チェックリスト",
        byokEx4Prompt: "document.pdf を1回の gemini_decide で評価：自動更新、違約金、知的財産権、隠れた手数料、リスク評価1〜5。",
        copiedShort: "完了",
        tabChat: "チャット",
        tabSearch: "検索",
        tabAi: "AI",
        tabInfo: "情報",
        searchRerankSetupBtn: "設定 →",
        searchRerankNeedKey: "AIタブで無料キーを追加してください",
        byokFreePill: "10k / 日",
        byokIntroDesc: "無料の Google AI Studio キーで1日10,000回の高速判定（メイン枠消費0）と検索リランクが使えます。キーはローカルPCのみに保存されます。",
        byokGetKeyLink: "Google AI Studio で無料キーを取得 ↗",
        byokKeyLbl: "Google AI Studio API キー",
        byokKeyPh: "AIza... キーを貼り付け",
        byokNameLbl: "キー名（任意）",
        byokAddMoreBtn: "+ 予備キーを追加",
        byokCapVal: "{n} / 日",
        byokCapHintLow: "節約上限：1キーあたり1日5,000回",
        byokCapHintFree: "無料キーの安全上限（無料枠 10,000回/日）",
        byokCapHintPaid: "有料 Google AI Studio キー向け (Tier 1)",
        byokRotHintFail: "1つ目が上限/エラーに達すると予備キーへ自動切替",
        byokRotHintRR: "キーを順番に使い分けて分あたりの負荷を分散",
        ctxThresholdShort: "しきい値 {pct}%",
        ctxHintBase: "システム指示・MCP・スキル・要約",
        ctxHintChat: "チャット送受信メッセージ",
        ctxHintTools: "ファイル・コマンド・ツールログ",
        ctxHintMedia: "スクリーンショット・添付画像",
        ctxMiniBarHint: "トップバーに％インジケーター表示",
        ctxAutoDisabledHint: "バー表示中は自動オフ",
        ctxAutoEnabledHint: "しきい値到達時に通知カード表示",
        autoUpdateHint: "最新版をバックグラウンド更新",
        btnCheckShort: "更新を確認",
        btnInstallVer: "v{ver} を導入",
        btnRestartShort: "再起動",
        btnStarShort: "GitHub Star",
        btnSupportShort: "支援する",
        checkedAt: "{time} 確認済",
        ctxAlertTitle: 'コンテキスト使用率 {pct}%',
        ctxAlertBody: '{used} / {limit} トークン使用中。まもなく自動圧縮されます。/compact の実行をおすすめします。',
        ctxDismiss: '閉じる',
        uxSection: 'チャット表示とツール',
        chatWidth: 'チャット欄の幅',
        wDefault: '標準',
        wWide: '960px',
        wWider: '1200px',
        wFull: '最大',
        promptNav: 'チャットメッセージのブックマーク',
        exportChat: "Markdownにエクスポート",
        exporting: '書き出し中…',
        exported: '保存しました!',
        exportEmpty: 'エクスポートするメッセージがありません',
        navTitle: 'このチャットの送信履歴',
        navTop: '先頭',
        navBottom: '末尾',
        navAll: 'すべて',
        navBookmarks: 'ブックマーク',
        navNoBookmarks: 'ブックマークはまだありません — チャットのメッセージや回答にカーソルを合わせて右のしおりを押してください。',
        navBmAdd: 'ブックマークに追加',
        navBmRemove: 'ブックマークを解除',
        navBmEditNote: 'メモを追加・編集',
        navBmNotePlaceholder: '任意のメモ（Enterで保存）…',
        navBmSave: '保存',
        navRoleUser: 'あなた',
        navRoleAgent: 'AI',
        updLatest: '最新バージョンです',
        updAvailable: 'アップデートあり v{ver}',
        updPending: '再起動が必要です',
        updHotDone: 'v{ver} に更新しました',
        updChecking: 'GitHubを確認中…',
        updVersionBadge: '現在: v{local} • GitHub: v{remote}',
        btnCheckUpdate: '更新を確認してインストール',
        btnRestart: 'AntiGravity を再起動',
        btnStar: 'GitHub でスターを付ける',
        btnSupport: 'プロジェクトを支援 (Tribute)',
        btnFeedback: '機能提案 / バグ報告',
        autoUpdate: 'GitHub から自動更新',
        on: 'オン',
        off: 'オフ',
        btnUninstall: 'ツールキットをアンインストール…',
        uninstallWarn: '一時的に英語へ戻すには上の EN を押してください。完全アンインストールはパッチとMCPを削除して再起動します。',
        btnConfirmUninstall: 'アンインストールする',
        btnCancel: 'キャンセル'
    },
    ko: {
        brand: 'AntiGravity Features (Toolkit)',
        tabToolkit: '도구',
        tabUpdates: '업데이트',
        langMenuTitle: '인터페이스 언어',
        langAutoOs: 'OS 자동',
        langLoading: '언어 불러오는 중…',
        ctxSection: '컨텍스트 창 모니터',
        ctxEnable: '채팅 컨텍스트 사용량 추적',
        ctxShowMiniBar: '언어 버튼 앞에 미니 바 표시',
        ctxAutoPopup: '임계값 도달 시 자동 알림',
        ctxThreshold: '알림 임계값',
        ctxTitle: '현재 채팅 컨텍스트',
        ctxLoading: '컨텍스트 불러오는 중…',
        ctxNoChat: '채팅을 열면 실시간 사용량이 표시됩니다',
        ctxTokens: '토큰',
        ctxModel: '모델',
        ctxCacheHit: '캐시 적중',
        ctxLastOut: '마지막 응답',
        ctxCopyCompact: '/compact 복사',
        ctxCopied: '/compact 복사됨!',
        ctxXray: "컨텍스트 구성",
        ctxCached: "캐시됨",
        ctxFresh: "신규",
        ctxSegBase: "시스템",
        ctxSegChat: "채팅",
        ctxSegTools: "도구",
        ctxSegMedia: "이미지",
        ctxAfterCompact: "/compact 후",
        ctxFreed: "-{pct}% 절감",
        starTitle: "AntiGravity Features가 도움이 되셨나요?",
        starBody: "100% 무료 오픈소스 툴킷입니다. 시간을 아껴 주었다면 GitHub에 Star를 눌러 응원해 주세요!",
        starCta: "GitHub에 Star 누르기",
        starAlready: "이미 눌렀어요",
        starThanks: "응원해 주셔서 감사합니다!",
        ctxStatusOk: "정상",
        ctxStatusWarn: "주의",
        ctxStatusCrit: "압축 권장",
        ctxExpandDetails: "항목별 펼치기",
        ctxCollapseDetails: "상세 접기",
        ctxRestartForBreakdown: "항목별 분석을 보려면 IDE를 재시작하세요",
        searchChatsBtn: "채팅 검색",
        searchPlaceholder: "현재 채팅 또는 전체 대화 기록 검색…",
        searchScopeAll: "전체 채팅",
        searchScopeCurrent: "현재 채팅",
        searchRoleAll: "전체",
        searchRoleUser: "나",
        searchRoleAgent: "AI",
        searchSubagents: "서브에이전트",
        searchHintEmpty: "키워드, 오류 메시지 또는 코드 조각을 입력하세요",
        searchNoResults: "검색 결과가 없습니다",
        searchCurrentBadge: "현재",
        searchShowContext: "문맥 보기",
        searchHideContext: "접기",
        searchOpenChat: "열기",
        searchCopy: "복사",
        searchCopied: "복사됨",
        searchRestartHint: "초고속 전체 검색을 활성화하려면 IDE를 한 번 재시작하세요",
        searchMatchesMeta: "{count}건 일치 · {ms}ms",
        memSection: "검색 및 메모리",
        memSmartSearch: "스마트 검색 (BM25+)",
        memSmartSearchHint: "어형 변화, 자연어 문구 및 에이전트 MCP 스킬",
        memGraph: "채팅 관계 그래프",
        memGraphHint: "공통 파일, 코드 심볼, 프로젝트로 대화 연결 (~3ms)",
        searchRelatedBtn: "연결",
        searchRelatedTitle: "이 채팅과 관련된 대화",
        searchRelatedNone: "연결된 대화가 아직 없습니다",
        searchReasonCite: "직접 링크",
        searchReasonFiles: "파일",
        searchReasonSymbols: "코드",
        searchReasonChain: "세션",
        memVector: "AI 시맨틱 검색",
        memVectorHint: "의미와 유의어로 대화 검색 (로컬 ONNX)",
        vecFast: "빠름 · 130 MB",
        vecAccurate: "정밀 · 210 MB",
        vecNotInstalled: "선택 사항 · 다운로드 전 0 MB",
        vecInstallingRt: "로컬 ONNX 런타임 설치 중…",
        vecDownloading: "모델 다운로드 중… {pct}%",
        vecIndexing: "대화 인덱싱 중: {done}/{total} ({pct}%)",
        vecReady: "준비됨 · {count}개 청크",
        vecDownloadBtn: "다운로드 및 인덱싱",
        vecSyncBtn: "동기화",
        vecRemoveBtn: "모델 제거",
        searchAiBadge: "AI",
        searchHybridBadge: "하이브리드",
        searchRerankBadge: "리랭크",
        byokSection: "Gemini Decisions · BYOK",
        byokHint: "gemini-decision-1 · 10k RPD 무료 · MCP & 리랭크",
        byokOff: "OFF",
        byokQuotaLine: "{used} / {limit} RPD · {reset} 후 초기화",
        byokLabelPh: "예: 기본 — 여러 키 구분용",
        byokAddBtn: "검증 및 키 저장",
        byokVerifying: "검증 중…",
        byokVerifiedOk: "✓ 키 확인됨 ({ms}ms)",
        byokRemoveKey: "키 삭제",
        byokRotation: "키 전환 방식",
        byokFailover: "페일오버",
        byokRoundRobin: "순환 사용",
        byokDailyCap: "키당 일일 한도",
        byokRerank: "채팅 검색 리랭크",
        byokRerankHint: "상위 12건을 Gemini로 재정렬 (검색당 1회 요청)",
        hideUpgrade: "업그레이드 배너 숨기기",
        hideUpgradeHint: "AI Ultra 안내 숨김 (정보 탭으로 링크 이동)",
        hideLangCapsule: "언어 전환 캡슐 숨기기",
        hideLangCapsuleHint: "상단 언어 버튼 숨김 (정보 탭에서 전환 가능)",
        btnInfoLang: "인터페이스 언어",
        btnUpgradePlan: "Google AI 요금제 / 업그레이드",
        btnWrapped: "Wrapped 2026 — 연말 결산",
        btnWrappedSub: "100% 로컬 · 13장 스토리 + 1080×1920 PNG",
        byokExamplesTitle: "검색 외 활용: 프롬프트 예시",
        byokExamplesSub: "모든 에이전트가 gemini_decide 호출 가능 (출력 0토큰)",
        byokEx1Lbl: "프로젝트 맞춤 활용법 물어보기",
        byokEx1Prompt: "antigravity-decisions 스킬을 읽고 gemini_decision_status로 할당량을 확인한 뒤, 이 프로젝트에서 gemini_decide로 넘길 수 있는 반복 검증을 추천해 줘.",
        byokEx2Lbl: "git diff 1회 일괄 감사",
        byokEx2Prompt: "현재 git diff를 gemini_decide 한 번의 호출로 검사해 줘: API 키 노출, SQL 인젝션, 남은 디버그 로그, 호환성 깨짐 여부, 코드 품질 1~5점.",
        byokEx3Lbl: "UI 스크린샷 시각 QA",
        byokEx3Prompt: "screenshot.png를 디스크에서 바로 gemini_decide로 검사(base64 없이): 텍스트 겹침, 대비 가독성, 주요 CTA 버튼 표시 여부.",
        byokEx4Lbl: "PDF / 문서 체크리스트",
        byokEx4Prompt: "document.pdf를 gemini_decide 1회 호출로 점검: 자동 갱신, 위약금, 지식재산권, 숨은 비용, 리스크 점수 1~5.",
        copiedShort: "복사됨",
        tabChat: "채팅",
        tabSearch: "검색",
        tabAi: "AI",
        tabInfo: "정보",
        searchRerankSetupBtn: "설정 →",
        searchRerankNeedKey: "AI 탭에서 무료 키를 추가하세요",
        byokFreePill: "10k / 일",
        byokIntroDesc: "무료 Google AI Studio 키로 하루 10,000회 빠른 판정(기본 할당량 0 소모)과 검색 리랭크를 사용합니다. 키는 로컬 PC에만 저장됩니다.",
        byokGetKeyLink: "Google AI Studio에서 무료 키 발급 ↗",
        byokKeyLbl: "Google AI Studio API 키",
        byokKeyPh: "AIza... 키 붙여넣기",
        byokNameLbl: "키 이름 (선택 사항)",
        byokAddMoreBtn: "+ 예비 키 추가",
        byokCapVal: "{n} / 일",
        byokCapHintLow: "절약 한도: 키당 하루 5,000회 요청",
        byokCapHintFree: "무료 키 안전 상한 (무료 한도 10,000회/일)",
        byokCapHintPaid: "유료 Google AI Studio 키용 (Tier 1)",
        byokRotHintFail: "1번 키 한도/오류 시 예비 키로 자동 전환",
        byokRotHintRR: "키를 번갈아 사용해 분당 부하를 분산",
        ctxThresholdShort: "기준 {pct}%",
        ctxHintBase: "시스템 프롬프트, MCP, 스킬 및 요약",
        ctxHintChat: "사용자 메시지 및 AI 응답",
        ctxHintTools: "읽은 파일, 터미널 및 도구 로그",
        ctxHintMedia: "스크린샷 및 이미지 첨부",
        ctxMiniBarHint: "상단 바에 % 미니 인디케이터 표시",
        ctxAutoDisabledHint: "상단 표시줄이 켜져 있으면 비활성",
        ctxAutoEnabledHint: "기준 도달 시 알림 카드 표시",
        autoUpdateHint: "새 버전을 조용히 자동 설치",
        btnCheckShort: "업데이트 확인",
        btnInstallVer: "v{ver} 설치",
        btnRestartShort: "재시작",
        btnStarShort: "GitHub Star",
        btnSupportShort: "후원하기",
        checkedAt: "{time} 확인됨",
        ctxAlertTitle: '채팅 컨텍스트 {pct}% 도달',
        ctxAlertBody: '{used} / {limit} 토큰 사용 중. 곧 자동 압축이 실행됩니다 — /compact 를 실행할 수 있습니다.',
        ctxDismiss: '닫기',
        uxSection: '채팅 레이아웃 및 도구',
        chatWidth: '채팅 열 너비',
        wDefault: '기본',
        wWide: '960px',
        wWider: '1200px',
        wFull: '최대',
        promptNav: '채팅 메시지 북마크',
        exportChat: "Markdown으로 내보내기",
        exporting: '내보내는 중…',
        exported: '내보내기 완료!',
        exportEmpty: '내보낼 메시지가 없습니다',
        navTitle: '대화 프롬프트 목록',
        navTop: '맨 위',
        navBottom: '맨 아래',
        navAll: '전체',
        navBookmarks: '북마크',
        navNoBookmarks: '아직 북마크가 없습니다 — 채팅 메시지나 AI 답변 위에 마우스를 올리고 오른쪽 북마크 아이콘을 누르세요.',
        navBmAdd: '북마크 추가',
        navBmRemove: '북마크 제거',
        navBmEditNote: '메모 추가 / 편집',
        navBmNotePlaceholder: '선택 메모 (Enter로 저장)…',
        navBmSave: '저장',
        navRoleUser: '나',
        navRoleAgent: 'AI',
        updLatest: '최신 버전입니다',
        updAvailable: '업데이트 가능 v{ver}',
        updPending: '재시작 필요',
        updHotDone: 'v{ver} 업데이트 완료',
        updChecking: 'GitHub 확인 중…',
        updVersionBadge: '버전: v{local} • GitHub: v{remote}',
        btnCheckUpdate: '업데이트 확인 및 설치',
        btnRestart: 'AntiGravity 재시작',
        btnStar: 'GitHub에서 스타 누르기',
        btnSupport: '프로젝트 후원 (Tribute)',
        btnFeedback: '기능 제안 / 버그 신고',
        autoUpdate: 'GitHub 자동 업데이트',
        on: '켜짐',
        off: '꺼짐',
        btnUninstall: '툴킷 제거…',
        uninstallWarn: '일시적으로 영어로 돌리려면 상단 EN을 누르세요. 완전 제거 시 패치와 MCP 서버가 삭제되고 재시작됩니다.',
        btnConfirmUninstall: '제거 확인',
        btnCancel: '취소'
    },
    de: {
        brand: 'AntiGravity Features (Toolkit)',
        tabToolkit: 'Werkzeuge',
        tabUpdates: 'Updates',
        langMenuTitle: 'Oberflächensprache',
        langAutoOs: 'OS auto',
        langLoading: 'Sprache wird geladen…',
        ctxSection: 'Kontextfenster-Monitor',
        ctxEnable: 'Chat-Kontext überwachen',
        ctxShowMiniBar: 'Minileiste vor Sprachauswahl',
        ctxAutoPopup: 'Auto-Warnung bei Schwellenwert',
        ctxThreshold: 'Warnschwelle',
        ctxTitle: 'Aktueller Chat-Kontext',
        ctxLoading: 'Kontext wird aktualisiert…',
        ctxNoChat: 'Chat öffnen für Live-Kontextdaten',
        ctxTokens: 'Tokens',
        ctxModel: 'Modell',
        ctxCacheHit: 'Cache-Treffer',
        ctxLastOut: 'Letzte Antwort',
        ctxCopyCompact: '/compact kopieren',
        ctxCopied: '/compact kopiert!',
        ctxXray: "Kontext-Aufschlüsselung",
        ctxCached: "Gecacht",
        ctxFresh: "Neu",
        ctxSegBase: "System",
        ctxSegChat: "Chat",
        ctxSegTools: "Tools",
        ctxSegMedia: "Bilder",
        ctxAfterCompact: "Nach /compact",
        ctxFreed: "-{pct}% frei",
        starTitle: "Gefällt dir AntiGravity Features?",
        starBody: "Dieses Toolkit ist 100% kostenlos & Open Source. Wenn es dir Zeit spart, hilft ein Stern auf GitHub dem Projekt enorm!",
        starCta: "Auf GitHub bewerten",
        starAlready: "Schon vergeben",
        starThanks: "Vielen Dank für deine Unterstützung!",
        ctxStatusOk: "Normal",
        ctxStatusWarn: "Mittel",
        ctxStatusCrit: "Bald komprimieren",
        ctxExpandDetails: "Details aufklappen",
        ctxCollapseDetails: "Details einklappen",
        ctxRestartForBreakdown: "IDE für Kategorie-Aufschlüsselung neu starten",
        searchChatsBtn: "Chats durchsuchen",
        searchPlaceholder: "In diesem Chat oder allen früheren Chats suchen…",
        searchScopeAll: "Alle Chats",
        searchScopeCurrent: "Dieser Chat",
        searchRoleAll: "Alle",
        searchRoleUser: "Du",
        searchRoleAgent: "KI",
        searchSubagents: "Subagenten",
        searchHintEmpty: "Suchbegriff, Fehler oder Codeausschnitt eingeben",
        searchNoResults: "Keine Treffer gefunden",
        searchCurrentBadge: "Aktuell",
        searchShowContext: "Kontext",
        searchHideContext: "Ausblenden",
        searchOpenChat: "Öffnen",
        searchCopy: "Kopieren",
        searchCopied: "Kopiert",
        searchRestartHint: "IDE einmal neu starten, um die Sofortsuche zu aktivieren",
        searchMatchesMeta: "{count} Treffer · {ms} ms",
        memSection: "Suche & Speicher",
        memSmartSearch: "Intelligente Suche (BM25+)",
        memSmartSearchHint: "Wortformen, lange Phrasen & MCP-Skill für Agenten",
        memGraph: "Chat-Beziehungsgraph",
        memGraphHint: "Verknüpft Chats über Dateien, Symbole & Projekte (~3 ms)",
        searchRelatedBtn: "Links",
        searchRelatedTitle: "Mit diesem Chat verknüpft",
        searchRelatedNone: "Noch keine verknüpften Chats",
        searchReasonCite: "direkter Link",
        searchReasonFiles: "Dateien",
        searchReasonSymbols: "Code",
        searchReasonChain: "Sitzung",
        memVector: "KI-Semantiksuche",
        memVectorHint: "Findet Chats nach Bedeutung & Synonymen (lokales ONNX)",
        vecFast: "Schnell · 130 MB",
        vecAccurate: "Präzise · 210 MB",
        vecNotInstalled: "Optional · 0 MB bis Download",
        vecInstallingRt: "Installiere lokale ONNX-Runtime…",
        vecDownloading: "Lade Modell… {pct}%",
        vecIndexing: "Indiziere Chats: {done}/{total} ({pct}%)",
        vecReady: "Bereit · {count} Abschnitte",
        vecDownloadBtn: "Herunterladen & indizieren",
        vecSyncBtn: "Sync",
        vecRemoveBtn: "Modell entfernen",
        searchAiBadge: "KI",
        searchHybridBadge: "Hybrid",
        searchRerankBadge: "Rerank",
        byokSection: "Gemini Decisions · BYOK",
        byokHint: "gemini-decision-1 · 10k RPD frei · MCP & Rerank",
        byokOff: "AUS",
        byokQuotaLine: "{used} / {limit} RPD · Reset in {reset}",
        byokLabelPh: "z. B. Hauptkey — zur Unterscheidung mehrerer Keys",
        byokAddBtn: "Prüfen & Schlüssel speichern",
        byokVerifying: "Prüfe…",
        byokVerifiedOk: "✓ Schlüssel gültig ({ms} ms)",
        byokRemoveKey: "Schlüssel entfernen",
        byokRotation: "Wechsel zwischen Schlüsseln",
        byokFailover: "Failover",
        byokRoundRobin: "Abwechselnd",
        byokDailyCap: "Tageslimit pro Schlüssel",
        byokRerank: "Suche neu bewerten",
        byokRerankHint: "Sortiert Top-12-Chats mit Gemini neu (1 Anfrage/Suche)",
        hideUpgrade: "Upgrade-Banner ausblenden",
        hideUpgradeHint: "Blendet AI Ultra Hinweis aus (Link im Info-Tab)",
        hideLangCapsule: "Sprachumschalter ausblenden",
        hideLangCapsuleHint: "Blendet die obere Kapsel aus (Wechsel im Info-Tab)",
        btnInfoLang: "Oberflächensprache",
        btnUpgradePlan: "Google AI Tarif / Upgrade",
        btnWrapped: "Wrapped 2026 — Jahresrückblick",
        btnWrappedSub: "100% lokal · 13 Slides + 1080×1920 PNG",
        byokExamplesTitle: "Nicht nur Suche: Prompt-Beispiele",
        byokExamplesSub: "Jeder Agent nutzt gemini_decide (0 Output-Tokens)",
        byokEx1Lbl: "Agent nach Projekt-Ideen fragen",
        byokEx1Prompt: "Lies den Skill antigravity-decisions, prüfe mein Kontingent mit gemini_decision_status und schlage Routine-Checks vor, die wir in diesem Projekt an gemini_decide auslagern können.",
        byokEx2Lbl: "git diff in 1 Aufruf prüfen",
        byokEx2Prompt: "Prüfe mein aktuelles git diff in einem gemini_decide-Aufruf: geleakte API-Keys, SQL-Injection, vergessene Logs, Breaking Changes und Bewertung 1–5.",
        byokEx3Lbl: "Visuelles QA für UI-Screenshot",
        byokEx3Prompt: "Prüfe screenshot.png direkt von der Festplatte via gemini_decide (ohne base64): keine Textüberlappung, guter Kontrast, klarer CTA-Button.",
        byokEx4Lbl: "Checkliste für PDF / Dokument",
        byokEx4Prompt: "Bewerte document.pdf in einem gemini_decide-Aufruf: automatische Verlängerung, Vertragsstrafen, IP-Rechte, versteckte Kosten, Risiko 1–5.",
        copiedShort: "Kopiert",
        tabChat: "Chat",
        tabSearch: "Suche",
        tabAi: "KI",
        tabInfo: "Info",
        searchRerankSetupBtn: "Einrichten →",
        searchRerankNeedKey: "Kostenlosen Key im Tab KI hinzufügen",
        byokFreePill: "10k / Tag",
        byokIntroDesc: "Kostenloser Google AI Studio Key liefert bis zu 10.000 schnelle Prüfungen/Tag (0 Hauptkontingent) und Such-Rerank. Nur lokal gespeichert.",
        byokGetKeyLink: "Kostenlosen Key bei Google AI Studio holen ↗",
        byokKeyLbl: "Google AI Studio API-Schlüssel",
        byokKeyPh: "AIza...-Schlüssel einfügen",
        byokNameLbl: "Schlüsselname (optional)",
        byokAddMoreBtn: "+ Weiteren Schlüssel hinzufügen",
        byokCapVal: "{n} / Tag",
        byokCapHintLow: "Sparsames Limit: 5.000 Anfragen/Tag pro Key",
        byokCapHintFree: "Sicheres Limit für kostenlosen Key (10.000/Tag)",
        byokCapHintPaid: "Für bezahlten Google AI Studio Key (Tier 1)",
        byokRotHintFail: "Nutzt 1. Key bis Limit/Fehler, wechselt dann auf Backup",
        byokRotHintRR: "Wechselt Keys reihum, um Minutenlast zu verteilen",
        ctxThresholdShort: "Grenze {pct}%",
        ctxHintBase: "System-Prompt, MCP, Skills & Zusammenfassung",
        ctxHintChat: "Deine Nachrichten & KI-Antworten",
        ctxHintTools: "Dateien, Terminal & Tool-Logs",
        ctxHintMedia: "Screenshots & Bildanhänge",
        ctxMiniBarHint: "Kompakte %-Anzeige in der Kopfleiste",
        ctxAutoDisabledHint: "Deaktiviert, solange Leiste sichtbar ist",
        ctxAutoEnabledHint: "Hinweis bei Erreichen der Grenze",
        autoUpdateHint: "Neue Versionen im Hintergrund installieren",
        btnCheckShort: "Updates prüfen",
        btnInstallVer: "v{ver} installieren",
        btnRestartShort: "Neustart",
        btnStarShort: "GitHub-Stern",
        btnSupportShort: "Unterstützen",
        checkedAt: "geprüft um {time}",
        ctxAlertTitle: 'Chat-Kontext bei {pct}%',
        ctxAlertBody: '{used} / {limit} Tokens belegt. Bald erfolgt automatische Komprimierung — /compact empfohlen.',
        ctxDismiss: 'OK',
        uxSection: 'Chat-Layout & Tools',
        chatWidth: 'Chat-Spaltenbreite',
        wDefault: 'Std',
        wWide: '960px',
        wWider: '1200px',
        wFull: 'Voll',
        promptNav: 'Chat-Lesezeichen',
        exportChat: "Chat als Markdown exportieren",
        exporting: 'Exportiere…',
        exported: 'Exportiert!',
        exportEmpty: 'Keine Nachrichten zum Exportieren',
        navTitle: 'Deine Prompts im Chat',
        navTop: 'Oben',
        navBottom: 'Unten',
        navAll: 'Alle',
        navBookmarks: 'Lesezeichen',
        navNoBookmarks: 'Noch keine Lesezeichen — fahre über eine Nachricht oder Antwort im Chat und klicke rechts auf das Lesezeichen.',
        navBmAdd: 'Lesezeichen setzen',
        navBmRemove: 'Lesezeichen entfernen',
        navBmEditNote: 'Notiz hinzufügen / bearbeiten',
        navBmNotePlaceholder: 'Optionale Notiz (Enter zum Speichern)…',
        navBmSave: 'Speichern',
        navRoleUser: 'Du',
        navRoleAgent: 'KI',
        updLatest: 'Aktuelle Version installiert',
        updAvailable: 'Update verfügbar v{ver}',
        updPending: 'Neustart erforderlich',
        updHotDone: 'Auf v{ver} aktualisiert',
        updChecking: 'Prüfe GitHub…',
        updVersionBadge: 'Version: v{local} • GitHub: v{remote}',
        btnCheckUpdate: 'Updates prüfen & installieren',
        btnRestart: 'AntiGravity neu starten',
        btnStar: 'Auf GitHub mit Stern unterstützen',
        btnSupport: 'Projekt unterstützen (Tribute)',
        btnFeedback: 'Idee vorschlagen / Fehler melden',
        autoUpdate: 'Auto-Update von GitHub',
        on: 'Ein',
        off: 'Aus',
        btnUninstall: 'Toolkit deinstallieren…',
        uninstallWarn: 'Klicke oben auf EN für Englisch. Vollständige Deinstallation entfernt Patch & MCP-Server und startet sauber neu.',
        btnConfirmUninstall: 'Ja, entfernen',
        btnCancel: 'Abbrechen'
    },
    fr: {
        brand: 'AntiGravity Features (Toolkit)',
        tabToolkit: 'Outils',
        tabUpdates: 'Mises à jour',
        langMenuTitle: "Langue de l'interface",
        langAutoOs: 'auto OS',
        langLoading: 'Chargement…',
        ctxSection: 'Moniteur de contexte',
        ctxEnable: 'Suivre la mémoire du chat',
        ctxShowMiniBar: 'Mini barre avant la langue',
        ctxAutoPopup: 'Alerte auto au seuil choisi',
        ctxThreshold: "Seuil d'alerte",
        ctxTitle: 'Contexte du chat actuel',
        ctxLoading: 'Mise à jour du contexte…',
        ctxNoChat: 'Ouvrez un chat pour voir le contexte',
        ctxTokens: 'Tokens',
        ctxModel: 'Modèle',
        ctxCacheHit: 'Cache',
        ctxLastOut: 'Dernière réponse',
        ctxCopyCompact: 'Copier /compact',
        ctxCopied: '/compact copié !',
        ctxXray: "Détail du contexte",
        ctxCached: "En cache",
        ctxFresh: "Nouveau",
        ctxSegBase: "Système",
        ctxSegChat: "Chat",
        ctxSegTools: "Outils",
        ctxSegMedia: "Images",
        ctxAfterCompact: "Après /compact",
        ctxFreed: "-{pct}% libéré",
        starTitle: "Vous aimez AntiGravity Features ?",
        starBody: "Ce toolkit est 100% gratuit et open source. S'il vous fait gagner du temps, une étoile sur GitHub aide beaucoup le projet !",
        starCta: "Mettre une étoile",
        starAlready: "Déjà fait",
        starThanks: "Merci pour votre soutien !",
        ctxStatusOk: "Normal",
        ctxStatusWarn: "Modéré",
        ctxStatusCrit: "Compacter bientôt",
        ctxExpandDetails: "Afficher le détail",
        ctxCollapseDetails: "Masquer le détail",
        ctxRestartForBreakdown: "Relancez l'IDE pour le détail par catégorie",
        searchChatsBtn: "Rechercher dans les chats",
        searchPlaceholder: "Rechercher dans ce chat ou tout l'historique…",
        searchScopeAll: "Tous",
        searchScopeCurrent: "Ce chat",
        searchRoleAll: "Tout",
        searchRoleUser: "Vous",
        searchRoleAgent: "IA",
        searchSubagents: "Sous-agents",
        searchHintEmpty: "Saisissez un mot-clé, une erreur ou un extrait de code",
        searchNoResults: "Aucun résultat",
        searchCurrentBadge: "Actuel",
        searchShowContext: "Contexte",
        searchHideContext: "Masquer",
        searchOpenChat: "Ouvrir",
        searchCopy: "Copier",
        searchCopied: "Copié",
        searchRestartHint: "Relancez l'IDE une fois pour activer la recherche rapide",
        searchMatchesMeta: "{count} résultats · {ms} ms",
        memSection: "Recherche & mémoire",
        memSmartSearch: "Recherche intelligente (BM25+)",
        memSmartSearchHint: "Variantes, phrases naturelles et skill MCP agent",
        memGraph: "Graphe de relations",
        memGraphHint: "Relie les chats par fichiers, symboles et projets (~3 ms)",
        searchRelatedBtn: "Liens",
        searchRelatedTitle: "Liés à ce chat",
        searchRelatedNone: "Aucun chat lié pour le moment",
        searchReasonCite: "lien direct",
        searchReasonFiles: "fichiers",
        searchReasonSymbols: "code",
        searchReasonChain: "session",
        memVector: "Recherche sémantique IA",
        memVectorHint: "Trouve par sens et synonymes (ONNX local)",
        vecFast: "Rapide · 130 Mo",
        vecAccurate: "Précise · 210 Mo",
        vecNotInstalled: "Optionnel · 0 Mo avant téléchargement",
        vecInstallingRt: "Installation du moteur ONNX local…",
        vecDownloading: "Téléchargement du modèle… {pct}%",
        vecIndexing: "Indexation : {done}/{total} ({pct}%)",
        vecReady: "Prêt · {count} extraits",
        vecDownloadBtn: "Télécharger et indexer",
        vecSyncBtn: "Synchroniser",
        vecRemoveBtn: "Supprimer le modèle",
        searchAiBadge: "IA",
        searchHybridBadge: "Hybride",
        searchRerankBadge: "Rerank",
        byokSection: "Gemini Decisions · BYOK",
        byokHint: "gemini-decision-1 · 10k RPD gratuit · MCP & Rerank",
        byokOff: "OFF",
        byokQuotaLine: "{used} / {limit} RPD · réinit. dans {reset}",
        byokLabelPh: "Ex. Principal — pour distinguer plusieurs clés",
        byokAddBtn: "Vérifier et enregistrer",
        byokVerifying: "Vérification…",
        byokVerifiedOk: "✓ Clé vérifiée ({ms} ms)",
        byokRemoveKey: "Supprimer la clé",
        byokRotation: "Basculement entre clés",
        byokFailover: "Secours",
        byokRoundRobin: "Alternance",
        byokDailyCap: "Limite quotidienne par clé",
        byokRerank: "Réordonner la recherche",
        byokRerankHint: "Affine le top 12 des chats via Gemini (1 requête)",
        hideUpgrade: "Masquer la bannière Upgrade",
        hideUpgradeHint: "Cache la carte AI Ultra (lien déplacé dans Info)",
        hideLangCapsule: "Masquer le sélecteur de langue",
        hideLangCapsuleHint: "Cache la capsule en haut (accessible dans Info)",
        btnInfoLang: "Langue de l'interface",
        btnUpgradePlan: "Forfait Google AI / Upgrade",
        btnWrapped: "Wrapped 2026 — Rétrospective",
        btnWrappedSub: "100% local · 13 slides + PNG 1080×1920",
        byokExamplesTitle: "Pas que la recherche : exemples",
        byokExamplesSub: "Tout agent peut appeler gemini_decide (0 token généré)",
        byokEx1Lbl: "Demander les usages pour ce projet",
        byokEx1Prompt: "Lis le skill antigravity-decisions, vérifie mon quota via gemini_decision_status et propose quelles vérifications de routine déléguer à gemini_decide dans ce projet.",
        byokEx2Lbl: "Auditer git diff en 1 appel",
        byokEx2Prompt: "Passe mon git diff actuel dans un seul appel gemini_decide : clés API exposées, injection SQL, logs oubliés, changements cassants et note de 1 à 5.",
        byokEx3Lbl: "QA visuel d’une capture UI",
        byokEx3Prompt: "Vérifie screenshot.png depuis le disque via gemini_decide (sans base64) : aucun chevauchement de texte, contraste lisible et bouton CTA visible.",
        byokEx4Lbl: "Checklist sur PDF / document",
        byokEx4Prompt: "Évalue document.pdf en un appel gemini_decide : renouvellement auto, pénalités, propriété intellectuelle, frais cachés et risque de 1 à 5.",
        copiedShort: "Copié",
        tabChat: "Chat",
        tabSearch: "Rech.",
        tabAi: "IA",
        tabInfo: "Info",
        searchRerankSetupBtn: "Configurer →",
        searchRerankNeedKey: "Ajoutez une clé gratuite dans l'onglet IA",
        byokFreePill: "10k / j",
        byokIntroDesc: "Une clé Google AI Studio gratuite offre 10 000 évaluations/jour (0 quota principal) et le Rerank de recherche. Stockée uniquement sur votre PC.",
        byokGetKeyLink: "Obtenir une clé gratuite sur Google AI Studio ↗",
        byokKeyLbl: "Clé API Google AI Studio",
        byokKeyPh: "Coller la clé AIza...",
        byokNameLbl: "Nom de la clé (facultatif)",
        byokAddMoreBtn: "+ Ajouter une autre clé",
        byokCapVal: "{n} / j",
        byokCapHintLow: "Limite économe : 5 000 requêtes/jour par clé",
        byokCapHintFree: "Plafond sûr pour une clé gratuite (10 000/jour)",
        byokCapHintPaid: "Pour une clé Google AI Studio payante (Tier 1)",
        byokRotHintFail: "Utilise la 1re clé jusqu'à la limite/erreur, puis bascule",
        byokRotHintRR: "Alterne les clés pour répartir la charge par minute",
        ctxThresholdShort: "Seuil {pct}%",
        ctxHintBase: "Prompt système, MCP, skills et résumé",
        ctxHintChat: "Vos messages et réponses IA",
        ctxHintTools: "Fichiers lus, terminal et outils",
        ctxHintMedia: "Captures et images jointes",
        ctxMiniBarHint: "Indicateur % compact dans la barre",
        ctxAutoDisabledHint: "Désactivé tant que la barre est visible",
        ctxAutoEnabledHint: "Afficher une alerte au seuil défini",
        autoUpdateHint: "Installer les mises à jour en silence",
        btnCheckShort: "Vérifier les mises à jour",
        btnInstallVer: "Installer v{ver}",
        btnRestartShort: "Relancer",
        btnStarShort: "Étoile GitHub",
        btnSupportShort: "Soutenir",
        checkedAt: "vérifié à {time}",
        ctxAlertTitle: 'Contexte du chat à {pct}%',
        ctxAlertBody: '{used} / {limit} tokens utilisés. Compression automatique imminente — utilisez /compact.',
        ctxDismiss: 'Fermer',
        uxSection: 'Mise en page et outils',
        chatWidth: 'Largeur de la colonne',
        wDefault: 'Std',
        wWide: '960px',
        wWider: '1200px',
        wFull: 'Max',
        promptNav: 'Signets des messages du chat',
        exportChat: "Exporter en Markdown",
        exporting: 'Export…',
        exported: 'Exporté !',
        exportEmpty: 'Aucun message à exporter',
        navTitle: 'Vos messages dans ce chat',
        navTop: 'Haut',
        navBottom: 'Bas',
        navAll: 'Tous',
        navBookmarks: 'Signets',
        navNoBookmarks: 'Aucun signet — survolez un message ou une réponse dans le chat et cliquez sur le marque-page à droite.',
        navBmAdd: 'Ajouter aux signets',
        navBmRemove: 'Retirer des signets',
        navBmEditNote: 'Ajouter / modifier un libellé',
        navBmNotePlaceholder: 'Libellé facultatif (Entrée pour enregistrer)…',
        navBmSave: 'Enregistrer',
        navRoleUser: 'Vous',
        navRoleAgent: 'IA',
        updLatest: 'À jour',
        updAvailable: 'Mise à jour disponible v{ver}',
        updPending: 'Redémarrage requis',
        updHotDone: 'Mis à jour vers v{ver}',
        updChecking: 'Vérification GitHub…',
        updVersionBadge: 'Version : v{local} • GitHub : v{remote}',
        btnCheckUpdate: 'Vérifier et installer',
        btnRestart: 'Redémarrer AntiGravity',
        btnStar: 'Mettre une étoile sur GitHub',
        btnSupport: 'Soutenir le projet (Tribute)',
        btnFeedback: 'Suggérer / Signaler un bug',
        autoUpdate: 'Mise à jour auto GitHub',
        on: 'Actif',
        off: 'Inactif',
        btnUninstall: 'Désinstaller le toolkit…',
        uninstallWarn: "Cliquez sur EN en haut pour revenir temporairement à l'anglais. La désinstallation supprime le patch et redémarre proprement.",
        btnConfirmUninstall: 'Oui, désinstaller',
        btnCancel: 'Annuler'
    },
    uk: {
        brand: 'AntiGravity Features (Toolkit)',
        tabToolkit: 'Інструменти',
        tabUpdates: 'Оновлення',
        langMenuTitle: 'Мова інтерфейсу',
        langAutoOs: 'мова ОС',
        langLoading: 'Завантаження мови…',
        ctxSection: "Памʼять чату",
        ctxEnable: 'Відстежувати памʼять чату',
        ctxShowMiniBar: "Індикатор у верхній панелі",
        ctxAutoPopup: "Авто-попередження",
        ctxThreshold: "Поріг попередження",
        ctxTitle: "Памʼять чату",
        ctxLoading: 'Оновлення даних чату…',
        ctxNoChat: 'Відкрийте діалог для перегляду контексту',
        ctxTokens: 'Токени',
        ctxModel: 'Модель',
        ctxCacheHit: 'Кеш-хіт',
        ctxLastOut: 'Остання відповідь',
        ctxCopyCompact: 'Скопіювати /compact',
        ctxCopied: '/compact скопійовано!',
        ctxXray: "Склад контексту",
        ctxCached: "У кеші",
        ctxFresh: "Новий",
        ctxSegBase: "Система",
        ctxSegChat: "Чат",
        ctxSegTools: "Логи/тули",
        ctxSegMedia: "Зображ.",
        ctxAfterCompact: "Після /compact",
        ctxFreed: "−{pct}% вільно",
        starTitle: "Подобається AntiGravity Features?",
        starBody: "Тулкіт повністю безкоштовний і з відкритим кодом. Якщо він економить ваш час — підтримайте проєкт зірочкою на GitHub!",
        starCta: "Поставити зірку",
        starAlready: "Вже поставив",
        starThanks: "Дякуємо за підтримку!",
        ctxStatusOk: "Норма",
        ctxStatusWarn: "Середньо",
        ctxStatusCrit: "Час стиснути",
        ctxExpandDetails: "Розгорнути за категоріями",
        ctxCollapseDetails: "Згорнути деталі",
        ctxRestartForBreakdown: "Перезапустіть IDE для розбивки за категоріями",
        searchChatsBtn: "Пошук по чатах",
        searchPlaceholder: "Пошук у цьому чаті або по всій історії діалогів…",
        searchScopeAll: "Усі чати",
        searchScopeCurrent: "Цей чат",
        searchRoleAll: "Усі",
        searchRoleUser: "Ви",
        searchRoleAgent: "ШІ",
        searchSubagents: "Субагенти",
        searchHintEmpty: "Введіть слово, помилку або фрагмент коду для пошуку",
        searchNoResults: "Нічого не знайдено",
        searchCurrentBadge: "Цей чат",
        searchShowContext: "Контекст",
        searchHideContext: "Сховати",
        searchOpenChat: "Відкрити",
        searchCopy: "Копіювати",
        searchCopied: "Скопійовано",
        searchRestartHint: "Перезапустіть IDE один раз для увімкнення миттєвого пошуку",
        searchMatchesMeta: "{count} збігів · {ms} мс",
        memSection: "Пошук і пам'ять",
        memSmartSearch: "Розумний пошук (BM25+)",
        memSmartSearchHint: "Відмінки, довгі фрази та MCP-скіл для агентів",
        memGraph: "Граф зв'язків чатів",
        memGraphHint: "Пов'язує чати за спільними файлами, кодом і проєктами (~3 мс)",
        searchRelatedBtn: "Зв'язки",
        searchRelatedTitle: "Пов'язані з цим чатом",
        searchRelatedNone: "Пов'язаних чатів поки немає",
        searchReasonCite: "пряме посилання",
        searchReasonFiles: "файли",
        searchReasonSymbols: "код",
        searchReasonChain: "сесія",
        memVector: "AI-пошук за змістом",
        memVectorHint: "Шукає за сенсом і синонімами (локальний ONNX)",
        vecFast: "Швидка · 130 МБ",
        vecAccurate: "Точна · 210 МБ",
        vecNotInstalled: "Опційно · 0 МБ до завантаження",
        vecInstallingRt: "Встановлення ONNX-рушія…",
        vecDownloading: "Завантаження моделі… {pct}%",
        vecIndexing: "Індексація чатів: {done}/{total} ({pct}%)",
        vecReady: "Готово · {count} фрагм.",
        vecDownloadBtn: "Завантажити й індексувати",
        vecSyncBtn: "Доіндексувати",
        vecRemoveBtn: "Видалити модель",
        searchAiBadge: "AI",
        searchHybridBadge: "Гібрид",
        searchRerankBadge: "Rerank",
        byokSection: "Gemini Decisions · BYOK",
        byokHint: "gemini-decision-1 · 10k RPD · MCP і Rerank",
        byokOff: "ВИМК",
        byokQuotaLine: "{used} / {limit} RPD · скидання через {reset}",
        byokLabelPh: "Напр. «Основний» — щоб розрізняти 2+ ключі",
        byokAddBtn: "Перевірити й зберегти ключ",
        byokVerifying: "Перевірка…",
        byokVerifiedOk: "✓ Ключ перевірено ({ms} мс)",
        byokRemoveKey: "Видалити ключ",
        byokRotation: "Перемикання між ключами",
        byokFailover: "Резерв (Failover)",
        byokRoundRobin: "По черзі",
        byokDailyCap: "Денний ліміт на ключ",
        byokRerank: "Точний Rerank пошуку",
        byokRerankHint: "Уточнює порядок топ-12 чатів через Gemini (1 запит)",
        hideUpgrade: "Сховати банер Upgrade",
        hideUpgradeHint: "Прибирає плашку AI Ultra (посилання в «Інфо»)",
        hideLangCapsule: "Сховати капсулу мови",
        hideLangCapsuleHint: "Прибирає перемикач у шапці (вибір у «Інфо»)",
        btnInfoLang: "Мова інтерфейсу",
        btnUpgradePlan: "Тариф Google AI / Upgrade",
        btnWrapped: "Підсумки 2026 (Wrapped)",
        btnWrappedSub: "100% локально · 13 слайдів + PNG для сторіс",
        byokExamplesTitle: "Не лише пошук: приклади для чату",
        byokExamplesSub: "Будь-який агент може викликати gemini_decide (0 токенів)",
        byokEx1Lbl: "Запитати агента, що прискорити",
        byokEx1Prompt: "Прочитай скіл antigravity-decisions, перевір квоту через gemini_decision_status і запропонуй, які рутинні перевірки в цьому проєкті варто перенести на gemini_decide.",
        byokEx2Lbl: "Аудит git diff за 1 запит",
        byokEx2Prompt: "Перевір мій поточний git diff одним викликом gemini_decide: витік API-ключів, SQL-інʼєкції, забуті логи, ламаючі зміни API та оцінка 1–5.",
        byokEx3Lbl: "Візуальний QA скриншота UI",
        byokEx3Prompt: "Перевір screenshot.png прямо з диска через gemini_decide (без base64): накладання тексту, контраст і видимість головної кнопки CTA.",
        byokEx4Lbl: "Чекліст по PDF / договору",
        byokEx4Prompt: "Оціни contract.pdf одним викликом gemini_decide: автопродовження, штрафи, права власності, приховані платежі та ризик 1–5.",
        copiedShort: "Готово",
        tabChat: "Чат",
        tabSearch: "Пошук",
        tabAi: "AI",
        tabInfo: "Інфо",
        searchRerankSetupBtn: "Налаштувати →",
        searchRerankNeedKey: "Додайте безкоштовний ключ у вкладці AI",
        byokFreePill: "10k / д",
        byokIntroDesc: "Безкоштовний ключ Google AI Studio дає агентам до 10 000 швидких перевірок/добу (0 токенів квоти) і точний Rerank пошуку. Зберігається лише на вашому ПК.",
        byokGetKeyLink: "Отримати безкоштовний ключ у Google AI Studio ↗",
        byokKeyLbl: "API-ключ Google AI Studio",
        byokKeyPh: "Вставте ключ AIza...",
        byokNameLbl: "Ім'я ключа (необов'язково)",
        byokAddMoreBtn: "+ Додати ще ключ",
        byokCapVal: "{n} / д",
        byokCapHintLow: "Економний ліміт: 5 000 запитів на добу на ключ",
        byokCapHintFree: "Безпечна стеля для безкоштовного ключа (до 10 000/д)",
        byokCapHintPaid: "Для платного ключа Google AI Studio (Tier 1)",
        byokRotHintFail: "Працює 1-й ключ до ліміту/помилки, далі вмикається резерв",
        byokRotHintRR: "Чергує ключі по колу, зменшуючи навантаження за хвилину",
        ctxThresholdShort: "Поріг {pct}%",
        ctxHintBase: "Промпт, MCP, скіли та підсумок",
        ctxHintChat: "Повідомлення й відповіді агента",
        ctxHintTools: "Файли, команди та інструменти",
        ctxHintMedia: "Скриншоти й вкладення",
        ctxMiniBarHint: "Компактна шкала % у топбарі",
        ctxAutoDisabledHint: "Вимкнено, доки видно індикатор",
        ctxAutoEnabledHint: "Показувати картку біля порогу",
        autoUpdateHint: "Тихе встановлення нових версій",
        btnCheckShort: "Перевірити оновлення",
        btnInstallVer: "Встановити v{ver}",
        btnRestartShort: "Рестарт",
        btnStarShort: "Зірка GitHub",
        btnSupportShort: "Підтримати",
        checkedAt: "перевірено о {time}",
        ctxAlertTitle: 'Контекст чату заповнено на {pct}%',
        ctxAlertBody: 'Використано {used} з {limit} токенів. Незабаром спрацює авто-стиснення — можна виконати /compact.',
        ctxDismiss: 'Зрозуміло',
        uxSection: "Інтерфейс чату",
        chatWidth: "Ширина колонки",
        wDefault: 'Станд.',
        wWide: '960px',
        wWider: '1200px',
        wFull: 'Макс',
        promptNav: 'Закладки повідомлень у чаті',
        exportChat: "Експорт діалогу в Markdown",
        exporting: 'Експорт…',
        exported: 'Збережено!',
        exportEmpty: 'У цьому чаті ще немає повідомлень',
        navTitle: 'Ваші повідомлення у чаті',
        navTop: 'Вгору',
        navBottom: 'Вниз',
        navAll: 'Усі',
        navBookmarks: 'Закладки',
        navNoBookmarks: 'Закладок поки немає — наведіть на будь-яке повідомлення чи відповідь у чаті та натисніть прапорець праворуч.',
        navBmAdd: 'Додати до закладок',
        navBmRemove: 'Прибрати із закладок',
        navBmEditNote: 'Додати або змінити підпис',
        navBmNotePlaceholder: 'Підпис до закладки (необов\'язково)…',
        navBmSave: 'Зберегти',
        navRoleUser: 'Ви',
        navRoleAgent: 'ШІ',
        updLatest: 'Встановлено останню версію',
        updAvailable: 'Доступне оновлення v{ver}',
        updPending: 'Потрібен перезапуск',
        updHotDone: 'Оновлено до v{ver}',
        updChecking: 'Перевірка GitHub…',
        updVersionBadge: 'Версія: v{local} • GitHub: v{remote}',
        btnCheckUpdate: 'Перевірити та встановити оновлення',
        btnRestart: 'Перезапустити AntiGravity',
        btnStar: 'Підтримати зіркою на GitHub',
        btnSupport: 'Підтримати проєкт (Tribute)',
        btnFeedback: 'Запропонувати ідею / Повідомити про баг',
        autoUpdate: 'Автооновлення з GitHub',
        on: 'Увімк',
        off: 'Вимк',
        btnUninstall: 'Видалити AntiGravity Features…',
        uninstallWarn: 'Для тимчасового повернення оригіналу натисніть EN зверху. Повне видалення прибере патч і перезапустить чисту IDE.',
        btnConfirmUninstall: 'Так, видалити',
        btnCancel: 'Скасувати'
    },
    tr: {
        brand: 'AntiGravity Features (Toolkit)',
        tabToolkit: 'Araçlar',
        tabUpdates: 'Güncellemeler',
        langMenuTitle: 'Arayüz Dili',
        langAutoOs: 'OS oto',
        langLoading: 'Dil yükleniyor…',
        ctxSection: 'Bağlam Penceresi İzleyici',
        ctxEnable: 'Sohbet bağlamını izle',
        ctxShowMiniBar: 'Dil seçiciden önce mini çubuk',
        ctxAutoPopup: 'Eşiğe ulaşınca otomatik uyar',
        ctxThreshold: 'Uyarı eşiği',
        ctxTitle: 'Mevcut Sohbet Bağlamı',
        ctxLoading: 'Bağlam güncelleniyor…',
        ctxNoChat: 'Canlı bağlam için bir sohbet açın',
        ctxTokens: 'Token',
        ctxModel: 'Model',
        ctxCacheHit: 'Önbellek',
        ctxLastOut: 'Son yanıt',
        ctxCopyCompact: '/compact kopyala',
        ctxCopied: '/compact kopyalandı!',
        ctxXray: "Bağlam dağılımı",
        ctxCached: "Önbellek",
        ctxFresh: "Yeni",
        ctxSegBase: "Sistem",
        ctxSegChat: "Sohbet",
        ctxSegTools: "Araçlar",
        ctxSegMedia: "Görseller",
        ctxAfterCompact: "/compact sonrası",
        ctxFreed: "%{pct} boşalır",
        starTitle: "AntiGravity Features işinize yarıyor mu?",
        starBody: "Bu araç seti %100 ücretsiz ve açık kaynaklıdır. Size zaman kazandırıyorsa GitHub'da bir yıldız vererek destek olabilirsiniz!",
        starCta: "GitHub'da Yıldız Ver",
        starAlready: "Zaten verdim",
        starThanks: "Desteğiniz için teşekkürler!",
        ctxStatusOk: "Normal",
        ctxStatusWarn: "Orta",
        ctxStatusCrit: "Sıkıştırma önerilir",
        ctxExpandDetails: "Kategori detaylarını aç",
        ctxCollapseDetails: "Detayları gizle",
        ctxRestartForBreakdown: "Kategori dökümü için IDE'yi yeniden başlatın",
        searchChatsBtn: "Sohbetlerde ara",
        searchPlaceholder: "Bu sohbette veya tüm geçmiş sohbetlerde ara…",
        searchScopeAll: "Tüm sohbetler",
        searchScopeCurrent: "Bu sohbet",
        searchRoleAll: "Tümü",
        searchRoleUser: "Sen",
        searchRoleAgent: "YZ",
        searchSubagents: "Alt ajanlar",
        searchHintEmpty: "Aramak için bir anahtar kelime, hata veya kod parçası yazın",
        searchNoResults: "Eşleşme bulunamadı",
        searchCurrentBadge: "Mevcut",
        searchShowContext: "Bağlam",
        searchHideContext: "Gizle",
        searchOpenChat: "Aç",
        searchCopy: "Kopyala",
        searchCopied: "Kopyalandı",
        searchRestartHint: "Anlık tam metin aramayı açmak için IDE'yi bir kez yeniden başlatın",
        searchMatchesMeta: "{count} eşleşme · {ms} ms",
        memSection: "Arama ve Bellek",
        memSmartSearch: "Akıllı arama (BM25+)",
        memSmartSearchHint: "Kelime kökleri, uzun ifadeler ve ajan MCP becerisi",
        memGraph: "Sohbet ilişki grafı",
        memGraphHint: "Ortak dosya, sembol ve projelerle sohbetleri bağlar (~3 ms)",
        searchRelatedBtn: "Bağlantılar",
        searchRelatedTitle: "Bu sohbetle ilişkili",
        searchRelatedNone: "Henüz bağlı sohbet yok",
        searchReasonCite: "doğrudan bağlantı",
        searchReasonFiles: "dosyalar",
        searchReasonSymbols: "kod",
        searchReasonChain: "oturum",
        memVector: "AI anlamsal arama",
        memVectorHint: "Anlam ve eş anlamlılarla sohbet bulur (yerel ONNX)",
        vecFast: "Hızlı · 130 MB",
        vecAccurate: "Hassas · 210 MB",
        vecNotInstalled: "İsteğe bağlı · İndirilene kadar 0 MB",
        vecInstallingRt: "Yerel ONNX motoru kuruluyor…",
        vecDownloading: "Model indiriliyor… {pct}%",
        vecIndexing: "Sohbetler dizinleniyor: {done}/{total} ({pct}%)",
        vecReady: "Hazır · {count} parça",
        vecDownloadBtn: "İndir ve dizinle",
        vecSyncBtn: "Eşitle",
        vecRemoveBtn: "Modeli kaldır",
        searchAiBadge: "AI",
        searchHybridBadge: "Hibrit",
        searchRerankBadge: "Rerank",
        byokSection: "Gemini Decisions · BYOK",
        byokHint: "gemini-decision-1 · 10k RPD ücretsiz · MCP & Rerank",
        byokOff: "KAPALI",
        byokQuotaLine: "{used} / {limit} RPD · {reset} içinde sıfırlanır",
        byokLabelPh: "Örn. Anahtar 1 — birden fazla anahtarı ayırmak için",
        byokAddBtn: "Doğrula ve kaydet",
        byokVerifying: "Doğrulanıyor…",
        byokVerifiedOk: "✓ Anahtar doğrulandı ({ms} ms)",
        byokRemoveKey: "Anahtarı kaldır",
        byokRotation: "Anahtarlar arası geçiş",
        byokFailover: "Yedekleme",
        byokRoundRobin: "Sıralı",
        byokDailyCap: "Anahtar başı günlük limit",
        byokRerank: "Arama sonuçlarını sırala",
        byokRerankHint: "İlk 12 sohbeti Gemini ile yeniden sıralar (1 istek)",
        hideUpgrade: "Upgrade bannerını gizle",
        hideUpgradeHint: "AI Ultra kartını gizler (bağlantı Bilgi sekmesinde)",
        hideLangCapsule: "Dil seçiciyi gizle",
        hideLangCapsuleHint: "Üst çubuk kapsülünü gizler (Bilgi sekmesinden değiştir)",
        btnInfoLang: "Arayüz dili",
        btnUpgradePlan: "Google AI Planı / Upgrade",
        btnWrapped: "Wrapped 2026 — Yılın Özeti",
        btnWrappedSub: "%100 yerel · 13 slayt + 1080×1920 PNG",
        byokExamplesTitle: "Sadece arama değil: prompt örnekleri",
        byokExamplesSub: "Her ajan gemini_decide çağırabilir (0 çıktı tokenı)",
        byokEx1Lbl: "Bu projede nasıl kullanılır?",
        byokEx1Prompt: "antigravity-decisions becerisini oku, gemini_decision_status ile kotamı kontrol et ve bu projede hangi rutin kontrolleri gemini_decide ile yapabileceğimizi öner.",
        byokEx2Lbl: "Tek çağrıda git diff denetimi",
        byokEx2Prompt: "Mevcut git diff çıktısını tek bir gemini_decide çağrısıyla kontrol et: sızdırılmış API anahtarı, SQL injection, unutulmuş loglar, kırıcı API değişiklikleri ve 1-5 kalite puanı.",
        byokEx3Lbl: "UI ekran görüntüsü görsel QA",
        byokEx3Prompt: "screenshot.png dosyasını diskten doğrudan gemini_decide ile incele (base64 olmadan): çakışan metin, okunabilir kontrast ve ana CTA görünürlüğü.",
        byokEx4Lbl: "PDF / sözleşme kontrol listesi",
        byokEx4Prompt: "document.pdf dosyasını tek gemini_decide çağrısıyla değerlendir: otomatik yenileme, cezalar, fikri mülkiyet, gizli ücretler ve 1-5 risk puanı.",
        copiedShort: "Kopyalandı",
        tabChat: "Sohbet",
        tabSearch: "Arama",
        tabAi: "AI",
        tabInfo: "Bilgi",
        searchRerankSetupBtn: "Ayarla →",
        searchRerankNeedKey: "AI sekmesinde ücretsiz anahtar ekleyin",
        byokFreePill: "10k / gün",
        byokIntroDesc: "Ücretsiz Google AI Studio anahtarı ajanlara günde 10.000 hızlı kontrol (0 kota tokenı) ve arama Rerank sağlar. Yalnızca PC'nizde saklanır.",
        byokGetKeyLink: "Google AI Studio'dan ücretsiz anahtar al ↗",
        byokKeyLbl: "Google AI Studio API anahtarı",
        byokKeyPh: "AIza... anahtarını yapıştırın",
        byokNameLbl: "Anahtar adı (isteğe bağlı)",
        byokAddMoreBtn: "+ Başka anahtar ekle",
        byokCapVal: "{n} / gün",
        byokCapHintLow: "Ekonomik limit: anahtar başı günde 5.000 istek",
        byokCapHintFree: "Ücretsiz anahtar için güvenli sınır (10.000/gün)",
        byokCapHintPaid: "Ücretli Google AI Studio anahtarı için (Tier 1)",
        byokRotHintFail: "Limit/hataya kadar 1. anahtarı kullanır, sonra yedeğe geçer",
        byokRotHintRR: "Dakikalık yükü dağıtmak için anahtarları sırayla kullanır",
        ctxThresholdShort: "Eşik %{pct}",
        ctxHintBase: "Sistem istemi, MCP, yetenekler ve özet",
        ctxHintChat: "Mesajlarınız ve yapay zeka yanıtları",
        ctxHintTools: "Okunan dosyalar, terminal ve araç kayıtları",
        ctxHintMedia: "Ekran görüntüleri ve görseller",
        ctxMiniBarHint: "Üst çubukta kompakt % göstergesi",
        ctxAutoDisabledHint: "Üst gösterge açıkken devre dışı",
        ctxAutoEnabledHint: "Eşiğe ulaşıldığında uyarı göster",
        autoUpdateHint: "Yeni sürümleri sessizce kur",
        btnCheckShort: "Güncellemeleri denetle",
        btnInstallVer: "v{ver} kur",
        btnRestartShort: "Yeniden başlat",
        btnStarShort: "GitHub Yıldız",
        btnSupportShort: "Destekle",
        checkedAt: "{time} kontrol edildi",
        ctxAlertTitle: 'Sohbet bağlamı %{pct} dolu',
        ctxAlertBody: '{used} / {limit} token kullanıldı. Yakında otomatik sıkıştırma çalışacak — /compact kullanabilirsiniz.',
        ctxDismiss: 'Tamam',
        uxSection: 'Sohbet Düzeni ve Araçlar',
        chatWidth: 'Sohbet sütun genişliği',
        wDefault: 'Std',
        wWide: '960px',
        wWider: '1200px',
        wFull: 'Tam',
        promptNav: 'Sohbet mesajı yer imleri',
        exportChat: "Sohbeti Markdown olarak dışa aktar",
        exporting: 'Dışa aktarılıyor…',
        exported: 'Kaydedildi!',
        exportEmpty: 'Dışa aktarılacak mesaj yok',
        navTitle: 'Sohbetteki Mesajlarınız',
        navTop: 'Yukarı',
        navBottom: 'Aşağı',
        navAll: 'Tümü',
        navBookmarks: 'Yer İmleri',
        navNoBookmarks: 'Henüz yer imi yok — sohbetteki herhangi bir mesajın veya yanıtın üzerine gelip sağdaki yer imi simgesine tıklayın.',
        navBmAdd: 'Yer imi ekle',
        navBmRemove: 'Yer imini kaldır',
        navBmEditNote: 'Etiket ekle / düzenle',
        navBmNotePlaceholder: 'İsteğe bağlı etiket (Kaydetmek için Enter)…',
        navBmSave: 'Kaydet',
        navRoleUser: 'Sen',
        navRoleAgent: 'YZ',
        updLatest: 'Güncel sürüm yüklü',
        updAvailable: 'Yeni sürüm mevcut v{ver}',
        updPending: 'Yeniden başlatma gerekli',
        updHotDone: 'v{ver} sürümüne güncellendi',
        updChecking: 'GitHub kontrol ediliyor…',
        updVersionBadge: 'Sürüm: v{local} • GitHub: v{remote}',
        btnCheckUpdate: 'Güncellemeleri denetle ve yükle',
        btnRestart: 'AntiGravity Yeniden Başlat',
        btnStar: "GitHub'da Yıldız Ver",
        btnSupport: 'Projeyi Destekle (Tribute)',
        btnFeedback: 'Öneri gönder / Hata bildir',
        autoUpdate: "GitHub'dan otomatik güncelle",
        on: 'Açık',
        off: 'Kapalı',
        btnUninstall: 'Araç setini kaldır…',
        uninstallWarn: 'Geçici olarak İngilizceye dönmek için yukarıdan EN seçin. Tam kaldırma yamayı siler ve temiz IDE başlatır.',
        btnConfirmUninstall: 'Evet, kaldır',
        btnCancel: 'İptal'
    }
};

function tk(key, vars) {
    const lang = getSavedLanguage();
    const pack = TOOLKIT_I18N[lang] || TOOLKIT_I18N.en;
    let str = (pack && pack[key]) || TOOLKIT_I18N.en[key] || key;
    if (vars && typeof vars === 'object') {
        for (const [k, v] of Object.entries(vars)) {
            str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v));
        }
    }
    return str;
}
