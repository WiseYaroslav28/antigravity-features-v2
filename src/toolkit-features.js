// ---------------------------------------------------------------------------
// AntiGravity Features (Toolkit) v3.0 — Context Monitor, Chat Layout, Export & Prompt Navigator + Bookmarks
// ---------------------------------------------------------------------------
const AGY_TOOLKIT_SETTINGS_KEY = 'antigravity_toolkit_settings';
const AGY_TOOLKIT_COOKIE_NAME = 'agy_toolkit_settings';
const AGY_TOOLKIT_PENDING_SYNC_KEY = 'antigravity_toolkit_settings_pending_sync';
const AGY_BOOKMARKS_KEY = 'antigravity_prompt_bookmarks_v1';
const AGY_BOOKMARKS_PENDING_SYNC_KEY = 'antigravity_bookmarks_pending_sync';
const __agySessionDeletedBookmarks = new Set();
let __agyBookmarksPushTimer = null;
let __agyToolkitEditedInSession = false;

const AGY_BM_SVG_OUTLINE = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
const AGY_BM_SVG_FILLED = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
const AGY_BM_SVG_SM = '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
const AGY_EDIT_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
const AGY_TRASH_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';

function extractMessagePreview(el, role) {
    if (!el) return '';
    if (role === 'agent') {
        try {
            const parts = [];
            const nodes = el.querySelectorAll('p, h1, h2, h3, li');
            for (let i = 0; i < nodes.length; i++) {
                const n = nodes[i];
                if (n.closest('[data-step-list="true"], button, [role="button"], pre')) continue;
                const t = (n.innerText || n.textContent || '').replace(/\s+/g, ' ').trim();
                if (t) {
                    parts.push(t);
                    if (parts.join(' ').length >= 200) break;
                }
            }
            const joined = parts.join(' ').trim();
            if (joined) return joined;
        } catch (e) {}
    }
    return (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
}

function hashPromptKey(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
}

function loadAllBookmarksStore() {
    try {
        const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(AGY_BOOKMARKS_KEY) : null;
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') return parsed;
        }
    } catch (e) {}
    return {};
}

function pushBookmarksStoreToServer(store) {
    if (typeof fetch !== 'function') return;
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(AGY_BOOKMARKS_PENDING_SYNC_KEY, '1');
        }
    } catch (e) {}
    // text/plain is CORS-safelisted (zero OPTIONS preflight across https://127.0.0.1:<port> -> http://127.0.0.1:39228)
    fetch('http://127.0.0.1:39228/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ bookmarks: store || {} })
    }).then((r) => {
        if (r && r.ok) {
            try {
                if (typeof localStorage !== 'undefined') {
                    localStorage.removeItem(AGY_BOOKMARKS_PENDING_SYNC_KEY);
                }
            } catch (e) {}
        }
    }).catch(() => {});
}

function scheduleBookmarksServerPush() {
    if (__agyBookmarksPushTimer) clearTimeout(__agyBookmarksPushTimer);
    __agyBookmarksPushTimer = setTimeout(() => {
        __agyBookmarksPushTimer = null;
        pushBookmarksStoreToServer(loadAllBookmarksStore());
    }, 180);
}

function saveAllBookmarksStore(store, opts) {
    let toSave = store || {};
    let serialized = '{}';
    try {
        const keys = Object.keys(toSave);
        if (keys.length > 200) {
            keys.sort((a, b) => ((toSave[b] && toSave[b].updatedAt) || 0) - ((toSave[a] && toSave[a].updatedAt) || 0));
            const trimmed = {};
            for (let i = 0; i < 200; i++) trimmed[keys[i]] = toSave[keys[i]];
            toSave = trimmed;
        }
        serialized = JSON.stringify(toSave);
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(AGY_BOOKMARKS_KEY, serialized);
        }
    } catch (e) {}
    if (!(opts && opts.skipNativeSync) && serialized.length <= 48000 && typeof writeAgyNativeStorage === 'function') {
        writeAgyNativeStorage({ agy_bookmarks_v1: serialized });
    }
    if (!(opts && opts.skipServerSync)) {
        scheduleBookmarksServerPush();
    }
}

function getConvBookmarks(convId) {
    if (!convId) return {};
    const store = loadAllBookmarksStore();
    const rec = store[convId];
    return (rec && rec.items && typeof rec.items === 'object') ? rec.items : {};
}

function setConvBookmark(convId, bmKey, data) {
    if (!convId || !bmKey) return;
    __agySessionDeletedBookmarks.delete(convId + '::' + bmKey);
    const store = loadAllBookmarksStore();
    if (!store[convId] || typeof store[convId] !== 'object') {
        store[convId] = { updatedAt: Date.now(), items: {} };
    }
    if (!store[convId].items || typeof store[convId].items !== 'object') {
        store[convId].items = {};
    }
    store[convId].updatedAt = Date.now();
    store[convId].items[bmKey] = Object.assign({ note: '', preview: '', createdAt: Date.now() }, store[convId].items[bmKey] || {}, data || {});
    saveAllBookmarksStore(store);
}

function removeConvBookmark(convId, bmKey) {
    if (!convId || !bmKey) return;
    __agySessionDeletedBookmarks.add(convId + '::' + bmKey);
    const store = loadAllBookmarksStore();
    if (store[convId] && store[convId].items && Object.prototype.hasOwnProperty.call(store[convId].items, bmKey)) {
        delete store[convId].items[bmKey];
        store[convId].updatedAt = Date.now();
        if (Object.keys(store[convId].items).length === 0) delete store[convId];
        saveAllBookmarksStore(store);
    }
}

const DEFAULT_TOOLKIT_SETTINGS = {
    contextEnabled: true,
    contextShowMiniBar: true,
    contextAutoPopup: true,
    contextThreshold: 80,
    chatWidth: 'default',   // 'default' | 'wide' | 'wider' | 'full'
    promptNavEnabled: true,
    quotaEnabled: true,
    hideUpgradeBanner: false,
    hideLangCapsule: false,
    smartSearch: true,
    graphEnabled: true,
    vectorEnabled: false,
    vectorModel: 'e5-small',
    embeddingProvider: 'onnx',
    ollamaEmbedModel: 'bge-m3',
    geminiEmbedModel: 'gemini-embedding-001',
    decisionRerankEnabled: false,
    rerankEngine: 'decision',
    projectMemoryEnabled: false,
    smartCompactEnabled: false,
    starPromptDone: false,
    firstSeenAt: 0,
    lastSeenWhatsNewVer: '',
    lastSeenSpotlightId: ''
};

function pickEarliestFirstSeenAt(a, b) {
    const na = Number(a);
    const nb = Number(b);
    const va = Number.isFinite(na) && na > 0 ? Math.floor(na) : 0;
    const vb = Number.isFinite(nb) && nb > 0 ? Math.floor(nb) : 0;
    if (va > 0 && vb > 0) return Math.min(va, vb);
    return va || vb;
}

function sanitizeToolkitSettingsClient(raw) {
    const merged = Object.assign({}, DEFAULT_TOOLKIT_SETTINGS, (raw && typeof raw === 'object') ? raw : {});
    const thr = Number(merged.contextThreshold);
    const fsa = Number(merged.firstSeenAt);
    merged.contextEnabled = merged.contextEnabled !== false;
    merged.contextShowMiniBar = merged.contextShowMiniBar !== false;
    merged.contextAutoPopup = merged.contextAutoPopup !== false;
    merged.contextThreshold = Number.isFinite(thr) ? Math.min(95, Math.max(50, Math.round(thr))) : 80;
    merged.chatWidth = ['default', 'wide', 'wider', 'full'].includes(merged.chatWidth) ? merged.chatWidth : 'default';
    merged.promptNavEnabled = merged.promptNavEnabled !== false;
    merged.quotaEnabled = merged.quotaEnabled !== false;
    merged.hideUpgradeBanner = merged.hideUpgradeBanner === true;
    merged.hideLangCapsule = merged.hideLangCapsule === true;
    merged.smartSearch = merged.smartSearch !== false;
    merged.graphEnabled = merged.graphEnabled !== false;
    merged.vectorEnabled = merged.vectorEnabled === true;
    merged.vectorModel = (merged.vectorModel === 'gemma-300m') ? 'gemma-300m' : 'e5-small';
    merged.embeddingProvider = ['onnx', 'ollama', 'gemini'].includes(merged.embeddingProvider) ? merged.embeddingProvider : 'onnx';
    merged.ollamaEmbedModel = typeof merged.ollamaEmbedModel === 'string' && merged.ollamaEmbedModel.trim() ? merged.ollamaEmbedModel.trim().slice(0, 120) : 'bge-m3';
    merged.geminiEmbedModel = typeof merged.geminiEmbedModel === 'string' && merged.geminiEmbedModel.trim() ? merged.geminiEmbedModel.trim().slice(0, 120) : 'gemini-embedding-001';
    merged.decisionRerankEnabled = merged.decisionRerankEnabled === true;
    merged.rerankEngine = ['decision', 'ollama', 'llm'].includes(merged.rerankEngine) ? merged.rerankEngine : 'decision';
    merged.projectMemoryEnabled = merged.projectMemoryEnabled === true;
    merged.smartCompactEnabled = merged.smartCompactEnabled === true;
    merged.starPromptDone = merged.starPromptDone === true;
    merged.firstSeenAt = Number.isFinite(fsa) && fsa > 0 ? Math.floor(fsa) : 0;
    merged.lastSeenWhatsNewVer = typeof merged.lastSeenWhatsNewVer === 'string' ? merged.lastSeenWhatsNewVer.trim().slice(0, 24) : '';
    merged.lastSeenSpotlightId = typeof merged.lastSeenSpotlightId === 'string' ? merged.lastSeenSpotlightId.trim().slice(0, 64) : '';
    return merged;
}

function hasExplicitLocalToolkitSettings() {
    try {
        if (typeof localStorage !== 'undefined' && localStorage.getItem(AGY_TOOLKIT_SETTINGS_KEY)) return true;
    } catch (e) {}
    try {
        if (typeof readAgyNativeStorageKey === 'function' && readAgyNativeStorageKey(AGY_TOOLKIT_COOKIE_NAME)) return true;
    } catch (e) {}
    try {
        if (typeof readAgyCookie === 'function' && readAgyCookie(AGY_TOOLKIT_COOKIE_NAME)) return true;
    } catch (e) {}
    return false;
}

function getToolkitSettings() {
    try {
        const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(AGY_TOOLKIT_SETTINGS_KEY) : null;
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                return sanitizeToolkitSettingsClient(parsed);
            }
        }
    } catch (e) {}
    // Primary cross-port fallback (0ms sync on macOS & Windows): AntiGravity's own Electron StorageManager
    try {
        const nativeRaw = typeof readAgyNativeStorageKey === 'function' ? readAgyNativeStorageKey(AGY_TOOLKIT_COOKIE_NAME) : null;
        if (nativeRaw) {
            const parsed = JSON.parse(nativeRaw);
            if (parsed && typeof parsed === 'object') {
                const clean = sanitizeToolkitSettingsClient(parsed);
                try {
                    if (typeof localStorage !== 'undefined') {
                        localStorage.setItem(AGY_TOOLKIT_SETTINGS_KEY, JSON.stringify(clean));
                    }
                } catch (e) {}
                return clean;
            }
        }
    } catch (e) {}
    // Secondary cross-port fallback: host-scoped cookie on 127.0.0.1
    try {
        const cookieRaw = typeof readAgyCookie === 'function' ? readAgyCookie(AGY_TOOLKIT_COOKIE_NAME) : null;
        if (cookieRaw) {
            const parsed = JSON.parse(cookieRaw);
            if (parsed && typeof parsed === 'object') {
                const clean = sanitizeToolkitSettingsClient(parsed);
                try {
                    if (typeof localStorage !== 'undefined') {
                        localStorage.setItem(AGY_TOOLKIT_SETTINGS_KEY, JSON.stringify(clean));
                    }
                } catch (e) {}
                return clean;
            }
        }
    } catch (e) {}
    return Object.assign({}, DEFAULT_TOOLKIT_SETTINGS);
}

function pushToolkitSettingsToServer(cfg) {
    if (typeof fetch !== 'function') return;
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(AGY_TOOLKIT_PENDING_SYNC_KEY, '1');
        }
    } catch (e) {}
    // Zero-preflight simple GET request (never blocked by Chromium Private Network Access / CORS preflight on macOS or Windows)
    const encoded = encodeURIComponent(JSON.stringify({ toolkitSettings: cfg }));
    fetch('http://127.0.0.1:39228/set-toolkit-settings?data=' + encoded, {
        cache: 'no-store'
    }).then((r) => {
        if (r && r.ok) {
            try {
                if (typeof localStorage !== 'undefined') {
                    localStorage.removeItem(AGY_TOOLKIT_PENDING_SYNC_KEY);
                }
            } catch (e) {}
        }
    }).catch(() => {});
}

function saveToolkitSettings(patch, opts) {
    if (!(opts && opts.fromHydration)) {
        __agyToolkitEditedInSession = true;
    }
    const next = sanitizeToolkitSettingsClient(Object.assign({}, getToolkitSettings(), patch || {}));
    const jsonStr = JSON.stringify(next);
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(AGY_TOOLKIT_SETTINGS_KEY, jsonStr);
        }
    } catch (e) {}
    try {
        if (typeof writeAgyCookie === 'function') {
            writeAgyCookie(AGY_TOOLKIT_COOKIE_NAME, jsonStr);
        }
    } catch (e) {}
    if (!(opts && opts.skipNativeSync) && typeof writeAgyNativeStorage === 'function') {
        writeAgyNativeStorage({ agy_toolkit_settings: jsonStr });
    }
    if (!(opts && opts.skipServerSync)) {
        pushToolkitSettingsToServer(next);
    }
    return next;
}

function formatCompactTokens(num) {
    const n = Number(num || 0);
    if (n >= 1000000) return (n / 1000000).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (n >= 1000) return (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'k';
    return String(n);
}

const AGY_QUOTA_FIVE_HOURS_MS = 5 * 3600 * 1000;
const AGY_QUOTA_WEEK_MS = 7 * 24 * 3600 * 1000;

function escapeQuotaHtml(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function getQuotaRemainColor(pct) {
    const val = Number(pct);
    if (!Number.isFinite(val) || val <= 20) return '#f87171';
    if (val <= 50) return '#fbbf24';
    return '#34d399';
}

function isQuotaResetUnstarted(bucket) {
    if (!bucket || !bucket.reset_time) return true;
    const rt = Date.parse(bucket.reset_time);
    return !Number.isFinite(rt) || rt <= 86400000;
}

function normalizeQuotaMatchText(str) {
    return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function getModelLabelFromTrigger(btn) {
    try {
        if (!btn) return '';
        return String(btn.innerText || btn.textContent || '').replace(/\s+/g, ' ').trim();
    } catch (e) {
        return '';
    }
}

function getAllVisibleModelTriggers() {
    try {
        if (typeof document === 'undefined') return [];
        return Array.from(document.querySelectorAll('button[data-testid="model-selector-trigger"]'))
            .filter((el) => {
                if (!el || !el.isConnected || !el.parentElement) return false;
                const r = el.getBoundingClientRect();
                return r.width > 10 && r.height > 10;
            })
            .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    } catch (e) {
        return [];
    }
}

function getActiveModelLabelFromDom(preferredTrigger) {
    try {
        if (preferredTrigger && preferredTrigger.isConnected) {
            return getModelLabelFromTrigger(preferredTrigger);
        }
        const triggers = getAllVisibleModelTriggers();
        if (!triggers.length) {
            const btn = document.querySelector('button[data-testid="model-selector-trigger"]');
            return getModelLabelFromTrigger(btn);
        }
        const picked = (triggers.length >= 2 && isViewingBtwBranch()) ? triggers[triggers.length - 1] : triggers[0];
        return getModelLabelFromTrigger(picked);
    } catch (e) {
        return '';
    }
}

function selectActiveQuotaGroup(groups, activeModelText) {
    if (!Array.isArray(groups) || groups.length === 0) return null;
    if (groups.length === 1) return groups[0];

    const rawModel = String(activeModelText || '');
    const baseModel = rawModel.replace(/\([^)]*\)/g, ' ').replace(/\b(?:extra\s+high|minimal|medium|high|low|max)\b/gi, ' ');
    const normFull = normalizeQuotaMatchText(rawModel);
    const normBase = normalizeQuotaMatchText(baseModel);

    if (normFull || normBase) {
        let bestGroup = null;
        let bestScore = 0;

        for (let i = 0; i < groups.length; i++) {
            const g = groups[i];
            const hay = normalizeQuotaMatchText((g && g.description ? g.description : '') + ' ' + (g && g.name ? g.name : ''));
            if (!hay) continue;
            if (normFull && hay.includes(normFull)) return g;
            if (normBase && normBase.length >= 3 && hay.includes(normBase)) return g;

            const tokens = (normBase || normFull).split(' ').filter((t) => t.length >= 2);
            let score = 0;
            for (let j = 0; j < tokens.length; j++) {
                if (hay.includes(tokens[j])) score += tokens[j].length;
            }
            if (score > bestScore) {
                bestScore = score;
                bestGroup = g;
            }
        }
        if (bestGroup && bestScore > 0) return bestGroup;

        // Model family heuristic fallback
        let familyRe = null;
        if (/claude/i.test(rawModel)) familyRe = /claude/i;
        else if (/\bgpt\b|openai|\bo[134]-/i.test(rawModel)) familyRe = /gpt|openai/i;
        else if (/gemini/i.test(rawModel)) familyRe = /gemini/i;
        if (familyRe) {
            const famHit = groups.find((g) => familyRe.test((g && g.description ? g.description : '') + ' ' + (g && g.name ? g.name : '')));
            if (famHit) return famHit;
        }
    }

    return groups[0];
}

function computeWindowTimerInfo(bucket, windowMs, nowMs = Date.now()) {
    const safeWin = Math.max(60000, Number(windowMs) || AGY_QUOTA_FIVE_HOURS_MS);
    if (isQuotaResetUnstarted(bucket)) {
        return { unstarted: true, remainingMs: safeWin, ratio: 1, resetMs: 0 };
    }
    const resetMs = Date.parse(bucket.reset_time);
    const remMs = Math.max(0, Math.min(safeWin, resetMs - nowMs));
    const ratio = Math.max(0, Math.min(1, remMs / safeWin));
    return { unstarted: false, remainingMs: remMs, ratio, resetMs };
}

function compute5hTimerInfo(bucket, nowMs = Date.now()) {
    const base = computeWindowTimerInfo(bucket, AGY_QUOTA_FIVE_HOURS_MS, nowMs);
    if (base.unstarted) {
        return { ...base, label: '5:00' };
    }
    const totalMins = Math.ceil(base.remainingMs / 60000);
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return {
        ...base,
        label: `${h}:${String(m).padStart(2, '0')}`
    };
}

function formatResetCountdown(resetIso, nowMs = Date.now(), tr = tk) {
    if (!resetIso) return '';
    const ms = Date.parse(resetIso);
    if (!Number.isFinite(ms) || ms <= 86400000) return '';
    const diffMs = ms - nowMs;
    if (diffMs <= 60000) return tr('quotaLtMin');
    const totalMin = Math.ceil(diffMs / 60000);
    const d = Math.floor(totalMin / (24 * 60));
    const h = Math.floor((totalMin % (24 * 60)) / 60);
    const m = totalMin % 60;
    if (d > 0) return tr('quotaDayHours', { d, h });
    if (h > 0) return tr('quotaHourMin', { h, m });
    return tr('quotaMin', { m });
}

function formatQuotaUpdatedAgo(updatedAt, nowMs = Date.now(), tr = tk) {
    const ts = Number(updatedAt || 0);
    if (!Number.isFinite(ts) || ts <= 0) return '';
    const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
    if (diffSec < 10) return tr('quotaJustNow');
    if (diffSec < 60) return tr('quotaSecAgo', { n: diffSec });
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return tr('quotaMinAgo', { n: diffMin });
    const diffHr = Math.floor(diffMin / 60);
    return tr('quotaHrAgo', { n: diffHr });
}

function formatLocalResetTime(resetIso) {
    try {
        if (!resetIso) return '';
        const d = new Date(resetIso);
        if (!Number.isFinite(d.getTime()) || d.getTime() <= 86400000) return '';
        const now = new Date();
        const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
        return sameDay
            ? d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
            : d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) {
        return '';
    }
}

function getUrlConversationId() {
    try {
        const href = String(window.location.pathname || '') + ' ' + String(window.location.href || '');
        const m = href.match(/\/c\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/i);
        return m ? m[1] : null;
    } catch (e) {
        return null;
    }
}

const __agySideChatsByParent = new Map();
const __agySelectedBtwByParent = new Map();

function getActiveConversationId() {
    const mainId = getUrlConversationId();
    if (!mainId) return null;
    const selBtw = __agySelectedBtwByParent.get(mainId);
    return selBtw || mainId;
}

function isViewingBtwBranch() {
    const mainId = getUrlConversationId();
    if (!mainId) return false;
    const selBtw = __agySelectedBtwByParent.get(mainId);
    return Boolean(selBtw && selBtw !== mainId);
}

const AGY_SPLIT_MSG_PROBE_SEL = '[data-testid="user-message-content"], [data-testid="voice-user-message"], [data-testid="agent-response"], [data-bubble-side="agent"], [data-bubble-side="user"], [data-testid="voice-agent-message"]';

function getSplitLayoutInfo() {
    try {
        if (typeof document === 'undefined') return { isSplit: false, orientation: 'vertical', panes: [] };
        const seenEls = new Set();
        const raw = [];
        const tryAddViewport = (el) => {
            if (!el || !el.isConnected || seenEls.has(el)) return;
            const rect = el.getBoundingClientRect();
            if (rect.width <= 120 || rect.height <= 120) return;
            seenEls.add(el);
            raw.push({ el, rect });
        };

        // 1. Primary: official autoscroll-viewport containers
        const vpNodes = document.querySelectorAll('[data-testid="autoscroll-viewport"]');
        for (let i = 0; i < vpNodes.length; i++) tryAddViewport(vpNodes[i]);

        // 2. Fallback for /btw side chat panes that may not carry data-testid="autoscroll-viewport":
        //    walk up from any visible chat message not inside an existing viewport to its scrollable container!
        const msgNodes = document.querySelectorAll(AGY_SPLIT_MSG_PROBE_SEL);
        for (let i = 0; i < msgNodes.length; i++) {
            const mEl = msgNodes[i];
            if (!mEl || !mEl.isConnected) continue;
            let alreadyCovered = false;
            for (let j = 0; j < raw.length; j++) {
                if (raw[j].el.contains(mEl)) { alreadyCovered = true; break; }
            }
            if (alreadyCovered) continue;
            let cur = mEl.parentElement;
            let foundScroll = null;
            for (let d = 0; d < 14 && cur && cur !== document.body && cur !== document.documentElement; d++) {
                const cs = getComputedStyle(cur);
                const oy = cs && cs.overflowY;
                if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') {
                    const r = cur.getBoundingClientRect();
                    if (r.width > 120 && r.height > 120) {
                        foundScroll = cur;
                        break;
                    }
                }
                cur = cur.parentElement;
            }
            if (foundScroll) tryAddViewport(foundScroll);
        }

        // Deduplicate nested scrollables (keep innermost chat viewport so outer wrappers never count as a fake split)
        const deduped = raw.filter((cand, idx) => !raw.some((other, j) => j !== idx && cand.el.contains(other.el)));
        if (deduped.length < 2) {
            return { isSplit: false, orientation: 'vertical', panes: deduped };
        }
        const first = deduped[0];
        const last = deduped[deduped.length - 1];
        const dx = Math.abs((last.rect.left + last.rect.width / 2) - (first.rect.left + first.rect.width / 2));
        const dy = Math.abs((last.rect.top + last.rect.height / 2) - (first.rect.top + first.rect.height / 2));
        const horizontal = dy > dx;
        const panes = [...deduped].sort((a, b) => (horizontal ? (a.rect.top - b.rect.top) : (a.rect.left - b.rect.left)));
        return { isSplit: true, orientation: horizontal ? 'horizontal' : 'vertical', panes };
    } catch (e) {
        return { isSplit: false, orientation: 'vertical', panes: [] };
    }
}

function getVisibleChatViewportsSorted() {
    return getSplitLayoutInfo().panes;
}

function getActiveChatViewport() {
    const info = getSplitLayoutInfo();
    if (!info.panes.length) {
        return typeof document !== 'undefined' ? document.querySelector('[data-testid="autoscroll-viewport"]') : null;
    }
    if (info.isSplit && isViewingBtwBranch()) {
        return info.panes[info.panes.length - 1].el;
    }
    return info.panes[0].el;
}

function applyToolkitLayoutCss() {
    if (!document.head) return;
    const cfg = getToolkitSettings();
    let styleEl = document.getElementById('agy-toolkit-layout-style');
    if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'agy-toolkit-layout-style';
        document.head.appendChild(styleEl);
    } else if (document.head.lastElementChild !== styleEl) {
        // Keep layout overrides at the end of <head> so late-injected app stylesheets cannot override them
        document.head.appendChild(styleEl);
    }

    const rules = [];
    if (cfg.chatWidth === 'wide') {
        rules.push('html body [data-testid="autoscroll-viewport"] > div:is(.mx-auto.w-full, [class*="max-w-"]) { max-width: 960px !important; }');
    } else if (cfg.chatWidth === 'wider') {
        rules.push('html body [data-testid="autoscroll-viewport"] > div:is(.mx-auto.w-full, [class*="max-w-"]) { max-width: 1200px !important; }');
    } else if (cfg.chatWidth === 'full') {
        rules.push('html body [data-testid="autoscroll-viewport"] > div:is(.mx-auto.w-full, [class*="max-w-"]) { max-width: 94% !important; }');
    }

    const nextCss = rules.join('\n');
    if (styleEl.textContent !== nextCss) {
        styleEl.textContent = nextCss;
    }
}

async function exportActiveChatMarkdown() {
    const convId = getActiveConversationId();
    let md = null;

    if (convId) {
        try {
            const resp = await fetch('http://127.0.0.1:39228/export-chat?convId=' + encodeURIComponent(convId), { cache: 'no-store' });
            if (resp.ok) {
                const txt = await resp.text();
                if (txt && txt.trim().length > 20) md = txt;
            }
        } catch (e) {}
    }

    // Fallback: extract cleanly from currently rendered conversation DOM
    if (!md) {
        const viewport = getActiveChatViewport();
        if (viewport) {
            const blocks = viewport.querySelectorAll('[data-testid="user-message-content"], [data-testid="agent-response"]');
            const lines = [
                '# AntiGravity Conversation Export',
                '',
                '- **Exported:** ' + new Date().toISOString(),
                '',
                '---',
                ''
            ];
            let count = 0;
            blocks.forEach((el) => {
                const tid = el.getAttribute('data-testid');
                const txt = (el.innerText || el.textContent || '').trim();
                if (!txt) return;
                count++;
                lines.push(tid === 'user-message-content' ? '## 👤 User' : '## 🤖 Assistant');
                lines.push('');
                lines.push(txt);
                lines.push('');
                lines.push('---');
                lines.push('');
            });
            if (count > 0) md = lines.join('\n');
        }
    }

    if (!md) return { ok: false, reason: 'empty' };

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
    const filename = `antigravity-chat-${stamp}.md`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        try { a.remove(); } catch (e) {}
        try { URL.revokeObjectURL(url); } catch (e) {}
    }, 300);
    return { ok: true, filename };
}

function initToolkitFeatures() {
    // Cleanup prior hot-reload instances
    ['agy-toolkit-features-style', 'agy-toolkit-layout-style', 'agy-ctx-popover', 'agy-ctx-alert-toast', 'agy-star-toast', 'agy-wn-toast', 'agy-prompt-nav', 'agy-bm-popover', 'agy-bm-stage', 'agy-bm-inline-popover', 'agy-search-backdrop', 'agy-search-modal', 'agy-quota-popover', 'agy-model-quota-wrap'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.remove();
    });
    document.querySelectorAll('.agy-model-quota-wrap').forEach((el) => { try { el.remove(); } catch (e) {} });

    const featStyle = document.createElement('style');
    featStyle.id = 'agy-toolkit-features-style';
    featStyle.textContent = `
        /* Compact 12x12 Split-Pane Indicator inside Context Capsule (0 extra topbar buttons!) */
        .agy-ctx-split-glyph {
            display: none;
            align-items: center;
            justify-content: center;
            width: 12px;
            height: 12px;
            flex-shrink: 0;
            margin-right: 1px;
        }
        .agy-ctx-split-glyph.visible {
            display: inline-flex !important;
        }
        /* /btw Popover Branch Strip (quietly inside Context & Memory popovers only) */
        .agy-btw-strip {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 5px;
            padding: 6px 8px;
            margin-bottom: 8px;
            border-radius: 8px;
            border: 1px solid rgba(167, 139, 250, 0.25);
            background: rgba(139, 92, 246, 0.08);
            font-size: 11px;
        }
        .agy-btw-chip {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            max-width: 195px;
            padding: 3px 8px;
            border-radius: 9999px;
            border: 1px solid var(--border, rgba(128, 128, 128, 0.28));
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            font-size: 10.5px;
            font-weight: 600;
            cursor: pointer;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            transition: all 0.14s ease;
        }
        .agy-btw-chip:hover {
            color: var(--foreground, #e8eaed);
            border-color: rgba(167, 139, 250, 0.5);
        }
        .agy-btw-chip.active {
            color: #ede9fe;
            background: rgba(139, 92, 246, 0.28);
            border-color: rgba(167, 139, 250, 0.65);
        }
        /* Context Miniature Bar right before Language Switcher */
        .agy-ctx-mini-bar {
            display: none;
            align-items: center;
            gap: 4px;
            height: 28px;
            box-sizing: border-box;
            padding: 0 7px;
            border-radius: 9999px;
            border: 1px solid var(--border, rgba(128, 128, 128, 0.22));
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            font-size: 10.5px;
            font-weight: 600;
            font-variant-numeric: tabular-nums;
            cursor: pointer;
            transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
            white-space: nowrap;
        }
        .agy-ctx-mini-bar.visible {
            display: inline-flex;
        }
        .agy-ctx-mini-bar:hover {
            border-color: var(--glass-border, rgba(128, 128, 128, 0.4));
            background: var(--secondary, rgba(128, 128, 128, 0.12));
            color: var(--foreground, #e8eaed);
        }
        .agy-ctx-mini-track {
            width: 24px;
            height: 5px;
            border-radius: 9999px;
            background: var(--secondary, rgba(128, 128, 128, 0.24));
            overflow: hidden;
            flex-shrink: 0;
        }
        .agy-ctx-mini-fill {
            height: 100%;
            width: 0%;
            border-radius: 9999px;
            background: #34d399;
            transition: width 0.35s ease, background-color 0.25s ease;
        }
        .agy-ctx-mini-bar.level-warn .agy-ctx-mini-fill { background: #fbbf24; }
        .agy-ctx-mini-bar.level-warn { color: #fbbf24; border-color: rgba(251, 191, 36, 0.38); }
        .agy-ctx-mini-bar.level-danger .agy-ctx-mini-fill { background: #f87171; }
        .agy-ctx-mini-bar.level-danger {
            color: #f87171;
            border-color: rgba(248, 113, 113, 0.48);
            animation: agy-ctx-pulse 2s infinite;
        }
        .agy-ctx-mini-bar.is-loading {
            color: var(--muted-foreground, #9aa0a6);
            border-color: var(--border, rgba(128, 128, 128, 0.28));
            animation: none;
        }
        .agy-ctx-mini-bar.is-loading .agy-ctx-mini-track {
            position: relative;
        }
        .agy-ctx-mini-bar.is-loading .agy-ctx-mini-fill {
            width: 45% !important;
            background: linear-gradient(90deg, transparent, rgba(148, 163, 184, 0.75), transparent);
            transition: none;
            animation: agy-ctx-shimmer 0.9s linear infinite;
        }
        @keyframes agy-ctx-shimmer {
            0% { transform: translateX(-110%); }
            100% { transform: translateX(240%); }
        }
        @keyframes agy-ctx-pulse {
            0%, 100% { box-shadow: 0 0 0 0 rgba(248, 113, 113, 0); }
            50% { box-shadow: 0 0 0 3px rgba(248, 113, 113, 0.18); }
        }

        /* Context Detail Popover + Context X-Ray (v3.2.0 Hybrid A+B Unified UI) */
        .agy-ctx-popover {
            position: fixed;
            top: 40px;
            right: 220px;
            width: 350px;
            box-sizing: border-box;
            background: var(--card, var(--background, #1c1d22));
            border: 1px solid var(--card-border, var(--border, #34373e));
            border-radius: 14px;
            padding: 14px;
            box-shadow: 0 18px 42px rgba(0, 0, 0, 0.42), 0 2px 8px rgba(0, 0, 0, 0.18);
            color: var(--foreground, #e8eaed);
            z-index: 2147483644;
            display: none;
            flex-direction: column;
            gap: 12px;
            font-family: inherit;
            font-size: 12px;
            backdrop-filter: blur(16px);
            -webkit-app-region: no-drag;
            user-select: none;
            transition: width 0.16s ease;
            animation: agy-toast-in 0.14s ease-out;
        }
        .agy-ctx-popover.is-smart-compact {
            width: min(560px, calc(100vw - 24px));
            max-height: min(84vh, 700px);
            padding: 15px 17px 14px;
            border-radius: 16px;
            gap: 9px;
            user-select: text;
            overflow: hidden;
        }
        .agy-ctx-popover.is-lang-menu {
            width: 244px;
            max-height: min(440px, calc(100vh - 56px));
            padding: 7px;
            border-radius: 13px;
            gap: 2px;
            overflow-y: auto;
            overscroll-behavior: contain;
            user-select: none;
        }
        .agy-ctx-compact-row { display: flex; gap: 6px; align-items: stretch; width: 100%; }
        .agy-sc-scope-hint {
            font-size: 11px; color: var(--muted-foreground, #8e97a8); line-height: 1.35;
            margin-top: 2px;
        }
        .agy-sc-telemetry-row {
            flex-shrink: 0; display: flex; align-items: stretch; gap: 6px; width: 100%;
        }
        .agy-sc-telemetry-bar {
            flex: 1 1 auto; min-width: 0; display: flex; align-items: center; justify-content: space-between; gap: 8px;
            padding: 5px 10px; border-radius: 9px;
            background: rgba(128, 128, 128, 0.07); border: 1px solid rgba(160, 174, 192, 0.14);
            font-size: 11px; color: var(--muted-foreground, #9aa3b2);
            cursor: pointer; box-sizing: border-box; text-align: left; font-family: inherit;
            transition: background 0.12s ease, border-color 0.12s ease;
        }
        .agy-sc-telemetry-bar:hover { background: rgba(128, 128, 128, 0.13); border-color: rgba(129, 140, 248, 0.35); color: var(--foreground, #eef0f6); }
        .agy-sc-refresh-btn {
            flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; gap: 4px;
            padding: 4px 9px; border-radius: 9px;
            background: rgba(128, 128, 128, 0.07); border: 1px solid rgba(160, 174, 192, 0.16);
            font-size: 11px; color: var(--muted-foreground, #9aa3b2);
            cursor: pointer; font-family: inherit; white-space: nowrap;
            transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
        }
        .agy-sc-refresh-btn:hover { background: rgba(129, 140, 248, 0.14); border-color: rgba(129, 140, 248, 0.42); color: var(--foreground, #eef0f6); }
        .agy-sc-cache-tag {
            display: inline-block; padding: 1px 6px; border-radius: 99px; font-size: 10px; font-weight: 600;
            background: rgba(52, 211, 153, 0.14); color: #34d399; margin-left: 5px;
        }
        .agy-sc-usage-drawer {
            flex-shrink: 0; display: flex; flex-direction: column; gap: 8px;
            padding: 10px 12px; border-radius: 11px;
            background: rgba(0, 0, 0, 0.24); border: 1px solid rgba(160, 174, 192, 0.18);
            max-height: 270px; overflow-y: auto; overscroll-behavior: contain; font-size: 11px;
        }
        .agy-sc-model-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
        .agy-sc-model-sel {
            flex: 1; min-width: 180px; display: inline-flex; align-items: center; justify-content: space-between; gap: 8px;
            background: var(--card, #18191e); color: var(--foreground, #eef0f6);
            border: 1px solid rgba(160, 174, 192, 0.26); border-radius: 7px; padding: 5px 9px;
            font-size: 11.5px; font-family: inherit; cursor: pointer; text-align: left;
            transition: border-color 0.12s ease;
        }
        .agy-sc-model-sel:hover, .agy-sc-model-sel.open { border-color: rgba(129, 140, 248, 0.55); }
        .agy-sc-model-list {
            display: flex; flex-direction: column; gap: 3px; padding: 4px;
            border-radius: 9px; background: var(--card, #16181d);
            border: 1px solid rgba(129, 140, 248, 0.32);
        }
        .agy-sc-model-opt {
            display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%;
            padding: 6px 8px; border-radius: 7px; border: none; background: transparent;
            color: var(--foreground, #eef0f6); font-family: inherit; font-size: 11.5px;
            text-align: left; cursor: pointer; transition: background 0.1s ease;
        }
        .agy-sc-model-opt:hover { background: rgba(129, 140, 248, 0.14); }
        .agy-sc-model-opt.selected { background: rgba(52, 211, 153, 0.13); color: #6ee7b7; }
        .agy-sc-model-opt-meta { font-size: 10px; color: var(--muted-foreground, #8e97a8); display: block; margin-top: 1px; }
        .agy-sc-archive-link {
            border: 1px solid rgba(160, 174, 192, 0.18); background: rgba(128, 128, 128, 0.06);
            color: var(--muted-foreground, #a5adbd); font-size: 10.5px; font-weight: 500;
            padding: 2px 8px; border-radius: 99px; cursor: pointer; font-family: inherit;
            transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
        }
        .agy-sc-archive-link:hover, .agy-sc-archive-link.active {
            background: rgba(129, 140, 248, 0.16); border-color: rgba(129, 140, 248, 0.42);
            color: var(--foreground, #eef0f6);
        }
        .agy-sc-qgrid { display: flex; flex-direction: column; gap: 4px; }
        .agy-sc-qrow { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 10.5px; color: var(--muted-foreground, #9aa3b2); }
        .agy-sc-qbar { flex: 0 0 64px; height: 4px; border-radius: 99px; background: rgba(128,128,128,0.2); overflow: hidden; }
        .agy-sc-qfill { height: 100%; border-radius: 99px; background: #34d399; }
        .agy-sc-qfill.warn { background: #fbbf24; }
        .agy-sc-qfill.full { background: #f87171; }
        .agy-sc-log-list { display: flex; flex-direction: column; gap: 3px; border-top: 1px solid rgba(128,128,128,0.16); padding-top: 6px; }
        .agy-sc-log-item { display: flex; justify-content: space-between; gap: 6px; font-size: 10px; font-family: ui-monospace, Consolas, monospace; color: var(--muted-foreground, #9aa3b2); }
        .agy-sc-quickbar {
            flex-shrink: 0; display: flex; align-items: center; gap: 7px;
        }
        .agy-sc-edit-actions {
            display: flex; align-items: center; justify-content: space-between; gap: 8px;
            padding-top: 4px;
        }
        .agy-sc-link.pill-close {
            background: rgba(129, 140, 248, 0.16); color: #a5b4fc; padding: 3px 8px; font-weight: 600;
        }
        .agy-sc-link.pill-close:hover { background: rgba(129, 140, 248, 0.28); color: #fff; }

        /* Redesigned calm, self-explaining Smart Compact UI */
        .agy-sc-back {
            border: 1px solid var(--border, rgba(128, 128, 128, 0.22));
            background: rgba(128, 128, 128, 0.08);
            color: var(--muted-foreground, #a1a8b8);
            border-radius: 8px; height: 26px; min-width: 26px; padding: 0 7px; font-size: 12px;
            cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
            transition: background 0.14s ease, color 0.14s ease;
        }
        .agy-sc-back:hover { background: rgba(128, 128, 128, 0.2); color: var(--foreground, #fff); }
        .agy-sc-head-title { font-size: 14px; font-weight: 700; color: var(--foreground, #f1f3f8); letter-spacing: -0.01em; }
        .agy-sc-save-pill {
            display: inline-flex; align-items: center; padding: 2px 7px; border-radius: 999px;
            background: rgba(52, 211, 153, 0.14); color: #34d399; font-size: 11px; font-weight: 700;
            font-variant-numeric: tabular-nums; margin-left: 5px;
        }
        .agy-sc-intro {
            font-size: 12px; line-height: 1.45; color: var(--muted-foreground, #9aa3b2);
            margin: -3px 0 0; flex-shrink: 0;
        }
        .agy-sc-banner {
            flex-shrink: 0; display: flex; align-items: center; justify-content: space-between; gap: 10px;
            padding: 9px 12px; border-radius: 10px; font-size: 11.5px; line-height: 1.38;
            background: rgba(251, 191, 36, 0.09); border: 1px solid rgba(251, 191, 36, 0.26); color: #fcd34d;
        }
        .agy-sc-meter-wrap { flex-shrink: 0; display: flex; flex-direction: column; gap: 6px; }
        .agy-sc-bar { height: 6px; border-radius: 999px; background: rgba(128,128,128,0.16); overflow: hidden; display: flex; }
        .agy-sc-seg { height: 100%; transition: width 0.22s ease; }
        .agy-sc-seg.keep { background: #34d399; }
        .agy-sc-seg.brief { background: #fbbf24; }
        .agy-sc-seg.drop { background: rgba(248, 113, 113, 0.45); }
        .agy-sc-legend {
            display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
            font-size: 11px; color: var(--muted-foreground, #9aa3b2);
        }
        .agy-sc-legend-items { display: inline-flex; align-items: center; gap: 12px; flex-wrap: wrap; }
        .agy-sc-leg-chip { display: inline-flex; align-items: center; gap: 5px; font-variant-numeric: tabular-nums; }
        .agy-sc-leg-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
        .agy-sc-scope-seg {
            display: inline-flex; padding: 2px; border-radius: 8px;
            background: rgba(128,128,128,0.12); border: 1px solid rgba(128,128,128,0.16); gap: 2px;
        }
        .agy-sc-scope-btn {
            border: none; background: transparent; color: var(--muted-foreground, #9aa3b2);
            font-size: 10.5px; font-weight: 600; padding: 3px 8px; border-radius: 6px; cursor: pointer;
        }
        .agy-sc-scope-btn.active { background: var(--card, #262933); color: var(--foreground, #f1f3f8); }

        /* Scrollable container: min-height: 0 + flex-shrink: 0 children guarantees smooth wheel scrolling! */
        .agy-sc-scroll {
            flex: 1 1 auto;
            min-height: 0;
            max-height: min(46vh, 390px);
            overflow-y: auto;
            overscroll-behavior: contain;
            display: flex;
            flex-direction: column;
            gap: 9px;
            padding: 2px 4px 2px 0;
            scrollbar-width: thin;
            scrollbar-color: rgba(160, 174, 192, 0.35) transparent;
        }
        .agy-sc-scroll > * { flex-shrink: 0; }
        .agy-sc-card {
            flex-shrink: 0;
            border: 1px solid var(--border, rgba(160, 174, 192, 0.16));
            border-radius: 12px;
            padding: 11px 13px;
            background: rgba(255, 255, 255, 0.025);
            display: flex;
            flex-direction: column;
            gap: 7px;
            transition: border-color 0.14s ease, opacity 0.14s ease, background 0.14s ease;
        }
        .agy-sc-card:hover { border-color: rgba(160, 174, 192, 0.28); }
        .agy-sc-card.is-drop { opacity: 0.56; background: rgba(128, 128, 128, 0.02); }
        .agy-sc-card.is-drop .agy-sc-title { text-decoration: line-through; }
        .agy-sc-card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
        .agy-sc-title {
            font-size: 12.5px; font-weight: 600; line-height: 1.38;
            color: var(--foreground, #eef0f6); word-break: break-word;
            display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
        }
        .agy-sc-tag {
            flex-shrink: 0; font-size: 10px; font-weight: 600; padding: 2px 7px; border-radius: 999px;
            border: 1px solid transparent; white-space: nowrap;
        }
        .agy-sc-tag.active { color: #34d399; background: rgba(52,211,153,0.12); border-color: rgba(52,211,153,0.24); }
        .agy-sc-tag.rule { color: #fbbf24; background: rgba(251,191,36,0.12); border-color: rgba(251,191,36,0.26); }
        .agy-sc-tag.decision { color: #38bdf8; background: rgba(56,189,248,0.12); border-color: rgba(56,189,248,0.24); }
        .agy-sc-tag.idea { color: #a78bfa; background: rgba(167,139,250,0.12); border-color: rgba(167,139,250,0.24); }
        .agy-sc-tag.todo { color: #fbbf24; background: rgba(251,191,36,0.12); border-color: rgba(251,191,36,0.24); }
        .agy-sc-tag.done { color: #94a3b8; background: rgba(148,163,184,0.12); border-color: rgba(148,163,184,0.22); }
        .agy-sc-tag.dead_end { color: #f87171; background: rgba(248,113,113,0.12); border-color: rgba(248,113,113,0.24); }
        .agy-sc-tag.note { color: #60a5fa; background: rgba(96,165,250,0.12); border-color: rgba(96,165,250,0.24); }
        .agy-sc-preview {
            font-size: 11.5px; line-height: 1.42; color: var(--muted-foreground, #9aa3b2);
            display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
        }
        .agy-sc-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding-top: 2px; }
        .agy-sc-pills {
            display: inline-flex; padding: 2px; border-radius: 8px; gap: 2px;
            background: rgba(128, 128, 128, 0.11); border: 1px solid rgba(128, 128, 128, 0.16);
        }
        .agy-sc-pill {
            border: none; background: transparent; color: var(--muted-foreground, #9aa3b2);
            font-size: 11px; font-weight: 600; padding: 4px 9px; border-radius: 6px;
            cursor: pointer; line-height: 1.1; transition: background 0.12s ease, color 0.12s ease;
        }
        .agy-sc-pill:hover { color: var(--foreground, #fff); }
        .agy-sc-pill.on-keep { background: rgba(52, 211, 153, 0.2); color: #34d399; }
        .agy-sc-pill.on-brief { background: rgba(251, 191, 36, 0.2); color: #fbbf24; }
        .agy-sc-pill.on-drop { background: rgba(248, 113, 113, 0.18); color: #f87171; }
        .agy-sc-meta-right { display: inline-flex; align-items: center; gap: 10px; font-size: 11px; color: var(--muted-foreground, #8e97a8); }
        .agy-sc-link {
            border: none; background: transparent; color: var(--muted-foreground, #9aa3b2);
            font-size: 11px; font-weight: 500; cursor: pointer; padding: 2px 4px; border-radius: 5px;
        }
        .agy-sc-link:hover { color: var(--foreground, #f1f3f8); background: rgba(128, 128, 128, 0.14); }
        .agy-sc-edit {
            display: flex; flex-direction: column; gap: 6px; margin-top: 4px; padding-top: 9px;
            border-top: 1px solid rgba(128, 128, 128, 0.16);
        }
        .agy-sc-lbl { font-size: 10.5px; color: var(--muted-foreground, #9aa3b2); font-weight: 600; }
        .agy-sc-input, .agy-sc-ta {
            width: 100%; box-sizing: border-box; background: rgba(0,0,0,0.22); color: var(--foreground, #eef0f6);
            border: 1px solid var(--border, rgba(160, 174, 192, 0.24)); border-radius: 8px; padding: 7px 9px;
            font-family: inherit; font-size: 12px; line-height: 1.4;
        }
        .agy-sc-input:focus, .agy-sc-ta:focus { outline: 1.5px solid #34d399; outline-offset: 0; border-color: #34d399; }
        .agy-sc-ta { resize: vertical; min-height: 58px; }

        /* Collapsed calm media accordion */
        .agy-sc-media-box {
            flex-shrink: 0; border: 1px solid var(--border, rgba(160, 174, 192, 0.16));
            border-radius: 12px; background: rgba(255, 255, 255, 0.02);
        }
        .agy-sc-media-head {
            width: 100%; border: none; background: transparent; color: inherit; cursor: pointer;
            padding: 11px 13px; display: flex; align-items: center; justify-content: space-between; gap: 10px;
            text-align: left; font-family: inherit;
        }
        .agy-sc-media-head:hover { background: rgba(128, 128, 128, 0.06); border-radius: 12px; }
        .agy-sc-media-body {
            padding: 0 11px 11px; display: flex; flex-direction: column; gap: 7px;
            border-top: 1px solid rgba(128, 128, 128, 0.14); padding-top: 9px;
        }
        .agy-sc-add-trigger {
            flex-shrink: 0; width: 100%; padding: 9px 12px; border-radius: 11px;
            border: 1px dashed rgba(160, 174, 192, 0.28); background: transparent;
            color: var(--muted-foreground, #9aa3b2); font-size: 12px; font-weight: 500;
            cursor: pointer; text-align: center; transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
        }
        .agy-sc-add-trigger:hover { border-color: #34d399; color: var(--foreground, #f1f3f8); background: rgba(52,211,153,0.06); }
        .agy-sc-foot {
            flex-shrink: 0; display: flex; align-items: center; justify-content: space-between; gap: 10px;
            flex-wrap: wrap; padding-top: 10px; border-top: 1px solid var(--border, rgba(160, 174, 192, 0.16));
        }
        .agy-sc-btn {
            border: 1px solid var(--border, rgba(160, 174, 192, 0.24)); background: rgba(128, 128, 128, 0.10);
            color: var(--foreground, #eef0f6); border-radius: 9px; padding: 7px 12px; font-size: 12px;
            font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; white-space: nowrap;
            transition: background 0.14s ease, border-color 0.14s ease;
        }
        .agy-sc-btn:hover:not(:disabled) { border-color: rgba(160, 174, 192, 0.45); background: rgba(128, 128, 128, 0.18); }
        .agy-sc-btn:disabled { opacity: 0.5; cursor: wait; }
        .agy-sc-btn.primary { background: #10b981; border-color: transparent; color: #ffffff; padding: 7px 14px; }
        .agy-sc-btn.primary:hover:not(:disabled) { background: #059669; }
        .agy-sc-btn.sm { padding: 4px 9px; font-size: 11px; border-radius: 7px; }
        .agy-ctx-popover input[type="checkbox"] { accent-color: #10b981; }
        .agy-sc-raw {
            flex-shrink: 0; max-height: 150px; overflow: auto; font-size: 11px; line-height: 1.45;
            white-space: pre-wrap; word-break: break-word; padding: 10px 12px; border-radius: 10px;
            background: rgba(0,0,0,0.28); border: 1px solid rgba(160,174,192,0.18); margin: 0;
            font-family: ui-monospace, Consolas, monospace;
        }
        .agy-sc-status {
            flex-shrink: 0; font-size: 11.5px; color: #34d399; text-align: center;
            padding: 6px 10px; border-radius: 8px; background: rgba(52, 211, 153, 0.10);
        }
        @media (prefers-reduced-motion: reduce) { .agy-sc-seg, .agy-sc-card { transition: none; } }
        .agy-ctx-popover.open { display: flex; }
        .agy-ctx-pop-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }
        .agy-ctx-head-left {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            min-width: 0;
            font-size: 12px;
            font-weight: 600;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-ctx-head-right {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            flex-shrink: 0;
        }
        .agy-ctx-model-pill {
            max-width: 170px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            padding: 2px 7px;
            border-radius: 6px;
            background: var(--secondary, rgba(128, 128, 128, 0.14));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.16));
            color: var(--foreground, #e8eaed);
            font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
            font-size: 10.5px;
            font-weight: 500;
        }
        .agy-ctx-pop-close {
            width: 24px;
            height: 24px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            color: var(--muted-foreground, #9aa0a6);
            border-radius: 6px;
            font-size: 11.5px;
            transition: background 0.14s ease, color 0.14s ease;
        }
        .agy-ctx-pop-close:hover { background: var(--secondary, rgba(128,128,128,0.18)); color: var(--foreground); }
        .agy-ctx-hero {
            display: flex;
            align-items: baseline;
            justify-content: space-between;
            gap: 8px;
        }
        .agy-ctx-hero-left {
            display: inline-flex;
            align-items: baseline;
            gap: 8px;
        }
        .agy-ctx-hero-pct {
            font-size: 26px;
            font-weight: 700;
            line-height: 1;
            letter-spacing: -0.02em;
            font-variant-numeric: tabular-nums;
            color: var(--foreground, #f8fafc);
        }
        .agy-ctx-status-pill {
            padding: 2px 8px;
            border-radius: 9999px;
            background: var(--secondary, rgba(128, 128, 128, 0.14));
            font-size: 11px;
            font-weight: 600;
            white-space: nowrap;
        }
        .agy-ctx-hero-tokens {
            font-size: 12px;
            font-variant-numeric: tabular-nums;
            color: var(--muted-foreground, #9aa0a6);
            white-space: nowrap;
        }
        .agy-ctx-hero-tokens strong {
            color: var(--foreground, #e8eaed);
            font-weight: 600;
        }
        .agy-ctx-scale-trigger {
            width: 100%;
            box-sizing: border-box;
            text-align: left;
            padding: 9px 10px;
            border-radius: 10px;
            background: var(--secondary, rgba(128, 128, 128, 0.10));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.18));
            cursor: pointer;
            display: flex;
            flex-direction: column;
            gap: 7px;
            font-family: inherit;
            transition: border-color 0.15s ease, background 0.15s ease;
        }
        .agy-ctx-scale-trigger:hover {
            border-color: var(--glass-border, rgba(160, 174, 192, 0.45));
            background: var(--onyx-selected, var(--secondary, rgba(128, 128, 128, 0.15)));
        }
        .agy-ctx-scale-static {
            width: 100%;
            box-sizing: border-box;
            padding: 9px 10px;
            border-radius: 10px;
            background: var(--secondary, rgba(128, 128, 128, 0.10));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.18));
            display: flex;
            flex-direction: column;
            gap: 7px;
        }
        .agy-ctx-xray-notice {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 7px 10px;
            border-radius: 9px;
            background: rgba(251, 191, 36, 0.08);
            border: 1px solid rgba(251, 191, 36, 0.24);
            font-size: 11px;
            line-height: 1.35;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-ctx-restart-inline {
            flex-shrink: 0;
            padding: 4px 9px;
            border-radius: 7px;
            border: 1px solid rgba(251, 191, 36, 0.36);
            background: rgba(251, 191, 36, 0.14);
            color: var(--foreground, #f8fafc);
            font-family: inherit;
            font-size: 11px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.15s ease, border-color 0.15s ease;
        }
        .agy-ctx-restart-inline:hover {
            background: rgba(251, 191, 36, 0.24);
            border-color: rgba(251, 191, 36, 0.55);
        }
        .agy-ctx-restart-inline:disabled {
            opacity: 0.6;
            cursor: default;
        }
        .agy-ctx-track-wrap {
            position: relative;
            padding: 2px 0;
        }
        .agy-ctx-split-bar {
            display: flex;
            width: 100%;
            height: 9px;
            box-sizing: border-box;
            padding: 1px;
            border-radius: 9999px;
            overflow: hidden;
            background: var(--card, rgba(15, 16, 20, 0.65));
            gap: 1.5px;
        }
        .agy-ctx-seg {
            height: 100%;
            min-width: 2px;
            transition: width 0.3s ease;
        }
        .agy-ctx-seg:first-child { border-top-left-radius: 9999px; border-bottom-left-radius: 9999px; }
        .agy-ctx-seg:last-child { border-top-right-radius: 9999px; border-bottom-right-radius: 9999px; }
        .agy-ctx-thr-tick {
            position: absolute;
            top: 0;
            bottom: 0;
            width: 2px;
            border-radius: 2px;
            background: var(--muted-foreground, #9aa0a6);
            opacity: 0.62;
            pointer-events: none;
        }
        .agy-ctx-scale-foot {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            font-size: 11px;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-ctx-scale-toggle {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-weight: 500;
            color: var(--foreground, #e8eaed);
        }
        .agy-ctx-chev {
            display: inline-flex;
            transition: transform 0.2s ease;
        }
        .agy-ctx-chev.open { transform: rotate(180deg); }
        .agy-ctx-legend {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px 14px;
            font-size: 11.5px;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-ctx-leg-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            min-width: 0;
        }
        .agy-ctx-leg-label {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            min-width: 0;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .agy-ctx-leg-cnt { opacity: 0.72; }
        .agy-ctx-leg-val {
            color: var(--foreground, #e8eaed);
            font-weight: 600;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
            flex-shrink: 0;
        }
        .agy-ctx-expanded-list {
            display: flex;
            flex-direction: column;
            gap: 9px;
            font-size: 11.5px;
        }
        .agy-ctx-cat-row {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }
        .agy-ctx-cat-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            font-variant-numeric: tabular-nums;
        }
        .agy-ctx-cat-name {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            min-width: 0;
            color: var(--foreground, #e8eaed);
            font-weight: 500;
        }
        .agy-ctx-cat-val {
            font-weight: 600;
            color: var(--foreground, #e8eaed);
            white-space: nowrap;
            flex-shrink: 0;
        }
        .agy-ctx-cat-share {
            font-weight: 400;
            color: var(--muted-foreground, #9aa0a6);
            margin-left: 3px;
        }
        .agy-ctx-cat-track {
            width: 100%;
            height: 5px;
            border-radius: 9999px;
            background: var(--secondary, rgba(128, 128, 128, 0.2));
            overflow: hidden;
        }
        .agy-ctx-cat-fill {
            height: 100%;
            border-radius: 9999px;
            transition: width 0.28s ease;
        }
        .agy-ctx-cat-hint {
            font-size: 10.5px;
            line-height: 1.25;
            color: var(--muted-foreground, #9aa0a6);
            opacity: 0.82;
        }
        .agy-ctx-meta-strip {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding: 7px 10px;
            border-radius: 10px;
            background: var(--secondary, rgba(128, 128, 128, 0.10));
            font-size: 11px;
            font-variant-numeric: tabular-nums;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-ctx-meta-item {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            white-space: nowrap;
        }
        .agy-ctx-meta-item strong {
            color: var(--foreground, #e8eaed);
            font-weight: 600;
        }
        .agy-ctx-meta-sep { opacity: 0.36; }
        .agy-ctx-compact-btn {
            width: 100%;
            box-sizing: border-box;
            padding: 8px 11px;
            border-radius: 10px;
            border: 1px solid var(--border, rgba(128, 128, 128, 0.22));
            background: var(--secondary, rgba(128, 128, 128, 0.12));
            color: var(--foreground, #e8eaed);
            font-family: inherit;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            transition: background 0.15s ease, border-color 0.15s ease;
        }
        .agy-ctx-compact-btn:hover {
            background: var(--onyx-selected, rgba(128, 128, 128, 0.22));
            border-color: var(--glass-border, rgba(160, 174, 192, 0.38));
        }
        .agy-ctx-compact-left {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            min-width: 0;
        }
        .agy-ctx-reclaim-pill {
            padding: 2px 7px;
            border-radius: 6px;
            background: var(--card, rgba(20, 22, 26, 0.8));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.22));
            color: #34d399;
            font-size: 11px;
            font-weight: 700;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
            flex-shrink: 0;
        }
        .agy-ctx-bar-lg {
            width: 100%;
            height: 7px;
            border-radius: 9999px;
            background: var(--secondary, rgba(128, 128, 128, 0.22));
            overflow: hidden;
        }
        .agy-ctx-bar-lg-fill {
            height: 100%;
            border-radius: 9999px;
            transition: width 0.35s ease, background-color 0.25s ease;
        }
        .agy-ctx-pop-actions {
            display: flex;
            gap: 6px;
            margin-top: 2px;
        }
        .agy-mini-btn {
            flex: 1;
            padding: 7px 10px;
            border-radius: 9px;
            border: 1px solid var(--border, rgba(128, 128, 128, 0.22));
            background: var(--secondary, rgba(128, 128, 128, 0.12));
            color: var(--foreground, #e8eaed);
            font-size: 11.5px;
            font-weight: 600;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            text-align: center;
            white-space: nowrap;
            transition: background 0.15s ease, border-color 0.15s ease;
        }
        .agy-mini-btn:hover { background: var(--onyx-selected, rgba(128, 128, 128, 0.24)); }
        .agy-mini-btn.accent {
            background: rgba(245, 158, 11, 0.14);
            border-color: rgba(245, 158, 11, 0.32);
            color: #fbbf24;
        }
        .agy-mini-btn.accent:hover { background: rgba(245, 158, 11, 0.22); }

        /* Threshold Auto-Popup Dropdown (only when mini-bar is hidden; anchored strictly below topbar controls) */
        .agy-ctx-alert-toast {
            position: fixed;
            top: 44px;
            left: 16px;
            width: 332px;
            box-sizing: border-box;
            background: var(--card, var(--background, #1c1d22));
            border: 1px solid var(--card-border, var(--border, #34373e));
            border-radius: 14px;
            padding: 13px 14px;
            box-shadow: 0 18px 42px rgba(0, 0, 0, 0.42), 0 2px 8px rgba(0, 0, 0, 0.18);
            color: var(--foreground, #e8eaed);
            z-index: 6620;
            display: none;
            flex-direction: column;
            gap: 9px;
            font-family: inherit;
            backdrop-filter: blur(16px);
            -webkit-app-region: no-drag;
            animation: agy-toast-in 0.18s ease-out;
        }
        .agy-ctx-alert-toast.visible { display: flex; }
        @keyframes agy-toast-in {
            from { opacity: 0; transform: translateY(-6px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .agy-ctx-alert-title {
            font-size: 12px;
            font-weight: 700;
            color: var(--foreground, #e8eaed);
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }
        .agy-ctx-alert-dot {
            display: inline-block;
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #f59e0b;
            margin-right: 6px;
            vertical-align: middle;
        }
        .agy-ctx-alert-body {
            font-size: 11.5px;
            line-height: 1.48;
            color: var(--muted-foreground, #9aa0a6);
        }

        /* Polite One-Time GitHub Star Toast (localized in all 12 languages, shown after 3 days of active use) */
        .agy-star-toast {
            width: 332px;
            z-index: 6615;
            border-color: rgba(251, 191, 36, 0.28);
            box-shadow: 0 18px 42px rgba(0, 0, 0, 0.42), 0 2px 8px rgba(0, 0, 0, 0.18);
        }
        .agy-star-toast-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            font-size: 12.5px;
            font-weight: 700;
            color: var(--foreground, #e8eaed);
        }
        .agy-star-toast-title {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            min-width: 0;
        }
        .agy-star-toast-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 7px;
            margin-top: 2px;
        }
        .agy-star-toast-actions .agy-mini-btn {
            flex: 1 1 auto;
            padding: 7px 10px;
        }
        .agy-mini-btn.star-cta {
            background: rgba(251, 191, 36, 0.15);
            border-color: rgba(251, 191, 36, 0.38);
            color: #fbbf24;
        }
        .agy-mini-btn.star-cta:hover {
            background: rgba(251, 191, 36, 0.25);
            border-color: rgba(251, 191, 36, 0.58);
            color: #fcd34d;
        }
        .agy-star-thanks {
            font-size: 12px;
            font-weight: 600;
            color: #93c5fd;
            text-align: center;
            padding: 5px 2px;
        }
        /* One-Time Major Feature Discovery Toast ("What's New", localized in all 12 languages) */
        .agy-wn-toast {
            width: 382px;
            max-width: calc(100vw - 24px);
            z-index: 6620;
            border-color: rgba(52, 211, 153, 0.36);
            box-shadow: 0 18px 46px rgba(0, 0, 0, 0.48), 0 2px 10px rgba(0, 0, 0, 0.22);
        }
        .agy-wn-sub {
            font-size: 11px;
            color: var(--muted-foreground, #9aa3b2);
            margin-top: -2px;
        }
        .agy-wn-box {
            padding: 7px 9px;
            border-radius: 8px;
            background: rgba(16, 185, 129, 0.07);
            border: 1px solid rgba(52, 211, 153, 0.22);
            font-size: 11px;
            line-height: 1.42;
            display: flex;
            flex-direction: column;
            gap: 3px;
            color: var(--foreground, #e8eaed);
        }
        .agy-wn-list {
            margin: 2px 0;
            padding-left: 16px;
            font-size: 11px;
            line-height: 1.44;
            color: var(--muted-foreground, #c0c7d4);
            display: flex;
            flex-direction: column;
            gap: 3px;
        }
        .agy-wn-warn {
            padding: 6px 8px;
            border-radius: 7px;
            background: rgba(251, 191, 36, 0.08);
            border: 1px solid rgba(251, 191, 36, 0.28);
            color: #fcd34d;
            font-size: 10.8px;
            line-height: 1.38;
        }
        .agy-mini-btn.wn-cta {
            background: rgba(16, 185, 129, 0.18);
            border-color: rgba(52, 211, 153, 0.48);
            color: #6ee7b7;
            font-weight: 600;
        }
        .agy-mini-btn.wn-cta:hover {
            background: rgba(16, 185, 129, 0.28);
            border-color: rgba(52, 211, 153, 0.7);
            color: #a7f3d0;
        }

        /* Optional Hide Upgrade to AI Ultra / Pro promo banner (React-safe, reversible) */
        html[data-agy-hide-upgrade="1"] [data-agy-upgrade-banner="1"] {
            display: none !important;
        }
        html[data-agy-hide-upgrade="1"] [data-agy-upgrade-prev-sep="1"] {
            border-bottom: none !important;
        }

        /* Topbar Search & Bookmarks Buttons (high contrast on both Light & Dark themes) */
        .agy-bm-topbar-btn {
            display: none;
            align-items: center;
            justify-content: center;
            gap: 4px;
            height: 28px;
            min-width: 28px;
            box-sizing: border-box;
            padding: 0 7px;
            border-radius: 9999px;
            border: 1px solid var(--card-border, var(--border, rgba(128, 128, 128, 0.30)));
            background: var(--secondary, rgba(128, 128, 128, 0.09));
            color: var(--secondary-foreground, var(--foreground, #64748b));
            font-size: 10.5px;
            font-weight: 700;
            font-variant-numeric: tabular-nums;
            cursor: pointer;
            transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
            white-space: nowrap;
        }
        .agy-bm-topbar-btn svg {
            width: 14.5px;
            height: 14.5px;
            stroke-width: 2.25;
        }
        .agy-bm-topbar-btn.visible { display: inline-flex; }
        .agy-chr-topbar-btn { position: relative; }
        .agy-chr-topbar-btn svg.cm-dossier-svg { width: 15.5px; height: 15.5px; stroke-width: 1.95; }
        .agy-chr-topbar-btn .cm-nib, .agy-chr-topbar-btn .cm-nib-dot { transition: stroke 0.2s ease, fill 0.2s ease, opacity 0.2s ease; }
        .agy-chr-topbar-btn.rec-on .cm-nib { stroke: #34d399; }
        .agy-chr-topbar-btn.rec-on .cm-nib-dot { fill: #34d399; }
        .agy-chr-topbar-btn.rec-only .cm-nib { stroke: #94a3b8; }
        .agy-chr-topbar-btn.rec-only .cm-nib-dot { fill: #94a3b8; }
        .agy-chr-topbar-btn.rec-sync .cm-nib { stroke: #fbbf24; animation: agyChrPulse 1s ease-in-out infinite; }
        .agy-chr-topbar-btn.rec-sync .cm-nib-dot { fill: #fbbf24; }
        .agy-chr-topbar-btn.rec-pulse { animation: agyChrInjectHalo 1.8s ease-out 2; }
        .agy-chr-busy-spin {
            display: none;
            position: absolute;
            top: -3px;
            right: -3px;
            width: 13px;
            height: 13px;
            border-radius: 999px;
            background: var(--background, #14151a);
            border: 1px solid rgba(251, 191, 36, 0.7);
            color: #fbbf24;
            align-items: center;
            justify-content: center;
            pointer-events: none;
            box-shadow: 0 1px 4px rgba(0,0,0,0.45);
        }
        .agy-chr-topbar-btn.rec-sync .agy-chr-busy-spin {
            display: inline-flex;
        }
        .agy-chr-topbar-btn.rec-sync .agy-chr-busy-spin svg {
            animation: agyChrFlip 1.6s ease-in-out infinite;
        }
        @keyframes agyChrPulse {
            0%, 100% { opacity: 0.45; }
            50% { opacity: 1; }
        }
        @keyframes agyChrFlip {
            0%, 15% { transform: rotate(0deg); }
            45%, 65% { transform: rotate(180deg); }
            95%, 100% { transform: rotate(360deg); }
        }
        @keyframes agyChrInjectHalo {
            0% { box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.52); }
            70% { box-shadow: 0 0 0 6px rgba(52, 211, 153, 0); }
            100% { box-shadow: 0 0 0 0 rgba(52, 211, 153, 0); }
        }
        /* Calm 2-line Project Memory rows (progressive disclosure matching Chat Search) */
        .agy-pm-status-strip {
            display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
            font-size: 11px; color: var(--muted-foreground, #9aa3b2);
            padding: 3px 2px 1px; flex-shrink: 0;
        }
        .agy-pm-status-strip strong { color: var(--foreground, #eef0f6); font-weight: 600; }
        /* Quick Scope & External Sources toolbar inside Chronicle (Modern Web Guidance toolbar pattern) */
        .agy-pm-scope-bar {
            display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
            padding: 5px 7px; border-radius: 9px; flex-shrink: 0;
            border: 1px solid var(--border, rgba(160, 174, 192, 0.14));
            background: rgba(255, 255, 255, 0.025);
        }
        .agy-pm-scope-group {
            display: inline-flex; align-items: center; gap: 3px; flex-wrap: wrap;
        }
        .agy-pm-scope-sep {
            display: inline-block; align-self: stretch; min-block-size: 18px;
            border-inline-start: 1px solid var(--border, rgba(160, 174, 192, 0.22));
            margin: 2px 2px;
        }
        .agy-pm-scope-btn {
            display: inline-flex; align-items: center; gap: 4px;
            min-inline-size: 24px; min-block-size: 24px;
            padding: 2px 8px; border-radius: 6px;
            font-size: 10.5px; font-weight: 500; line-height: 1.2; white-space: nowrap;
            border: 1px solid var(--border, rgba(160, 174, 192, 0.18));
            background: transparent; color: var(--muted-foreground, #9aa3b2);
            cursor: pointer; font-variant-numeric: tabular-nums;
        }
        @media (prefers-reduced-motion: no-preference) {
            .agy-pm-scope-btn { transition: background-color 0.13s ease, border-color 0.13s ease, color 0.13s ease; }
        }
        @media (hover: hover) {
            .agy-pm-scope-btn[aria-pressed="false"]:not([aria-disabled="true"]):hover {
                color: var(--foreground, #eef0f6);
                border-color: rgba(148, 163, 184, 0.42);
                background: rgba(255, 255, 255, 0.05);
            }
            .agy-pm-scope-btn[aria-pressed="true"]:not([aria-disabled="true"]):hover {
                background: rgba(52, 211, 153, 0.23);
                border-color: rgba(52, 211, 153, 0.72);
            }
            .agy-pm-scope-btn.is-chat[aria-pressed="true"]:not([aria-disabled="true"]):hover {
                background: rgba(129, 140, 248, 0.25);
                border-color: rgba(129, 140, 248, 0.76);
            }
        }
        .agy-pm-scope-btn[aria-pressed="true"] {
            background: rgba(52, 211, 153, 0.16);
            border-color: rgba(52, 211, 153, 0.58);
            color: #6ee7b7; font-weight: 600;
            box-shadow: inset 0 0 0 1px rgba(52, 211, 153, 0.2);
        }
        .agy-pm-scope-btn.is-chat[aria-pressed="true"] {
            background: rgba(129, 140, 248, 0.18);
            border-color: rgba(129, 140, 248, 0.62);
            color: #c7d2fe;
            box-shadow: inset 0 0 0 1px rgba(129, 140, 248, 0.22);
        }
        .agy-pm-scope-btn[aria-disabled="true"] {
            opacity: 0.42; cursor: not-allowed;
        }
        .agy-pm-scope-btn:focus-visible {
            outline: 2px solid #34d399; outline-offset: 2px;
        }
        .agy-pm-scope-badge {
            font-size: 9.5px; opacity: 0.8; font-weight: 500;
        }
        .agy-pm-scope-hint {
            font-size: 10px; color: var(--muted-foreground, #8e97a8);
            user-select: none; white-space: nowrap; margin-inline-start: 2px;
        }
        .agy-pm-iso-pill {
            background: rgba(129, 140, 248, 0.18) !important;
            border: 1px solid rgba(129, 140, 248, 0.45) !important;
            color: #c7d2fe !important;
        }
        @media (forced-colors: active) {
            .agy-pm-scope-btn[aria-pressed="true"] {
                background: Highlight; color: HighlightText; border-color: Highlight;
            }
            .agy-pm-scope-btn:focus-visible { outline: 2px solid Highlight; }
            .agy-pm-scope-sep { border-inline-start-color: ButtonText; }
        }
        @media (pointer: coarse) {
            .agy-pm-scope-btn { min-block-size: 32px; padding: 4px 10px; }
        }
        .agy-pm-row {
            width: 100%; box-sizing: border-box; text-align: left;
            display: flex; align-items: center; gap: 10px;
            padding: 8px 11px; border-radius: 10px;
            border: 1px solid var(--border, rgba(160, 174, 192, 0.14));
            background: rgba(255, 255, 255, 0.02);
            color: var(--foreground, #eef0f6); cursor: pointer;
            transition: border-color 0.13s ease, background 0.13s ease;
        }
        .agy-pm-row:hover { border-color: rgba(52, 211, 153, 0.38); background: rgba(52, 211, 153, 0.045); }
        .agy-pm-row.is-pinned { border-color: rgba(251, 191, 36, 0.32); }
        .agy-pm-dot {
            width: 7px; height: 7px; border-radius: 999px; flex-shrink: 0;
            background: #34d399;
        }
        .agy-pm-dot.rule { background: #fbbf24; }
        .agy-pm-dot.bug { background: #f87171; }
        .agy-pm-dot.decision { background: #38bdf8; }
        .agy-pm-dot.idea { background: #a78bfa; }
        .agy-pm-dot.done { background: #64748b; }
        .agy-pm-body { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
        .agy-pm-top { display: flex; align-items: center; gap: 6px; min-width: 0; }
        .agy-pm-title {
            font-size: 12.5px; font-weight: 600; line-height: 1.28;
            color: var(--foreground, #eef0f6);
            overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        .agy-pm-sub {
            font-size: 11px; line-height: 1.3; color: var(--muted-foreground, #9aa3b2);
            overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        .agy-pm-meta {
            flex-shrink: 0; font-size: 10.5px; color: var(--muted-foreground, #8e97a8);
            white-space: nowrap; font-variant-numeric: tabular-nums;
        }
        .agy-pm-chev {
            flex-shrink: 0; font-size: 14px; line-height: 1; color: var(--muted-foreground, #64748b);
            margin-left: 1px;
        }
        .agy-pm-mode-card {
            display: flex; flex-direction: column; gap: 6px;
            padding: 8px 10px; border-radius: 9px; cursor: pointer;
            border: 1px solid var(--border, rgba(160, 174, 192, 0.18));
            background: rgba(255, 255, 255, 0.02);
            transition: border-color 0.13s ease, background 0.13s ease;
        }
        .agy-pm-mode-card.active {
            border-color: rgba(52, 211, 153, 0.48);
            background: rgba(52, 211, 153, 0.07);
        }
        .agy-pm-mode-card .agy-pm-sub {
            white-space: normal;
            overflow: visible;
            text-overflow: clip;
            line-height: 1.38;
        }
        .agy-pm-onboard {
            display: flex; flex-direction: column; gap: 8px;
            padding: 12px 13px; border-radius: 12px;
            border: 1px solid rgba(52, 211, 153, 0.30);
            background: rgba(16, 185, 129, 0.06);
            flex-shrink: 0;
        }
        .agy-pm-detail-head {
            display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
            padding-bottom: 6px; border-bottom: 1px solid var(--border, rgba(160, 174, 192, 0.14));
            flex-shrink: 0;
        }
        .agy-hs-banner {
            display: flex; align-items: center; justify-content: space-between; gap: 8px;
            padding: 7px 10px; border-radius: 9px; font-size: 11px; cursor: pointer;
            border: 1px solid rgba(52, 211, 153, 0.34); background: rgba(16, 185, 129, 0.08);
            color: var(--foreground, #eef0f6); flex-shrink: 0;
        }
        .agy-hs-banner.busy { border-color: rgba(251, 191, 36, 0.40); background: rgba(251, 191, 36, 0.08); }
        .agy-hs-track {
            width: 100%; height: 8px; border-radius: 999px; overflow: hidden;
            background: rgba(148, 163, 184, 0.18);
        }
        .agy-hs-fill {
            height: 100%; border-radius: 999px; background: #10b981;
            transition: width 0.28s ease;
        }
        .agy-hs-fill.wait { background: #fbbf24; }
        .agy-hs-review-card.uncertain {
            border-color: rgba(251, 191, 36, 0.55);
            background: rgba(251, 191, 36, 0.045);
        }
        .agy-pm-file-chip {
            display: inline-flex; align-items: center; padding: 2px 7px; border-radius: 6px;
            font-family: ui-monospace, Consolas, monospace; font-size: 10px;
            background: rgba(148, 163, 184, 0.10); border: 1px solid rgba(148, 163, 184, 0.18);
            color: var(--foreground, #dce2ec);
        }
        .agy-pm-icon-btn {
            border: 1px solid var(--border, rgba(160, 174, 192, 0.24));
            background: rgba(128, 128, 128, 0.08);
            color: var(--foreground, #eef0f6);
            border-radius: 7px; padding: 3px 7px; font-size: 11.5px; font-weight: 600;
            cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
            line-height: 1.2;
        }
        .agy-pm-icon-btn:hover:not(:disabled) { border-color: rgba(52, 211, 153, 0.45); background: rgba(52, 211, 153, 0.09); }
        .agy-pm-icon-btn.active { border-color: rgba(52, 211, 153, 0.55); color: #34d399; background: rgba(52, 211, 153, 0.11); }
        .agy-pm-icon-btn:disabled { opacity: 0.5; cursor: wait; }
        @media (prefers-reduced-motion: reduce) {
            .agy-chr-topbar-btn.rec-sync .cm-nib,
            .agy-chr-topbar-btn.rec-sync .agy-chr-busy-spin svg,
            .agy-chr-topbar-btn.rec-pulse { animation: none !important; }
            .agy-hs-fill { transition: none !important; }
        }
        .agy-chr-proj-chip {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 3px 8px;
            border-radius: 999px;
            font-size: 10.5px;
            font-weight: 600;
            background: var(--secondary, rgba(255,255,255,0.06));
            border: 1px solid var(--border, rgba(160,174,192,0.22));
            color: var(--foreground, #eef0f6);
            max-width: 195px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            cursor: pointer;
            transition: border-color 0.15s ease, background 0.15s ease;
        }
        .agy-chr-proj-chip:hover { border-color: rgba(52, 211, 153, 0.55); background: rgba(52, 211, 153, 0.08); }
        .agy-chr-proj-chip svg { width: 11px; height: 11px; flex-shrink: 0; opacity: 0.8; }
        .agy-chr-ctrl-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 6px;
            padding: 5px 10px 6px;
            border-bottom: 1px solid var(--border, rgba(160,174,192,0.14));
            font-size: 11px;
            flex-shrink: 0;
        }
        .agy-chr-rec-btn {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            padding: 3px 8px;
            border-radius: 999px;
            font-size: 10.5px;
            font-weight: 600;
            border: 1px solid var(--border, rgba(160,174,192,0.26));
            background: var(--secondary, rgba(255,255,255,0.05));
            color: var(--muted-foreground, #a1a1aa);
            cursor: pointer;
        }
        .agy-chr-rec-btn.on { color: #34d399; border-color: rgba(52,211,153,0.42); background: rgba(52,211,153,0.10); }
        .agy-chr-select {
            color-scheme: dark;
            font-size: 11px;
            font-weight: 500;
            padding: 3px 8px;
            border-radius: 7px;
            border: 1px solid var(--border, rgba(160,174,192,0.32));
            background-color: var(--popover, var(--card, #1d1e24));
            color: var(--foreground, #eef0f6);
            outline: none;
            cursor: pointer;
            line-height: 1.3;
        }
        .agy-chr-select:hover { border-color: rgba(148, 163, 184, 0.55); }
        .agy-chr-select:focus-visible { border-color: #34d399; box-shadow: 0 0 0 2px rgba(52, 211, 153, 0.22); }
        .agy-chr-select option {
            background-color: #1b1c22;
            color: #eef0f6;
            padding: 6px 8px;
        }
        .agy-chr-select option:checked {
            background-color: #21362f;
            color: #6ee7b7;
        }
        body.vscode-light .agy-chr-select, html.light .agy-chr-select, [data-theme="light"] .agy-chr-select {
            color-scheme: light;
            background-color: #ffffff;
            color: #18181b;
        }
        body.vscode-light .agy-chr-select option, html.light .agy-chr-select option, [data-theme="light"] .agy-chr-select option {
            background-color: #ffffff;
            color: #18181b;
        }
        @supports (appearance: base-select) {
            .agy-chr-select,
            .agy-chr-select::picker(select) {
                appearance: base-select;
            }
            .agy-chr-select {
                display: inline-flex;
                align-items: center;
                gap: 6px;
            }
            .agy-chr-select::picker-icon {
                color: var(--muted-foreground, #a1a1aa);
                font-size: 9.5px;
                margin-left: auto;
            }
            .agy-chr-select::picker(select) {
                background-color: var(--popover, #181920);
                color: var(--foreground, #eef0f6);
                border: 1px solid var(--border, rgba(160,174,192,0.32));
                border-radius: 9px;
                padding: 4px;
                margin-top: 4px;
                min-width: 225px;
                box-shadow: 0 12px 32px rgba(0, 0, 0, 0.58);
            }
            .agy-chr-select option {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                column-gap: 6px;
                row-gap: 1px;
                padding: 6px 8px;
                border-radius: 6px;
                background: transparent;
                color: var(--foreground, #eef0f6);
                font-size: 11px;
                cursor: pointer;
            }
            .agy-chr-select option[data-desc]::after {
                content: attr(data-desc);
                flex-basis: 100%;
                padding-left: 16px;
                font-size: 9.8px;
                font-weight: 400;
                color: var(--muted-foreground, #9ca3af);
                line-height: 1.25;
            }
            .agy-chr-select option:hover,
            .agy-chr-select option:focus {
                background: rgba(255, 255, 255, 0.08);
            }
            .agy-chr-select option:checked {
                background: rgba(52, 211, 153, 0.14);
                color: #6ee7b7;
                font-weight: 600;
            }
            .agy-chr-select option::checkmark {
                color: #34d399;
                font-size: 10px;
            }
            body.vscode-light .agy-chr-select::picker(select),
            html.light .agy-chr-select::picker(select),
            [data-theme="light"] .agy-chr-select::picker(select) {
                background-color: #ffffff;
                color: #18181b;
                box-shadow: 0 10px 26px rgba(15, 23, 42, 0.16);
            }
            body.vscode-light .agy-chr-select option:hover,
            html.light .agy-chr-select option:hover,
            [data-theme="light"] .agy-chr-select option:hover {
                background: rgba(15, 23, 42, 0.06);
            }
            body.vscode-light .agy-chr-select option:checked,
            html.light .agy-chr-select option:checked,
            [data-theme="light"] .agy-chr-select option:checked {
                background: rgba(16, 185, 129, 0.12);
                color: #047857;
            }
        }
        .agy-chr-prov-pill {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 3px 9px;
            border-radius: 999px;
            font-size: 10.5px;
            font-weight: 600;
            border: 1px solid var(--border, rgba(160,174,192,0.3));
            background: var(--secondary, rgba(255,255,255,0.06));
            color: var(--foreground, #e4e4e7);
            cursor: pointer;
            transition: border-color 0.15s ease, background 0.15s ease;
        }
        .agy-chr-prov-pill:hover, .agy-chr-prov-pill.active {
            border-color: rgba(52, 211, 153, 0.5);
            background: rgba(52, 211, 153, 0.12);
            color: #6ee7b7;
        }
        .agy-chr-panel-box {
            margin: 6px 10px 2px;
            padding: 9px 10px;
            border-radius: 9px;
            border: 1px solid var(--border, rgba(160,174,192,0.24));
            background: var(--secondary, rgba(255,255,255,0.035));
            display: flex;
            flex-direction: column;
            gap: 6px;
            font-size: 11px;
            flex-shrink: 0;
        }
        .agy-chr-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
        .agy-chr-field-lbl { font-size: 10px; opacity: 0.72; margin-bottom: 2px; display: block; }
        .agy-l3-box {
            margin-top: 7px;
            padding: 7px 9px;
            border-radius: 7px;
            border: 1px solid var(--border, rgba(160,174,192,0.16));
            background: rgba(0, 0, 0, 0.16);
            display: flex;
            flex-direction: column;
            gap: 5px;
            font-size: 11px;
            line-height: 1.4;
        }
        .agy-l3-lbl { font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; opacity: 0.65; }
        .agy-l3-fact { font-size: 10.8px; color: var(--foreground, #e4e4e7); padding-left: 2px; }
        .agy-l3-fact-id { font-family: ui-monospace, Consolas, monospace; font-size: 10px; color: #34d399; margin-right: 4px; }
        .agy-l3-chips { display: flex; flex-wrap: wrap; gap: 4px; }
        .agy-l3-chip {
            display: inline-flex;
            align-items: center;
            gap: 3px;
            padding: 1.5px 6px;
            border-radius: 999px;
            font-size: 9.8px;
            font-family: ui-monospace, Consolas, monospace;
            border: 1px solid rgba(96, 165, 250, 0.35);
            background: rgba(96, 165, 250, 0.10);
            color: #93c5fd;
            cursor: pointer;
        }
        .agy-l3-chip:hover { background: rgba(96, 165, 250, 0.22); }
        .agy-def-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding: 3px 6px;
            border-radius: 5px;
            background: rgba(245, 158, 11, 0.08);
            border: 1px solid rgba(245, 158, 11, 0.22);
            font-size: 10.5px;
        }
        .agy-def-row.resolved { background: rgba(52, 211, 153, 0.07); border-color: rgba(52, 211, 153, 0.2); opacity: 0.72; }
        .agy-sc-draft-warn {
            margin: 6px 10px 2px;
            padding: 7px 10px;
            border-radius: 8px;
            border: 1px solid rgba(251, 191, 36, 0.42);
            background: rgba(251, 191, 36, 0.10);
            display: flex;
            flex-direction: column;
            gap: 6px;
            font-size: 11px;
            color: var(--foreground, #fef3c7);
            flex-shrink: 0;
        }
        .agy-bm-topbar-btn:hover {
            border-color: var(--glass-border, rgba(128, 128, 128, 0.48));
            background: var(--muted, var(--secondary, rgba(128, 128, 128, 0.16)));
            color: var(--foreground, #e8eaed);
        }
        .agy-bm-topbar-btn.has-bm {
            color: #d97706;
            border-color: rgba(217, 119, 6, 0.45);
            background: rgba(245, 158, 11, 0.10);
            padding: 0 8px;
        }
        .agy-bm-topbar-btn.has-bm:hover {
            border-color: rgba(217, 119, 6, 0.70);
            background: rgba(245, 158, 11, 0.18);
            color: #f59e0b;
        }
        .agy-bm-topbar-icon {
            display: inline-flex;
            align-items: center;
            justify-content: center;
        }

        /* Topbar-Anchored Bookmarks & Navigator Dropdown */
        .agy-bm-popover {
            position: fixed;
            top: 40px;
            left: 16px;
            width: 320px;
            max-height: 410px;
            background: var(--card, var(--background, #1e1f22));
            border: 1px solid var(--card-border, var(--border, #3c4043));
            border-radius: 11px;
            box-shadow: 0 12px 32px rgba(0, 0, 0, 0.42);
            overflow: hidden;
            backdrop-filter: blur(14px);
            z-index: 6600;
            display: none;
            flex-direction: column;
            font-family: inherit;
            -webkit-app-region: no-drag;
            user-select: none;
            animation: agy-toast-in 0.14s ease-out;
        }
        .agy-bm-popover.open { display: flex; }
        .agy-prompt-drawer-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding: 7px 8px;
            border-bottom: 1px solid var(--border, rgba(128, 128, 128, 0.18));
        }
        .agy-pnav-tabs {
            display: inline-flex;
            align-items: center;
            gap: 2px;
            background: var(--secondary, rgba(128, 128, 128, 0.14));
            border-radius: 7px;
            padding: 2px;
        }
        .agy-pnav-tab {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            border: none;
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            font-size: 10.5px;
            font-weight: 600;
            padding: 4px 8px;
            border-radius: 5px;
            cursor: pointer;
            white-space: nowrap;
            transition: background 0.14s ease, color 0.14s ease;
        }
        .agy-pnav-tab:hover {
            color: var(--foreground, #e8eaed);
        }
        .agy-pnav-tab.active {
            background: var(--card, var(--background, #26282e));
            color: var(--foreground, #ffffff);
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
        }
        .agy-pnav-tab.active.bm-tab {
            color: #fbbf24;
        }
        .agy-prompt-drawer-list {
            overflow-y: auto;
            flex: 1;
            min-height: 48px;
            max-height: 344px;
            padding: 5px;
            display: flex;
            flex-direction: column;
            gap: 3px;
        }
        .agy-prompt-row-wrap {
            display: flex;
            flex-direction: column;
            border-radius: 7px;
            border-left: 2px solid transparent;
            transition: background 0.14s ease, border-color 0.14s ease;
        }
        .agy-prompt-row-wrap.is-current {
            border-left-color: #818cf8;
            background: rgba(129, 140, 248, 0.08);
        }
        .agy-prompt-row-wrap.is-bookmarked {
            background: rgba(251, 191, 36, 0.06);
        }
        .agy-prompt-row-wrap.is-current.is-bookmarked {
            border-left-color: #fbbf24;
            background: rgba(251, 191, 36, 0.10);
        }
        .agy-prompt-row {
            display: flex;
            align-items: flex-start;
            gap: 4px;
            padding: 5px 6px 5px 7px;
            border-radius: 7px;
        }
        .agy-prompt-row:hover {
            background: var(--secondary, rgba(128, 128, 128, 0.15));
        }
        .agy-prompt-item {
            flex: 1;
            min-width: 0;
            display: flex;
            align-items: flex-start;
            gap: 6px;
            padding: 0;
            border: none;
            background: transparent;
            color: var(--foreground, #e8eaed);
            font-size: 11px;
            text-align: left;
            cursor: pointer;
            line-height: 1.35;
        }
        .agy-prompt-num {
            color: var(--muted-foreground, #9aa0a6);
            font-size: 10px;
            font-weight: 700;
            min-width: 19px;
            padding-top: 1px;
            font-variant-numeric: tabular-nums;
            flex-shrink: 0;
        }
        .agy-prompt-body {
            flex: 1;
            min-width: 0;
            display: flex;
            flex-direction: column;
            gap: 2px;
        }
        .agy-bm-note-label {
            font-size: 10.5px;
            font-weight: 700;
            color: #fbbf24;
            line-height: 1.25;
            word-break: break-word;
        }
        .agy-prompt-text {
            overflow: hidden;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            word-break: break-word;
        }
        .agy-prompt-row-wrap.has-note .agy-prompt-text {
            font-size: 10px;
            color: var(--muted-foreground, #9aa0a6);
            -webkit-line-clamp: 1;
        }
        .agy-prompt-actions {
            display: inline-flex;
            align-items: center;
            gap: 2px;
            flex-shrink: 0;
            margin-left: 2px;
        }
        .agy-bm-icon-btn {
            width: 22px;
            height: 22px;
            border: none;
            border-radius: 5px;
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            opacity: 0.55;
            transition: opacity 0.14s ease, color 0.14s ease, background 0.14s ease;
        }
        .agy-prompt-row:hover .agy-bm-icon-btn { opacity: 0.95; }
        .agy-bm-icon-btn:hover {
            opacity: 1;
            background: var(--secondary, rgba(128, 128, 128, 0.22));
            color: var(--foreground, #ffffff);
        }
        .agy-bm-icon-btn.active {
            opacity: 1;
            color: #fbbf24;
        }
        .agy-bm-icon-btn.active:hover {
            color: #fcd34d;
            background: rgba(251, 191, 36, 0.16);
        }
        .agy-bm-note-editor {
            display: flex;
            align-items: center;
            gap: 5px;
            padding: 3px 7px 7px 28px;
        }
        .agy-bm-note-input {
            flex: 1;
            min-width: 0;
            height: 24px;
            padding: 0 7px;
            border-radius: 6px;
            border: 1px solid rgba(251, 191, 36, 0.42);
            background: var(--background, rgba(12, 13, 18, 0.72));
            color: var(--foreground, #f8fafc);
            font-family: inherit;
            font-size: 10.5px;
            outline: none;
            user-select: text;
        }
        .agy-bm-note-input:focus {
            border-color: #fbbf24;
            box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.16);
        }
        .agy-bm-note-save {
            height: 24px;
            padding: 0 8px;
            border-radius: 6px;
            border: 1px solid rgba(251, 191, 36, 0.42);
            background: rgba(251, 191, 36, 0.16);
            color: #fbbf24;
            font-size: 11px;
            font-weight: 700;
            cursor: pointer;
            flex-shrink: 0;
            transition: background 0.14s ease;
        }
        .agy-bm-note-save:hover {
            background: rgba(251, 191, 36, 0.28);
        }
        .agy-bm-empty {
            padding: 18px 14px;
            text-align: center;
            font-size: 11px;
            line-height: 1.45;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-prompt-flash {
            outline: 2px solid rgba(251, 191, 36, 0.75) !important;
            outline-offset: 4px;
            border-radius: 8px;
            transition: outline-color 0.6s ease;
        }
        .agy-role-pill {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 9px;
            font-weight: 700;
            padding: 1px 5px;
            border-radius: 4px;
            flex-shrink: 0;
            margin-top: 1px;
            letter-spacing: 0.02em;
        }
        .agy-role-pill.user {
            background: rgba(99, 102, 241, 0.15);
            color: #6366f1;
            border: 1px solid rgba(99, 102, 241, 0.24);
        }
        .agy-role-pill.agent {
            background: rgba(16, 185, 129, 0.14);
            color: #10b981;
            border: 1px solid rgba(16, 185, 129, 0.24);
        }

        /* React-Safe On-Message Bookmark Overlay Stage (clipped strictly to chat viewport) */
        .agy-bm-stage {
            position: fixed;
            top: 0;
            left: 0;
            width: 0;
            height: 0;
            overflow: hidden;
            contain: layout style paint;
            pointer-events: none;
            z-index: 6400;
            font-family: inherit;
            user-select: none;
        }
        .agy-msg-bm-hover {
            position: absolute;
            top: 0;
            left: 0;
            width: 28px;
            height: 28px;
            border-radius: 8px;
            border: 1px solid rgba(160, 174, 192, 0.38);
            background: var(--card, rgba(24, 25, 31, 0.94));
            color: var(--foreground, #cbd5e1);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.34);
            backdrop-filter: blur(8px);
            display: none;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            pointer-events: auto;
            transition: color 0.14s ease, border-color 0.14s ease, background-color 0.14s ease, opacity 0.14s ease;
            opacity: 0.94;
            -webkit-app-region: no-drag;
        }
        .agy-msg-bm-hover.visible { display: inline-flex; }
        .agy-msg-bm-hover:hover {
            opacity: 1;
            color: #fbbf24;
            border-color: rgba(251, 191, 36, 0.65);
            background: rgba(34, 29, 18, 0.96);
        }
        .agy-msg-bm-badge {
            position: absolute;
            top: 0;
            left: 0;
            height: 24px;
            max-width: 168px;
            padding: 0 7px;
            border-radius: 7px;
            border: 1px solid rgba(251, 191, 36, 0.42);
            background: rgba(30, 25, 16, 0.90);
            color: #fbbf24;
            box-shadow: 0 3px 10px rgba(0, 0, 0, 0.28);
            backdrop-filter: blur(8px);
            display: inline-flex;
            align-items: center;
            gap: 5px;
            font-size: 10.5px;
            font-weight: 600;
            cursor: pointer;
            pointer-events: auto;
            transition: border-color 0.14s ease, background-color 0.14s ease;
            -webkit-app-region: no-drag;
        }
        .agy-msg-bm-badge.icon-only {
            width: 26px;
            height: 26px;
            padding: 0;
            justify-content: center;
        }
        .agy-msg-bm-badge:hover {
            border-color: #fbbf24;
            background: rgba(45, 36, 18, 0.96);
            color: #fcd34d;
        }
        .agy-msg-bm-badge-text {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .agy-bm-inline-popover {
            position: fixed;
            top: 0;
            left: 0;
            width: 266px;
            padding: 9px 10px;
            border-radius: 10px;
            border: 1px solid rgba(251, 191, 36, 0.40);
            background: var(--card, var(--background, #1c1d22));
            color: var(--foreground, #e8eaed);
            box-shadow: 0 12px 32px rgba(0, 0, 0, 0.44);
            backdrop-filter: blur(14px);
            z-index: 6500;
            display: none;
            flex-direction: column;
            gap: 7px;
            font-family: inherit;
            -webkit-app-region: no-drag;
            animation: agy-toast-in 0.14s ease-out;
        }
        .agy-bm-inline-popover.open { display: flex; }
        .agy-bm-inpop-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            font-size: 10.5px;
            font-weight: 700;
            color: #fbbf24;
        }
        .agy-bm-inpop-left {
            display: inline-flex;
            align-items: center;
            gap: 5px;
        }
        .agy-bm-inpop-del {
            height: 22px;
            padding: 0 6px;
            border: none;
            border-radius: 5px;
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 10px;
            font-weight: 600;
            transition: background 0.14s ease, color 0.14s ease;
        }
        .agy-bm-inpop-del:hover {
            background: rgba(248, 113, 113, 0.16);
            color: #f87171;
        }
        .agy-bm-inpop-row {
            display: flex;
            align-items: center;
            gap: 5px;
        }
        /* Fast Full-Text Chat Search Modal (Ctrl+Shift+F) */
        .agy-search-backdrop {
            position: fixed;
            inset: 0;
            z-index: 2147483644;
            background: rgba(0, 0, 0, 0.48);
            backdrop-filter: blur(4px);
            -webkit-backdrop-filter: blur(4px);
            display: none;
            align-items: flex-start;
            justify-content: center;
            padding-top: min(64px, 9vh);
            box-sizing: border-box;
        }
        .agy-search-backdrop.open { display: flex; }
        .agy-search-modal {
            width: min(620px, calc(100vw - 24px));
            max-height: min(76vh, 640px);
            background: var(--popover, var(--card, #181a1f));
            color: var(--popover-foreground, var(--foreground, #e8eaed));
            border: 1px solid var(--border, rgba(160, 174, 192, 0.24));
            border-radius: 14px;
            box-shadow: 0 20px 56px rgba(0, 0, 0, 0.55);
            display: flex;
            flex-direction: column;
            overflow: hidden;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 12.5px;
            line-height: 1.4;
        }
        .agy-search-head {
            display: flex;
            align-items: center;
            gap: 9px;
            padding: 11px 13px;
            border-bottom: 1px solid var(--border, rgba(160, 174, 192, 0.16));
        }
        .agy-search-input-icon {
            display: inline-flex;
            color: var(--muted-foreground, #9aa0a6);
            flex-shrink: 0;
        }
        .agy-search-input {
            flex: 1;
            min-width: 0;
            background: transparent;
            border: none;
            outline: none;
            color: var(--foreground, #f8fafc);
            font-family: inherit;
            font-size: 13.5px;
            font-weight: 500;
        }
        .agy-search-input::placeholder { color: var(--muted-foreground, #80868b); font-weight: 400; }
        .agy-search-clear-btn {
            background: transparent;
            border: none;
            color: var(--muted-foreground, #9aa0a6);
            cursor: pointer;
            padding: 2px 5px;
            border-radius: 6px;
            font-size: 12px;
            display: none;
        }
        .agy-search-clear-btn.visible { display: inline-flex; }
        .agy-search-clear-btn:hover { background: var(--secondary, rgba(128,128,128,0.18)); color: var(--foreground); }
        .agy-search-kbd {
            padding: 2px 6px;
            border-radius: 5px;
            border: 1px solid var(--border, rgba(160,174,192,0.22));
            background: var(--secondary, rgba(128,128,128,0.12));
            color: var(--muted-foreground, #9aa0a6);
            font-size: 10px;
            font-weight: 600;
            flex-shrink: 0;
        }
        .agy-search-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 8px;
            padding: 8px 13px;
            border-bottom: 1px solid var(--border, rgba(160, 174, 192, 0.14));
            background: var(--secondary, rgba(128, 128, 128, 0.06));
        }
        .agy-search-seg {
            display: inline-flex;
            padding: 2px;
            border-radius: 8px;
            background: var(--secondary, rgba(128, 128, 128, 0.14));
            gap: 2px;
        }
        .agy-search-seg-btn {
            border: none;
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            font-family: inherit;
            font-size: 11px;
            font-weight: 600;
            padding: 4px 9px;
            border-radius: 6px;
            cursor: pointer;
            transition: background 0.14s ease, color 0.14s ease;
        }
        .agy-search-seg-btn:hover { color: var(--foreground, #f8fafc); }
        .agy-search-seg-btn.active {
            background: var(--popover, var(--card, #23262e));
            color: var(--foreground, #f8fafc);
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
        }
        .agy-search-seg-btn:disabled { opacity: 0.42; cursor: not-allowed; }
        .agy-search-filters-right {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
        }
        .agy-search-sub-lbl {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            font-size: 11px;
            color: var(--muted-foreground, #9aa0a6);
            cursor: pointer;
            user-select: none;
        }
        .agy-search-sub-lbl input { accent-color: #60a5fa; cursor: pointer; margin: 0; }
        .agy-search-ide-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            flex-wrap: wrap;
            padding: 6px 13px;
            border-bottom: 1px solid var(--border, rgba(160, 174, 192, 0.14));
            background: rgba(128, 128, 128, 0.03);
        }
        .agy-search-ide-group {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            flex-wrap: wrap;
        }
        .agy-search-ide-lbl {
            font-size: 10.5px;
            font-weight: 600;
            color: var(--muted-foreground, #9aa0a6);
            margin-right: 2px;
        }
        .agy-search-ide-chip {
            border: 1px solid var(--border, rgba(160, 174, 192, 0.22));
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            font-family: inherit;
            font-size: 10.5px;
            font-weight: 600;
            padding: 2px 8px;
            border-radius: 999px;
            cursor: pointer;
            transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease, opacity 0.14s ease;
        }
        .agy-search-ide-chip:hover { color: var(--foreground, #f8fafc); border-color: rgba(96, 165, 250, 0.45); }
        .agy-search-ide-chip.active {
            background: rgba(59, 130, 246, 0.16);
            border-color: rgba(96, 165, 250, 0.55);
            color: #93c5fd;
        }
        .agy-search-ide-chip.active[data-ide="codex"] {
            background: rgba(16, 185, 129, 0.16);
            border-color: rgba(52, 211, 153, 0.55);
            color: #6ee7b7;
        }
        .agy-search-ide-chip.active[data-ide="claude"] {
            background: rgba(245, 158, 11, 0.16);
            border-color: rgba(251, 191, 36, 0.55);
            color: #fcd34d;
        }
        .agy-search-ide-chip.locked { opacity: 0.4; cursor: not-allowed; pointer-events: none; }
        .agy-search-src-badge {
            font-size: 9.5px;
            font-weight: 700;
            padding: 1px 6px;
            border-radius: 999px;
            flex-shrink: 0;
            letter-spacing: 0.02em;
        }
        .agy-search-src-badge.codex { background: rgba(16, 185, 129, 0.16); color: #6ee7b7; border: 1px solid rgba(52, 211, 153, 0.35); }
        .agy-search-src-badge.claude { background: rgba(245, 158, 11, 0.16); color: #fcd34d; border: 1px solid rgba(251, 191, 36, 0.35); }
        .agy-search-list {
            flex: 1;
            overflow-y: auto;
            padding: 8px;
            display: flex;
            flex-direction: column;
            gap: 6px;
            min-height: 120px;
        }
        .agy-search-empty {
            padding: 28px 16px;
            text-align: center;
            color: var(--muted-foreground, #9aa0a6);
            font-size: 12px;
        }
        .agy-search-card {
            border: 1px solid var(--border, rgba(160, 174, 192, 0.16));
            border-radius: 10px;
            background: var(--secondary, rgba(128, 128, 128, 0.06));
            padding: 9px 11px;
            display: flex;
            flex-direction: column;
            gap: 5px;
            cursor: pointer;
            transition: border-color 0.13s ease, background 0.13s ease;
        }
        .agy-search-card:hover,
        .agy-search-card.active {
            border-color: rgba(96, 165, 250, 0.48);
            background: var(--onyx-selected, var(--secondary, rgba(96, 165, 250, 0.10)));
        }
        .agy-search-card-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }
        .agy-search-card-title-wrap {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            min-width: 0;
            flex: 1;
        }
        .agy-search-card-title {
            font-size: 12px;
            font-weight: 600;
            color: var(--foreground, #f8fafc);
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .agy-search-cur-badge {
            flex-shrink: 0;
            padding: 1px 6px;
            border-radius: 9999px;
            background: rgba(16, 185, 129, 0.15);
            color: #10b981;
            font-size: 10px;
            font-weight: 600;
        }
        .agy-search-ws-badge {
            flex-shrink: 0;
            max-width: 120px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            padding: 1px 6px;
            border-radius: 5px;
            background: var(--secondary, rgba(128,128,128,0.16));
            color: var(--muted-foreground, #64748b);
            font-size: 10px;
        }
        .agy-search-ai-badge {
            flex-shrink: 0;
            padding: 1px 6px;
            border-radius: 9999px;
            background: rgba(139, 92, 246, 0.15);
            color: #8b5cf6;
            font-size: 9.5px;
            font-weight: 700;
            letter-spacing: 0.02em;
        }
        .agy-search-ai-badge.hybrid {
            background: rgba(14, 165, 233, 0.14);
            color: #0284c7;
        }
        .agy-search-ai-badge.rerank {
            background: rgba(217, 119, 6, 0.15);
            color: #d97706;
        }
        .agy-search-card-meta {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            flex-shrink: 0;
            font-size: 10.5px;
            color: var(--muted-foreground, #9aa0a6);
            font-variant-numeric: tabular-nums;
        }
        .agy-search-snippet {
            font-size: 11.8px;
            line-height: 1.45;
            color: var(--muted-foreground, #b8bec6);
            word-break: break-word;
            display: -webkit-box;
            -webkit-line-clamp: 3;
            -webkit-box-orient: vertical;
            overflow: hidden;
        }
        .agy-search-snippet mark {
            background: rgba(251, 191, 36, 0.28);
            color: var(--foreground, #ffffff);
            border-radius: 3px;
            padding: 0 2px;
            font-weight: 600;
        }
        .agy-search-card-actions {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 6px;
            margin-top: 2px;
        }
        .agy-search-mini-btn {
            border: 1px solid var(--card-border, var(--border, rgba(128,128,128,0.28)));
            background: var(--popover, var(--card, var(--background, rgba(128,128,128,0.12))));
            color: var(--foreground, #e8eaed);
            font-family: inherit;
            font-size: 10.5px;
            font-weight: 600;
            padding: 3px 9px;
            border-radius: 6px;
            cursor: pointer;
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
            transition: background 0.13s ease, border-color 0.13s ease, color 0.13s ease;
        }
        .agy-search-mini-btn:hover {
            border-color: rgba(59, 130, 246, 0.58);
            background: rgba(59, 130, 246, 0.14);
        }
        .agy-search-ctx-box {
            margin-top: 6px;
            padding: 8px 9px;
            border-radius: 8px;
            background: var(--popover, var(--card, var(--background, rgba(128, 128, 128, 0.08))));
            border: 1px solid var(--card-border, var(--border, rgba(128, 128, 128, 0.22)));
            display: flex;
            flex-direction: column;
            gap: 7px;
            max-height: 240px;
            overflow-y: auto;
            cursor: default;
        }
        .agy-search-ctx-turn {
            display: flex;
            flex-direction: column;
            gap: 3px;
            padding-bottom: 6px;
            border-bottom: 1px dashed var(--border, rgba(160, 174, 192, 0.14));
        }
        .agy-search-ctx-turn:last-child { border-bottom: none; padding-bottom: 0; }
        .agy-search-ctx-turn-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            font-size: 10px;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-search-ctx-turn-body {
            font-size: 11.5px;
            line-height: 1.45;
            color: var(--foreground, #e8eaed);
            white-space: pre-wrap;
            word-break: break-word;
            max-height: 110px;
            overflow-y: auto;
        }
        .agy-search-foot {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 7px 13px;
            border-top: 1px solid var(--border, rgba(160, 174, 192, 0.14));
            font-size: 10.5px;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-search-rel-section {
            display: flex;
            flex-direction: column;
            gap: 6px;
            padding: 4px 2px 6px;
        }
        .agy-search-rel-head {
            font-size: 10.5px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            color: var(--muted-foreground, #9aa0a6);
            padding: 2px 6px;
        }
        .agy-search-rel-box {
            margin-top: 6px;
            padding: 7px 8px;
            border-radius: 8px;
            background: var(--popover, var(--card, var(--background, rgba(128, 128, 128, 0.08))));
            border: 1px solid var(--card-border, var(--border, rgba(128, 128, 128, 0.22)));
            display: flex;
            flex-direction: column;
            gap: 5px;
            cursor: default;
        }
        .agy-search-rel-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 6px 8px;
            border-radius: 7px;
            border: 1px solid var(--border, rgba(160, 174, 192, 0.14));
            background: var(--secondary, rgba(128, 128, 128, 0.07));
            cursor: pointer;
            transition: border-color 0.13s ease, background 0.13s ease;
        }
        .agy-search-rel-item:hover {
            border-color: rgba(96, 165, 250, 0.5);
            background: rgba(96, 165, 250, 0.10);
        }
        .agy-search-rel-left {
            display: flex;
            flex-direction: column;
            gap: 2px;
            min-width: 0;
            flex: 1;
        }
        .agy-search-rel-title {
            font-size: 11.5px;
            font-weight: 600;
            color: var(--foreground, #f8fafc);
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .agy-search-rel-why {
            font-size: 10.5px;
            color: var(--muted-foreground, #9aa0a6);
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        /* Always-visible Model Quota Indicator inline NEXT TO Model Selector */
        .agy-model-quota-wrap {
            display: inline-flex;
            align-items: center;
            align-self: center;
            vertical-align: middle;
            gap: 5px;
            height: 28px;
            line-height: 1;
            box-sizing: border-box;
            padding: 2px 6px;
            margin-left: 4px;
            border-radius: 7px;
            border: 1px solid transparent;
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            cursor: pointer;
            user-select: none;
            white-space: nowrap;
            flex: 0 0 auto;
            font-family: inherit;
            transition: border-color 0.14s ease, background-color 0.14s ease, color 0.14s ease;
        }
        .agy-model-quota-wrap:hover,
        .agy-model-quota-wrap[aria-expanded="true"] {
            background: var(--secondary, rgba(128, 128, 128, 0.12));
            border-color: var(--border, rgba(128, 128, 128, 0.22));
            color: var(--foreground, #e8eaed);
        }
        .agy-model-quota-wrap.is-loading {
            opacity: 0.72;
        }
        .agy-quota-dual {
            display: flex;
            flex-direction: column;
            justify-content: center;
            gap: 2px;
        }
        .agy-quota-line {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            height: 10px;
            line-height: 1;
        }
        .agy-quota-tag {
            width: 15px;
            font-size: 8.6px;
            font-weight: 700;
            font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
            letter-spacing: -0.02em;
            color: var(--muted-foreground, #9aa0a6);
            text-align: end;
            flex-shrink: 0;
        }
        .agy-quota-capsule {
            display: flex;
            flex-direction: column;
            justify-content: center;
            gap: 1px;
            width: 26px;
            height: 7px;
            background: transparent;
            flex-shrink: 0;
        }
        .agy-quota-cap-rem {
            width: 100%;
            height: 4px;
            border-radius: 9999px;
            background: rgba(128, 128, 128, 0.24);
            overflow: clip;
        }
        .agy-quota-cap-rem-fill {
            height: 100%;
            border-radius: 9999px;
            transition: width 0.22s ease, background-color 0.22s ease;
        }
        .agy-quota-cap-time {
            width: 100%;
            height: 2px;
            border-radius: 9999px;
            background: rgba(128, 128, 128, 0.16);
            overflow: clip;
        }
        .agy-quota-cap-time-fill {
            height: 100%;
            border-radius: 9999px;
            background: #818cf8;
            transition: width 0.22s ease;
        }
        .agy-quota-pct {
            min-width: 24px;
            font-size: 9px;
            font-weight: 600;
            font-variant-numeric: tabular-nums;
            line-height: 1;
            text-align: end;
            color: var(--foreground, #e8eaed);
            flex-shrink: 0;
        }
        .agy-quota-bar-capsule {
            display: flex;
            flex-direction: column;
            gap: 2px;
            width: 100%;
            background: transparent;
        }
        .agy-quota-bar-rem {
            width: 100%;
            height: 5px;
            border-radius: 9999px;
            background: rgba(128, 128, 128, 0.22);
            overflow: clip;
        }
        .agy-quota-bar-time {
            width: 100%;
            height: 2px;
            border-radius: 9999px;
            background: rgba(128, 128, 128, 0.15);
            overflow: clip;
        }
        .agy-quota-bar-time-fill {
            height: 100%;
            border-radius: 9999px;
            background: #818cf8;
            transition: width 0.22s ease;
        }
        .agy-quota-popover {
            position: fixed;
            z-index: 2147483645;
            width: 316px;
            display: none;
            flex-direction: column;
            gap: 9px;
            padding: 11px 12px;
            border-radius: 11px;
            background: var(--popover, var(--card, #1e1f22));
            border: 1px solid var(--card-border, var(--border, rgba(160, 174, 192, 0.22)));
            box-shadow: 0 12px 32px rgba(0, 0, 0, 0.34);
            color: var(--foreground, #e8eaed);
            font-size: 12px;
            box-sizing: border-box;
        }
        .agy-quota-popover.open {
            display: flex;
        }
        .agy-quota-pop-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }
        .agy-quota-pop-title {
            font-size: 12px;
            font-weight: 700;
            color: var(--foreground, #e8eaed);
        }
        .agy-quota-pop-actions {
            display: inline-flex;
            align-items: center;
            gap: 4px;
        }
        .agy-quota-pop-refresh {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 22px;
            height: 22px;
            border-radius: 6px;
            border: 1px solid transparent;
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            cursor: pointer;
            padding: 0;
            transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
        }
        .agy-quota-pop-refresh:hover {
            background: var(--secondary, rgba(128, 128, 128, 0.14));
            border-color: var(--border, rgba(128, 128, 128, 0.22));
            color: var(--foreground, #e8eaed);
        }
        @keyframes agy-quota-spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
        .agy-quota-pop-refresh.spinning svg {
            animation: agy-quota-spin 0.8s linear infinite;
        }
        .agy-quota-group {
            display: flex;
            flex-direction: column;
            gap: 7px;
            padding: 8px 9px;
            border-radius: 8px;
            background: var(--secondary, rgba(128, 128, 128, 0.08));
            border: 1px solid var(--border, rgba(160, 174, 192, 0.14));
        }
        .agy-quota-group.is-active {
            border-color: rgba(96, 165, 250, 0.42);
        }
        .agy-quota-group-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            font-size: 11px;
            font-weight: 700;
            color: var(--foreground, #e8eaed);
        }
        .agy-quota-group-models {
            font-size: 10px;
            font-weight: 500;
            color: var(--muted-foreground, #9aa0a6);
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .agy-quota-row {
            display: flex;
            flex-direction: column;
            gap: 3px;
        }
        .agy-quota-row-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            font-size: 11.5px;
        }
        .agy-quota-row-lbl {
            color: var(--foreground, #e8eaed);
            font-weight: 500;
        }
        .agy-quota-row-val {
            font-variant-numeric: tabular-nums;
            font-weight: 700;
        }
        .agy-quota-bar-track {
            width: 100%;
            height: 5px;
            border-radius: 9999px;
            background: rgba(128, 128, 128, 0.22);
            overflow: hidden;
        }
        .agy-quota-bar-fill {
            height: 100%;
            border-radius: 9999px;
            transition: width 0.28s ease;
        }
        .agy-quota-row-sub {
            font-size: 10px;
            color: var(--muted-foreground, #9aa0a6);
            font-variant-numeric: tabular-nums;
        }
        .agy-quota-pop-foot {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding-top: 2px;
            font-size: 10px;
            color: var(--muted-foreground, #9aa0a6);
        }
        /* Rich ? Toggletips for Chronicle settings & scope controls (WCAG 1.4.13) */
        .agy-help-tip-btn {
            appearance: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 16px;
            height: 16px;
            min-width: 16px;
            border-radius: 999px;
            border: 1px solid var(--border, rgba(160, 174, 192, 0.32));
            background: rgba(148, 163, 184, 0.14);
            color: var(--muted-foreground, #9aa0a6);
            font: 700 10px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            cursor: help;
            padding: 0;
            flex-shrink: 0;
            vertical-align: middle;
            transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
        }
        .agy-help-tip-btn:hover,
        .agy-help-tip-btn:focus-visible {
            background: rgba(16, 185, 129, 0.16);
            border-color: rgba(52, 211, 153, 0.52);
            color: #6ee7b7;
            outline: none;
        }
        [popover].agy-help-tip-pop {
            max-width: 310px;
            width: max-content;
            padding: 9px 11px;
            border-radius: 10px;
            background: var(--popover, #1c202a);
            color: var(--foreground, #eef2f6);
            border: 1px solid rgba(52, 211, 153, 0.44);
            box-shadow: 0 12px 32px rgba(0, 0, 0, 0.48);
            font: 400 11.4px/1.44 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            white-space: normal;
            z-index: 2147483647;
        }
        @supports (position-area: block-end) {
            [popover].agy-help-tip-pop:not(.agy-tip-js-pos) {
                inset: auto;
                margin: 6px 0 0 0;
                position-area: block-end span-inline-end;
                position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
            }
        }
        .agy-help-tip-title {
            font-weight: 700;
            color: #6ee7b7;
            margin-bottom: 3px;
            font-size: 11.4px;
        }
    `;
    document.head.appendChild(featStyle);

    // 12-language Chronicle Stage 1/2 labels & rich ? toggletip explanations
    const AGY_CHR_EXT_I18N = {
        en: {
            standaloneChat: '🔒 Standalone chat', standaloneHint: 'projectless · isolated', linkToProject: '📁 Link to project…',
            chatBranch: 'Chat branch', branchHint: 'isolated branch', mergeBranch: '↗ Merge branch',
            mergePanelTitle: '↗ Merge chat branch into project', mergeApply: '✓ Merge into project',
            assignTitleStandalone: 'Link standalone chat to a project', assignTitleProject: 'Project & cross-IDE links',
            assignApply: '✓ Link memory', assignMigrate: '🚀 Migrate to project chat',
            linkedProjectsTitle: 'Linked cross-IDE projects:', detachStandalone: 'Detach chat to standalone',
            badgeCustom: 'Custom', badgeZeroDirs: '0 folders', badgeDirsShort: 'dirs',
            tipModeInject: 'Automatically records decisions after each reply and injects only relevant delta cards before your next message (0 extra tokens when nothing changed). Requires free Gemini API key or CLI/local AI.',
            tipModeEvery: 'Checks context before every prompt and injects only cards relevant to the current task or updated since last turn. Maximum accuracy; 0% IDE quota on free Gemini API.',
            tipModeStart: 'Injects project memory once on the first message of a new chat, then stays silent. Lowest overhead when you only want startup orientation.',
            tipWaitFresh: 'When sending messages rapidly back-to-back, waits up to 3 seconds for the previous answer to finish saving to memory before injecting. Keeps context fresh on rapid turns.',
            tipModeRecOnly: 'Keeps updating project memory cards after every final answer, but NEVER injects into prompts automatically (0 extra prompt tokens). Open memory or ask the agent on demand.',
            tipHistorySync: 'Scans past chats of this project across AntiGravity, Codex, and Claude in batches to build initial cards. Shows exact request forecast before spending any API quota.',
            tipModePause: 'Completely stops both background recording and prompt injection (0 API calls, 0 quota used). All saved cards stay intact and searchable.',
            tipScopeProject: 'Full project memory: shares cards across all sibling chats of this project and linked cross-IDE projects from enabled IDEs.',
            tipScopeBranch: 'Isolated branch inside the project: hypotheses stay private to this chat and never pollute shared memory until you click “Merge branch”.',
            tipExtSources: 'Toggle which other IDEs (Codex, Claude) share their chats and memory cards with this project.',
            tipMergeBranch: 'Review overlaps/conflicts and merge private branch cards back into shared project memory with full revision history.',
        },
        ru: {
            standaloneChat: '🔒 Автономный чат', standaloneHint: 'вне проектов · без утечек', linkToProject: '📁 Привязать к проекту…',
            chatBranch: 'Ветка чата', branchHint: 'изолированная ветка', mergeBranch: '↗ Влить ветку',
            mergePanelTitle: '↗ Влить ветку чата в общий проект', mergeApply: '✓ Влить в проект',
            assignTitleStandalone: 'Привязать автономный чат к проекту', assignTitleProject: 'Проект и кросс-IDE связи',
            assignApply: '✓ Привязать память', assignMigrate: '🚀 В новый чат проекта',
            linkedProjectsTitle: 'Связанные проекты (общая память между IDE):', detachStandalone: 'Отвязать чат в автономный режим',
            badgeCustom: 'Свой', badgeZeroDirs: 'без папок', badgeDirsShort: 'пап.',
            tipModeInject: 'Автоматически фиксирует решения после каждого финального ответа и подмешивает только нужную дельту перед вашим сообщением (0 лишних токенов без изменений). Нужен бесплатный ключ Gemini API или CLI/локальный ИИ.',
            tipModeEvery: 'Перед каждым сообщением быстро проверяет контекст и подмешивает только релевантные задаче карточки (или свежие правки). Максимальная точность; через бесплатный Gemini API расходует 0% квоты IDE.',
            tipModeStart: 'Передаёт память проекта один раз — при первом сообщении нового чата, а дальше не вмешивается. Минимум накладных расходов.',
            tipWaitFresh: 'При быстрой серии сообщений подряд ждёт до 3 секунд, пока допишется карточка по прошлому ответу. Гарантирует самую свежую память ценой короткой паузы.',
            tipModeRecOnly: 'Продолжает записывать и обновлять карточки в фоне после каждого ответа, но НИЧЕГО не подмешивает в чат автоматически (0 доп. токенов). Память открывается по запросу.',
            tipHistorySync: 'Разбирает прошлые чаты этого проекта (AntiGravity, Codex, Claude) пакетами и собирает стартовые карточки. Сначала показывает точный прогноз запросов без расхода квот.',
            tipModePause: 'Полностью останавливает и фоновую запись, и подачу контекста (0 обращений к ИИ и 0 расхода квот). Все сохранённые карточки остаются в базе и поиске.',
            tipScopeProject: 'Общая память всего проекта: участвуют все соседние чаты этого проекта и связанные проекты из включённых IDE.',
            tipScopeBranch: 'Изолированная ветка внутри проекта: новые гипотезы видны только в этом чате и не засоряют общий проект, пока вы не нажмёте «Влить ветку».',
            tipExtSources: 'Включайте или отключайте, из каких других IDE (Codex, Claude) подтягивать чаты и карточки в память этого проекта.',
            tipMergeBranch: 'Показывает пересечения и конфликты с общим проектом и позволяет аккуратно влить приватные карточки этой ветки с сохранением ревизий.',
        },
        uk: {
            standaloneChat: '🔒 Автономний чат', standaloneHint: 'поза проєктами · ізольовано', linkToProject: '📁 Прив’язати до проєкту…',
            chatBranch: 'Гілка чату', branchHint: 'ізольована гілка', mergeBranch: '↗ Влити гілку',
            mergePanelTitle: '↗ Влити гілку чату у спільний проєкт', mergeApply: '✓ Влити у проєкт',
            assignTitleStandalone: 'Прив’язати автономний чат до проєкту', assignTitleProject: 'Проєкт і крос-IDE зв’язки',
            assignApply: '✓ Прив’язати пам’ять', assignMigrate: '🚀 У новий чат проєкту',
            linkedProjectsTitle: 'Пов’язані проєкти (спільна пам’ять):', detachStandalone: 'Відв’язати чат в автономний режим',
            badgeCustom: 'Свій', badgeZeroDirs: 'без папок', badgeDirsShort: 'пап.',
            tipModeInject: 'Автоматично записує рішення після кожної відповіді й подає лише релевантну дельту (0 зайвих токенів без змін). Потрібен безкоштовний Gemini API або CLI/локальний ШІ.',
            tipModeEvery: 'Перед кожним повідомленням підбирає лише потрібні картки. Максимальна точність; 0% квоти IDE з безкоштовним Gemini API.',
            tipModeStart: 'Передає пам’ять один раз на старті нового чату. Мінімум витрат.',
            tipWaitFresh: 'Чекає до 3 с на завершення попереднього запису перед подачею контексту при швидких повідомленнях.',
            tipModeRecOnly: 'Оновлює картки у фоні, але не підмішує в промпт автоматично (0 дод. токенів).',
            tipHistorySync: 'Пакетно збирає картки з усієї минулої історії проєкту (AntiGravity, Codex, Claude) з попереднім прогнозом запитів.',
            tipModePause: 'Повністю зупиняє запис і подачу контексту (0 запитів API, 0 квоти). Картки лишаються в пошуку.',
            tipScopeProject: 'Спільна пам’ять усього проєкту з усіма сусідніми чатами й пов’язаними IDE.',
            tipScopeBranch: 'Ізольована гілка: гіпотези приватні в цьому чаті до натискання «Влити гілку».',
            tipExtSources: 'Керуйте, з яких інших IDE (Codex, Claude) підтягувати чати й картки до проєкту.',
            tipMergeBranch: 'Перевіряє конфлікти й вливає приватні картки гілки в спільну пам’ять проєкту.',
        },
        de: {
            standaloneChat: '🔒 Eigenständiger Chat', standaloneHint: 'ohne Projekt · isoliert', linkToProject: '📁 Mit Projekt verknüpfen…',
            chatBranch: 'Chat-Branch', branchHint: 'isolierter Branch', mergeBranch: '↗ Branch einfügen',
            mergePanelTitle: '↗ Chat-Branch ins Projekt einfügen', mergeApply: '✓ Ins Projekt einfügen',
            assignTitleStandalone: 'Eigenständigen Chat einem Projekt zuordnen', assignTitleProject: 'Projekt & Cross-IDE-Verknüpfungen',
            assignApply: '✓ Speicher verknüpfen', assignMigrate: '🚀 In neuen Projekt-Chat',
            linkedProjectsTitle: 'Verknüpfte Cross-IDE-Projekte:', detachStandalone: 'Chat wieder eigenständig machen',
            badgeCustom: 'Eigen', badgeZeroDirs: '0 Ordner', badgeDirsShort: 'Ord.',
            tipModeInject: 'Speichert Entscheidungen nach jeder Antwort automatisch und liefert nur relevante Deltas (0 Extra-Tokens ohne Änderungen). Benötigt kostenlose Gemini API oder CLI/lokale KI.',
            tipModeEvery: 'Prüft vor jeder Nachricht den Kontext und liefert nur passende Karten. Höchste Genauigkeit; 0% IDE-Kontingent mit Gemini API.',
            tipModeStart: 'Liefert Projektspeicher nur einmal zu Beginn eines neuen Chats. Minimaler Overhead.',
            tipWaitFresh: 'Wartet bei schnellen Folgenachrichten bis zu 3 s auf den Abschluss der vorherigen Speicherung.',
            tipModeRecOnly: 'Aktualisiert Karten im Hintergrund, injiziert aber nichts automatisch in Prompts (0 Extra-Tokens).',
            tipHistorySync: 'Analysiert vergangene Projekt-Chats (AntiGravity, Codex, Claude) stapelweise mit vorheriger Anfrage-Prognose.',
            tipModePause: 'Stoppt Aufzeichnung und Injektion komplett (0 API-Aufrufe, 0 Kontingent). Gespeicherte Karten bleiben erhalten.',
            tipScopeProject: 'Gesamter Projektspeicher: teilt Karten über alle Projekt-Chats und verknüpften IDEs.',
            tipScopeBranch: 'Isolierter Branch: Ideen bleiben privat in diesem Chat, bis du „Branch einfügen“ klickst.',
            tipExtSources: 'Wähle aus, welche anderen IDEs (Codex, Claude) Chats und Karten zu diesem Projekt beisteuern.',
            tipMergeBranch: 'Prüft Konflikte und führt private Branch-Karten mit Versionsverlauf ins Projekt zusammen.',
        },
        es: {
            standaloneChat: '🔒 Chat autónomo', standaloneHint: 'sin proyecto · aislado', linkToProject: '📁 Vincular a proyecto…',
            chatBranch: 'Rama del chat', branchHint: 'rama aislada', mergeBranch: '↗ Fusionar rama',
            mergePanelTitle: '↗ Fusionar rama del chat en el proyecto', mergeApply: '✓ Fusionar en proyecto',
            assignTitleStandalone: 'Vincular chat autónomo a un proyecto', assignTitleProject: 'Proyecto y enlaces entre IDEs',
            assignApply: '✓ Vincular memoria', assignMigrate: '🚀 Migrar a nuevo chat',
            linkedProjectsTitle: 'Proyectos vinculados entre IDEs:', detachStandalone: 'Desvincular a chat autónomo',
            badgeCustom: 'Propio', badgeZeroDirs: '0 carpetas', badgeDirsShort: 'carp.',
            tipModeInject: 'Guarda decisiones tras cada respuesta e inyecta solo el delta relevante (0 tokens extra sin cambios). Requiere Gemini API gratis o CLI/IA local.',
            tipModeEvery: 'Analiza tu mensaje en cada turno e inyecta solo tarjetas relevantes. Máxima precisión; 0% cuota IDE con Gemini API.',
            tipModeStart: 'Inyecta la memoria del proyecto solo una vez al abrir un chat nuevo.',
            tipWaitFresh: 'Espera hasta 3 s en mensajes seguidos para terminar el guardado previo antes de inyectar.',
            tipModeRecOnly: 'Actualiza tarjetas en segundo plano sin inyectar nada automáticamente (0 tokens extra).',
            tipHistorySync: 'Escanea chats anteriores del proyecto (AntiGravity, Codex, Claude) por lotes con pronóstico previo.',
            tipModePause: 'Detiene grabación e inyección por completo (0 llamadas API, 0 cuota). Las tarjetas siguen buscables.',
            tipScopeProject: 'Memoria de todo el proyecto: compartida entre chats del proyecto e IDEs vinculados.',
            tipScopeBranch: 'Rama aislada: tus pruebas quedan privadas hasta pulsar «Fusionar rama».',
            tipExtSources: 'Activa qué otros IDEs (Codex, Claude) aportan chats y tarjetas a este proyecto.',
            tipMergeBranch: 'Revisa conflictos y fusiona las tarjetas privadas de esta rama en el proyecto.',
        },
        fr: {
            standaloneChat: '🔒 Chat autonome', standaloneHint: 'hors projet · isolé', linkToProject: '📁 Lier à un projet…',
            chatBranch: 'Branche du chat', branchHint: 'branche isolée', mergeBranch: '↗ Fusionner la branche',
            mergePanelTitle: '↗ Fusionner la branche dans le projet', mergeApply: '✓ Fusionner dans le projet',
            assignTitleStandalone: 'Lier ce chat autonome à un projet', assignTitleProject: 'Projet et liens inter-IDE',
            assignApply: '✓ Lier la mémoire', assignMigrate: '🚀 Migrer vers un nouveau chat',
            linkedProjectsTitle: 'Projets inter-IDE liés :', detachStandalone: 'Détacher en chat autonome',
            badgeCustom: 'Perso', badgeZeroDirs: '0 dossier', badgeDirsShort: 'doss.',
            tipModeInject: 'Enregistre les décisions après chaque réponse et n’injecte que le delta utile (0 jeton en plus sans changement). Requiert Gemini API gratuit ou CLI/IA locale.',
            tipModeEvery: 'Vérifie le contexte à chaque tour et n’injecte que les cartes pertinentes. 0% quota IDE avec Gemini API.',
            tipModeStart: 'Injecte la mémoire du projet une seule fois au démarrage d’un nouveau chat.',
            tipWaitFresh: 'Attend jusqu’à 3 s lors d’envois rapides que le tour précédent soit enregistré.',
            tipModeRecOnly: 'Met à jour les cartes en arrière-plan sans jamais injecter automatiquement (0 jeton ajouté).',
            tipHistorySync: 'Analyse les anciens chats du projet par lots avec estimation préalable des requêtes.',
            tipModePause: 'Arrête totalement enregistrement et injection (0 appel API, 0 quota). Cartes conservées.',
            tipScopeProject: 'Mémoire globale du projet : partagée entre chats du projet et IDEs liés.',
            tipScopeBranch: 'Branche isolée : vos pistes restent privées jusqu’à « Fusionner la branche ».',
            tipExtSources: 'Choisissez quels autres IDEs (Codex, Claude) partagent leurs chats et cartes ici.',
            tipMergeBranch: 'Détecte les conflits et fusionne les cartes privées de cette branche dans le projet.',
        },
        'pt-BR': {
            standaloneChat: '🔒 Chat autônomo', standaloneHint: 'sem projeto · isolado', linkToProject: '📁 Vincular a projeto…',
            chatBranch: 'Branch do chat', branchHint: 'branch isolada', mergeBranch: '↗ Mesclar branch',
            mergePanelTitle: '↗ Mesclar branch do chat no projeto', mergeApply: '✓ Mesclar no projeto',
            assignTitleStandalone: 'Vincular chat autônomo a um projeto', assignTitleProject: 'Projeto e vínculos entre IDEs',
            assignApply: '✓ Vincular memória', assignMigrate: '🚀 Migrar para novo chat',
            linkedProjectsTitle: 'Projetos vinculados entre IDEs:', detachStandalone: 'Desvincular para chat autônomo',
            badgeCustom: 'Próprio', badgeZeroDirs: '0 pastas', badgeDirsShort: 'past.',
            tipModeInject: 'Salva decisões após cada resposta e injeta só o delta relevante (0 tokens extras sem mudança). Requer Gemini API grátis ou CLI/IA local.',
            tipModeEvery: 'Verifica o contexto a cada turno e injeta apenas cards relevantes. 0% cota IDE na Gemini API grátis.',
            tipModeStart: 'Injeta a memória do projeto apenas uma vez no início do novo chat.',
            tipWaitFresh: 'Aguarda até 3 s em envios rápidos seguidos para concluir a gravação anterior.',
            tipModeRecOnly: 'Atualiza cards em segundo plano sem injetar nada automaticamente (0 tokens extras).',
            tipHistorySync: 'Analisa chats antigos do projeto em lotes com previsão de chamadas antes de rodar.',
            tipModePause: 'Para completamente gravação e injeção (0 chamadas API, 0 cota). Cards preservados.',
            tipScopeProject: 'Memória de todo o projeto: compartilhada entre chats e IDEs vinculadas.',
            tipScopeBranch: 'Branch isolada: hipóteses ficam privadas até clicar em «Mesclar branch».',
            tipExtSources: 'Escolha quais outras IDEs (Codex, Claude) contribuem com chats e cards neste projeto.',
            tipMergeBranch: 'Verifica conflitos e mescla cards privados desta branch na memória do projeto.',
        },
        tr: {
            standaloneChat: '🔒 Bağımsız sohbet', standaloneHint: 'proje dışı · izole', linkToProject: '📁 Projeye bağla…',
            chatBranch: 'Sohbet dalı', branchHint: 'izole dal', mergeBranch: '↗ Dalı birleştir',
            mergePanelTitle: '↗ Sohbet dalını projeye birleştir', mergeApply: '✓ Projeye birleştir',
            assignTitleStandalone: 'Bağımsız sohbeti projeye bağla', assignTitleProject: 'Proje ve IDE’ler arası bağlar',
            assignApply: '✓ Belleği bağla', assignMigrate: '🚀 Yeni proje sohbetine taşı',
            linkedProjectsTitle: 'Bağlı IDE’ler arası projeler:', detachStandalone: 'Sohbeti bağımsız moda ayır',
            badgeCustom: 'Özel', badgeZeroDirs: '0 klasör', badgeDirsShort: 'klas.',
            tipModeInject: 'Her yanıttan sonra kararları kaydeder ve yalnızca ilgili deltayı aktarır (değişiklik yoksa 0 ekstra token). Ücretsiz Gemini API veya CLI/yerel AI gerekir.',
            tipModeEvery: 'Her mesajdan önce bağlamı kontrol eder ve yalnızca gerekli kartları ekler. Ücretsiz Gemini API ile %0 IDE kotası.',
            tipModeStart: 'Proje belleğini yalnızca yeni sohbetin ilk mesajında bir kez aktarır.',
            tipWaitFresh: 'Hızlı ardışık mesajlarda önceki kaydın bitmesi için en fazla 3 sn bekler.',
            tipModeRecOnly: 'Kartları arka planda günceller ama isteme otomatik hiçbir şey eklemez (0 ekstra token).',
            tipHistorySync: 'Projenin geçmiş sohbetlerini toplu tarar ve öncesinde tam istek tahmini gösterir.',
            tipModePause: 'Kayıt ve aktarımı tamamen durdurur (0 API çağrısı, 0 kota). Kartlar saklı kalır.',
            tipScopeProject: 'Tüm proje belleği: tüm proje sohbetleri ve bağlı IDE’ler arasında paylaşılır.',
            tipScopeBranch: 'İzole dal: «Dalı birleştir» diyene kadar yeni fikirler yalnızca bu sohbette kalır.',
            tipExtSources: 'Bu projeye hangi diğer IDE’lerin (Codex, Claude) sohbet ve kart ekleyeceğini seçin.',
            tipMergeBranch: 'Çakışmaları kontrol eder ve özel dal kartlarını proje belleğine birleştirir.',
        },
        'zh-CN': {
            standaloneChat: '🔒 独立对话', standaloneHint: '无项目 · 严格隔离', linkToProject: '📁 绑定到项目…',
            chatBranch: '对话分支', branchHint: '隔离分支', mergeBranch: '↗ 合并分支',
            mergePanelTitle: '↗ 将对话分支合并到项目', mergeApply: '✓ 合并到项目',
            assignTitleStandalone: '将独立对话绑定到项目', assignTitleProject: '项目与跨 IDE 关联',
            assignApply: '✓ 绑定记忆', assignMigrate: '🚀 迁移到新项目对话',
            linkedProjectsTitle: '已关联的跨 IDE 项目：', detachStandalone: '解除绑定回到独立模式',
            badgeCustom: '自定义', badgeZeroDirs: '0 文件夹', badgeDirsShort: '目录',
            tipModeInject: '每次回答后自动记录决策，并在下条消息前仅注入相关增量卡片（无变更时增加 0 token）。需免费 Gemini API 或 CLI/本地 AI。',
            tipModeEvery: '每轮发送前筛选并注入当前任务相关卡片。准确度最高；免费 Gemini API 消耗 0% IDE 额度。',
            tipModeStart: '仅在新对话第一条消息注入一次项目记忆，开销最低。',
            tipWaitFresh: '快速连续发送时最多等待 3 秒，确保上一轮记忆写完再注入。',
            tipModeRecOnly: '每轮后台照常更新卡片，但绝不自动注入提示词（0 额外 token）。',
            tipHistorySync: '分批扫描本项目历史对话（AntiGravity、Codex、Claude）并先展示精确请求预估。',
            tipModePause: '完全暂停后台记录与注入（0 API 调用、0 额度消耗），已有卡片保留可搜。',
            tipScopeProject: '整个项目记忆：共享本项目所有对话与已启用跨 IDE 关联项目的卡片。',
            tipScopeBranch: '项目内隔离分支：新想法仅本对话可见，点击“合并分支”后才会进入共享项目。',
            tipExtSources: '选择哪些其他 IDE（Codex、Claude）向本项目提供对话与卡片。',
            tipMergeBranch: '检查冲突并将此分支的私有卡片安全合并进共享项目记忆。',
        },
        'zh-TW': {
            standaloneChat: '🔒 獨立對話', standaloneHint: '無專案 · 嚴格隔離', linkToProject: '📁 綁定至專案…',
            chatBranch: '對話分支', branchHint: '隔離分支', mergeBranch: '↗ 合併分支',
            mergePanelTitle: '↗ 將對話分支合併至專案', mergeApply: '✓ 合併至專案',
            assignTitleStandalone: '將獨立對話綁定至專案', assignTitleProject: '專案與跨 IDE 連結',
            assignApply: '✓ 綁定記憶', assignMigrate: '🚀 移轉至新專案對話',
            linkedProjectsTitle: '已連結的跨 IDE 專案：', detachStandalone: '解除綁定回到獨立模式',
            badgeCustom: '自訂', badgeZeroDirs: '0 資料夾', badgeDirsShort: '目錄',
            tipModeInject: '每次回覆後自動記錄決策，並在下則訊息前僅注入相關增量卡片（無變動 0 額外 token）。需免費 Gemini API 或 CLI/本地 AI。',
            tipModeEvery: '每輪發送前篩選並注入相關卡片。精準度最高；免費 Gemini API 消耗 0% IDE 額度。',
            tipModeStart: '僅在新對話首則訊息注入一次專案記憶，開銷最低。',
            tipWaitFresh: '快速連續發送時最多等待 3 秒，讓上一輪記憶寫完再注入。',
            tipModeRecOnly: '背景照常更新卡片，但絕不自動注入聊天（0 額外 token）。',
            tipHistorySync: '分批掃描本專案歷史對話並先顯示精準請求預估。',
            tipModePause: '完全暫停背景記錄與注入（0 API 呼叫、0 額度消耗），既有卡片保留可搜。',
            tipScopeProject: '完整專案記憶：共享本專案所有對話與已啟用跨 IDE 專案卡片。',
            tipScopeBranch: '專案內隔離分支：新假設僅此對話可見，按下「合併分支」才進入共享專案。',
            tipExtSources: '選擇哪些其他 IDE（Codex、Claude）向此專案提供對話與卡片。',
            tipMergeBranch: '檢查衝突並將分支私有卡片合併進共享專案記憶。',
        },
        ja: {
            standaloneChat: '🔒 独立チャット', standaloneHint: 'プロジェクト外 · 隔離', linkToProject: '📁 プロジェクトに紐付け…',
            chatBranch: 'チャットブランチ', branchHint: '隔離ブランチ', mergeBranch: '↗ ブランチを統合',
            mergePanelTitle: '↗ チャットブランチをプロジェクトへ統合', mergeApply: '✓ プロジェクトへ統合',
            assignTitleStandalone: '独立チャットをプロジェクトに紐付け', assignTitleProject: 'プロジェクトとIDE間リンク',
            assignApply: '✓ メモリを紐付け', assignMigrate: '🚀 新規プロジェクトチャットへ移行',
            linkedProjectsTitle: '連携中の他IDEプロジェクト：', detachStandalone: '独立チャットに戻す',
            badgeCustom: '独自', badgeZeroDirs: 'フォルダ0', badgeDirsShort: '件',
            tipModeInject: '応答ごとに決定を記録し関連する差分カードのみ注入します（変更なし時 0トークン）。無料 Gemini API または CLI/ローカルAIが必要。',
            tipModeEvery: '毎ターン送信前に文脈を確認し必要なカードのみ注入。無料 Gemini API で IDE 枠消費 0%。',
            tipModeStart: '新規チャットの最初の1回だけメモリを注入します。負荷最小。',
            tipWaitFresh: '連続送信時に前の記録完了を最大3秒待ち、最新メモリを注入します。',
            tipModeRecOnly: '裏でカードを更新しますがプロンプトへは自動注入しません（追加トークン0）。',
            tipHistorySync: '過去のプロジェクト履歴を一括解析し、実行前に正確なリクエスト予測を表示します。',
            tipModePause: '記録と注入を完全停止します（API呼出0・枠消費0）。既存カードは検索可能。',
            tipScopeProject: 'プロジェクト全体メモリ：全チャットと有効な連携IDEでカードを共有。',
            tipScopeBranch: '隔離ブランチ：「ブランチを統合」を押すまで仮説はこのチャット限定です。',
            tipExtSources: 'このプロジェクトに含める他IDE（Codex・Claude）を切り替えます。',
            tipMergeBranch: '競合を確認してプライベートカードをプロジェクトメモリへ安全に統合します。',
        },
        ko: {
            standaloneChat: '🔒 독립 채팅', standaloneHint: '프로젝트 외 · 격리', linkToProject: '📁 프로젝트에 연결…',
            chatBranch: '채팅 브랜치', branchHint: '격리된 브랜치', mergeBranch: '↗ 브랜치 병합',
            mergePanelTitle: '↗ 채팅 브랜치를 프로젝트로 병합', mergeApply: '✓ 프로젝트로 병합',
            assignTitleStandalone: '독립 채팅을 프로젝트에 연결', assignTitleProject: '프로젝트 및 IDE 간 연결',
            assignApply: '✓ 메모리 연결', assignMigrate: '🚀 새 프로젝트 채팅으로 이전',
            linkedProjectsTitle: '연결된 IDE 간 프로젝트:', detachStandalone: '독립 채팅으로 분리',
            badgeCustom: '사용자 지정', badgeZeroDirs: '폴더 0개', badgeDirsShort: '폴더',
            tipModeInject: '응답마다 결정을 자동 기록하고 다음 메시지 전 관련 델타 카드만 주입합니다 (변경 없으면 추가 토큰 0). 무료 Gemini API 또는 CLI/로컬 AI 필요.',
            tipModeEvery: '매 턴 메시지 전에 문맥을 확인해 필요한 카드만 주입. 무료 Gemini API 시 IDE 한도 0%.',
            tipModeStart: '새 채팅 첫 메시지에만 프로젝트 메모리를 1회 주입합니다.',
            tipWaitFresh: '빠른 연속 전송 시 이전 기록 완료를 최대 3초 기다린 뒤 주입합니다.',
            tipModeRecOnly: '매 응답 후 카드는 갱신하지만 프롬프트에 자동 주입하지 않습니다 (추가 토큰 0).',
            tipHistorySync: '프로젝트 과거 대화를 배치로 분석하며 실행 전 정확한 요청 수를 예측합니다.',
            tipModePause: '기록과 주입을 완전히 중단합니다 (API 호출 0, 한도 0). 기존 카드는 유지됩니다.',
            tipScopeProject: '전체 프로젝트 메모리: 이 프로젝트의 모든 채팅 및 연결된 IDE와 공유합니다.',
            tipScopeBranch: '격리된 브랜치: «브랜치 병합»을 누르기 전까지 이 채팅에만 비공개로 유지됩니다.',
            tipExtSources: '이 프로젝트에 채팅과 카드를 공유할 다른 IDE(Codex, Claude)를 선택합니다.',
            tipMergeBranch: '충돌을 확인하고 비공개 브랜치 카드를 공유 프로젝트 메모리에 병합합니다.',
        }
    };

    function chrT(key) {
        const raw = (typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'en') || 'en';
        const dict = AGY_CHR_EXT_I18N[raw] || AGY_CHR_EXT_I18N[raw.split('-')[0]] || AGY_CHR_EXT_I18N.en;
        return dict[key] || AGY_CHR_EXT_I18N.en[key] || key;
    }

    let agyHelpTipSeq = 0;
    let agyHelpTipWired = false;
    function ensureAgyHelpTipRuntime() {
        if (agyHelpTipWired) return;
        agyHelpTipWired = true;
        const probe = document.createElement('div');
        try { probe.popover = 'hint'; } catch {}
        if (probe.popover !== 'hint') {
            document.addEventListener('beforetoggle', (ev) => {
                const tgt = ev.target;
                if (tgt && tgt.getAttribute && tgt.getAttribute('popover') === 'hint' && ev.newState === 'open') {
                    try { tgt.popover = 'auto'; } catch {}
                }
            }, true);
        }
        document.addEventListener('toggle', (ev) => {
            const tgt = ev.target;
            if (!tgt || !tgt.id || !tgt.classList || !tgt.classList.contains('agy-help-tip-pop')) return;
            const open = ev.newState === 'open';
            document.querySelectorAll(`[popovertarget="${CSS.escape(tgt.id)}"], [interestfor="${CSS.escape(tgt.id)}"]`).forEach((b) => {
                b.setAttribute('aria-expanded', String(open));
            });
        }, true);
    }

    function mkHelpTip(title, bodyText) {
        ensureAgyHelpTipRuntime();
        const id = `agy-htip-${++agyHelpTipSeq}`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'agy-help-tip-btn';
        btn.textContent = '?';
        btn.setAttribute('aria-label', title || 'Info');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('interestfor', id);
        btn.setAttribute('popovertarget', id);
        btn.setAttribute('popovertargetaction', 'show');

        const pop = document.createElement('div');
        pop.id = id;
        pop.setAttribute('popover', 'hint');
        pop.setAttribute('role', 'tooltip');
        pop.className = 'agy-help-tip-pop';
        if (title) {
            const hd = document.createElement('div');
            hd.className = 'agy-help-tip-title';
            hd.textContent = title;
            pop.appendChild(hd);
        }
        const bd = document.createElement('div');
        bd.textContent = bodyText;
        pop.appendChild(bd);

        const anc = `--agy-htip-anc-${agyHelpTipSeq}`;
        btn.style.setProperty('anchor-name', anc);
        pop.style.setProperty('position-anchor', anc);

        const posFallback = () => {
            // Deterministic viewport-clamped placement right next to the ? trigger across all Electron/Chrome versions
            pop.classList.add('agy-tip-js-pos');
            const br = btn.getBoundingClientRect();
            const pr = pop.getBoundingClientRect();
            const pad = 10;
            const w = pr.width || 290;
            const h = pr.height || 80;
            let top = br.bottom + 7;
            if (top + h > window.innerHeight - pad && br.top - h - 7 >= pad) top = br.top - h - 7;
            let left = br.left - 12;
            if (left + w > window.innerWidth - pad) left = Math.max(pad, window.innerWidth - w - pad);
            if (left < pad) left = pad;
            pop.style.position = 'fixed';
            pop.style.inset = 'auto';
            pop.style.margin = '0';
            pop.style.top = `${Math.round(top)}px`;
            pop.style.left = `${Math.round(left)}px`;
        };

        const hasNativeInterest = typeof HTMLButtonElement !== 'undefined' && ('interestForElement' in HTMLButtonElement.prototype);
        let hideTimer = null;
        const showTip = () => {
            if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
            try {
                if (typeof pop.showPopover === 'function') {
                    if (!pop.matches(':popover-open')) pop.showPopover();
                } else {
                    pop.style.display = 'block';
                }
                posFallback();
            } catch {}
        };
        const schedHide = () => {
            if (hideTimer) clearTimeout(hideTimer);
            hideTimer = setTimeout(() => {
                try {
                    if (typeof pop.hidePopover === 'function') {
                        if (pop.matches(':popover-open')) pop.hidePopover();
                    } else {
                        pop.style.display = 'none';
                    }
                } catch {}
            }, 160);
        };
        btn.addEventListener('click', (e) => { e.stopPropagation(); showTip(); });
        if (!hasNativeInterest) {
            btn.addEventListener('mouseenter', showTip);
            btn.addEventListener('mouseleave', schedHide);
            btn.addEventListener('focus', showTip);
            btn.addEventListener('blur', schedHide);
            pop.addEventListener('mouseenter', () => { if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; } });
            pop.addEventListener('mouseleave', schedHide);
        }

        const frag = document.createDocumentFragment();
        frag.append(btn, pop);
        return frag;
    }

    // Fast Full-Text Chat Search Modal (SQLite FTS5 + live current transcript)
    const searchBackdrop = document.createElement('div');
    searchBackdrop.id = 'agy-search-backdrop';
    searchBackdrop.className = 'agy-search-backdrop';
    searchBackdrop.innerHTML = `
        <div id="agy-search-modal" class="agy-search-modal" role="dialog" aria-modal="true">
            <div class="agy-search-head">
                <span class="agy-search-input-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/></svg></span>
                <input type="text" id="agy-search-input" class="agy-search-input" autocomplete="off" spellcheck="false" />
                <button type="button" id="agy-search-clear" class="agy-search-clear-btn" aria-label="Clear">✕</button>
                <span class="agy-search-kbd">Esc</span>
            </div>
            <div class="agy-search-bar">
                <div class="agy-search-seg" id="agy-search-scope-seg">
                    <button type="button" class="agy-search-seg-btn active" data-scope="all" id="agy-search-tab-all"></button>
                    <button type="button" class="agy-search-seg-btn" data-scope="project" id="agy-search-tab-proj"></button>
                    <button type="button" class="agy-search-seg-btn" data-scope="current" id="agy-search-tab-cur"></button>
                </div>
                <div class="agy-search-filters-right">
                    <div class="agy-search-seg" id="agy-search-role-seg">
                        <button type="button" class="agy-search-seg-btn active" data-role="all" id="agy-search-role-all"></button>
                        <button type="button" class="agy-search-seg-btn" data-role="user" id="agy-search-role-user"></button>
                        <button type="button" class="agy-search-seg-btn" data-role="agent" id="agy-search-role-agent"></button>
                    </div>
                    <label class="agy-search-sub-lbl" id="agy-search-sub-wrap">
                        <input type="checkbox" id="agy-search-sub-chk" />
                        <span id="agy-search-sub-lbl-txt"></span>
                    </label>
                </div>
            </div>
            <div class="agy-search-ide-bar" id="agy-search-ide-bar">
                <div class="agy-search-ide-group" id="agy-search-ide-group">
                    <span class="agy-search-ide-lbl">IDE:</span>
                    <button type="button" class="agy-search-ide-chip active" data-ide="agy" id="agy-search-ide-agy">AGY</button>
                    <button type="button" class="agy-search-ide-chip" data-ide="codex" id="agy-search-ide-codex">Codex</button>
                    <button type="button" class="agy-search-ide-chip" data-ide="claude" id="agy-search-ide-claude">Claude</button>
                </div>
            </div>
            <div class="agy-search-list" id="agy-search-list"></div>
            <div class="agy-search-foot">
                <span id="agy-search-meta"></span>
                <span>↑↓ · Enter · Esc</span>
            </div>
        </div>
    `;
    document.body.appendChild(searchBackdrop);

    // Context detail popover
    const ctxPopover = document.createElement('div');
    ctxPopover.id = 'agy-ctx-popover';
    ctxPopover.className = 'agy-ctx-popover';
    document.body.appendChild(ctxPopover);

    // Model Quota Popover
    const quotaPopover = document.createElement('div');
    quotaPopover.id = 'agy-quota-popover';
    quotaPopover.className = 'agy-quota-popover';
    document.body.appendChild(quotaPopover);

    // Threshold Auto-Popup Toast
    const ctxToast = document.createElement('div');
    ctxToast.id = 'agy-ctx-alert-toast';
    ctxToast.className = 'agy-ctx-alert-toast';
    document.body.appendChild(ctxToast);

    // One-Time Polite GitHub Star Toast
    const starToast = document.createElement('div');
    starToast.id = 'agy-star-toast';
    starToast.className = 'agy-ctx-alert-toast agy-star-toast';
    document.body.appendChild(starToast);

    // One-Time Major Release "What's New" Feature Discovery Toast (12 languages)
    const whatsNewToast = document.createElement('div');
    whatsNewToast.id = 'agy-wn-toast';
    whatsNewToast.className = 'agy-ctx-alert-toast agy-wn-toast';
    document.body.appendChild(whatsNewToast);

    // React-safe On-Message Bookmark Overlay Stages (Main Pane + Side /btw Pane) & Inline Note Popover
    const bmStage = document.createElement('div');
    bmStage.id = 'agy-bm-stage';
    bmStage.className = 'agy-bm-stage';
    const bmBadgesLayer = document.createElement('div');
    bmStage.appendChild(bmBadgesLayer);
    const bmHoverBtn = document.createElement('button');
    bmHoverBtn.type = 'button';
    bmHoverBtn.id = 'agy-msg-bm-hover';
    bmHoverBtn.className = 'agy-msg-bm-hover';
    bmHoverBtn.innerHTML = AGY_BM_SVG_OUTLINE;
    bmStage.appendChild(bmHoverBtn);
    document.body.appendChild(bmStage);

    const bmStageSide = document.createElement('div');
    bmStageSide.id = 'agy-bm-stage-side';
    bmStageSide.className = 'agy-bm-stage';
    const bmBadgesLayerSide = document.createElement('div');
    bmStageSide.appendChild(bmBadgesLayerSide);
    document.body.appendChild(bmStageSide);

    const bmInlinePop = document.createElement('div');
    bmInlinePop.id = 'agy-bm-inline-popover';
    bmInlinePop.className = 'agy-bm-inline-popover';
    document.body.appendChild(bmInlinePop);

    // Topbar-Anchored Bookmarks Popover (Bookmarks-only, clean & focused)
    const bmPopover = document.createElement('div');
    bmPopover.id = 'agy-bm-popover';
    bmPopover.className = 'agy-bm-popover';
    bmPopover.innerHTML = `
        <div class="agy-prompt-drawer-head">
            <span class="agy-bm-inpop-left" style="font-size:11.5px;font-weight:700;color:#fbbf24;">
                ${AGY_BM_SVG_SM}
                <span id="agy-bm-pop-title" style="color:var(--foreground,#e8eaed);"></span>
            </span>
            <span class="agy-ctx-pop-close" id="agy-prompt-drawer-close">✕</span>
        </div>
        <div class="agy-prompt-drawer-list" id="agy-prompt-drawer-list"></div>
    `;
    document.body.appendChild(bmPopover);

    let lastContextData = null;
    let activeConvId = getActiveConversationId();
    let isLoadingContext = !!activeConvId;
    let ctxReqSeq = 0;
    const dismissedAlertKeys = new Set();

    function getLevelColor(pct, threshold) {
        if (pct >= threshold) return '#f87171';
        if (pct >= Math.max(40, threshold - 15)) return '#fbbf24';
        return '#34d399';
    }

    function renderContextMiniBar() {
        const miniEl = document.getElementById('agy-ctx-mini-bar');
        const cfg = getToolkitSettings();
        if (!miniEl) return;

        const convId = getActiveConversationId();
        if (!cfg.contextEnabled || !cfg.contextShowMiniBar || !convId) {
            miniEl.classList.remove('visible', 'is-loading', 'level-warn', 'level-danger');
            return;
        }

        const fillEl = miniEl.querySelector('.agy-ctx-mini-fill');
        const pctEl = miniEl.querySelector('.agy-ctx-mini-pct');

        if (isLoadingContext || !lastContextData || lastContextData.convId !== convId) {
            if (isLoadingContext) {
                miniEl.classList.remove('level-warn', 'level-danger');
                miniEl.classList.add('visible', 'is-loading');
                if (pctEl) pctEl.textContent = '…';
                miniEl.title = tk('ctxLoading');
                if (typeof window.__agy_sync_topbar === 'function') window.__agy_sync_topbar();
            } else {
                miniEl.classList.remove('visible', 'is-loading', 'level-warn', 'level-danger');
            }
            return;
        }

        if (!lastContextData.available) {
            miniEl.classList.remove('visible', 'is-loading', 'level-warn', 'level-danger');
            return;
        }

        const pct = Math.min(100, Math.max(0, Number(lastContextData.percent || 0)));
        miniEl.classList.remove('is-loading', 'level-warn', 'level-danger');
        if (fillEl) fillEl.style.width = pct + '%';
        if (pctEl) pctEl.textContent = pct + '%';

        if (pct >= cfg.contextThreshold) miniEl.classList.add('level-danger');
        else if (pct >= Math.max(40, cfg.contextThreshold - 15)) miniEl.classList.add('level-warn');

        miniEl.classList.remove('is-btw-mode');
        const btwPrefix = isViewingBtwBranch() ? '[/btw] ' : '';
        miniEl.title = `${btwPrefix}${tk('ctxTitle')}: ${pct}% (${formatCompactTokens(lastContextData.contextUsed)} / ${formatCompactTokens(lastContextData.contextLimit)})`;
        miniEl.classList.add('visible');
        if (typeof window.__agy_sync_topbar === 'function') {
            window.__agy_sync_topbar();
        }
    }

    let lastSideChatsPollTs = 0;
    let sideChatsPollInFlight = false;

    let lastSplitBtnSig = '';

    function renderBtwTopbarPill() {
        const glyph = document.getElementById('agy-ctx-split-glyph');
        if (!glyph) return;
        const mainId = getUrlConversationId();
        const list = mainId ? (__agySideChatsByParent.get(mainId) || []) : [];
        const splitInfo = getSplitLayoutInfo();
        // Pure visual indicator inside Context capsule ONLY when 2 chat panes are actually open!
        if (!mainId || !list.length || !splitInfo.isSplit) {
            if (lastSplitBtnSig !== 'hidden') {
                lastSplitBtnSig = 'hidden';
                glyph.classList.remove('visible');
                glyph.style.display = 'none';
                glyph.innerHTML = '';
            }
            return;
        }
        const isSecondary = isViewingBtwBranch();
        const orient = splitInfo.orientation; // 'vertical' (left/right) | 'horizontal' (top/bottom)
        const sig = `${orient}:${isSecondary ? 'sec' : 'pri'}`;
        if (sig === lastSplitBtnSig) return;
        lastSplitBtnSig = sig;

        const priColor = '#34d399';
        const secColor = '#a78bfa';
        const dimStroke = 'currentColor';
        if (orient === 'horizontal') {
            glyph.innerHTML = isSecondary
                ? `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="1.75" y="1.75" width="12.5" height="5" rx="1.6" stroke="${dimStroke}" stroke-width="1.3" opacity="0.45"/><rect x="1.5" y="8.75" width="13" height="5.75" rx="1.8" fill="${secColor}"/></svg>`
                : `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="1.5" y="1.5" width="13" height="5.75" rx="1.8" fill="${priColor}"/><rect x="1.75" y="9.25" width="12.5" height="5" rx="1.6" stroke="${dimStroke}" stroke-width="1.3" opacity="0.45"/></svg>`;
        } else {
            glyph.innerHTML = isSecondary
                ? `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="1.75" y="1.75" width="5" height="12.5" rx="1.6" stroke="${dimStroke}" stroke-width="1.3" opacity="0.45"/><rect x="8.75" y="1.5" width="5.75" height="13" rx="1.8" fill="${secColor}"/></svg>`
                : `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="1.5" y="1.5" width="5.75" height="13" rx="1.8" fill="${priColor}"/><rect x="9.25" y="1.75" width="5" height="12.5" rx="1.6" stroke="${dimStroke}" stroke-width="1.3" opacity="0.45"/></svg>`;
        }
        glyph.classList.add('visible');
        glyph.style.display = 'inline-flex';
    }

    function setSelectedBtwBranch(nextSideConvId) {
        const mainId = getUrlConversationId();
        if (!mainId) return;
        const normalized = (nextSideConvId && nextSideConvId !== mainId) ? String(nextSideConvId) : null;
        const prev = __agySelectedBtwByParent.get(mainId) || null;
        if (prev === normalized) return;
        if (normalized) __agySelectedBtwByParent.set(mainId, normalized);
        else __agySelectedBtwByParent.delete(mainId);
        // Reset bookmark overlay binding so hover/badges immediately re-attach to the newly focused viewport
        hoveredMsgItem = null;
        if (attachedViewport && attachedViewport !== getActiveChatViewport()) {
            try { attachedViewport.removeEventListener('scroll', onChatScrollSync); } catch (e) {}
            attachedViewport = null;
        }
        renderBtwTopbarPill();
        handleConversationRouteChange();
        renderQuotaPill();
        if (ctxChronicleMode && ctxPopover.classList.contains('open')) {
            void loadChronicleData(false);
        }
    }

    function toggleBtwBranch() {
        const mainId = getUrlConversationId();
        if (!mainId) return;
        const list = __agySideChatsByParent.get(mainId) || [];
        if (!list.length) return;
        const cur = __agySelectedBtwByParent.get(mainId) || null;
        if (!cur) {
            setSelectedBtwBranch(list[0].convId);
        } else {
            setSelectedBtwBranch(null);
        }
    }

    function buildBtwBranchStripEl() {
        const mainId = getUrlConversationId();
        const list = mainId ? (__agySideChatsByParent.get(mainId) || []) : [];
        if (!mainId || !list.length) return null;
        const activeBtwId = __agySelectedBtwByParent.get(mainId) || null;
        const ru = isRuLocale();
        const strip = document.createElement('div');
        strip.className = 'agy-btw-strip';

        const mainBtn = document.createElement('button');
        mainBtn.type = 'button';
        mainBtn.className = 'agy-btw-chip' + (!activeBtwId ? ' active' : '');
        mainBtn.textContent = ru ? 'Основной чат' : 'Main chat';
        mainBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            setSelectedBtwBranch(null);
        });
        strip.appendChild(mainBtn);

        list.slice(0, 3).forEach((sc, idx) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'agy-btw-chip' + (activeBtwId === sc.convId ? ' active' : '');
            const pctStr = sc.percent !== null ? ` · ${sc.percent}%` : '';
            const shortT = sc.title ? sc.title.slice(0, 22) + (sc.title.length > 22 ? '…' : '') : `#${idx + 1}`;
            b.textContent = `↳ /btw${list.length > 1 ? ` ${idx + 1}` : ''}: ${shortT}${pctStr}`;
            b.title = `${sc.title || '/btw'}${pctStr}`;
            b.addEventListener('click', (e) => {
                e.stopPropagation();
                setSelectedBtwBranch(sc.convId);
            });
            strip.appendChild(b);
        });
        return strip;
    }

    async function pollSideChatsForParent(force) {
        const mainId = getUrlConversationId();
        if (!mainId) {
            renderBtwTopbarPill();
            return;
        }
        const now = Date.now();
        if (!force && (sideChatsPollInFlight || (now - lastSideChatsPollTs) < 6000)) return;
        sideChatsPollInFlight = true;
        lastSideChatsPollTs = now;
        try {
            const r = await fetch('http://127.0.0.1:39228/api/side-chats?parentId=' + encodeURIComponent(mainId), { cache: 'no-store' });
            if (!r.ok) return;
            const data = await r.json();
            if (getUrlConversationId() !== mainId) return;
            const list = Array.isArray(data?.sideChats) ? data.sideChats : [];
            __agySideChatsByParent.set(mainId, list);
            const curSel = __agySelectedBtwByParent.get(mainId);
            if (curSel && !list.some((x) => x.convId === curSel)) {
                __agySelectedBtwByParent.delete(mainId);
                handleConversationRouteChange();
            }
            renderBtwTopbarPill();
        } catch (e) {
            // Silent on legacy backend (< v19)
        } finally {
            sideChatsPollInFlight = false;
        }
    }

    // Smart Auto-Follow: supports BOTH vertical (left/right) and horizontal (top/bottom) split layouts!
    const onBtwPaneFocusCapture = (e) => {
        try {
            const target = e && e.target;
            if (!target || typeof target.closest !== 'function') return;
            if (target.closest('#antigravity-topbar-controls, #agy-ctx-popover, #agy-bm-popover, #agy-quota-popover, #agy-chat-search-backdrop, .agy-bm-stage, #agy-msg-bm-hover, .agy-msg-bm-badge, #agy-bm-inline-popover')) return;
            const mainId = getUrlConversationId();
            if (!mainId) return;
            const list = __agySideChatsByParent.get(mainId) || [];
            if (!list.length) return;
            const splitInfo = getSplitLayoutInfo();
            if (!splitInfo.isSplit) return;
            const mainVp = splitInfo.panes[0];
            const sideVp = splitInfo.panes[splitInfo.panes.length - 1];
            const targetRect = target.getBoundingClientRect ? target.getBoundingClientRect() : null;
            let inSidePane = sideVp.el.contains(target);
            let inMainPane = mainVp.el.contains(target);
            if (!inSidePane && !inMainPane) {
                if (splitInfo.orientation === 'horizontal') {
                    const splitY = (mainVp.rect.bottom + sideVp.rect.top) / 2;
                    const ptY = (typeof e.clientY === 'number' && e.clientY > 0)
                        ? e.clientY
                        : (targetRect && targetRect.height > 0 ? targetRect.top + targetRect.height / 2 : -1);
                    if (ptY >= 0) {
                        inSidePane = ptY >= splitY;
                        inMainPane = ptY < splitY;
                    }
                } else {
                    const splitX = (mainVp.rect.right + sideVp.rect.left) / 2;
                    const ptX = (typeof e.clientX === 'number' && e.clientX > 0)
                        ? e.clientX
                        : (targetRect && targetRect.width > 0 ? targetRect.left + targetRect.width / 2 : -1);
                    if (ptX >= 0) {
                        inSidePane = ptX >= splitX && ptX >= sideVp.rect.left - 24;
                        inMainPane = ptX < splitX && ptX <= mainVp.rect.right + 24 && ptX >= mainVp.rect.left - 24;
                    }
                }
            }
            if (inSidePane && !__agySelectedBtwByParent.get(mainId)) {
                setSelectedBtwBranch(list[0].convId);
            } else if (inMainPane && __agySelectedBtwByParent.get(mainId)) {
                setSelectedBtwBranch(null);
            }
        } catch (err) {}
    };
    document.addEventListener('focusin', onBtwPaneFocusCapture, true);
    document.addEventListener('pointerdown', onBtwPaneFocusCapture, true);

    let ctxXrayExpanded = false;

    const AGY_CTX_ICONS = {
        gauge: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>',
        base: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>',
        chat: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
        tools: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
        media: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
        bolt: '<svg width="12.5" height="12.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
        scissors: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>',
        chevron: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="6 9 12 15 18 9"/></svg>',
        star: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="flex-shrink:0;"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
    };

    function getLevelStatusLabel(pct, threshold) {
        if (pct >= threshold) return tk('ctxStatusCrit');
        if (pct >= Math.max(40, threshold - 15)) return tk('ctxStatusWarn');
        return tk('ctxStatusOk');
    }

    const QUOTA_UI_POLL_MS = 180000;
    const QUOTA_DEBOUNCE_MS = 8000;
    const QUOTA_RING_RADIUS = 6;
    const QUOTA_RING_CIRC = 2 * Math.PI * QUOTA_RING_RADIUS;
    let lastQuotaData = null;
    let isQuotaLoading = false;
    let quotaPollPromise = null;
    let quotaDebounceTimer = null;
    let quotaModelSwitchTimer = null;
    const quotaObservedTriggers = new Map(); // triggerEl -> { mo, lastLabel }
    const quotaPillByTrigger = new WeakMap(); // triggerEl -> button.agy-model-quota-wrap
    let lastActiveQuotaPopoverTrigger = null;
    let lastQuotaPopoverAnchorEl = null;
    const lastQuotaCtxUsedByConv = new Map();

    function disconnectQuotaModelLabelObserver() {
        for (const entry of quotaObservedTriggers.values()) {
            try { if (entry && entry.mo) entry.mo.disconnect(); } catch (e) {}
        }
        quotaObservedTriggers.clear();
    }

    function bindQuotaModelLabelObserver(trigger) {
        if (!trigger || typeof MutationObserver === 'undefined') return;
        if (quotaObservedTriggers.has(trigger)) return;
        const rec = { mo: null, lastLabel: getModelLabelFromTrigger(trigger) };
        try {
            rec.mo = new MutationObserver(() => {
                const cur = getModelLabelFromTrigger(trigger);
                if (cur !== rec.lastLabel) {
                    rec.lastLabel = cur;
                    renderQuotaPill();
                    if (quotaPopover.classList.contains('open')) renderQuotaPopover();
                }
            });
            rec.mo.observe(trigger, { characterData: true, childList: true, subtree: true });
        } catch (e) {}
        quotaObservedTriggers.set(trigger, rec);
    }

    function syncQuotaOnModelLabelChange() {
        if (getToolkitSettings().quotaEnabled === false || window.__agy_quota_available === false) {
            disconnectQuotaModelLabelObserver();
            return;
        }
        const triggers = getAllVisibleModelTriggers();
        if (!triggers.length) {
            disconnectQuotaModelLabelObserver();
            return;
        }
        // Prune observers for unmounted triggers (e.g., when a /btw side pane is closed)
        const triggerSet = new Set(triggers);
        let changed = false;
        for (const [el, entry] of quotaObservedTriggers.entries()) {
            if (!el.isConnected || !triggerSet.has(el)) {
                try { if (entry && entry.mo) entry.mo.disconnect(); } catch (e) {}
                quotaObservedTriggers.delete(el);
                changed = true;
            }
        }
        for (let i = 0; i < triggers.length; i++) {
            const tr = triggers[i];
            if (!quotaObservedTriggers.has(tr)) {
                bindQuotaModelLabelObserver(tr);
                changed = true;
            }
        }
        if (changed && lastQuotaData && lastQuotaData.available) {
            renderQuotaPill();
            if (quotaPopover.classList.contains('open')) renderQuotaPopover();
            return;
        }
        if (lastQuotaData && lastQuotaData.available) {
            const pills = document.querySelectorAll('.agy-model-quota-wrap');
            if (pills.length < triggers.length || Array.from(pills).some((p) => !p.hasChildNodes())) {
                renderQuotaPill();
            }
        }
    }

    function findQuotaBuckets(group) {
        const buckets = (group && Array.isArray(group.buckets)) ? group.buckets : [];
        const b5h = buckets.find((b) => b && (b.window === '5h' || /5\s*-?h|five/i.test(String(b.id || b.name || '')))) || null;
        const b7d = buckets.find((b) => b && (b.window === 'weekly' || /week|7d/i.test(String(b.id || b.name || '')))) || null;
        return { b5h, b7d };
    }

    function removeQuotaPillEl() {
        document.querySelectorAll('.agy-model-quota-wrap').forEach((el) => {
            try { el.remove(); } catch (e) {}
        });
    }

    function closeQuotaPopover() {
        quotaPopover.classList.remove('open');
        lastQuotaPopoverAnchorEl = null;
        document.querySelectorAll('.agy-model-quota-wrap').forEach((wrap) => {
            wrap.setAttribute('aria-expanded', 'false');
        });
    }

    function positionQuotaPopover(anchorEl) {
        const anchor = anchorEl || lastQuotaPopoverAnchorEl || document.getElementById('agy-model-quota-wrap') || document.querySelector('.agy-model-quota-wrap');
        if (!anchor || !anchor.isConnected) return;
        const rect = anchor.getBoundingClientRect();
        if (!rect || (rect.width === 0 && rect.height === 0)) return;
        const popW = 316;
        const estH = Math.max(180, quotaPopover.offsetHeight || 220);
        let left = Math.round(rect.left + rect.width / 2 - popW / 2);
        left = Math.max(10, Math.min(window.innerWidth - popW - 10, left));
        const spaceAbove = rect.top - 10;
        let top = spaceAbove >= estH ? Math.round(rect.top - estH - 8) : Math.round(rect.bottom + 8);
        top = Math.max(10, Math.min(window.innerHeight - estH - 10, top));
        quotaPopover.style.left = left + 'px';
        quotaPopover.style.top = top + 'px';
    }

    function mountQuotaPillForTrigger(trigger, isPrimary) {
        if (!trigger || !trigger.parentElement) return null;
        bindQuotaModelLabelObserver(trigger);

        let wrap = quotaPillByTrigger.get(trigger) || null;
        if (!wrap) {
            wrap = document.createElement('button');
            wrap.type = 'button';
            wrap.className = 'agy-model-quota-wrap';
            wrap.setAttribute('aria-expanded', 'false');
            wrap.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                lastActiveQuotaPopoverTrigger = trigger;
                openQuotaPopover(wrap);
            });
            quotaPillByTrigger.set(trigger, wrap);
        }
        if (isPrimary) wrap.id = 'agy-model-quota-wrap';
        else if (wrap.id === 'agy-model-quota-wrap') wrap.removeAttribute('id');

        // Mount inside the nearest horizontal flex row so the pill ALWAYS sits RIGHT NEXT TO
        // THIS composer's model selector on a single line (main chat AND /btw side chat!).
        let mountRef = trigger;
        let host = trigger.parentElement;
        let foundHorizFlex = false;
        for (let depth = 0; depth < 4 && host && host !== document.body; depth++) {
            const cs = window.getComputedStyle(host);
            const disp = cs ? cs.display : '';
            const dir = cs ? cs.flexDirection : '';
            if ((disp === 'flex' || disp === 'inline-flex') && (dir === 'row' || dir === 'row-reverse' || !dir)) {
                foundHorizFlex = true;
                if (cs.flexWrap === 'wrap') {
                    host.style.flexWrap = 'nowrap';
                }
                break;
            }
            if (host.parentElement && host.parentElement !== document.body) {
                mountRef = host;
                host = host.parentElement;
            } else {
                break;
            }
        }
        if (!foundHorizFlex && trigger.parentElement) {
            trigger.parentElement.style.display = 'inline-flex';
            trigger.parentElement.style.flexDirection = 'row';
            trigger.parentElement.style.alignItems = 'center';
            trigger.parentElement.style.flexWrap = 'nowrap';
            trigger.parentElement.style.gap = '4px';
            mountRef = trigger;
        }
        if (mountRef.nextElementSibling !== wrap) {
            mountRef.insertAdjacentElement('afterend', wrap);
        }
        return wrap;
    }

    function ensureQuotaPillMounted() {
        const cfg = getToolkitSettings();
        if (cfg.quotaEnabled === false || window.__agy_quota_available === false) {
            removeQuotaPillEl();
            return [];
        }
        const triggers = getAllVisibleModelTriggers();
        if (!triggers.length) {
            removeQuotaPillEl();
            return [];
        }
        const activeWraps = new Set();
        const pairs = [];
        for (let i = 0; i < triggers.length; i++) {
            const wrap = mountQuotaPillForTrigger(triggers[i], i === 0);
            if (wrap) {
                activeWraps.add(wrap);
                pairs.push({ trigger: triggers[i], wrap });
            }
        }
        // Remove any orphaned pills belonging to closed panes
        document.querySelectorAll('.agy-model-quota-wrap').forEach((el) => {
            if (!activeWraps.has(el)) {
                try { el.remove(); } catch (e) {}
            }
        });
        return pairs;
    }

    function renderSingleQuotaPill(wrap, modelLabel) {
        wrap.classList.toggle('is-loading', isQuotaLoading);
        wrap.setAttribute('aria-expanded', (quotaPopover.classList.contains('open') && lastQuotaPopoverAnchorEl === wrap) ? 'true' : 'false');

        if (!lastQuotaData || !lastQuotaData.available || !Array.isArray(lastQuotaData.groups) || lastQuotaData.groups.length === 0) {
            wrap.title = tk('quotaLoading');
            wrap.innerHTML = `<div class="agy-quota-dual" aria-hidden="true"><div class="agy-quota-line"><span class="agy-quota-tag">5h</span><span class="agy-quota-capsule"><span class="agy-quota-cap-rem"><span class="agy-quota-cap-rem-fill" style="display:block;width:45%;background:rgba(156,163,175,0.45);"></span></span><span class="agy-quota-cap-time"><span class="agy-quota-cap-time-fill" style="display:block;width:60%;opacity:0.4;"></span></span></span><span class="agy-quota-pct" style="opacity:0.6;">…</span></div><div class="agy-quota-line"><span class="agy-quota-tag">1w</span><span class="agy-quota-capsule"><span class="agy-quota-cap-rem"><span class="agy-quota-cap-rem-fill" style="display:block;width:45%;background:rgba(156,163,175,0.45);"></span></span><span class="agy-quota-cap-time"><span class="agy-quota-cap-time-fill" style="display:block;width:60%;opacity:0.4;"></span></span></span><span class="agy-quota-pct" style="opacity:0.6;">…</span></div></div>`;
            return true;
        }

        const nowMs = Date.now();
        const activeGroup = selectActiveQuotaGroup(lastQuotaData.groups, modelLabel);
        if (!activeGroup) return false;

        const toSafeQuotaPct = (bucket) => {
            if (!bucket || bucket.remaining_fraction === null || bucket.remaining_fraction === undefined || bucket.remaining_fraction === '') return null;
            const n = Number(bucket.remaining_fraction);
            if (!Number.isFinite(n)) return null;
            return Math.max(0, Math.min(100, Math.round(n * 100)));
        };
        const { b5h, b7d } = findQuotaBuckets(activeGroup);
        const pct5h = toSafeQuotaPct(b5h);
        const pct7d = toSafeQuotaPct(b7d);
        if (pct5h === null && pct7d === null) return false;

        const color5h = getQuotaRemainColor(pct5h !== null ? pct5h : 100);
        const color7d = getQuotaRemainColor(pct7d !== null ? pct7d : 100);
        const t5h = b5h ? compute5hTimerInfo(b5h, nowMs) : { unstarted: true, ratio: 1, label: '5:00' };
        const t7d = b7d ? computeWindowTimerInfo(b7d, AGY_QUOTA_WEEK_MS, nowMs) : { unstarted: true, ratio: 1 };

        const isRuQuota = String(typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'en').startsWith('ru');
        const parts = [activeGroup.name || tk('quotaTitle')];
        if (pct5h !== null) {
            const sub5h = t5h.unstarted ? tk('quotaFull') : formatResetCountdown(b5h.reset_time, nowMs);
            parts.push(`5h: ${pct5h}% (${sub5h})`);
        }
        if (pct7d !== null) {
            const sub7d = t7d.unstarted ? tk('quotaFull') : formatResetCountdown(b7d.reset_time, nowMs);
            parts.push(`1w: ${pct7d}% (${sub7d})`);
        }
        parts.push(isRuQuota ? 'верхняя полоска = остаток · нижняя индиго = время до сброса' : 'top bar = remaining · bottom indigo = time until reset');
        wrap.title = parts.join(' · ');
        wrap.setAttribute('aria-label', wrap.title);

        const buildDualLine = (tag, pct, color, timerInfo) => {
            if (pct === null) return '';
            const safeW = Math.max(pct > 0 ? 3 : 0, Math.min(100, pct));
            const timePct = timerInfo.unstarted ? 100 : Math.max(2, Math.min(100, Math.round(timerInfo.ratio * 100)));
            const timeOpacity = timerInfo.unstarted ? '0.32' : '0.92';
            return `<div class="agy-quota-line" data-quota-win="${tag}"><span class="agy-quota-tag">${tag}</span><span class="agy-quota-capsule"><span class="agy-quota-cap-rem"><span class="agy-quota-cap-rem-fill" style="display:block;width:${safeW}%;background:${color};"></span></span><span class="agy-quota-cap-time"><span class="agy-quota-cap-time-fill" style="display:block;width:${timePct}%;opacity:${timeOpacity};"></span></span></span><span class="agy-quota-pct">${pct}%</span></div>`;
        };
        wrap.innerHTML = `<div class="agy-quota-dual" aria-hidden="true">${buildDualLine('5h', pct5h, color5h, t5h)}${buildDualLine('1w', pct7d, color7d, t7d)}</div>`;
        return true;
    }

    function renderQuotaPill() {
        const cfg = getToolkitSettings();
        if (cfg.quotaEnabled === false || window.__agy_quota_available === false) {
            removeQuotaPillEl();
            return;
        }
        if (!lastQuotaData || !lastQuotaData.available || !Array.isArray(lastQuotaData.groups) || lastQuotaData.groups.length === 0) {
            if (!isQuotaLoading) {
                removeQuotaPillEl();
                return;
            }
        }
        const pairs = ensureQuotaPillMounted();
        if (!pairs.length) return;
        for (let i = 0; i < pairs.length; i++) {
            const { trigger, wrap } = pairs[i];
            const modelLabel = getModelLabelFromTrigger(trigger);
            const rec = quotaObservedTriggers.get(trigger);
            if (rec) rec.lastLabel = modelLabel;
            const ok = renderSingleQuotaPill(wrap, modelLabel);
            if (!ok) {
                try { wrap.remove(); } catch (e) {}
            }
        }
    }

    function renderQuotaBucketRowHtml(bucket, label, nowMs) {
        if (!bucket || typeof bucket !== 'object') return '';
        const rawFrac = (bucket.remaining_fraction === null || bucket.remaining_fraction === undefined || bucket.remaining_fraction === '')
            ? NaN
            : Number(bucket.remaining_fraction);
        const pct = Number.isFinite(rawFrac) ? Math.max(0, Math.min(100, Math.round(rawFrac * 100))) : 0;
        const pctLabel = Number.isFinite(rawFrac) ? `${pct}%` : '—';
        const color = Number.isFinite(rawFrac) ? getQuotaRemainColor(pct) : 'rgba(156,163,175,0.6)';
        const unstarted = isQuotaResetUnstarted(bucket);
        const isWeekly = bucket.window === 'weekly' || /week|7d/i.test(String(bucket.id || bucket.name || ''));
        const tInfo = computeWindowTimerInfo(bucket, isWeekly ? AGY_QUOTA_WEEK_MS : AGY_QUOTA_FIVE_HOURS_MS, nowMs);
        const timePct = unstarted ? 100 : Math.max(2, Math.min(100, Math.round(tInfo.ratio * 100)));
        const timeOp = unstarted ? '0.38' : '0.92';
        const isRuPop = String(typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'en').startsWith('ru');
        let subLine = '';
        if (unstarted) {
            subLine = tk('quotaFull');
        } else {
            const cd = formatResetCountdown(bucket.reset_time, nowMs);
            const localDt = formatLocalResetTime(bucket.reset_time);
            const resetPart = cd ? tk('quotaReset', { time: cd }) : '';
            subLine = resetPart && localDt ? `${resetPart} · ${localDt}` : (resetPart || localDt);
        }
        return `<div class="agy-quota-row">
            <div class="agy-quota-row-top">
                <span class="agy-quota-row-lbl">${escapeQuotaHtml(label)}</span>
                <span class="agy-quota-row-val" style="color:${color};">${pctLabel}</span>
            </div>
            <div class="agy-quota-bar-capsule" title="${escapeQuotaHtml(isRuPop ? 'Сверху: остаток лимита · Снизу индиго: время до сброса' : 'Top: remaining quota · Bottom indigo: time until reset')}">
                <div class="agy-quota-bar-rem"><div class="agy-quota-bar-fill" style="width:${Number.isFinite(rawFrac) ? Math.max(pct > 0 ? 2 : 0, Math.min(100, pct)) : 0}%;background:${color};"></div></div>
                <div class="agy-quota-bar-time"><div class="agy-quota-bar-time-fill" style="width:${timePct}%;opacity:${timeOp};"></div></div>
            </div>
            <div class="agy-quota-row-sub">${escapeQuotaHtml(subLine)}</div>
        </div>`;
    }

    function renderQuotaPopover() {
        if (!quotaPopover.classList.contains('open')) return;
        const refreshIconSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>';
        const headHtml = `<div class="agy-quota-pop-head">
            <span class="agy-quota-pop-title">${escapeQuotaHtml(tk('quotaTitle'))}</span>
            <span class="agy-quota-pop-actions">
                <button type="button" class="agy-quota-pop-refresh${isQuotaLoading ? ' spinning' : ''}" id="agy-quota-refresh-btn" title="${escapeQuotaHtml(tk('quotaRefresh'))}" aria-label="${escapeQuotaHtml(tk('quotaRefresh'))}">${refreshIconSvg}</button>
                <span class="agy-ctx-pop-close" id="agy-quota-pop-close">✕</span>
            </span>
        </div>`;

        if (!lastQuotaData || !lastQuotaData.available || !Array.isArray(lastQuotaData.groups) || lastQuotaData.groups.length === 0) {
            const msg = isQuotaLoading ? tk('quotaLoading') : tk('quotaUnavailable');
            quotaPopover.innerHTML = `${headHtml}<div class="agy-quota-row-sub">${escapeQuotaHtml(msg)}</div>`;
            requestAnimationFrame(() => positionQuotaPopover());
            return;
        }

        const nowMs = Date.now();
        const activeGroup = selectActiveQuotaGroup(lastQuotaData.groups, getActiveModelLabelFromDom(lastActiveQuotaPopoverTrigger));
        const showMultiHighlight = lastQuotaData.groups.length > 1;

        const groupsHtml = lastQuotaData.groups.map((g) => {
            const isAct = showMultiHighlight && activeGroup && g.name === activeGroup.name;
            const { b5h, b7d } = findQuotaBuckets(g);
            const rawDesc = String(g.description || '').replace(/^Models within this group:\s*/i, '').trim();
            const descHtml = rawDesc ? `<span class="agy-quota-group-models" title="${escapeQuotaHtml(rawDesc)}">${escapeQuotaHtml(rawDesc)}</span>` : '';
            const rowsHtml = [
                b5h ? renderQuotaBucketRowHtml(b5h, tk('quota5h'), nowMs) : '',
                b7d ? renderQuotaBucketRowHtml(b7d, tk('quota7d'), nowMs) : ''
            ].join('');
            return `<div class="agy-quota-group${isAct ? ' is-active' : ''}">
                <div class="agy-quota-group-head"><span>${escapeQuotaHtml(g.name || '')}</span>${descHtml}</div>
                ${rowsHtml}
            </div>`;
        }).join('');

        const updatedAgo = formatQuotaUpdatedAgo(lastQuotaData.updatedAt, nowMs);
        const footLeft = updatedAgo ? tk('quotaUpdated', { time: updatedAgo }) : '';
        const footRight = lastQuotaData.stale && lastQuotaData.lastError ? `⚠ ${String(lastQuotaData.lastError).slice(0, 32)}` : '';
        const footHtml = (footLeft || footRight)
            ? `<div class="agy-quota-pop-foot"><span>${escapeQuotaHtml(footLeft)}</span><span>${escapeQuotaHtml(footRight)}</span></div>`
            : '';

        quotaPopover.innerHTML = `${headHtml}${groupsHtml}${footHtml}`;
        requestAnimationFrame(() => positionQuotaPopover(lastQuotaPopoverAnchorEl));
    }

    function openQuotaPopover(anchorEl) {
        ctxPopover.classList.remove('open');
        closePromptDrawer();
        commitInlinePopover(false);
        const wrap = anchorEl || document.getElementById('agy-model-quota-wrap') || document.querySelector('.agy-model-quota-wrap');
        if (quotaPopover.classList.contains('open') && (!wrap || lastQuotaPopoverAnchorEl === wrap)) {
            closeQuotaPopover();
            return;
        }
        lastQuotaPopoverAnchorEl = wrap || null;
        quotaPopover.classList.add('open');
        document.querySelectorAll('.agy-model-quota-wrap').forEach((el) => {
            el.setAttribute('aria-expanded', el === wrap ? 'true' : 'false');
        });
        renderQuotaPopover();
        positionQuotaPopover(wrap);
        ensureNativePortalBridge().catch(() => {});
        syncNativePortalOverlay();
        if (!lastQuotaData || (Date.now() - Number(lastQuotaData.updatedAt || 0)) > 60000) {
            void pollQuotaUsage(false);
        }
    }

    quotaPopover.addEventListener('click', (e) => {
        const refBtn = e.target && e.target.closest ? e.target.closest('#agy-quota-refresh-btn') : null;
        if (refBtn) {
            e.preventDefault();
            e.stopPropagation();
            void pollQuotaUsage(true);
            return;
        }
        const closeBtn = e.target && e.target.closest ? e.target.closest('#agy-quota-pop-close') : null;
        if (closeBtn) {
            e.preventDefault();
            e.stopPropagation();
            closeQuotaPopover();
        }
    });

    async function pollQuotaUsage(force = false) {
        const cfg = getToolkitSettings();
        if (!force && cfg.quotaEnabled === false) {
            removeQuotaPillEl();
            return null;
        }
        if (quotaPollPromise && !force) return quotaPollPromise;
        isQuotaLoading = true;
        renderQuotaPill();
        renderQuotaPopover();

        const reqPromise = (async () => {
            try {
                const url = force
                    ? 'http://127.0.0.1:39228/quota-usage?force=1&cb=' + Date.now()
                    : 'http://127.0.0.1:39228/quota-usage?cb=' + Date.now();
                const resp = await fetch(url, { cache: 'no-store' });
                if (!resp.ok) throw new Error('HTTP ' + resp.status);
                const data = await resp.json();
                if (typeof data.agyFound === 'boolean') {
                    window.__agy_quota_available = data.agyFound;
                    if (typeof window.__agy_render_toolkit_controls === 'function') {
                        try { window.__agy_render_toolkit_controls(); } catch (e) {}
                    }
                }
                lastQuotaData = data;
                return data;
            } catch (e) {
                return null;
            } finally {
                isQuotaLoading = false;
                renderQuotaPill();
                renderQuotaPopover();
            }
        })();

        quotaPollPromise = reqPromise;
        try {
            return await reqPromise;
        } finally {
            if (quotaPollPromise === reqPromise) quotaPollPromise = null;
        }
    }

    function scheduleQuotaDebounceRefresh(delayMs = QUOTA_DEBOUNCE_MS) {
        if (quotaDebounceTimer) clearTimeout(quotaDebounceTimer);
        quotaDebounceTimer = setTimeout(() => {
            quotaDebounceTimer = null;
            if (!document.hidden && getToolkitSettings().quotaEnabled !== false) {
                void pollQuotaUsage(false);
            }
        }, delayMs);
    }

    function maybeScheduleQuotaOnContextGrowth(data) {
        if (!data || !data.available || !data.convId) return;
        const used = Number(data.contextUsed || 0);
        const prev = lastQuotaCtxUsedByConv.get(data.convId);
        lastQuotaCtxUsedByConv.set(data.convId, used);
        if (typeof prev === 'number' && used > prev) {
            scheduleQuotaDebounceRefresh(QUOTA_DEBOUNCE_MS);
        }
    }

    // Native Smart Compact state right inside "Chat Memory" (#agy-ctx-popover) — calm, self-explaining UX, zero browser tab!
    let ctxSmartMode = false;
    let ctxChronicleMode = false;
    let ctxLangMode = false;
    let ctxLangPayload = null;
    let ctxChrLoading = false;
    let ctxChrSyncing = false;
    let ctxChrError = '';
    let ctxChrMsg = '';
    let ctxChrData = null;
    let ctxChrPlane = 'plane1'; // 'plane1' | 'plane2' | 'plane3' | 'archive'
    let ctxChrLastConvId = '';
    let ctxChrBrowseProjectKey = '';
    let ctxChrAddOpen = false;
    let ctxChrExpandedIds = new Set();
    let ctxChrSelectedId = '';
    let ctxChrSettingsOpen = false;
    let ctxChrAssignOpen = false;
    let ctxChrMergeOpen = false;
    let ctxChrMergePreview = null;
    let ctxChrMergeBusy = false;
    let ctxChrMergeResolutions = Object.create(null);
    let ctxChrProvBusy = false;
    let ctxChrPolicyBusy = false;
    let ctxChrHighlightId = '';
    let ctxChrWizardOpen = false;
    let ctxChrHsPeriod = 'all';
    let ctxChrHsMode = 'merge';
    let ctxChrHsModel = '';
    let ctxChrHsConnId = '';
    let ctxChrHsEnrichMedia = false;
    let ctxChrHsScan = null;
    let ctxChrHsScanning = false;
    let ctxChrHsState = null;
    let ctxChrHsPollTimer = null;
    let ctxChrHsReviewTab = 'new';
    let ctxChrHsDecisions = Object.create(null);
    let ctxChrHsEditId = '';
    let ctxChrLastSeenHookTs = 0;
    let ctxChrPulseTimer = null;
    let ctxChrWatcherPollTimer = null;
    const AGY_CHR_PEN_SVG = '<svg class="cm-dossier-svg" width="15.5" height="15.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M12.5 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6.5"/><line x1="8" y1="9" x2="11" y2="9"/><line x1="8" y1="13" x2="10" y2="13"/><path class="cm-nib" d="M18.375 2.625a2.121 2.121 0 1 1 3 3L12.5 14.5l-4 1 1-4Z"/></svg>';
    const AGY_CHR_FOLDER_SVG = '<svg width="11.5" height="11.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>';
    let ctxChrAddKind = 'topic';
    let ctxChrEditId = '';
    let ctxSmartShortRelay = false;
    let ctxSmartLoadStartedAt = 0;
    let ctxSmartLoadTimer = null;
    let ctxSmartBgReopen = false;
    let ctxSmartUserCancelled = false;
    let ctxChrPreviewOpen = false;
    let ctxChrPreviewTab = 'current'; // 'current' | 'last'
    let ctxChrPreviewRaw = false;
    let ctxChrPreviewQuery = '';
    let ctxChrPreviewData = null;
    let ctxChrPreviewLoading = false;
    let ctxChrArchiveQuery = '';
    let ctxChrArchiveShowAll = false;
    let ctxSmartLoading = false;
    let ctxSmartError = '';
    let ctxSmartConvId = '';
    let ctxSmartPlan = null;
    let ctxSmartCompiled = null;
    let ctxSmartUsage = null;
    let ctxSmartUsageOpen = false;
    let ctxSmartModelMenuOpen = false;
    let ctxSmartFullSession = false;
    let ctxSmartShowRaw = false;
    let ctxSmartMediaOpen = false;
    let ctxSmartAddNoteOpen = false;
    let ctxSmartNewNoteMode = 'keep';
    let ctxSmartStatusMsg = '';
    let ctxSmartSavedDraft = (() => { try { return sessionStorage.getItem('agy_sc_saved_draft') || ''; } catch (e) { return ''; } })();
    let ctxSmartPendingCompactTxt = '';
    let ctxSmartPendingDraftPreview = '';
    let ctxSmartPendingDraftLen = 0;
    let ctxSmartExpandedIds = new Set();
    let ctxSmartEditSnapshots = new Map();
    let ctxSmartOverrides = { modes: {}, editedTitles: {}, editedDetails: {}, deletedIds: [], customNotes: [] };
    const ctxSmartPlanCache = new Map(); // key -> { plan, compiled, ctxUsed, modelPref }
    let lastCtxAnchorEl = null;

    function resetSmartCompactOverrides() {
        ctxSmartOverrides = { modes: {}, editedTitles: {}, editedDetails: {}, deletedIds: [], customNotes: [] };
        ctxSmartExpandedIds.clear();
        ctxSmartEditSnapshots.clear();
    }

    function findActiveComposerEl() {
        try {
            const splitInfo = getSplitLayoutInfo();
            const isHoriz = splitInfo.isSplit && splitInfo.orientation === 'horizontal';
            const candidates = Array.from(document.querySelectorAll('textarea, [contenteditable="true"][role="textbox"], [contenteditable="true"]'))
                .filter((el) => {
                    if (!el || el.closest('#agy-ctx-popover, #antigravity-topbar-controls, #agy-search-modal, #agy-bm-popover')) return false;
                    const r = el.getBoundingClientRect();
                    return r.width > 120 && r.height >= 18 && (isHoriz ? r.bottom > 100 : r.bottom > window.innerHeight * 0.45);
                })
                .sort((a, b) => (isHoriz
                    ? (a.getBoundingClientRect().top - b.getBoundingClientRect().top)
                    : (a.getBoundingClientRect().left - b.getBoundingClientRect().left)));
            if (!candidates.length) return null;
            if (candidates.length >= 2) {
                return isViewingBtwBranch() ? candidates[candidates.length - 1] : candidates[0];
            }
            return candidates[0];
        } catch (e) {
            return null;
        }
    }

    function getActiveComposerText() {
        try {
            const box = findActiveComposerEl();
            if (!box) return '';
            const raw = (box.tagName === 'TEXTAREA' || box.tagName === 'INPUT')
                ? String(box.value || '')
                : String(box.innerText || box.textContent || '');
            return raw.replace(/\u200B/g, '').trim();
        } catch (e) {
            return '';
        }
    }

    function formatAgySlashCompactPaste(text) {
        const raw = String(text || '').trim();
        if (!raw) return '[/compact](slashCommand;compact) ';
        if (/^\[\/compact\]\(slashCommand;compact\)/i.test(raw)) return raw;
        if (/^\/compact\b/i.test(raw)) {
            return raw.replace(/^\/compact[ \t]*/i, '[/compact](slashCommand;compact) ');
        }
        return '[/compact](slashCommand;compact) \n' + raw;
    }

    function insertTextIntoActiveComposer(text, opts = {}) {
        try {
            const box = findActiveComposerEl();
            if (!box) return false;
            const rawText = String(text || '');
            const isSlashCompact = opts.raw !== true && (opts.asSlashCompact === true || /^\/compact(?:\s|$)/i.test(rawText.trim()));
            // Always guarantee a real space right after `/compact` so editors never fuse `/compact\nContext`
            const safePlainText = rawText.replace(/^\/compact\r?\n(?! )/i, '/compact \n');
            // AntiGravity 2.0's Lexical composer only executes `/compact` when the message contains a native
            // `SlashCommandScopeItem` pill (not plain `/compact` text). Its built-in clipboard paste handler
            // converts `[/compact](slashCommand;compact)` into a genuine `SlashCommandType.SYSTEM` pill!
            const lexicalPasteText = isSlashCompact ? formatAgySlashCompactPaste(safePlainText) : safePlainText;
            box.focus();
            if (box.tagName === 'TEXTAREA' || box.tagName === 'INPUT') {
                const proto = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value');
                if (proto && proto.set) proto.set.call(box, safePlainText);
                else box.value = safePlainText;
                box.dispatchEvent(new Event('input', { bubbles: true }));
                return true;
            }
            const clearComposerBeforePaste = () => {
                const cur = String(box.innerText || box.textContent || '').replace(/\u200B/g, '').trim();
                if (!cur) return;
                let deleted = false;
                try {
                    const sel = window.getSelection();
                    const range = document.createRange();
                    range.selectNodeContents(box);
                    sel.removeAllRanges();
                    sel.addRange(range);
                    if (document.execCommand) {
                        document.execCommand('selectAll', false);
                        deleted = Boolean(document.execCommand('delete', false));
                    }
                } catch (e) {}
                if (!deleted) {
                    try {
                        const isMac = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || '');
                        box.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', ctrlKey: !isMac, metaKey: isMac, bubbles: true, cancelable: true }));
                        box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', code: 'Backspace', bubbles: true, cancelable: true }));
                    } catch (e) {}
                }
            };
            clearComposerBeforePaste();
            try {
                const sel = window.getSelection();
                const range = document.createRange();
                range.selectNodeContents(box);
                sel.removeAllRanges();
                sel.addRange(range);
            } catch (e) {}
            // 1) Native synthetic paste triggers AntiGravity's built-in Lexical clipboard handler,
            // converting `[/compact](slashCommand;compact)` into a real native `/compact` command pill
            // while preserving all `\n` linebreaks cleanly!
            if (typeof DataTransfer !== 'undefined' && typeof ClipboardEvent !== 'undefined') {
                try {
                    const dt = new DataTransfer();
                    dt.setData('text/plain', lexicalPasteText);
                    const pasteEv = new ClipboardEvent('paste', {
                        bubbles: true,
                        cancelable: true,
                        clipboardData: dt,
                    });
                    box.dispatchEvent(pasteEv);
                    if (pasteEv.defaultPrevented) {
                        // Self-verification guard: if a future AntiGravity version ever stops parsing
                        // `[/compact](slashCommand;compact)`, clean up the raw token so the user never sends it!
                        if (isSlashCompact) {
                            setTimeout(() => {
                                try {
                                    const txtNow = String(box.innerText || box.textContent || '');
                                    if (txtNow.includes('(slashCommand;compact)')) {
                                        clearComposerBeforePaste();
                                        const dt2 = new DataTransfer();
                                        dt2.setData('text/plain', safePlainText);
                                        box.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt2 }));
                                    }
                                } catch (err) {}
                            }, 60);
                        }
                        return true;
                    }
                } catch (err) {}
            }
            // 2) Line-by-line execCommand fallback (plain text only — never dump raw scope-item syntax)
            if (document.execCommand) {
                const lines = safePlainText.split(/\r?\n/);
                if (lines.length === 1) {
                    if (document.execCommand('insertText', false, lines[0])) return true;
                } else {
                    let anyOk = false;
                    for (let i = 0; i < lines.length; i++) {
                        if (i > 0) document.execCommand('insertLineBreak', false);
                        if (lines[i] && document.execCommand('insertText', false, lines[i])) anyOk = true;
                    }
                    if (anyOk) return true;
                }
            }
            box.innerText = safePlainText;
            box.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: safePlainText }));
            return true;
        } catch (e) {
            return false;
        }
    }

    function setSmartMiniBarBusy(isBusy) {
        try {
            const mini = document.getElementById('agy-ctx-mini-bar');
            if (!mini) return;
            mini.style.boxShadow = isBusy ? '0 0 0 1.5px rgba(251, 191, 36, 0.72)' : '';
            const lbl = mini.querySelector('.agy-ctx-mini-pct');
            if (lbl) {
                if (isBusy) {
                    if (!lbl.dataset.prevTxt) lbl.dataset.prevTxt = lbl.textContent || '';
                    if (!lbl.textContent.includes('⏳')) lbl.textContent = '⏳ ' + (lbl.dataset.prevTxt || lbl.textContent);
                } else if (lbl.dataset.prevTxt) {
                    lbl.textContent = lbl.dataset.prevTxt;
                    delete lbl.dataset.prevTxt;
                }
            }
        } catch (e) {}
    }

    function computeSmartLoadStage(elapsedSec, ru) {
        if (elapsedSec < 3) return { pct: Math.min(24, 10 + elapsedSec * 5), text: ru ? 'Читаю активное окно и чекпоинты…' : 'Reading active window & checkpoints…' };
        if (elapsedSec < 8) return { pct: Math.min(48, 24 + (elapsedSec - 3) * 5), text: ru ? 'Проверяю и описываю свежие файлы…' : 'Checking & summarizing recent media…' };
        if (elapsedSec < 18) return { pct: Math.min(78, 48 + (elapsedSec - 8) * 3), text: ru ? 'ИИ выделяет главные тезисы и решения…' : 'AI is extracting key points & decisions…' };
        if (elapsedSec < 35) return { pct: Math.min(92, 78 + Math.floor((elapsedSec - 18) * 0.8)), text: ru ? 'Чат большой — завершаю разбор…' : 'Large chat — finalizing breakdown…' };
        return { pct: 95, text: ru ? 'Жду ответ модели (сложный контекст)…' : 'Waiting for model response (heavy context)…' };
    }

    function stopSmartLoadTicker() {
        if (ctxSmartLoadTimer) {
            clearInterval(ctxSmartLoadTimer);
            ctxSmartLoadTimer = null;
        }
        setSmartMiniBarBusy(false);
    }

    function startSmartLoadTicker() {
        stopSmartLoadTicker();
        ctxSmartLoadStartedAt = Date.now();
        setSmartMiniBarBusy(true);
        ctxSmartLoadTimer = setInterval(() => {
            if (!ctxSmartLoading) { stopSmartLoadTicker(); return; }
            const elSec = Math.max(0, Math.floor((Date.now() - ctxSmartLoadStartedAt) / 1000));
            const st = computeSmartLoadStage(elSec, isRuLocale());
            const fillEl = ctxPopover.querySelector('#agy-sc-prog-fill');
            const pctEl = ctxPopover.querySelector('#agy-sc-prog-pct');
            const stgEl = ctxPopover.querySelector('#agy-sc-prog-stage');
            const timEl = ctxPopover.querySelector('#agy-sc-prog-time');
            if (fillEl) fillEl.style.width = st.pct + '%';
            if (pctEl) pctEl.textContent = st.pct + '%';
            if (stgEl) stgEl.textContent = st.text;
            if (timEl) timEl.textContent = isRuLocale() ? `Прошло: ${elSec} сек` : `Elapsed: ${elSec}s`;
        }, 450);
    }

    async function loadSmartCompactPlan(forceRefresh = false) {
        if (ctxSmartLoading && !forceRefresh) {
            renderContextPopover();
            return;
        }
        const convId = getActiveConversationId();
        if (!convId) {
            ctxSmartError = isRuLocale() ? 'Откройте любой чат, чтобы разобрать его перед сжатием.' : 'Open a conversation first.';
            renderContextPopover();
            return;
        }
        const langCode = isRuLocale() ? 'ru' : 'en';
        const scopeKey = ctxSmartFullSession ? 'archive' : 'active';
        const cacheKey = `${convId}::${scopeKey}::${langCode}`;
        const curCtxUsed = Number((lastContextData && lastContextData.convId === convId ? lastContextData.contextUsed : 0) || 0);
        const curModelPref = String(ctxSmartUsage?.configuredModel || 'auto');

        // Instant in-memory hit when active chat tokens & chosen model haven't changed (0ms, 0 network calls)
        if (!forceRefresh) {
            const mem = ctxSmartPlanCache.get(cacheKey);
            if (mem && mem.plan && mem.plan.usedLlm && mem.ctxUsed === curCtxUsed && mem.modelPref === curModelPref) {
                ctxSmartConvId = convId;
                ctxSmartPlan = { ...mem.plan, cached: true, requestsMade: 0 };
                ctxSmartCompiled = mem.compiled;
                ctxSmartError = '';
                ctxSmartLoading = false;
                ctxSmartBgReopen = false;
                stopSmartLoadTicker();
                resetSmartCompactOverrides();
                renderContextPopover();
                return;
            }
        }

        ctxSmartConvId = convId;
        ctxSmartLoading = true;
        ctxSmartUserCancelled = false;
        ctxSmartBgReopen = false;
        ctxSmartError = '';
        ctxSmartStatusMsg = '';
        ctxSmartMediaOpen = false;
        ctxSmartAddNoteOpen = false;
        ctxSmartModelMenuOpen = false;
        startSmartLoadTicker();
        renderContextPopover();
        try {
            const resp = await fetch('http://127.0.0.1:39228/api/compact/plan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    convId,
                    lang: langCode,
                    fullSession: ctxSmartFullSession,
                    // Server checks persistent SQLite cache first unless user explicitly asked to refresh!
                    forceRefresh: Boolean(forceRefresh),
                    // Invisible parallel auto-recognition of any new screenshots/PDFs/audio (cached by SHA-256 forever!)
                    autoDescribeMedia: true,
                    useDecisionTriage: false
                })
            });
            const data = await resp.json();
            if (!resp.ok || !data.ok) {
                throw new Error(data?.error || ('HTTP ' + resp.status));
            }
            ctxSmartPlan = data;
            if (data.usageReport) ctxSmartUsage = data.usageReport;
            ctxSmartCompiled = {
                stats: data.stats,
                compactPrompt: data.compactPrompt,
                agyCompactPrompt: data.agyCompactPrompt,
                handoffMarkdown: data.handoffMarkdown,
                mcpRelayPrompt: data.mcpRelayPrompt,
                handoffDraft: data.handoffDraft
            };
            if (data.usedLlm) {
                ctxSmartPlanCache.set(cacheKey, {
                    plan: data,
                    compiled: ctxSmartCompiled,
                    ctxUsed: curCtxUsed,
                    modelPref: String(data.configuredModel || curModelPref || 'auto'),
                });
            }
            resetSmartCompactOverrides();
        } catch (err) {
            ctxSmartError = String(err && err.message ? err.message : err);
        } finally {
            ctxSmartLoading = false;
            stopSmartLoadTicker();
            if (ctxSmartBgReopen && !ctxSmartUserCancelled) {
                ctxSmartBgReopen = false;
                ctxLangMode = false;
                ctxChronicleMode = false;
                ctxSmartMode = true;
                ctxPopover.classList.remove('is-lang-menu');
                ctxPopover.classList.add('open', 'is-smart-compact');
                positionDropdownUnderAnchor(ctxPopover, lastCtxAnchorEl, Math.min(560, window.innerWidth - 24));
                syncNativePortalOverlay();
            }
            renderContextPopover();
        }
    }

    let scCompileTimer = null;
    function scheduleSmartCompactCompile() {
        if (!ctxSmartPlan) return;
        if (scCompileTimer) clearTimeout(scCompileTimer);
        scCompileTimer = setTimeout(async () => {
            scCompileTimer = null;
            try {
                const r = await fetch('http://127.0.0.1:39228/api/compact/compile', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ plan: ctxSmartPlan, overrides: ctxSmartOverrides })
                });
                const d = await r.json();
                if (d && d.ok) {
                    ctxSmartCompiled = d;
                    const rawEl = ctxPopover.querySelector('#agy-sc-raw-pre');
                    if (rawEl) rawEl.textContent = d.compactPrompt || '';
                    updateSmartCompactHeaderNumbers();
                }
            } catch (e) {}
        }, 140);
    }

    function isRuLocale() {
        try { return String(typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'en').startsWith('ru'); }
        catch (e) { return false; }
    }

    function pluralRuWord(n, one, few, many) {
        const a = Math.abs(Number(n) || 0);
        const m10 = a % 10, m100 = a % 100;
        if (m10 === 1 && m100 !== 11) return one;
        if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
        return many;
    }

    function friendlyMediaLabel(m, idx, ru) {
        const name = String(m.fileName || '');
        const isGeneric = /^(?:uploaded_)?media_[\d_]+_[a-f0-9]+\./i.test(name) || /^final_step_\d+\./i.test(name);
        let timeStr = '';
        if (m.mtimeMs > 0) {
            try {
                const d = new Date(m.mtimeMs);
                const hh = String(d.getHours()).padStart(2, '0');
                const mm = String(d.getMinutes()).padStart(2, '0');
                const dd = String(d.getDate()).padStart(2, '0');
                const mo = String(d.getMonth() + 1).padStart(2, '0');
                timeStr = `${dd}.${mo} ${hh}:${mm}`;
            } catch (e) {}
        }
        if (!isGeneric) return timeStr ? `${name} · ${timeStr}` : name;
        const base = m.kind === 'audio'
            ? (ru ? `Голосовое #${idx + 1}` : `Audio #${idx + 1}`)
            : m.kind === 'pdf'
                ? (ru ? `PDF-файл #${idx + 1}` : `PDF #${idx + 1}`)
                : (ru ? `Скриншот #${idx + 1}` : `Screenshot #${idx + 1}`);
        return timeStr ? `${base} · ${timeStr}` : base;
    }

    function formatFallbackReason(plan, ru) {
        const err = String(plan?.providerError || '');
        const detail = String(plan?.providerErrorDetail || '').trim();
        const mode = String(plan?.providerMode || 'off');
        if (mode === 'off' || err === 'provider_off') {
            return ru
                ? 'Умный разбор выключен — подключите модель во вкладке «Модели».'
                : 'AI thesis extraction is off — connect a model in the Models tab.';
        }
        if (err === 'no_api_key' || err === 'missing_anthropic_key' || err === 'missing_openai_base_url' || err === 'missing_openrouter_key') {
            return ru
                ? 'Модель ИИ не настроена — подключите ключ или URL во вкладке «Модели».'
                : 'AI model not configured — add your key or URL in the Models tab.';
        }
        if (/\b503\b|high demand|overloaded/i.test(detail + ' ' + err)) {
            return ru
                ? 'Серверы провайдера временно перегружены (HTTP 503). Повторите через минуту или выберите другое подключение во вкладке «Модели».'
                : 'Provider servers are temporarily overloaded (HTTP 503). Retry in a minute or switch connection in Models.';
        }
        if (detail) {
            return ru
                ? `Модель ИИ не ответила (${detail}). Нажмите «Повторить» или смените провайдер во вкладке «Модели».`
                : `AI unavailable (${detail}). Click Retry or switch provider in Models.`;
        }
        if (/429|rate_limit|quota/i.test(err)) {
            return ru
                ? 'Достигнут лимит выбранной модели — подробности во вкладке «Модели».'
                : 'Selected model quota reached — see details in the Models tab.';
        }
        if (/timeout/i.test(err)) {
            return ru
                ? 'Модель отвечала слишком долго. Нажмите «Повторить» или смените модель.'
                : 'Model timed out. Click Retry or switch model.';
        }
        return ru
            ? `Модель ИИ временно не ответила (${err || 'ошибка'}).`
            : `AI briefly unavailable (${err || 'error'}).`;
    }

    async function refreshCrossmemUsage() {
        try {
            const r = await fetch('http://127.0.0.1:39228/api/crossmem/usage?cb=' + Date.now(), { cache: 'no-store' });
            const d = await r.json();
            if (d && d.ok) {
                ctxSmartUsage = d;
                const ae = document.activeElement;
                const editing = ae && ctxPopover.contains(ae) && /^(SELECT|INPUT|TEXTAREA)$/i.test(ae.tagName);
                if (ctxPopover.classList.contains('open') && ctxSmartMode && !editing && !ctxSmartModelMenuOpen) {
                    renderSmartCompactInsidePopover();
                }
            }
        } catch (e) {}
    }

    function renderLangMenuInsidePopover() {
        const payload = ctxLangPayload;
        if (!payload) return;
        ctxPopover.classList.remove('is-smart-compact');
        ctxPopover.classList.add('is-lang-menu');
        positionDropdownUnderAnchor(ctxPopover, payload.anchorEl || lastCtxAnchorEl, 244);
        ctxPopover.replaceChildren();
        const titleEl = document.createElement('div');
        titleEl.className = 'agy-lang-drop-title';
        titleEl.textContent = payload.title || 'Interface Language';
        ctxPopover.appendChild(titleEl);
        (payload.locales || []).forEach((loc) => {
            const isSel = loc.code === payload.active;
            const isOs = (loc.code === payload.detectedOs && loc.code !== 'en');
            const opt = document.createElement('button');
            opt.type = 'button';
            opt.className = 'agy-lang-option' + (isSel ? ' selected' : '');
            const left = document.createElement('span');
            left.className = 'agy-lang-opt-left';
            const tag = document.createElement('span');
            tag.className = 'agy-lang-code-tag';
            tag.textContent = loc.short;
            const name = document.createElement('span');
            name.textContent = loc.native;
            left.append(tag, name);
            if (isOs) {
                const badge = document.createElement('span');
                badge.className = 'agy-lang-os-badge';
                badge.textContent = payload.autoOsLabel || 'OS';
                left.append(badge);
            }
            const chk = document.createElement('span');
            chk.className = 'agy-lang-check';
            chk.textContent = isSel ? '✓' : '';
            opt.append(left, chk);
            opt.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxLangMode = false;
                ctxPopover.classList.remove('open', 'is-lang-menu');
                syncNativePortalOverlay();
                if (typeof payload.onSelect === 'function') payload.onSelect(loc.code);
            });
            ctxPopover.appendChild(opt);
        });
    }

    function getScItemMode(it) {
        return ctxSmartOverrides.modes[it.id] || it.recommendedMode || 'brief';
    }

    function updateSmartCompactHeaderNumbers() {
        if (!ctxSmartPlan) return;
        let keepO = 0, briefO = 0, dropO = 0, afterEst = 0;
        let keepCnt = 0, briefCnt = 0, dropCnt = 0;
        const theses = (ctxSmartPlan.theses || []).filter((t) => !ctxSmartOverrides.deletedIds.includes(t.id));
        const media = (ctxSmartPlan.mediaItems || []).filter((m) => !ctxSmartOverrides.deletedIds.includes(m.id));
        for (const it of [...theses, ...media]) {
            const o = Number(it.origTokens || 0);
            const m = getScItemMode(it);
            if (m === 'keep') { keepO += o; afterEst += Number(it.keepTokens || Math.min(o, Math.max(40, Math.round(o * 0.45)))); keepCnt++; }
            else if (m === 'brief') { briefO += o; afterEst += Number(it.briefTokens || 45); briefCnt++; }
            else { dropO += o; dropCnt++; }
        }
        for (const cn of ctxSmartOverrides.customNotes) {
            afterEst += Math.max(8, Math.ceil(String(cn.text || '').length / 3.6));
            if (cn.mode === 'keep') keepCnt++; else briefCnt++;
        }
        const totalO = ctxSmartCompiled?.stats?.totalOrigTokens || Math.max(keepO + briefO + dropO, Number(ctxSmartPlan.window?.totalOrigTokens || 0));
        const finalAfter = ctxSmartCompiled?.stats?.afterTokens ?? Math.min(totalO, afterEst);
        const pct = totalO > 0 ? Math.min(finalAfter > 0 ? 99 : 100, Math.round((Math.max(0, totalO - finalAfter) / totalO) * 100)) : 0;
        const barSum = Math.max(1, keepO + briefO + dropO);

        const elBefore = ctxPopover.querySelector('#agy-sc-tok-before');
        const elAfter = ctxPopover.querySelector('#agy-sc-tok-after');
        const elPct = ctxPopover.querySelector('#agy-sc-tok-pct');
        const bKeep = ctxPopover.querySelector('#agy-sc-bkeep');
        const bBrief = ctxPopover.querySelector('#agy-sc-bbrief');
        const bDrop = ctxPopover.querySelector('#agy-sc-bdrop');
        const cKeep = ctxPopover.querySelector('#agy-sc-cnt-keep');
        const cBrief = ctxPopover.querySelector('#agy-sc-cnt-brief');
        const cDrop = ctxPopover.querySelector('#agy-sc-cnt-drop');
        if (elBefore) elBefore.textContent = formatCompactTokens(totalO);
        if (elAfter) elAfter.textContent = formatCompactTokens(finalAfter);
        if (elPct) elPct.textContent = `−${pct}%`;
        if (bKeep) bKeep.style.width = ((keepO / barSum) * 100) + '%';
        if (bBrief) bBrief.style.width = ((briefO / barSum) * 100) + '%';
        if (bDrop) bDrop.style.width = ((dropO / barSum) * 100) + '%';
        if (cKeep) cKeep.textContent = String(keepCnt);
        if (cBrief) cBrief.textContent = String(briefCnt);
        if (cDrop) cDrop.textContent = String(dropCnt);
    }

    function renderSmartCompactInsidePopover() {
        const ru = isRuLocale();
        const prevScrollEl = ctxPopover.querySelector('.agy-sc-scroll');
        const prevScrollTop = prevScrollEl ? prevScrollEl.scrollTop : 0;

        ctxPopover.classList.add('is-smart-compact');
        positionDropdownUnderAnchor(ctxPopover, lastCtxAnchorEl, Math.min(560, window.innerWidth - 24));
        ctxPopover.replaceChildren();

        const mk = (tag, cls, txt) => {
            const n = document.createElement(tag);
            if (cls) n.className = cls;
            if (txt !== undefined) n.textContent = txt;
            return n;
        };

        const TAG_LABEL = ru
            ? { active: 'В работе', rule: 'Правило', decision: 'Решение', todo: 'Задача', done: 'Готово', dead_end: 'Тупик', note: 'Своя заметка' }
            : { active: 'Active', rule: 'Rule', decision: 'Decision', todo: 'Task', done: 'Done', dead_end: 'Dead end', note: 'Your note' };

        // 1. Clean Header
        const head = mk('div', 'agy-ctx-pop-head');
        head.style.flexShrink = '0';
        const hLeft = mk('span', 'agy-ctx-head-left');
        const backBtn = mk('button', 'agy-sc-back', '←');
        backBtn.type = 'button';
        backBtn.title = ru ? 'Назад к обзору памяти' : 'Back to Memory X-Ray';
        backBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            ctxSmartMode = false;
            ctxPopover.classList.remove('is-smart-compact');
            positionDropdownUnderAnchor(ctxPopover, lastCtxAnchorEl, 350);
            renderContextPopover();
        });
        const scBetaPill = mk('span', 'agy-sc-cache-tag', 'BETA');
        scBetaPill.style.cssText = 'color:#fbbf24;border-color:rgba(251,191,36,0.38);background:rgba(245,158,11,0.12);font-weight:600;letter-spacing:0.04em;';
        hLeft.append(backBtn, mk('span', 'agy-sc-head-title', ctxSmartFullSession
            ? (ru ? 'Архив вех чата' : 'Full Chat Archive')
            : (ru ? 'Умное сжатие чата' : 'Smart Chat Compact')), scBetaPill);

        const hRight = mk('span', 'agy-ctx-head-right');
        if (ctxSmartPlan && ctxSmartPlan.usedLlm && !ctxSmartLoading && !ctxSmartError) {
            const tokWrap = mk('span', '');
            tokWrap.style.cssText = 'display:inline-flex;align-items:center;font-size:12px;font-variant-numeric:tabular-nums;margin-right:4px;';
            const sBef = mk('span', '', '…'); sBef.id = 'agy-sc-tok-before'; sBef.style.opacity = '0.58';
            const sArr = mk('span', '', ' → '); sArr.style.cssText = 'opacity:0.4;margin:0 3px;';
            const sAft = mk('strong', '', '…'); sAft.id = 'agy-sc-tok-after'; sAft.style.color = 'var(--foreground,#f1f3f8)';
            const sPct = mk('span', 'agy-sc-save-pill', ''); sPct.id = 'agy-sc-tok-pct';
            tokWrap.append(sBef, sArr, sAft, sPct);
            hRight.append(tokWrap);
        }
        const closeEl = mk('span', 'agy-ctx-pop-close', '✕');
        closeEl.addEventListener('click', (e) => {
            e.stopPropagation();
            if (ctxSmartLoading) { ctxSmartUserCancelled = true; ctxSmartBgReopen = false; }
            ctxPopover.classList.remove('open');
            syncNativePortalOverlay();
        });
        hRight.append(closeEl);
        head.append(hLeft, hRight);
        ctxPopover.append(head);

        // Loading state: honest timing + live staged progress bar + background minimize with auto-open!
        if (ctxSmartLoading) {
            const elSec = ctxSmartLoadStartedAt ? Math.max(0, Math.floor((Date.now() - ctxSmartLoadStartedAt) / 1000)) : 0;
            const st = computeSmartLoadStage(elSec, ru);
            const box = mk('div', 'agy-sc-card');
            const top = mk('div', 'agy-sc-card-top');
            const stgEl = mk('div', 'agy-sc-title', st.text); stgEl.id = 'agy-sc-prog-stage';
            const pctEl = mk('strong', '', `${st.pct}%`); pctEl.id = 'agy-sc-prog-pct'; pctEl.style.color = '#34d399';
            top.append(stgEl, pctEl);
            const trk = mk('div', 'agy-hs-track');
            const fl = mk('div', 'agy-hs-fill'); fl.id = 'agy-sc-prog-fill'; fl.style.width = `${st.pct}%`;
            trk.append(fl);
            const sub = mk('div', 'agy-sc-preview', ru
                ? 'Обычно занимает 10–25 секунд (в зависимости от длины чата и количества файлов). Повторный запуск на том же месте — мгновенно из кэша.'
                : 'Usually takes 10–25 seconds depending on chat length and attached files. Re-opening the same state is instant from cache.');
            sub.style.webkitLineClamp = 'unset';
            const foot = mk('div', 'agy-sc-card-foot');
            const timEl = mk('span', 'agy-pm-meta', ru ? `Прошло: ${elSec} сек · окно не закроется при клике мимо` : `Elapsed: ${elSec}s · stays open on outside click`);
            timEl.id = 'agy-sc-prog-time';
            const bBg = mk('button', 'agy-sc-btn sm', ru ? 'Свернуть в фон (открою сам)' : 'Run in background');
            bBg.type = 'button';
            bBg.title = ru ? 'Можете продолжать работу в редакторе — как только разбор завершится, окно откроется автоматически' : 'Continue working — this window will reopen automatically when ready';
            bBg.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxSmartBgReopen = true;
                ctxPopover.classList.remove('open');
                syncNativePortalOverlay();
            });
            foot.append(timEl, bBg);
            box.append(top, trk, sub, foot);
            ctxPopover.append(box);
            return;
        }

        // Fatal error state
        if (ctxSmartError || !ctxSmartPlan) {
            const banner = mk('div', 'agy-sc-banner');
            banner.append(mk('span', '', (ru ? 'Не получилось разобрать чат: ' : 'Could not analyze chat: ') + (ctxSmartError || '—')));
            const retry = mk('button', 'agy-sc-btn sm', ru ? 'Повторить' : 'Retry');
            retry.type = 'button';
            retry.addEventListener('click', (e) => { e.stopPropagation(); void loadSmartCompactPlan(true); });
            banner.append(retry);
            ctxPopover.append(banner);
            return;
        }

        // 2. Honest AI-only gate: Smart Compact requires a connected AI model.
        // Without AI, show ONLY real local context telemetry + a clear button to connect a free API key!
        if (!ctxSmartPlan.usedLlm) {
            const wInfoNoAi = ctxSmartPlan.window || {};
            const covNoAi = wInfoNoAi.coverage || {};
            const bdNoAi = wInfoNoAi.breakdown || null;
            const winNoAi = Number(wInfoNoAi.windowTurnCount || 0);
            const totNoAi = Number(wInfoNoAi.totalSessionTurns || winNoAi);
            const liveTokNoAi = Number((lastContextData && lastContextData.convId === ctxSmartConvId ? lastContextData.contextUsed : 0) || bdNoAi?.lastTelemetryTokens || 0);
            const noiseNoAi = bdNoAi && bdNoAi.toolAndThinkingPct >= 10 ? bdNoAi.toolAndThinkingPct : 0;

            const telCard = mk('div', 'agy-sc-card');
            telCard.append(
                mk('div', 'agy-sc-title', ru ? 'Чем сейчас занят контекст (локальный анализ · 0 API)' : 'Current context breakdown (local · 0 API)'),
                mk('div', 'agy-sc-preview', ru
                    ? `Объём: ${liveTokNoAi > 0 ? formatCompactTokens(liveTokNoAi) : '—'} · сообщений в окне: ${winNoAi} (всего в чате: ${totNoAi})${noiseNoAi ? ` · ~${noiseNoAi}% занимают логи инструментов и файлы` : ''}${covNoAi.hasCheckpoint ? ' · есть прошлый итог /compact' : ''}.`
                    : `Size: ${liveTokNoAi > 0 ? formatCompactTokens(liveTokNoAi) : '—'} · turns in window: ${winNoAi} (total: ${totNoAi})${noiseNoAi ? ` · ~${noiseNoAi}% is tool logs & files` : ''}${covNoAi.hasCheckpoint ? ' · has prior /compact summary' : ''}.`)
            );
            telCard.lastChild.style.webkitLineClamp = 'unset';

            const gateCard = mk('div', 'agy-sc-card');
            const pErrCode = String(ctxSmartPlan.providerError || '');
            const isMissingProvider = String(ctxSmartPlan.providerMode || 'off') === 'off'
                || ['no_api_key', 'missing_anthropic_key', 'missing_openai_base_url', 'missing_openrouter_key', 'provider_off'].includes(pErrCode)
                || /no_api_key|ключ.*не добавлен|не настроена|not configured/i.test(String(formatFallbackReason(ctxSmartPlan, ru) || ''));
            gateCard.append(
                mk('div', 'agy-sc-title', isMissingProvider
                    ? (ru ? 'Для «Умного сжатия» нужна подключённая модель ИИ' : 'Smart Compact requires a connected AI model')
                    : (ru ? 'Не удалось получить разбор от модели ИИ' : 'AI model could not analyze this chat')),
                mk('div', 'agy-sc-preview', isMissingProvider
                    ? (ru
                        ? 'Без подключённой модели нельзя надёжно выделить решения, правила и ограничения из длинной переписки — поэтому автоматическое сжатие отключено. Подключите бесплатный Gemini API, подписку CLI (AntiGravity / Codex), Ollama или любой совместимый LLM.'
                        : 'Without an AI model, decisions and constraints cannot be reliably extracted from long history — so Smart Compact stays locked. Connect a free Gemini API key, subscription CLI (AntiGravity / Codex), Ollama, or any compatible LLM.')
                    : formatFallbackReason(ctxSmartPlan, ru))
            );
            gateCard.lastChild.style.webkitLineClamp = 'unset';
            const gFoot = mk('div', 'agy-sc-card-foot');
            const gBtns = mk('span', 'agy-sc-meta-right');
            const btnOpenAi = mk('button', 'agy-sc-btn sm primary', ru ? 'Подключить модель ИИ →' : 'Connect AI model →');
            btnOpenAi.type = 'button';
            btnOpenAi.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxSmartMode = false;
                ctxPopover.classList.remove('open', 'is-smart-compact');
                syncNativePortalOverlay();
                if (typeof window.__agy_open_ai_models_tab === 'function') window.__agy_open_ai_models_tab();
            });
            const btnTryAgain = mk('button', 'agy-sc-btn sm', ru ? 'Повторить' : 'Retry');
            btnTryAgain.type = 'button';
            btnTryAgain.addEventListener('click', (e) => { e.stopPropagation(); void loadSmartCompactPlan(true); });
            gBtns.append(btnOpenAi, btnTryAgain);
            gFoot.append(mk('span', ''), gBtns);
            gateCard.append(gFoot);
            ctxPopover.append(telCard, gateCard);
            return;
        }

        const subTxt = ctxSmartPlan.headline ? `${ctxSmartPlan.headline} ` : '';
        const guide = ru
            ? 'Соберёт правила для /compact — проверьте отмеченные пункты и точные пути перед отправкой.'
            : 'Builds rules for /compact — review checked items and exact paths before sending.';
        ctxPopover.append(mk('p', 'agy-sc-intro', subTxt + guide));

        // 2b. Single quiet model jump -> unified (i) -> Models tab (no duplicate quota table!)
        const mLabel = ctxSmartPlan.usedLlm
            ? (ctxSmartPlan.modelLabel || ctxSmartPlan.modelUsed || 'AI')
            : (ru ? 'Базовый срез (офлайн)' : 'Offline fallback');
        const isCached = Boolean(ctxSmartPlan.usedLlm && ctxSmartPlan.cached && !ctxSmartPlan.mediaAutoEnriched);
        const telRow = mk('div', 'agy-sc-telemetry-row');
        const telBar = mk('button', 'agy-sc-telemetry-bar');
        telBar.type = 'button';
        telBar.title = ru ? 'Открыть единый раздел «Модели» в меню (i)' : 'Open unified Models tab in (i) menu';
        const telLeft = mk('span', '');
        telLeft.style.cssText = 'min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:inline-flex;align-items:center;';
        telLeft.append(document.createTextNode(`⚡ ${mLabel}`));
        if (isCached) {
            const cTag = mk('span', 'agy-sc-cache-tag', ru ? 'из кэша' : 'cached');
            cTag.title = ru ? 'Чат не менялся с прошлого разбора — повторный анализ не понадобился' : 'Chat unchanged since last run — served from cache';
            telLeft.append(cTag);
        }
        const telRight = mk('span', '', ru ? 'настроить в «Модели» ↗' : 'Models settings ↗');
        telRight.style.flexShrink = '0';
        telBar.append(telLeft, telRight);
        telBar.addEventListener('click', (e) => {
            e.stopPropagation();
            ctxSmartMode = false;
            ctxPopover.classList.remove('open', 'is-smart-compact');
            syncNativePortalOverlay();
            if (typeof window.__agy_open_ai_models_tab === 'function') {
                window.__agy_open_ai_models_tab();
            }
        });
        const refreshBtn = mk('button', 'agy-sc-refresh-btn', '↻');
        refreshBtn.type = 'button';
        refreshBtn.title = ru ? 'Пересобрать разбор заново' : 'Re-analyze chat';
        refreshBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            void loadSmartCompactPlan(true);
        });
        telRow.append(telBar, refreshBtn);
        ctxPopover.append(telRow);

        // 3. Forecast bar + readable legend + clean "Окно | Весь чат" switch
        const meterWrap = mk('div', 'agy-sc-meter-wrap');
        const bar = mk('div', 'agy-sc-bar');
        const bKeep = mk('div', 'agy-sc-seg keep'); bKeep.id = 'agy-sc-bkeep';
        const bBrief = mk('div', 'agy-sc-seg brief'); bBrief.id = 'agy-sc-bbrief';
        const bDrop = mk('div', 'agy-sc-seg drop'); bDrop.id = 'agy-sc-bdrop';
        bar.append(bKeep, bBrief, bDrop);

        const legend = mk('div', 'agy-sc-legend');
        const legItems = mk('div', 'agy-sc-legend-items');
        const addChip = (color, label, id) => {
            const ch = mk('span', 'agy-sc-leg-chip');
            const d = mk('span', 'agy-sc-leg-dot'); d.style.background = color;
            const num = mk('strong', '', '0'); num.id = id; num.style.color = 'var(--foreground,#e8eaed)';
            ch.append(d, document.createTextNode(label + ': '), num);
            legItems.append(ch);
        };
        addChip('#34d399', ru ? 'Оставить' : 'Keep', 'agy-sc-cnt-keep');
        addChip('#fbbf24', ru ? 'Кратко' : 'Brief', 'agy-sc-cnt-brief');
        addChip('#f87171', ru ? 'Убрать' : 'Drop', 'agy-sc-cnt-drop');

        const wInfo = ctxSmartPlan.window || {};
        const cov = wInfo.coverage || {};
        const bd = wInfo.breakdown || null;
        const winN = Number(wInfo.windowTurnCount || 0);
        const totN = Number(wInfo.totalSessionTurns || winN);
        const totCp = Number(wInfo.totalCheckpoints || cov.totalCheckpoints || 0);
        const newAfterCp = cov.newTurnsAfterCheckpoint !== undefined
            ? Number(cov.newTurnsAfterCheckpoint)
            : Math.max(0, winN - (cov.hasCheckpoint ? 1 : 0));

        // Single honest active-window view (no fake 8-thesis 4-month archive!).
        // Quick link to native 3-plane Chronicle for long-term history & rules!
        const chrLink = mk('button', 'agy-sc-archive-link');
        chrLink.style.cssText = 'display:inline-flex;align-items:center;gap:4px;';
        chrLink.innerHTML = AGY_CHR_PEN_SVG + '<span>' + (ru ? 'Память проекта →' : 'Project Memory →') + '</span>';
        chrLink.type = 'button';
        chrLink.title = ru
            ? 'Открыть долгосрочную память проекта (в фокусе / в фоне / отложенные / архив)'
            : 'Open persistent Project Memory (focus / background / later / archive)';
        chrLink.addEventListener('click', (e) => {
            e.stopPropagation();
            openChroniclePopover(lastCtxAnchorEl);
        });
        legend.append(legItems, chrLink);

        const liveTok = Number((lastContextData && lastContextData.convId === ctxSmartConvId ? lastContextData.contextUsed : 0) || bd?.lastTelemetryTokens || 0);
        const liveTokLabel = liveTok > 0 ? formatCompactTokens(liveTok) : '';
        const noisePct = bd && bd.toolAndThinkingPct >= 35 ? bd.toolAndThinkingPct : 0;
        const thesesCnt = (ctxSmartPlan.theses || []).filter((t) => !ctxSmartOverrides.deletedIds.includes(t.id)).length;
        const scopeHintText = cov.hasCheckpoint
            ? (ru
                ? `Текущее окно${liveTokLabel ? ` (${liveTokLabel})` : ''}: прошлый итог + ${newAfterCp} ${pluralRuWord(newAfterCp, 'новое сообщение', 'новых сообщения', 'новых сообщений')} · пунктов: ${thesesCnt}${noisePct ? `; ~${noisePct}% — логи инструментов и файлы` : ''}.`
                : `Active window${liveTokLabel ? ` (${liveTokLabel})` : ''}: previous summary + ${newAfterCp} new turns · ${thesesCnt} items${noisePct ? `; ~${noisePct}% is tool logs & files` : ''}.`)
            : (ru
                ? `Текущее окно: все ${totN} ${pluralRuWord(totN, 'сообщение', 'сообщения', 'сообщений')} · пунктов: ${thesesCnt}${noisePct ? `; ~${noisePct}% — логи инструментов и файлы` : ''}.`
                : `Active window: all ${totN} turns · ${thesesCnt} items${noisePct ? `; ~${noisePct}% is tool logs & files` : ''}.`);
        meterWrap.append(bar, legend, mk('div', 'agy-sc-scope-hint', scopeHintText));
        ctxPopover.append(meterWrap);

        // Clear word-pill mode switcher (NO cryptic icons, NO second × button!)
        const makeWordPills = (item) => {
            const cur = getScItemMode(item);
            const box = mk('div', 'agy-sc-pills');
            const defs = ru
                ? [['keep', 'Оставить'], ['brief', 'Кратко'], ['drop', 'Убрать']]
                : [['keep', 'Keep'], ['brief', 'Brief'], ['drop', 'Drop']];
            for (const [m, label] of defs) {
                const b = mk('button', 'agy-sc-pill' + (cur === m ? ' on-' + m : ''), label);
                b.type = 'button';
                b.addEventListener('click', (e) => {
                    e.stopPropagation();
                    ctxSmartOverrides.modes[item.id] = m;
                    ctxSmartCompiled = null;
                    renderSmartCompactInsidePopover();
                    scheduleSmartCompactCompile();
                });
                box.append(b);
            }
            return box;
        };

        // 4. Scrollable body (isolated wheel event so it ALWAYS scrolls smoothly!)
        const scroll = mk('div', 'agy-sc-scroll');
        scroll.addEventListener('wheel', (e) => { e.stopPropagation(); }, { passive: true });

        const visTheses = (ctxSmartPlan.theses || []).filter((t) => !ctxSmartOverrides.deletedIds.includes(t.id));
        if (!visTheses.length) {
            const emptyCard = mk('div', 'agy-sc-card');
            emptyCard.append(mk('div', 'agy-sc-preview', ru ? 'В этом окне пока нет отдельных пунктов.' : 'No points found in this window yet.'));
            scroll.append(emptyCard);
        }

        for (const t of visTheses) {
            const mode = getScItemMode(t);
            const isOpen = ctxSmartExpandedIds.has(t.id);
            const tVal = ctxSmartOverrides.editedTitles[t.id] ?? t.title;
            const dVal = ctxSmartOverrides.editedDetails[t.id] ?? t.detail;

            const card = mk('div', 'agy-sc-card' + (mode === 'drop' ? ' is-drop' : ''));

            const top = mk('div', 'agy-sc-card-top');
            const titleEl = mk('div', 'agy-sc-title', tVal);
            const tagKey = TAG_LABEL[t.tag] ? t.tag : 'active';
            const tagEl = mk('span', 'agy-sc-tag ' + tagKey, TAG_LABEL[tagKey]);
            top.append(titleEl, tagEl);
            card.append(top);

            const prevText = (t.briefLine || dVal || '').replace(/\s+/g, ' ').trim();
            if (!isOpen && prevText && prevText !== tVal) {
                card.append(mk('div', 'agy-sc-preview', prevText));
            }

            const footRow = mk('div', 'agy-sc-card-foot');
            const metaRight = mk('span', 'agy-sc-meta-right');
            const origT = Number(t.origTokens || 0);
            const afterT = mode === 'drop'
                ? 0
                : (mode === 'brief'
                    ? Number(t.briefTokens || Math.min(origT, 45))
                    : Number(t.keepTokens || Math.min(origT, Math.max(40, Math.round(origT * 0.45)))));
            const tokSpan = mk('span', '', origT > 0
                ? `~${formatCompactTokens(origT)} → ${afterT > 0 ? '~' + formatCompactTokens(afterT) : '0'}`
                : '~0');
            tokSpan.title = ru ? 'Оценка объёма до → после сжатия' : 'Estimated tokens before → after compact';
            metaRight.append(tokSpan);
            const editBtn = mk('button', 'agy-sc-link' + (isOpen ? ' pill-close' : ''), isOpen ? (ru ? 'Свернуть ⌃' : 'Close ⌃') : (ru ? 'Изменить ✎' : 'Edit ✎'));
            editBtn.type = 'button';
            editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (ctxSmartExpandedIds.has(t.id)) {
                    ctxSmartExpandedIds.delete(t.id);
                    ctxSmartEditSnapshots.delete(t.id);
                } else {
                    ctxSmartEditSnapshots.set(t.id, {
                        hadTitle: Object.prototype.hasOwnProperty.call(ctxSmartOverrides.editedTitles, t.id),
                        title: ctxSmartOverrides.editedTitles[t.id],
                        hadDetail: Object.prototype.hasOwnProperty.call(ctxSmartOverrides.editedDetails, t.id),
                        detail: ctxSmartOverrides.editedDetails[t.id],
                    });
                    ctxSmartExpandedIds.add(t.id);
                }
                renderSmartCompactInsidePopover();
            });
            metaRight.append(editBtn);
            footRow.append(makeWordPills(t), metaRight);
            card.append(footRow);

            if (isOpen) {
                const edit = mk('div', 'agy-sc-edit');
                edit.append(mk('span', 'agy-sc-lbl', ru ? 'Заголовок' : 'Title'));
                const inpT = mk('input', 'agy-sc-input');
                inpT.type = 'text';
                inpT.value = tVal;
                inpT.addEventListener('input', () => {
                    ctxSmartOverrides.editedTitles[t.id] = inpT.value;
                    titleEl.textContent = inpT.value || t.title;
                    ctxSmartCompiled = null;
                    scheduleSmartCompactCompile();
                });
                edit.append(inpT, mk('span', 'agy-sc-lbl', ru ? 'Что именно сохранить' : 'Details to keep'));
                const taD = mk('textarea', 'agy-sc-ta');
                taD.value = dVal;
                taD.addEventListener('input', () => {
                    ctxSmartOverrides.editedDetails[t.id] = taD.value;
                    ctxSmartCompiled = null;
                    scheduleSmartCompactCompile();
                });
                const saveAndCollapse = () => {
                    ctxSmartOverrides.editedTitles[t.id] = inpT.value.trim() || t.title;
                    ctxSmartOverrides.editedDetails[t.id] = taD.value;
                    ctxSmartExpandedIds.delete(t.id);
                    ctxSmartEditSnapshots.delete(t.id);
                    ctxSmartCompiled = null;
                    renderSmartCompactInsidePopover();
                    scheduleSmartCompactCompile();
                };
                const cancelAndCollapse = () => {
                    const snap = ctxSmartEditSnapshots.get(t.id);
                    if (snap) {
                        if (snap.hadTitle) ctxSmartOverrides.editedTitles[t.id] = snap.title;
                        else delete ctxSmartOverrides.editedTitles[t.id];
                        if (snap.hadDetail) ctxSmartOverrides.editedDetails[t.id] = snap.detail;
                        else delete ctxSmartOverrides.editedDetails[t.id];
                    }
                    ctxSmartExpandedIds.delete(t.id);
                    ctxSmartEditSnapshots.delete(t.id);
                    ctxSmartCompiled = null;
                    renderSmartCompactInsidePopover();
                    scheduleSmartCompactCompile();
                };
                const onKey = (ev) => {
                    if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); saveAndCollapse(); }
                    else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); cancelAndCollapse(); }
                };
                inpT.addEventListener('keydown', onKey);
                taD.addEventListener('keydown', onKey);
                edit.append(taD);
                if (t.reason) {
                    const why = mk('div', 'agy-sc-preview', (ru ? 'Почему ИИ так предложил: ' : 'AI note: ') + t.reason);
                    why.style.webkitLineClamp = 'unset';
                    edit.append(why);
                }
                const eAct = mk('div', 'agy-sc-edit-actions');
                const kHint = mk('span', 'agy-sc-scope-hint', ru ? 'Ctrl+Enter — сохранить' : 'Ctrl+Enter to save');
                const eBtns = mk('span', 'agy-sc-meta-right');
                const bCancel = mk('button', 'agy-sc-btn sm', ru ? 'Отмена' : 'Cancel');
                bCancel.type = 'button';
                bCancel.addEventListener('click', (e) => { e.stopPropagation(); cancelAndCollapse(); });
                const bSave = mk('button', 'agy-sc-btn sm primary', ru ? '✓ Сохранить и свернуть' : '✓ Save & collapse');
                bSave.type = 'button';
                bSave.addEventListener('click', (e) => { e.stopPropagation(); saveAndCollapse(); });
                eBtns.append(bCancel, bSave);
                eAct.append(kHint, eBtns);
                edit.append(eAct);
                card.append(edit);
            }
            scroll.append(card);
        }

        // User's own added notes rendered as clean cards
        ctxSmartOverrides.customNotes.forEach((cn, idx) => {
            const card = mk('div', 'agy-sc-card');
            const top = mk('div', 'agy-sc-card-top');
            top.append(mk('div', 'agy-sc-title', cn.text), mk('span', 'agy-sc-tag note', TAG_LABEL.note));
            const footRow = mk('div', 'agy-sc-card-foot');
            footRow.append(
                mk('span', 'agy-sc-preview', cn.mode === 'keep' ? (ru ? 'Сохранится полностью' : 'Kept in full') : (ru ? 'Сохранится коротко' : 'Kept brief')),
                (() => {
                    const del = mk('button', 'agy-sc-link', ru ? 'Удалить' : 'Remove');
                    del.type = 'button';
                    del.addEventListener('click', (e) => {
                        e.stopPropagation();
                        ctxSmartOverrides.customNotes.splice(idx, 1);
                        ctxSmartCompiled = null;
                        renderSmartCompactInsidePopover();
                        scheduleSmartCompactCompile();
                    });
                    return del;
                })()
            );
            card.append(top, footRow);
            scroll.append(card);
        });

        // 5. Media accordion (COLLAPSED by default — automatic descriptions + links!)
        const visMedia = (ctxSmartPlan.mediaItems || []).filter((m) => !ctxSmartOverrides.deletedIds.includes(m.id));
        if (visMedia.length) {
            const pendItems = visMedia.filter((m) => m.needsDescription);
            const origSum = visMedia.reduce((s, m) => s + Number(m.origTokens || 0), 0);
            const briefSum = visMedia.reduce((s, m) => s + Number(m.briefTokens || 45), 0);
            const imgCnt = visMedia.filter((m) => m.kind === 'image').length;
            const audCnt = visMedia.filter((m) => m.kind === 'audio').length;
            const pdfCnt = visMedia.filter((m) => m.kind === 'pdf').length;
            const parts = [];
            if (imgCnt) parts.push(ru ? `${imgCnt} ${pluralRuWord(imgCnt, 'скриншот', 'скриншота', 'скриншотов')}` : `${imgCnt} img`);
            if (audCnt) parts.push(ru ? `${audCnt} аудио` : `${audCnt} audio`);
            if (pdfCnt) parts.push(`${pdfCnt} PDF`);

            const mBox = mk('div', 'agy-sc-media-box');
            const mHead = mk('button', 'agy-sc-media-head');
            mHead.type = 'button';
            const mhLeft = mk('div', '');
            mhLeft.style.cssText = 'min-width:0;display:flex;flex-direction:column;gap:2px;';
            const totSessMedia = Number(wInfo.totalSessionMedia || visMedia.length);
            const mediaTitleTxt = totSessMedia > visMedia.length
                ? (ru
                    ? `📎 ${visMedia.length} последних из ${totSessMedia} файлов · сжаты в описания + ссылки`
                    : `📎 Latest ${visMedia.length} of ${totSessMedia} files · summaries + links`)
                : (ru
                    ? `📎 ${visMedia.length} ${pluralRuWord(visMedia.length, 'файл', 'файла', 'файлов')} · сжаты в описания + ссылки`
                    : `📎 ${visMedia.length} files · compressed to summaries + links`);
            const mhTitle = mk('div', 'agy-sc-title', mediaTitleTxt);
            const mhSub = mk('div', 'agy-sc-preview', ru
                ? `${parts.join(', ')} · ${formatCompactTokens(origSum)} → ~${formatCompactTokens(briefSum)}${pendItems.length ? ` · ${pendItems.length} не распознано` : ''}`
                : `${parts.join(', ')} · ${formatCompactTokens(origSum)} → ~${formatCompactTokens(briefSum)}${pendItems.length ? ` · ${pendItems.length} unrecognized` : ''}`);
            mhLeft.append(mhTitle, mhSub);
            const mhToggle = mk('span', 'agy-sc-link', ctxSmartMediaOpen ? (ru ? 'Свернуть ⌃' : 'Hide ⌃') : (ru ? 'Показать ⌄' : 'Show ⌄'));
            mhToggle.style.flexShrink = '0';
            mHead.append(mhLeft, mhToggle);
            mHead.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxSmartMediaOpen = !ctxSmartMediaOpen;
                renderSmartCompactInsidePopover();
            });
            mBox.append(mHead);

            if (ctxSmartMediaOpen) {
                const mBody = mk('div', 'agy-sc-media-body');
                if (pendItems.length) {
                    const topBar = mk('div', 'agy-sc-card-foot');
                    topBar.append(
                        mk('span', 'agy-sc-preview', ru
                            ? 'Часть файлов не распозналась (нет ключа или временный лимит). Убранные файлы пропускаются.'
                            : 'Some files could not be recognized (no key or rate limit). Dropped files are skipped.'),
                        (() => {
                            const bRetry = mk('button', 'agy-sc-link', ru ? 'Повторить' : 'Retry');
                            bRetry.type = 'button';
                            bRetry.addEventListener('click', async (e) => {
                                e.stopPropagation();
                                const targets = pendItems.filter((x) => getScItemMode(x) !== 'drop');
                                if (!targets.length) return;
                                bRetry.disabled = true;
                                bRetry.textContent = ru ? 'Распознаю…' : 'Working…';
                                try {
                                    const r = await fetch('http://127.0.0.1:39228/api/compact/enrich-media-batch', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ shaList: targets.map((x) => x.sha256), lang: ru ? 'ru' : 'en' })
                                    });
                                    const d = await r.json();
                                    if (d && d.ok && Array.isArray(d.updated)) {
                                        for (const u of d.updated) {
                                            const pm = targets.find((x) => x.sha256 === u.sha256);
                                            if (pm) {
                                                pm.l0Summary = u.l0Summary;
                                                pm.hasSummary = true;
                                                pm.needsDescription = false;
                                            }
                                        }
                                        if (d.usageReport) ctxSmartUsage = d.usageReport;
                                        ctxSmartStatusMsg = ru ? 'Описания файлов обновлены.' : 'File summaries updated.';
                                    } else {
                                        ctxSmartStatusMsg = (d && d.error) || 'Error';
                                    }
                                } catch (err) {
                                    ctxSmartStatusMsg = String(err && err.message ? err.message : err);
                                }
                                ctxSmartCompiled = null;
                                renderSmartCompactInsidePopover();
                                scheduleSmartCompactCompile();
                            });
                            return bRetry;
                        })()
                    );
                    mBody.append(topBar);
                }

                visMedia.forEach((m, idx) => {
                    const mode = getScItemMode(m);
                    const isOpen = ctxSmartExpandedIds.has(m.id);
                    const l0Val = ctxSmartOverrides.editedDetails[m.id] ?? m.l0Summary ?? '';
                    const mc = mk('div', 'agy-sc-card' + (mode === 'drop' ? ' is-drop' : ''));
                    mc.style.padding = '9px 11px';

                    const top = mk('div', 'agy-sc-card-top');
                    const icon = m.kind === 'audio' ? '🎙️ ' : (m.kind === 'pdf' ? '📄 ' : '🖼️ ');
                    const lbl = mk('div', 'agy-sc-title', icon + friendlyMediaLabel(m, idx, ru));
                    lbl.title = m.fileName;
                    top.append(lbl, mk('span', 'agy-sc-meta-right', `${formatCompactTokens(m.origTokens)}→${formatCompactTokens(m.briefTokens)}`));
                    mc.append(top);

                    if (!isOpen) {
                        mc.append(mk('div', 'agy-sc-preview', l0Val || (ru ? 'Сохранится ссылка на файл (или можно вписать описание вручную).' : 'Saved as file link (or edit manually).')));
                    }

                    const fRow = mk('div', 'agy-sc-card-foot');
                    const rActions = mk('span', 'agy-sc-meta-right');
                    const ed = mk('button', 'agy-sc-link' + (isOpen ? ' pill-close' : ''), isOpen ? (ru ? 'Свернуть ⌃' : 'Close ⌃') : (ru ? 'Изменить ✎' : 'Edit ✎'));
                    ed.type = 'button';
                    ed.addEventListener('click', (e) => {
                        e.stopPropagation();
                        if (ctxSmartExpandedIds.has(m.id)) {
                            ctxSmartExpandedIds.delete(m.id);
                            ctxSmartEditSnapshots.delete(m.id);
                        } else {
                            ctxSmartEditSnapshots.set(m.id, {
                                hadDetail: Object.prototype.hasOwnProperty.call(ctxSmartOverrides.editedDetails, m.id),
                                detail: ctxSmartOverrides.editedDetails[m.id],
                            });
                            ctxSmartExpandedIds.add(m.id);
                        }
                        renderSmartCompactInsidePopover();
                    });
                    rActions.append(ed);
                    fRow.append(makeWordPills(m), rActions);
                    mc.append(fRow);

                    if (isOpen) {
                        const edit = mk('div', 'agy-sc-edit');
                        const taM = mk('textarea', 'agy-sc-ta');
                        taM.placeholder = ru ? 'Краткое описание содержимого файла…' : 'Brief summary of this file…';
                        taM.value = l0Val;
                        taM.addEventListener('input', () => {
                            ctxSmartOverrides.editedDetails[m.id] = taM.value;
                            ctxSmartCompiled = null;
                            scheduleSmartCompactCompile();
                        });
                        const fnNote = mk('div', 'agy-sc-preview', `${m.fileName}`);
                        fnNote.style.fontFamily = 'ui-monospace, Consolas, monospace';
                        fnNote.style.fontSize = '10.5px';
                        const mAct = mk('div', 'agy-sc-edit-actions');
                        const mBtns = mk('span', 'agy-sc-meta-right');
                        const mCan = mk('button', 'agy-sc-btn sm', ru ? 'Отмена' : 'Cancel');
                        mCan.type = 'button';
                        mCan.addEventListener('click', (e) => {
                            e.stopPropagation();
                            const snap = ctxSmartEditSnapshots.get(m.id);
                            if (snap) {
                                if (snap.hadDetail) ctxSmartOverrides.editedDetails[m.id] = snap.detail;
                                else delete ctxSmartOverrides.editedDetails[m.id];
                            }
                            ctxSmartExpandedIds.delete(m.id);
                            ctxSmartEditSnapshots.delete(m.id);
                            ctxSmartCompiled = null;
                            renderSmartCompactInsidePopover();
                            scheduleSmartCompactCompile();
                        });
                        const mSave = mk('button', 'agy-sc-btn sm primary', ru ? '✓ Сохранить и свернуть' : '✓ Save & collapse');
                        mSave.type = 'button';
                        mSave.addEventListener('click', (e) => {
                            e.stopPropagation();
                            ctxSmartOverrides.editedDetails[m.id] = taM.value;
                            ctxSmartExpandedIds.delete(m.id);
                            ctxSmartEditSnapshots.delete(m.id);
                            ctxSmartCompiled = null;
                            renderSmartCompactInsidePopover();
                            scheduleSmartCompactCompile();
                        });
                        mBtns.append(mCan, mSave);
                        mAct.append(fnNote, mBtns);
                        edit.append(taM, mAct);
                        mc.append(edit);
                    }
                    mBody.append(mc);
                });
                mBox.append(mBody);
            }
            scroll.append(mBox);
        }

        if (ctxSmartShowRaw) {
            const pre = mk('pre', 'agy-sc-raw', ctxSmartCompiled?.compactPrompt || ctxSmartPlan.compactPrompt || '');
            pre.id = 'agy-sc-raw-pre';
            scroll.append(pre);
        }

        ctxPopover.append(scroll);
        if (prevScrollTop > 0) scroll.scrollTop = prevScrollTop;

        // 6. ALWAYS-VISIBLE pinned quick bar right above footer (+ Add note & quick Media jump — zero scrolling needed!)
        if (!ctxSmartAddNoteOpen) {
            const qBar = mk('div', 'agy-sc-quickbar');
            const addTr = mk('button', 'agy-sc-add-trigger', ru
                ? '+ Добавить свою заметку'
                : '+ Add your own note');
            addTr.type = 'button';
            addTr.style.flex = '1';
            addTr.style.padding = '7px 11px';
            addTr.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxSmartAddNoteOpen = true;
                renderSmartCompactInsidePopover();
                const inp = ctxPopover.querySelector('#agy-sc-new-note-inp');
                if (inp) inp.focus();
            });
            qBar.append(addTr);
            if (visMedia.length) {
                const mJump = mk('button', 'agy-sc-btn sm', `📎 ${visMedia.length}`);
                mJump.type = 'button';
                mJump.title = ru
                    ? `Файлы и скриншоты (${visMedia.length})`
                    : `Media files (${visMedia.length})`;
                mJump.addEventListener('click', (e) => {
                    e.stopPropagation();
                    ctxSmartMediaOpen = !ctxSmartMediaOpen;
                    renderSmartCompactInsidePopover();
                    if (ctxSmartMediaOpen) {
                        const sc = ctxPopover.querySelector('.agy-sc-scroll');
                        const mb = sc && sc.querySelector('.agy-sc-media-box');
                        if (mb) mb.scrollIntoView({ block: 'start', behavior: 'smooth' });
                    }
                });
                qBar.append(mJump);
            }
            ctxPopover.append(qBar);
        } else {
            const nc = mk('div', 'agy-sc-card');
            nc.style.flexShrink = '0';
            nc.append(mk('span', 'agy-sc-lbl', ru ? 'Своя заметка для памяти' : 'Custom note to keep'));
            const inp = mk('textarea', 'agy-sc-ta');
            inp.id = 'agy-sc-new-note-inp';
            inp.style.minHeight = '46px';
            inp.placeholder = ru ? 'Например: Не публиковать релиз до проверки macOS…' : 'e.g. Do not publish before macOS check…';
            const fRow = mk('div', 'agy-sc-card-foot');
            const mPills = mk('div', 'agy-sc-pills');
            for (const [mv, ml] of (ru ? [['keep', 'Сохранить полностью'], ['brief', 'Коротко']] : [['keep', 'Keep full'], ['brief', 'Brief']])) {
                const pb = mk('button', 'agy-sc-pill' + (ctxSmartNewNoteMode === mv ? ' on-' + mv : ''), ml);
                pb.type = 'button';
                pb.addEventListener('click', (e) => {
                    e.stopPropagation();
                    ctxSmartNewNoteMode = mv;
                    mPills.querySelectorAll('button').forEach((x) => x.className = 'agy-sc-pill');
                    pb.className = 'agy-sc-pill on-' + mv;
                });
                mPills.append(pb);
            }
            const acts = mk('span', 'agy-sc-meta-right');
            const bCan = mk('button', 'agy-sc-btn sm', ru ? 'Отмена' : 'Cancel');
            bCan.type = 'button';
            bCan.addEventListener('click', (e) => { e.stopPropagation(); ctxSmartAddNoteOpen = false; renderSmartCompactInsidePopover(); });
            const bAdd = mk('button', 'agy-sc-btn sm primary', ru ? '✓ Добавить' : '✓ Add');
            bAdd.type = 'button';
            const commitNote = () => {
                const v = inp.value.trim();
                if (!v) return;
                ctxSmartOverrides.customNotes.push({ text: v, mode: ctxSmartNewNoteMode });
                ctxSmartAddNoteOpen = false;
                ctxSmartCompiled = null;
                renderSmartCompactInsidePopover();
                scheduleSmartCompactCompile();
            };
            bAdd.addEventListener('click', (e) => { e.stopPropagation(); commitNote(); });
            inp.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); commitNote(); }
                else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ctxSmartAddNoteOpen = false; renderSmartCompactInsidePopover(); }
            });
            acts.append(bCan, bAdd);
            fRow.append(mPills, acts);
            nc.append(inp, fRow);
            ctxPopover.append(nc);
        }

        // 7. Clean minimal Footer (2 quiet links left, 2 clear buttons right!)
        const ensureCompiled = async () => {
            if (ctxSmartCompiled) return ctxSmartCompiled;
            const r = await fetch('http://127.0.0.1:39228/api/compact/compile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ plan: ctxSmartPlan, overrides: ctxSmartOverrides })
            });
            const d = await r.json();
            if (d && d.ok) ctxSmartCompiled = d;
            return ctxSmartCompiled || ctxSmartPlan;
        };

        const foot = mk('div', 'agy-sc-foot');
        const fLeft = mk('span', '');
        fLeft.style.cssText = 'display:inline-flex;gap:8px;align-items:center;';
        const btnReset = mk('button', 'agy-sc-link', ru ? 'Сбросить' : 'Reset');
        btnReset.type = 'button';
        btnReset.addEventListener('click', (e) => {
            e.stopPropagation();
            resetSmartCompactOverrides();
            ctxSmartCompiled = null;
            ctxSmartStatusMsg = ru ? 'Возвращена автоматическая разметка' : 'Reset to auto';
            renderSmartCompactInsidePopover();
            scheduleSmartCompactCompile();
        });
        const btnRaw = mk('button', 'agy-sc-link', ctxSmartShowRaw ? (ru ? 'Скрыть текст' : 'Hide prompt') : (ru ? 'Показать текст' : 'View prompt'));
        btnRaw.type = 'button';
        btnRaw.addEventListener('click', (e) => {
            e.stopPropagation();
            ctxSmartShowRaw = !ctxSmartShowRaw;
            renderSmartCompactInsidePopover();
            if (ctxSmartShowRaw) {
                const sc = ctxPopover.querySelector('.agy-sc-scroll');
                if (sc) sc.scrollTop = sc.scrollHeight;
            }
        });
        fLeft.append(btnReset, btnRaw);

        // Silently recognize any remaining non-dropped pending media right before compiling
        // (dropped files are skipped automatically — user never sees manual batch buttons!)
        const autoEnrichKeptPendingMedia = async () => {
            if (!ctxSmartPlan || !ctxSmartPlan.usedLlm) return;
            const need = visMedia.filter((m) => m.needsDescription && getScItemMode(m) !== 'drop');
            if (!need.length) return;
            try {
                const r = await fetch('http://127.0.0.1:39228/api/compact/enrich-media-batch', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ shaList: need.map((x) => x.sha256), lang: ru ? 'ru' : 'en' })
                });
                const d = await r.json();
                if (d && d.ok && Array.isArray(d.updated)) {
                    for (const u of d.updated) {
                        const pm = need.find((x) => x.sha256 === u.sha256);
                        if (pm) { pm.l0Summary = u.l0Summary; pm.hasSummary = true; pm.needsDescription = false; }
                    }
                    if (d.usageReport) ctxSmartUsage = d.usageReport;
                    ctxSmartCompiled = null;
                }
            } catch (err) {}
        };

        const fRight = mk('span', '');
        fRight.style.cssText = 'display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap;';

        const saveHandoffSilently = async (c) => {
            if (!c || !c.handoffDraft) return;
            try {
                await fetch('http://127.0.0.1:39228/api/compact/save-handoff', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ handoffDraft: c.handoffDraft })
                });
            } catch (err) {}
        };

        const pmActiveForRelay = getToolkitSettings().projectMemoryEnabled === true;
        const shortLbl = mk('label', '');
        shortLbl.style.cssText = 'display:flex;align-items:flex-start;gap:6px;font-size:10.5px;line-height:1.35;color:var(--muted-foreground,#9aa3b2);cursor:pointer;user-select:none;width:100%;padding-top:3px;';
        const shortChk = document.createElement('input');
        shortChk.type = 'checkbox';
        shortChk.style.marginTop = '2px';
        shortChk.checked = Boolean(ctxSmartShortRelay);
        shortChk.addEventListener('change', (e) => {
            e.stopPropagation();
            ctxSmartShortRelay = Boolean(shortChk.checked);
        });
        const shortTxt = mk('span', '');
        shortTxt.append(
            mk('strong', '', ru ? 'Короткая записка (6 строк) вместо полного конспекта' : 'Short 6-line relay instead of full summary'),
            mk('span', '', ru
                ? (pmActiveForRelay
                    ? ' — экономит контекст: агент в новом чате сам загрузит нужные карточки из «Памяти проекта».'
                    : ' — экономит контекст, когда включена «Память проекта» (сейчас выключена, лучше оставить снятой).')
                : (pmActiveForRelay
                    ? ' — saves context: the agent pulls cards from Project Memory automatically.'
                    : ' — best when Project Memory is enabled (currently off).'))
        );
        shortLbl.append(shortChk, shortTxt);

        const btnNewChat = mk('button', 'agy-sc-btn' + (ctxSmartFullSession ? ' primary' : ''), ru ? 'Перенести в новый чат' : 'Move to new chat');
        btnNewChat.type = 'button';
        btnNewChat.title = ru ? 'Скопирует чистый конспект текущей задачи (или короткий перенос) и сохранит итог в памяти проекта' : 'Copies concise task handoff and updates Project Memory handoff';
        btnNewChat.addEventListener('click', async (e) => {
            e.stopPropagation();
            btnNewChat.disabled = true;
            try {
                if (!ctxSmartShortRelay) await autoEnrichKeptPendingMedia();
                const c = await ensureCompiled();
                await saveHandoffSilently(c);
                const md = ctxSmartShortRelay
                    ? (c.mcpRelayPrompt || c.handoffMarkdown || '')
                    : (c.handoffMarkdown || '');
                try { await navigator.clipboard.writeText(md); } catch (err) {}
                if (ctxSmartShortRelay) {
                    ctxSmartStatusMsg = ru
                        ? `Короткий перенос скопирован (${md.length} симв.) — вставьте в новый чат!`
                        : `Short handoff copied (${md.length} chars) — paste into a new chat!`;
                } else {
                    const kb = (md.length / 1024).toFixed(1);
                    ctxSmartStatusMsg = ru
                        ? `Конспект скопирован (~${kb} КБ) и сохранён в памяти — вставьте в новый чат!`
                        : `Copied (~${kb} KB) & saved to memory — paste into a new chat!`;
                }
            } finally { btnNewChat.disabled = false; renderSmartCompactInsidePopover(); }
        });

        const commitCompactInsert = (txt, prevDraft) => {
            if (prevDraft) {
                ctxSmartSavedDraft = prevDraft;
                try { sessionStorage.setItem('agy_sc_saved_draft', prevDraft); } catch (err) {}
            }
            const inserted = insertTextIntoActiveComposer(txt, { asSlashCompact: true });
            ctxSmartPendingCompactTxt = '';
            ctxSmartPendingDraftPreview = '';
            ctxSmartPendingDraftLen = 0;
            ctxSmartStatusMsg = inserted
                ? (prevDraft
                    ? (ru ? 'Вставил команду /compact (ваш черновик сохранён) — нажмите Enter.' : 'Inserted /compact command (draft saved) — press Enter.')
                    : (ru ? 'Готово! Вставил команду /compact в поле ввода — нажми Enter.' : 'Inserted /compact command into chat input — press Enter!'))
                : (ru ? 'Скопировано! Вставь (Ctrl+V) в чат и нажми Enter.' : 'Copied! Paste (Ctrl+V) into chat and press Enter.');
        };

        const btnGo = mk('button', 'agy-sc-btn' + (ctxSmartFullSession ? '' : ' primary'), ru ? 'Сжать этот чат' : 'Compact chat');
        btnGo.type = 'button';
        btnGo.title = ru ? 'Безопасно вставит /compact в поле ввода (если там есть ваш черновик — сначала спросит)' : 'Safely inserts /compact (asks before replacing an existing draft)';
        btnGo.addEventListener('click', async (e) => {
            e.stopPropagation();
            btnGo.disabled = true;
            try {
                await autoEnrichKeptPendingMedia();
                const c = await ensureCompiled();
                const txt = c.compactPrompt || '/compact';
                const agyPaste = c.agyCompactPrompt || formatAgySlashCompactPaste(txt);
                try { await navigator.clipboard.writeText(agyPaste); } catch (err) {}
                const existing = getActiveComposerText();
                if (existing && !/^\/?compact\b/i.test(existing)) {
                    ctxSmartPendingCompactTxt = txt;
                    ctxSmartPendingDraftLen = existing.length;
                    ctxSmartPendingDraftPreview = existing.length > 90 ? existing.slice(0, 90) + '…' : existing;
                    ctxSmartStatusMsg = '';
                } else {
                    commitCompactInsert(txt, '');
                }
            } finally { btnGo.disabled = false; renderSmartCompactInsidePopover(); }
        });
        fRight.append(btnNewChat, btnGo);
        foot.append(fLeft, fRight, shortLbl);
        ctxPopover.append(foot);

        // Draft protection confirmation banner (never silently wipes user's typed text!)
        if (ctxSmartPendingCompactTxt) {
            const warn = mk('div', 'agy-sc-draft-warn');
            warn.append(mk('div', '', ru
                ? `⚠ В поле ввода уже есть ваш черновик (${ctxSmartPendingDraftLen} симв.): «${ctxSmartPendingDraftPreview}»`
                : `⚠ Chat input already has a draft (${ctxSmartPendingDraftLen} chars): "${ctxSmartPendingDraftPreview}"`));
            const wBtns = mk('div', '');
            wBtns.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
            const bRep = mk('button', 'agy-sc-btn sm primary', ru ? 'Заменить (черновик сохранится)' : 'Replace (keep backup)');
            bRep.type = 'button';
            bRep.addEventListener('click', (e) => {
                e.stopPropagation();
                const cur = getActiveComposerText();
                commitCompactInsert(ctxSmartPendingCompactTxt, cur);
                renderSmartCompactInsidePopover();
            });
            const bCopy = mk('button', 'agy-sc-btn sm', ru ? 'Только скопировать' : 'Copy only');
            bCopy.type = 'button';
            bCopy.addEventListener('click', async (e) => {
                e.stopPropagation();
                try { await navigator.clipboard.writeText(formatAgySlashCompactPaste(ctxSmartPendingCompactTxt)); } catch (err) {}
                ctxSmartPendingCompactTxt = '';
                ctxSmartStatusMsg = ru ? 'Скопировано в буфер — ваш черновик не тронут.' : 'Copied to clipboard — draft untouched.';
                renderSmartCompactInsidePopover();
            });
            const bCan = mk('button', 'agy-sc-link', ru ? 'Отмена' : 'Cancel');
            bCan.type = 'button';
            bCan.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxSmartPendingCompactTxt = '';
                renderSmartCompactInsidePopover();
            });
            wBtns.append(bRep, bCopy, bCan);
            warn.append(wBtns);
            ctxPopover.append(warn);
        }

        if (ctxSmartStatusMsg || ctxSmartSavedDraft) {
            const st = mk('div', 'agy-sc-status');
            st.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;';
            st.append(mk('span', '', ctxSmartStatusMsg || (ru ? `Сохранён черновик (${ctxSmartSavedDraft.length} симв.)` : `Saved draft (${ctxSmartSavedDraft.length} chars)`)));
            if (ctxSmartSavedDraft) {
                const bRest = mk('button', 'agy-sc-link', ru ? '↩ Вернуть черновик' : '↩ Restore draft');
                bRest.type = 'button';
                bRest.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const ok = insertTextIntoActiveComposer(ctxSmartSavedDraft, { raw: true });
                    if (ok) {
                        ctxSmartSavedDraft = '';
                        try { sessionStorage.removeItem('agy_sc_saved_draft'); } catch (err) {}
                        ctxSmartStatusMsg = ru ? '✓ Черновик возвращён в поле ввода.' : '✓ Draft restored into chat input.';
                    } else {
                        try { navigator.clipboard.writeText(ctxSmartSavedDraft); } catch (err) {}
                        ctxSmartStatusMsg = ru ? 'Черновик скопирован в буфер (Ctrl+V).' : 'Draft copied to clipboard (Ctrl+V).';
                    }
                    renderSmartCompactInsidePopover();
                });
                st.append(bRest);
            }
            ctxPopover.append(st);
        }

        updateSmartCompactHeaderNumbers();
    }

    function isHsBusyStatus(st) {
        return ['running', 'enriching_media', 'reducing', 'verifying', 'rate_limit_wait'].includes(String(st || ''));
    }

    function formatShortTime(ts) {
        if (!ts || !Number.isFinite(Number(ts))) return '';
        try {
            const d = new Date(Number(ts));
            return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        } catch (e) { return ''; }
    }

    function formatEtaLabel(sec, ru) {
        const s = Math.max(0, Math.round(Number(sec || 0)));
        if (s < 5) return ru ? 'несколько сек' : 'a few sec';
        if (s < 60) return ru ? `~${s} сек` : `~${s}s`;
        const m = Math.floor(s / 60);
        const rem = s % 60;
        return rem > 0
            ? (ru ? `~${m} мин ${rem} сек` : `~${m}m ${rem}s`)
            : (ru ? `~${m} мин` : `~${m}m`);
    }

    function shortFileName(p) {
        const s = String(p || '').trim();
        if (!s) return '';
        const parts = s.split(/[/\\]/).filter(Boolean);
        return parts.length ? parts[parts.length - 1] : s;
    }

    function isPmOnboardDismissed(projectKey) {
        try { return localStorage.getItem('agy_pm_ob_skip_' + String(projectKey || 'global')) === '1'; }
        catch (e) { return false; }
    }

    function dismissPmOnboard(projectKey) {
        try { localStorage.setItem('agy_pm_ob_skip_' + String(projectKey || 'global'), '1'); }
        catch (e) {}
    }

    function stopHistorySyncPoll() {
        if (ctxChrHsPollTimer) {
            clearInterval(ctxChrHsPollTimer);
            ctxChrHsPollTimer = null;
        }
    }

    function startHistorySyncPoll() {
        if (ctxChrHsPollTimer) return;
        ctxChrHsPollTimer = setInterval(async () => {
            try {
                const convId = getActiveConversationId() || '';
                const pk = ctxChrData?.activeProjectKey || 'current';
                const r = await fetch(`http://127.0.0.1:39228/api/crossmem/history-sync/status?convId=${encodeURIComponent(convId)}&projectKey=${encodeURIComponent(pk)}&cb=${Date.now()}`, { cache: 'no-store' });
                const d = await r.json();
                if (!d || !d.ok) return;
                const st = d.state || null;
                ctxChrHsState = st;
                if (ctxChrData) ctxChrData.historySyncState = st;
                const busy = isHsBusyStatus(st?.status);
                const autoOn = Boolean(ctxChrData?.providerMode && ctxChrData.providerMode !== 'off' && ctxChrData.recordEnabled !== false);
                syncChronicleTopbarBadge(
                    ctxChrData?.noActiveChat ? 0 : (ctxChrData?.counts?.plane1 || 0),
                    autoOn,
                    Boolean(!ctxChrData?.noActiveChat && (ctxChrSyncing || isWatcherBusyForProject(ctxChrData?.watcher, ctxChrData?.activeProjectKey) || busy)),
                    ctxChrData?.noActiveChat ? '__no_chat__' : (ctxChrData?.activeProjectLabel || ''),
                    ctxChrData?.injectMode || 'on_demand',
                    ctxChrData?.noActiveChat ? null : (ctxChrData?.lastHookInjection || null)
                );
                if (!busy) {
                    stopHistorySyncPoll();
                }
                const ae = document.activeElement;
                const typing = ae && ctxPopover.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/i.test(ae.tagName);
                if (ctxChronicleMode && ctxPopover.classList.contains('open') && !typing) {
                    renderChronicleInsidePopover();
                }
            } catch (e) {}
        }, 850);
    }

    async function loadChroniclePreview(queryOverride) {
        if (queryOverride !== undefined) ctxChrPreviewQuery = String(queryOverride || '');
        ctxChrPreviewLoading = true;
        if (ctxChronicleMode && ctxPopover.classList.contains('open')) renderChronicleInsidePopover();
        try {
            const convId = getActiveConversationId() || '';
            const pk = ctxChrData?.activeProjectKey || 'current';
            const qs = new URLSearchParams({ convId, projectKey: pk, cb: String(Date.now()) });
            if (ctxChrPreviewQuery.trim()) qs.set('query', ctxChrPreviewQuery.trim());
            const r = await fetch('http://127.0.0.1:39228/api/crossmem/chronicle/preview?' + qs.toString(), { cache: 'no-store' });
            const d = await r.json();
            ctxChrPreviewData = (r.ok && d && d.ok) ? d : { ok: false, error: d?.error || ('HTTP ' + r.status) };
        } catch (err) {
            ctxChrPreviewData = { ok: false, error: String(err && err.message ? err.message : err) };
        } finally {
            ctxChrPreviewLoading = false;
            if (ctxChronicleMode && ctxPopover.classList.contains('open')) renderChronicleInsidePopover();
        }
    }

    async function scanHistorySyncNow() {
        const ru = isRuLocale();
        ctxChrHsScanning = true;
        if (ctxChronicleMode && ctxPopover.classList.contains('open')) renderChronicleInsidePopover();
        try {
            const convId = getActiveConversationId() || '';
            const pk = ctxChrData?.activeProjectKey || 'current';
            const qs = new URLSearchParams({
                convId,
                projectKey: pk,
                period: ctxChrHsPeriod || 'all',
                lang: ru ? 'ru' : 'en',
                cb: String(Date.now()),
            });
            if (ctxChrHsModel) qs.set('model', ctxChrHsModel);
            if (ctxChrHsConnId) qs.set('connectionId', ctxChrHsConnId);
            const r = await fetch('http://127.0.0.1:39228/api/crossmem/history-sync/scan?' + qs.toString(), { cache: 'no-store' });
            const d = await r.json();
            if (d && d.ok) {
                ctxChrHsScan = d;
                if (d.resumableState && (!ctxChrHsState || !isHsBusyStatus(ctxChrHsState.status))) {
                    ctxChrHsState = d.resumableState;
                }
            } else {
                ctxChrHsScan = { ok: false, error: d?.error || ('HTTP ' + r.status) };
            }
        } catch (err) {
            ctxChrHsScan = { ok: false, error: String(err && err.message ? err.message : err) };
        } finally {
            ctxChrHsScanning = false;
            if (ctxChronicleMode && ctxPopover.classList.contains('open')) renderChronicleInsidePopover();
        }
    }

    function syncProjectMemoryTopbarVisibility(explicitVal) {
        const enabled = explicitVal !== undefined
            ? Boolean(explicitVal)
            : (getToolkitSettings().projectMemoryEnabled === true);
        const btn = document.getElementById('agy-chronicle-topbar-btn');
        if (btn) {
            btn.classList.toggle('visible', enabled);
        }
        if (!enabled && ctxChronicleMode && ctxPopover.classList.contains('open')) {
            ctxChronicleMode = false;
            stopHistorySyncPoll();
            ctxPopover.classList.remove('open', 'is-smart-compact');
            syncNativePortalOverlay();
        }
        if (enabled && explicitVal === true) {
            void loadChronicleData(true);
        }
        return enabled;
    }
    window.__agy_sync_pm_visibility = syncProjectMemoryTopbarVisibility;

    function isWatcherBusyForProject(watcher, activeProjectKey) {
        const w = watcher || {};
        if (!activeProjectKey) return false;
        return Boolean(
            (w.crystallizing === true || (w.crystallizing === undefined && w.running))
            && (!w.activeProjectKey || w.activeProjectKey === activeProjectKey)
        );
    }

    function syncChronicleTopbarBadge(count, isAutoOn = false, isSyncing = false, projLabel = '', injectMode = 'on_demand', lastHook = null) {
        const badge = document.getElementById('agy-chronicle-topbar-count');
        const btn = document.getElementById('agy-chronicle-topbar-btn');
        const n = Math.max(0, Number(count || 0));
        if (badge) {
            if (n > 0) {
                badge.textContent = n > 99 ? '99+' : String(n);
                badge.style.display = 'inline-flex';
            } else {
                badge.style.display = 'none';
            }
        }
        if (btn) {
            const autoInject = Boolean(isAutoOn && injectMode !== 'on_demand');
            btn.classList.toggle('rec-sync', Boolean(isSyncing));
            btn.classList.toggle('rec-on', Boolean(autoInject && !isSyncing));
            btn.classList.toggle('rec-only', Boolean(!autoInject && !isSyncing));

            const hookTs = Number(lastHook?.ts || 0);
            if (hookTs > 0) {
                const isNewPulse = (ctxChrLastSeenHookTs > 0 && hookTs > ctxChrLastSeenHookTs)
                    || (ctxChrLastSeenHookTs === 0 && (Date.now() - hookTs) <= 25000);
                ctxChrLastSeenHookTs = Math.max(ctxChrLastSeenHookTs, hookTs);
                if (isNewPulse && autoInject) {
                    btn.classList.remove('rec-pulse');
                    void btn.offsetWidth;
                    btn.classList.add('rec-pulse');
                    if (ctxChrPulseTimer) clearTimeout(ctxChrPulseTimer);
                    ctxChrPulseTimer = setTimeout(() => { btn.classList.remove('rec-pulse'); }, 3800);
                }
            }

            const ru = isRuLocale();
            if (projLabel === '__no_chat__') {
                btn.title = ru
                    ? 'Память проекта: чат ещё не открыт\nОткройте диалог или нажмите, чтобы просмотреть проекты'
                    : 'Project Memory: no active chat\nOpen a conversation or click to browse projects';
                return;
            }
            const cleanLbl = !projLabel || projLabel === 'Global / No Workspace'
                ? (ru ? 'без папки проекта' : 'no workspace')
                : projLabel;
            const modeRu = isSyncing
                ? 'идёт разбор'
                : (autoInject
                    ? (injectMode === 'session_start' ? 'запись + на старте чата' : 'запись + подача каждый ход')
                    : (isAutoOn ? 'только запись' : 'на паузе'));
            const modeEn = isSyncing
                ? 'analyzing'
                : (autoInject
                    ? (injectMode === 'session_start' ? 'record + session start' : 'record + every turn')
                    : (isAutoOn ? 'record only' : 'paused'));
            const hookLine = hookTs > 0
                ? (ru
                    ? `\nПередано агенту: ${Number(lastHook.p1 || 0)} в фокусе · ${Number(lastHook.p2 || 0)} в фоне · ${formatShortTime(hookTs)}`
                    : `\nSent to agent: ${Number(lastHook.p1 || 0)} focus · ${Number(lastHook.p2 || 0)} background · ${formatShortTime(hookTs)}`)
                : '';
            btn.title = ru
                ? `Память проекта: «${cleanLbl}» (${modeRu})\nВ фокусе: ${n}${hookLine}`
                : `Project Memory: "${cleanLbl}" (${modeEn})\nIn focus: ${n}${hookLine}`;
        }
    }

    async function loadChronicleData(silent = false) {
        const pmEnabled = syncProjectMemoryTopbarVisibility();
        if (silent && !pmEnabled && !ctxChronicleMode) return;
        if (!silent) {
            ctxChrLoading = true;
            ctxChrError = '';
            renderContextPopover();
        }
        try {
            const convId = getActiveConversationId() || '';
            if (convId) ctxChrBrowseProjectKey = '';
            ctxChrLastConvId = convId;
            const reqProj = (!convId && ctxChrBrowseProjectKey) ? ctxChrBrowseProjectKey : 'current';
            const qs = `?convId=${encodeURIComponent(convId)}&projectKey=${encodeURIComponent(reqProj)}&cb=${Date.now()}`;
            const r = await fetch('http://127.0.0.1:39228/api/crossmem/chronicle' + qs, { cache: 'no-store' });
            const d = await r.json();
            if (!r.ok || !d.ok) throw new Error(d?.error || ('HTTP ' + r.status));
            ctxChrData = d;
            ctxChrHsState = d.historySyncState || null;
            const hsBusy = !d.noActiveChat && isHsBusyStatus(ctxChrHsState?.status);
            const cliActiveCount = Array.isArray(d.providerSettings?.routing?.cliEnabled) ? d.providerSettings.routing.cliEnabled.length : 0;
            const autoOn = Boolean(((d.providerMode && d.providerMode !== 'off') || cliActiveCount > 0) && d.recordEnabled !== false);
            const watcherBusyHere = !d.noActiveChat && isWatcherBusyForProject(d.watcher, d.activeProjectKey);
            const running = Boolean(ctxChrSyncing || watcherBusyHere || hsBusy);
            syncChronicleTopbarBadge(
                d.noActiveChat ? 0 : (d.counts?.plane1 || 0),
                autoOn,
                running,
                d.noActiveChat ? '__no_chat__' : (d.activeProjectLabel || ''),
                d.injectMode || 'on_demand',
                d.noActiveChat ? null : (d.lastHookInjection || null)
            );
            if (hsBusy) startHistorySyncPoll();
            // Auto-poll ONLY while background crystallizer is working on THIS active project!
            if (watcherBusyHere) {
                if (!ctxChrWatcherPollTimer) {
                    ctxChrWatcherPollTimer = setTimeout(() => {
                        ctxChrWatcherPollTimer = null;
                        void loadChronicleData(true);
                    }, 2500);
                }
            } else if (ctxChrWatcherPollTimer) {
                clearTimeout(ctxChrWatcherPollTimer);
                ctxChrWatcherPollTimer = null;
            }
        } catch (err) {
            if (!silent) ctxChrError = String(err && err.message ? err.message : err);
            const btnErr = document.getElementById('agy-chronicle-topbar-btn');
            if (btnErr && !ctxChrSyncing && !isHsBusyStatus(ctxChrHsState?.status)) {
                btnErr.classList.remove('rec-sync');
            }
        } finally {
            ctxChrLoading = false;
            if (!silent && ctxChronicleMode && ctxPopover.classList.contains('open')) {
                renderChronicleInsidePopover();
            }
        }
    }

    function getActiveModelSummary(ps, provMode, ru) {
        if (ps && ps.activeConnection && ps.activeConnection.label) {
            const m = ps.activeConnection.liveModel || ps.activeConnection.backgroundModel || '';
            return m ? `${ps.activeConnection.label} (${m})` : ps.activeConnection.label;
        }
        if (provMode === 'byok-gemini') {
            const m = ps?.liveModel || ps?.model || 'auto';
            const cliList = Array.isArray(ps?.routing?.cliEnabled) ? ps.routing.cliEnabled : [];
            return cliList.length ? `Gemini API (${m}) + CLI(${cliList.join('+')})` : `Google Gemini API (${m})`;
        }
        if (String(provMode || '').startsWith('cli:')) {
            const rk = String(provMode).slice(4);
            const cm = ps?.routing?.cliModels?.[rk] || '';
            return cm ? `${rk} CLI (${cm})` : `${rk} CLI`;
        }
        if (Array.isArray(ps?.routing?.cliEnabled) && ps.routing.cliEnabled.length > 0) {
            return `CLI (${ps.routing.cliEnabled.join('+')})`;
        }
        if (provMode === 'anthropic') return 'Anthropic API';
        if (provMode === 'openai-compat') return ru ? 'OpenAI-совместимый API' : 'OpenAI-compatible API';
        if (provMode === 'openrouter') return 'OpenAI-совместимый API';
        if (provMode === 'ollama') return ru ? 'Локальный сервер' : 'Local API';
        return ru ? 'не подключена' : 'not connected';
    }

    function renderChronicleInsidePopover() {
        const ru = isRuLocale();
        const prevScroll = ctxPopover.querySelector('.agy-sc-scroll');
        const prevTop = prevScroll ? prevScroll.scrollTop : 0;

        ctxPopover.classList.remove('is-lang-menu');
        ctxPopover.classList.add('is-smart-compact');
        positionDropdownUnderAnchor(ctxPopover, lastCtxAnchorEl, Math.min(560, window.innerWidth - 24));
        ctxPopover.replaceChildren();

        const mk = (tag, cls, txt) => {
            const n = document.createElement(tag);
            if (cls) n.className = cls;
            if (txt !== undefined) n.textContent = txt;
            return n;
        };

        const openModelsTab = () => {
            ctxChronicleMode = false;
            stopHistorySyncPoll();
            ctxPopover.classList.remove('open', 'is-smart-compact');
            syncNativePortalOverlay();
            if (typeof window.__agy_open_ai_models_tab === 'function') {
                window.__agy_open_ai_models_tab();
            }
        };

        const provMode = String(ctxChrData?.providerMode || 'off');
        const recEnabled = ctxChrData?.recordEnabled !== false;
        const injMode = String(ctxChrData?.injectMode || 'on_demand');
        const ps = ctxChrData?.providerSettings || {};
        const hasCliEnabled = Array.isArray(ps?.routing?.cliEnabled) && ps.routing.cliEnabled.length > 0;
        const isAutoOn = (provMode !== 'off' || hasCliEnabled) && recEnabled;
        const isInjectOn = isAutoOn && injMode !== 'on_demand';
        const counts = ctxChrData?.counts || { plane1: 0, plane2: 0, plane3: 0, archive: 0, total: 0 };
        const hsState = ctxChrHsState || ctxChrData?.historySyncState || null;
        const hsBusy = isHsBusyStatus(hsState?.status);
        const activePk = String(ctxChrData?.noActiveChat ? '' : (ctxChrData?.activeProjectKey || 'global-unassigned'));

        // 1. Calm minimal header
        const head = mk('div', 'agy-ctx-pop-head');
        head.style.flexShrink = '0';
        const hLeft = mk('span', 'agy-ctx-head-left');
        const iconStateCls = (ctxChrSyncing || hsBusy) ? ' rec-sync' : (isInjectOn ? ' rec-on' : ' rec-only');
        const titleWrap = mk('span', 'agy-sc-head-title agy-chr-topbar-btn' + iconStateCls);
        titleWrap.style.cssText = 'display:inline-flex;align-items:center;gap:6px;border:none;background:none;padding:0;';
        titleWrap.innerHTML = AGY_CHR_PEN_SVG;
        titleWrap.append(mk('span', '', ru ? 'Память проекта' : 'Project Memory'));
        hLeft.append(titleWrap);
        const chrBetaPill = mk('span', 'agy-sc-cache-tag', 'BETA');
        chrBetaPill.style.cssText = 'color:#fbbf24;border-color:rgba(251,191,36,0.38);background:rgba(245,158,11,0.12);font-weight:600;letter-spacing:0.04em;';
        chrBetaPill.title = ru ? 'Модуль активно дорабатывается' : 'Module under active development';
        hLeft.append(chrBetaPill);

        const modePillTxt = (provMode === 'off' && !hasCliEnabled)
            ? (ru ? 'Нет модели' : 'No model')
            : (isInjectOn ? (ru ? 'Авто' : 'Auto') : (recEnabled ? (ru ? 'Только запись' : 'Record only') : (ru ? 'Пауза' : 'Paused')));
        const modePill = mk('span', 'agy-sc-cache-tag', modePillTxt);
        modePill.title = ru
            ? (isInjectOn ? 'Фоновая запись и автоматическая подача контекста агенту' : 'Только фоновая запись — в промпт агента не подмешивается')
            : (isInjectOn ? 'Recording & auto-injecting context to agent' : 'Background recording only');
        hLeft.append(modePill);

        const memPol = ctxChrData?.memoryPolicy || {
            scope: 'project',
            isChatIsolated: false,
            hasSession: Boolean(getActiveConversationId()),
            hostSource: 'agy',
            availableExternalSources: ['codex', 'claude'],
            configuredIncludeExternal: true,
            configuredExternalSources: ['codex', 'claude'],
            includeExternal: true,
            externalSources: ['codex', 'claude'],
            allowedSources: ['agy', 'codex', 'claude'],
        };
        if (memPol.isChatIsolated) {
            const isoPill = mk('span', 'agy-sc-cache-tag agy-pm-iso-pill', ru ? 'Только чат' : 'This chat');
            isoPill.title = ru
                ? 'Изолированная память: только этот диалог, без соседних чатов и внешних сред'
                : 'Isolated memory: this chat only, no sibling chats or external IDEs';
            hLeft.append(isoPill);
        }

        const hRight = mk('span', 'agy-ctx-head-right');
        const syncBtn = mk('button', 'agy-pm-icon-btn', ctxChrSyncing ? '…' : '↻');
        syncBtn.type = 'button';
        syncBtn.disabled = ctxChrSyncing || Boolean(ctxChrData?.noActiveChat || ctxChrData?.browsingProject);
        syncBtn.title = (ctxChrData?.noActiveChat || ctxChrData?.browsingProject)
            ? (ru ? 'Откройте чат, чтобы обновить память' : 'Open a chat to update memory')
            : (ru ? 'Обновить память из текущего чата' : 'Update memory from current chat');
        syncBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const convId = getActiveConversationId() || '';
            ctxChrSyncing = true; ctxChrMsg = '';
            renderChronicleInsidePopover();
            try {
                const r = await fetch('http://127.0.0.1:39228/api/crossmem/chronicle/extract', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ convId, lang: ru ? 'ru' : 'en', interactive: true })
                });
                const d = await r.json();
                ctxChrMsg = d && d.ok
                    ? (ru ? `✓ Обновлено тем: ${d.appliedCount || 0}.` : `✓ Updated ${d.appliedCount || 0} topics.`)
                    : ((d && d.error) || 'Error');
            } catch (err) {
                ctxChrMsg = String(err && err.message ? err.message : err);
            } finally {
                ctxChrSyncing = false;
                await loadChronicleData(false);
            }
        });

        const cfgBtn = mk('button', 'agy-pm-icon-btn' + (ctxChrSettingsOpen ? ' active' : ''), '⚙');
        cfgBtn.type = 'button';
        cfgBtn.title = ru ? 'Режим подачи контекста и сборка истории' : 'Context mode & history sync';
        cfgBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            ctxChrSettingsOpen = !ctxChrSettingsOpen;
            if (ctxChrSettingsOpen) ctxChrAssignOpen = false;
            renderChronicleInsidePopover();
        });

        const closeEl = mk('span', 'agy-ctx-pop-close', '✕');
        closeEl.addEventListener('click', (e) => {
            e.stopPropagation();
            ctxChronicleMode = false;
            stopHistorySyncPoll();
            ctxPopover.classList.remove('open', 'is-smart-compact');
            syncNativePortalOverlay();
        });
        hRight.append(syncBtn, cfgBtn, closeEl);
        head.append(hLeft, hRight);
        ctxPopover.append(head);

        if (ctxChrLoading && !ctxChrData) {
            ctxPopover.append(mk('p', 'agy-sc-intro', ru ? 'Загружаю память проекта…' : 'Loading project memory…'));
            return;
        }
        if (ctxChrError && !ctxChrData) {
            const b = mk('div', 'agy-sc-banner');
            b.append(mk('span', '', ctxChrError));
            const rt = mk('button', 'agy-sc-btn sm', ru ? 'Повторить' : 'Retry');
            rt.type = 'button';
            rt.addEventListener('click', (e) => { e.stopPropagation(); void loadChronicleData(false); });
            b.append(rt);
            ctxPopover.append(b);
            return;
        }

        const saveProvPatch = async (patch, okText) => {
            ctxChrProvBusy = true;
            try {
                const r = await fetch('http://127.0.0.1:39228/api/crossmem/providers', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(patch)
                });
                const d = await r.json();
                if (!r.ok || !d.ok) {
                    ctxChrMsg = d?.error || ('HTTP ' + r.status);
                    return false;
                }
                if (okText) ctxChrMsg = okText;
                return true;
            } catch (err) {
                ctxChrMsg = String(err && err.message ? err.message : err);
                return false;
            } finally {
                ctxChrProvBusy = false;
                await loadChronicleData(false);
            }
        };

        const openHistoryWizard = () => {
            ctxChrSettingsOpen = false;
            ctxChrAssignOpen = false;
            ctxChrSelectedId = '';
            ctxChrPreviewOpen = false;
            ctxChrAddOpen = false;
            ctxChrWizardOpen = true;
            ctxChrMsg = '';
            renderChronicleInsidePopover();
            if (isHsBusyStatus(hsState?.status)) {
                startHistorySyncPoll();
            } else if (!ctxChrHsScan && !ctxChrHsScanning && hsState?.status !== 'review_ready') {
                void scanHistorySyncNow();
            }
        };

        const openContextInspector = (tab = 'current') => {
            ctxChrSettingsOpen = false;
            ctxChrAssignOpen = false;
            ctxChrSelectedId = '';
            ctxChrWizardOpen = false;
            ctxChrAddOpen = false;
            ctxChrPreviewOpen = true;
            ctxChrPreviewTab = tab;
            ctxChrMsg = '';
            void loadChroniclePreview();
        };

        // Compact ⚙ Settings drawer (zero duplicate provider form!)
        if (ctxChrSettingsOpen) {
            const pb = mk('div', 'agy-chr-panel-box');
            pb.addEventListener('click', (e) => e.stopPropagation());
            pb.append(mk('strong', '', ru ? 'Режим работы памяти' : 'Memory mode'));

            const modeAuto = mk('div', 'agy-pm-mode-card' + (isInjectOn ? ' active' : ''));
            const maTop = mk('div', '');
            maTop.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;';
            const maTitleWrap = mk('span', '');
            maTitleWrap.style.cssText = 'display:inline-flex;align-items:center;gap:6px;';
            maTitleWrap.append(
                mk('strong', '', (isInjectOn ? '● ' : '○ ') + (ru ? 'Запись + подача агенту' : 'Record + send to agent')),
                mkHelpTip(ru ? 'Запись + подача агенту' : 'Record + send to agent', chrT('tipModeInject'))
            );
            maTop.append(maTitleWrap);
            modeAuto.append(maTop, mk('div', 'agy-pm-sub', ru
                ? 'Сохраняет решения в фоне и подкладывает только нужное (дельта · 0% квоты IDE).'
                : 'Records decisions in background & injects only relevant deltas (0% IDE quota).'));

            const freqRow = mk('div', 'agy-sc-pills');
            freqRow.style.cssText = 'align-self:flex-start;display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;';
            for (const [fv, fl, tipK] of [
                ['every_turn', ru ? 'Каждый ход' : 'Every turn', 'tipModeEvery'],
                ['session_start', ru ? 'На старте чата' : 'Session start', 'tipModeStart'],
            ]) {
                const fb = mk('button', 'agy-sc-pill' + (isInjectOn && injMode === fv ? ' on-keep' : ''), fl);
                fb.type = 'button';
                fb.disabled = ctxChrProvBusy;
                fb.addEventListener('click', (e) => {
                    e.stopPropagation();
                    void saveProvPatch({ recordEnabled: true, injectMode: fv }, ru
                        ? (fv === 'every_turn' ? '✓ Включена подача контекста на каждый ход.' : '✓ Контекст передаётся на старте нового чата.')
                        : '✓ Updated auto-context mode.');
                });
                freqRow.append(fb, mkHelpTip(fl, chrT(tipK)));
            }
            modeAuto.append(freqRow);
            if (isInjectOn && injMode === 'every_turn') {
                const freshWrap = mk('div', '');
                freshWrap.style.cssText = 'display:flex;align-items:center;gap:6px;padding:2px 2px 0;';
                freshWrap.addEventListener('click', (e) => e.stopPropagation());
                const freshRow = mk('label', '');
                freshRow.style.cssText = 'display:inline-flex;align-items:center;gap:6px;font-size:11px;cursor:pointer;color:var(--muted-foreground,#9aa0a6);';
                const freshChk = document.createElement('input');
                freshChk.type = 'checkbox';
                freshChk.checked = Boolean(ps?.waitForFreshMemory);
                freshChk.disabled = ctxChrProvBusy;
                freshChk.addEventListener('change', (e) => {
                    e.stopPropagation();
                    void saveProvPatch(
                        { waitForFreshMemory: freshChk.checked },
                        ru
                            ? (freshChk.checked ? '✓ Включено ожидание свежей записи памяти (до 3 с).' : '✓ Мгновенная подача контекста без ожидания.')
                            : (freshChk.checked ? '✓ Enabled fresh-memory wait (up to 3s).' : '✓ Instant context delivery.')
                    );
                });
                const freshLbl = ru
                    ? 'Ждать свежую запись памяти перед новым ходом (до 3 с)'
                    : 'Wait for fresh memory write before next turn (up to 3s)';
                freshRow.append(freshChk, document.createTextNode(freshLbl));
                freshWrap.append(freshRow, mkHelpTip(freshLbl, chrT('tipWaitFresh')));
                modeAuto.append(freshWrap);
            }
            modeAuto.addEventListener('click', () => {
                if (isInjectOn || ctxChrProvBusy) return;
                void saveProvPatch({ recordEnabled: true, injectMode: 'every_turn' }, ru ? '✓ Включена запись и подача контекста агенту.' : '✓ Enabled record + auto-context.');
            });

            const modeRecOnly = mk('div', 'agy-pm-mode-card' + (!isInjectOn && recEnabled ? ' active' : ''));
            const mrHead = mk('div', '');
            mrHead.style.cssText = 'display:inline-flex;align-items:center;gap:6px;';
            mrHead.append(
                mk('strong', '', (!isInjectOn && recEnabled ? '● ' : '○ ') + (ru ? 'Только запись' : 'Record only')),
                mkHelpTip(ru ? 'Только запись' : 'Record only', chrT('tipModeRecOnly'))
            );
            modeRecOnly.append(
                mrHead,
                mk('div', 'agy-pm-sub', ru
                    ? 'Ведёт карточки в фоне, но не подмешивает в чат автоматически (только если агент сам спросит).'
                    : 'Records cards silently without injecting into prompts automatically (only if the agent asks via MCP).')
            );
            modeRecOnly.addEventListener('click', () => {
                if ((!isInjectOn && recEnabled) || ctxChrProvBusy) return;
                void saveProvPatch({ recordEnabled: true, injectMode: 'on_demand' }, ru ? '✓ Режим «Только запись» (авто-подача выключена).' : '✓ Record-only mode.');
            });

            const footRow = mk('div', '');
            footRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:2px;';
            const wizWrap = mk('span', '');
            wizWrap.style.cssText = 'display:inline-flex;align-items:center;gap:5px;';
            const btnWiz = mk('button', 'agy-sc-btn sm', ru ? '↻ Собрать из всей истории…' : '↻ Build from full history…');
            btnWiz.type = 'button';
            btnWiz.disabled = Boolean(ctxChrData?.noActiveChat);
            if (ctxChrData?.noActiveChat) {
                btnWiz.title = ru ? 'Откройте чат или выберите проект для просмотра' : 'Open a chat or pick a project first';
            }
            btnWiz.addEventListener('click', (e) => { e.stopPropagation(); if (!btnWiz.disabled) openHistoryWizard(); });
            wizWrap.append(btnWiz, mkHelpTip(ru ? 'Собрать из всей истории' : 'Build from full history', chrT('tipHistorySync')));

            const pauseWrap = mk('span', '');
            pauseWrap.style.cssText = 'display:inline-flex;align-items:center;gap:5px;';
            const btnPause = mk('button', 'agy-sc-link', recEnabled ? (ru ? 'Поставить на паузу' : 'Pause recording') : (ru ? 'Возобновить запись' : 'Resume recording'));
            btnPause.type = 'button';
            btnPause.addEventListener('click', (e) => {
                e.stopPropagation();
                void saveProvPatch({ recordEnabled: !recEnabled }, !recEnabled
                    ? (ru ? '✓ Фоновая запись возобновлена.' : '✓ Recording resumed.')
                    : (ru ? 'Фоновая запись на паузе.' : 'Recording paused.'));
            });
            pauseWrap.append(btnPause, mkHelpTip(ru ? 'Пауза записи' : 'Pause recording', chrT('tipModePause')));
            footRow.append(wizWrap, pauseWrap);

            const modelLink = mk('button', 'agy-sc-link',
                (ru ? 'Модель: ' : 'Model: ') + getActiveModelSummary(ps, provMode, ru) + (ru ? ' · настроить ↗' : ' · settings ↗'));
            modelLink.type = 'button';
            modelLink.style.cssText = 'text-align:left;padding:3px 0 0;font-size:10.5px;color:#34d399;';
            modelLink.addEventListener('click', (e) => { e.stopPropagation(); openModelsTab(); });

            pb.append(modeAuto, modeRecOnly, footRow, modelLink);
            ctxPopover.append(pb);
        }

        const runAct = async (payload, okMsg) => {
            try {
                const r = await fetch('http://127.0.0.1:39228/api/crossmem/chronicle/action', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...payload, convId: getActiveConversationId() || '' })
                });
                const d = await r.json();
                if (d && d.ok && okMsg) ctxChrMsg = okMsg;
                else if (d && d.blocked === 'open_defects') {
                    ctxChrMsg = ru
                        ? `Нельзя закрыть тему: есть незакрытые дефекты (${d.openDefectsCount || 1}). Сначала отметьте их закрытыми.`
                        : `Cannot archive while ${d.openDefectsCount || 1} defect(s) remain open.`;
                } else if (d && !d.ok) {
                    ctxChrMsg = d.error || 'Error';
                }
            } catch (err) { ctxChrMsg = String(err.message || err); }
            await loadChronicleData(false);
        };

        const KIND_LBL = ru
            ? { topic: 'Задача', decision: 'Решение', fact: 'Факт', handoff: 'Итог', exploration: 'Идея' }
            : { topic: 'Task', decision: 'Decision', fact: 'Fact', handoff: 'Handoff', exploration: 'Idea' };
        const REL_LBL = ru
            ? { subtopic_of: 'подтема', parent_of: 'родитель', interacts: 'связано', depends_on: 'зависит от', supersedes: 'заменило', superseded_by: 'заменено', defect_of: 'баг', conflicts_with: 'конфликт' }
            : { subtopic_of: 'subtopic', parent_of: 'parent', interacts: 'related', depends_on: 'depends on', supersedes: 'supersedes', superseded_by: 'replaced by', defect_of: 'bug of', conflicts_with: 'conflicts' };

        const allCards = ['plane1', 'plane2', 'plane3', 'archive'].flatMap((pk) =>
            (Array.isArray(ctxChrData?.[pk]) ? ctxChrData[pk] : []).map((card) => ({ card, plane: pk }))
        );
        const cardTitleById = new Map(allCards.map((x) => [x.card.topicId, x.card.title]));

        // ============================================================
        // SCREEN A: 3-step Project History Sync Wizard
        // ============================================================
        if (ctxChrWizardOpen) {
            const dHead = mk('div', 'agy-pm-detail-head');
            const backBtn = mk('button', 'agy-sc-link', ru ? '← Назад' : '← Back');
            backBtn.type = 'button';
            backBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxChrWizardOpen = false;
                renderChronicleInsidePopover();
            });
            dHead.append(backBtn, mk('strong', '', ru ? 'Сборка из всей истории проекта' : 'Build from full project history'));
            ctxPopover.append(dHead);

            const stStatus = String(hsState?.status || '');
            const scroll = mk('div', 'agy-sc-scroll');
            scroll.addEventListener('wheel', (e) => { e.stopPropagation(); }, { passive: true });

            if (isHsBusyStatus(stStatus) || stStatus === 'paused') {
                // Step 2: Live Progress Bar + Pause / Resume / Cancel
                const box = mk('div', 'agy-sc-card');
                const stageMap = ru
                    ? {
                        enriching_media: `Распознаю важные файлы (${hsState.mediaEnriched || 0}/${hsState.mediaTotalToEnrich || 0})…`,
                        running: 'Разбираю историю проекта по пакетам…',
                        rate_limit_wait: `Лимит модели — пауза ${hsState.rateLimitWaitSec || 0} сек…`,
                        reducing: 'Объединяю дубли и связываю темы…',
                        verifying: 'Проверяю статусы тем через Decision 1…',
                        paused: 'Сборка на паузе (прогресс сохранён на диск)',
                    }
                    : {
                        enriching_media: `Recognizing key files (${hsState.mediaEnriched || 0}/${hsState.mediaTotalToEnrich || 0})…`,
                        running: 'Analyzing project history in batches…',
                        rate_limit_wait: `Model rate limit — waiting ${hsState.rateLimitWaitSec || 0}s…`,
                        reducing: 'Deduplicating & linking topics…',
                        verifying: 'Verifying statuses with Decision 1…',
                        paused: 'Paused (checkpoint saved to disk)',
                    };
                const topRow = mk('div', 'agy-sc-card-top');
                topRow.append(
                    mk('div', 'agy-sc-title', stageMap[stStatus] || stStatus),
                    mk('strong', '', `${Number(hsState.percent || 0)}%`)
                );
                const trk = mk('div', 'agy-hs-track');
                const fl = mk('div', 'agy-hs-fill' + (stStatus === 'rate_limit_wait' || stStatus === 'paused' ? ' wait' : ''));
                fl.style.width = `${Math.max(stStatus === 'paused' ? 0 : 4, Math.min(100, Number(hsState.percent || 0)))}%`;
                trk.append(fl);

                const curTitle = hsState.currentSessionTitle ? ` · «${hsState.currentSessionTitle.slice(0, 46)}»` : '';
                const curSrc = hsState.currentSource ? ` · ${String(hsState.currentSource).toUpperCase()}` : '';
                const l1 = mk('div', 'agy-sc-preview', ru
                    ? `Пакет ${Math.min(Number(hsState.totalChunks || 0), Number(hsState.completedChunks || 0) + (isHsBusyStatus(stStatus) ? 1 : 0))} из ${Number(hsState.totalChunks || 0)}${curTitle}${curSrc}`
                    : `Batch ${Math.min(Number(hsState.totalChunks || 0), Number(hsState.completedChunks || 0) + (isHsBusyStatus(stStatus) ? 1 : 0))} of ${Number(hsState.totalChunks || 0)}${curTitle}${curSrc}`);
                const chunkK = hsState.chunkCharsBudget ? ` · пакет ~${Math.round(hsState.chunkCharsBudget / 1000)}k симв.` : '';
                const etaStr = isHsBusyStatus(stStatus) ? ` · ${ru ? 'осталось' : 'ETA'} ${formatEtaLabel(hsState.etaSec, ru)}` : '';
                const l2 = mk('div', 'agy-sc-scope-hint', ru
                    ? `Модель: ${hsState.modelLabel || hsState.model || '—'} · Найдено тем: ${Number(hsState.topicsFound || 0)}${chunkK}${etaStr}`
                    : `Model: ${hsState.modelLabel || hsState.model || '—'} · Topics found: ${Number(hsState.topicsFound || 0)}${etaStr}`);
                box.append(topRow, trk, l1, l2);
                if (hsState.error) {
                    const er = mk('div', 'agy-sc-banner', hsState.error);
                    box.append(er);
                }
                const note = mk('div', 'agy-sc-scope-hint', ru
                    ? 'Окно можно закрыть — сборка продолжится в фоне (в шапке крутятся песочные часы). В базу ничего не запишется до вашего подтверждения.'
                    : 'You can close this window — sync keeps running in the background. Nothing writes to the database until you approve.');
                box.append(note);

                const actRow = mk('div', 'agy-sc-card-foot');
                actRow.style.justifyContent = 'flex-end';
                const btnCancel = mk('button', 'agy-sc-btn sm', ru ? 'Отменить' : 'Cancel');
                btnCancel.type = 'button';
                btnCancel.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    stopHistorySyncPoll();
                    await fetch('http://127.0.0.1:39228/api/crossmem/history-sync/cancel', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ projectKey: activePk })
                    });
                    ctxChrHsState = null;
                    if (ctxChrData) ctxChrData.historySyncState = null;
                    ctxChrHsScan = null;
                    renderChronicleInsidePopover();
                    void scanHistorySyncNow();
                });
                if (stStatus === 'paused') {
                    const btnRes = mk('button', 'agy-sc-btn sm primary', ru ? '▶ Продолжить' : '▶ Resume');
                    btnRes.type = 'button';
                    btnRes.addEventListener('click', async (e) => {
                        e.stopPropagation();
                        btnRes.disabled = true;
                        const r = await fetch('http://127.0.0.1:39228/api/crossmem/history-sync/start', {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                convId: getActiveConversationId() || '',
                                sessionUid: ctxChrData?.activeSessionUid || '',
                                projectKey: activePk,
                                resume: true,
                                lang: ru ? 'ru' : 'en'
                            })
                        });
                        const d = await r.json().catch(() => ({}));
                        if (d?.state) ctxChrHsState = d.state;
                        startHistorySyncPoll();
                        renderChronicleInsidePopover();
                    });
                    actRow.append(btnCancel, btnRes);
                } else {
                    const btnPause = mk('button', 'agy-sc-btn sm', ru ? '⏸ Пауза' : '⏸ Pause');
                    btnPause.type = 'button';
                    btnPause.addEventListener('click', async (e) => {
                        e.stopPropagation();
                        btnPause.disabled = true;
                        const r = await fetch('http://127.0.0.1:39228/api/crossmem/history-sync/pause', {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ projectKey: activePk })
                        });
                        const d = await r.json().catch(() => ({}));
                        stopHistorySyncPoll();
                        if (d?.state) ctxChrHsState = d.state;
                        renderChronicleInsidePopover();
                    });
                    actRow.append(btnCancel, btnPause);
                }
                box.append(actRow);
                scroll.append(box);
                ctxPopover.append(scroll);
            } else if (stStatus === 'review_ready' && Array.isArray(hsState?.draftItems)) {
                // Step 3: Human Approval Review Screen
                const items = hsState.draftItems;
                const getItemAct = (it) => String(ctxChrHsDecisions[it.id]?.action || it.recommendedAction || 'keep');
                const grpNew = items.filter((x) => (x.group || 'new') === 'new');
                const grpUpd = items.filter((x) => x.group === 'update');
                const grpArch = items.filter((x) => x.group === 'archive');
                if (ctxChrHsReviewTab === 'new' && !grpNew.length) {
                    ctxChrHsReviewTab = grpUpd.length ? 'update' : (grpArch.length ? 'archive' : 'new');
                } else if (ctxChrHsReviewTab === 'update' && !grpUpd.length) {
                    ctxChrHsReviewTab = grpNew.length ? 'new' : (grpArch.length ? 'archive' : 'update');
                } else if (ctxChrHsReviewTab === 'archive' && !grpArch.length) {
                    ctxChrHsReviewTab = grpNew.length ? 'new' : (grpUpd.length ? 'update' : 'archive');
                }

                const hintRow = mk('div', 'agy-pm-status-strip');
                hintRow.append(mk('span', '', ru
                    ? 'Проверьте черновик — в базу ещё ничего не записано. Закреплённые темы защищены.'
                    : 'Review draft before saving — nothing written yet. Pinned cards are protected.'));
                if (hsState.decisionVerified) {
                    hintRow.append(mk('span', 'agy-sc-tag active', ru ? '✓ Проверено Decision 1' : '✓ Decision 1 checked'));
                }
                ctxPopover.append(hintRow);

                const rTabs = mk('div', 'agy-sc-pills');
                rTabs.style.alignSelf = 'flex-start';
                for (const [gk, gl] of [
                    ['new', ru ? `Новые (${grpNew.length})` : `New (${grpNew.length})`],
                    ['update', ru ? `Обновления (${grpUpd.length})` : `Updates (${grpUpd.length})`],
                    ['archive', ru ? `В архив (${grpArch.length})` : `Archive (${grpArch.length})`],
                ]) {
                    const tb = mk('button', 'agy-sc-pill' + (ctxChrHsReviewTab === gk ? ' on-keep' : ''), gl);
                    tb.type = 'button';
                    tb.addEventListener('click', (e) => { e.stopPropagation(); ctxChrHsReviewTab = gk; renderChronicleInsidePopover(); });
                    rTabs.append(tb);
                }
                ctxPopover.append(rTabs);

                const shown = ctxChrHsReviewTab === 'update' ? grpUpd : (ctxChrHsReviewTab === 'archive' ? grpArch : grpNew);
                if (!shown.length) {
                    const em = mk('div', 'agy-sc-card');
                    em.append(mk('div', 'agy-sc-preview', ru ? 'В этой вкладке пусто.' : 'No items in this group.'));
                    scroll.append(em);
                }
                for (const it of shown) {
                    const dec = ctxChrHsDecisions[it.id] || {};
                    const act = getItemAct(it);
                    const isEd = ctxChrHsEditId === it.id;
                    const card = mk('div', 'agy-sc-card agy-hs-review-card' + (it.uncertain ? ' uncertain' : '') + (act === 'drop' ? ' is-drop' : ''));
                    const top = mk('div', 'agy-sc-card-top');
                    top.append(mk('div', 'agy-sc-title', dec.title ?? it.title));
                    const tg = mk('span', '');
                    tg.style.cssText = 'display:inline-flex;gap:4px;align-items:center;flex-shrink:0;';
                    if (typeof it.decisionProbClosed === 'number') {
                        const cls = it.uncertain ? 'todo' : (it.decisionProbClosed >= 78 ? 'done' : 'active');
                        const lbl = it.uncertain
                            ? (ru ? `⚠ ${it.decisionProbClosed}%` : `⚠ ${it.decisionProbClosed}%`)
                            : (it.decisionProbClosed >= 78 ? (ru ? `Закрыто ${it.decisionProbClosed}%` : `Done ${it.decisionProbClosed}%`) : (ru ? `Актуально ${it.decisionProbActive}%` : `Active ${it.decisionProbActive}%`));
                        const dp = mk('span', 'agy-sc-tag ' + cls, lbl);
                        if (it.decisionNote) dp.title = it.decisionNote;
                        tg.append(dp);
                    }
                    tg.append(mk('span', 'agy-sc-tag ' + (it.kind === 'decision' ? 'decision' : (it.kind === 'exploration' ? 'idea' : 'active')), KIND_LBL[it.kind] || it.kind));
                    top.append(tg);
                    card.append(top);

                    if (!isEd) {
                        const sum = dec.layer2Summary ?? it.layer2Summary;
                        if (sum) card.append(mk('div', 'agy-sc-preview', sum));
                    } else {
                        const ed = mk('div', 'agy-sc-edit');
                        const tIn = mk('input', 'agy-sc-input'); tIn.type = 'text'; tIn.value = dec.title ?? it.title;
                        const sIn = mk('textarea', 'agy-sc-ta'); sIn.value = dec.layer2Summary ?? it.layer2Summary;
                        const ea = mk('div', 'agy-sc-edit-actions');
                        const bOk = mk('button', 'agy-sc-btn sm primary', ru ? 'Готово' : 'Done');
                        bOk.type = 'button';
                        bOk.addEventListener('click', (e) => {
                            e.stopPropagation();
                            ctxChrHsDecisions[it.id] = { ...(ctxChrHsDecisions[it.id] || {}), title: tIn.value.trim() || it.title, layer2Summary: sIn.value.trim() };
                            ctxChrHsEditId = '';
                            renderChronicleInsidePopover();
                        });
                        ea.append(mk('span', '', ''), bOk);
                        ed.append(tIn, sIn, ea);
                        card.append(ed);
                    }

                    const fr = mk('div', 'agy-sc-card-foot');
                    const pills = mk('div', 'agy-sc-pills');
                    for (const [av, al, ac] of [
                        ['keep', ru ? 'Оставить' : 'Keep', 'on-keep'],
                        ['archive', ru ? 'В архив' : 'Archive', 'on-brief'],
                        ['drop', ru ? 'Убрать' : 'Drop', 'on-drop'],
                    ]) {
                        const pb = mk('button', 'agy-sc-pill' + (act === av ? ' ' + ac : ''), al);
                        pb.type = 'button';
                        pb.addEventListener('click', (e) => {
                            e.stopPropagation();
                            ctxChrHsDecisions[it.id] = { ...(ctxChrHsDecisions[it.id] || {}), action: av };
                            renderChronicleInsidePopover();
                        });
                        pills.append(pb);
                    }
                    const mr = mk('span', 'agy-sc-meta-right');
                    const mp = [];
                    if (it.canonFacts?.length) mp.push(ru ? `${it.canonFacts.length} ф.` : `${it.canonFacts.length}f`);
                    if (it.openDefects?.length) mp.push(`!${it.openDefects.length}`);
                    if (it.relatedTitles?.length) mp.push(ru ? `${it.relatedTitles.length} св.` : `${it.relatedTitles.length}L`);
                    if (mp.length) mr.append(mk('span', '', mp.join(' · ')));
                    const bEd = mk('button', 'agy-sc-link', isEd ? '⌃' : '✎');
                    bEd.type = 'button';
                    bEd.addEventListener('click', (e) => { e.stopPropagation(); ctxChrHsEditId = isEd ? '' : it.id; renderChronicleInsidePopover(); });
                    mr.append(bEd);
                    fr.append(pills, mr);
                    card.append(fr);
                    scroll.append(card);
                }
                ctxPopover.append(scroll);

                const applyCnt = items.filter((it) => getItemAct(it) !== 'drop').length;
                const foot = mk('div', 'agy-sc-foot');
                const bDisc = mk('button', 'agy-sc-link', ru ? 'Отменить черновик' : 'Discard draft');
                bDisc.type = 'button';
                bDisc.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    await fetch('http://127.0.0.1:39228/api/crossmem/history-sync/cancel', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ projectKey: activePk })
                    });
                    ctxChrHsState = null;
                    ctxChrHsDecisions = Object.create(null);
                    ctxChrWizardOpen = false;
                    await loadChronicleData(false);
                });
                const bApply = mk('button', 'agy-sc-btn primary', ru ? `Применить (${applyCnt})` : `Apply (${applyCnt})`);
                bApply.type = 'button';
                bApply.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    bApply.disabled = true;
                    try {
                        const r = await fetch('http://127.0.0.1:39228/api/crossmem/history-sync/apply', {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                convId: getActiveConversationId() || '',
                                sessionUid: ctxChrData?.activeSessionUid || '',
                                projectKey: activePk,
                                mode: hsState.mode || ctxChrHsMode,
                                decisions: ctxChrHsDecisions
                            })
                        });
                        const d = await r.json();
                        if (d && d.ok) {
                            ctxChrHsDecisions = Object.create(null);
                            ctxChrHsState = d.state || null;
                            ctxChrWizardOpen = false;
                            dismissPmOnboard(activePk);
                            ctxChrMsg = ru
                                ? `✓ Применено: +${d.created || 0} новых · ${d.updated || 0} обновл. · ${d.archived || 0} в архив · ${d.linked || 0} связей.`
                                : `✓ Applied: +${d.created || 0} new · ${d.updated || 0} updated · ${d.archived || 0} archived · ${d.linked || 0} links.`;
                            await loadChronicleData(false);
                        } else {
                            ctxChrMsg = d?.error || 'Error';
                            renderChronicleInsidePopover();
                        }
                    } catch (err) {
                        ctxChrMsg = String(err.message || err);
                        renderChronicleInsidePopover();
                    } finally { bApply.disabled = false; }
                });
                foot.append(bDisc, bApply);
                ctxPopover.append(foot);
            } else {
                // Step 1: Setup & instant local forecast
                const box = mk('div', 'agy-sc-card');
                box.append(mk('div', 'agy-sc-preview', ru
                    ? 'Прочитает все чаты этого проекта (AntiGravity, Codex, Claude) в хронологическом порядке, соберёт черновик тем и связей и покажет вам на проверку.'
                    : 'Reads all chats for this project chronologically across AntiGravity, Codex & Claude and builds a draft for your approval.'));

                if (hsState?.status === 'applied' && hsState.appliedSummary) {
                    const as = hsState.appliedSummary;
                    const note = mk('div', 'agy-sc-scope-hint', ru
                        ? `Последняя сборка: +${as.created || 0} новых, ${as.updated || 0} обновл., ${as.linked || 0} связей. Можно повторить в любой момент.`
                        : `Last sync: +${as.created || 0} new, ${as.updated || 0} updated, ${as.linked || 0} links.`);
                    note.style.color = '#34d399';
                    box.append(note);
                }

                // Period
                box.append(mk('div', 'agy-sc-lbl', ru ? 'Период истории' : 'History period'));
                const pPills = mk('div', 'agy-sc-pills');
                pPills.style.alignSelf = 'flex-start';
                for (const [pv, pl] of [
                    ['30d', ru ? '30 дней' : '30 days'],
                    ['90d', ru ? '90 дней' : '90 days'],
                    ['all', ru ? 'Вся история' : 'All history'],
                ]) {
                    const pb = mk('button', 'agy-sc-pill' + (ctxChrHsPeriod === pv ? ' on-keep' : ''), pl);
                    pb.type = 'button';
                    pb.addEventListener('click', (e) => {
                        e.stopPropagation();
                        ctxChrHsPeriod = pv;
                        void scanHistorySyncNow();
                    });
                    pPills.append(pb);
                }
                box.append(pPills);

                // Model selector (active default + named connections + Gemini options)
                box.append(mk('div', 'agy-sc-lbl', ru ? 'Модель для сборки' : 'Model for sync'));
                const mSel = mk('select', 'agy-chr-select');
                mSel.style.width = '100%';
                const curVal = ctxChrHsConnId ? `conn:${ctxChrHsConnId}` : (ctxChrHsModel ? `model:${ctxChrHsModel}` : 'default');
                const opts = [['default', (ru ? 'По умолчанию: ' : 'Default: ') + getActiveModelSummary(ps, provMode, ru)]];
                if (Number(ps.geminiKeyCount || 0) > 0) {
                    opts.push(['model:gemini-3.5-flash-lite', 'Google Gemini · 3.5 Flash Lite (быстрая · 250k TPM)']);
                    opts.push(['model:gemini-3.1-flash-lite', 'Google Gemini · 3.1 Flash Lite (быстрая · 250k TPM)']);
                    opts.push(['model:gemma-4-31b-it', 'Google Gemini · Gemma 4 31B (14.4k/д · 16k TPM)']);
                    opts.push(['model:gemma-4-26b-a4b-it', 'Google Gemini · Gemma 4 26B A4B (14.4k/д · 16k TPM)']);
                }
                for (const c of (Array.isArray(ps.connections) ? ps.connections : [])) {
                    opts.push([`conn:${c.id}`, `${c.label} (${c.liveModel || c.protocol})`]);
                }
                for (const [ov, ol] of opts) {
                    const o = document.createElement('option');
                    o.value = ov; o.textContent = ol;
                    if (ov === curVal) o.selected = true;
                    mSel.append(o);
                }
                mSel.addEventListener('change', () => {
                    const v = mSel.value;
                    if (v.startsWith('conn:')) { ctxChrHsConnId = v.slice(5); ctxChrHsModel = ''; }
                    else if (v.startsWith('model:')) { ctxChrHsModel = v.slice(6); ctxChrHsConnId = ''; }
                    else { ctxChrHsModel = ''; ctxChrHsConnId = ''; }
                    void scanHistorySyncNow();
                });
                box.append(mSel);

                // Mode
                box.append(mk('div', 'agy-sc-lbl', ru ? 'Как объединять с текущей памятью' : 'Merge mode'));
                const mPills = mk('div', 'agy-sc-pills');
                mPills.style.alignSelf = 'flex-start';
                for (const [mv, ml] of [
                    ['merge', ru ? 'Дополнить (не трогать закреплённые)' : 'Merge (keep pinned)'],
                    ['rebuild', ru ? 'Пересобрать черновик' : 'Rebuild draft'],
                ]) {
                    const pb = mk('button', 'agy-sc-pill' + (ctxChrHsMode === mv ? ' on-keep' : ''), ml);
                    pb.type = 'button';
                    pb.addEventListener('click', (e) => { e.stopPropagation(); ctxChrHsMode = mv; renderChronicleInsidePopover(); });
                    mPills.append(pb);
                }
                box.append(mPills);

                // Files checkbox (fast links by default!)
                const fLbl = mk('label', '');
                fLbl.style.cssText = 'display:inline-flex;align-items:center;gap:6px;font-size:11px;cursor:pointer;padding-top:2px;';
                const fChk = document.createElement('input');
                fChk.type = 'checkbox';
                fChk.checked = Boolean(ctxChrHsEnrichMedia);
                fChk.addEventListener('change', () => { ctxChrHsEnrichMedia = Boolean(fChk.checked); });
                const unidx = Number(ctxChrHsScan?.unindexedMediaCount || 0);
                fLbl.append(fChk, mk('span', '', ru
                    ? `Дораспознать важные PDF и скрины${unidx > 0 ? ` (${unidx} без описания)` : ''} — по умолчанию только ссылки`
                    : `Recognize key PDFs & screenshots${unidx > 0 ? ` (${unidx} unindexed)` : ''} — links only by default`));
                box.append(fLbl);

                // Instant local forecast card (0 API calls)
                const fc = mk('div', 'agy-chr-panel-box');
                if (ctxChrHsScanning) {
                    fc.append(mk('div', 'agy-sc-preview', ru ? 'Считаю объём истории и размер пакетов…' : 'Scanning project history…'));
                } else if (ctxChrHsScan && ctxChrHsScan.ok) {
                    const sc = ctxChrHsScan;
                    const srcParts = [];
                    if (sc.bySource?.agy) srcParts.push(`AGY: ${sc.bySource.agy}`);
                    if (sc.bySource?.codex) srcParts.push(`Codex: ${sc.bySource.codex}`);
                    if (sc.bySource?.claude) srcParts.push(`Claude: ${sc.bySource.claude}`);
                    const srcTxt = srcParts.length ? ` (${srcParts.join(' · ')})` : '';
                    const chunkK = sc.budget?.chunkChars ? Math.round(sc.budget.chunkChars / 1000) : 0;
                    const fTop = mk('div', '');
                    fTop.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;';
                    fTop.append(mk('strong', '', ru ? `Прогноз: ${sc.sessionCount} чат.${srcTxt}` : `Forecast: ${sc.sessionCount} chats${srcTxt}`));
                    if (sc.hasDecisionHybrid) {
                        fTop.append(mk('span', 'agy-sc-tag active', ru ? 'Гибрид Decision 1' : 'Decision 1 hybrid'));
                    }
                    fc.append(fTop);
                    fc.append(mk('div', 'agy-sc-preview', ru
                        ? `~${sc.estimatedRequests} запросов · ${formatEtaLabel(sc.estimatedSeconds, ru)} · пакет ~${chunkK}k симв. · ${sc.turnCount} реплик · ${sc.mediaTotal || 0} файлов`
                        : `~${sc.estimatedRequests} requests · ${formatEtaLabel(sc.estimatedSeconds, ru)} · batch ~${chunkK}k chars · ${sc.turnCount} turns`));
                    fc.append(mk('div', 'agy-sc-scope-hint', ru
                        ? 'Короткие ответы («да», «ок», «нет») всегда идут в паре с вопросом агента. При лимите 429 сборка сама сделает паузу.'
                        : 'Short replies ("yes", "ok", "no") stay paired with the preceding agent turn. Auto-pauses cleanly on rate limits.'));
                } else if (ctxChrHsScan && ctxChrHsScan.error) {
                    fc.append(mk('div', 'agy-sc-preview', ctxChrHsScan.error));
                }
                box.append(fc);
                scroll.append(box);
                ctxPopover.append(scroll);

                const foot = mk('div', 'agy-sc-foot');
                const bSkip = mk('button', 'agy-sc-link', ru ? 'Настроить модели ↗' : 'Models settings ↗');
                bSkip.type = 'button';
                bSkip.addEventListener('click', (e) => { e.stopPropagation(); openModelsTab(); });
                const bStart = mk('button', 'agy-sc-btn primary', ru ? 'Начать сборку' : 'Start sync');
                bStart.type = 'button';
                bStart.disabled = Boolean(ctxChrHsScanning || (ctxChrHsScan && ctxChrHsScan.ok && Number(ctxChrHsScan.chunkCount || 0) === 0));
                bStart.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    bStart.disabled = true;
                    try {
                        const r = await fetch('http://127.0.0.1:39228/api/crossmem/history-sync/start', {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                convId: getActiveConversationId() || '',
                                sessionUid: ctxChrData?.activeSessionUid || '',
                                projectKey: activePk,
                                period: ctxChrHsPeriod,
                                mode: ctxChrHsMode,
                                model: ctxChrHsModel || undefined,
                                connectionId: ctxChrHsConnId || undefined,
                                enrichMedia: ctxChrHsEnrichMedia,
                                lang: ru ? 'ru' : 'en',
                            })
                        });
                        const d = await r.json();
                        if (d && d.ok && d.state) {
                            ctxChrHsState = d.state;
                            if (ctxChrData) ctxChrData.historySyncState = d.state;
                            startHistorySyncPoll();
                        } else {
                            ctxChrMsg = d?.error || 'Error';
                        }
                    } catch (err) { ctxChrMsg = String(err.message || err); }
                    finally { renderChronicleInsidePopover(); }
                });
                foot.append(bSkip, bStart);
                ctxPopover.append(foot);
            }

            if (ctxChrMsg) { const stLive = mk('div', 'agy-sc-status', ctxChrMsg); stLive.setAttribute('role', 'status'); ctxPopover.append(stLive); }
            return;
        }

        // ============================================================
        // SCREEN B: Full Card Detail View (Progressive Disclosure!)
        // ============================================================
        if (ctxChrSelectedId) {
            const found = allCards.find((x) => x.card.topicId === ctxChrSelectedId);
            if (!found) {
                ctxChrSelectedId = '';
            } else {
                const c = found.card;
                const cPlane = found.plane;
                const isEd = ctxChrEditId === c.topicId;
                const l3 = c.layer3 || {};
                const facts = Array.isArray(l3.canonFacts) ? l3.canonFacts : [];
                const adopted = l3.adoptedBranch || null;
                const rejected = Array.isArray(l3.rejectedAlternatives) ? l3.rejectedAlternatives : [];
                const defects = Array.isArray(l3.knownDefects) ? l3.knownDefects : [];
                const openDefs = defects.filter((d) => d && d.status !== 'resolved');
                const links = Array.isArray(c.links) ? c.links : [];
                const lineage = Array.isArray(l3.transformationLineage) ? l3.transformationLineage : [];

                const dHead = mk('div', 'agy-pm-detail-head');
                const bBack = mk('button', 'agy-sc-link', ru ? '← Назад' : '← Back');
                bBack.type = 'button';
                bBack.addEventListener('click', (e) => {
                    e.stopPropagation();
                    ctxChrSelectedId = '';
                    ctxChrEditId = '';
                    renderChronicleInsidePopover();
                });
                const dActs = mk('span', 'agy-sc-meta-right');
                const bPin = mk('button', 'agy-sc-link', c.pinned ? (ru ? '📌 Открепить' : '📌 Unpin') : (ru ? '📌 Закрепить' : '📌 Pin'));
                bPin.type = 'button';
                bPin.title = c.pinned ? (ru ? 'Снять защиту от перезаписи' : 'Unpin card') : (ru ? 'Защитить от автоматических изменений ИИ' : 'Protect from automated AI updates');
                bPin.addEventListener('click', (e) => { e.stopPropagation(); void runAct({ action: c.pinned ? 'unpin' : 'pin', topicId: c.topicId }); });
                dActs.append(bPin);

                if ((c.version || 1) > 1) {
                    const bUndo = mk('button', 'agy-sc-link', ru ? '↩ Откатить' : '↩ Undo');
                    bUndo.type = 'button';
                    bUndo.addEventListener('click', (e) => {
                        e.stopPropagation();
                        void runAct({ action: 'undo', topicId: c.topicId }, ru ? '↩ Карточка откачена на прошлую версию.' : '↩ Reverted to previous version.');
                    });
                    dActs.append(bUndo);
                }
                const bEd = mk('button', 'agy-sc-link', isEd ? (ru ? 'Свернуть ⌃' : 'Close ⌃') : (ru ? '✎ Изменить' : '✎ Edit'));
                bEd.type = 'button';
                bEd.addEventListener('click', (e) => { e.stopPropagation(); ctxChrEditId = isEd ? '' : c.topicId; renderChronicleInsidePopover(); });
                dActs.append(bEd);
                dHead.append(bBack, dActs);
                ctxPopover.append(dHead);

                const scroll = mk('div', 'agy-sc-scroll');
                scroll.addEventListener('wheel', (e) => { e.stopPropagation(); }, { passive: true });

                const detailCard = mk('div', 'agy-sc-card');
                const top = mk('div', 'agy-sc-card-top');
                const tEl = mk('div', 'agy-sc-title', (c.pinned ? '📌 ' : '') + c.title);
                tEl.style.webkitLineClamp = 'unset';
                tEl.style.fontSize = '13.5px';
                const tg = mk('span', '');
                tg.style.cssText = 'display:inline-flex;gap:4px;align-items:center;flex-shrink:0;';
                if (c.inQuarantine) {
                    tg.append(mk('span', 'agy-sc-tag done', ru ? 'Недавно закрыто' : 'Recently closed'));
                }
                const tagCls = c.pinned || c.epistemicStatus === 'user_canon'
                    ? 'rule'
                    : (c.state === 'active_defect_subtask' || openDefs.length > 0 ? 'dead_end' : (c.kind === 'decision' ? 'decision' : (c.kind === 'exploration' ? 'idea' : (cPlane === 'archive' ? 'done' : 'active'))));
                const tagTxt = c.epistemicStatus === 'user_canon' && c.kind === 'decision'
                    ? (ru ? 'Правило' : 'Rule')
                    : (c.state === 'active_defect_subtask' ? (ru ? 'Баг' : 'Bug') : (KIND_LBL[c.kind] || c.kind));
                tg.append(mk('span', 'agy-sc-tag ' + tagCls, tagTxt));
                top.append(tEl, tg);
                detailCard.append(top);

                // Plane switcher row
                const pRow = mk('div', 'agy-sc-card-foot');
                const pPills = mk('div', 'agy-sc-pills');
                for (const [pk, stVal, pl] of [
                    ['plane1', 'foreground_active', ru ? 'В фокусе' : 'Focus'],
                    ['plane2', 'parked_needs_return', ru ? 'В фоне' : 'Background'],
                    ['plane3', 'deferred_backlog', ru ? 'Отложенные' : 'Later'],
                    ['archive', 'completed_archived', ru ? 'В архив' : 'Archive'],
                ]) {
                    const pb = mk('button', 'agy-sc-pill' + (cPlane === pk ? ' on-keep' : ''), pl);
                    pb.type = 'button';
                    pb.addEventListener('click', (e) => {
                        e.stopPropagation();
                        if (cPlane === pk) return;
                        ctxChrPlane = pk;
                        void runAct({ action: 'set_state', topicId: c.topicId, state: stVal });
                    });
                    pPills.append(pb);
                }
                pRow.append(pPills, mk('span', 'agy-pm-meta', `${String(c.lastSource || 'ide').toUpperCase()} · v${c.version || 1}`));
                detailCard.append(pRow);

                if (isEd) {
                    const edit = mk('div', 'agy-sc-edit');
                    const it = mk('input', 'agy-sc-input'); it.type = 'text'; it.value = c.title || '';
                    const ta = mk('textarea', 'agy-sc-ta'); ta.value = c.layer2Summary || '';
                    const eAct = mk('div', 'agy-sc-edit-actions');
                    const eb = mk('span', 'agy-sc-meta-right');
                    const bCan = mk('button', 'agy-sc-btn sm', ru ? 'Отмена' : 'Cancel'); bCan.type = 'button';
                    bCan.addEventListener('click', (e) => { e.stopPropagation(); ctxChrEditId = ''; renderChronicleInsidePopover(); });
                    const bSav = mk('button', 'agy-sc-btn sm primary', ru ? '✓ Сохранить' : '✓ Save'); bSav.type = 'button';
                    bSav.addEventListener('click', (e) => {
                        e.stopPropagation();
                        ctxChrEditId = '';
                        void runAct({
                            action: 'upsert',
                            topicId: c.topicId,
                            projectKey: c.projectKey,
                            kind: c.kind,
                            state: c.state,
                            title: it.value.trim() || c.title,
                            layer2Summary: ta.value.trim(),
                        }, ru ? '✓ Карточка обновлена.' : '✓ Card updated.');
                    });
                    eb.append(bCan, bSav);
                    eAct.append(mk('span', '', ''), eb);
                    edit.append(it, ta, eAct);
                    detailCard.append(edit);
                } else if (c.layer2Summary) {
                    const pv = mk('div', 'agy-sc-preview', c.layer2Summary);
                    pv.style.webkitLineClamp = 'unset';
                    detailCard.append(pv);
                }

                const box = mk('div', 'agy-l3-box');
                if (l3.goal) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? 'Цель' : 'Goal'));
                    box.append(mk('div', 'agy-l3-fact', l3.goal));
                }
                if (facts.length) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? `Факты (${facts.length})` : `Facts (${facts.length})`));
                    for (const f of facts) {
                        const row = mk('div', 'agy-l3-fact');
                        row.append(mk('span', 'agy-l3-fact-id', `[${f.id || 'F'}]`));
                        row.append(mk('span', '', String(f.text || '')));
                        box.append(row);
                    }
                }
                if (adopted && adopted.title) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? 'Принятое решение' : 'Adopted approach'));
                    box.append(mk('div', 'agy-l3-fact', `${adopted.title}${adopted.summary ? ' — ' + adopted.summary : ''}`));
                    if (Array.isArray(adopted.pros) && adopted.pros.length) {
                        const pr = mk('div', 'agy-l3-fact', `✓ ЗА: ${adopted.pros.join('; ')}`);
                        pr.style.color = '#6ee7b7';
                        box.append(pr);
                    }
                    if (Array.isArray(adopted.cons) && adopted.cons.length) {
                        const cn = mk('div', 'agy-l3-fact', `△ ПРОТИВ: ${adopted.cons.join('; ')}`);
                        cn.style.color = '#fcd34d';
                        box.append(cn);
                    }
                }
                if (rejected.length) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? `Отвергнутые варианты (${rejected.length})` : `Rejected (${rejected.length})`));
                    for (const r of rejected) {
                        const rr = mk('div', 'agy-l3-fact', `✕ «${r.title}»${r.reason ? ' — ' + r.reason : ''}`);
                        rr.style.opacity = '0.82';
                        box.append(rr);
                    }
                }
                if (l3.sycophancyFlip) {
                    const sw = mk('div', 'agy-def-row');
                    sw.textContent = ru
                        ? `⚠ Разворот решения: было «${l3.sycophancyFlip.originalClaim || ''}» → стало «${l3.sycophancyFlip.flippedClaim || ''}»`
                        : `⚠ Decision flip: "${l3.sycophancyFlip.originalClaim || ''}" → "${l3.sycophancyFlip.flippedClaim || ''}"`;
                    box.append(sw);
                }
                if (defects.length) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? `Дефекты (${openDefs.length} откр. из ${defects.length})` : `Defects (${openDefs.length} open / ${defects.length})`));
                    for (const rawDef of defects) {
                        const d = typeof rawDef === 'string' ? { id: '', title: rawDef, status: 'open' } : (rawDef || {});
                        const st = d.status || 'open';
                        const dr = mk('div', 'agy-def-row' + (st === 'resolved' ? ' resolved' : ''));
                        dr.append(mk('span', '', `${st === 'resolved' ? '✓ ' : '● '}${d.title || ''}${d.resolutionNote ? ' · ' + d.resolutionNote : ''}`));
                        if (st !== 'resolved') {
                            const bRes = mk('button', 'agy-sc-link', ru ? '✓ Закрыть' : '✓ Resolve');
                            bRes.type = 'button';
                            bRes.addEventListener('click', (e) => {
                                e.stopPropagation();
                                void runAct({ action: 'resolve_defect', topicId: c.topicId, defectId: d.id, defectTitle: d.title }, ru ? '✓ Дефект закрыт.' : '✓ Defect resolved.');
                            });
                            dr.append(bRes);
                        }
                        box.append(dr);
                    }
                }
                if (Array.isArray(l3.nextSteps) && l3.nextSteps.length) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? 'Следующие шаги' : 'Next steps'));
                    box.append(mk('div', 'agy-l3-fact', l3.nextSteps.join(' → ')));
                }
                if (links.length) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? 'Связанные темы' : 'Linked topics'));
                    const chWrap = mk('div', 'agy-l3-chips');
                    for (const ln of links.slice(0, 10)) {
                        const relName = REL_LBL[ln.relation] || ln.relation || (ru ? 'связано' : 'related');
                        const humanTitle = String(ln.title || cardTitleById.get(ln.topicId) || ln.topicId).trim();
                        const chip = mk('button', 'agy-l3-chip', `${relName}: ${humanTitle}`);
                        chip.type = 'button';
                        chip.title = humanTitle;
                        chip.addEventListener('click', (e) => {
                            e.stopPropagation();
                            const target = allCards.find((x) => x.card.topicId === ln.topicId);
                            if (target) {
                                ctxChrPlane = target.plane;
                                ctxChrSelectedId = ln.topicId;
                                ctxChrEditId = '';
                            } else {
                                ctxChrMsg = ru ? `Тема «${humanTitle}» не найдена в этом проекте.` : `Topic "${humanTitle}" not found.`;
                            }
                            renderChronicleInsidePopover();
                        });
                        chWrap.append(chip);
                    }
                    box.append(chWrap);
                }
                if (Array.isArray(c.linkedFiles) && c.linkedFiles.length) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? 'Файлы' : 'Files'));
                    const fWrap = mk('div', 'agy-l3-chips');
                    for (const fp of c.linkedFiles.slice(0, 14)) {
                        const fc = mk('span', 'agy-pm-file-chip', shortFileName(fp));
                        fc.title = String(fp);
                        fWrap.append(fc);
                    }
                    box.append(fWrap);
                }
                if (Array.isArray(c.linkedMedia) && c.linkedMedia.length) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? `Связанные файлы/скриншоты (${c.linkedMedia.length})` : `Linked media (${c.linkedMedia.length})`));
                    const mWrap = mk('div', 'agy-l3-chips');
                    for (const sha of c.linkedMedia.slice(0, 8)) {
                        const mc = mk('span', 'agy-pm-file-chip', '📎 ' + String(sha).slice(0, 10));
                        mc.title = String(sha);
                        mWrap.append(mc);
                    }
                    box.append(mWrap);
                }
                if (lineage.length) {
                    const det = document.createElement('details');
                    det.style.marginTop = '4px';
                    const sum = mk('summary', 'agy-l3-lbl', ru ? `История изменений (${lineage.length}) ▾` : `Change history (${lineage.length}) ▾`);
                    sum.style.cursor = 'pointer';
                    det.append(sum);
                    for (const ln of lineage.slice(-5).reverse()) {
                        const lr = mk('div', 'agy-l3-fact', String(ln));
                        lr.style.cssText = 'font-size:10px;opacity:0.74;margin-top:2px;';
                        det.append(lr);
                    }
                    box.append(det);
                }
                if (box.childNodes.length) detailCard.append(box);
                scroll.append(detailCard);
                ctxPopover.append(scroll);
                if (ctxChrMsg) { const stLive = mk('div', 'agy-sc-status', ctxChrMsg); stLive.setAttribute('role', 'status'); ctxPopover.append(stLive); }
                return;
            }
        }

        // ============================================================
        // SCREEN D: Live Context Inspector ("What the agent sees")
        // ============================================================
        if (ctxChrPreviewOpen) {
            const dHead = mk('div', 'agy-pm-detail-head');
            const bBack = mk('button', 'agy-sc-link', ru ? '← Назад' : '← Back');
            bBack.type = 'button';
            bBack.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxChrPreviewOpen = false;
                renderChronicleInsidePopover();
            });
            const dRight = mk('span', 'agy-sc-meta-right');
            const pd = ctxChrPreviewData && ctxChrPreviewData.ok ? ctxChrPreviewData : null;
            const activeSnap = ctxChrPreviewTab === 'last' ? pd?.lastInjected : pd?.current;
            const bCopy = mk('button', 'agy-sc-link', ru ? 'Копировать .md' : 'Copy .md');
            bCopy.type = 'button';
            bCopy.disabled = !activeSnap?.rendered;
            bCopy.addEventListener('click', async (e) => {
                e.stopPropagation();
                if (!activeSnap?.rendered) return;
                try { await navigator.clipboard.writeText(activeSnap.rendered); } catch (err) {}
                ctxChrMsg = ru ? `✓ Скопирован контекст (${activeSnap.rendered.length} симв., ~${activeSnap.approxTokens || 0} токенов).` : '✓ Context Markdown copied.';
                renderChronicleInsidePopover();
            });
            const bOpenWin = mk('button', 'agy-sc-link', ru ? 'В окне ↗' : 'Open ↗');
            bOpenWin.type = 'button';
            bOpenWin.style.color = '#34d399';
            bOpenWin.title = ru ? 'Открыть красивый полноэкранный просмотр Markdown-контекста' : 'Open full-page formatted Markdown view';
            bOpenWin.addEventListener('click', (e) => {
                e.stopPropagation();
                const convId = getActiveConversationId() || '';
                const qs = new URLSearchParams({
                    convId,
                    projectKey: activePk,
                    mode: ctxChrPreviewTab === 'last' ? 'last' : 'current',
                });
                if (ctxChrPreviewTab === 'current' && ctxChrPreviewQuery.trim()) qs.set('query', ctxChrPreviewQuery.trim());
                try { window.open('http://127.0.0.1:39228/api/crossmem/chronicle/preview.html?' + qs.toString(), '_blank', 'noopener'); } catch (err) {}
            });
            dRight.append(bCopy, bOpenWin);
            dHead.append(bBack, mk('strong', '', ru ? 'Контекст агента (хук)' : 'Agent context (hook)'), dRight);
            ctxPopover.append(dHead);

            const pTopRow = mk('div', 'agy-sc-legend');
            pTopRow.style.flexShrink = '0';
            const pTabs = mk('div', 'agy-sc-pills');
            for (const [tkKey, tkLbl] of [
                ['current', ru ? 'Готово сейчас' : 'Ready now'],
                ['last', ru ? 'Прошлый ход (хук)' : 'Last turn (hook)'],
            ]) {
                const tb = mk('button', 'agy-sc-pill' + (ctxChrPreviewTab === tkKey ? ' on-keep' : ''), tkLbl);
                tb.type = 'button';
                tb.addEventListener('click', (e) => { e.stopPropagation(); ctxChrPreviewTab = tkKey; renderChronicleInsidePopover(); });
                pTabs.append(tb);
            }
            const fmtBtn = mk('button', 'agy-sc-link', ctxChrPreviewRaw ? (ru ? 'Структура' : 'Structured') : 'Markdown');
            fmtBtn.type = 'button';
            fmtBtn.addEventListener('click', (e) => { e.stopPropagation(); ctxChrPreviewRaw = !ctxChrPreviewRaw; renderChronicleInsidePopover(); });
            pTopRow.append(pTabs, fmtBtn);
            ctxPopover.append(pTopRow);

            if (ctxChrPreviewTab === 'current') {
                const simRow = mk('div', '');
                simRow.style.cssText = 'display:flex;gap:5px;align-items:center;flex-shrink:0;';
                const simInp = mk('input', 'agy-sc-input');
                simInp.type = 'text';
                simInp.value = ctxChrPreviewQuery;
                simInp.placeholder = ru ? 'Тест хука: введите фразу (напр. «вернёмся к HUD» или «не трогай сжатие»)' : 'Test pre-turn radar with a sample message…';
                simInp.addEventListener('click', (e) => e.stopPropagation());
                simInp.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); void loadChroniclePreview(simInp.value); }
                });
                const simBtn = mk('button', 'agy-sc-btn sm', ru ? 'Проверить' : 'Test');
                simBtn.type = 'button';
                simBtn.addEventListener('click', (e) => { e.stopPropagation(); void loadChroniclePreview(simInp.value); });
                simRow.append(simInp, simBtn);
                if (ctxChrPreviewQuery.trim()) {
                    const simClr = mk('button', 'agy-sc-link', '✕');
                    simClr.type = 'button';
                    simClr.title = ru ? 'Сбросить симуляцию' : 'Clear test';
                    simClr.addEventListener('click', (e) => { e.stopPropagation(); void loadChroniclePreview(''); });
                    simRow.append(simClr);
                }
                ctxPopover.append(simRow);
            }

            const renderStructuredMd = (mdStr, target) => {
                const chunks = String(mdStr || '').split(/\n(?=##\s+)/).map((s) => s.trim()).filter(Boolean);
                if (!chunks.length) {
                    const ec = mk('div', 'agy-sc-card');
                    ec.append(mk('div', 'agy-sc-preview', ru ? 'Пока пусто — нечего передавать.' : 'Empty context.'));
                    target.append(ec);
                    return;
                }
                const secTitlesRu = [
                    ['Active Cross-IDE Handoffs', 'Итоги прошлых чатов (Handoff)', 'active'],
                    ['Plane 1', 'В фокусе — передаётся ПОЛНОСТЬЮ', 'active'],
                    ['Plane 2', 'В фоне — передаётся КРАТКО (1–2 строки)', 'decision'],
                    ['Plane 3', 'Отложенные — ТОЛЬКО заголовки', 'todo'],
                    ['Recently Completed', 'Недавно закрыто (карантин)', 'done'],
                ];
                for (const ch of chunks) {
                    const nl = ch.indexOf('\n');
                    const hRaw = (nl === -1 ? ch : ch.slice(0, nl)).replace(/^#+\s*/, '').trim();
                    const body = nl === -1 ? '' : ch.slice(nl + 1).trim();
                    const mapped = ru ? secTitlesRu.find(([k]) => hRaw.includes(k)) : null;
                    const secCard = mk('div', 'agy-sc-card');
                    const sh = mk('div', 'agy-sc-card-top');
                    sh.append(mk('div', 'agy-sc-title', mapped ? mapped[1] : hRaw));
                    if (mapped) sh.append(mk('span', 'agy-sc-tag ' + mapped[2], `~${Math.max(1, Math.ceil(ch.length / 3.6))} tok`));
                    secCard.append(sh);
                    if (body) {
                        const pre = mk('pre', 'agy-sc-raw', body);
                        pre.style.maxHeight = '210px';
                        secCard.append(pre);
                    }
                    target.append(secCard);
                }
            };

            const scroll = mk('div', 'agy-sc-scroll');
            scroll.addEventListener('wheel', (e) => { e.stopPropagation(); }, { passive: true });

            if (ctxChrPreviewLoading && !pd) {
                scroll.append(mk('div', 'agy-sc-preview', ru ? 'Собираю точный контекст агента…' : 'Building exact agent context…'));
            } else if (ctxChrPreviewData && !ctxChrPreviewData.ok) {
                scroll.append(mk('div', 'agy-sc-banner', ctxChrPreviewData.error || 'Error'));
            } else if (ctxChrPreviewTab === 'current' && pd) {
                const cur = pd.current;
                const info = mk('div', 'agy-sc-scope-hint', ru
                    ? `Объём: ~${cur.approxTokens || 0} токенов · В фокусе: ${cur.counts?.plane1 || 0} · В фоне: ${cur.counts?.plane2 || 0} · Отложенные: ${cur.counts?.plane3 || 0}${cur.counts?.handoffs ? ` · Итогов: ${cur.counts.handoffs}` : ''} (без изменения БД).`
                    : `Size: ~${cur.approxTokens || 0} tokens · Focus: ${cur.counts?.plane1 || 0} · Background: ${cur.counts?.plane2 || 0} · Later: ${cur.counts?.plane3 || 0}.`);
                scroll.append(info);
                if (cur.radar) {
                    const rb = mk('div', 'agy-chr-panel-box');
                    const bits = [];
                    if (cur.radar.activated?.length) bits.push(`↑ В фокус: ${cur.radar.activated.map((x) => x.title).join(' · ')}`);
                    if (cur.radar.revived?.length) bits.push(`♻ Поднято из архива на 1 ход: ${cur.radar.revived.map((x) => x.title).join(' · ')}`);
                    if (cur.radar.indirectP2?.length) bits.push(`↳ Родители/связи в фон: ${cur.radar.indirectP2.map((x) => x.title).join(' · ')}`);
                    if (cur.radar.excluded?.length) bits.push(`× Исключено (отрицание): ${cur.radar.excluded.map((x) => x.title).join(' · ')}`);
                    rb.append(mk('strong', '', ru ? `Результат Pre-Turn радара (<25 мс, 0 API):` : 'Pre-Turn Radar result (<25ms, 0 API):'));
                    rb.append(mk('div', 'agy-sc-preview', bits.length ? bits.join('\n') : (ru ? 'Совпадений по словам/файлам нет — остаётся обычный набор планов.' : 'No keyword/file match — default planes used.')));
                    rb.lastChild.style.whiteSpace = 'pre-line';
                    rb.lastChild.style.webkitLineClamp = 'unset';
                    scroll.append(rb);
                }
                if (ctxChrPreviewRaw) {
                    const pre = mk('pre', 'agy-sc-raw', cur.rendered || '');
                    pre.style.maxHeight = '320px';
                    scroll.append(pre);
                } else {
                    renderStructuredMd(cur.rendered, scroll);
                }
            } else if (ctxChrPreviewTab === 'last' && pd) {
                const li = pd.lastInjected;
                if (!li) {
                    const ec = mk('div', 'agy-sc-card');
                    const modeNote = pd.injectMode === 'on_demand'
                        ? (ru ? 'Сейчас включён режим «Только запись» — переключите в ⚙ на «Запись + подача агенту».' : 'Currently in Record-only mode — switch in ⚙ to enable auto-injection.')
                        : (ru ? 'Хук PreInvocation активен в ~/.gemini/config/hooks.json. Отправьте любое сообщение в чат — и здесь появится точный Markdown, который ушёл агенту.' : 'PreInvocation hook is configured. Send a message in chat to see the exact payload injected.');
                    ec.append(mk('strong', '', ru ? 'Хук ещё не записывал передачу' : 'No hook injection recorded yet'), mk('div', 'agy-sc-preview', modeNote));
                    ec.lastChild.style.webkitLineClamp = 'unset';
                    scroll.append(ec);
                } else {
                    const metaCard = mk('div', 'agy-chr-panel-box');
                    const mTop = mk('div', '');
                    mTop.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;';
                    mTop.append(
                        mk('strong', '', `${li.event || 'PreInvocation'} · ${formatShortTime(li.ts)} · ~${li.approxTokens || 0} tok`),
                        mk('span', 'agy-sc-tag ' + (li.skippedUnchanged ? 'done' : 'active'),
                            li.skippedUnchanged
                                ? (ru ? `Проверено в ${formatShortTime(li.lastCheckedTs)} (без изменений)` : `Checked ${formatShortTime(li.lastCheckedTs)} (unchanged)`)
                                : (ru ? 'Передано агенту' : 'Injected'))
                    );
                    metaCard.append(mTop);
                    if (li.queryPreview) {
                        metaCard.append(mk('div', 'agy-sc-preview', (ru ? 'На сообщение: ' : 'For prompt: ') + `«${li.queryPreview}»`));
                    }
                    const rBits = [];
                    if (li.activatedTopics?.length) rBits.push(`↑ В фокус: ${li.activatedTopics.map((x) => x.title).join(' · ')}`);
                    if (li.revivedTopics?.length) rBits.push(`♻ Из архива: ${li.revivedTopics.map((x) => x.title).join(' · ')}`);
                    if (li.excludedTopics?.length) rBits.push(`× Исключено: ${li.excludedTopics.map((x) => x.title).join(' · ')}`);
                    if (rBits.length) metaCard.append(mk('div', 'agy-sc-scope-hint', rBits.join(' | ')));
                    scroll.append(metaCard);
                    if (ctxChrPreviewRaw) {
                        const pre = mk('pre', 'agy-sc-raw', li.rendered || '');
                        pre.style.maxHeight = '300px';
                        scroll.append(pre);
                    } else {
                        renderStructuredMd(li.rendered, scroll);
                    }
                }
            }
            ctxPopover.append(scroll);
            if (ctxChrMsg) { const stLive = mk('div', 'agy-sc-status', ctxChrMsg); stLive.setAttribute('role', 'status'); ctxPopover.append(stLive); }
            return;
        }

        // ============================================================
        // SCREEN C: Default Calm 2-Line List View
        // ============================================================
        if (getToolkitSettings().projectMemoryEnabled !== true && provMode !== 'off') {
            const enBar = mk('div', 'agy-hs-banner');
            enBar.style.cursor = 'default';
            enBar.append(mk('span', '', ru ? '«Память проекта» сейчас выключена (иконка в шапке скрыта).' : 'Project Memory is currently off (topbar icon hidden).'));
            const bEn = mk('button', 'agy-sc-btn sm primary', ru ? 'Включить' : 'Enable');
            bEn.type = 'button';
            bEn.addEventListener('click', async (e) => {
                e.stopPropagation();
                bEn.disabled = true;
                try {
                    const r = await fetch('http://127.0.0.1:39228/api/crossmem/project-memory/toggle', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ enabled: true })
                    });
                    const d = await r.json().catch(() => ({}));
                    if (r.ok && d.ok) {
                        await fetch('http://127.0.0.1:39228/api/modules/toggle', {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id: 'project-memory', enabled: true })
                        });
                        saveToolkitSettings({ projectMemoryEnabled: true });
                        syncProjectMemoryTopbarVisibility(true);
                        ctxChrMsg = ru ? '✓ Память проекта включена (запись + подача агенту).' : '✓ Project Memory enabled.';
                        await loadChronicleData(false);
                    }
                } finally { bEn.disabled = false; }
            });
            enBar.append(bEn);
            ctxPopover.append(enBar);
        }

        if (ctxChrData?.noActiveChat) {
            const idleBox = mk('div', 'agy-sc-card');
            idleBox.style.cssText = 'padding:14px;display:flex;flex-direction:column;gap:8px;';
            idleBox.append(mk('strong', '', ru ? 'Чат ещё не выбран' : 'No active chat yet'));
            idleBox.append(mk('div', 'agy-sc-preview', ru
                ? 'Откройте диалог или начните новый — здесь автоматически появится память именно его проекта. На пустом экране темы из других чатов не подмешиваются.'
                : 'Open or start a conversation to see its project memory. Topics from unrelated chats are hidden on the welcome screen.'));
            const availProjs = (Array.isArray(ctxChrData?.projects) ? ctxChrData.projects : [])
                .filter((pr) => pr && Number(pr.cardCount || 0) > 0);
            if (availProjs.length) {
                const subLbl = mk('div', 'agy-pm-scope-hint', ru ? 'Или открыть память проекта для просмотра:' : 'Or browse a saved project:');
                subLbl.style.marginTop = '2px';
                idleBox.append(subLbl);
                const chipList = mk('div', '');
                chipList.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;';
                for (const pr of availProjs.slice(0, 12)) {
                    const isUnassigned = pr.projectKey === 'global-unassigned' || pr.label === 'Global / No Workspace';
                    const lbl = isUnassigned ? (ru ? 'Без папки' : 'No workspace') : String(pr.label || pr.projectKey);
                    const btnP = mk('button', 'agy-pm-scope-btn', `${lbl} · ${Number(pr.cardCount || 0)}`);
                    btnP.type = 'button';
                    btnP.title = ru
                        ? `Просмотреть карточки проекта «${lbl}» (${Number(pr.cardCount || 0)} тем)`
                        : `Browse topics for "${lbl}" (${Number(pr.cardCount || 0)})`;
                    btnP.addEventListener('click', (e) => {
                        e.stopPropagation();
                        ctxChrBrowseProjectKey = String(pr.projectKey || '');
                        ctxChrPlane = 'plane1';
                        void loadChronicleData(false);
                    });
                    chipList.append(btnP);
                }
                idleBox.append(chipList);
            }
            if (ctxChrMsg) {
                const msgEl = mk('div', 'agy-pm-status-strip', ctxChrMsg);
                msgEl.setAttribute('role', 'status');
                ctxPopover.append(msgEl);
            }
            ctxPopover.append(idleBox);
            return;
        }

        const btwChrStrip = buildBtwBranchStripEl();
        if (btwChrStrip) ctxPopover.append(btwChrStrip);

        if (ctxChrData?.browsingProject) {
            const brStrip = mk('div', 'agy-pm-status-strip');
            const brLbl = (!ctxChrData.activeProjectLabel || ctxChrData.activeProjectLabel === 'Global / No Workspace')
                ? (ru ? 'Без папки' : 'No workspace')
                : ctxChrData.activeProjectLabel;
            brStrip.append(mk('span', '', ru ? `Режим просмотра: «${brLbl}» (чат не открыт)` : `Browsing "${brLbl}" (no active chat)`));
            const brReset = mk('button', 'agy-sc-link', ru ? '← Назад' : '← Back');
            brReset.type = 'button';
            brReset.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxChrBrowseProjectKey = '';
                void loadChronicleData(false);
            });
            brStrip.append(brReset);
            ctxPopover.append(brStrip);
        }

        const lastHook = ctxChrData?.lastHookInjection || null;
        const statusStrip = mk('div', 'agy-pm-status-strip');
        if (provMode === 'off') {
            statusStrip.append(mk('span', '', ru ? 'Подключите модель ИИ, чтобы память собиралась автоматически.' : 'Connect an AI model for automatic memory.'));
            const goM = mk('button', 'agy-sc-link', ru ? 'Модели ↗' : 'Models ↗');
            goM.type = 'button';
            goM.style.color = '#34d399';
            goM.addEventListener('click', (e) => { e.stopPropagation(); openModelsTab(); });
            statusStrip.append(goM);
        } else if (isInjectOn) {
            const tmVal = lastHook?.lastCheckedTs || lastHook?.ts || 0;
            const tm = tmVal
                ? ` · ${ru ? (lastHook.skippedUnchanged ? 'хук' : 'передано') : 'hook'} ${formatShortTime(tmVal)}`
                : '';
            const scopePrefix = memPol.isChatIsolated
                ? (ru ? 'Только этот чат: ' : 'This chat only: ')
                : (!memPol.includeExternal
                    ? (ru ? 'Только AntiGravity: ' : 'AntiGravity only: ')
                    : (ru ? 'Агент видит: ' : 'Agent sees: '));
            statusStrip.append(mk('span', '', ru
                ? `${scopePrefix}${counts.plane1 || 0} в фокусе · ${counts.plane2 || 0} в фоне · ${counts.plane3 || 0} отлож.${tm}`
                : `${scopePrefix}${counts.plane1 || 0} focus · ${counts.plane2 || 0} bg · ${counts.plane3 || 0} later${tm}`));
        } else {
            statusStrip.append(mk('span', '', ru
                ? 'Только запись — в промпт агента не подмешивается (переключить в ⚙)'
                : 'Record only — not auto-injected into chat (change in ⚙)'));
        }
        if (Number(counts.total || 0) > 0) {
            const bPrev = mk('button', 'agy-sc-link', ru ? '👁 Контекст агента' : '👁 Inspect context');
            bPrev.type = 'button';
            bPrev.style.cssText = 'color:#34d399;white-space:nowrap;font-weight:600;';
            bPrev.title = ru ? 'Посмотреть точный Markdown, который ушёл на прошлом ходе или уйдёт на следующем + тест запроса' : 'Inspect exact Markdown sent to agent + simulate a message';
            bPrev.addEventListener('click', (e) => { e.stopPropagation(); openContextInspector('current'); });
            statusStrip.append(bPrev);
        }
        ctxPopover.append(statusStrip);

        // Quick Scope & External Sources toolbar right inside Chronicle (1-click toggle)
        const savePolicyPatch = async (patch, okText) => {
            if (ctxChrPolicyBusy) return;
            ctxChrPolicyBusy = true;
            renderChronicleInsidePopover();
            try {
                const liveConvId = getActiveConversationId() || '';
                const fallbackSess = String(ctxChrData?.activeSessionUid || '');
                const r = await fetch('http://127.0.0.1:39228/api/crossmem/chronicle/policy', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        convId: liveConvId,
                        ...(!liveConvId && fallbackSess ? { sessionUid: fallbackSess } : {}),
                        projectKey: activePk,
                        ...patch
                    })
                });
                const d = await r.json().catch(() => ({}));
                if (!r.ok || !d.ok) {
                    ctxChrMsg = d?.error || ('HTTP ' + r.status);
                    return;
                }
                if (d.policy && ctxChrData) ctxChrData.memoryPolicy = d.policy;
                ctxChrHsScan = null; // refresh history sync scan on next open to match new scope/sources
                if (okText) ctxChrMsg = okText;
            } catch (err) {
                ctxChrMsg = String(err && err.message ? err.message : err);
            } finally {
                // Keep buttons locked until loadChronicleData resolves so rapid double-clicks never read stale policy!
                await loadChronicleData(false);
                ctxChrPolicyBusy = false;
                renderChronicleInsidePopover();
            }
        };

        const scopeBar = mk('div', 'agy-pm-scope-bar');
        scopeBar.setAttribute('role', 'toolbar');
        scopeBar.setAttribute('focusgroup', 'toolbar wrap');
        scopeBar.setAttribute('aria-label', ru ? 'Источники формирования памяти' : 'Memory scope and sources');
        scopeBar.addEventListener('click', (e) => e.stopPropagation());

        const isProjectlessChat = Boolean(memPol.isProjectless || activePk === 'global-unassigned');
        const branchCardsCount = Number(ctxChrData?.branchCardsCount || 0);

        const openBranchMergeDrawer = async () => {
            ctxChrAssignOpen = false;
            ctxChrSettingsOpen = false;
            ctxChrMergeOpen = true;
            ctxChrMergeBusy = true;
            ctxChrMergePreview = null;
            ctxChrMergeResolutions = Object.create(null);
            renderChronicleInsidePopover();
            try {
                const liveConvId = getActiveConversationId() || '';
                const fallbackSess = String(ctxChrData?.activeSessionUid || '');
                const r = await fetch('http://127.0.0.1:39228/api/crossmem/chronicle/branch-merge-preview', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        convId: liveConvId,
                        ...(!liveConvId && fallbackSess ? { sessionUid: fallbackSess } : {}),
                        projectKey: activePk,
                    }),
                });
                const d = await r.json().catch(() => ({}));
                ctxChrMergePreview = d && d.ok ? d : { ok: false, error: d?.error || ('HTTP ' + r.status) };
                if (d?.ok && Array.isArray(d.conflicts)) {
                    for (const cf of d.conflicts) {
                        ctxChrMergeResolutions[cf.branchTopicId] = { action: 'replace_project', projectTopicId: cf.projectTopicId };
                    }
                }
            } catch (err) {
                ctxChrMergePreview = { ok: false, error: String(err && err.message ? err.message : err) };
            } finally {
                ctxChrMergeBusy = false;
                renderChronicleInsidePopover();
            }
        };

        if (isProjectlessChat) {
            scopeBar.append(
                mk('span', 'agy-pm-scope-btn is-chat', chrT('standaloneChat')),
                mk('span', 'agy-pm-scope-hint', chrT('standaloneHint')),
                mkHelpTip(chrT('standaloneChat'), chrT('tipScopeBranch'))
            );
            const btnBindProj = mk('button', 'agy-pm-scope-btn', chrT('linkToProject'));
            btnBindProj.type = 'button';
            btnBindProj.dataset.action = 'assign-project';
            btnBindProj.style.marginLeft = 'auto';
            btnBindProj.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxChrAssignOpen = !ctxChrAssignOpen;
                if (ctxChrAssignOpen) { ctxChrSettingsOpen = false; ctxChrMergeOpen = false; }
                renderChronicleInsidePopover();
            });
            scopeBar.append(btnBindProj);
        } else {
            const grpScope = mk('div', 'agy-pm-scope-group');
            grpScope.setAttribute('role', 'group');
            grpScope.setAttribute('aria-label', ru ? 'Область памяти' : 'Memory scope');

            const activeConvId = getActiveConversationId() || '';
            const canIsolateChat = Boolean(memPol.hasSession || activeConvId);
            const btnScopeProj = mk('button', 'agy-pm-scope-btn', ru ? 'Весь проект' : 'Full project');
            btnScopeProj.type = 'button';
            btnScopeProj.dataset.scopeMode = 'project';
            btnScopeProj.setAttribute('aria-pressed', String(!memPol.isChatIsolated));
            if (ctxChrPolicyBusy) btnScopeProj.setAttribute('aria-disabled', 'true');
            btnScopeProj.title = chrT('tipScopeProject');
            btnScopeProj.addEventListener('click', (e) => {
                e.stopPropagation();
                if (btnScopeProj.getAttribute('aria-disabled') === 'true' || !memPol.isChatIsolated) return;
                void savePolicyPatch({ scope: 'project' }, ru ? '✓ Режим: весь проект (соседние чаты включены).' : '✓ Scope: full project.');
            });

            const btnScopeChat = mk('button', 'agy-pm-scope-btn is-chat', chrT('chatBranch'));
            btnScopeChat.type = 'button';
            btnScopeChat.dataset.scopeMode = 'chat';
            btnScopeChat.setAttribute('aria-pressed', String(Boolean(memPol.isChatIsolated)));
            if (ctxChrPolicyBusy || !canIsolateChat) btnScopeChat.setAttribute('aria-disabled', 'true');
            btnScopeChat.title = !canIsolateChat
                ? (ru ? 'Откройте конкретный чат, чтобы выделить его в изолированную ветку' : 'Open a chat first to isolate it as a branch')
                : chrT('tipScopeBranch');
            btnScopeChat.addEventListener('click', (e) => {
                e.stopPropagation();
                if (btnScopeChat.getAttribute('aria-disabled') === 'true' || memPol.isChatIsolated) return;
                void savePolicyPatch({ scope: 'chat' }, ru ? '✓ Чат переведён в изолированную ветку (можно влить в проект позже).' : '✓ Switched to isolated chat branch.');
            });
            grpScope.append(btnScopeProj, btnScopeChat, mkHelpTip(chrT('chatBranch'), chrT('tipScopeBranch')));
            scopeBar.append(grpScope);

            if (memPol.isChatIsolated) {
                scopeBar.append(mk('span', 'agy-pm-scope-hint', chrT('branchHint')));
            } else {
                const sepEl = mk('span', 'agy-pm-scope-sep');
                sepEl.setAttribute('role', 'separator');
                sepEl.setAttribute('aria-orientation', 'vertical');

                const grpExt = mk('div', 'agy-pm-scope-group');
                grpExt.setAttribute('role', 'group');
                grpExt.setAttribute('aria-label', ru ? 'Другие среды' : 'Other IDEs');

                const extLabels = { codex: 'Codex', claude: 'Claude', agy: 'AntiGravity' };
                const hostKey = String(memPol.hostSource || 'agy').toLowerCase();
                const availExt = Array.isArray(memPol.availableExternalSources) && memPol.availableExternalSources.length
                    ? memPol.availableExternalSources.filter((s) => s !== hostKey)
                    : ['agy', 'codex', 'claude'].filter((s) => s !== hostKey);
                const activeExtList = Array.isArray(memPol.externalSources) ? memPol.externalSources : [];
                const srcCounts = ctxChrData?.sourceCounts || {};

                grpExt.append(mk('span', 'agy-pm-scope-hint', '+'));
                for (const srcKey of availExt) {
                    const isOn = Boolean(memPol.includeExternal && activeExtList.includes(srcKey));
                    const sLabel = extLabels[srcKey] || srcKey;
                    const bSrc = mk('button', 'agy-pm-scope-btn');
                    bSrc.type = 'button';
                    bSrc.dataset.extSource = srcKey;
                    bSrc.setAttribute('aria-pressed', String(isOn));
                    if (ctxChrPolicyBusy) bSrc.setAttribute('aria-disabled', 'true');
                    bSrc.append(document.createTextNode(sLabel));
                    const sCnt = Number(srcCounts?.[srcKey]?.sessions || 0);
                    if (sCnt > 0) bSrc.append(mk('span', 'agy-pm-scope-badge', `·${sCnt}`));
                    bSrc.title = ru
                        ? `${isOn ? 'Исключить' : 'Добавить'} память и чаты ${sLabel} для этого проекта`
                        : `${isOn ? 'Exclude' : 'Include'} ${sLabel} chats & cards for this project`;
                    bSrc.addEventListener('click', (e) => {
                        e.stopPropagation();
                        if (bSrc.getAttribute('aria-disabled') === 'true') return;
                        const base = memPol.includeExternal ? [...activeExtList] : [];
                        const nextList = isOn ? base.filter((x) => x !== srcKey) : [...new Set([...base, srcKey])];
                        const hostLbl = extLabels[hostKey] || hostKey;
                        void savePolicyPatch(
                            { includeExternal: nextList.length > 0, externalSources: nextList },
                            nextList.length === 0
                                ? (ru ? `✓ Только ${hostLbl} (другие среды отключены).` : `✓ ${hostLbl} only.`)
                                : (isOn
                                    ? (ru ? `✓ ${sLabel} отключён для этого проекта.` : `✓ ${sLabel} excluded for this project.`)
                                    : (ru ? `✓ ${sLabel} добавлен к памяти проекта.` : `✓ ${sLabel} included in project memory.`))
                        );
                    });
                    grpExt.append(bSrc);
                }
                scopeBar.append(sepEl, grpExt);
            }

            if (branchCardsCount > 0) {
                const bMerge = mk('button', 'agy-pm-scope-btn', `${chrT('mergeBranch')} (${branchCardsCount})`);
                bMerge.type = 'button';
                bMerge.dataset.action = 'branch-merge';
                bMerge.style.cssText = 'margin-left:auto;border-color:rgba(52,211,153,0.45);color:#34d399;';
                bMerge.title = chrT('tipMergeBranch');
                bMerge.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (ctxChrMergeOpen) { ctxChrMergeOpen = false; renderChronicleInsidePopover(); }
                    else { void openBranchMergeDrawer(); }
                });
                scopeBar.append(bMerge, mkHelpTip(chrT('mergeBranch'), chrT('tipMergeBranch')));
            }
        }
        // Feature-detected roving-tabindex fallback when native HTML `focusgroup` is unsupported
        if (!('focusGroup' in HTMLElement.prototype)) {
            const tbBtns = Array.from(scopeBar.querySelectorAll('button'));
            tbBtns.forEach((b, i) => { b.tabIndex = i === 0 ? 0 : -1; });
            scopeBar.addEventListener('focusin', (ev) => {
                if (tbBtns.includes(ev.target)) tbBtns.forEach((b) => { b.tabIndex = b === ev.target ? 0 : -1; });
            });
            scopeBar.addEventListener('keydown', (ev) => {
                const idx = tbBtns.indexOf(document.activeElement);
                if (idx < 0) return;
                const rtl = getComputedStyle(scopeBar).direction === 'rtl';
                let nextIdx = -1;
                if (ev.key === 'ArrowRight') nextIdx = (idx + (rtl ? -1 : 1) + tbBtns.length) % tbBtns.length;
                else if (ev.key === 'ArrowLeft') nextIdx = (idx + (rtl ? 1 : -1) + tbBtns.length) % tbBtns.length;
                else if (ev.key === 'Home') nextIdx = 0;
                else if (ev.key === 'End') nextIdx = tbBtns.length - 1;
                if (nextIdx >= 0) {
                    ev.preventDefault();
                    tbBtns[nextIdx].focus();
                }
            });
        }
        ctxPopover.append(scopeBar);

        // Background History Sync active/paused/review banner
        if (hsBusy) {
            const hb = mk('button', 'agy-hs-banner busy');
            hb.type = 'button';
            hb.append(
                mk('span', '', ru
                    ? `⏳ Сборка истории: ${Number(hsState.percent || 0)}% (пакет ${hsState.completedChunks || 0}/${hsState.totalChunks || 0})`
                    : `⏳ History sync: ${Number(hsState.percent || 0)}% (batch ${hsState.completedChunks || 0}/${hsState.totalChunks || 0})`),
                mk('span', '', ru ? 'Открыть ›' : 'Open ›')
            );
            hb.addEventListener('click', (e) => { e.stopPropagation(); openHistoryWizard(); });
            ctxPopover.append(hb);
        } else if (hsState?.status === 'paused') {
            const hb = mk('button', 'agy-hs-banner busy');
            hb.type = 'button';
            hb.append(
                mk('span', '', ru
                    ? `⏸ Сборка истории на паузе (${hsState.completedChunks || 0}/${hsState.totalChunks || 0})`
                    : `⏸ History sync paused (${hsState.completedChunks || 0}/${hsState.totalChunks || 0})`),
                mk('span', '', ru ? 'Продолжить ›' : 'Resume ›')
            );
            hb.addEventListener('click', (e) => { e.stopPropagation(); openHistoryWizard(); });
            ctxPopover.append(hb);
        } else if (hsState?.status === 'review_ready') {
            const nDraft = Array.isArray(hsState.draftItems) ? hsState.draftItems.length : Number(hsState.topicsFound || 0);
            const hb = mk('button', 'agy-hs-banner');
            hb.type = 'button';
            hb.append(
                mk('span', '', ru ? `✓ Черновик истории готов (${nDraft} тем)` : `✓ History draft ready (${nDraft} topics)`),
                mk('span', '', ru ? 'Проверить ›' : 'Review ›')
            );
            hb.addEventListener('click', (e) => { e.stopPropagation(); openHistoryWizard(); });
            ctxPopover.append(hb);
        }

        // Gentle first-run onboarding card (when project memory is empty & no sync done yet)
        if (Number(counts.total || 0) === 0 && !hsState && provMode !== 'off' && !isPmOnboardDismissed(activePk)) {
            const ob = mk('div', 'agy-pm-onboard');
            ob.append(
                mk('strong', '', ru ? 'С чего начать память этого проекта?' : 'How should Project Memory start?'),
                mk('div', 'agy-sc-preview', ru
                    ? 'Соберите темы из всей прошлой истории (AntiGravity, Codex, Claude) — или начните с чистого листа. Прошлые чаты тогда не попадут, но запустить сборку можно позже в любой момент.'
                    : 'Build topics from past project chats (AntiGravity, Codex, Claude) — or start fresh from this moment. You can run history sync anytime later.')
            );
            const obRow = mk('div', '');
            obRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
            const bSyncAll = mk('button', 'agy-sc-btn sm primary', ru ? 'Собрать из всей истории' : 'Build from full history');
            bSyncAll.type = 'button';
            bSyncAll.addEventListener('click', (e) => { e.stopPropagation(); openHistoryWizard(); });
            const bFresh = mk('button', 'agy-sc-btn sm', ru ? 'С чистого листа' : 'Start fresh');
            bFresh.type = 'button';
            bFresh.addEventListener('click', (e) => {
                e.stopPropagation();
                dismissPmOnboard(activePk);
                renderChronicleInsidePopover();
            });
            obRow.append(bSyncAll, bFresh);
            ob.append(obRow);
            ctxPopover.append(ob);
        }

        // 4 plain-Russian tabs + clickable project chip
        const navRow = mk('div', 'agy-sc-legend');
        navRow.style.flexShrink = '0';
        const seg = mk('div', 'agy-sc-pills');
        const tabs = ru
            ? [['plane1', `В фокусе (${counts.plane1 || 0})`], ['plane2', `В фоне (${counts.plane2 || 0})`], ['plane3', `Отложенные (${counts.plane3 || 0})`], ['archive', `Архив (${counts.archive || 0})`]]
            : [['plane1', `Focus (${counts.plane1 || 0})`], ['plane2', `Background (${counts.plane2 || 0})`], ['plane3', `Later (${counts.plane3 || 0})`], ['archive', `Archive (${counts.archive || 0})`]];
        for (const [pk, lbl] of tabs) {
            const tb = mk('button', 'agy-sc-pill' + (ctxChrPlane === pk ? ' on-keep' : ''), lbl);
            tb.type = 'button';
            tb.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxChrPlane = pk;
                ctxChrEditId = '';
                renderChronicleInsidePopover();
            });
            seg.append(tb);
        }
        const rawProjLbl = String(ctxChrData?.activeProjectLabel || '').trim();
        const isNoWs = !rawProjLbl || rawProjLbl === 'Global / No Workspace' || activePk === 'global-unassigned';
        const projText = isNoWs ? (ru ? 'Без папки' : 'No workspace') : rawProjLbl;
        const sibCnt = Number(ctxChrData?.siblingChatsCount || 0);
        const projChip = mk('button', 'agy-chr-proj-chip');
        projChip.type = 'button';
        projChip.innerHTML = AGY_CHR_FOLDER_SVG;
        const pTxt = mk('span', '', memPol.isChatIsolated
            ? `${projText} · 1 ▾`
            : ((!isNoWs && sibCnt > 1) ? `${projText} · ${sibCnt} ▾` : `${projText} ▾`));
        pTxt.style.cssText = 'overflow:hidden;text-overflow:ellipsis;';
        projChip.append(pTxt);
        projChip.title = memPol.isChatIsolated
            ? (ru ? `Режим «Только чат» (проект: ${projText}). Нажмите, чтобы сменить привязку чата к проекту.` : `Single-chat isolation (project: "${projText}"). Click to reassign project.`)
            : (isNoWs
                ? (ru
                    ? 'Общая корзина для чатов без открытой папки. Нажмите, чтобы привязать этот чат к конкретному проекту и изолировать от случайных диалогов.'
                    : 'Shared bucket for chats without a workspace folder. Click to assign this chat to a real project.')
                : (ru
                    ? `Память строго этого проекта (${projText}). Нажмите, чтобы привязать этот чат к другому проекту.`
                    : `Scoped strictly to "${projText}". Click to assign this chat to another project.`));
        projChip.addEventListener('click', (e) => {
            e.stopPropagation();
            ctxChrAssignOpen = !ctxChrAssignOpen;
            if (ctxChrAssignOpen) ctxChrSettingsOpen = false;
            renderChronicleInsidePopover();
        });
        navRow.append(seg, projChip);
        ctxPopover.append(navRow);

        // Stage 2: Inline Branch Merge & Conflict Resolution panel
        if (ctxChrMergeOpen) {
            const mb = mk('div', 'agy-chr-panel-box');
            mb.dataset.panel = 'branch-merge';
            mb.addEventListener('click', (e) => e.stopPropagation());
            mb.append(mk('strong', '', chrT('mergePanelTitle')));
            if (ctxChrMergeBusy) {
                mb.append(mk('div', 'agy-pm-sub', ru ? 'Проверяю совпадения и конфликты с проектом…' : 'Scanning overlaps & conflicts with project…'));
            } else if (!ctxChrMergePreview || !ctxChrMergePreview.ok) {
                mb.append(mk('div', 'agy-pm-sub', ctxChrMergePreview?.error || (ru ? 'Нет данных для слияния.' : 'Nothing to merge.')));
            } else if (!ctxChrMergePreview.totalCount) {
                mb.append(mk('div', 'agy-pm-sub', ru ? 'В этой ветке пока нет приватных карточек.' : 'No private branch cards to merge.'));
            } else {
                const p = ctxChrMergePreview;
                mb.append(mk('div', 'agy-pm-sub', ru
                    ? `Найдено карточек ветки: ${p.totalCount} (чистых: ${p.cleanCount} · пересечений: ${p.conflictCount}).`
                    : `Branch cards: ${p.totalCount} (clean: ${p.cleanCount} · overlaps: ${p.conflictCount}).`));
                const confMap = new Map((p.conflicts || []).map((c) => [c.branchTopicId, c]));
                for (const bc of (p.branchCards || []).slice(0, 14)) {
                    const rowBox = mk('div', '');
                    rowBox.style.cssText = 'padding:6px 8px;border-radius:7px;border:1px solid rgba(160,174,192,0.18);background:rgba(255,255,255,0.02);display:flex;flex-direction:column;gap:4px;';
                    const cf = confMap.get(bc.topicId);
                    rowBox.append(mk('strong', '', (cf ? '⚠ ' : '✓ ') + bc.title));
                    if (cf) {
                        rowBox.append(mk('div', 'agy-pm-sub', ru
                            ? `Совпадение с проектом: «${cf.projectTitle}» (${cf.reason})`
                            : `Overlaps project card: "${cf.projectTitle}" (${cf.reason})`));
                        const sel = mk('select', 'agy-chr-select');
                        const curAct = ctxChrMergeResolutions[bc.topicId]?.action || 'replace_project';
                        for (const [val, lbl] of [
                            ['replace_project', ru ? 'Заменить карточку проекта (новая важнее)' : 'Replace project card (branch wins)'],
                            ['promote', ru ? 'Добавить рядом как отдельную тему' : 'Keep both (add alongside)'],
                            ['keep_project', ru ? 'Оставить карточку проекта (архив ветки)' : 'Keep project card (archive branch)'],
                            ['skip', ru ? 'Пропустить (оставить в ветке)' : 'Skip (leave in branch)'],
                        ]) {
                            const o = document.createElement('option');
                            o.value = val;
                            o.textContent = lbl;
                            if (val === curAct) o.selected = true;
                            sel.append(o);
                        }
                        sel.addEventListener('change', () => {
                            ctxChrMergeResolutions[bc.topicId] = { action: sel.value, projectTopicId: cf.projectTopicId };
                        });
                        rowBox.append(sel);
                    }
                    mb.append(rowBox);
                }
                const mFoot = mk('div', 'agy-sc-edit-actions');
                const mCan = mk('button', 'agy-sc-btn sm', ru ? 'Отмена' : 'Cancel'); mCan.type = 'button';
                mCan.addEventListener('click', () => { ctxChrMergeOpen = false; renderChronicleInsidePopover(); });
                const mGo = mk('button', 'agy-sc-btn sm primary', chrT('mergeApply')); mGo.type = 'button';
                mGo.addEventListener('click', async () => {
                    mGo.disabled = true;
                    try {
                        const liveConvId = getActiveConversationId() || '';
                        const fallbackSess = String(ctxChrData?.activeSessionUid || '');
                        const r = await fetch('http://127.0.0.1:39228/api/crossmem/chronicle/branch-merge', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                convId: liveConvId,
                                ...(!liveConvId && fallbackSess ? { sessionUid: fallbackSess } : {}),
                                projectKey: activePk,
                                resolutions: ctxChrMergeResolutions,
                                switchToProjectScope: true,
                            }),
                        });
                        const d = await r.json().catch(() => ({}));
                        if (d && d.ok) {
                            ctxChrMergeOpen = false;
                            ctxChrMergePreview = null;
                            ctxChrMsg = ru
                                ? `✓ Ветка влита: добавлено ${d.promoted || 0}, заменено ${d.replaced || 0}, оставлено проектных ${d.keptProject || 0}.`
                                : `✓ Branch merged: +${d.promoted || 0}, replaced ${d.replaced || 0}, kept project ${d.keptProject || 0}.`;
                        } else {
                            ctxChrMsg = d?.error || 'Error';
                        }
                    } catch (err) { ctxChrMsg = String(err && err.message ? err.message : err); }
                    finally { await loadChronicleData(false); }
                });
                mFoot.append(mCan, mGo);
                mb.append(mFoot);
            }
            ctxPopover.append(mb);
        }

        // Inline Project Reassignment, Creation (0+ folders), Native Migration & Cross-IDE Linking panel
        if (ctxChrAssignOpen) {
            const ab = mk('div', 'agy-chr-panel-box');
            ab.dataset.panel = 'assign-project';
            ab.addEventListener('click', (e) => e.stopPropagation());
            ab.append(mk('strong', '', isNoWs ? chrT('assignTitleStandalone') : chrT('assignTitleProject')));
            const prSel = mk('select', 'agy-chr-select');
            const projects = Array.isArray(ctxChrData?.projects) ? ctxChrData.projects : [];
            const emptyOpt = document.createElement('option');
            emptyOpt.value = '';
            emptyOpt.textContent = ru ? '— Выбрать проект (AGY / Codex / свой) —' : '— Select project (AGY / Codex / custom) —';
            prSel.append(emptyOpt);
            const srcBadge = (ns) => ns === 'agy' ? 'AGY' : (ns === 'codex' ? 'Codex' : (ns === 'manual' ? chrT('badgeCustom') : ''));
            for (const pr of projects) {
                const o = document.createElement('option');
                o.value = pr.projectKey;
                const sb = srcBadge(pr.nativeSource);
                const fCnt = Number(pr.folderCount || 0);
                const fTag = pr.nativeSource ? (fCnt === 0 ? ` · ${chrT('badgeZeroDirs')}` : (fCnt > 1 ? ` · ${fCnt} ${chrT('badgeDirsShort')}` : '')) : '';
                const tagPart = sb ? ` [${sb}${fTag}]` : '';
                o.textContent = `${pr.label}${tagPart} (${pr.cardCount || 0} ${ru ? 'тем' : 'topics'} · ${pr.sessionCount || 0} ${ru ? 'чат.' : 'chats'})`;
                if (pr.projectKey === activePk) o.selected = true;
                prSel.append(o);
            }
            const newInp = mk('input', 'agy-sc-input');
            newInp.type = 'text';
            newInp.placeholder = ru ? '…или создать новый проект (название, даже без папок)' : '…or create a new project name (even with 0 folders)';
            const mvLbl = mk('label', '');
            mvLbl.style.cssText = 'display:inline-flex;align-items:center;gap:5px;font-size:10.5px;cursor:pointer;';
            const mvChk = document.createElement('input'); mvChk.type = 'checkbox'; mvChk.checked = true;
            mvLbl.append(mvChk, mk('span', '', ru ? 'Перенести и объединить темы этого чата с проектом' : 'Move & share topics from this chat with the project'));
            const aFoot = mk('div', 'agy-sc-edit-actions');
            const aCan = mk('button', 'agy-sc-btn sm', ru ? 'Отмена' : 'Cancel'); aCan.type = 'button';
            aCan.addEventListener('click', () => { ctxChrAssignOpen = false; renderChronicleInsidePopover(); });
            const aGo = mk('button', 'agy-sc-btn sm primary', chrT('assignApply')); aGo.type = 'button';
            aGo.addEventListener('click', async () => {
                const target = newInp.value.trim() || prSel.value;
                const convId = getActiveConversationId() || '';
                const fallbackSess = String(ctxChrData?.activeSessionUid || '');
                if (!target || (!convId && !fallbackSess)) {
                    ctxChrMsg = ru ? 'Укажите проект и откройте чат.' : 'Choose a project and open a chat.';
                    renderChronicleInsidePopover();
                    return;
                }
                aGo.disabled = true;
                try {
                    const r = await fetch('http://127.0.0.1:39228/api/crossmem/chronicle/assign-project', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            convId,
                            ...(!convId && fallbackSess ? { sessionUid: fallbackSess } : {}),
                            targetProjectKey: target,
                            moveSessionCards: mvChk.checked,
                            createManual: Boolean(newInp.value.trim()),
                        })
                    });
                    const d = await r.json();
                    if (d && d.ok) {
                        ctxChrAssignOpen = false;
                        ctxChrHsScan = null;
                        ctxChrMsg = ru
                            ? `✓ Чат привязан к проекту «${d.projectLabel}» (перенесено тем: ${d.movedCards || 0}).`
                            : `✓ Linked to "${d.projectLabel}" (moved ${d.movedCards || 0} topics).`;
                    } else {
                        ctxChrMsg = (d && d.error) || 'Error';
                    }
                } catch (err) { ctxChrMsg = String(err.message || err); }
                finally { await loadChronicleData(false); }
            });
            aFoot.append(aCan, aGo);

            if (isNoWs) {
                const aMig = mk('button', 'agy-sc-btn sm', chrT('assignMigrate'));
                aMig.type = 'button';
                aMig.title = ru
                    ? 'Привяжет память к проекту и создаст нативный чат в проекте (или скопирует готовый handoff-промпт)'
                    : 'Links memory and creates a native project chat (or copies lossless handoff brief)';
                aMig.addEventListener('click', async () => {
                    const target = newInp.value.trim() || prSel.value;
                    const convId = getActiveConversationId() || '';
                    const fallbackSess = String(ctxChrData?.activeSessionUid || '');
                    if (!target || (!convId && !fallbackSess)) {
                        ctxChrMsg = ru ? 'Сначала выберите целевой проект.' : 'Choose a target project first.';
                        renderChronicleInsidePopover();
                        return;
                    }
                    aMig.disabled = true;
                    try {
                        const r = await fetch('http://127.0.0.1:39228/api/crossmem/chronicle/migrate-project', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                convId,
                                ...(!convId && fallbackSess ? { sessionUid: fallbackSess } : {}),
                                targetProjectKey: target,
                                moveSessionCards: mvChk.checked,
                            }),
                        });
                        const d = await r.json();
                        if (d && d.ok) {
                            ctxChrAssignOpen = false;
                            ctxChrHsScan = null;
                            if (d.nativeCreated) {
                                ctxChrMsg = ru
                                    ? `✓ Создан нативный чат в «${d.projectLabel}» и перенесено тем: ${d.movedCards || 0}.`
                                    : `✓ Created native chat in "${d.projectLabel}" (moved ${d.movedCards || 0} topics).`;
                            } else {
                                if (d.briefPrompt && navigator.clipboard && navigator.clipboard.writeText) {
                                    try { await navigator.clipboard.writeText(d.briefPrompt); } catch {}
                                }
                                ctxChrMsg = ru
                                    ? `✓ Память перенесена в «${d.projectLabel}», а Handoff-промпт скопирован — вставьте в новый чат проекта.`
                                    : `✓ Memory moved to "${d.projectLabel}" and handoff brief copied — paste into a new chat in that project.`;
                            }
                        } else {
                            ctxChrMsg = d?.error || 'Error';
                        }
                    } catch (err) { ctxChrMsg = String(err.message || err); }
                    finally { await loadChronicleData(false); }
                });
                aFoot.append(aMig);
            }

            ab.append(prSel, newInp, mvLbl, aFoot);

            // Stage 2: Manual cross-IDE project links + detach back to standalone
            if (!isNoWs && activePk) {
                const linkedList = Array.isArray(ctxChrData?.activeProjectLinked) ? ctxChrData.activeProjectLinked : [];
                const linkSec = mk('div', '');
                linkSec.style.cssText = 'margin-top:6px;padding-top:6px;border-top:1px solid rgba(160,174,192,0.14);display:flex;flex-direction:column;gap:5px;';
                linkSec.append(mk('div', 'agy-pm-sub', chrT('linkedProjectsTitle')));
                if (linkedList.length) {
                    const lRow = mk('div', '');
                    lRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;';
                    for (const lp of linkedList) {
                        const chip = mk('button', 'agy-pm-scope-btn', `${lp.label}${lp.nativeSource ? ` [${srcBadge(lp.nativeSource)}]` : ''} ×`);
                        chip.type = 'button';
                        chip.title = ru ? 'Отвязать проект' : 'Unlink project';
                        chip.addEventListener('click', async () => {
                            await fetch('http://127.0.0.1:39228/api/crossmem/chronicle/project-link', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ action: 'unlink', projectKeyA: activePk, projectKeyB: lp.projectKey }),
                            }).catch(() => {});
                            ctxChrMsg = ru ? `✓ Связь с «${lp.label}» отключена.` : `✓ Unlinked "${lp.label}".`;
                            await loadChronicleData(false);
                        });
                        lRow.append(chip);
                    }
                    linkSec.append(lRow);
                }
                const linkedSet = new Set([activePk, ...linkedList.map((x) => x.projectKey)]);
                const linkable = projects.filter((p) => !linkedSet.has(p.projectKey));
                if (linkable.length) {
                    const addLinkRow = mk('div', '');
                    addLinkRow.style.cssText = 'display:flex;gap:5px;align-items:center;';
                    const lSel = mk('select', 'agy-chr-select');
                    lSel.style.flex = '1';
                    const lo0 = document.createElement('option');
                    lo0.value = '';
                    lo0.textContent = ru ? '+ Связать с проектом другой IDE…' : '+ Link another IDE project…';
                    lSel.append(lo0);
                    for (const p of linkable) {
                        const lo = document.createElement('option');
                        lo.value = p.projectKey;
                        lo.textContent = `${p.label}${p.nativeSource ? ` [${srcBadge(p.nativeSource)}]` : ''}`;
                        lSel.append(lo);
                    }
                    const lBtn = mk('button', 'agy-sc-btn sm', ru ? 'Связать' : 'Link');
                    lBtn.type = 'button';
                    lBtn.addEventListener('click', async () => {
                        if (!lSel.value) return;
                        lBtn.disabled = true;
                        await fetch('http://127.0.0.1:39228/api/crossmem/chronicle/project-link', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ action: 'link', projectKeyA: activePk, projectKeyB: lSel.value }),
                        }).catch(() => {});
                        ctxChrMsg = ru ? '✓ Проекты связаны (общая память активна).' : '✓ Projects linked.';
                        await loadChronicleData(false);
                    });
                    addLinkRow.append(lSel, lBtn);
                    linkSec.append(addLinkRow);
                }
                const detachBtn = mk('button', 'agy-sc-link', chrT('detachStandalone'));
                detachBtn.type = 'button';
                detachBtn.style.cssText = 'align-self:flex-start;font-size:10.5px;color:#9aa3b2;padding-top:2px;';
                detachBtn.addEventListener('click', async () => {
                    const convId = getActiveConversationId() || '';
                    const fallbackSess = String(ctxChrData?.activeSessionUid || '');
                    await fetch('http://127.0.0.1:39228/api/crossmem/chronicle/assign-project', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ convId, ...(!convId && fallbackSess ? { sessionUid: fallbackSess } : {}), targetProjectKey: 'global-unassigned', moveSessionCards: false }),
                    }).catch(() => {});
                    ctxChrAssignOpen = false;
                    ctxChrMsg = ru ? '✓ Чат отвязан в автономный режим.' : '✓ Chat detached to standalone.';
                    await loadChronicleData(false);
                });
                linkSec.append(detachBtn);
                ab.append(linkSec);
            }
            ctxPopover.append(ab);
        }

        // Plain-Russian 1-line explanation of what is in this tab & how much reaches the agent
        const planeHints = ru
            ? {
                plane1: 'Текущие задачи, правила и баги → передаются агенту полностью (цель, факты, ЗА/ПРОТИВ, файлы).',
                plane2: 'Недавние остывшие (4–8 ходов) и родительские темы → передаются агенту кратко (1–2 строки).',
                plane3: 'Незакрытые темы старше 8 ходов (бэклог) → передаётся только заголовок; при упоминании хук вернёт в фокус.',
                archive: 'Завершённые и заменённые → НЕ передаются агенту (0 токенов). При упоминании хук временно подтянет на 1 ход.',
            }
            : {
                plane1: 'Active tasks, pinned rules & open bugs → sent to agent in full detail.',
                plane2: 'Recently cooled (4–8 steps) & parent topics → sent as brief 1–2 line summaries.',
                plane3: 'Older unclosed backlog topics → title only (~0 tokens); auto-lifted when mentioned.',
                archive: 'Completed & superseded history → NOT sent to agent (0 tokens); revived for 1 turn if referenced.',
            };
        const pHintEl = mk('div', 'agy-sc-scope-hint', planeHints[ctxChrPlane] || '');
        pHintEl.style.marginTop = '0';
        ctxPopover.append(pHintEl);

        if (ctxChrPlane === 'archive' && (counts.archive || 0) > 6) {
            const aInp = mk('input', 'agy-sc-input');
            aInp.type = 'search';
            aInp.value = ctxChrArchiveQuery;
            aInp.placeholder = ru ? `Поиск по архиву (${counts.archive || 0})…` : `Filter archive (${counts.archive || 0})…`;
            aInp.style.cssText = 'flex-shrink:0;padding:5px 9px;font-size:11px;';
            aInp.addEventListener('click', (e) => e.stopPropagation());
            aInp.addEventListener('input', () => {
                ctxChrArchiveQuery = aInp.value;
                renderChronicleInsidePopover();
                const ni = ctxPopover.querySelector('input[type="search"]');
                if (ni) { ni.focus(); ni.setSelectionRange(ni.value.length, ni.value.length); }
            });
            ctxPopover.append(aInp);
        }

        // Scrollable compact 2-line list rows (6-8 visible at once!)
        const scroll = mk('div', 'agy-sc-scroll');
        scroll.style.gap = '5px';
        scroll.addEventListener('wheel', (e) => { e.stopPropagation(); }, { passive: true });
        const rawList = (ctxChrData && Array.isArray(ctxChrData[ctxChrPlane])) ? ctxChrData[ctxChrPlane] : [];
        const aNeedle = ctxChrPlane === 'archive' ? ctxChrArchiveQuery.trim().toLowerCase() : '';
        const filteredList = aNeedle
            ? rawList.filter((c) => `${c.title || ''} ${c.layer2Summary || ''}`.toLowerCase().includes(aNeedle))
            : rawList;
        const archiveCap = (ctxChrPlane === 'archive' && !aNeedle && !ctxChrArchiveShowAll) ? 10 : filteredList.length;
        const list = filteredList.slice(0, archiveCap);

        if (!list.length) {
            const emp = mk('div', 'agy-sc-card');
            const emptyTexts = ru
                ? {
                    plane1: 'В фокусе пока пусто. Активные задачи, закреплённые правила и свежие баги появятся здесь автоматически или после нажатия ↻.',
                    plane2: 'В фоне пока пусто. Сюда мягко остывают недавние задачи и родительские темы для текущего фокуса.',
                    plane3: 'Отложенных открытых тем нет. Всё незакрытое хранится здесь и никогда не теряется.',
                    archive: 'Архив пуст. Завершённые и заменённые решения хранятся здесь с возможностью вернуться к ним.',
                }
                : {
                    plane1: 'No topics in focus yet. Active tasks, rules & open bugs appear here automatically.',
                    plane2: 'No background topics yet. Recently touched & parent topics settle here.',
                    plane3: 'No open backlog topics yet.',
                    archive: 'Archive is empty.',
                };
            emp.append(mk('div', 'agy-sc-preview', emptyTexts[ctxChrPlane] || ''));
            scroll.append(emp);
        }

        for (const c of list) {
            const l3 = c.layer3 || {};
            const factsCnt = Array.isArray(l3.canonFacts) ? l3.canonFacts.length : 0;
            const openDefsCnt = (Array.isArray(l3.knownDefects) ? l3.knownDefects : []).filter((d) => d && d.status !== 'resolved').length;
            const linksCnt = Array.isArray(c.links) ? c.links.length : 0;

            const row = mk('button', 'agy-pm-row' + (c.pinned ? ' is-pinned' : ''));
            row.type = 'button';
            row.setAttribute('data-topic-id', c.topicId);

            const dotCls = c.pinned || c.epistemicStatus === 'user_canon'
                ? 'rule'
                : (c.state === 'active_defect_subtask' || openDefsCnt > 0
                    ? 'bug'
                    : (c.kind === 'decision' ? 'decision' : (c.kind === 'exploration' ? 'idea' : (ctxChrPlane === 'archive' ? 'done' : ''))));
            row.append(mk('span', 'agy-pm-dot' + (dotCls ? ' ' + dotCls : '')));

            const body = mk('span', 'agy-pm-body');
            const top = mk('span', 'agy-pm-top');
            top.append(mk('span', 'agy-pm-title', (c.pinned ? '📌 ' : '') + c.title));
            if (c.inQuarantine) {
                const qp = mk('span', 'agy-sc-tag done', ru ? 'Недавно' : 'Recent');
                qp.style.cssText = 'font-size:9px;padding:1px 5px;';
                top.append(qp);
            }
            body.append(top);
            if (c.layer2Summary) {
                body.append(mk('span', 'agy-pm-sub', c.layer2Summary.replace(/\s+/g, ' ').trim()));
            }
            row.append(body);

            const metaBits = [];
            if (openDefsCnt > 0) metaBits.push(`!${openDefsCnt}`);
            if (factsCnt > 0) metaBits.push(ru ? `${factsCnt} ф.` : `${factsCnt}f`);
            if (linksCnt > 0) metaBits.push(ru ? `${linksCnt} св.` : `${linksCnt}L`);
            if (metaBits.length) {
                const mEl = mk('span', 'agy-pm-meta', metaBits.join(' · '));
                if (openDefsCnt > 0) mEl.style.color = '#f87171';
                row.append(mEl);
            }
            row.append(mk('span', 'agy-pm-chev', '›'));

            row.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxChrSelectedId = c.topicId;
                ctxChrEditId = '';
                renderChronicleInsidePopover();
            });
            scroll.append(row);
        }
        if (filteredList.length > list.length) {
            const bMore = mk('button', 'agy-sc-add-trigger', ru
                ? `Показать весь архив (${filteredList.length})`
                : `Show all archived (${filteredList.length})`);
            bMore.type = 'button';
            bMore.style.padding = '6px 10px';
            bMore.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxChrArchiveShowAll = true;
                renderChronicleInsidePopover();
            });
            scroll.append(bMore);
        }
        ctxPopover.append(scroll);
        if (prevTop > 0) scroll.scrollTop = prevTop;

        // Clean bottom bar
        if (!ctxChrAddOpen) {
            const qBar = mk('div', 'agy-sc-quickbar');
            const addBtn = mk('button', 'agy-sc-add-trigger', ru ? '+ Добавить тему' : '+ Add topic');
            addBtn.type = 'button';
            addBtn.style.cssText = 'flex:1;padding:7px 11px;';
            addBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxChrAddOpen = true;
                renderChronicleInsidePopover();
                const el = ctxPopover.querySelector('#agy-chr-new-title');
                if (el) el.focus();
            });
            const histBtn = mk('button', 'agy-sc-btn sm', ru ? '↻ Вся история' : '↻ Full history');
            histBtn.type = 'button';
            histBtn.title = ru ? 'Мастер сборки памяти по всем прошлым чатам проекта' : 'Build memory from all past project chats';
            histBtn.addEventListener('click', (e) => { e.stopPropagation(); openHistoryWizard(); });
            qBar.append(addBtn, histBtn);
            ctxPopover.append(qBar);
        } else {
            const nc = mk('div', 'agy-sc-card');
            nc.style.flexShrink = '0';
            const it = mk('input', 'agy-sc-input');
            it.id = 'agy-chr-new-title';
            it.type = 'text';
            it.placeholder = ru ? 'Заголовок (например: Не публиковать до теста macOS)' : 'Title (e.g. Hold release until macOS check)';
            const ta = mk('textarea', 'agy-sc-ta');
            ta.style.minHeight = '42px';
            ta.placeholder = ru ? 'Подробности, пути к файлам или ограничения…' : 'Details, file paths, or constraints…';
            const fRow = mk('div', 'agy-sc-card-foot');
            const kPills = mk('div', 'agy-sc-pills');
            const kDefs = ru
                ? [['rule', 'Правило 📌'], ['topic', 'Задача'], ['fact', 'Факт (в фон)']]
                : [['rule', 'Rule 📌'], ['topic', 'Task'], ['fact', 'Fact (bg)']];
            for (const [kv, kl] of kDefs) {
                const pb = mk('button', 'agy-sc-pill' + (ctxChrAddKind === kv ? ' on-keep' : ''), kl);
                pb.type = 'button';
                pb.addEventListener('click', (e) => {
                    e.stopPropagation();
                    ctxChrAddKind = kv;
                    kPills.querySelectorAll('button').forEach((x) => x.className = 'agy-sc-pill');
                    pb.className = 'agy-sc-pill on-keep';
                });
                kPills.append(pb);
            }
            const acts = mk('span', 'agy-sc-meta-right');
            const bCan = mk('button', 'agy-sc-btn sm', ru ? 'Отмена' : 'Cancel'); bCan.type = 'button';
            bCan.addEventListener('click', (e) => { e.stopPropagation(); ctxChrAddOpen = false; renderChronicleInsidePopover(); });
            const bAdd = mk('button', 'agy-sc-btn sm primary', ru ? '✓ Сохранить' : '✓ Save'); bAdd.type = 'button';
            bAdd.addEventListener('click', (e) => {
                e.stopPropagation();
                const title = it.value.trim();
                if (!title) return;
                const isRule = ctxChrAddKind === 'rule';
                ctxChrAddOpen = false;
                void runAct({
                    action: 'upsert',
                    kind: isRule ? 'decision' : ctxChrAddKind,
                    title,
                    layer2Summary: ta.value.trim(),
                    state: ctxChrAddKind === 'fact' ? 'parked_needs_return' : 'foreground_active',
                    epistemicStatus: isRule ? 'user_canon' : 'verified',
                    pinned: isRule,
                }, ru ? '✓ Тема добавлена в память проекта.' : '✓ Added to Project Memory.');
            });
            acts.append(bCan, bAdd);
            fRow.append(kPills, acts);
            nc.append(it, ta, fRow);
            ctxPopover.append(nc);
        }

        if (ctxChrMsg) {
            const stLive = mk('div', 'agy-sc-status', ctxChrMsg);
            stLive.setAttribute('role', 'status');
            ctxPopover.append(stLive);
        }
    }

    function renderContextPopover() {
        if (!ctxPopover.classList.contains('open')) return;
        if (ctxLangMode) {
            renderLangMenuInsidePopover();
            return;
        }
        if (ctxChronicleMode) {
            renderChronicleInsidePopover();
            return;
        }
        if (ctxSmartMode) {
            ctxPopover.classList.remove('is-lang-menu');
            renderSmartCompactInsidePopover();
            return;
        }
        ctxPopover.classList.remove('is-smart-compact', 'is-lang-menu');
        const cfg = getToolkitSettings();
        const convId = getActiveConversationId();
        const d = (lastContextData && lastContextData.convId === convId) ? lastContextData : null;
        if (isLoadingContext && convId) {
            ctxPopover.innerHTML = `
                <div class="agy-ctx-pop-head">
                    <span class="agy-ctx-head-left">${AGY_CTX_ICONS.gauge}<span>${tk('ctxTitle')}</span></span>
                    <span class="agy-ctx-pop-close" id="agy-ctx-pop-close">✕</span>
                </div>
                <div class="agy-ctx-bar-lg" style="position:relative;">
                    <div class="agy-ctx-bar-lg-fill" style="width:45%;background:linear-gradient(90deg,transparent,rgba(148,163,184,0.75),transparent);animation:agy-ctx-shimmer 0.9s linear infinite;"></div>
                </div>
                <div style="color:var(--muted-foreground,#9aa0a6);font-size:11.5px;">${tk('ctxLoading')}</div>
            `;
        } else if (!d || !d.available) {
            ctxPopover.innerHTML = `
                <div class="agy-ctx-pop-head">
                    <span class="agy-ctx-head-left">${AGY_CTX_ICONS.gauge}<span>${tk('ctxTitle')}</span></span>
                    <span class="agy-ctx-pop-close" id="agy-ctx-pop-close">✕</span>
                </div>
                <div style="color:var(--muted-foreground,#9aa0a6);font-size:11.5px;">${tk('ctxNoChat')}</div>
            `;
        } else {
            const color = getLevelColor(d.percent, cfg.contextThreshold);
            const statusLabel = getLevelStatusLabel(d.percent, cfg.contextThreshold);
            const cachedPct = Math.max(0, Math.min(100, Number(d.cacheHitRate || 0)));
            const xr = (d.xray && typeof d.xray === 'object') ? d.xray : null;
            const totalUsed = Math.max(1, Number(d.contextUsed || 0));
            const totalLimit = Math.max(totalUsed, Number(d.contextLimit || 1));

            const segs = xr ? [
                { key: 'base', color: '#a78bfa', label: tk('ctxSegBase'), hint: tk('ctxHintBase'), tokens: Number(xr.baseTokens || 0), count: null },
                { key: 'chat', color: '#38bdf8', label: tk('ctxSegChat'), hint: tk('ctxHintChat'), tokens: Number(xr.chatTokens || 0), count: xr.userMsgs > 0 ? xr.userMsgs : null },
                { key: 'tools', color: '#fb923c', label: tk('ctxSegTools'), hint: tk('ctxHintTools'), tokens: Number(xr.toolsTokens || 0), count: xr.toolSteps > 0 ? xr.toolSteps : null },
                { key: 'media', color: '#f472b6', label: tk('ctxSegMedia'), hint: tk('ctxHintMedia'), tokens: Number(xr.mediaTokens || 0), count: xr.totalImages > 0 ? xr.totalImages : null }
            ] : [];

            const hasBreakdown = segs.length > 0;
            const coloredSegsHtml = hasBreakdown
                ? segs
                    .filter((s) => s.tokens > 0)
                    .map((s) => {
                        const pctOfLimit = Math.max(0.8, (s.tokens / totalLimit) * 100);
                        const share = Math.round((s.tokens / totalUsed) * 100);
                        const cntStr = s.count !== null ? ` (${s.count})` : '';
                        return `<div class="agy-ctx-seg" style="width:${pctOfLimit.toFixed(2)}%;background:${s.color};" title="${s.label}${cntStr}: ${formatCompactTokens(s.tokens)} (${share}%)"></div>`;
                    })
                    .join('')
                : '';
            const barSegsHtml = coloredSegsHtml || `<div class="agy-ctx-seg" style="width:${Math.min(100, d.percent)}%;background:${color};"></div>`;

            let breakdownBodyHtml = '';
            if (hasBreakdown) {
                if (!ctxXrayExpanded) {
                    const legendItemsHtml = segs.map((s) => {
                        const cntHtml = s.count !== null ? ` <span class="agy-ctx-leg-cnt">(${s.count})</span>` : '';
                        return `
                            <div class="agy-ctx-leg-item" title="${s.label}: ${s.hint}">
                                <span class="agy-ctx-leg-label">
                                    <span style="color:${s.color};display:inline-flex;">${AGY_CTX_ICONS[s.key]}</span>
                                    <span style="overflow:hidden;text-overflow:ellipsis;">${s.label}${cntHtml}</span>
                                </span>
                                <span class="agy-ctx-leg-val">${formatCompactTokens(s.tokens)}</span>
                            </div>`;
                    }).join('');
                    breakdownBodyHtml = `<div class="agy-ctx-legend">${legendItemsHtml}</div>`;
                } else {
                    const ranked = segs.slice().sort((a, b) => b.tokens - a.tokens);
                    const rowsHtml = ranked.map((s) => {
                        const share = Math.round((s.tokens / totalUsed) * 100);
                        const cntHtml = s.count !== null ? ` <span class="agy-ctx-leg-cnt">(${s.count})</span>` : '';
                        return `
                            <div class="agy-ctx-cat-row">
                                <div class="agy-ctx-cat-top">
                                    <span class="agy-ctx-cat-name">
                                        <span style="color:${s.color};display:inline-flex;">${AGY_CTX_ICONS[s.key]}</span>
                                        <span>${s.label}${cntHtml}</span>
                                    </span>
                                    <span class="agy-ctx-cat-val">${formatCompactTokens(s.tokens)}<span class="agy-ctx-cat-share">${share}%</span></span>
                                </div>
                                <div class="agy-ctx-cat-track">
                                    <div class="agy-ctx-cat-fill" style="width:${Math.max(s.tokens > 0 ? 2 : 0, share)}%;background:${s.color};"></div>
                                </div>
                                <div class="agy-ctx-cat-hint">${s.hint}</div>
                            </div>`;
                    }).join('');
                    breakdownBodyHtml = `<div class="agy-ctx-expanded-list">${rowsHtml}</div>`;
                }
            } else {
                breakdownBodyHtml = `
                    <div class="agy-ctx-xray-notice">
                        <span>${tk('ctxRestartForBreakdown')}</span>
                        <button type="button" class="agy-ctx-restart-inline" id="agy-ctx-restart-btn">${tk('btnRestartShort')}</button>
                    </div>`;
            }

            const reclaimBadgeHtml = (xr && xr.reclaimPct >= 10 && xr.afterCompactEst > 0)
                ? `<span class="agy-ctx-reclaim-pill">−${xr.reclaimPct}% (~${formatCompactTokens(xr.afterCompactEst)})</span>`
                : '';

            const scaleBlockHtml = hasBreakdown
                ? `<button type="button" class="agy-ctx-scale-trigger" id="agy-ctx-scale-toggle" aria-expanded="${ctxXrayExpanded ? 'true' : 'false'}">
                    <div class="agy-ctx-track-wrap">
                        <div class="agy-ctx-split-bar">${barSegsHtml}</div>
                        <div class="agy-ctx-thr-tick" style="left:${cfg.contextThreshold}%;" title="${tk('ctxThresholdShort', { pct: cfg.contextThreshold })}"></div>
                    </div>
                    <div class="agy-ctx-scale-foot">
                        <span class="agy-ctx-scale-toggle">
                            <span>${ctxXrayExpanded ? tk('ctxCollapseDetails') : tk('ctxExpandDetails')}</span>
                            <span class="agy-ctx-chev${ctxXrayExpanded ? ' open' : ''}">${AGY_CTX_ICONS.chevron}</span>
                        </span>
                        <span>${tk('ctxThresholdShort', { pct: cfg.contextThreshold })}</span>
                    </div>
                </button>`
                : `<div class="agy-ctx-scale-static">
                    <div class="agy-ctx-track-wrap">
                        <div class="agy-ctx-split-bar">${barSegsHtml}</div>
                        <div class="agy-ctx-thr-tick" style="left:${cfg.contextThreshold}%;" title="${tk('ctxThresholdShort', { pct: cfg.contextThreshold })}"></div>
                    </div>
                    <div class="agy-ctx-scale-foot">
                        <span>${tk('ctxXray')}</span>
                        <span>${tk('ctxThresholdShort', { pct: cfg.contextThreshold })}</span>
                    </div>
                </div>`;

            ctxPopover.innerHTML = `
                <div class="agy-ctx-pop-head">
                    <span class="agy-ctx-head-left">${AGY_CTX_ICONS.gauge}<span>${tk('ctxTitle')}</span></span>
                    <span class="agy-ctx-head-right">
                        ${d.model ? `<span class="agy-ctx-model-pill" title="${d.model}">${d.model}</span>` : ''}
                        <span class="agy-ctx-pop-close" id="agy-ctx-pop-close">✕</span>
                    </span>
                </div>
                <div class="agy-ctx-hero">
                    <span class="agy-ctx-hero-left">
                        <span class="agy-ctx-hero-pct">${d.percent}%</span>
                        <span class="agy-ctx-status-pill" style="color:${color};">${statusLabel}</span>
                    </span>
                    <span class="agy-ctx-hero-tokens"><strong>${formatCompactTokens(d.contextUsed)}</strong> / ${formatCompactTokens(d.contextLimit)}</span>
                </div>
                ${scaleBlockHtml}
                ${breakdownBodyHtml}
                <div class="agy-ctx-meta-strip">
                    <span class="agy-ctx-meta-item"><span style="color:#34d399;display:inline-flex;">${AGY_CTX_ICONS.bolt}</span>${tk('ctxCached')}: <strong>${cachedPct}%</strong></span>
                    <span class="agy-ctx-meta-sep">·</span>
                    <span class="agy-ctx-meta-item">${tk('ctxFresh')}: <strong>${formatCompactTokens(d.inputTokens)}</strong></span>
                    <span class="agy-ctx-meta-sep">·</span>
                    <span class="agy-ctx-meta-item">${tk('ctxLastOut')}: <strong>${formatCompactTokens(d.outputTokens)}</strong></span>
                </div>
                <div class="agy-ctx-compact-row">
                    <button type="button" class="agy-ctx-compact-btn" id="agy-ctx-smart-compact" style="flex:1;">
                        <span class="agy-ctx-compact-left">
                            <span style="color:#fbbf24;display:inline-flex;">${AGY_CTX_ICONS.scissors}</span>
                            <span>${isRuLocale() ? 'Умное сжатие чата' : 'Smart Chat Compact'}</span>
                        </span>
                        ${reclaimBadgeHtml}
                    </button>
                </div>
            `;
        }

        const closeBtn = ctxPopover.querySelector('#agy-ctx-pop-close');
        if (closeBtn) closeBtn.addEventListener('click', () => ctxPopover.classList.remove('open'));
        const btwCtxStrip = buildBtwBranchStripEl();
        const ctxHeadEl = ctxPopover.querySelector('.agy-ctx-pop-head');
        if (btwCtxStrip && ctxHeadEl && ctxHeadEl.parentNode) {
            ctxHeadEl.parentNode.insertBefore(btwCtxStrip, ctxHeadEl.nextSibling);
        }
        const scaleToggleBtn = ctxPopover.querySelector('#agy-ctx-scale-toggle');
        if (scaleToggleBtn) {
            scaleToggleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxXrayExpanded = !ctxXrayExpanded;
                renderContextPopover();
            });
        }
        const ctxRestartBtn = ctxPopover.querySelector('#agy-ctx-restart-btn');
        if (ctxRestartBtn) {
            ctxRestartBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                ctxRestartBtn.disabled = true;
                ctxRestartBtn.textContent = '…';
                try { await fetch('http://127.0.0.1:39228/restart'); } catch (err) {}
            });
        }
        const smartBtn = ctxPopover.querySelector('#agy-ctx-smart-compact');
        if (smartBtn) {
            smartBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxLangMode = false;
                ctxSmartMode = true;
                void loadSmartCompactPlan(false);
            });
        }
    }

    // Native Electron WebContentsView z-order bridge:
    // Tells AntiGravity's wcvZOrderController to drop built-in Browser views below the Hub UI
    // whenever any Toolkit popup/dropdown/toast is open, so our UI renders directly under its
    // trigger button ON TOP of everything (never clipped by the built-in browser).
    let agyPortalOverlayActive = false;
    let portalReassertTimer = null;
    let portalBridgePromise = null;

    function hasDirectPortalOverlayApi() {
        return !!(
            (typeof window !== 'undefined' && window.electronNative && window.electronNative.wcvBrowser &&
                typeof window.electronNative.wcvBrowser.setPortalOverlayOpen === 'function') ||
            (typeof window !== 'undefined' && typeof window.__antigravity_set_portal_overlay === 'function')
        );
    }

    function isAnyAgyPopupOpen() {
        const topWrap = document.getElementById('antigravity-topbar-controls');
        const langDrop = document.getElementById('agy-lang-dropdown');
        const tourBack = document.getElementById('agy-tour-backdrop');
        return !!(
            (topWrap && topWrap.classList.contains('show-popup')) ||
            (langDrop && langDrop.classList.contains('open')) ||
            ctxPopover.classList.contains('open') ||
            quotaPopover.classList.contains('open') ||
            bmPopover.classList.contains('open') ||
            searchBackdrop.classList.contains('open') ||
            ctxToast.classList.contains('visible') ||
            starToast.classList.contains('visible') ||
            whatsNewToast.classList.contains('visible') ||
            bmInlinePop.classList.contains('open') ||
            (tourBack && tourBack.classList.contains('open'))
        );
    }

    function ensureNativePortalBridge() {
        if (typeof window === 'undefined' || window.self !== window.top) return Promise.resolve(false);
        const hasNativeStorageDirect = typeof getDirectNativeStorageApi === 'function' && !!getDirectNativeStorageApi();
        if (hasDirectPortalOverlayApi() && hasNativeStorageDirect) return Promise.resolve(true);
        if (document.documentElement && document.documentElement.dataset.agyMainBridgeVer === '3') {
            return Promise.resolve(true);
        }
        if (typeof window.__antigravity_reload_main !== 'function') return Promise.resolve(false);
        if (portalBridgePromise) return portalBridgePromise;
        portalBridgePromise = (async () => {
            try {
                let code = typeof window.__antigravity_last_loc_code === 'string' ? window.__antigravity_last_loc_code : '';
                if (!code || code.length < 50000 || !code.includes('agy-native-storage-write-v3')) {
                    const resp = await fetch('http://127.0.0.1:39228/localization.js?bridge=3&cb=' + Date.now(), { cache: 'no-store' });
                    if (!resp.ok) return false;
                    code = await resp.text();
                }
                if (!code || code.length < 50000 || !code.includes('ANTIGRAVITY_LOC_SUPERSEDED')) return false;
                window.__antigravity_last_loc_code = code;
                if (document.documentElement) {
                    document.documentElement.dataset.agyMainBridgeOnly = '1';
                }
                try {
                    const res = await window.__antigravity_reload_main(code);
                    const ok = !!(res && res.ok && document.documentElement && document.documentElement.dataset.agyMainBridgeVer === '3');
                    if (ok && typeof flushPendingAgyNativeWrites === 'function') {
                        flushPendingAgyNativeWrites();
                    }
                    return ok;
                } finally {
                    if (document.documentElement) {
                        delete document.documentElement.dataset.agyMainBridgeOnly;
                    }
                }
            } catch (e) {
                return false;
            } finally {
                portalBridgePromise = null;
            }
        })();
        return portalBridgePromise;
    }

    function invokeNativePortalOverlay(open) {
        const want = !!open;
        if (document.documentElement) {
            document.documentElement.dataset.agyPortalOpen = want ? '1' : '0';
        }
        try {
            if (typeof window !== 'undefined' && window.electronNative && window.electronNative.wcvBrowser &&
                typeof window.electronNative.wcvBrowser.setPortalOverlayOpen === 'function') {
                const res = window.electronNative.wcvBrowser.setPortalOverlayOpen(want);
                if (res && typeof res.catch === 'function') res.catch(() => {});
                return true;
            }
            if (typeof window !== 'undefined' && typeof window.__antigravity_set_portal_overlay === 'function') {
                const res = window.__antigravity_set_portal_overlay(want);
                if (res && typeof res.catch === 'function') res.catch(() => {});
                return true;
            }
            const bv = document.documentElement && document.documentElement.dataset.agyMainBridgeVer;
            if (bv === '2' || bv === '3') {
                document.dispatchEvent(new Event('agy-portal-overlay-sync-v2'));
                return true;
            }
            void ensureNativePortalBridge();
        } catch (e) {}
        return false;
    }

    function syncNativePortalOverlay() {
        const anyAgyOpen = isAnyAgyPopupOpen();
        if (anyAgyOpen) {
            const wasActive = agyPortalOverlayActive;
            agyPortalOverlayActive = true;
            invokeNativePortalOverlay(true);
            if (!wasActive) {
                if (portalReassertTimer) clearTimeout(portalReassertTimer);
                portalReassertTimer = setTimeout(() => {
                    portalReassertTimer = null;
                    if (agyPortalOverlayActive && isAnyAgyPopupOpen()) {
                        invokeNativePortalOverlay(true);
                    } else if (agyPortalOverlayActive) {
                        agyPortalOverlayActive = false;
                        invokeNativePortalOverlay(false);
                    }
                }, 45);
            }
        } else {
            const wasStuckInDom = !!(document.documentElement && document.documentElement.dataset.agyPortalOpen === '1');
            if (agyPortalOverlayActive || wasStuckInDom) {
                agyPortalOverlayActive = false;
                if (portalReassertTimer) {
                    clearTimeout(portalReassertTimer);
                    portalReassertTimer = null;
                }
                // Always release native portal overlay unconditionally so Built-in Browser
                // immediately regains clicks & scrolling (Base-UI keeps empty [data-base-ui-portal] nodes in DOM!)
                invokeNativePortalOverlay(false);
            }
        }
    }
    window.__agy_sync_portal_overlay = syncNativePortalOverlay;

    function positionDropdownUnderAnchor(panelEl, preferredAnchor, panelWidth) {
        if (!panelEl) return;
        const miniEl = document.getElementById('agy-ctx-mini-bar');
        const controlsEl = document.getElementById('antigravity-topbar-controls');
        let anchor = preferredAnchor;
        if (!anchor || anchor.getBoundingClientRect().width === 0) {
            anchor = (miniEl && miniEl.getBoundingClientRect().width > 0) ? miniEl : controlsEl;
        }
        if (!anchor) return;
        const r = anchor.getBoundingClientRect();
        if (!r || r.width === 0) return;
        const w = panelWidth || panelEl.offsetWidth || 304;
        const top = Math.min(Math.max(8, window.innerHeight - 210), Math.round(r.bottom + 6));
        // Flush right-edge alignment with the trigger element (matches topbar-right dropdown UX), clamped safely inside viewport
        const idealRight = Math.round(window.innerWidth - r.right);
        const maxRight = Math.max(10, window.innerWidth - w - 10);
        const right = Math.max(10, Math.min(idealRight, maxRight));
        panelEl.style.top = top + 'px';
        panelEl.style.left = 'auto';
        panelEl.style.right = right + 'px';
    }

    function maybeTriggerThresholdToast(data) {
        const cfg = getToolkitSettings();
        const curConvId = getActiveConversationId();
        const inChatView = !!document.querySelector('[data-testid="autoscroll-viewport"]');
        // Never show floating auto-popup when the topbar mini-bar is already visible,
        // or when viewing another chat / non-chat screen / while switching chats
        if (
            !cfg.contextEnabled ||
            cfg.contextShowMiniBar ||
            !cfg.contextAutoPopup ||
            isLoadingContext ||
            !curConvId ||
            !inChatView ||
            !data ||
            !data.available ||
            data.convId !== curConvId
        ) {
            ctxToast.classList.remove('visible');
            return;
        }
        if (data.percent < cfg.contextThreshold) {
            ctxToast.classList.remove('visible');
            return;
        }

        const alertKey = `${data.convId}:${data.compactionAnchor || 0}:${cfg.contextThreshold}`;
        if (dismissedAlertKeys.has(alertKey)) return;

        const color = getLevelColor(data.percent, cfg.contextThreshold);
        ctxToast.innerHTML = `
            <div class="agy-ctx-alert-title">
                <span><span class="agy-ctx-alert-dot" style="background:${color};"></span>${tk('ctxAlertTitle', { pct: data.percent })}</span>
                <span class="agy-ctx-pop-close" id="agy-toast-x">✕</span>
            </div>
            <div class="agy-ctx-bar-lg">
                <div class="agy-ctx-bar-lg-fill" style="width:${data.percent}%;background:${color};"></div>
            </div>
            <div class="agy-ctx-alert-body">${tk('ctxAlertBody', { used: formatCompactTokens(data.contextUsed), limit: formatCompactTokens(data.contextLimit) })}</div>
            <div class="agy-ctx-pop-actions">
                <button type="button" class="agy-mini-btn accent" id="agy-toast-copy">${AGY_CTX_ICONS.scissors}<span>${tk('ctxCopyCompact')}</span></button>
                <button type="button" class="agy-mini-btn" id="agy-toast-dismiss">${tk('ctxDismiss')}</button>
            </div>
        `;
        positionDropdownUnderAnchor(ctxToast, null, 332);
        ctxToast.classList.add('visible');

        const dismissFn = () => {
            dismissedAlertKeys.add(alertKey);
            ctxToast.classList.remove('visible');
        };
        const xBtn = ctxToast.querySelector('#agy-toast-x');
        const disBtn = ctxToast.querySelector('#agy-toast-dismiss');
        const cpBtn = ctxToast.querySelector('#agy-toast-copy');
        if (xBtn) xBtn.addEventListener('click', dismissFn);
        if (disBtn) disBtn.addEventListener('click', dismissFn);
        if (cpBtn) {
            cpBtn.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText('[/compact](slashCommand;compact) ');
                    cpBtn.textContent = '✓ ' + tk('ctxCopied');
                    setTimeout(dismissFn, 1100);
                } catch (e) {}
            });
        }
    }

    // One-time polite GitHub Star prompt (localized in all 12 languages, shown after 3 days of active use, persisted forever on any action)
    const AGY_STAR_MIN_AGE_MS = 72 * 60 * 60 * 1000; // 3 days (72 hours)
    let starPromptTimer = null;
    let starThanksTimer = null;
    let starPromptRetries = 0;
    let starPromptShownInSession = false;
    let starToastShowingThanks = false;
    let lastUserActivityAt = 0;

    const onStarUserActivity = () => { lastUserActivityAt = Date.now(); };
    document.addEventListener('pointerdown', onStarUserActivity, { passive: true, capture: true });
    document.addEventListener('keydown', onStarUserActivity, { passive: true, capture: true });

    function openExternalUrl(url) {
        try {
            if (window.electronNative && typeof window.electronNative.openExternal === 'function') {
                window.electronNative.openExternal(url);
            } else if (typeof window.__antigravity_open_external === 'function') {
                window.__antigravity_open_external(url);
            } else {
                window.open(url, '_blank', 'noopener,noreferrer');
            }
        } catch (e) {
            try { window.open(url, '_blank', 'noopener,noreferrer'); } catch (e2) {}
        }
    }

    function cancelStarPromptTimers() {
        if (starPromptTimer) {
            clearTimeout(starPromptTimer);
            starPromptTimer = null;
        }
        if (starThanksTimer) {
            clearTimeout(starThanksTimer);
            starThanksTimer = null;
        }
    }

    function dismissStarPromptForever(showThanksMs) {
        cancelStarPromptTimers();
        saveToolkitSettings({ starPromptDone: true });
        if (showThanksMs > 0) {
            starToastShowingThanks = true;
            starToast.innerHTML = `<div class="agy-star-thanks">✓ ${tk('starThanks')}</div>`;
            starThanksTimer = setTimeout(() => {
                starThanksTimer = null;
                starToastShowingThanks = false;
                starToast.classList.remove('visible');
            }, showThanksMs);
        } else {
            starToastShowingThanks = false;
            starToast.classList.remove('visible');
        }
    }

    function renderStarToast() {
        if (starToastShowingThanks) return;
        const repoSlug = (typeof AGY_GITHUB_REPO === 'string' && AGY_GITHUB_REPO)
            ? AGY_GITHUB_REPO
            : 'WiseYaroslav28/antigravity-features-v2';
        const repoUrl = 'https://github.com/' + repoSlug;
        starToast.innerHTML = `
            <div class="agy-star-toast-head">
                <span class="agy-star-toast-title"><span style="color:#fbbf24;display:inline-flex;">${AGY_CTX_ICONS.star}</span><span>${tk('starTitle')}</span></span>
                <span class="agy-ctx-pop-close" id="agy-star-x" role="button" tabindex="0">✕</span>
            </div>
            <div class="agy-ctx-alert-body">${tk('starBody')}</div>
            <div class="agy-star-toast-actions">
                <button type="button" class="agy-mini-btn star-cta" id="agy-star-cta">${AGY_CTX_ICONS.star}<span>${tk('starCta')}</span></button>
                <button type="button" class="agy-mini-btn" id="agy-star-already">✓ ${tk('starAlready')}</button>
            </div>
        `;
        const xBtn = starToast.querySelector('#agy-star-x');
        const ctaBtn = starToast.querySelector('#agy-star-cta');
        const alreadyBtn = starToast.querySelector('#agy-star-already');
        if (xBtn) xBtn.addEventListener('click', () => dismissStarPromptForever(0));
        if (alreadyBtn) alreadyBtn.addEventListener('click', () => dismissStarPromptForever(1200));
        if (ctaBtn) {
            ctaBtn.addEventListener('click', () => {
                openExternalUrl(repoUrl);
                dismissStarPromptForever(1500);
            });
        }
    }

    function scheduleStarPrompt(delayMs) {
        if (typeof window === 'undefined' || window.self !== window.top) return;
        if (starPromptShownInSession) return;
        if (getToolkitSettings().starPromptDone) return;
        if (starPromptTimer) clearTimeout(starPromptTimer);
        starPromptTimer = setTimeout(() => {
            starPromptTimer = null;
            if (starPromptShownInSession) return;
            const cfg = getToolkitSettings();
            if (cfg.starPromptDone) return;

            const now = Date.now();
            if (!cfg.firstSeenAt) {
                // Record first-seen timestamp cleanly across all 4 storage layers without marking settings manually edited
                saveToolkitSettings({ firstSeenAt: now }, { fromHydration: true });
                return;
            }
            const elapsedMs = now - cfg.firstSeenAt;
            if (elapsedMs < AGY_STAR_MIN_AGE_MS) {
                const remainingMs = AGY_STAR_MIN_AGE_MS - elapsedMs;
                if (remainingMs <= 6 * 60 * 60 * 1000) {
                    scheduleStarPrompt(remainingMs + 5000);
                }
                return;
            }

            const controlsEl = document.getElementById('antigravity-topbar-controls');
            const controlsReady = !!(controlsEl && controlsEl.getBoundingClientRect().width > 0);
            const hasLiveActivity = !!(getActiveConversationId() || (lastUserActivityAt > 0 && (now - lastUserActivityAt) < 120000));
            if (document.hidden || !controlsReady || !hasLiveActivity || isAnyAgyPopupOpen() || hasVisibleBlockingModal()) {
                if (starPromptRetries < 12) {
                    starPromptRetries++;
                    scheduleStarPrompt(20000);
                }
                return;
            }
            starPromptShownInSession = true;
            renderStarToast();
            positionDropdownUnderAnchor(starToast, controlsEl, 332);
            starToast.classList.add('visible');
        }, delayMs);
    }

    // Curated "Spotlight" Feature Discovery Toast (all 12 languages, ALWAYS re-openable from menu!)
    // Auto-popup ONLY fires when we explicitly enable a new spotlight campaign on a Stable release
    // AND the user has already used the plugin for >= 24h (never nags on patches, betas, or Day-0 installs!).
    const AGY_WHATS_NEW_MILESTONE = '5.4.0';
    const AGY_SPOTLIGHT_ID = '2026-12-crossmem-v54';
    const AGY_SPOTLIGHT_AUTO_POPUP = true;
    const AGY_SPOTLIGHT_MIN_INSTALL_AGE_MS = 24 * 60 * 60 * 1000;
    const AGY_WHATS_NEW_I18N = {
        en: {
            btn: "What's new",
            title: "What's new in v5.4 + CrossMem v1.7",
            sub: 'New capabilities arrived via auto-update — here is what you can turn on:',
            onDef: 'ON by default (0 keys): 12-language UI, <50ms cross-IDE search, 5h/1w Quota HUD & bookmarks.',
            offDef: 'Optional (connect AI engine): Project Memory Chronicle (BETA) & Smart /compact thesis builder (BETA).',
            b1: '1-in-1 CrossMem UI for Codex & Claude: sticky topbar, strict active chat binding (zero AGY leaks) & 12 languages.',
            b2: 'Native Projects & Chat Branches: 0/N-folder AGY & Codex projects, standalone isolation, “Merge branch” + rich ? tooltips.',
            b3: 'Hot Backend Handoff (zero IDE restarts on backend updates), SSE live heartbeat streaming & live CLI model discovery.',
            warn: 'Subscription CLI trade-off: connecting Codex/Claude/AGY CLI boosts memory quality, but uses your local 5h/weekly IDE quota faster.',
            ctaSettings: '⚙ Configure AI & IDEs',
            ctaGuide: '📖 Guide',
            ctaOk: 'Got it'
        },
        ru: {
            btn: 'Что нового',
            title: 'Что нового в v5.4 + CrossMem v1.7',
            sub: 'Плагин обновился автоматически — вот какие новые функции появились:',
            onDef: 'Включено сразу (0 ключей): 12 языков, быстрый поиск <50 мс по всем IDE, шкалы квот 5h/1w и закладки.',
            offDef: 'Включается по желанию (нужен ИИ): Память проекта «Летописец» (BETA) и Умное сжатие /compact (BETA).',
            b1: 'Единый UI CrossMem 1-в-1 в Codex и Claude: липкий топбар, жёсткая привязка к открытому чату и 12 языков.',
            b2: 'Нативные проекты и ветки чатов: проекты AGY/Codex (0 и N папок), изоляция автономных чатов, «↗ Влить ветку» и подсказки (?).',
            b3: 'Hot Backend Handoff (обновление без перезапуска IDE), SSE heartbeat без обрывов и живой список моделей CLI.',
            warn: 'Риск подписочного CLI: подключение CLI (Codex/Claude/AGY) повышает качество памяти, но быстрее расходует локальные 5h/недельные квоты.',
            ctaSettings: '⚙ Настроить ИИ и IDE',
            ctaGuide: '📖 Подробнее',
            ctaOk: 'Понятно'
        },
        uk: {
            btn: 'Що нового',
            title: 'Що нового у v5.4 + CrossMem v1.7',
            sub: 'Плагін оновився автоматично — ось нові можливості:',
            onDef: 'Увімкнено одразу (0 ключів): 12 мов, пошук <50 мс між IDE, шкали квот 5h/1w і закладки.',
            offDef: 'Опціонально (потрібен ШІ): Пам’ять проєкту Хроніка (BETA) та Розумний /compact (BETA).',
            b1: 'Єдиний UI CrossMem 1-в-1 у Codex і Claude: липка шапка, жорстка прив’язка до поточного чату й 12 мов.',
            b2: 'Нативні проєкти та гілки чатів: 0/N папок, ізоляція автономних чатів, «↗ Влити гілку» та підказки (?).',
            b3: 'Hot Backend Handoff (оновлення без перезапуску IDE), SSE heartbeat та живий вибір CLI-моделей.',
            warn: 'Ризик підписного CLI: підвищує якість пам’яті, але швидше витрачає локальну 5h/тижневу квоту IDE.',
            ctaSettings: '⚙ Налаштувати ШІ та IDE',
            ctaGuide: '📖 Гід',
            ctaOk: 'Зрозуміло'
        },
        de: {
            btn: 'Neuigkeiten',
            title: 'Neu in v5.4 + CrossMem v1.7',
            sub: 'Dein Plugin wurde automatisch aktualisiert — neue Funktionen:',
            onDef: 'Standardmäßig AN (0 Keys): 12 Sprachen, <50ms IDE-Suche, 5h/1w-Quota-HUD & Lesezeichen.',
            offDef: 'Optional (KI nötig): Chronicle-Projektspeicher (BETA) & Smart /compact (BETA).',
            b1: '1:1 CrossMem-UI in Codex & Claude: fixierte Kopfzeile, strikte Chat-Bindung & 12 Sprachen.',
            b2: 'Native Projekte & Chat-Branches: 0/N Ordner, isolierte Chats, „Branch einfügen“ & (?)-Tooltips.',
            b3: 'Hot Backend Handoff (Updates ohne IDE-Neustart), SSE-Heartbeat & Live-CLI-Modelle.',
            warn: 'Abo-CLI Hinweis: höhere Qualität für den Speicher, verbraucht aber dein lokales 5h-/Wochenlimit schneller.',
            ctaSettings: '⚙ KI & IDEs einrichten',
            ctaGuide: '📖 Anleitung',
            ctaOk: 'Verstanden'
        },
        es: {
            btn: 'Novedades',
            title: 'Novedades en v5.4 + CrossMem v1.7',
            sub: 'Tu plugin se actualizó automáticamente — funciones nuevas:',
            onDef: 'Activo por defecto (0 claves): 12 idiomas, búsqueda <50ms, barras de cuota 5h/1w y marcadores.',
            offDef: 'Opcional (requiere IA): Memoria Chronicle (BETA) y Smart /compact (BETA).',
            b1: 'UI 1:1 de CrossMem en Codex y Claude: barra superior fija, enlace estricto al chat y 12 idiomas.',
            b2: 'Proyectos nativos y ramas de chat: 0/N carpetas, aislamiento autónomo, «Fusionar rama» y tooltips (?).',
            b3: 'Hot Backend Handoff (actualización sin reiniciar el IDE), SSE heartbeat y modelos CLI en vivo.',
            warn: 'Aviso de CLI de suscripción: mejora la calidad de memoria, pero gasta más rápido tu cuota local 5h/semanal.',
            ctaSettings: '⚙ Configurar IA e IDEs',
            ctaGuide: '📖 Guía',
            ctaOk: 'Entendido'
        },
        fr: {
            btn: 'Nouveautés',
            title: 'Nouveautés v5.4 + CrossMem v1.7',
            sub: 'Votre plugin s’est mis à jour — voici les nouvelles fonctions :',
            onDef: 'Actif par défaut (0 clé) : 12 langues, recherche <50ms, jauges 5h/1w et signets.',
            offDef: 'Optionnel (IA requise) : Mémoire Chronicle (BETA) et Smart /compact (BETA).',
            b1: 'UI CrossMem 1:1 dans Codex & Claude : barre fixe, liaison stricte au chat actif et 12 langues.',
            b2: 'Projets natifs & branches de chat : 0/N dossiers, chats autonomes, « Fusionner la branche » et infobulles (?).',
            b3: 'Hot Backend Handoff (mises à jour sans redémarrer l’IDE), SSE heartbeat et modèles CLI en direct.',
            warn: 'Attention CLI abonnement : meilleure qualité mémoire, mais consomme plus vite votre quota local 5h/hebdo.',
            ctaSettings: '⚙ Configurer IA & IDE',
            ctaGuide: '📖 Guide',
            ctaOk: 'Compris'
        },
        'pt-BR': {
            btn: 'Novidades',
            title: 'Novidades v5.4 + CrossMem v1.7',
            sub: 'Seu plugin atualizou automaticamente — confira os novos recursos:',
            onDef: 'Ativo por padrão (0 chaves): 12 idiomas, busca <50ms, barras 5h/1w e favoritos.',
            offDef: 'Opcional (requer IA): Memória Chronicle (BETA) e Smart /compact (BETA).',
            b1: 'UI CrossMem 1:1 no Codex e Claude: barra fixa, vínculo estrito ao chat ativo e 12 idiomas.',
            b2: 'Projetos nativos e branches: 0/N pastas, isolamento autônomo, «Mesclar branch» e tooltips (?).',
            b3: 'Hot Backend Handoff (atualização sem reiniciar a IDE), SSE heartbeat e modelos CLI ao vivo.',
            warn: 'Aviso do CLI da assinatura: eleva a qualidade da memória, mas consome sua cota local 5h/semanal mais rápido.',
            ctaSettings: '⚙ Configurar IA e IDEs',
            ctaGuide: '📖 Guia',
            ctaOk: 'Entendi'
        },
        tr: {
            btn: 'Yenilikler',
            title: 'v5.4 + CrossMem v1.7 Yenilikleri',
            sub: 'Eklentiniz otomatik güncellendi — yeni özellikler:',
            onDef: 'Varsayılan AÇIK (0 anahtar): 12 dil, <50ms çoklu IDE arama, 5h/1w kota çubuğu ve yer imleri.',
            offDef: 'İsteğe bağlı (YZ gerekir): Chronicle proje belleği (BETA) ve Akıllı /compact (BETA).',
            b1: 'Codex ve Claude’da 1:1 CrossMem arayüzü: yapışkan üst çubuk, sıkı sohbet bağı ve 12 dil.',
            b2: 'Yerel projeler ve sohbet dalları: 0/N klasör, bağımsız izolasyon, «Dalı birleştir» ve (?) ipuçları.',
            b3: 'Hot Backend Handoff (IDE yeniden başlatmadan güncelleme), SSE heartbeat ve canlı CLI modelleri.',
            warn: 'Abonelik CLI uyarısı: bellek kalitesini artırır ancak yerel 5 saatlik / haftalık IDE kotanızı daha hızlı tüketir.',
            ctaSettings: '⚙ YZ ve IDE Ayarla',
            ctaGuide: '📖 Rehber',
            ctaOk: 'Anladım'
        },
        'zh-CN': {
            btn: '更新亮点',
            title: 'v5.4 + CrossMem v1.7 新功能',
            sub: '插件已自动更新 — 以下是你可以启用的新能力：',
            onDef: '默认开启（0 密钥）：12 种语言、<50ms 跨 IDE 搜索、5h/1w 额度条与书签。',
            offDef: '按需开启（需接 AI）：Chronicle 项目记忆 (BETA) 与智能 /compact (BETA)。',
            b1: 'Codex 与 Claude 1:1 统一 CrossMem 界面：吸顶工具栏、严格绑定当前对话与 12 语言。',
            b2: '原生项目与对话分支：0/多目录项目、独立对话隔离、“合并分支”与 (?) 悬停提示。',
            b3: 'Hot Backend Handoff（后端热更新无需重启 IDE）、SSE 心跳流与实时 CLI 模型列表。',
            warn: '订阅 CLI 提示：开启 Codex/Claude/AGY CLI 可提升记忆质量，但会更快消耗本地 5h/每周额度。',
            ctaSettings: '⚙ 配置 AI 与 IDE',
            ctaGuide: '📖 指南',
            ctaOk: '知道了'
        },
        'zh-TW': {
            btn: '更新亮點',
            title: 'v5.4 + CrossMem v1.7 新功能',
            sub: '外掛已自動更新 — 以下是可啟用的新功能：',
            onDef: '預設開啟（0 金鑰）：12 種語言、<50ms 跨 IDE 搜尋、5h/1w 額度條與書籤。',
            offDef: '選配開啟（需 AI）：Chronicle 專案記憶 (BETA) 與智慧 /compact (BETA)。',
            b1: 'Codex 與 Claude 1:1 統一 CrossMem 介面：吸頂工具列、嚴格綁定目前對話與 12 語言。',
            b2: '原生專案與對話分支：0/多資料夾、獨立隔離、「合併分支」與 (?) 提示。',
            b3: 'Hot Backend Handoff（更新免重啟 IDE）、SSE 心跳串流與即時 CLI 模型列表。',
            warn: '訂閱 CLI 提醒：可提升記憶品質，但會更快消耗本地 5 小時 / 每週 IDE 額度。',
            ctaSettings: '⚙ 設定 AI 與 IDE',
            ctaGuide: '📖 指南',
            ctaOk: '了解'
        },
        ja: {
            btn: '新機能',
            title: 'v5.4 + CrossMem v1.7 の新機能',
            sub: '自動更新で追加された新機能のご案内：',
            onDef: '標準ON（キー不要）：12言語UI・<50ms横断検索・5h/1wクォータ表示・ブックマーク。',
            offDef: '任意（AI接続が必要）：Chronicle プロジェクト記憶 (BETA) とスマート /compact (BETA)。',
            b1: 'Codex・Claude で 1:1 統一 CrossMem UI：固定トップバー・現在チャット厳格紐付け・12言語。',
            b2: 'ネイティブプロジェクト＆ブランチ：0/複数フォルダ・単独隔離・「ブランチを統合」・(?) ツールチップ。',
            b3: 'Hot Backend Handoff（IDE再起動不要で更新）・SSE ハートビート・ライブ CLI モデル選択。',
            warn: 'サブスク CLI の注意：メモリ品質は上がりますが、ローカルの5時間/週間枠を早く消費します。',
            ctaSettings: '⚙ AI・IDEを設定',
            ctaGuide: '📖 ガイド',
            ctaOk: '了解'
        },
        ko: {
            btn: '새 소식',
            title: 'v5.4 + CrossMem v1.7 새 기능',
            sub: '플러그인이 자동 업데이트되었습니다 — 새로 켜볼 수 있는 기능:',
            onDef: '기본 ON (키 불필요): 12개 언어, <50ms 통합 검색, 5h/1w 한도 바, 북마크.',
            offDef: '선택 (AI 연결 필요): Chronicle 프로젝트 메모리 (BETA) 및 스마트 /compact (BETA).',
            b1: 'Codex·Claude 1:1 통합 CrossMem UI: 고정 상단 바, 현재 채팅 엄격 바인딩, 12개 언어.',
            b2: '네이티브 프로젝트 및 채팅 브랜치: 0/다중 폴더, 독립 격리, «브랜치 병합» 및 (?) 툴팁.',
            b3: 'Hot Backend Handoff (IDE 재시작 없는 백엔드 업데이트), SSE 하트비트 및 실시간 CLI 모델.',
            warn: '구독 CLI 주의: 메모리 품질이 높아지지만 로컬 5시간/주간 IDE 한도를 더 빨리 소모합니다.',
            ctaSettings: '⚙ AI 및 IDE 설정',
            ctaGuide: '📖 가이드',
            ctaOk: '확인'
        }
    };
    let whatsNewTimer = null;
    let whatsNewRetries = 0;
    let whatsNewShownInSession = false;

    function wnText(key) {
        const raw = (typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'en') || 'en';
        const dict = AGY_WHATS_NEW_I18N[raw]
            || AGY_WHATS_NEW_I18N[raw.split('-')[0]]
            || AGY_WHATS_NEW_I18N.en;
        return dict[key] || AGY_WHATS_NEW_I18N.en[key] || key;
    }

    function cancelWhatsNewTimer() {
        if (whatsNewTimer) {
            clearTimeout(whatsNewTimer);
            whatsNewTimer = null;
        }
    }

    function dismissWhatsNewForever() {
        cancelWhatsNewTimer();
        whatsNewToast.classList.remove('visible');
        syncNativePortalOverlay();
        saveToolkitSettings({
            lastSeenWhatsNewVer: AGY_WHATS_NEW_MILESTONE,
            lastSeenSpotlightId: AGY_SPOTLIGHT_ID
        });
    }

    function renderWhatsNewToast() {
        whatsNewToast.innerHTML = `
            <div class="agy-star-toast-head">
                <span class="agy-star-toast-title"><span style="color:#34d399;">✨</span><span>${wnText('title')}</span></span>
                <span class="agy-ctx-pop-close" id="agy-wn-x" role="button" tabindex="0">✕</span>
            </div>
            <div class="agy-wn-sub">${wnText('sub')}</div>
            <div class="agy-wn-box">
                <div>✅ ${wnText('onDef')}</div>
                <div>🔧 ${wnText('offDef')}</div>
            </div>
            <ul class="agy-wn-list">
                <li>${wnText('b1')}</li>
                <li>${wnText('b2')}</li>
                <li>${wnText('b3')}</li>
            </ul>
            <div class="agy-wn-warn">⚠ ${wnText('warn')}</div>
            <div class="agy-star-toast-actions">
                <button type="button" class="agy-mini-btn wn-cta" id="agy-wn-settings">${wnText('ctaSettings')}</button>
                <button type="button" class="agy-mini-btn" id="agy-wn-guide">${wnText('ctaGuide')}</button>
                <button type="button" class="agy-mini-btn" id="agy-wn-ok">${wnText('ctaOk')}</button>
            </div>
        `;
        const xBtn = whatsNewToast.querySelector('#agy-wn-x');
        const okBtn = whatsNewToast.querySelector('#agy-wn-ok');
        const setBtn = whatsNewToast.querySelector('#agy-wn-settings');
        const gBtn = whatsNewToast.querySelector('#agy-wn-guide');
        if (xBtn) {
            xBtn.addEventListener('click', (e) => { e.stopPropagation(); dismissWhatsNewForever(); });
            xBtn.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); dismissWhatsNewForever(); }
            });
        }
        if (okBtn) okBtn.addEventListener('click', (e) => { e.stopPropagation(); dismissWhatsNewForever(); });
        if (setBtn) {
            setBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                dismissWhatsNewForever();
                if (typeof window.__agy_open_ai_models_tab === 'function') {
                    window.__agy_open_ai_models_tab();
                } else {
                    const verBtn = document.getElementById('antigravity-version-btn');
                    if (verBtn) verBtn.click();
                }
            });
        }
        if (gBtn) {
            gBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                dismissWhatsNewForever();
                const guideBtn = document.getElementById('update-guide-action-btn');
                if (guideBtn) guideBtn.click();
            });
        }
    }

    function showWhatsNewNow() {
        cancelWhatsNewTimer();
        starToast.classList.remove('visible');
        whatsNewShownInSession = true;
        renderWhatsNewToast();
        const controlsEl = document.getElementById('antigravity-topbar-controls');
        if (controlsEl && controlsEl.getBoundingClientRect().width > 0) {
            positionDropdownUnderAnchor(whatsNewToast, controlsEl, 382);
        } else {
            whatsNewToast.style.top = '52px';
            whatsNewToast.style.right = '16px';
            whatsNewToast.style.left = 'auto';
        }
        whatsNewToast.classList.add('visible');
        syncNativePortalOverlay();
    }

    function isSpotlightAlreadySeen(cfg) {
        if (!cfg || typeof cfg !== 'object') return false;
        return cfg.lastSeenSpotlightId === AGY_SPOTLIGHT_ID || cfg.lastSeenWhatsNewVer === AGY_WHATS_NEW_MILESTONE;
    }

    function scheduleWhatsNewToast(delayMs) {
        if (typeof window === 'undefined' || window.self !== window.top) return;
        if (!AGY_SPOTLIGHT_AUTO_POPUP || !AGY_SPOTLIGHT_ID) return;
        // Never auto-popup on beta / pre-release builds (manual menu open always works!)
        if (typeof AGY_TOOLKIT_VERSION === 'string' && AGY_TOOLKIT_VERSION.includes('-')) return;
        if (whatsNewShownInSession) return;
        if (isSpotlightAlreadySeen(getToolkitSettings())) return;
        if (whatsNewTimer) clearTimeout(whatsNewTimer);
        whatsNewTimer = setTimeout(() => {
            whatsNewTimer = null;
            if (whatsNewShownInSession) return;
            const cfg = getToolkitSettings();
            if (isSpotlightAlreadySeen(cfg)) return;
            // Suppress auto-popup on Day-0 fresh installs (< 24h) — spotlight is for returning users after major upgrades
            const firstSeen = Number(cfg.firstSeenAt || 0);
            if (!firstSeen || (Date.now() - firstSeen) < AGY_SPOTLIGHT_MIN_INSTALL_AGE_MS) return;
            const controlsEl = document.getElementById('antigravity-topbar-controls');
            const controlsReady = !!(controlsEl && controlsEl.getBoundingClientRect().width > 0);
            if (document.hidden || !controlsReady || isAnyAgyPopupOpen() || hasVisibleBlockingModal()) {
                if (whatsNewRetries < 10) {
                    whatsNewRetries++;
                    scheduleWhatsNewToast(15000);
                }
                return;
            }
            showWhatsNewNow();
        }, delayMs);
    }

    function safeRefreshContextPopoverFromPoll() {
        // Never wipe & rebuild Smart Compact / Chronicle / Language popover DOM during background 4s polling
        // (prevents snapping model picker / text editing / voice dictation closed!).
        if (ctxSmartMode || ctxChronicleMode || ctxLangMode) return;
        const ae = document.activeElement;
        if (ae && ctxPopover.contains(ae) && /^(SELECT|INPUT|TEXTAREA)$/i.test(ae.tagName)) return;
        renderContextPopover();
    }

    async function pollContextUsage(showLoadingMinMs = 0) {
        const cfg = getToolkitSettings();
        if (!cfg.contextEnabled || document.hidden) {
            isLoadingContext = false;
            renderContextMiniBar();
            return;
        }
        const convId = getActiveConversationId();
        if (!convId) {
            activeConvId = null;
            isLoadingContext = false;
            lastContextData = null;
            renderContextMiniBar();
            safeRefreshContextPopoverFromPoll();
            ctxToast.classList.remove('visible');
            if (ctxChrLastConvId) {
                ctxChrBrowseProjectKey = '';
                void loadChronicleData(!ctxChronicleMode);
            }
            return;
        }
        const mySeq = ++ctxReqSeq;
        const startedAt = Date.now();
        try {
            const resp = await fetch('http://127.0.0.1:39228/context-usage?convId=' + encodeURIComponent(convId), { cache: 'no-store' });
            if (mySeq !== ctxReqSeq || getActiveConversationId() !== convId) return;
            if (!resp.ok) {
                isLoadingContext = false;
                renderContextMiniBar();
                safeRefreshContextPopoverFromPoll();
                return;
            }
            const data = await resp.json();
            if (showLoadingMinMs > 0) {
                const elapsed = Date.now() - startedAt;
                if (elapsed < showLoadingMinMs) {
                    await new Promise((r) => setTimeout(r, showLoadingMinMs - elapsed));
                }
            }
            if (mySeq !== ctxReqSeq || getActiveConversationId() !== convId) return;
            isLoadingContext = false;
            lastContextData = data;
            renderContextMiniBar();
            safeRefreshContextPopoverFromPoll();
            const activeCidForChr = getActiveConversationId() || '';
            if (activeCidForChr && activeCidForChr !== ctxChrLastConvId) {
                void loadChronicleData(!ctxChronicleMode);
            }
            maybeTriggerThresholdToast(data);
            maybeScheduleQuotaOnContextGrowth(data);
        } catch (e) {
            if (mySeq !== ctxReqSeq) return;
            isLoadingContext = false;
            renderContextMiniBar();
            safeRefreshContextPopoverFromPoll();
        }
    }

    let navTab = 'all'; // 'all' | 'bookmarks'
    let editingBmKey = null;
    let lastNavRenderSig = '';
    let cachedAllMsgs = [];
    let hoveredMsgItem = null;
    let hoverHideTimer = null;
    let inlinePopState = null; // { convId, key, role, anchorEl, msgEl }
    let attachedViewport = null;
    let vpResizeObserver = null;
    let overlayRafId = 0;
    const badgeNodeMap = new Map(); // key -> HTMLElement

    function commitInlinePopover(cancelOnly) {
        if (!inlinePopState) return;
        const inp = bmInlinePop.querySelector('.agy-bm-note-input');
        if (!cancelOnly && inp && inlinePopState.convId && inlinePopState.key) {
            const val = String(inp.value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
            const existing = getConvBookmarks(inlinePopState.convId)[inlinePopState.key];
            if (existing) {
                setConvBookmark(inlinePopState.convId, inlinePopState.key, { note: val });
            }
        }
        inlinePopState = null;
        bmInlinePop.classList.remove('open');
    }

    function commitActiveNoteEditor(cancelOnly) {
        if (!editingBmKey) return;
        const inputEl = bmPopover.querySelector('.agy-bm-note-input');
        const convId = getActiveConversationId();
        if (!cancelOnly && inputEl && convId) {
            const val = String(inputEl.value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
            const existing = getConvBookmarks(convId)[editingBmKey];
            if (existing) {
                setConvBookmark(convId, editingBmKey, { note: val });
            }
        }
        editingBmKey = null;
    }

    function closePromptDrawer() {
        commitActiveNoteEditor(false);
        bmPopover.classList.remove('open');
    }

    function positionInlinePopoverNearRect(anchorRect) {
        if (!anchorRect) return;
        const popW = 266;
        const popH = 78;
        let left = anchorRect.right - popW;
        if (left < 10) left = Math.max(10, anchorRect.left);
        if (left + popW > window.innerWidth - 10) left = Math.max(10, window.innerWidth - popW - 10);
        let top = anchorRect.bottom + 6;
        if (top + popH > window.innerHeight - 12) {
            top = Math.max(46, anchorRect.top - popH - 6);
        }
        bmInlinePop.style.left = Math.round(left) + 'px';
        bmInlinePop.style.top = Math.round(top) + 'px';
    }

    function openInlineBookmarkPopover(convId, item, anchorRect) {
        commitInlinePopover(false);
        const bmData = getConvBookmarks(convId)[item.key];
        if (!bmData) return;
        const role = item.role || bmData.role || 'user';
        const noteText = String(bmData.note || '').trim();
        inlinePopState = { convId, key: item.key, role, msgEl: item.el || null };

        bmInlinePop.innerHTML = `
            <div class="agy-bm-inpop-head">
                <span class="agy-bm-inpop-left">
                    ${AGY_BM_SVG_SM}
                    <span class="agy-bm-inpop-title"></span>
                    <span class="agy-role-pill ${role === 'agent' ? 'agent' : 'user'}"></span>
                </span>
                <button type="button" class="agy-bm-inpop-del" id="agy-bm-inpop-del">${AGY_TRASH_SVG}</button>
            </div>
            <div class="agy-bm-inpop-row">
                <input type="text" class="agy-bm-note-input" id="agy-bm-inpop-input" maxlength="80" />
                <button type="button" class="agy-bm-note-save" id="agy-bm-inpop-save">✓</button>
            </div>
        `;
        bmInlinePop.querySelector('.agy-bm-inpop-title').textContent = tk('navBookmarks');
        bmInlinePop.querySelector('.agy-role-pill').textContent = role === 'agent' ? tk('navRoleAgent') : tk('navRoleUser');
        const delBtn = bmInlinePop.querySelector('#agy-bm-inpop-del');
        delBtn.title = tk('navBmRemove');
        const inp = bmInlinePop.querySelector('#agy-bm-inpop-input');
        inp.placeholder = tk('navBmNotePlaceholder');
        inp.value = noteText;
        const saveBtn = bmInlinePop.querySelector('#agy-bm-inpop-save');
        saveBtn.title = tk('navBmSave');

        const saveAndClose = () => {
            const val = String(inp.value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
            setConvBookmark(convId, item.key, { note: val });
            inlinePopState = null;
            bmInlinePop.classList.remove('open');
            syncPromptNavigator(true, false);
        };

        delBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            removeConvBookmark(convId, item.key);
            inlinePopState = null;
            bmInlinePop.classList.remove('open');
            syncPromptNavigator(true, false);
        });
        saveBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            saveAndClose();
        });
        inp.addEventListener('keydown', (ev) => {
            ev.stopPropagation();
            if (ev.key === 'Enter') {
                ev.preventDefault();
                saveAndClose();
            } else if (ev.key === 'Escape') {
                ev.preventDefault();
                inlinePopState = null;
                bmInlinePop.classList.remove('open');
                scheduleOverlayUpdate();
            }
        });
        inp.addEventListener('keyup', (ev) => ev.stopPropagation());
        inp.addEventListener('keypress', (ev) => ev.stopPropagation());
        inp.addEventListener('click', (ev) => ev.stopPropagation());

        positionInlinePopoverNearRect(anchorRect);
        bmInlinePop.classList.add('open');
        setTimeout(() => {
            try {
                inp.focus();
                if (noteText) inp.select();
            } catch (e) {}
        }, 0);
    }

    function handleConversationRouteChange() {
        const nextConvId = getActiveConversationId();
        if (nextConvId === activeConvId) return;
        void pollSideChatsForParent(true);
        commitActiveNoteEditor(false);
        commitInlinePopover(false);
        activeConvId = nextConvId;
        lastContextData = null;
        ctxReqSeq++;
        navTab = 'all';
        lastNavRenderSig = '';
        hoveredMsgItem = null;
        bmHoverBtn.classList.remove('visible');
        ctxToast.classList.remove('visible');
        bmPopover.classList.remove('open');
        applyToolkitLayoutCss();

        const cfg = getToolkitSettings();
        if (nextConvId && cfg.contextEnabled) {
            isLoadingContext = true;
            renderContextMiniBar();
            renderContextPopover();
            pollContextUsage(240);
        } else {
            isLoadingContext = false;
            renderContextMiniBar();
            renderContextPopover();
        }
        syncPromptNavigator(true, false);
    }

    function openContextPopoverNearMiniBar(anchorEl) {
        closePromptDrawer();
        commitInlinePopover(false);
        starToast.classList.remove('visible');
        whatsNewToast.classList.remove('visible');
        lastCtxAnchorEl = anchorEl || lastCtxAnchorEl;
        if (ctxPopover.classList.contains('open') && !ctxSmartMode && !ctxLangMode) {
            ctxPopover.classList.remove('open');
            syncNativePortalOverlay();
            return;
        }
        ctxLangMode = false;
        ctxChronicleMode = false;
        ctxSmartMode = false;
        ctxPopover.classList.remove('is-smart-compact', 'is-lang-menu');
        positionDropdownUnderAnchor(ctxPopover, lastCtxAnchorEl, 350);
        ctxPopover.classList.add('open');
        renderContextPopover();
        syncNativePortalOverlay();
    }

    function openSmartCompactPopover(anchorEl) {
        closePromptDrawer();
        commitInlinePopover(false);
        starToast.classList.remove('visible');
        whatsNewToast.classList.remove('visible');
        lastCtxAnchorEl = anchorEl || document.getElementById('agy-ctx-mini-bar') || document.getElementById('antigravity-version-btn');
        ctxLangMode = false;
        ctxChronicleMode = false;
        ctxSmartMode = true;
        ctxSmartFullSession = false;
        ctxSmartModelMenuOpen = false;
        ctxPopover.classList.remove('is-lang-menu');
        ctxPopover.classList.add('open', 'is-smart-compact');
        positionDropdownUnderAnchor(ctxPopover, lastCtxAnchorEl, Math.min(560, window.innerWidth - 24));
        syncNativePortalOverlay();
        void loadSmartCompactPlan(false);
    }

    function openChroniclePopover(anchorEl) {
        closePromptDrawer();
        commitInlinePopover(false);
        closeQuotaPopover();
        starToast.classList.remove('visible');
        whatsNewToast.classList.remove('visible');
        lastCtxAnchorEl = anchorEl || document.getElementById('agy-chronicle-topbar-btn') || document.getElementById('agy-ctx-mini-bar') || document.getElementById('antigravity-version-btn');
        if (ctxPopover.classList.contains('open') && ctxChronicleMode && anchorEl && anchorEl.id === 'agy-chronicle-topbar-btn') {
            ctxChronicleMode = false;
            stopHistorySyncPoll();
            ctxPopover.classList.remove('open', 'is-smart-compact');
            syncNativePortalOverlay();
            return;
        }
        ctxLangMode = false;
        ctxSmartMode = false;
        ctxChronicleMode = true;
        ctxChrMsg = '';
        ctxChrAddOpen = false;
        ctxChrEditId = '';
        ctxChrSelectedId = '';
        ctxChrPreviewOpen = false;
        ctxChrSettingsOpen = false;
        ctxChrAssignOpen = false;
        ctxChrMergeOpen = false;
        ctxChrMergePreview = null;
        ctxChrWizardOpen = false;
        ctxPopover.classList.remove('is-lang-menu');
        ctxPopover.classList.add('open', 'is-smart-compact');
        positionDropdownUnderAnchor(ctxPopover, lastCtxAnchorEl, Math.min(560, window.innerWidth - 24));
        syncNativePortalOverlay();
        renderChronicleInsidePopover();
        void loadChronicleData(false);
    }

    function openLangPopover(anchorEl, payload) {
        closePromptDrawer();
        commitInlinePopover(false);
        closeQuotaPopover();
        starToast.classList.remove('visible');
        whatsNewToast.classList.remove('visible');
        if (ctxPopover.classList.contains('open') && ctxLangMode) {
            ctxLangMode = false;
            ctxPopover.classList.remove('open', 'is-lang-menu');
            syncNativePortalOverlay();
            return false;
        }
        ctxSmartMode = false;
        ctxChronicleMode = false;
        ctxLangMode = true;
        ctxLangPayload = Object.assign({}, payload || {}, { anchorEl: anchorEl || document.getElementById('antigravity-lang-switcher') });
        ctxPopover.classList.remove('is-smart-compact');
        ctxPopover.classList.add('open', 'is-lang-menu');
        renderLangMenuInsidePopover();
        syncNativePortalOverlay();
        return true;
    }

    const AGY_MSG_SELECTOR = '[data-testid="user-message-content"], [data-testid="voice-user-message"], [data-testid="agent-response"], [data-bubble-side="agent"], [data-bubble-side="user"], [data-testid="voice-agent-message"]';

    function toggleBookmarksPopover(anchorEl) {
        ctxPopover.classList.remove('open');
        commitInlinePopover(false);
        starToast.classList.remove('visible');
        whatsNewToast.classList.remove('visible');
        if (bmPopover.classList.contains('open')) {
            closePromptDrawer();
            return;
        }
        positionDropdownUnderAnchor(bmPopover, anchorEl, 320);
        bmPopover.classList.add('open');
        syncPromptNavigator(true, false);
    }

    function collectAllChatMessages(viewport) {
        const rawEls = Array.from(viewport.querySelectorAll(AGY_MSG_SELECTOR));
        const occMap = Object.create(null);
        let userCount = 0;

        const allItems = [];
        const userItems = [];

        for (let i = 0; i < rawEls.length; i++) {
            const el = rawEls[i];
            // Skip nested duplicates
            if (el.parentElement && el.parentElement.closest(AGY_MSG_SELECTOR)) {
                continue;
            }
            const tid = el.getAttribute('data-testid') || '';
            const bSide = el.getAttribute('data-bubble-side') || '';
            const role = (tid === 'user-message-content' || tid === 'voice-user-message' || bSide === 'user') ? 'user' : 'agent';
            const text = extractMessagePreview(el, role);
            const prefix = role === 'agent' ? 'a:' : '';
            const normKey = prefix + hashPromptKey(text.slice(0, 180) || ('__' + role + '_' + i));
            const occ = occMap[normKey] || 0;
            occMap[normKey] = occ + 1;
            const key = normKey + '#' + occ;

            const userIdx = role === 'user' ? userCount++ : -1;
            const item = { el, role, idx: allItems.length, userIdx, key, text };
            allItems.push(item);
            if (role === 'user') userItems.push(item);
        }

        return { allItems, userItems };
    }

    function hasVisibleBlockingModal() {
        try {
            if (!document.querySelector('[role="dialog"], [aria-modal="true"]')) return false;
            const dialogs = document.querySelectorAll('[role="dialog"], [aria-modal="true"]');
            for (let i = 0; i < dialogs.length; i++) {
                const d = dialogs[i];
                if (!d || d.closest('#agy-bm-popover, #agy-ctx-popover, #agy-bm-inline-popover, #antigravity-topbar-controls')) continue;
                const cs = getComputedStyle(d);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) continue;
                const r = d.getBoundingClientRect();
                if (r.width > 240 && r.height > 200) return true;
            }
        } catch (e) {}
        return false;
    }

    const paneStageSlots = [
        { stage: bmStage, badgesLayer: bmBadgesLayer, badgeMap: badgeNodeMap, lastBox: { visible: false, top: -1, left: -1, width: -1, height: -1 }, msgs: [], convId: '', viewport: null },
        { stage: bmStageSide, badgesLayer: bmBadgesLayerSide, badgeMap: new Map(), lastBox: { visible: false, top: -1, left: -1, width: -1, height: -1 }, msgs: [], convId: '', viewport: null }
    ];
    const attachedViewportsSet = new Set();
    let hoverLastTx = NaN;
    let hoverLastTy = NaN;
    let hoverStageSlot = null;

    function resolvePaneConvId(paneIndex) {
        const mainId = getUrlConversationId();
        if (!mainId) return null;
        if (paneIndex <= 0) return mainId;
        const sel = __agySelectedBtwByParent.get(mainId);
        if (sel && sel !== mainId) return sel;
        const list = __agySideChatsByParent.get(mainId) || [];
        if (list.length > 0 && list[0].convId) return list[0].convId;
        void pollSideChatsForParent(true);
        return mainId + '__btw';
    }

    function syncSlotBox(slot, visible, top, left, width, height) {
        const lb = slot.lastBox;
        if (!visible) {
            if (lb.visible) {
                lb.visible = false;
                slot.stage.style.display = 'none';
            }
            return;
        }
        if (!lb.visible) {
            lb.visible = true;
            slot.stage.style.display = 'block';
        }
        if (lb.top !== top) { lb.top = top; slot.stage.style.top = top + 'px'; }
        if (lb.left !== left) { lb.left = left; slot.stage.style.left = left + 'px'; }
        if (lb.width !== width) { lb.width = width; slot.stage.style.width = width + 'px'; }
        if (lb.height !== height) { lb.height = height; slot.stage.style.height = height + 'px'; }
    }

    function onChatScrollSync() {
        if (overlayRafId) {
            cancelAnimationFrame(overlayRafId);
            overlayRafId = 0;
        }
        updateMessageBookmarkOverlays(true);
    }

    function onDocumentScrollCapture(e) {
        const target = e && e.target;
        if (!target) return;
        for (const vp of attachedViewportsSet) {
            if (!vp || !vp.isConnected || target === vp) continue;
            if (
                target === document ||
                (typeof target.contains === 'function' && target.contains(vp)) ||
                (typeof vp.contains === 'function' && vp.contains(target))
            ) {
                onChatScrollSync();
                return;
            }
        }
    }

    function bindViewportListeners(viewport) {
        if (!viewport) return;
        attachedViewport = viewport;
        if (attachedViewportsSet.has(viewport)) return;
        // Prune disconnected viewports
        for (const vp of Array.from(attachedViewportsSet)) {
            if (!vp || !vp.isConnected) {
                try { vp.removeEventListener('scroll', onChatScrollSync); } catch (e) {}
                attachedViewportsSet.delete(vp);
            }
        }
        attachedViewportsSet.add(viewport);
        viewport.addEventListener('scroll', onChatScrollSync, { passive: true });
        try {
            if (typeof ResizeObserver !== 'undefined') {
                if (!vpResizeObserver) {
                    vpResizeObserver = new ResizeObserver(scheduleOverlayUpdate);
                }
                vpResizeObserver.observe(viewport);
            }
        } catch (e) {}
    }

    function updateMessageBookmarkOverlays(isScrollSync) {
        if (!isScrollSync) overlayRafId = 0;
        const cfg = getToolkitSettings();
        const mainId = getUrlConversationId();
        const hasOpenModal = hasVisibleBlockingModal();

        if (!cfg.promptNavEnabled || !mainId || hasOpenModal) {
            for (let s = 0; s < paneStageSlots.length; s++) {
                syncSlotBox(paneStageSlots[s], false, 0, 0, 0, 0);
            }
            bmHoverBtn.classList.remove('visible');
            return;
        }

        const splitInfo = getSplitLayoutInfo();
        const activePanes = [];
        if (splitInfo.panes.length >= 2) {
            activePanes.push({ el: splitInfo.panes[0].el, rect: splitInfo.panes[0].rect, paneIndex: 0, convId: resolvePaneConvId(0) });
            const sidePane = splitInfo.panes[splitInfo.panes.length - 1];
            activePanes.push({ el: sidePane.el, rect: sidePane.rect, paneIndex: 1, convId: resolvePaneConvId(1) });
        } else if (splitInfo.panes.length === 1) {
            activePanes.push({ el: splitInfo.panes[0].el, rect: splitInfo.panes[0].rect, paneIndex: 0, convId: resolvePaneConvId(0) });
        } else {
            const fallbackVp = document.querySelector('[data-testid="autoscroll-viewport"]');
            if (fallbackVp && fallbackVp.isConnected) {
                activePanes.push({ el: fallbackVp, rect: fallbackVp.getBoundingClientRect(), paneIndex: 0, convId: resolvePaneConvId(0) });
            }
        }

        const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1;
        const snap = (v) => Math.round(v * dpr) / dpr;
        let hoverRendered = false;

        for (let s = 0; s < paneStageSlots.length; s++) {
            const slot = paneStageSlots[s];
            const pane = activePanes[s];
            if (!pane || !pane.el || !pane.el.isConnected || !pane.convId) {
                syncSlotBox(slot, false, 0, 0, 0, 0);
                slot.viewport = null;
                slot.convId = '';
                slot.msgs = [];
                continue;
            }

            const viewport = pane.el;
            const vpRect = isScrollSync ? viewport.getBoundingClientRect() : pane.rect;
            if (vpRect.width < 120 || vpRect.height < 120) {
                syncSlotBox(slot, false, 0, 0, 0, 0);
                continue;
            }

            const paneChanged = slot.viewport !== viewport || slot.convId !== pane.convId;
            if (!isScrollSync || paneChanged || slot.msgs.length === 0) {
                slot.msgs = collectAllChatMessages(viewport).allItems;
            }
            slot.viewport = viewport;
            slot.convId = pane.convId;
            if (viewport === getActiveChatViewport()) {
                cachedAllMsgs = slot.msgs;
            }

            const colEl = viewport.querySelector(':scope > div.mx-auto.w-full') || viewport.firstElementChild;
            const colRect = colEl ? colEl.getBoundingClientRect() : null;
            const colRight = (colRect && colRect.width > 120) ? colRect.right : 0;

            const convBms = getConvBookmarks(pane.convId);
            const visiblePlan = [];
            const seenKeys = new Set();

            for (let i = 0; i < slot.msgs.length; i++) {
                const it = slot.msgs[i];
                const bm = convBms[it.key];
                if (!bm || !it.el || !it.el.isConnected) continue;
                const r = it.el.getBoundingClientRect();
                if (r.height <= 0 || r.bottom <= vpRect.top - 48 || r.top >= vpRect.bottom + 48) continue;
                seenKeys.add(it.key);
                visiblePlan.push({
                    item: it,
                    noteText: String(bm.note || '').trim(),
                    rect: r,
                    badge: slot.badgeMap.get(it.key) || null
                });
            }

            let hoverRect = null;
            const isHoverInThisPane = Boolean(
                hoveredMsgItem &&
                hoveredMsgItem.el &&
                hoveredMsgItem.el.isConnected &&
                (hoveredMsgItem.viewport === viewport || viewport.contains(hoveredMsgItem.el)) &&
                !Object.prototype.hasOwnProperty.call(convBms, hoveredMsgItem.key)
            );
            if (isHoverInThisPane) {
                const hr = hoveredMsgItem.el.getBoundingClientRect();
                if (hr.height > 0 && hr.bottom > vpRect.top - 48 && hr.top < vpRect.bottom + 48) {
                    hoverRect = hr;
                }
            }

            bindViewportListeners(viewport);
            syncSlotBox(slot, true, Math.round(vpRect.top), Math.round(vpRect.left), Math.round(vpRect.width), Math.round(vpRect.height));

            const dirtyBadges = [];
            for (let i = 0; i < visiblePlan.length; i++) {
                const entry = visiblePlan[i];
                let badge = entry.badge;
                if (!badge) {
                    badge = document.createElement('button');
                    badge.type = 'button';
                    badge.className = 'agy-msg-bm-badge';
                    badge._lastTx = NaN;
                    badge._lastTy = NaN;
                    const boundSlot = slot;
                    badge.addEventListener('pointerdown', (ev) => {
                        ev.stopPropagation();
                    });
                    badge.addEventListener('click', (ev) => {
                        ev.stopPropagation();
                        const targetConvId = boundSlot.convId || getActiveConversationId();
                        if (!targetConvId) return;
                        const itemRef = boundSlot.msgs.find((m) => m.key === badge.dataset.bmKey);
                        const anchorRect = badge.getBoundingClientRect();
                        if (boundSlot === paneStageSlots[1] && !targetConvId.endsWith('__btw')) {
                            setSelectedBtwBranch(targetConvId);
                        } else if (boundSlot === paneStageSlots[0] && isViewingBtwBranch()) {
                            setSelectedBtwBranch(null);
                        }
                        if (itemRef) {
                            openInlineBookmarkPopover(targetConvId, itemRef, anchorRect);
                        }
                    });
                    slot.badgesLayer.appendChild(badge);
                    slot.badgeMap.set(entry.item.key, badge);
                    entry.badge = badge;
                }
                badge.dataset.bmKey = entry.item.key;
                const prevNote = badge.dataset.noteVal || '';
                if (prevNote !== entry.noteText || !badge.innerHTML) {
                    badge.dataset.noteVal = entry.noteText;
                    if (entry.noteText) {
                        badge.classList.remove('icon-only');
                        badge.innerHTML = `${AGY_BM_SVG_SM}<span class="agy-msg-bm-badge-text"></span>`;
                        badge.querySelector('.agy-msg-bm-badge-text').textContent = entry.noteText;
                        badge.title = `${entry.noteText} — ${tk('navBmEditNote')}`;
                    } else {
                        badge.classList.add('icon-only');
                        badge.innerHTML = AGY_BM_SVG_FILLED;
                        badge.title = tk('navBmEditNote');
                    }
                    badge._cachedW = 0;
                    badge._cachedH = 0;
                    dirtyBadges.push(entry);
                } else if (!badge._cachedW || !badge._cachedH) {
                    dirtyBadges.push(entry);
                }
            }

            for (let i = 0; i < dirtyBadges.length; i++) {
                const entry = dirtyBadges[i];
                const b = entry.badge;
                b._cachedW = b.offsetWidth || (entry.noteText ? Math.min(168, 34 + entry.noteText.length * 6.5) : 26);
                b._cachedH = b.offsetHeight || (entry.noteText ? 24 : 26);
            }

            const computeAnchorPos = (r, btnW, btnH) => {
                const SCROLLBAR_PAD = 14;
                const anchorRight = Math.max(r.right, colRight || r.right);
                const rightGutter = (vpRect.right - SCROLLBAR_PAD) - anchorRight;
                // Place outside text in right gutter when room exists (clear of scrollbar);
                // in narrow split panes tuck cleanly below (or above) message text without ever clamping onto text.
                if (rightGutter >= btnW + 14) {
                    const relX = Math.max(6, Math.min(anchorRight - vpRect.left + 8, vpRect.width - SCROLLBAR_PAD - btnW - 6));
                    let absY;
                    if (r.height <= btnH + 14) {
                        absY = (r.top + r.bottom) / 2 - btnH / 2;
                    } else if (r.height <= 320) {
                        absY = r.top + 6;
                    } else {
                        absY = Math.max(r.top + 6, Math.min(vpRect.top + 8, r.bottom - btnH - 6));
                    }
                    return { x: snap(relX), y: snap(absY - vpRect.top), hidden: false };
                }
                const relX = Math.max(6, Math.min(r.right - vpRect.left - btnW, vpRect.width - SCROLLBAR_PAD - btnW - 6));
                const belowY = r.bottom + 2;
                if (belowY >= vpRect.top + 4 && belowY <= vpRect.bottom - btnH - 2) {
                    return { x: snap(relX), y: snap(belowY - vpRect.top), hidden: false };
                }
                const aboveY = r.top - btnH - 4;
                if (aboveY >= vpRect.top + 4 && aboveY <= vpRect.bottom - btnH - 2) {
                    return { x: snap(relX), y: snap(aboveY - vpRect.top), hidden: false };
                }
                return { x: snap(relX), y: -9999, hidden: true };
            };

            let inlinePopAnchorRect = null;
            for (let i = 0; i < visiblePlan.length; i++) {
                const entry = visiblePlan[i];
                const badge = entry.badge;
                const badgeW = badge._cachedW || (entry.noteText ? 68 : 26);
                const badgeH = badge._cachedH || (entry.noteText ? 24 : 26);
                const pos = computeAnchorPos(entry.rect, badgeW, badgeH);
                if (pos.hidden) {
                    if (badge.style.visibility !== 'hidden') badge.style.visibility = 'hidden';
                    continue;
                }
                if (badge.style.visibility === 'hidden') badge.style.visibility = '';
                if (pos.x !== badge._lastTx || pos.y !== badge._lastTy) {
                    badge._lastTx = pos.x;
                    badge._lastTy = pos.y;
                    badge.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
                }
                if (inlinePopState && inlinePopState.convId === pane.convId && inlinePopState.key === entry.item.key && bmInlinePop.classList.contains('open')) {
                    inlinePopAnchorRect = {
                        left: vpRect.left + pos.x,
                        right: vpRect.left + pos.x + badgeW,
                        top: vpRect.top + pos.y,
                        bottom: vpRect.top + pos.y + badgeH
                    };
                }
            }

            slot.badgeMap.forEach((node, key) => {
                if (!seenKeys.has(key)) {
                    try { node.remove(); } catch (e) {}
                    slot.badgeMap.delete(key);
                }
            });

            if (inlinePopAnchorRect) {
                positionInlinePopoverNearRect(inlinePopAnchorRect);
            }

            if (hoverRect) {
                const pos = computeAnchorPos(hoverRect, 28, 28);
                const hoverVisibleInStage = pos.y > -28 && pos.y < vpRect.height;
                if (hoverVisibleInStage) {
                    if (bmHoverBtn.parentElement !== slot.stage) {
                        slot.stage.appendChild(bmHoverBtn);
                        hoverStageSlot = slot;
                        hoverLastTx = NaN;
                        hoverLastTy = NaN;
                    }
                    bmHoverBtn.title = tk('navBmAdd');
                    if (pos.x !== hoverLastTx || pos.y !== hoverLastTy) {
                        hoverLastTx = pos.x;
                        hoverLastTy = pos.y;
                        bmHoverBtn.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
                    }
                    bmHoverBtn.classList.add('visible');
                    hoverRendered = true;
                }
            }
        }

        if (!hoverRendered) {
            bmHoverBtn.classList.remove('visible');
        }
    }

    function scheduleOverlayUpdate() {
        if (overlayRafId) return;
        overlayRafId = requestAnimationFrame(() => updateMessageBookmarkOverlays(false));
    }

    bmHoverBtn.addEventListener('pointerenter', () => {
        if (hoverHideTimer) { clearTimeout(hoverHideTimer); hoverHideTimer = null; }
    });
    bmHoverBtn.addEventListener('pointerleave', () => {
        if (hoverHideTimer) clearTimeout(hoverHideTimer);
        hoverHideTimer = setTimeout(() => {
            hoveredMsgItem = null;
            scheduleOverlayUpdate();
        }, 260);
    });
    bmHoverBtn.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        if (hoverHideTimer) { clearTimeout(hoverHideTimer); hoverHideTimer = null; }
    });
    bmHoverBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (!hoveredMsgItem) return;
        const targetItem = hoveredMsgItem;
        const convId = targetItem.convId || getActiveConversationId();
        if (!convId) return;
        const anchorRect = bmHoverBtn.getBoundingClientRect();
        // Keep topbar active branch synced when bookmarking inside an inactive pane (main or /btw)
        if (targetItem.paneIndex > 0 && !convId.endsWith('__btw')) {
            setSelectedBtwBranch(convId);
        } else if (targetItem.paneIndex === 0 && isViewingBtwBranch()) {
            setSelectedBtwBranch(null);
        }
        setConvBookmark(convId, targetItem.key, {
            note: '',
            preview: (targetItem.text || '').slice(0, 120),
            role: targetItem.role
        });
        hoveredMsgItem = null;
        syncPromptNavigator(true, false);
        openInlineBookmarkPopover(convId, targetItem, anchorRect);
    });

    const onChatPointerMove = (e) => {
        const cfg = getToolkitSettings();
        if (!cfg.promptNavEnabled) return;
        const rawT = e.target;
        const t = (rawT && rawT.nodeType === 1) ? rawT : (rawT && rawT.parentElement);
        if (!t || typeof t.closest !== 'function') return;
        if (t.closest('#agy-msg-bm-hover, .agy-msg-bm-badge, #agy-bm-inline-popover')) {
            if (hoverHideTimer) { clearTimeout(hoverHideTimer); hoverHideTimer = null; }
            return;
        }
        const splitInfo = getSplitLayoutInfo();
        const cx = e.clientX;
        const cy = e.clientY;
        let hitPane = null;
        let hitPaneIndex = 0;
        const paneList = splitInfo.panes.length >= 2
            ? [splitInfo.panes[0], splitInfo.panes[splitInfo.panes.length - 1]]
            : splitInfo.panes;
        for (let i = 0; i < paneList.length; i++) {
            const p = paneList[i];
            if (p.el.contains(t) || (cx >= p.rect.left && cx <= p.rect.right && cy >= p.rect.top && cy <= p.rect.bottom)) {
                hitPane = p;
                hitPaneIndex = i;
                break;
            }
        }
        if (!hitPane) {
            if (hoveredMsgItem && !hoverHideTimer) {
                hoverHideTimer = setTimeout(() => {
                    hoveredMsgItem = null;
                    hoverHideTimer = null;
                    scheduleOverlayUpdate();
                }, 260);
            }
            return;
        }

        const viewport = hitPane.el;
        const slot = paneStageSlots[hitPaneIndex] || paneStageSlots[0];
        if (!slot.msgs.length || slot.viewport !== viewport) {
            slot.msgs = collectAllChatMessages(viewport).allItems;
            slot.viewport = viewport;
        }
        const paneMsgs = slot.msgs;
        let msgEl = t.closest(AGY_MSG_SELECTOR);
        let found = null;
        if (msgEl && viewport.contains(msgEl)) {
            found = paneMsgs.find((m) => m.el === msgEl) || null;
            if (!found) {
                slot.msgs = collectAllChatMessages(viewport).allItems;
                found = slot.msgs.find((m) => m.el === msgEl) || null;
            }
        }
        // Margin-friendly fallback: hovering right next to a message inside THIS chat pane
        if (!found) {
            const colEl = viewport.querySelector(':scope > div.mx-auto.w-full') || viewport.firstElementChild;
            const colRight = colEl ? colEl.getBoundingClientRect().right : 0;
            for (let i = 0; i < slot.msgs.length; i++) {
                const m = slot.msgs[i];
                if (!m.el || !m.el.isConnected) continue;
                const r = m.el.getBoundingClientRect();
                const rightEdge = Math.max(r.right, colRight || r.right);
                if (cy >= r.top - 4 && cy <= r.bottom + 4 && cx >= r.left - 24 && cx <= rightEdge + 72) {
                    found = m;
                    break;
                }
            }
        }

        if (found) {
            if (hoverHideTimer) { clearTimeout(hoverHideTimer); hoverHideTimer = null; }
            const paneConvId = resolvePaneConvId(hitPaneIndex);
            if (!hoveredMsgItem || hoveredMsgItem.key !== found.key || hoveredMsgItem.viewport !== viewport) {
                hoveredMsgItem = { ...found, viewport, convId: paneConvId, paneIndex: hitPaneIndex };
                scheduleOverlayUpdate();
            }
        } else if (hoveredMsgItem && !hoverHideTimer) {
            hoverHideTimer = setTimeout(() => {
                hoveredMsgItem = null;
                hoverHideTimer = null;
                scheduleOverlayUpdate();
            }, 260);
        }
    };
    document.addEventListener('pointermove', onChatPointerMove, { passive: true });
    document.addEventListener('scroll', onDocumentScrollCapture, { passive: true, capture: true });
    window.addEventListener('resize', scheduleOverlayUpdate, { passive: true });

    // Topbar Bookmarks Button + Dropdown Sync (User Prompts + AI Responses)
    let lastTopbarBmSig = '';
    let lastBmTopBtnEl = null;
    function syncPromptNavigator(forceRender, scrollToCurrent) {
        applyToolkitLayoutCss();
        const cfg = getToolkitSettings();
        const convId = getActiveConversationId();
        const viewport = getActiveChatViewport();
        const bmTopBtn = document.getElementById('agy-bm-topbar-btn');

        if (!cfg.promptNavEnabled || !convId) {
            cachedAllMsgs = [];
            bmPopover.classList.remove('open');
            editingBmKey = null;
            if (bmTopBtn) {
                const wasVis = bmTopBtn.classList.contains('visible');
                bmTopBtn.classList.remove('visible', 'has-bm');
                if (wasVis && typeof window.__agy_sync_topbar === 'function') window.__agy_sync_topbar();
            }
            lastTopbarBmSig = '';
            lastBmTopBtnEl = bmTopBtn || null;
            scheduleOverlayUpdate();
            return;
        }

        const { allItems } = viewport ? collectAllChatMessages(viewport) : { allItems: [] };
        cachedAllMsgs = allItems;
        scheduleOverlayUpdate();

        const convBms = getConvBookmarks(convId);
        const matchedKeys = new Set();
        const liveBmItems = [];
        allItems.forEach((it) => {
            if (Object.prototype.hasOwnProperty.call(convBms, it.key)) {
                matchedKeys.add(it.key);
                liveBmItems.push(it);
            }
        });
        const orphanBms = [];
        Object.keys(convBms).forEach((k) => {
            if (!matchedKeys.has(k)) {
                orphanBms.push({ key: k, data: convBms[k] });
            }
        });
        const bmTotal = liveBmItems.length + orphanBms.length;

        // Always show topbar bookmark button in any active chat whenever enabled (even with 0 bookmarks!)
        const showTopBtn = true;
        if (bmTopBtn) {
            const topSig = `1|${bmTotal}|${getSavedLanguage()}`;
            if (bmTopBtn !== lastBmTopBtnEl || topSig !== lastTopbarBmSig || !bmTopBtn.classList.contains('visible')) {
                lastBmTopBtnEl = bmTopBtn;
                lastTopbarBmSig = topSig;
                bmTopBtn.classList.add('visible');
                bmTopBtn.classList.toggle('has-bm', bmTotal > 0);
                const iconEl = bmTopBtn.querySelector('.agy-bm-topbar-icon');
                const cntSpan = bmTopBtn.querySelector('.agy-bm-topbar-count');
                if (iconEl) iconEl.innerHTML = bmTotal > 0 ? AGY_BM_SVG_FILLED : AGY_BM_SVG_OUTLINE;
                if (cntSpan) {
                    cntSpan.textContent = String(bmTotal);
                    cntSpan.style.display = bmTotal > 0 ? 'inline' : 'none';
                }
                bmTopBtn.title = bmTotal > 0
                    ? `${tk('navBookmarks')} (${bmTotal})`
                    : tk('promptNav');
                if (typeof window.__agy_sync_topbar === 'function') window.__agy_sync_topbar();
            }
        }

        const popTitleEl = document.getElementById('agy-bm-pop-title');
        if (popTitleEl) popTitleEl.textContent = `${tk('navBookmarks')} (${bmTotal})`;

        if (!bmPopover.classList.contains('open')) return;

        // Never destroy an active inline note editor during background 2.5s sync
        const activeInput = bmPopover.querySelector('.agy-bm-note-input');
        if (!forceRender && activeInput && document.activeElement === activeInput) return;

        const renderSig = `${convId}|${bmTotal}|${editingBmKey || ''}|${getSavedLanguage()}`;
        if (!forceRender && renderSig === lastNavRenderSig) return;
        lastNavRenderSig = renderSig;

        const listEl = document.getElementById('agy-prompt-drawer-list');
        if (!listEl) return;
        const prevScrollTop = listEl.scrollTop;
        listEl.innerHTML = '';

        if (liveBmItems.length === 0 && orphanBms.length === 0) {
            const emptyDiv = document.createElement('div');
            emptyDiv.className = 'agy-bm-empty';
            emptyDiv.textContent = tk('navNoBookmarks');
            listEl.appendChild(emptyDiv);
            return;
        }

        const renderRow = (entry, isOrphan) => {
            const bmData = convBms[entry.key] || null;
            if (!bmData) return;
            const role = entry.role || bmData.role || (entry.key.startsWith('a:') ? 'agent' : 'user');
            const noteText = String(bmData.note || '').trim();
            const isEditing = editingBmKey === entry.key;

            const wrap = document.createElement('div');
            wrap.className = 'agy-prompt-row-wrap is-bookmarked' + (noteText ? ' has-note' : '');

            const row = document.createElement('div');
            row.className = 'agy-prompt-row';

            const jumpBtn = document.createElement('button');
            jumpBtn.type = 'button';
            jumpBtn.className = 'agy-prompt-item';
            if (isOrphan) {
                jumpBtn.style.opacity = '0.62';
                jumpBtn.style.cursor = 'default';
            }

            const rolePill = document.createElement('span');
            rolePill.className = 'agy-role-pill ' + (role === 'agent' ? 'agent' : 'user');
            rolePill.textContent = role === 'agent' ? tk('navRoleAgent') : tk('navRoleUser');
            jumpBtn.appendChild(rolePill);

            const bodySpan = document.createElement('span');
            bodySpan.className = 'agy-prompt-body';
            if (noteText) {
                const noteSpan = document.createElement('span');
                noteSpan.className = 'agy-bm-note-label';
                noteSpan.textContent = noteText;
                bodySpan.appendChild(noteSpan);
            }
            const textSpan = document.createElement('span');
            textSpan.className = 'agy-prompt-text';
            const displayPreview = isOrphan
                ? (String(bmData.preview || '').slice(0, 120) || '(saved bookmark)')
                : (entry.text.slice(0, 120) || '(attachment)');
            textSpan.textContent = displayPreview;
            bodySpan.appendChild(textSpan);
            jumpBtn.appendChild(bodySpan);

            if (!isOrphan && entry.el) {
                jumpBtn.addEventListener('click', () => {
                    commitActiveNoteEditor(false);
                    try {
                        entry.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        entry.el.classList.add('agy-prompt-flash');
                        setTimeout(() => entry.el.classList.remove('agy-prompt-flash'), 1200);
                    } catch (e) {}
                    bmPopover.classList.remove('open');
                });
            }
            row.appendChild(jumpBtn);

            const actions = document.createElement('div');
            actions.className = 'agy-prompt-actions';

            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'agy-bm-icon-btn';
            editBtn.title = tk('navBmEditNote');
            editBtn.innerHTML = AGY_EDIT_SVG;
            editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (editingBmKey === entry.key) {
                    commitActiveNoteEditor(false);
                } else {
                    commitActiveNoteEditor(false);
                    editingBmKey = entry.key;
                }
                syncPromptNavigator(true, false);
            });
            actions.appendChild(editBtn);

            const bmBtn = document.createElement('button');
            bmBtn.type = 'button';
            bmBtn.className = 'agy-bm-icon-btn active';
            bmBtn.title = tk('navBmRemove');
            bmBtn.innerHTML = AGY_BM_SVG_FILLED;
            bmBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (editingBmKey === entry.key) editingBmKey = null;
                removeConvBookmark(convId, entry.key);
                syncPromptNavigator(true, false);
            });
            actions.appendChild(bmBtn);
            row.appendChild(actions);
            wrap.appendChild(row);

            if (isEditing) {
                const editor = document.createElement('div');
                editor.className = 'agy-bm-note-editor';
                const inp = document.createElement('input');
                inp.type = 'text';
                inp.className = 'agy-bm-note-input';
                inp.maxLength = 80;
                inp.placeholder = tk('navBmNotePlaceholder');
                inp.value = noteText;

                const saveNoteNow = () => {
                    const val = String(inp.value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
                    setConvBookmark(convId, entry.key, { note: val });
                    editingBmKey = null;
                    syncPromptNavigator(true, false);
                };

                inp.addEventListener('keydown', (ev) => {
                    ev.stopPropagation();
                    if (ev.key === 'Enter') {
                        ev.preventDefault();
                        saveNoteNow();
                    } else if (ev.key === 'Escape') {
                        ev.preventDefault();
                        editingBmKey = null;
                        syncPromptNavigator(true, false);
                    }
                });
                inp.addEventListener('keyup', (ev) => ev.stopPropagation());
                inp.addEventListener('keypress', (ev) => ev.stopPropagation());
                inp.addEventListener('click', (ev) => ev.stopPropagation());

                const saveBtn = document.createElement('button');
                saveBtn.type = 'button';
                saveBtn.className = 'agy-bm-note-save';
                saveBtn.title = tk('navBmSave');
                saveBtn.textContent = '✓';
                saveBtn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    saveNoteNow();
                });

                editor.appendChild(inp);
                editor.appendChild(saveBtn);
                wrap.appendChild(editor);

                setTimeout(() => {
                    try {
                        inp.focus();
                        if (noteText) inp.select();
                        wrap.scrollIntoView({ block: 'nearest' });
                    } catch (e) {}
                }, 0);
            }

            listEl.appendChild(wrap);
        };

        liveBmItems.forEach((it) => renderRow(it, false));
        orphanBms.forEach((ob) => renderRow({ key: ob.key, role: (ob.data && ob.data.role) || 'user', userIdx: -1, text: '', el: null }, true));
        listEl.scrollTop = prevScrollTop;
    }

    const pnavClose = document.getElementById('agy-prompt-drawer-close');
    if (pnavClose) {
        pnavClose.addEventListener('click', () => closePromptDrawer());
    }

    const onOutsideClick = (e) => {
        if (ctxPopover.classList.contains('open')) {
            if (!e || !e.target || e.target.isConnected === false) return;
            const mini = document.getElementById('agy-ctx-mini-bar');
            const langSw = document.getElementById('antigravity-lang-switcher');
            const chrBtn = document.getElementById('agy-chronicle-topbar-btn');
            const inMini = mini && mini.contains(e.target);
            const inChr = chrBtn && chrBtn.contains(e.target);
            const inLangSw = ctxLangMode && langSw && langSw.contains(e.target);
            if (!ctxPopover.contains(e.target) && !inMini && !inChr && !inLangSw) {
                // NEVER unexpectedly dismiss Smart Compact while AI analysis is in progress!
                // (User can explicitly click ✕ or "Свернуть в фон".)
                if (ctxSmartMode && ctxSmartLoading) {
                    return;
                }
                ctxLangMode = false;
                ctxChronicleMode = false;
                stopHistorySyncPoll();
                ctxPopover.classList.remove('open', 'is-lang-menu');
                syncNativePortalOverlay();
            }
        }
        if (quotaPopover.classList.contains('open')) {
            const clickedQuotaPill = (e.target && typeof e.target.closest === 'function') ? e.target.closest('.agy-model-quota-wrap') : null;
            if (!quotaPopover.contains(e.target) && !clickedQuotaPill) {
                closeQuotaPopover();
            }
        }
        if (bmPopover.classList.contains('open')) {
            const bmTop = document.getElementById('agy-bm-topbar-btn');
            if (!bmPopover.contains(e.target) && (!bmTop || !bmTop.contains(e.target))) {
                closePromptDrawer();
            }
        }
        if (bmInlinePop.classList.contains('open') && !bmInlinePop.contains(e.target) && !bmStage.contains(e.target) && !bmStageSide.contains(e.target)) {
            commitInlinePopover(false);
            syncPromptNavigator(true, false);
        }
        if (whatsNewToast.classList.contains('visible')) {
            const wnActBtn = document.getElementById('update-whatsnew-action-btn');
            if (!whatsNewToast.contains(e.target) && (!wnActBtn || !wnActBtn.contains(e.target))) {
                whatsNewToast.classList.remove('visible');
                syncNativePortalOverlay();
            }
        }
    };
    document.addEventListener('pointerdown', onOutsideClick, true);

    // Disk-backed Settings & Bookmarks Hydration (survives AntiGravity's random localhost port restarts)
    let settingsHydratedFromServer = false;
    let bookmarksHydratedFromServer = false;
    const hydrationRetryTimers = [];

    // React-safe optional hiding of Google AI Pro / Upgrade to AI Ultra promo banners (PR #8 by @MrRay57)
    let upgradeBannerMo = null;
    let upgradeScanTimer = null;
    const UPGRADE_CTA_RE = /^(?:upgrade(?:\s+now|\s+your\s+plan|\s+plan|\s+to\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro|plus))?|get\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro)|перейти\s+на\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro|plus)|обновление\s+to\s+ai\s+(?:ultra|pro)|обновить\s+(?:тариф|до\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro))|повысить\s+тариф|улучшить\s+(?:тариф|до\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro))|подключить\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro)|auf\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro)\s+upgraden|cambiar\s+a\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro)|passer\s+à\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro)|fazer\s+upgrade\s+para\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro)|ai\s+(?:ultra|pro)\s*(?:にアップグレード|로\s*업그레이드|planına\s*geç)|升级到\s*(?:google\s+)?ai\s*(?:ultra|pro)|升級至\s*(?:google\s+)?ai\s*(?:ultra|pro))(?:\s*[↗→›»>])?$/i;
    const UPGRADE_PROMO_TEXT_RE = /(?:google\s+ai\s+(?:pro|ultra)|ai\s+ultra|higher\s+limits|повышенные\s+лимиты|более\s+высокий\s+тариф\s+google\s+ai|higher\s+google\s+ai\s+ultra\s+plan|upgrade\s+to\s+(?:google\s+)?ai\s+(?:ultra|pro)|перейти\s+на\s+(?:google\s+)?ai\s+(?:ultra|pro))/i;
    const UPGRADE_EXPLICIT_BANNER_TEXT_RE = /(?:higher\s+limits\s+(?:on|in)\s+(?:google\s+)?ai\s+(?:ultra|pro)|повышенные\s+лимиты\s+в\s+(?:google\s+)?ai\s+(?:ultra|pro)|you\s+can\s+upgrade\s+to\s+a\s+higher\s+google\s+ai|вы\s+можете\s+перейти\s+на\s+более\s+высокий\s+тариф\s+google\s+ai|^(?:upgrade\s+to|перейти\s+на)\s+(?:google\s+)?ai\s+(?:ultra|pro)(?:\s*[↗→›»>])?$)/i;
    const UPGRADE_EXCLUDE_SEL = '#antigravity-topbar-controls, #agy-lang-dropdown, .agy-search-backdrop, .agy-bm-popover, .agy-ctx-popover, #agy-quota-popover, #agy-model-quota-wrap, .agy-model-quota-wrap, #update-popover, .monaco-editor, pre, code, blockquote, textarea, input';
    const UPGRADE_STOP_RE = /gemini\s*\d|claude\s+opus|claude\s+sonnet|gpt-\d|new\s+chat|новый\s+чат|settings|настройки/i;
    // Protect quota / limits / View usage blocks from ever being hidden
    const QUOTA_LIMITS_RE = /(?:\b\d{1,3}\s*%|\b\d+\s*\/\s*\d+\b|view\s+usage|просмотр\s+использования|использовани[еяю]|перегляд\s+використання|ver\s+uso|voir\s+l['’]utilisation|nutzung\s+anzeigen|使用状況|사용량|查看使用|kullanımı\s+görüntüle|ai\s+credits|кредит(?:ов|ы|а)?|quota|квот[аыу]|remaining|осталось|использовано|usage|resets?\s+in|refreshes?\s+in|обнов(?:ится|ление)\s+через|сброс\s+через|weekly\s+limit|недельн(?:ый|ого)\s+лимит|daily\s+limit|дневн(?:ой|ого)\s+лимит|rate\s+limit|model\s+limits?|лимиты\s+модел)/i;

    function hasQuotaOrLimitsIndicator(el, txt) {
        if (QUOTA_LIMITS_RE.test(txt)) return true;
        try {
            if (el.querySelector && el.querySelector('[role="progressbar"], progress, meter, [style*="width:"][style*="%"]')) {
                return true;
            }
        } catch (e) {}
        return false;
    }

    function hasNonPromoSiblingContent(parentEl, childInsideEl) {
        try {
            const kids = parentEl.children;
            if (!kids || kids.length < 2) return false;
            for (let i = 0; i < kids.length; i++) {
                const kid = kids[i];
                if (kid === childInsideEl || (kid.contains && kid.contains(childInsideEl))) continue;
                const kTxt = (kid.textContent || '').replace(/\s+/g, ' ').trim();
                if (!kTxt) continue;
                if (hasQuotaOrLimitsIndicator(kid, kTxt)) return true;
                if (!UPGRADE_PROMO_TEXT_RE.test(kTxt) && !UPGRADE_CTA_RE.test(kTxt)) {
                    return true;
                }
            }
        } catch (e) {}
        return false;
    }

    function findNativeUpgradeButtons() {
        const hits = [];
        try {
            const btns = document.querySelectorAll('button, a, [role="button"]');
            for (let i = 0; i < btns.length; i++) {
                const b = btns[i];
                if (b.closest(UPGRADE_EXCLUDE_SEL)) continue;
                const txt = (b.textContent || '').replace(/\s+/g, ' ').trim();
                if (hasQuotaOrLimitsIndicator(b, txt)) continue;
                const href = (b.getAttribute('href') || '').toLowerCase();
                if (href.includes('one.google.com')) {
                    hits.push(b);
                    continue;
                }
                if (!txt) continue;
                if (txt.length <= 72 && UPGRADE_CTA_RE.test(txt)) {
                    hits.push(b);
                    continue;
                }
                // Whole promo card wrapped in a single link/button
                if (txt.length <= 220 && UPGRADE_PROMO_TEXT_RE.test(txt) && /(?:upgrade|перейти|улучшить|обновить|повысить|подключить|upgraden|cambiar|passer|升级|升級)/i.test(txt)) {
                    hits.push(b);
                }
            }
        } catch (e) {}
        return hits;
    }

    function promoteToUpgradeBannerCard(startEl) {
        if (!startEl || startEl === document.body || startEl === document.documentElement) return null;
        let target = startEl;
        let cur = startEl.parentElement;
        for (let d = 0; d < 6 && cur && cur !== document.body && cur !== document.documentElement; d++) {
            if (cur.closest('#antigravity-topbar-controls, #agy-lang-dropdown, .agy-search-backdrop, .agy-bm-popover, .agy-ctx-popover, #agy-quota-popover, #agy-model-quota-wrap, .agy-model-quota-wrap, #update-popover')) break;
            const cTxt = (cur.textContent || '').replace(/\s+/g, ' ').trim();
            // Stop before absorbing model list, quota/limits block, or sidebar navigation
            if (!cTxt || cTxt.length > 280 || UPGRADE_STOP_RE.test(cTxt) || hasQuotaOrLimitsIndicator(cur, cTxt)) break;
            if (hasNonPromoSiblingContent(cur, target)) break;
            const interactiveCount = cur.querySelectorAll('button, a, [role="button"]').length;
            if (interactiveCount > 1) break;
            const rect = cur.getBoundingClientRect();
            if (rect.height > 240 || (rect.width > 520 && rect.height > 200)) break;
            if (UPGRADE_PROMO_TEXT_RE.test(cTxt)) {
                target = cur;
            }
            cur = cur.parentElement;
        }
        return target;
    }

    function isSeparatorElement(el) {
        if (!el) return false;
        const tag = (el.tagName || '').toUpperCase();
        if (tag === 'HR' || el.getAttribute('role') === 'separator') return true;
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt) return false;
        if (el.querySelector && el.querySelector('button, a, input, svg, img')) return false;
        try {
            const rect = el.getBoundingClientRect();
            return rect.height <= 4 && rect.width > 20;
        } catch (e) {
            return false;
        }
    }

    function markAdjacentUpgradeSeparator(bannerEl) {
        try {
            let anchor = bannerEl;
            if (!anchor.previousElementSibling && anchor.parentElement && anchor.parentElement.children && anchor.parentElement.children.length === 1) {
                anchor = anchor.parentElement;
            }
            const prev = anchor.previousElementSibling;
            if (!prev) return;
            if (isSeparatorElement(prev)) {
                if (prev.getAttribute('data-agy-upgrade-banner') !== '1') {
                    prev.setAttribute('data-agy-upgrade-banner', '1');
                }
                return;
            }
            // Also clear trailing border-bottom divider on the preceding row (e.g. "View usage")
            if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
                const cs = window.getComputedStyle(prev);
                const bw = parseFloat(cs && cs.borderBottomWidth ? cs.borderBottomWidth : '0');
                if (bw > 0 && prev.getAttribute('data-agy-upgrade-prev-sep') !== '1') {
                    prev.setAttribute('data-agy-upgrade-prev-sep', '1');
                }
            }
        } catch (e) {}
    }

    function scanAndMarkUpgradeBanners() {
        try {
            const hide = getToolkitSettings().hideUpgradeBanner === true;
            if (!hide) return;
            const candidates = findNativeUpgradeButtons();
            // Fallback scan by explicit promo card text (test regex BEFORE getBoundingClientRect to avoid reflows)
            const textNodes = document.querySelectorAll('div, section, aside, article, p, span, h1, h2, h3, h4');
            for (let i = 0; i < textNodes.length; i++) {
                const el = textNodes[i];
                if (el === document.body || el === document.documentElement) continue;
                const rawTxt = el.textContent;
                if (!rawTxt || rawTxt.length > 260) continue;
                const txt = rawTxt.replace(/\s+/g, ' ').trim();
                if (!txt || txt.length > 180 || !UPGRADE_EXPLICIT_BANNER_TEXT_RE.test(txt)) continue;
                if (el.closest('[data-agy-upgrade-banner="1"]') || el.closest(UPGRADE_EXCLUDE_SEL)) continue;
                if (UPGRADE_STOP_RE.test(txt) || hasQuotaOrLimitsIndicator(el, txt)) continue;
                if (el.querySelectorAll('button, a, [role="button"]').length > 1) continue;
                const rect = el.getBoundingClientRect();
                if (rect.height > 240 || (rect.width > 520 && rect.height > 200)) continue;
                candidates.push(el);
            }
            for (let i = 0; i < candidates.length; i++) {
                const el = candidates[i];
                if (!el || !el.isConnected) continue;
                const target = promoteToUpgradeBannerCard(el);
                if (target && target.getAttribute('data-agy-upgrade-banner') !== '1') {
                    target.setAttribute('data-agy-upgrade-banner', '1');
                }
                if (target) {
                    markAdjacentUpgradeSeparator(target);
                }
            }
        } catch (e) {}
    }

    function syncUpgradeBannerVisibility() {
        try {
            const hide = getToolkitSettings().hideUpgradeBanner === true;
            if (document.documentElement) {
                if (hide) document.documentElement.setAttribute('data-agy-hide-upgrade', '1');
                else document.documentElement.removeAttribute('data-agy-hide-upgrade');
            }
            if (!hide) {
                if (upgradeBannerMo) { try { upgradeBannerMo.disconnect(); } catch (e) {} upgradeBannerMo = null; }
                if (upgradeScanTimer) { clearTimeout(upgradeScanTimer); upgradeScanTimer = null; }
                document.querySelectorAll('[data-agy-upgrade-banner="1"]').forEach((el) => {
                    try { el.removeAttribute('data-agy-upgrade-banner'); } catch (e) {}
                });
                document.querySelectorAll('[data-agy-upgrade-prev-sep="1"]').forEach((el) => {
                    try { el.removeAttribute('data-agy-upgrade-prev-sep'); } catch (e) {}
                });
                return;
            }
            scanAndMarkUpgradeBanners();
            if (!upgradeBannerMo && typeof MutationObserver !== 'undefined' && document.body) {
                upgradeBannerMo = new MutationObserver(() => {
                    if (upgradeScanTimer) return;
                    upgradeScanTimer = setTimeout(() => {
                        upgradeScanTimer = null;
                        scanAndMarkUpgradeBanners();
                    }, 90);
                });
                upgradeBannerMo.observe(document.body, { childList: true, subtree: true });
            }
        } catch (e) {}
    }

    function triggerUpgradePlanAction() {
        try {
            const btns = findNativeUpgradeButtons();
            if (btns.length > 0 && typeof btns[0].click === 'function') {
                btns[0].click();
                return;
            }
        } catch (e) {}
        try { window.open('https://one.google.com/about/google-ai-plans/', '_blank', 'noopener,noreferrer'); } catch (e) {}
    }

    function applyToolkitSettingsUiSideEffects(next) {
        applyToolkitLayoutCss();
        syncUpgradeBannerVisibility();
        if (!next.contextEnabled) {
            ctxPopover.classList.remove('open');
            ctxToast.classList.remove('visible');
        } else if (next.contextShowMiniBar || !next.contextAutoPopup) {
            ctxToast.classList.remove('visible');
        }
        if (!next.promptNavEnabled) {
            closePromptDrawer();
            commitInlinePopover(false);
            hoveredMsgItem = null;
        }
        if (next.quotaEnabled === false) {
            closeQuotaPopover();
        }
        if (next.starPromptDone) {
            cancelStarPromptTimers();
            if (!starToastShowingThanks) {
                starToast.classList.remove('visible');
            }
        }
        if (isSpotlightAlreadySeen(next)) {
            cancelWhatsNewTimer();
            whatsNewToast.classList.remove('visible');
        }
        renderContextMiniBar();
        renderContextPopover();
        renderQuotaPill();
        renderQuotaPopover();
        if (next.contextEnabled && lastContextData) maybeTriggerThresholdToast(lastContextData);
        syncPromptNavigator(true, false);
        if (typeof window.__agy_render_toolkit_controls === 'function') {
            try { window.__agy_render_toolkit_controls(); } catch (e) {}
        }
    }

    function reconcileToolkitSettingsFromServer(serverToolkitCfg, serverHasSaved) {
        let hasPendingPush = false;
        try {
            hasPendingPush = typeof localStorage !== 'undefined' && localStorage.getItem(AGY_TOOLKIT_PENDING_SYNC_KEY) === '1';
        } catch (e) {}

        if (hasPendingPush || __agyToolkitEditedInSession) {
            pushToolkitSettingsToServer(getToolkitSettings());
            settingsHydratedFromServer = true;
            return;
        }

        if (serverHasSaved && serverToolkitCfg && typeof serverToolkitCfg === 'object') {
            const cur = getToolkitSettings();
            const cleanServer = sanitizeToolkitSettingsClient(serverToolkitCfg);
            const mergedFirstSeen = pickEarliestFirstSeenAt(cur.firstSeenAt, cleanServer.firstSeenAt);
            const needPushMeta = !!(
                (cur.starPromptDone && !cleanServer.starPromptDone) ||
                (cur.lastSeenWhatsNewVer && !cleanServer.lastSeenWhatsNewVer) ||
                (cur.lastSeenSpotlightId && !cleanServer.lastSeenSpotlightId) ||
                (mergedFirstSeen > 0 && mergedFirstSeen !== cleanServer.firstSeenAt)
            );
            if (cur.starPromptDone) cleanServer.starPromptDone = true;
            if (cur.lastSeenWhatsNewVer === AGY_WHATS_NEW_MILESTONE) cleanServer.lastSeenWhatsNewVer = cur.lastSeenWhatsNewVer;
            if (cur.lastSeenSpotlightId === AGY_SPOTLIGHT_ID) cleanServer.lastSeenSpotlightId = cur.lastSeenSpotlightId;
            if (mergedFirstSeen > 0) cleanServer.firstSeenAt = mergedFirstSeen;
            const changed = JSON.stringify(cur) !== JSON.stringify(cleanServer);
            saveToolkitSettings(cleanServer, { skipServerSync: !needPushMeta, fromHydration: true });
            settingsHydratedFromServer = true;
            if (changed) {
                applyToolkitSettingsUiSideEffects(cleanServer);
                if (cleanServer.contextEnabled) pollContextUsage(0);
                if (cleanServer.quotaEnabled !== false && !lastQuotaData) void pollQuotaUsage(false);
            } else {
                applyToolkitLayoutCss();
            }
            return;
        }

        // Server has no persisted toolkit settings yet: migrate any existing local/cookie settings up to disk
        if (!serverHasSaved && hasExplicitLocalToolkitSettings()) {
            pushToolkitSettingsToServer(getToolkitSettings());
        }
        settingsHydratedFromServer = true;
    }

    function reconcileBookmarksFromServer(serverStore) {
        if (!serverStore || typeof serverStore !== 'object' || Array.isArray(serverStore)) return;
        let hasPendingPush = false;
        try {
            hasPendingPush = typeof localStorage !== 'undefined' && localStorage.getItem(AGY_BOOKMARKS_PENDING_SYNC_KEY) === '1';
        } catch (e) {}

        const localStore = loadAllBookmarksStore();
        const serverCids = Object.keys(serverStore);
        const localCids = Object.keys(localStore);

        if (hasPendingPush) {
            pushBookmarksStoreToServer(localStore);
            bookmarksHydratedFromServer = true;
            return;
        }

        if (serverCids.length === 0 && localCids.length > 0) {
            pushBookmarksStoreToServer(localStore);
            bookmarksHydratedFromServer = true;
            return;
        }

        if (serverCids.length === 0) {
            bookmarksHydratedFromServer = true;
            return;
        }

        // Merge server bookmarks into local store without resurrecting anything deleted in this session
        const merged = Object.assign({}, localStore);
        let changed = false;
        for (let i = 0; i < serverCids.length; i++) {
            const cid = serverCids[i];
            const sRec = serverStore[cid];
            if (!sRec || typeof sRec !== 'object' || !sRec.items || typeof sRec.items !== 'object') continue;
            const lRec = merged[cid];
            const mergedItems = Object.assign({}, (lRec && lRec.items) ? lRec.items : {});
            const sItemKeys = Object.keys(sRec.items);
            for (let j = 0; j < sItemKeys.length; j++) {
                const k = sItemKeys[j];
                if (__agySessionDeletedBookmarks.has(cid + '::' + k)) continue;
                if (!Object.prototype.hasOwnProperty.call(mergedItems, k)) {
                    mergedItems[k] = sRec.items[k];
                    changed = true;
                } else if (
                    Number(sRec.updatedAt || 0) > Number((lRec && lRec.updatedAt) || 0) &&
                    JSON.stringify(mergedItems[k]) !== JSON.stringify(sRec.items[k])
                ) {
                    mergedItems[k] = sRec.items[k];
                    changed = true;
                }
            }
            if (Object.keys(mergedItems).length > 0) {
                merged[cid] = {
                    updatedAt: Math.max(Number(sRec.updatedAt || 0), Number((lRec && lRec.updatedAt) || 0)) || Date.now(),
                    items: mergedItems
                };
            }
        }

        bookmarksHydratedFromServer = true;
        if (changed) {
            saveAllBookmarksStore(merged, { skipServerSync: true, skipNativeSync: true });
            syncPromptNavigator(true, false);
        }
    }

    function applyNativeStorageSnapshot(items) {
        if (!items || typeof items !== 'object') return;
        if (typeof mergeAgyNativeStorageCache === 'function') {
            mergeAgyNativeStorageCache(items);
        }
        if (typeof flushPendingAgyNativeWrites === 'function') {
            flushPendingAgyNativeWrites();
        }
        // 1) Hydrate toolkit settings (chatWidth, context monitor, prompt nav) unless user already clicked in this session
        if (!__agyToolkitEditedInSession && typeof items.agy_toolkit_settings === 'string' && items.agy_toolkit_settings) {
            try {
                const parsed = JSON.parse(items.agy_toolkit_settings);
                if (parsed && typeof parsed === 'object') {
                    const cur = getToolkitSettings();
                    const clean = sanitizeToolkitSettingsClient(parsed);
                    if (cur.starPromptDone) clean.starPromptDone = true;
                    if (cur.lastSeenWhatsNewVer === AGY_WHATS_NEW_MILESTONE) clean.lastSeenWhatsNewVer = cur.lastSeenWhatsNewVer;
                    if (cur.lastSeenSpotlightId === AGY_SPOTLIGHT_ID) clean.lastSeenSpotlightId = cur.lastSeenSpotlightId;
                    const mergedFirstSeen = pickEarliestFirstSeenAt(cur.firstSeenAt, clean.firstSeenAt);
                    if (mergedFirstSeen > 0) clean.firstSeenAt = mergedFirstSeen;
                    const changed = JSON.stringify(cur) !== JSON.stringify(clean);
                    saveToolkitSettings(clean, { skipServerSync: true, skipNativeSync: true, fromHydration: true });
                    if (changed) {
                        applyToolkitSettingsUiSideEffects(clean);
                        if (clean.contextEnabled) pollContextUsage(0);
                        if (clean.quotaEnabled !== false && !lastQuotaData) void pollQuotaUsage(false);
                    } else {
                        applyToolkitLayoutCss();
                    }
                }
            } catch (e) {}
        }
        // 2) Hydrate compact bookmarks mirror from native Electron storage
        if (typeof items.agy_bookmarks_v1 === 'string' && items.agy_bookmarks_v1) {
            try {
                const parsedBm = JSON.parse(items.agy_bookmarks_v1);
                if (parsedBm && typeof parsedBm === 'object' && !Array.isArray(parsedBm)) {
                    reconcileBookmarksFromServer(parsedBm);
                }
            } catch (e) {}
        }
        // 3) Hydrate manual language selection
        if (typeof window.__agy_apply_hydrated_lang === 'function' && (items.agy_ui_lang || items.agy_pref_locale)) {
            try {
                window.__agy_apply_hydrated_lang(items.agy_ui_lang || null, items.agy_pref_locale || null);
            } catch (e) {}
        }
        // 4) Hydrate auto-update & update-channel preferences across Electron dynamic-port restarts
        if (typeof window.__agy_apply_hydrated_update_prefs === 'function' && (items.agy_auto_update != null || items.agy_update_channel != null)) {
            try {
                window.__agy_apply_hydrated_update_prefs(
                    items.agy_auto_update != null ? String(items.agy_auto_update) : null,
                    items.agy_update_channel != null ? String(items.agy_update_channel) : null
                );
            } catch (e) {}
        }
    }

    const onNativeStorageBridgeLoaded = () => {
        try {
            if (!document.documentElement || !document.documentElement.dataset.agyNativeStorageData) return;
            const parsed = JSON.parse(document.documentElement.dataset.agyNativeStorageData);
            applyNativeStorageSnapshot(parsed);
        } catch (e) {}
    };
    document.addEventListener('agy-native-storage-loaded-v3', onNativeStorageBridgeLoaded);

    function hydrateFromNativeStorage() {
        const api = typeof getDirectNativeStorageApi === 'function' ? getDirectNativeStorageApi() : null;
        if (api && typeof api.getItems === 'function') {
            try {
                const p = api.getItems();
                if (p && typeof p.then === 'function') {
                    p.then((items) => applyNativeStorageSnapshot(items)).catch(() => {});
                }
            } catch (e) {}
            return;
        }
        if (document.documentElement && document.documentElement.dataset.agyMainBridgeVer === '3') {
            if (document.documentElement.dataset.agyNativeStorageData) {
                onNativeStorageBridgeLoaded();
            } else {
                document.dispatchEvent(new Event('agy-native-storage-read-v3'));
            }
        }
    }

    async function hydrateToolkitStateFromServer() {
        if (typeof fetch !== 'function') return false;
        let okAny = false;
        if (!settingsHydratedFromServer) {
            try {
                const resp = await fetch('http://127.0.0.1:39228/toolkit-settings', { cache: 'no-store' });
                if (resp.ok) {
                    const data = await resp.json();
                    reconcileToolkitSettingsFromServer(data.toolkitSettings, !!data.hasSaved);
                    okAny = true;
                }
            } catch (e) {}
        }
        if (!bookmarksHydratedFromServer) {
            try {
                const resp = await fetch('http://127.0.0.1:39228/bookmarks', { cache: 'no-store' });
                if (resp.ok) {
                    const data = await resp.json();
                    reconcileBookmarksFromServer(data.bookmarks);
                    okAny = true;
                }
            } catch (e) {}
        }
        return okAny;
    }

    // -----------------------------------------------------------------------
    // Fast Full-Text Chat Search Controller (SQLite FTS5 + Live Current Chat)
    // -----------------------------------------------------------------------
    const searchInputEl = searchBackdrop.querySelector('#agy-search-input');
    const searchClearBtn = searchBackdrop.querySelector('#agy-search-clear');
    const searchListEl = searchBackdrop.querySelector('#agy-search-list');
    const searchMetaEl = searchBackdrop.querySelector('#agy-search-meta');
    const searchTabAll = searchBackdrop.querySelector('#agy-search-tab-all');
    const searchTabProj = searchBackdrop.querySelector('#agy-search-tab-proj');
    const searchTabCur = searchBackdrop.querySelector('#agy-search-tab-cur');
    const searchIdeChips = Array.from(searchBackdrop.querySelectorAll('#agy-search-ide-group .agy-search-ide-chip'));
    const searchRoleAll = searchBackdrop.querySelector('#agy-search-role-all');
    const searchRoleUser = searchBackdrop.querySelector('#agy-search-role-user');
    const searchRoleAgent = searchBackdrop.querySelector('#agy-search-role-agent');
    const searchSubWrap = searchBackdrop.querySelector('#agy-search-sub-wrap');
    const searchSubChk = searchBackdrop.querySelector('#agy-search-sub-chk');
    const searchSubLblTxt = searchBackdrop.querySelector('#agy-search-sub-lbl-txt');

    let chatSearchScope = 'all';
    let chatSearchRole = 'all';
    let chatSearchSubagents = false;
    let chatSearchSources = new Set(['agy']);
    let chatSearchDebounceTimer = null;
    let chatSearchReqSeq = 0;
    let chatSearchResults = [];
    let chatSearchSelectedIdx = -1;

    function escSearchHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function renderHighlightedSnippetHtml(rawSnip) {
        const escaped = escSearchHtml(rawSnip || '');
        return escaped.replace(/\[\[([\s\S]*?)\]\]/g, '<mark>$1</mark>');
    }

    function formatSearchDate(isoOrSql) {
        if (!isoOrSql) return '';
        const s = String(isoOrSql).trim().replace(' ', 'T');
        const dt = new Date(s);
        if (isNaN(dt.getTime())) return String(isoOrSql).slice(0, 10);
        const now = new Date();
        const sameDay = dt.getFullYear() === now.getFullYear() && dt.getMonth() === now.getMonth() && dt.getDate() === now.getDate();
        const hh = String(dt.getHours()).padStart(2, '0');
        const mm = String(dt.getMinutes()).padStart(2, '0');
        if (sameDay) return `${hh}:${mm}`;
        const dd = String(dt.getDate()).padStart(2, '0');
        const mo = String(dt.getMonth() + 1).padStart(2, '0');
        return `${dd}.${mo} ${hh}:${mm}`;
    }

    function syncChatSearchFilterUi() {
        const hasCur = !!getActiveConversationId();
        if (!hasCur && (chatSearchScope === 'current' || chatSearchScope === 'project')) chatSearchScope = 'all';
        if (searchTabProj) searchTabProj.disabled = !hasCur;
        if (searchTabCur) searchTabCur.disabled = !hasCur;
        if (searchTabAll) searchTabAll.classList.toggle('active', chatSearchScope === 'all');
        if (searchTabProj) searchTabProj.classList.toggle('active', chatSearchScope === 'project');
        if (searchTabCur) searchTabCur.classList.toggle('active', chatSearchScope === 'current');
        if (searchRoleAll) searchRoleAll.classList.toggle('active', chatSearchRole === 'all');
        if (searchRoleUser) searchRoleUser.classList.toggle('active', chatSearchRole === 'user');
        if (searchRoleAgent) searchRoleAgent.classList.toggle('active', chatSearchRole === 'agent');
        if (searchSubWrap) searchSubWrap.style.display = chatSearchScope === 'current' ? 'none' : 'inline-flex';
        if (searchSubChk) searchSubChk.checked = chatSearchSubagents;
        const lockToAgy = chatSearchScope === 'current';
        searchIdeChips.forEach((chip) => {
            const ide = chip.getAttribute('data-ide');
            const isAct = lockToAgy ? (ide === 'agy') : chatSearchSources.has(ide);
            chip.classList.toggle('active', isAct);
            chip.classList.toggle('locked', lockToAgy && ide !== 'agy');
            chip.title = lockToAgy ? tk('searchIdeLockedCur') : tk('searchIdeAllTitle');
        });
    }

    function applyChatSearchI18n() {
        if (searchInputEl) searchInputEl.placeholder = tk('searchPlaceholder');
        if (searchTabAll) searchTabAll.textContent = tk('searchScopeAll');
        if (searchTabProj) searchTabProj.textContent = tk('searchScopeProject');
        if (searchTabCur) searchTabCur.textContent = tk('searchScopeCurrent');
        if (searchRoleAll) searchRoleAll.textContent = tk('searchRoleAll');
        if (searchRoleUser) searchRoleUser.textContent = tk('searchRoleUser');
        if (searchRoleAgent) searchRoleAgent.textContent = tk('searchRoleAgent');
        if (searchSubLblTxt) searchSubLblTxt.textContent = tk('searchSubagents');
        if (searchBackdrop.classList.contains('open') && (!searchInputEl || !searchInputEl.value.trim())) {
            renderChatSearchEmpty(tk('searchHintEmpty'));
        }
    }

    function renderChatSearchEmpty(text) {
        if (!searchListEl) return;
        searchListEl.innerHTML = `<div class="agy-search-empty">${escSearchHtml(text)}</div>`;
        if (searchMetaEl) searchMetaEl.textContent = '';
    }

    function renderChatSearchRestartNotice() {
        if (!searchListEl) return;
        searchListEl.innerHTML = `
            <div class="agy-ctx-xray-notice" style="margin:8px;">
                <span>${escSearchHtml(tk('searchRestartHint'))}</span>
                <button type="button" class="agy-ctx-restart-inline" id="agy-search-restart-btn">${escSearchHtml(tk('btnRestartShort'))}</button>
            </div>`;
        const rBtn = searchListEl.querySelector('#agy-search-restart-btn');
        if (rBtn) {
            rBtn.addEventListener('click', async (ev) => {
                ev.stopPropagation();
                rBtn.disabled = true;
                rBtn.textContent = '…';
                try { await fetch('http://127.0.0.1:39228/restart'); } catch (e) {}
            });
        }
    }

    function tryScrollToMessageInCurrentChat(item, rawQuery) {
        const viewport = document.querySelector('[data-testid="autoscroll-viewport"]');
        if (!viewport) return false;
        const selector = item.role === 'user'
            ? '[data-testid="user-message-content"]'
            : (item.role === 'agent' ? '[data-testid="agent-response"]' : '[data-testid="user-message-content"], [data-testid="agent-response"]');
        let nodes = Array.from(viewport.querySelectorAll(selector));
        if (!nodes.length) nodes = Array.from(viewport.querySelectorAll('[data-testid="user-message-content"], [data-testid="agent-response"]'));
        if (!nodes.length) return false;

        const anchor = String(item.matchAnchor || '').replace(/\s+/g, ' ').trim().toLowerCase();
        const terms = String(rawQuery || '').toLowerCase().split(/\s+/).filter((t) => t.length >= 2);
        let bestEl = null;
        let bestScore = 0;

        for (const el of nodes) {
            const txt = (el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
            if (!txt) continue;
            if (anchor.length >= 16 && txt.includes(anchor.slice(0, 40))) {
                bestEl = el;
                bestScore = 10000;
                break;
            }
            let score = 0;
            for (const t of terms) {
                if (txt.includes(t)) score += 10;
            }
            if (score > bestScore) {
                bestScore = score;
                bestEl = el;
            }
        }
        if (bestEl && bestScore > 0) {
            try {
                bestEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                bestEl.classList.add('agy-prompt-flash');
                setTimeout(() => bestEl.classList.remove('agy-prompt-flash'), 1400);
            } catch (e) {}
            return true;
        }
        return false;
    }

    function navigateToConversationById(targetConvId) {
        if (!targetConvId) return;
        const links = Array.from(document.querySelectorAll('a[href*="/c/"]'));
        const exact = links.find((a) => String(a.getAttribute('href') || '').includes(targetConvId));
        if (exact) {
            try { exact.click(); return; } catch (e) {}
        }
        try {
            window.location.assign('/c/' + encodeURIComponent(targetConvId));
        } catch (e) {}
    }

    async function toggleResultContextPreview(cardEl, item, toggleBtn) {
        if (!cardEl || !item) return;
        const existing = cardEl.querySelector('.agy-search-ctx-box');
        if (existing) {
            existing.remove();
            if (toggleBtn) toggleBtn.textContent = tk('searchShowContext');
            return;
        }
        const box = document.createElement('div');
        box.className = 'agy-search-ctx-box';
        box.innerHTML = `<div style="font-size:11px;color:var(--muted-foreground,#9aa0a6);">${escSearchHtml(tk('ctxLoading'))}</div>`;
        box.addEventListener('click', (ev) => ev.stopPropagation());
        cardEl.appendChild(box);
        if (toggleBtn) toggleBtn.textContent = tk('searchHideContext');

        try {
            const srcQ = item.source && item.source !== 'agy' ? `&source=${encodeURIComponent(item.source)}` : '';
            const uidQ = item.sessionUid ? `&sessionUid=${encodeURIComponent(item.sessionUid)}` : '';
            const url = `http://127.0.0.1:39228/chat-turn-context?convId=${encodeURIComponent(item.convId)}&step=${encodeURIComponent(String(item.stepIndex || 0))}&limit=6${srcQ}${uidQ}`;
            const resp = await fetch(url, { cache: 'no-store' });
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const data = await resp.json();
            if (!data || !data.ok || !Array.isArray(data.turns) || !data.turns.length) {
                box.innerHTML = `<div style="font-size:11px;color:var(--muted-foreground,#9aa0a6);">${escSearchHtml(tk('searchNoResults'))}</div>`;
                return;
            }
            box.innerHTML = '';
            const plainCopyLines = [];
            data.turns.forEach((t) => {
                const roleLabel = t.role === 'user' ? tk('navRoleUser') : tk('navRoleAgent');
                plainCopyLines.push(`[${roleLabel} #${t.stepIndex}]\n${t.text}`);
                const row = document.createElement('div');
                row.className = 'agy-search-ctx-turn';
                row.innerHTML = `
                    <div class="agy-search-ctx-turn-head">
                        <span class="agy-role-pill ${t.role === 'agent' ? 'agent' : 'user'}">${escSearchHtml(roleLabel)}</span>
                        <span>#${Number(t.stepIndex || 0)}${t.time ? ' · ' + escSearchHtml(formatSearchDate(t.time)) : ''}</span>
                    </div>
                    <div class="agy-search-ctx-turn-body">${escSearchHtml(t.text)}</div>`;
                box.appendChild(row);
            });
            const foot = document.createElement('div');
            foot.style.cssText = 'display:flex;justify-content:flex-end;gap:6px;padding-top:2px;';
            const cpBtn = document.createElement('button');
            cpBtn.type = 'button';
            cpBtn.className = 'agy-search-mini-btn';
            cpBtn.textContent = tk('searchCopy');
            cpBtn.addEventListener('click', async (ev) => {
                ev.stopPropagation();
                try {
                    await navigator.clipboard.writeText(plainCopyLines.join('\n\n---\n\n'));
                    cpBtn.textContent = '✓ ' + tk('searchCopied');
                    setTimeout(() => { if (cpBtn.isConnected) cpBtn.textContent = tk('searchCopy'); }, 1400);
                } catch (e) {}
            });
            foot.appendChild(cpBtn);
            box.appendChild(foot);
        } catch (err) {
            box.innerHTML = `<div style="font-size:11px;color:#f87171;">${escSearchHtml(tk('searchNoResults'))}</div>`;
        }
    }

    function activateSearchResult(item, cardEl) {
        if (!item) return;
        const isExternalIde = item.source === 'codex' || item.source === 'claude';
        if (isExternalIde) {
            if (cardEl) {
                const ctxBtn = cardEl.querySelector('.agy-search-ctx-btn');
                void toggleResultContextPreview(cardEl, item, ctxBtn);
            }
            return;
        }
        const curConv = getActiveConversationId();
        if (curConv && item.convId === curConv) {
            const scrolled = tryScrollToMessageInCurrentChat(item, searchInputEl ? searchInputEl.value : '');
            if (scrolled) {
                closeChatSearchModal();
            } else if (cardEl) {
                const ctxBtn = cardEl.querySelector('.agy-search-ctx-btn');
                void toggleResultContextPreview(cardEl, item, ctxBtn);
            }
        } else {
            closeChatSearchModal();
            navigateToConversationById(item.convId);
        }
    }

    function updateChatSearchActiveSelection() {
        if (!searchListEl) return;
        const cards = searchListEl.querySelectorAll('.agy-search-card');
        cards.forEach((c, idx) => {
            const isAct = idx === chatSearchSelectedIdx;
            c.classList.toggle('active', isAct);
            if (isAct) {
                try { c.scrollIntoView({ block: 'nearest' }); } catch (e) {}
            }
        });
    }

    function formatRelatedReasons(reasons) {
        if (!Array.isArray(reasons) || !reasons.length) return '';
        return reasons.map((rs) => {
            if (rs.kind === 'cite') return tk('searchReasonCite');
            if (rs.kind === 'file') return `${tk('searchReasonFiles')}: ${(rs.labels || []).join(', ')}`;
            if (rs.kind === 'entity') return `${tk('searchReasonSymbols')}: ${(rs.labels || []).join(', ')}`;
            if (rs.kind === 'chain') return `${tk('searchReasonChain')} ±${(rs.labels && rs.labels[0]) || ''}`;
            return '';
        }).filter(Boolean).join(' · ');
    }

    function createRelatedChatRow(rel) {
        const row = document.createElement('div');
        row.className = 'agy-search-rel-item';
        const why = formatRelatedReasons(rel.reasons);
        const dtStr = formatSearchDate(rel.updatedAt);
        row.innerHTML = `
            <div class="agy-search-rel-left">
                <div class="agy-search-rel-title" title="${escSearchHtml(rel.title)}">${escSearchHtml(rel.title)}</div>
                ${why ? `<div class="agy-search-rel-why" title="${escSearchHtml(why)}">${escSearchHtml(why)}</div>` : ''}
            </div>
            <span class="agy-search-card-meta">
                ${rel.workspace ? `<span class="agy-search-ws-badge">${escSearchHtml(rel.workspace)}</span>` : ''}
                ${dtStr ? `<span>${escSearchHtml(dtStr)}</span>` : ''}
            </span>`;
        row.addEventListener('click', (ev) => {
            ev.stopPropagation();
            closeChatSearchModal();
            navigateToConversationById(rel.convId);
        });
        return row;
    }

    async function toggleResultRelatedPreview(cardEl, item, relBtn) {
        if (!cardEl || !item) return;
        const existing = cardEl.querySelector('.agy-search-rel-box');
        if (existing) {
            existing.remove();
            if (relBtn) relBtn.textContent = tk('searchRelatedBtn');
            return;
        }
        const box = document.createElement('div');
        box.className = 'agy-search-rel-box';
        box.innerHTML = `<div style="font-size:11px;color:var(--muted-foreground,#9aa0a6);">${escSearchHtml(tk('ctxLoading'))}</div>`;
        box.addEventListener('click', (ev) => ev.stopPropagation());
        cardEl.appendChild(box);
        if (relBtn) relBtn.textContent = tk('searchHideContext');

        try {
            const url = `http://127.0.0.1:39228/related-chats?convId=${encodeURIComponent(item.convId)}&limit=4`;
            const resp = await fetch(url, { cache: 'no-store' });
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const data = await resp.json();
            if (!data || !data.ok || !Array.isArray(data.related) || !data.related.length) {
                box.innerHTML = `<div style="font-size:11px;color:var(--muted-foreground,#9aa0a6);">${escSearchHtml(tk('searchRelatedNone'))}</div>`;
                return;
            }
            box.innerHTML = '';
            data.related.forEach((rel) => box.appendChild(createRelatedChatRow(rel)));
        } catch (err) {
            box.innerHTML = `<div style="font-size:11px;color:var(--muted-foreground,#9aa0a6);">${escSearchHtml(tk('searchRelatedNone'))}</div>`;
        }
    }

    async function loadRelatedChatsForEmptyState() {
        const cfg = getToolkitSettings();
        const convId = getActiveConversationId();
        if (!convId || cfg.graphEnabled === false) return;
        const mySeq = ++chatSearchReqSeq;
        try {
            const resp = await fetch(`http://127.0.0.1:39228/related-chats?convId=${encodeURIComponent(convId)}&limit=5`, { cache: 'no-store' });
            if (mySeq !== chatSearchReqSeq || !resp.ok) return;
            if (!searchBackdrop.classList.contains('open') || (searchInputEl && searchInputEl.value.trim())) return;
            const data = await resp.json();
            if (mySeq !== chatSearchReqSeq || !data || !data.ok || !Array.isArray(data.related) || !data.related.length) return;
            if (!searchListEl) return;
            const sec = document.createElement('div');
            sec.className = 'agy-search-rel-section';
            const head = document.createElement('div');
            head.className = 'agy-search-rel-head';
            head.textContent = tk('searchRelatedTitle');
            sec.appendChild(head);
            data.related.forEach((rel) => sec.appendChild(createRelatedChatRow(rel)));
            searchListEl.innerHTML = '';
            searchListEl.appendChild(sec);
            if (searchMetaEl && typeof data.elapsedMs === 'number') {
                searchMetaEl.textContent = `Graph · ${data.elapsedMs} ms`;
            }
        } catch (e) {}
    }

    function renderChatSearchResults(data) {
        if (!searchListEl) return;
        const cfg = getToolkitSettings();
        const showGraphBtn = cfg.graphEnabled !== false;
        chatSearchResults = Array.isArray(data && data.results) ? data.results : [];
        chatSearchSelectedIdx = chatSearchResults.length > 0 ? 0 : -1;

        if (!chatSearchResults.length) {
            renderChatSearchEmpty(tk('searchNoResults'));
            if (searchMetaEl && data && typeof data.elapsedMs === 'number') {
                searchMetaEl.textContent = tk('searchMatchesMeta', { count: 0, ms: data.elapsedMs });
            }
            return;
        }

        searchListEl.innerHTML = '';
        chatSearchResults.forEach((item, idx) => {
            const card = document.createElement('div');
            card.className = 'agy-search-card' + (idx === 0 ? ' active' : '');
            const rolePillCls = item.role === 'agent' ? 'agent' : 'user';
            const roleLabel = item.role === 'agent' ? tk('navRoleAgent') : tk('navRoleUser');
            const dtStr = formatSearchDate(item.updatedAt);
            const stepLabel = item.stepIndex ? `#${item.stepIndex}` : '';

            const aiBadgeHtml = item.matchSource === 'reranked'
                ? `<span class="agy-search-ai-badge rerank" title="gemini-decision-1 (${item.rerankScore !== undefined ? item.rerankScore + '/3' : 'reranked'})">${escSearchHtml(tk('searchRerankBadge'))}</span>`
                : (item.matchSource === 'semantic'
                    ? `<span class="agy-search-ai-badge" title="${item.cosine ? 'cos ' + item.cosine : 'AI semantic'}">${escSearchHtml(tk('searchAiBadge'))}</span>`
                    : (item.matchSource === 'hybrid'
                        ? `<span class="agy-search-ai-badge hybrid" title="${item.cosine ? 'FTS5 + AI (' + item.cosine + ')' : 'Hybrid'}">${escSearchHtml(tk('searchHybridBadge'))}</span>`
                        : ''));

            const isExternalIde = item.source === 'codex' || item.source === 'claude';
            const srcBadgeHtml = isExternalIde
                ? `<span class="agy-search-src-badge ${escSearchHtml(item.source)}">${item.source === 'codex' ? 'Codex' : 'Claude'}</span>`
                : '';

            card.innerHTML = `
                <div class="agy-search-card-top">
                    <span class="agy-search-card-title-wrap">
                        <span class="agy-role-pill ${rolePillCls}">${escSearchHtml(roleLabel)}</span>
                        ${srcBadgeHtml}
                        <span class="agy-search-card-title" title="${escSearchHtml(item.title)}">${escSearchHtml(item.title)}</span>
                        ${item.isCurrent ? `<span class="agy-search-cur-badge">${escSearchHtml(tk('searchCurrentBadge'))}</span>` : ''}
                        ${aiBadgeHtml}
                        ${item.workspace ? `<span class="agy-search-ws-badge" title="${escSearchHtml(item.workspace)}">${escSearchHtml(item.workspace)}</span>` : ''}
                    </span>
                    <span class="agy-search-card-meta">
                        ${stepLabel ? `<span>${escSearchHtml(stepLabel)}</span>` : ''}
                        ${dtStr ? `<span>${escSearchHtml(dtStr)}</span>` : ''}
                    </span>
                </div>
                <div class="agy-search-snippet">${renderHighlightedSnippetHtml(item.snippet)}</div>
                <div class="agy-search-card-actions">
                    <button type="button" class="agy-search-mini-btn agy-search-ctx-btn">${escSearchHtml(tk('searchShowContext'))}</button>
                    ${showGraphBtn && !isExternalIde ? `<button type="button" class="agy-search-mini-btn agy-search-rel-btn">${escSearchHtml(tk('searchRelatedBtn'))}</button>` : ''}
                    ${isExternalIde
                        ? `<button type="button" class="agy-search-mini-btn agy-search-copy-ref-btn">${escSearchHtml(tk('searchCrossIdeCopy'))}</button>`
                        : (!item.isCurrent ? `<button type="button" class="agy-search-mini-btn agy-search-open-btn">${escSearchHtml(tk('searchOpenChat'))} →</button>` : '')}
                </div>`;

            card.addEventListener('mouseenter', () => {
                chatSearchSelectedIdx = idx;
                updateChatSearchActiveSelection();
            });
            card.addEventListener('click', () => activateSearchResult(item, card));

            const ctxBtn = card.querySelector('.agy-search-ctx-btn');
            if (ctxBtn) {
                ctxBtn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    void toggleResultContextPreview(card, item, ctxBtn);
                });
            }
            const relBtn = card.querySelector('.agy-search-rel-btn');
            if (relBtn) {
                relBtn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    void toggleResultRelatedPreview(card, item, relBtn);
                });
            }
            const copyRefBtn = card.querySelector('.agy-search-copy-ref-btn');
            if (copyRefBtn) {
                copyRefBtn.addEventListener('click', async (ev) => {
                    ev.stopPropagation();
                    const refText = `[${item.source.toUpperCase()} · ${item.title}${item.sessionUid ? ' · ' + item.sessionUid : ''}]\n${String(item.snippet || '').replace(/\[\[|\]\]/g, '')}`;
                    try {
                        await navigator.clipboard.writeText(refText);
                        copyRefBtn.textContent = '✓ ' + tk('searchCopied');
                        setTimeout(() => { if (copyRefBtn.isConnected) copyRefBtn.textContent = tk('searchCrossIdeCopy'); }, 1400);
                    } catch (e) {}
                });
            }
            const openBtn = card.querySelector('.agy-search-open-btn');
            if (openBtn) {
                openBtn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    closeChatSearchModal();
                    navigateToConversationById(item.convId);
                });
            }
            searchListEl.appendChild(card);
        });

        if (searchMetaEl) {
            const baseMeta = tk('searchMatchesMeta', { count: chatSearchResults.length, ms: Number(data.elapsedMs || 0) });
            const eng = String((data && data.engine) || '');
            const tags = [];
            if (eng.includes('hybrid')) tags.push(tk('searchHybridBadge'));
            if (eng.includes('rerank')) tags.push(tk('searchRerankBadge'));
            searchMetaEl.textContent = tags.length ? `${baseMeta} · ${tags.join(' + ')}` : baseMeta;
        }
    }

    async function executeChatSearchNow() {
        const q = searchInputEl ? searchInputEl.value.trim() : '';
        if (searchClearBtn) searchClearBtn.classList.toggle('visible', q.length > 0);
        if (!q) {
            chatSearchResults = [];
            chatSearchSelectedIdx = -1;
            renderChatSearchEmpty(tk('searchHintEmpty'));
            void loadRelatedChatsForEmptyState();
            return;
        }
        const mySeq = ++chatSearchReqSeq;
        const convId = getActiveConversationId() || '';
        const cfg = getToolkitSettings();
        const sourcesList = chatSearchScope === 'current'
            ? ['agy']
            : (chatSearchSources.size ? Array.from(chatSearchSources) : ['agy']);
        const params = new URLSearchParams({
            q,
            scope: chatSearchScope,
            role: chatSearchRole,
            convId,
            sources: sourcesList.join(','),
            smart: cfg.smartSearch !== false ? '1' : '0',
            graph: cfg.graphEnabled !== false ? '1' : '0',
            vector: cfg.vectorEnabled === true ? '1' : '0',
            vectorModel: cfg.vectorModel || 'e5-small',
            embeddingProvider: cfg.embeddingProvider || 'onnx',
            ollamaEmbedModel: cfg.ollamaEmbedModel || 'bge-m3',
            geminiEmbedModel: cfg.geminiEmbedModel || 'gemini-embedding-001',
            rerank: cfg.decisionRerankEnabled === true ? '1' : '0',
            rerankEngine: cfg.rerankEngine || 'decision',
            subagents: chatSearchSubagents ? '1' : '0',
            limit: '25'
        });
        try {
            const resp = await fetch('http://127.0.0.1:39228/search-chats?' + params.toString(), { cache: 'no-store' });
            if (mySeq !== chatSearchReqSeq) return;
            if (resp.status === 404) {
                renderChatSearchRestartNotice();
                return;
            }
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const data = await resp.json();
            if (mySeq !== chatSearchReqSeq) return;
            renderChatSearchResults(data);
        } catch (err) {
            if (mySeq !== chatSearchReqSeq) return;
            renderChatSearchRestartNotice();
        }
    }

    function scheduleChatSearch() {
        if (chatSearchDebounceTimer) clearTimeout(chatSearchDebounceTimer);
        const delayMs = getToolkitSettings().decisionRerankEnabled === true ? 420 : 130;
        chatSearchDebounceTimer = setTimeout(() => {
            chatSearchDebounceTimer = null;
            void executeChatSearchNow();
        }, delayMs);
    }

    function openChatSearchModal(opts) {
        ctxPopover.classList.remove('open');
        closePromptDrawer();
        commitInlinePopover(false);
        if (opts && (opts.scope === 'current' || opts.scope === 'project' || opts.scope === 'all')) {
            chatSearchScope = opts.scope;
        }
        syncChatSearchFilterUi();
        applyChatSearchI18n();
        searchBackdrop.classList.add('open');
        syncNativePortalOverlay();
        setTimeout(() => {
            if (searchInputEl) {
                searchInputEl.focus();
                searchInputEl.select();
            }
        }, 20);
        if (searchInputEl && searchInputEl.value.trim()) {
            void executeChatSearchNow();
        } else {
            renderChatSearchEmpty(tk('searchHintEmpty'));
            void loadRelatedChatsForEmptyState();
        }
    }

    function closeChatSearchModal() {
        if (!searchBackdrop.classList.contains('open')) return;
        searchBackdrop.classList.remove('open');
        syncNativePortalOverlay();
    }

    searchBackdrop.addEventListener('pointerdown', (e) => {
        if (e.target === searchBackdrop) closeChatSearchModal();
    });
    if (searchInputEl) {
        searchInputEl.addEventListener('input', () => scheduleChatSearch());
        searchInputEl.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Escape') {
                e.preventDefault();
                closeChatSearchModal();
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (chatSearchResults.length > 0) {
                    chatSearchSelectedIdx = (chatSearchSelectedIdx + 1) % chatSearchResults.length;
                    updateChatSearchActiveSelection();
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (chatSearchResults.length > 0) {
                    chatSearchSelectedIdx = (chatSearchSelectedIdx - 1 + chatSearchResults.length) % chatSearchResults.length;
                    updateChatSearchActiveSelection();
                }
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (chatSearchSelectedIdx >= 0 && chatSearchSelectedIdx < chatSearchResults.length) {
                    const cards = searchListEl ? searchListEl.querySelectorAll('.agy-search-card') : [];
                    activateSearchResult(chatSearchResults[chatSearchSelectedIdx], cards[chatSearchSelectedIdx]);
                } else {
                    void executeChatSearchNow();
                }
            }
        });
    }
    if (searchClearBtn) {
        searchClearBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (searchInputEl) {
                searchInputEl.value = '';
                searchInputEl.focus();
            }
            void executeChatSearchNow();
        });
    }
    [searchTabAll, searchTabProj, searchTabCur].forEach((btn) => {
        if (!btn) return;
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const sc = btn.getAttribute('data-scope');
            if ((sc === 'current' || sc === 'project') && !getActiveConversationId()) return;
            chatSearchScope = (sc === 'current' || sc === 'project') ? sc : 'all';
            syncChatSearchFilterUi();
            void executeChatSearchNow();
        });
    });
    searchIdeChips.forEach((chip) => {
        chip.addEventListener('click', (e) => {
            e.stopPropagation();
            if (chatSearchScope === 'current') return;
            const ide = chip.getAttribute('data-ide');
            if (!ide) return;
            if (chatSearchSources.has(ide)) {
                if (chatSearchSources.size > 1) chatSearchSources.delete(ide);
            } else {
                chatSearchSources.add(ide);
            }
            syncChatSearchFilterUi();
            void executeChatSearchNow();
        });
    });
    [searchRoleAll, searchRoleUser, searchRoleAgent].forEach((btn) => {
        if (!btn) return;
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            chatSearchRole = btn.getAttribute('data-role') || 'all';
            syncChatSearchFilterUi();
            void executeChatSearchNow();
        });
    });
    if (searchSubChk) {
        searchSubChk.addEventListener('change', () => {
            chatSearchSubagents = !!searchSubChk.checked;
            void executeChatSearchNow();
        });
    }

    const onChatSearchGlobalKeydown = (e) => {
        if (window.self !== window.top) return;
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && (e.code === 'KeyF' || String(e.key || '').toLowerCase() === 'f')) {
            e.preventDefault();
            e.stopPropagation();
            if (searchBackdrop.classList.contains('open')) {
                closeChatSearchModal();
            } else {
                openChatSearchModal();
            }
            return;
        }
        if (e.key === 'Escape' && searchBackdrop.classList.contains('open')) {
            e.preventDefault();
            e.stopPropagation();
            closeChatSearchModal();
        }
    };
    document.addEventListener('keydown', onChatSearchGlobalKeydown, true);

    // Expose clean API for topbar-ui.js
    window.__agy_toolkit_api = {
        getSettings: getToolkitSettings,
        saveSettings: (patch) => {
            const next = saveToolkitSettings(patch);
            applyToolkitSettingsUiSideEffects(next);
            if (next.contextEnabled) pollContextUsage(0);
            if (next.quotaEnabled !== false && patch && patch.quotaEnabled === true) void pollQuotaUsage(false);
            return next;
        },
        syncFromServerStatus: (statusData) => {
            if (!statusData || typeof statusData !== 'object') return;
            const supportsToolkitEndpoints = Object.prototype.hasOwnProperty.call(statusData, 'toolkitSettings');
            if (typeof statusData.quotaAvailable === 'boolean') {
                const changedAvail = window.__agy_quota_available !== statusData.quotaAvailable;
                window.__agy_quota_available = statusData.quotaAvailable;
                if (changedAvail) {
                    renderQuotaPill();
                    renderQuotaPopover();
                    if (typeof window.__agy_render_toolkit_controls === 'function') {
                        try { window.__agy_render_toolkit_controls(); } catch (e) {}
                    }
                }
            }
            if (!supportsToolkitEndpoints) return;
            if (!settingsHydratedFromServer) {
                reconcileToolkitSettingsFromServer(statusData.toolkitSettings, !!statusData.toolkitSettings);
            } else {
                try {
                    if (typeof localStorage !== 'undefined' && localStorage.getItem(AGY_TOOLKIT_PENDING_SYNC_KEY) === '1') {
                        pushToolkitSettingsToServer(getToolkitSettings());
                    }
                } catch (e) {}
            }
            if (!bookmarksHydratedFromServer) {
                void hydrateToolkitStateFromServer();
            } else {
                try {
                    if (typeof localStorage !== 'undefined' && localStorage.getItem(AGY_BOOKMARKS_PENDING_SYNC_KEY) === '1') {
                        pushBookmarksStoreToServer(loadAllBookmarksStore());
                    }
                } catch (e) {}
            }
        },
        refreshI18n: () => {
            renderBtwTopbarPill();
            renderContextMiniBar();
            renderContextPopover();
            renderQuotaPill();
            renderQuotaPopover();
            syncPromptNavigator(true, false);
            applyChatSearchI18n();
            if (ctxToast.classList.contains('visible') && lastContextData) {
                maybeTriggerThresholdToast(lastContextData);
            }
            if (starToast.classList.contains('visible') && !starToastShowingThanks) {
                renderStarToast();
            }
            if (whatsNewToast.classList.contains('visible')) {
                renderWhatsNewToast();
            }
            const wnLblEl = document.getElementById('update-whatsnew-lbl');
            if (wnLblEl) wnLblEl.textContent = wnText('btn');
        },
        openWhatsNew: showWhatsNewNow,
        getWhatsNewLabel: () => wnText('btn'),
        openContextPopover: openContextPopoverNearMiniBar,
        openSmartCompact: openSmartCompactPopover,
        openChronicle: openChroniclePopover,
        toggleBtwBranch: toggleBtwBranch,
        setBtwBranch: setSelectedBtwBranch,
        openLangPopover: openLangPopover,
        closeLangPopover: () => {
            if (ctxLangMode) {
                ctxLangMode = false;
                ctxPopover.classList.remove('open', 'is-lang-menu');
                syncNativePortalOverlay();
            }
        },
        toggleBookmarksPopover: toggleBookmarksPopover,
        openChatSearch: openChatSearchModal,
        closePopovers: () => {
            ctxLangMode = false;
            ctxChronicleMode = false;
            ctxPopover.classList.remove('open', 'is-lang-menu');
            closeQuotaPopover();
            closePromptDrawer();
            closeChatSearchModal();
            commitInlinePopover(false);
            if (!starToastShowingThanks) {
                starToast.classList.remove('visible');
            }
            whatsNewToast.classList.remove('visible');
        },
        exportChat: exportActiveChatMarkdown,
        openUpgradePlan: triggerUpgradePlanAction,
        pollContextNow: pollContextUsage,
        getLastContextData: () => lastContextData
    };

    applyToolkitLayoutCss();
    syncUpgradeBannerVisibility();
    renderContextMiniBar();
    pollContextUsage(180);
    renderQuotaPill();
    syncProjectMemoryTopbarVisibility();
    setTimeout(() => { syncProjectMemoryTopbarVisibility(); void loadChronicleData(true); }, 1800);
    // Quiet 15s background telemetry check (disposed cleanly on hot-reload!)
    const chrBgPollTimer = setInterval(() => {
        if (!document.hidden && getToolkitSettings().projectMemoryEnabled === true && !ctxChronicleMode && !ctxChrWatcherPollTimer) {
            void loadChronicleData(true);
        }
    }, 15000);
    const quotaBootTimer = setTimeout(() => {
        if (getToolkitSettings().quotaEnabled !== false) {
            void pollQuotaUsage(false);
        }
    }, 900);
    const onQuotaDocClick = (e) => {
        if (e && e.target && e.target.closest && e.target.closest('button[data-testid="model-selector-trigger"], [role="option"], [role="menuitem"], [role="listbox"]')) {
            if (quotaModelSwitchTimer) clearTimeout(quotaModelSwitchTimer);
            quotaModelSwitchTimer = setTimeout(() => {
                quotaModelSwitchTimer = null;
                renderQuotaPill();
                renderQuotaPopover();
            }, 150);
        }
    };
    const onQuotaComposerKeydown = (e) => {
        if (e && e.key === 'Escape' && whatsNewToast.classList.contains('visible')) {
            whatsNewToast.classList.remove('visible');
            syncNativePortalOverlay();
            return;
        }
        if (e && e.key === 'Escape' && quotaPopover.classList.contains('open')) {
            closeQuotaPopover();
            return;
        }
        if (e && e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target && e.target.closest && e.target.closest('[contenteditable="true"], textarea')) {
            if (getToolkitSettings().quotaEnabled !== false) {
                scheduleQuotaDebounceRefresh(QUOTA_DEBOUNCE_MS);
            }
        }
    };
    document.addEventListener('click', onQuotaDocClick, true);
    document.addEventListener('keydown', onQuotaComposerKeydown, true);
    syncPromptNavigator(false, false);
    scheduleWhatsNewToast(12000);
    scheduleStarPrompt(45000);

    // Hydrate persisted toolkit settings & bookmarks from AntiGravity's own Electron nativeStorage first,
    // plus local control server (with cold-boot backoff retries)
    hydrateFromNativeStorage();
    void hydrateToolkitStateFromServer();
    [500, 1600, 3800, 7500].forEach((delayMs) => {
        const tid = setTimeout(() => {
            if (!settingsHydratedFromServer || !bookmarksHydratedFromServer) {
                void hydrateToolkitStateFromServer();
            }
        }, delayMs);
        hydrationRetryTimers.push(tid);
    });

    // Instant SPA route-change hooks so switching chats NEVER flashes previous chat's token %
    const origPushState = history.pushState;
    const origReplaceState = history.replaceState;
    const wrappedPushState = function() {
        const r = origPushState.apply(this, arguments);
        setTimeout(handleConversationRouteChange, 0);
        return r;
    };
    const wrappedReplaceState = function() {
        const r = origReplaceState.apply(this, arguments);
        setTimeout(handleConversationRouteChange, 0);
        return r;
    };
    try {
        history.pushState = wrappedPushState;
        history.replaceState = wrappedReplaceState;
    } catch (e) {}
    window.addEventListener('popstate', handleConversationRouteChange);

    // Auto-sync Electron's native WebContentsView portal z-order whenever any Toolkit popup toggles open/closed
    let portalClassMo = null;
    try {
        portalClassMo = new MutationObserver(syncNativePortalOverlay);
        [ctxPopover, quotaPopover, bmPopover, searchBackdrop, ctxToast, starToast, bmInlinePop].forEach((el) => {
            if (el) portalClassMo.observe(el, { attributes: true, attributeFilter: ['class'] });
        });
    } catch (e) {}

    // Pre-warm Main-World portal overlay bridge (for live hot-reloaded preloads),
    // auto-release any stale overlay state on boot, & subscribe to z-order changes
    ensureNativePortalBridge().then(() => {
        if (!isAnyAgyPopupOpen()) {
            agyPortalOverlayActive = false;
            invokeNativePortalOverlay(false);
        }
    });
    let unsubWcvZOrder = null;
    if (typeof window.__antigravity_on_wcv_zorder === 'function') {
        let lastReassertTs = 0;
        let reassertBurst = 0;
        try {
            unsubWcvZOrder = window.__antigravity_on_wcv_zorder((st) => {
                if (agyPortalOverlayActive && isAnyAgyPopupOpen() && st && st.zOrder === 1) {
                    const now = Date.now();
                    if (now - lastReassertTs > 1000) {
                        lastReassertTs = now;
                        reassertBurst = 0;
                    }
                    if (++reassertBurst <= 6) {
                        invokeNativePortalOverlay(true);
                    }
                }
            });
        } catch (e) {}
    }

    const routeWatchTimer = setInterval(() => {
        if (document.hidden) return;
        handleConversationRouteChange();
        syncQuotaOnModelLabelChange();
        renderBtwTopbarPill();
    }, 350);
    let ctxPollTick = 0;
    const ctxPollTimer = setInterval(() => {
        pollContextUsage(0);
        if ((++ctxPollTick % 2) === 0) void pollSideChatsForParent(false);
    }, 4000);
    void pollSideChatsForParent(true);
    const quotaPollTimer = setInterval(() => {
        if (!document.hidden && getToolkitSettings().quotaEnabled !== false) {
            void pollQuotaUsage(false);
        }
    }, QUOTA_UI_POLL_MS);
    const quotaTickTimer = setInterval(() => {
        if (!document.hidden && getToolkitSettings().quotaEnabled !== false) {
            renderQuotaPill();
            if (quotaPopover.classList.contains('open')) renderQuotaPopover();
        }
    }, 60000);
    const navSyncTimer = setInterval(() => {
        if (document.hidden) return;
        syncPromptNavigator(false, false);
        if ((lastQuotaData && lastQuotaData.available && Array.isArray(lastQuotaData.groups) && lastQuotaData.groups.length > 0) || isQuotaLoading) {
            ensureQuotaPillMounted();
        }
        if (agyPortalOverlayActive && !isAnyAgyPopupOpen()) {
            syncNativePortalOverlay();
        }
    }, 2500);

    if (typeof window.__ag_register_disposer === 'function') {
        window.__ag_register_disposer(() => {
            clearInterval(routeWatchTimer);
            clearInterval(ctxPollTimer);
            clearInterval(navSyncTimer);
            clearInterval(quotaPollTimer);
            clearInterval(quotaTickTimer);
            clearTimeout(quotaBootTimer);
            if (quotaModelSwitchTimer) clearTimeout(quotaModelSwitchTimer);
            disconnectQuotaModelLabelObserver();
            if (quotaDebounceTimer) clearTimeout(quotaDebounceTimer);
            hydrationRetryTimers.forEach((tid) => clearTimeout(tid));
            hydrationRetryTimers.length = 0;
            cancelStarPromptTimers();
            if (__agyBookmarksPushTimer) {
                clearTimeout(__agyBookmarksPushTimer);
                __agyBookmarksPushTimer = null;
            }
            if (portalReassertTimer) clearTimeout(portalReassertTimer);
            if (typeof unsubWcvZOrder === 'function') {
                try { unsubWcvZOrder(); } catch (e) {}
            }
            if (portalClassMo) {
                try { portalClassMo.disconnect(); } catch (e) {}
            }
            if (agyPortalOverlayActive) {
                agyPortalOverlayActive = false;
                invokeNativePortalOverlay(false);
            }
            if (hoverHideTimer) clearTimeout(hoverHideTimer);
            if (overlayRafId) cancelAnimationFrame(overlayRafId);
            for (const vp of attachedViewportsSet) {
                try { vp.removeEventListener('scroll', onChatScrollSync); } catch (e) {}
            }
            attachedViewportsSet.clear();
            if (attachedViewport) {
                try { attachedViewport.removeEventListener('scroll', onChatScrollSync); } catch (e) {}
            }
            if (vpResizeObserver) {
                try { vpResizeObserver.disconnect(); } catch (e) {}
            }
            try { document.removeEventListener('scroll', onDocumentScrollCapture, true); } catch (e) {}
            try { document.removeEventListener('agy-native-storage-loaded-v3', onNativeStorageBridgeLoaded); } catch (e) {}
            try { document.removeEventListener('pointermove', onChatPointerMove); } catch (e) {}
            try { window.removeEventListener('resize', scheduleOverlayUpdate); } catch (e) {}
            try { window.removeEventListener('popstate', handleConversationRouteChange); } catch (e) {}
            try {
                if (history.pushState === wrappedPushState) history.pushState = origPushState;
                if (history.replaceState === wrappedReplaceState) history.replaceState = origReplaceState;
            } catch (e) {}
            try { document.removeEventListener('pointerdown', onOutsideClick, true); } catch (e) {}
            try { document.removeEventListener('focusin', onBtwPaneFocusCapture, true); } catch (e) {}
            try { document.removeEventListener('pointerdown', onBtwPaneFocusCapture, true); } catch (e) {}
            try { document.removeEventListener('pointerdown', onStarUserActivity, true); } catch (e) {}
            try { document.removeEventListener('keydown', onStarUserActivity, true); } catch (e) {}
            try { document.removeEventListener('keydown', onChatSearchGlobalKeydown, true); } catch (e) {}
            try { document.removeEventListener('click', onQuotaDocClick, true); } catch (e) {}
            try { document.removeEventListener('keydown', onQuotaComposerKeydown, true); } catch (e) {}
            if (chatSearchDebounceTimer) clearTimeout(chatSearchDebounceTimer);
            if (chrBgPollTimer) clearInterval(chrBgPollTimer);
            if (ctxChrWatcherPollTimer) { clearTimeout(ctxChrWatcherPollTimer); ctxChrWatcherPollTimer = null; }
            if (ctxChrPulseTimer) { clearTimeout(ctxChrPulseTimer); ctxChrPulseTimer = null; }
            stopHistorySyncPoll();
            stopSmartLoadTicker();
            if (upgradeScanTimer) clearTimeout(upgradeScanTimer);
            if (upgradeBannerMo) { try { upgradeBannerMo.disconnect(); } catch (e) {} }
            try { featStyle.remove(); } catch (e) {}
            const lay = document.getElementById('agy-toolkit-layout-style');
            if (lay) try { lay.remove(); } catch (e) {}
            try { ctxPopover.remove(); } catch (e) {}
            try { quotaPopover.remove(); } catch (e) {}
            removeQuotaPillEl();
            try { ctxToast.remove(); } catch (e) {}
            try { starToast.remove(); } catch (e) {}
            try { bmPopover.remove(); } catch (e) {}
            try { bmStage.remove(); } catch (e) {}
            try { bmStageSide.remove(); } catch (e) {}
            try { bmInlinePop.remove(); } catch (e) {}
            try { searchBackdrop.remove(); } catch (e) {}
        });
    }
}
