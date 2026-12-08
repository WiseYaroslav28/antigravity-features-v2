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
    decisionRerankEnabled: false,
    starPromptDone: false,
    firstSeenAt: 0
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
    merged.decisionRerankEnabled = merged.decisionRerankEnabled === true;
    merged.starPromptDone = merged.starPromptDone === true;
    merged.firstSeenAt = Number.isFinite(fsa) && fsa > 0 ? Math.floor(fsa) : 0;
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

function getActiveModelLabelFromDom() {
    try {
        if (typeof document === 'undefined') return '';
        const btn = document.querySelector('button[data-testid="model-selector-trigger"]');
        if (!btn) return '';
        return String(btn.innerText || btn.textContent || '').replace(/\s+/g, ' ').trim();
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

function compute5hTimerInfo(bucket, nowMs = Date.now()) {
    if (isQuotaResetUnstarted(bucket)) {
        return { unstarted: true, remainingMs: AGY_QUOTA_FIVE_HOURS_MS, ratio: 1, label: '5:00', resetMs: 0 };
    }
    const resetMs = Date.parse(bucket.reset_time);
    const remMs = Math.max(0, Math.min(AGY_QUOTA_FIVE_HOURS_MS, resetMs - nowMs));
    const ratio = Math.max(0, Math.min(1, remMs / AGY_QUOTA_FIVE_HOURS_MS));
    const totalMins = Math.ceil(remMs / 60000);
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return {
        unstarted: false,
        remainingMs: remMs,
        ratio,
        label: `${h}:${String(m).padStart(2, '0')}`,
        resetMs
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

function getActiveConversationId() {
    try {
        const href = String(window.location.pathname || '') + ' ' + String(window.location.href || '');
        const m = href.match(/\/c\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/i);
        return m ? m[1] : null;
    } catch (e) {
        return null;
    }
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
        const viewport = document.querySelector('[data-testid="autoscroll-viewport"]');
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
    ['agy-toolkit-features-style', 'agy-toolkit-layout-style', 'agy-ctx-popover', 'agy-ctx-alert-toast', 'agy-star-toast', 'agy-prompt-nav', 'agy-bm-popover', 'agy-bm-stage', 'agy-bm-inline-popover', 'agy-search-backdrop', 'agy-search-modal', 'agy-quota-popover', 'agy-model-quota-wrap'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.remove();
    });

    const featStyle = document.createElement('style');
    featStyle.id = 'agy-toolkit-features-style';
    featStyle.textContent = `
        /* Context Miniature Bar right before Language Switcher */
        .agy-ctx-mini-bar {
            display: none;
            align-items: center;
            gap: 5px;
            height: 28px;
            box-sizing: border-box;
            padding: 0 8px;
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
            width: 34px;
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
        .agy-sc-tag.rule, .agy-sc-tag.decision { color: #c084fc; background: rgba(192,132,252,0.12); border-color: rgba(192,132,252,0.24); }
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
        .agy-sc-input:focus, .agy-sc-ta:focus { outline: 1.5px solid #818cf8; outline-offset: 0; border-color: #818cf8; }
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
        .agy-sc-add-trigger:hover { border-color: #818cf8; color: var(--foreground, #f1f3f8); background: rgba(129,140,248,0.06); }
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
        .agy-sc-btn.primary { background: #4f46e5; border-color: transparent; color: #ffffff; padding: 7px 14px; }
        .agy-sc-btn.primary:hover:not(:disabled) { background: #4338ca; }
        .agy-sc-btn.sm { padding: 4px 9px; font-size: 11px; border-radius: 7px; }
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
        .agy-chr-topbar-btn.rec-sync .cm-nib { stroke: #fbbf24; animation: agyChrPulse 1s ease-in-out infinite; }
        .agy-chr-topbar-btn.rec-sync .cm-nib-dot { fill: #fbbf24; }
        @keyframes agyChrPulse {
            0%, 100% { opacity: 0.45; }
            50% { opacity: 1; }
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
            z-index: 45;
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
            z-index: 58;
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
            height: 24px;
            line-height: 1;
            box-sizing: border-box;
            padding: 0 6px;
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
        .agy-quota-5h {
            display: flex;
            flex-direction: column;
            justify-content: center;
            gap: 3px;
            width: 30px;
        }
        .agy-quota-5h-track {
            width: 100%;
            height: 4px;
            border-radius: 9999px;
            background: rgba(128, 128, 128, 0.24);
            overflow: hidden;
        }
        .agy-quota-5h-fill {
            height: 100%;
            border-radius: 9999px;
            transition: width 0.28s ease, background-color 0.28s ease;
        }
        .agy-quota-5h-time-track {
            width: 100%;
            height: 2px;
            border-radius: 9999px;
            background: rgba(128, 128, 128, 0.16);
            overflow: hidden;
        }
        .agy-quota-5h-time-fill {
            height: 100%;
            border-radius: 9999px;
            background: rgba(96, 165, 250, 0.78);
            transition: width 0.28s ease;
        }
        .agy-quota-7d {
            display: inline-flex;
            align-items: center;
            gap: 4px;
        }
        .agy-quota-ring {
            width: 16px;
            height: 16px;
            transform: rotate(-90deg);
            flex-shrink: 0;
        }
        .agy-quota-7d-pct {
            font-size: 10.5px;
            font-weight: 600;
            font-variant-numeric: tabular-nums;
            line-height: 1;
            color: var(--foreground, #e8eaed);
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
    `;
    document.head.appendChild(featStyle);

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

    // React-safe On-Message Bookmark Overlay Stage & Inline Note Popover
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

        miniEl.title = `${tk('ctxTitle')}: ${pct}% (${formatCompactTokens(lastContextData.contextUsed)} / ${formatCompactTokens(lastContextData.contextLimit)})`;
        miniEl.classList.add('visible');
        if (typeof window.__agy_sync_topbar === 'function') {
            window.__agy_sync_topbar();
        }
    }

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
    const lastQuotaCtxUsedByConv = new Map();

    function findQuotaBuckets(group) {
        const buckets = (group && Array.isArray(group.buckets)) ? group.buckets : [];
        const b5h = buckets.find((b) => b && (b.window === '5h' || /5\s*-?h|five/i.test(String(b.id || b.name || '')))) || null;
        const b7d = buckets.find((b) => b && (b.window === 'weekly' || /week|7d/i.test(String(b.id || b.name || '')))) || null;
        return { b5h, b7d };
    }

    function removeQuotaPillEl() {
        const el = document.getElementById('agy-model-quota-wrap');
        if (el) el.remove();
    }

    function closeQuotaPopover() {
        quotaPopover.classList.remove('open');
        const wrap = document.getElementById('agy-model-quota-wrap');
        if (wrap) wrap.setAttribute('aria-expanded', 'false');
    }

    function positionQuotaPopover(anchorEl) {
        const anchor = anchorEl || document.getElementById('agy-model-quota-wrap');
        if (!anchor) return;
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

    function ensureQuotaPillMounted() {
        const cfg = getToolkitSettings();
        if (cfg.quotaEnabled === false || window.__agy_quota_available === false) {
            removeQuotaPillEl();
            return null;
        }
        const trigger = document.querySelector('button[data-testid="model-selector-trigger"]');
        if (!trigger || !trigger.parentElement) return null;

        let wrap = document.getElementById('agy-model-quota-wrap');
        if (!wrap) {
            wrap = document.createElement('button');
            wrap.type = 'button';
            wrap.id = 'agy-model-quota-wrap';
            wrap.className = 'agy-model-quota-wrap';
            wrap.setAttribute('aria-expanded', quotaPopover.classList.contains('open') ? 'true' : 'false');
            wrap.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                openQuotaPopover(wrap);
            });
        }
        // Mount inside the nearest horizontal flex row so the pill ALWAYS sits RIGHT NEXT TO
        // the model selector on a single line (never stacked below it inside a block wrapper!).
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
        const wrap = ensureQuotaPillMounted();
        if (!wrap) return;

        wrap.classList.toggle('is-loading', isQuotaLoading);
        wrap.setAttribute('aria-expanded', quotaPopover.classList.contains('open') ? 'true' : 'false');

        if (!lastQuotaData || !lastQuotaData.available || !Array.isArray(lastQuotaData.groups) || lastQuotaData.groups.length === 0) {
            wrap.title = tk('quotaLoading');
            wrap.innerHTML = `<div class="agy-quota-5h"><div class="agy-quota-5h-track"><div class="agy-quota-5h-fill" style="width:45%;background:rgba(156,163,175,0.45);"></div></div><div class="agy-quota-5h-time-track"><div class="agy-quota-5h-time-fill" style="width:60%;opacity:0.4;"></div></div></div><div class="agy-quota-7d"><span class="agy-quota-7d-pct" style="opacity:0.6;">…</span></div>`;
            return;
        }

        const nowMs = Date.now();
        const activeModel = getActiveModelLabelFromDom();
        const activeGroup = selectActiveQuotaGroup(lastQuotaData.groups, activeModel);
        if (!activeGroup) {
            removeQuotaPillEl();
            return;
        }

        const { b5h, b7d } = findQuotaBuckets(activeGroup);
        const pct5h = b5h ? Math.round(b5h.remaining_fraction * 100) : null;
        const pct7d = b7d ? Math.round(b7d.remaining_fraction * 100) : null;
        const color5h = getQuotaRemainColor(pct5h !== null ? pct5h : 100);
        const color7d = getQuotaRemainColor(pct7d !== null ? pct7d : 100);
        const t5h = b5h ? compute5hTimerInfo(b5h, nowMs) : { unstarted: true, ratio: 1, label: '5:00' };
        const dashOffset = pct7d !== null ? (QUOTA_RING_CIRC * (1 - Math.max(0, Math.min(1, pct7d / 100)))) : QUOTA_RING_CIRC;

        const parts = [activeGroup.name || tk('quotaTitle')];
        if (pct5h !== null) {
            const sub5h = t5h.unstarted ? tk('quotaFull') : formatResetCountdown(b5h.reset_time, nowMs);
            parts.push(`${tk('quotaShort5h')}: ${pct5h}% (${sub5h})`);
        }
        if (pct7d !== null) {
            const sub7d = isQuotaResetUnstarted(b7d) ? tk('quotaFull') : formatResetCountdown(b7d.reset_time, nowMs);
            parts.push(`${tk('quotaShort7d')}: ${pct7d}% (${sub7d})`);
        }
        wrap.title = parts.join(' · ');
        wrap.setAttribute('aria-label', wrap.title);

        const html5h = pct5h !== null
            ? `<div class="agy-quota-5h"><div class="agy-quota-5h-track"><div class="agy-quota-5h-fill" style="width:${Math.max(pct5h > 0 ? 3 : 0, pct5h)}%;background:${color5h};"></div></div><div class="agy-quota-5h-time-track"><div class="agy-quota-5h-time-fill" style="width:${Math.round(t5h.ratio * 100)}%;"></div></div></div>`
            : '';
        const html7d = pct7d !== null
            ? `<div class="agy-quota-7d"><svg class="agy-quota-ring" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="${QUOTA_RING_RADIUS}" fill="none" stroke="rgba(128,128,128,0.25)" stroke-width="2.2"/><circle cx="8" cy="8" r="${QUOTA_RING_RADIUS}" fill="none" stroke="${color7d}" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="${QUOTA_RING_CIRC.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}"/></svg><span class="agy-quota-7d-pct">${pct7d}%</span></div>`
            : '';
        wrap.innerHTML = html5h + html7d;
    }

    function renderQuotaBucketRowHtml(bucket, label, nowMs) {
        const pct = Math.round(bucket.remaining_fraction * 100);
        const color = getQuotaRemainColor(pct);
        const unstarted = isQuotaResetUnstarted(bucket);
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
                <span class="agy-quota-row-val" style="color:${color};">${pct}%</span>
            </div>
            <div class="agy-quota-bar-track"><div class="agy-quota-bar-fill" style="width:${Math.max(pct > 0 ? 2 : 0, pct)}%;background:${color};"></div></div>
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
        const activeGroup = selectActiveQuotaGroup(lastQuotaData.groups, getActiveModelLabelFromDom());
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
        requestAnimationFrame(() => positionQuotaPopover());
    }

    function openQuotaPopover(anchorEl) {
        ctxPopover.classList.remove('open');
        closePromptDrawer();
        commitInlinePopover(false);
        if (quotaPopover.classList.contains('open')) {
            closeQuotaPopover();
            return;
        }
        quotaPopover.classList.add('open');
        const wrap = anchorEl || document.getElementById('agy-model-quota-wrap');
        if (wrap) wrap.setAttribute('aria-expanded', 'true');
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
    let ctxChrAddOpen = false;
    let ctxChrExpandedIds = new Set();
    let ctxChrProvOpen = false;
    let ctxChrAssignOpen = false;
    let ctxChrProvBusy = false;
    let ctxChrOllamaModels = [];
    let ctxChrHighlightId = '';
    const AGY_CHR_PEN_SVG = '<svg class="cm-dossier-svg" width="15.5" height="15.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M12.5 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6.5"/><line x1="8" y1="9" x2="11" y2="9"/><line x1="8" y1="13" x2="10" y2="13"/><path class="cm-nib" d="M18.375 2.625a2.121 2.121 0 1 1 3 3L12.5 14.5l-4 1 1-4Z"/></svg>';
    const AGY_CHR_FOLDER_SVG = '<svg width="11.5" height="11.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>';
    let ctxChrAddKind = 'topic';
    let ctxChrEditId = '';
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
            const candidates = Array.from(document.querySelectorAll('textarea, [contenteditable="true"][role="textbox"], [contenteditable="true"]'))
                .filter((el) => {
                    if (!el || el.closest('#agy-ctx-popover, #antigravity-topbar-controls, #agy-search-modal, #agy-bm-popover')) return false;
                    const r = el.getBoundingClientRect();
                    return r.width > 120 && r.height >= 18 && r.bottom > window.innerHeight * 0.45;
                });
            return candidates[candidates.length - 1] || null;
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

    function insertTextIntoActiveComposer(text) {
        try {
            const box = findActiveComposerEl();
            if (!box) return false;
            box.focus();
            if (box.tagName === 'TEXTAREA' || box.tagName === 'INPUT') {
                const proto = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value');
                if (proto && proto.set) proto.set.call(box, text);
                else box.value = text;
                box.dispatchEvent(new Event('input', { bubbles: true }));
                return true;
            }
            const sel = window.getSelection();
            const range = document.createRange();
            range.selectNodeContents(box);
            sel.removeAllRanges();
            sel.addRange(range);
            if (document.execCommand && document.execCommand('insertText', false, text)) {
                return true;
            }
            box.textContent = text;
            box.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
            return true;
        } catch (e) {
            return false;
        }
    }

    async function loadSmartCompactPlan(forceRefresh = false) {
        const convId = getActiveConversationId();
        if (!convId) {
            ctxSmartError = isRuLocale() ? 'Открой любой чат, чтобы разобрать его перед сжатием.' : 'Open a conversation first.';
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
                resetSmartCompactOverrides();
                renderContextPopover();
                return;
            }
        }

        ctxSmartConvId = convId;
        ctxSmartLoading = true;
        ctxSmartError = '';
        ctxSmartStatusMsg = '';
        ctxSmartMediaOpen = false;
        ctxSmartAddNoteOpen = false;
        ctxSmartModelMenuOpen = false;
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
                ? 'Умный разбор выключен — подключи бесплатный ключ Gemini во вкладке AI.'
                : 'AI thesis extraction is off — add a free Gemini key in the AI tab.';
        }
        if (err === 'no_api_key') {
            return ru
                ? 'Ключ Gemini API не добавлен — вставь бесплатный ключ во вкладке AI.'
                : 'No Gemini API key configured — add one in the AI tab.';
        }
        if (detail) {
            return ru
                ? `ИИ не ответил (${detail}) — показан базовый срез.`
                : `AI unavailable (${detail}) — showing basic fallback.`;
        }
        if (/429|rate_limit|quota/i.test(err)) {
            return ru
                ? 'Исчерпана квота выбранной модели Gemini — открой «Модели и лимиты» ниже, чтобы увидеть детали.'
                : 'Selected Gemini model quota reached — open Models & Limits below.';
        }
        if (/timeout/i.test(err)) {
            return ru
                ? 'Модель отвечала слишком долго — показан базовый срез. Нажми «Повторить» или смени модель.'
                : 'Model timed out — showing basic fallback. Click Retry or switch model.';
        }
        return ru
            ? `ИИ временно не ответил (${err || 'ошибка'}) — показан базовый срез.`
            : `AI briefly unavailable (${err || 'error'}) — showing basic fallback.`;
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
            if (m === 'keep') { keepO += o; afterEst += Number(it.keepTokens || o); keepCnt++; }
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
        hLeft.append(backBtn, mk('span', 'agy-sc-head-title', ctxSmartFullSession
            ? (ru ? 'Архив вех чата' : 'Full Chat Archive')
            : (ru ? 'Умное сжатие чата' : 'Smart Chat Compact')));

        const hRight = mk('span', 'agy-ctx-head-right');
        if (ctxSmartPlan && !ctxSmartLoading && !ctxSmartError) {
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
        closeEl.addEventListener('click', (e) => { e.stopPropagation(); ctxPopover.classList.remove('open'); syncNativePortalOverlay(); });
        hRight.append(closeEl);
        head.append(hLeft, hRight);
        ctxPopover.append(head);

        // Loading state
        if (ctxSmartLoading) {
            const intro = mk('p', 'agy-sc-intro', ru
                ? 'ИИ читает переписку, выделяет главные мысли и сжимает свежие файлы в короткие описания. Обычно 3–6 секунд…'
                : 'AI is reading the conversation, extracting key points, and summarizing attached media (3–6s)…');
            const bar = mk('div', 'agy-ctx-bar-lg');
            bar.style.position = 'relative';
            const fill = mk('div', 'agy-ctx-bar-lg-fill');
            fill.style.cssText = 'width:48%;background:linear-gradient(90deg,transparent,rgba(129,140,248,0.85),transparent);animation:agy-ctx-shimmer 0.9s linear infinite;';
            bar.append(fill);
            ctxPopover.append(intro, bar);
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

        // 2. Calm self-explaining subtitle (OR honest single fallback banner)
        if (ctxSmartPlan.usedLlm) {
            const subTxt = ctxSmartPlan.headline ? `${ctxSmartPlan.headline} ` : '';
            const guide = ru
                ? 'Соберёт правила для /compact — штатное сжатие сохранит всё отмеченное и выкинет лишнее.'
                : 'Builds rules for /compact — native compaction keeps what you check and drops the rest.';
            ctxPopover.append(mk('p', 'agy-sc-intro', subTxt + guide));
        } else {
            const banner = mk('div', 'agy-sc-banner');
            banner.append(mk('span', '', formatFallbackReason(ctxSmartPlan, ru)));
            const retry = mk('button', 'agy-sc-btn sm', ru ? 'Повторить' : 'Retry');
            retry.type = 'button';
            retry.addEventListener('click', (e) => { e.stopPropagation(); void loadSmartCompactPlan(true); });
            banner.append(retry);
            ctxPopover.append(banner);
        }

        // 2b. Clean calm model bar + cache badge + explicit Refresh (full request logs live inside drawer)
        const mLabel = ctxSmartPlan.usedLlm
            ? (ctxSmartPlan.modelLabel || ctxSmartPlan.modelUsed || 'Gemini')
            : (ru ? 'Базовый срез (офлайн)' : 'Offline fallback');
        const isCached = Boolean(ctxSmartPlan.usedLlm && ctxSmartPlan.cached && !ctxSmartPlan.mediaAutoEnriched);
        const telRow = mk('div', 'agy-sc-telemetry-row');
        const telBar = mk('button', 'agy-sc-telemetry-bar');
        telBar.type = 'button';
        const telLeft = mk('span', '');
        telLeft.style.cssText = 'min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:inline-flex;align-items:center;';
        telLeft.append(document.createTextNode(`⚡ ${mLabel}`));
        if (isCached) {
            const cTag = mk('span', 'agy-sc-cache-tag', ru ? 'из кэша' : 'cached');
            cTag.title = ru ? 'Чат не менялся с прошлого разбора — повторный анализ не понадобился' : 'Chat unchanged since last run — served from cache';
            telLeft.append(cTag);
        }
        const telRight = mk('span', '', ctxSmartUsageOpen ? (ru ? 'Модели ⌃' : 'Models ⌃') : (ru ? 'Модели и лимиты ⌄' : 'Models & limits ⌄'));
        telRight.style.flexShrink = '0';
        telBar.append(telLeft, telRight);
        telBar.addEventListener('click', (e) => {
            e.stopPropagation();
            ctxSmartUsageOpen = !ctxSmartUsageOpen;
            if (!ctxSmartUsageOpen) ctxSmartModelMenuOpen = false;
            renderSmartCompactInsidePopover();
            if (ctxSmartUsageOpen) void refreshCrossmemUsage();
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

        if (ctxSmartUsageOpen) {
            const dr = mk('div', 'agy-sc-usage-drawer');
            dr.addEventListener('wheel', (e) => { e.stopPropagation(); }, { passive: true });
            const curModel = String(ctxSmartUsage?.configuredModel || ctxSmartPlan.configuredModel || 'auto');
            const modelOpts = ru
                ? [
                    ['auto', 'Авто-каскад (рекомендуется)', '3.5 Lite → 3.1 Lite → Gemma 4 · 29.8k запросов/день'],
                    ['gemini-3.5-flash-lite', 'Gemini 3.5 Flash Lite', '500/д · 250K TPM · быстрая (~2–4с) · фото + текст'],
                    ['gemini-3.1-flash-lite', 'Gemini 3.1 Flash Lite', '500/д · 250K TPM · резервная быстрая · фото + текст'],
                    ['gemma-4-31b-it', 'Gemma 4 31B [MINIMAL]', '14 400/д · 16K TPM · огромный лимит · чуть медленнее'],
                    ['gemma-4-26b-a4b-it', 'Gemma 4 26B A4B', '14 400/д · 16K TPM · быстрая MoE-модель'],
                ]
                : [
                    ['auto', 'Auto cascade (recommended)', '3.5 Lite → 3.1 Lite → Gemma 4 · 29.8k req/day'],
                    ['gemini-3.5-flash-lite', 'Gemini 3.5 Flash Lite', '500/d · 250K TPM · fast (~2-4s) · vision + text'],
                    ['gemini-3.1-flash-lite', 'Gemini 3.1 Flash Lite', '500/d · 250K TPM · fast backup · vision + text'],
                    ['gemma-4-31b-it', 'Gemma 4 31B [MINIMAL]', '14,400/d · 16K TPM · huge quota · slower'],
                    ['gemma-4-26b-a4b-it', 'Gemma 4 26B A4B', '14,400/d · 16K TPM · MoE text model'],
                ];
            const activeOpt = modelOpts.find((x) => x[0] === curModel) || modelOpts[0];

            // Custom inline DOM picker (never flickers or collapses under Electron/dictation focus!)
            const mRow = mk('div', 'agy-sc-model-row');
            mRow.append(mk('span', 'agy-sc-lbl', ru ? 'Модель:' : 'Model:'));
            const selBtn = mk('button', 'agy-sc-model-sel' + (ctxSmartModelMenuOpen ? ' open' : ''));
            selBtn.type = 'button';
            selBtn.append(mk('span', '', activeOpt[1]), mk('span', '', ctxSmartModelMenuOpen ? '⌃' : '⌄'));
            selBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxSmartModelMenuOpen = !ctxSmartModelMenuOpen;
                renderSmartCompactInsidePopover();
            });
            const reRunBtn = mk('button', 'agy-sc-btn sm', ru ? 'Пересобрать' : 'Re-run');
            reRunBtn.type = 'button';
            reRunBtn.addEventListener('click', (e) => { e.stopPropagation(); void loadSmartCompactPlan(true); });
            mRow.append(selBtn, reRunBtn);
            dr.append(mRow);

            if (ctxSmartModelMenuOpen) {
                const mList = mk('div', 'agy-sc-model-list');
                for (const [val, title, meta] of modelOpts) {
                    const isSel = val === curModel;
                    const ob = mk('button', 'agy-sc-model-opt' + (isSel ? ' selected' : ''));
                    ob.type = 'button';
                    const left = mk('span', '');
                    left.append(document.createTextNode(title), mk('span', 'agy-sc-model-opt-meta', meta));
                    ob.append(left, mk('span', '', isSel ? '✓' : ''));
                    ob.addEventListener('click', async (e) => {
                        e.stopPropagation();
                        ctxSmartModelMenuOpen = false;
                        try {
                            const r = await fetch('http://127.0.0.1:39228/api/crossmem/set-model', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ model: val })
                            });
                            const d = await r.json();
                            if (d && d.ok && d.usageReport) ctxSmartUsage = d.usageReport;
                            else if (ctxSmartUsage) ctxSmartUsage.configuredModel = val;
                            ctxSmartStatusMsg = ru
                                ? `Модель сохранена: ${title}. Нажми «Пересобрать», если хочешь обновить тезисы ею.`
                                : `Saved model: ${title}. Click Re-run to analyze with it.`;
                        } catch (err) {}
                        renderSmartCompactInsidePopover();
                    });
                    mList.append(ob);
                }
                dr.append(mList);
            } else {
                dr.append(mk('div', 'agy-sc-scope-hint', ru
                    ? 'Можно выбрать любую модель — клик сразу сохраняет выбор. Авто-каскад сам переключится дальше при лимите.'
                    : 'Pick any model — saved immediately. Auto cascade steps down automatically if a model hits its daily cap.'));
            }

            const ur = ctxSmartUsage;
            if (ur && Array.isArray(ur.models)) {
                const cap = mk('div', 'agy-sc-lbl', ru
                    ? `Лимиты за сутки (ключей: ${ur.keyCount || 0} · сброс через ${ur.resetInLabel || '—'} PT · всего запросов: ${ur.totalRequestsToday || 0}):`
                    : `Daily limits (${ur.keyCount || 0} keys · resets in ${ur.resetInLabel || '—'} PT · total today: ${ur.totalRequestsToday || 0}):`);
                dr.append(cap);
                const qg = mk('div', 'agy-sc-qgrid');
                for (const m of ur.models) {
                    const ratio = m.rpdLimit > 0 ? Math.min(100, Math.round((m.usedToday / m.rpdLimit) * 100)) : 0;
                    const row = mk('div', 'agy-sc-qrow');
                    const nameS = mk('span', '', `${m.label}${m.exhausted ? (ru ? ' (исчерпан)' : ' (full)') : ''}`);
                    nameS.style.cssText = 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
                    const barW = mk('div', 'agy-sc-qbar');
                    const fill = mk('div', 'agy-sc-qfill' + (ratio >= 95 ? ' full' : (ratio >= 70 ? ' warn' : '')));
                    fill.style.width = ratio + '%';
                    barW.append(fill);
                    const cnt = mk('span', '', `${m.usedToday}/${m.rpdLimit >= 1000 ? (m.rpdLimit / 1000).toFixed(m.rpdLimit % 1000 === 0 ? 0 : 1) + 'k' : m.rpdLimit}`);
                    cnt.style.cssText = 'min-width:58px;text-align:right;font-variant-numeric:tabular-nums;';
                    row.append(nameS, barW, cnt);
                    qg.append(row);
                }
                dr.append(qg);

                if (Array.isArray(ur.recentCalls) && ur.recentCalls.length) {
                    const logBox = mk('div', 'agy-sc-log-list');
                    logBox.append(mk('span', 'agy-sc-lbl', ru ? 'Последние запросы:' : 'Recent calls:'));
                    for (const c of ur.recentCalls.slice(0, 6)) {
                        const dt = new Date(c.ts || Date.now());
                        const tm = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}:${String(dt.getSeconds()).padStart(2, '0')}`;
                        const li = mk('div', 'agy-sc-log-item');
                        const left = mk('span', '', `${tm} ${c.model} · ${c.task}`);
                        left.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
                        const right = mk('span', '', c.ok ? `✓ ${formatCompactTokens(c.tokens)} tok · ${(c.ms / 1000).toFixed(1)}s` : `✕ ${c.status || c.error || 'err'}`);
                        right.style.color = c.ok ? '#34d399' : '#f87171';
                        right.style.flexShrink = '0';
                        li.append(left, right);
                        logBox.append(li);
                    }
                    dr.append(logBox);
                }
            } else {
                dr.append(mk('div', 'agy-sc-preview', ru ? 'Загружаю статистику запросов…' : 'Loading usage…'));
            }
            ctxPopover.append(dr);
        }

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
        chrLink.innerHTML = AGY_CHR_PEN_SVG + '<span>' + (ru ? 'Летописец →' : 'Chronicle →') + '</span>';
        chrLink.type = 'button';
        chrLink.title = ru
            ? 'Открыть долгосрочные карточки памяти (1-й план / 2-й план / Архив)'
            : 'Open persistent 3-plane Chronicle memory cards';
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
            metaRight.append(mk('span', '', `~${formatCompactTokens(t.origTokens || 0)}`));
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

        const btnMcpAnchor = mk('button', 'agy-sc-btn sm', ru ? 'MCP-якорь' : 'MCP relay');
        btnMcpAnchor.type = 'button';
        btnMcpAnchor.title = ru
            ? 'Короткий 6-строчный якорь для нового чата с подключённым CrossMem MCP (агент сам подтянет свежую летопись)'
            : 'Compact 6-line relay prompt for a new chat with CrossMem MCP connected';
        btnMcpAnchor.addEventListener('click', async (e) => {
            e.stopPropagation();
            btnMcpAnchor.disabled = true;
            try {
                const c = await ensureCompiled();
                await saveHandoffSilently(c);
                const relay = c.mcpRelayPrompt || c.handoffMarkdown || '';
                try { await navigator.clipboard.writeText(relay); } catch (err) {}
                ctxSmartStatusMsg = ru
                    ? `MCP-якорь скопирован (${relay.length} симв.) — вставь в новый чат с CrossMem.`
                    : `MCP relay copied (${relay.length} chars) — paste into a new chat.`;
            } finally { btnMcpAnchor.disabled = false; renderSmartCompactInsidePopover(); }
        });

        const btnNewChat = mk('button', 'agy-sc-btn' + (ctxSmartFullSession ? ' primary' : ''), ru ? 'В новый чат' : 'To new chat');
        btnNewChat.type = 'button';
        btnNewChat.title = ru ? 'Скопирует чистый конспект текущей задачи (без старых скриншотов) и обновит карточку итога в Летописце' : 'Copies concise task handoff and updates Chronicle handoff card';
        btnNewChat.addEventListener('click', async (e) => {
            e.stopPropagation();
            btnNewChat.disabled = true;
            try {
                await autoEnrichKeptPendingMedia();
                const c = await ensureCompiled();
                const md = c.handoffMarkdown || '';
                try { await navigator.clipboard.writeText(md); } catch (err) {}
                await saveHandoffSilently(c);
                const kb = (md.length / 1024).toFixed(1);
                ctxSmartStatusMsg = ru
                    ? `Конспект скопирован (~${kb} КБ) и обновлён в памяти — вставь в новый чат!`
                    : `Copied (~${kb} KB) & updated in memory — paste into a new chat!`;
            } finally { btnNewChat.disabled = false; renderSmartCompactInsidePopover(); }
        });

        const commitCompactInsert = (txt, prevDraft) => {
            if (prevDraft) {
                ctxSmartSavedDraft = prevDraft;
                try { sessionStorage.setItem('agy_sc_saved_draft', prevDraft); } catch (err) {}
            }
            const inserted = insertTextIntoActiveComposer(txt);
            ctxSmartPendingCompactTxt = '';
            ctxSmartPendingDraftPreview = '';
            ctxSmartPendingDraftLen = 0;
            ctxSmartStatusMsg = inserted
                ? (prevDraft
                    ? (ru ? 'Вставил /compact (ваш черновик сохранён) — нажмите Enter.' : 'Inserted /compact (draft saved) — press Enter.')
                    : (ru ? 'Готово! Вставил в поле ввода (и скопировал) — нажми Enter.' : 'Inserted into chat input — press Enter!'))
                : (ru ? 'Скопировано! Вставь (Ctrl+V) в чат и отправь.' : 'Copied! Paste (Ctrl+V) into chat and send.');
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
                try { await navigator.clipboard.writeText(txt); } catch (err) {}
                const existing = getActiveComposerText();
                if (existing && !/^\/compact\b/i.test(existing)) {
                    ctxSmartPendingCompactTxt = txt;
                    ctxSmartPendingDraftLen = existing.length;
                    ctxSmartPendingDraftPreview = existing.length > 90 ? existing.slice(0, 90) + '…' : existing;
                    ctxSmartStatusMsg = '';
                } else {
                    commitCompactInsert(txt, '');
                }
            } finally { btnGo.disabled = false; renderSmartCompactInsidePopover(); }
        });
        fRight.append(btnMcpAnchor, btnNewChat, btnGo);
        foot.append(fLeft, fRight);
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
                try { await navigator.clipboard.writeText(ctxSmartPendingCompactTxt); } catch (err) {}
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
                    const ok = insertTextIntoActiveComposer(ctxSmartSavedDraft);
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

    function syncChronicleTopbarBadge(count, isAutoOn = false, isSyncing = false, projLabel = '', injectMode = 'on_demand') {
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
            btn.classList.toggle('rec-sync', Boolean(isSyncing));
            btn.classList.toggle('rec-on', Boolean(isAutoOn && !isSyncing));
            const ru = isRuLocale();
            const cleanLbl = !projLabel || projLabel === 'Global / No Workspace'
                ? (ru ? 'без папки проекта' : 'no workspace')
                : projLabel;
            const injRu = injectMode === 'every_turn' ? 'каждый ход (Радар)' : (injectMode === 'session_start' ? 'на старте чата' : 'по запросу (MCP)');
            const injEn = injectMode === 'every_turn' ? 'every turn (Radar)' : (injectMode === 'session_start' ? 'session start' : 'on demand (MCP)');
            const stateRu = isSyncing ? 'идёт разбор' : (isAutoOn ? 'авто-запись вкл' : 'авто-запись выкл');
            const stateEn = isSyncing ? 'syncing' : (isAutoOn ? 'recording on' : 'recording off');
            btn.title = ru
                ? `Летописец: «${cleanLbl}» (${stateRu})\nЦифра: ${n} карточ. на 1-м плане · Контекст: ${injRu}\nПеро: зелёное = запись вкл · жёлтое = разбор · серое = выкл`
                : `Chronicle: "${cleanLbl}" (${stateEn})\nNumber: ${n} cards on Plane 1 · Context: ${injEn}\nNib: green = recording · amber = syncing · muted = off`;
        }
    }

    async function loadChronicleData(silent = false) {
        if (!silent) {
            ctxChrLoading = true;
            ctxChrError = '';
            renderContextPopover();
        }
        try {
            const convId = getActiveConversationId() || '';
            ctxChrLastConvId = convId;
            const qs = `?convId=${encodeURIComponent(convId)}&projectKey=current&cb=${Date.now()}`;
            const r = await fetch('http://127.0.0.1:39228/api/crossmem/chronicle' + qs, { cache: 'no-store' });
            const d = await r.json();
            if (!r.ok || !d.ok) throw new Error(d?.error || ('HTTP ' + r.status));
            ctxChrData = d;
            const autoOn = Boolean(d.providerMode && d.providerMode !== 'off' && d.recordEnabled !== false);
            const running = Boolean(ctxChrSyncing || d.watcher?.running);
            syncChronicleTopbarBadge(d.counts?.plane1 || 0, autoOn, running, d.activeProjectLabel || '', d.injectMode || 'on_demand');
        } catch (err) {
            if (!silent) ctxChrError = String(err && err.message ? err.message : err);
        } finally {
            ctxChrLoading = false;
            if (!silent && ctxChronicleMode && ctxPopover.classList.contains('open')) {
                renderChronicleInsidePopover();
            }
        }
    }

    function renderChronicleInsidePopover() {
        const ru = isRuLocale();
        const prevScroll = ctxPopover.querySelector('.agy-sc-scroll');
        const prevTop = prevScroll ? prevScroll.scrollTop : 0;

        ctxPopover.classList.remove('is-lang-menu');
        ctxPopover.classList.add('is-smart-compact');
        positionDropdownUnderAnchor(ctxPopover, lastCtxAnchorEl, Math.min(585, window.innerWidth - 24));
        ctxPopover.replaceChildren();

        const mk = (tag, cls, txt) => {
            const n = document.createElement(tag);
            if (cls) n.className = cls;
            if (txt !== undefined) n.textContent = txt;
            return n;
        };

        const provMode = String(ctxChrData?.providerMode || 'off');
        const recEnabled = ctxChrData?.recordEnabled !== false;
        const injMode = String(ctxChrData?.injectMode || 'on_demand');
        const isAutoOn = provMode !== 'off' && recEnabled;
        const ps = ctxChrData?.providerSettings || {};
        const provLabelMap = {
            'byok-gemini': 'Gemini / Gemma 4',
            'openrouter': 'OpenRouter',
            'openai-compat': 'OpenAI API',
            'ollama': 'Ollama',
            'native-light': 'CLI',
            'off': ru ? 'Выкл' : 'Off',
        };

        // Header
        const head = mk('div', 'agy-ctx-pop-head');
        head.style.flexShrink = '0';
        const hLeft = mk('span', 'agy-ctx-head-left');
        const titleWrap = mk('span', 'agy-sc-head-title' + (isAutoOn ? ' agy-chr-topbar-btn rec-on' : ''));
        titleWrap.style.cssText = 'display:inline-flex;align-items:center;gap:6px;border:none;background:none;padding:0;';
        titleWrap.innerHTML = AGY_CHR_PEN_SVG;
        titleWrap.append(mk('span', '', ru ? 'Летописец проекта' : 'Project Chronicle'));
        hLeft.append(titleWrap);
        const provTag = mk('span', 'agy-sc-cache-tag', provLabelMap[provMode] || provMode);
        provTag.title = ctxChrData?.watcher?.lastOutcome
            ? `Watcher: ${ctxChrData.watcher.lastOutcome}`
            : (ru ? 'Текущий LLM-провайдер Летописца' : 'Active Chronicle LLM provider');
        hLeft.append(provTag);

        const hRight = mk('span', 'agy-ctx-head-right');
        const syncBtn = mk('button', 'agy-sc-btn sm', ctxChrSyncing ? (ru ? 'Собираю…' : 'Syncing…') : (ru ? '↻ Собрать' : '↻ Sync'));
        syncBtn.type = 'button';
        syncBtn.disabled = ctxChrSyncing;
        syncBtn.title = ru ? 'Обновить карточки Летописца из текущего чата (без дублей)' : 'Extract or update Chronicle cards from active chat';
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
                if (d && d.ok) {
                    ctxChrMsg = ru
                        ? `✓ Обновлено карточек: ${d.appliedCount || 0} (${d.modelLabel || provLabelMap[provMode] || 'ИИ'}).`
                        : `✓ Updated ${d.appliedCount || 0} cards (${d.modelLabel || 'AI'}).`;
                } else {
                    ctxChrMsg = (d && d.error) || 'Error';
                }
            } catch (err) {
                ctxChrMsg = String(err && err.message ? err.message : err);
            } finally {
                ctxChrSyncing = false;
                await loadChronicleData(false);
            }
        });
        const closeEl = mk('span', 'agy-ctx-pop-close', '✕');
        closeEl.addEventListener('click', (e) => {
            e.stopPropagation();
            ctxChronicleMode = false;
            ctxPopover.classList.remove('open', 'is-smart-compact');
            syncNativePortalOverlay();
        });
        hRight.append(syncBtn, closeEl);
        head.append(hLeft, hRight);
        ctxPopover.append(head);

        if (ctxChrLoading && !ctxChrData) {
            ctxPopover.append(mk('p', 'agy-sc-intro', ru ? 'Загружаю карточки Летописца…' : 'Loading Chronicle cards…'));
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

        // Independent Record / Context Injection / Provider Settings controls row
        const ctrlRow = mk('div', 'agy-chr-ctrl-row');
        const cLeft = mk('span', '');
        cLeft.style.cssText = 'display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;';

        const recBtn = mk('button', 'agy-chr-rec-btn' + (isAutoOn ? ' on' : ''),
            isAutoOn ? (ru ? '● Запись: вкл' : '● Record: on') : (ru ? '○ Запись: выкл' : '○ Record: off'));
        recBtn.type = 'button';
        recBtn.disabled = ctxChrProvBusy;
        recBtn.title = ru
            ? 'Фоновая запись новых решений и дефектов (проверка каждые 2 мин). Работает независимо от подмешивания контекста.'
            : 'Background recording of new decisions & defects (every 2m). Independent from context injection.';
        recBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (provMode === 'off') {
                ctxChrProvOpen = true;
                ctxChrMsg = ru ? 'Выберите провайдер, чтобы включить запись.' : 'Choose a provider first to enable recording.';
                renderChronicleInsidePopover();
                return;
            }
            const next = !recEnabled;
            void saveProvPatch({ recordEnabled: next }, next
                ? (ru ? '✓ Авто-запись в Летописец включена.' : '✓ Auto-recording enabled.')
                : (ru ? 'Авто-запись на паузе (можно собирать вручную кнопкой ↻).' : 'Auto-recording paused.'));
        });
        cLeft.append(recBtn);

        const injWrap = mk('label', '');
        injWrap.style.cssText = 'display:inline-flex;align-items:center;gap:4px;font-size:10.5px;opacity:0.9;';
        injWrap.append(mk('span', '', ru ? 'Контекст:' : 'Context:'));
        const injSel = mk('select', 'agy-chr-select');
        injSel.name = 'chronicle-inject-mode';
        injSel.disabled = ctxChrProvBusy;
        injSel.title = ru
            ? 'Как карточки Летописца попадают в промпт агента (управляет ~/.gemini/config/hooks.json, 0 вызовов API)'
            : 'How Chronicle cards reach the agent prompt (manages ~/.gemini/config/hooks.json, 0 API calls)';
        const injOpts = ru
            ? [
                ['on_demand', 'По запросу (MCP)', 'По умолчанию · агент сам вызывает память, 0 авто-вставок'],
                ['session_start', 'На старте чата', '1 раз в начале нового чата (SessionStart)'],
                ['every_turn', 'Каждый ход (Радар)', 'Локальный поиск FTS5 + граф перед ходом (<25 мс, 0 API)'],
            ]
            : [
                ['on_demand', 'On demand (MCP)', 'Default · agent fetches memory via MCP only'],
                ['session_start', 'Session start', 'Injects once at new chat start (SessionStart)'],
                ['every_turn', 'Every turn (Radar)', 'Local FTS5 + 1-hop graph before turn (<25ms, 0 API)'],
            ];
        for (const [val, lbl, desc] of injOpts) {
            const o = document.createElement('option');
            o.value = val;
            o.textContent = lbl;
            o.setAttribute('data-desc', desc);
            o.title = desc;
            if (injMode === val) o.selected = true;
            injSel.append(o);
        }
        injSel.addEventListener('click', (e) => e.stopPropagation());
        injSel.addEventListener('change', (e) => {
            e.stopPropagation();
            const val = injSel.value;
            const msg = val === 'on_demand'
                ? (ru ? '✓ Контекст: только по запросу (MCP), хук отключён.' : '✓ Context: MCP on-demand only, hook removed.')
                : (val === 'session_start'
                    ? (ru ? '✓ Хук SessionStart записан в hooks.json (применится в новых чатах).' : '✓ SessionStart hook configured in hooks.json.')
                    : (ru ? '✓ Быстрый Радар включён на каждый ход (локальный FTS5 + граф, <25 мс, 0 API).' : '✓ Pre-Turn Radar enabled in hooks.json (<25ms, 0 API).'));
            void saveProvPatch({ injectMode: val }, msg);
        });
        injWrap.append(injSel);
        cLeft.append(injWrap);

        const provBtn = mk('button', 'agy-chr-prov-pill' + (ctxChrProvOpen ? ' active' : ''), ctxChrProvOpen ? (ru ? '⚙ Свернуть' : '⚙ Close') : (ru ? '⚙ Провайдер / модели' : '⚙ Provider / models'));
        provBtn.type = 'button';
        provBtn.title = ru ? 'Подключить Gemini BYOK, OpenRouter, OpenAI-совместимый API или локальную Ollama' : 'Configure Gemini BYOK, OpenRouter, OpenAI-compatible API, or local Ollama';
        provBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            ctxChrProvOpen = !ctxChrProvOpen;
            if (ctxChrProvOpen) ctxChrAssignOpen = false;
            renderChronicleInsidePopover();
        });
        ctrlRow.append(cLeft, provBtn);
        ctxPopover.append(ctrlRow);

        // Universal Custom LLM Provider inline drawer
        if (ctxChrProvOpen) {
            const pb = mk('div', 'agy-chr-panel-box');
            pb.addEventListener('click', (e) => e.stopPropagation());
            const pTop = mk('div', '');
            pTop.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;';
            pTop.append(mk('strong', '', ru ? 'Провайдер и модели Летописца' : 'Chronicle LLM Provider'));
            const twoLbl = mk('label', '');
            twoLbl.style.cssText = 'display:inline-flex;align-items:center;gap:4px;font-size:10px;cursor:pointer;';
            const twoChk = document.createElement('input');
            twoChk.type = 'checkbox';
            twoChk.checked = ps.twoPhase !== false;
            twoLbl.append(twoChk, mk('span', '', ru ? '2-фазный M05' : '2-phase M05'));
            twoLbl.title = ru ? 'Фаза 1 (Decomposer) дробит и классифицирует ход → Фаза 2 (Packer) упаковывает факты [F1..FN]' : 'Phase 1 Decomposer → Phase 2 isolated L3 Packer';
            pTop.append(twoLbl);
            pb.append(pTop);

            const pSel = mk('select', 'agy-chr-select');
            pSel.style.width = '100%';
            const pChoices = [
                ['byok-gemini', ru ? 'Google Gemini / Gemma 4 (BYOK ключи)' : 'Google Gemini / Gemma 4 (BYOK)'],
                ['openrouter', 'OpenRouter (openrouter.ai/api/v1)'],
                ['openai-compat', ru ? 'OpenAI-совместимый (LM Studio / Groq / DeepSeek / vLLM)' : 'OpenAI-compatible (LM Studio / Groq / DeepSeek)'],
                ['ollama', ru ? 'Локальная Ollama (127.0.0.1:11434)' : 'Local Ollama (127.0.0.1:11434)'],
                ['off', ru ? 'Выключен (только ручные карточки)' : 'Off (manual cards only)'],
            ];
            for (const [v, l] of pChoices) {
                const o = document.createElement('option');
                o.value = v; o.textContent = l;
                if ((ps.provider || provMode) === v) o.selected = true;
                pSel.append(o);
            }
            pb.append(pSel);

            const dynBox = mk('div', '');
            dynBox.style.cssText = 'display:flex;flex-direction:column;gap:6px;';
            pb.append(dynBox);

            const urlInp = mk('input', 'agy-sc-input'); urlInp.type = 'text';
            const keyInp = mk('input', 'agy-sc-input'); keyInp.type = 'password'; keyInp.autocomplete = 'off';
            const liveInp = mk('input', 'agy-sc-input'); liveInp.type = 'text';
            const bgInp = mk('input', 'agy-sc-input'); bgInp.type = 'text';
            liveInp.value = ps.liveModel || (ps.model && ps.model !== 'auto' ? ps.model : '');
            bgInp.value = ps.backgroundModel || '';

            const renderDynFields = () => {
                dynBox.replaceChildren();
                const sel = pSel.value;
                if (sel === 'byok-gemini') {
                    dynBox.append(mk('div', 'agy-sc-scope-hint', ru
                        ? `Подключено ключей Gemini BYOK: ${ps.geminiKeyCount || 0}. Управление ключами — в меню (i) → AI. По умолчанию: auto (Gemma 4 / Flash Lite).`
                        : `Active Gemini BYOK keys: ${ps.geminiKeyCount || 0}. Manage keys in (i) → AI.`));
                } else if (sel === 'openrouter') {
                    const uW = mk('div', ''); uW.append(mk('span', 'agy-chr-field-lbl', 'Base URL'));
                    urlInp.value = urlInp.dataset.for === 'openrouter' ? urlInp.value : (ps.openrouterBaseUrl || 'https://openrouter.ai/api/v1');
                    urlInp.dataset.for = 'openrouter';
                    uW.append(urlInp);
                    const kW = mk('div', ''); kW.append(mk('span', 'agy-chr-field-lbl', ps.openrouterHasKey ? `API Key (${ps.openrouterKeyMasked})` : 'OpenRouter API Key (sk-or-...)'));
                    keyInp.placeholder = ps.openrouterHasKey ? (ru ? 'Оставь пустым, чтобы не менять' : 'Leave blank to keep saved') : 'sk-or-v1-...';
                    kW.append(keyInp);
                    dynBox.append(uW, kW);
                    liveInp.placeholder = 'google/gemini-2.5-flash-lite';
                    bgInp.placeholder = 'google/gemma-3-27b-it:free';
                } else if (sel === 'openai-compat') {
                    const uW = mk('div', ''); uW.append(mk('span', 'agy-chr-field-lbl', 'Base URL (…/v1)'));
                    urlInp.value = urlInp.dataset.for === 'openai-compat' ? urlInp.value : (ps.openaiBaseUrl || 'http://127.0.0.1:1234/v1');
                    urlInp.dataset.for = 'openai-compat';
                    uW.append(urlInp);
                    const kW = mk('div', ''); kW.append(mk('span', 'agy-chr-field-lbl', ps.openaiHasKey ? `API Key (${ps.openaiKeyMasked})` : (ru ? 'API Key (для LM Studio можно пустой)' : 'API Key (optional for local)')));
                    keyInp.placeholder = ps.openaiHasKey ? (ru ? 'Оставь пустым, чтобы не менять' : 'Leave blank to keep saved') : 'sk-...';
                    kW.append(keyInp);
                    dynBox.append(uW, kW);
                    liveInp.placeholder = 'deepseek-chat / qwen2.5-14b';
                    bgInp.placeholder = ru ? 'та же или легче' : 'same or lighter';
                } else if (sel === 'ollama') {
                    const oRow = mk('div', '');
                    oRow.style.cssText = 'display:flex;gap:5px;align-items:flex-end;';
                    const uW = mk('div', ''); uW.style.flex = '1';
                    uW.append(mk('span', 'agy-chr-field-lbl', 'Ollama URL'));
                    urlInp.value = urlInp.dataset.for === 'ollama' ? urlInp.value : (ps.ollamaUrl || 'http://127.0.0.1:11434');
                    urlInp.dataset.for = 'ollama';
                    uW.append(urlInp);
                    const bScan = mk('button', 'agy-sc-btn sm', ru ? 'Найти модели' : 'Discover');
                    bScan.type = 'button';
                    bScan.addEventListener('click', async () => {
                        bScan.disabled = true; bScan.textContent = '…';
                        try {
                            const r = await fetch('http://127.0.0.1:39228/api/crossmem/ollama/models?url=' + encodeURIComponent(urlInp.value.trim()));
                            const d = await r.json();
                            if (d && d.ok && Array.isArray(d.models)) {
                                ctxChrOllamaModels = d.models;
                                ctxChrMsg = ru ? `✓ Ollama: найдено моделей: ${d.models.length}` : `✓ Ollama: found ${d.models.length} models`;
                                renderDynFields();
                            } else {
                                ctxChrMsg = (d && d.error) || 'Ollama unavailable';
                            }
                        } catch (err) { ctxChrMsg = String(err.message || err); }
                        finally { bScan.disabled = false; bScan.textContent = ru ? 'Найти модели' : 'Discover'; }
                    });
                    oRow.append(uW, bScan);
                    dynBox.append(oRow);
                    if (ctxChrOllamaModels.length) {
                        const oChips = mk('div', 'agy-l3-chips');
                        for (const m of ctxChrOllamaModels.slice(0, 10)) {
                            const name = typeof m === 'string' ? m : (m.name || m.model || '');
                            if (!name) continue;
                            const ch = mk('button', 'agy-l3-chip', name);
                            ch.type = 'button';
                            ch.addEventListener('click', () => { liveInp.value = name; if (!bgInp.value) bgInp.value = name; });
                            oChips.append(ch);
                        }
                        dynBox.append(oChips);
                    }
                    liveInp.placeholder = 'gemma4:e4b / qwen2.5:14b';
                    bgInp.placeholder = 'gemma4:e4b';
                }
                if (sel !== 'off') {
                    const g2 = mk('div', 'agy-chr-grid2');
                    const f1 = mk('div', ''); f1.append(mk('span', 'agy-chr-field-lbl', ru ? 'Live-модель (сжатие / ручной сбор)' : 'Live model (compact / sync)'), liveInp);
                    const f2 = mk('div', ''); f2.append(mk('span', 'agy-chr-field-lbl', ru ? 'Фон-модель (Летописец)' : 'Background model (Chronicle)'), bgInp);
                    if (sel === 'byok-gemini') { liveInp.placeholder = 'auto (Flash Lite / Gemma 4)'; bgInp.placeholder = 'auto (Gemma 4 31B)'; }
                    g2.append(f1, f2);
                    dynBox.append(g2);
                }
            };
            pSel.addEventListener('change', renderDynFields);
            renderDynFields();

            const buildPatch = () => {
                const sel = pSel.value;
                const patch = {
                    provider: sel,
                    liveModel: liveInp.value.trim(),
                    backgroundModel: bgInp.value.trim(),
                    twoPhase: Boolean(twoChk.checked),
                };
                if (sel === 'openrouter') {
                    patch.openrouterBaseUrl = urlInp.value.trim() || 'https://openrouter.ai/api/v1';
                    if (keyInp.value.trim()) patch.openrouterApiKey = keyInp.value.trim();
                } else if (sel === 'openai-compat') {
                    patch.openaiBaseUrl = urlInp.value.trim();
                    if (keyInp.value.trim()) patch.openaiApiKey = keyInp.value.trim();
                } else if (sel === 'ollama') {
                    patch.ollamaUrl = urlInp.value.trim() || 'http://127.0.0.1:11434';
                }
                return patch;
            };

            const pFoot = mk('div', 'agy-sc-edit-actions');
            const bTest = mk('button', 'agy-sc-btn sm', ru ? 'Проверить связь' : 'Test connection');
            bTest.type = 'button';
            bTest.addEventListener('click', async () => {
                bTest.disabled = true; bTest.textContent = ru ? 'Проверяю…' : 'Testing…';
                try {
                    const patch = buildPatch();
                    await fetch('http://127.0.0.1:39228/api/crossmem/providers', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch)
                    });
                    const r = await fetch('http://127.0.0.1:39228/api/crossmem/providers/test', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ provider: patch.provider, model: patch.liveModel || undefined, ollamaUrl: patch.ollamaUrl || undefined })
                    });
                    const d = await r.json();
                    ctxChrMsg = d && d.ok
                        ? (ru ? `✓ Связь с ${d.provider || patch.provider} OK (${d.elapsedMs || 0} мс${d.modelCount !== undefined ? `, моделей: ${d.modelCount}` : ''}).`
                              : `✓ Connected to ${d.provider || patch.provider} (${d.elapsedMs || 0}ms).`)
                        : (`✕ ${d?.error || 'Connection failed'}`);
                } catch (err) { ctxChrMsg = '✕ ' + String(err.message || err); }
                finally { await loadChronicleData(false); }
            });
            const bSaveP = mk('button', 'agy-sc-btn sm primary', ru ? '✓ Сохранить' : '✓ Save');
            bSaveP.type = 'button';
            bSaveP.addEventListener('click', async () => {
                const ok = await saveProvPatch(buildPatch(), ru ? '✓ Настройки провайдера сохранены (ключи в 0600 providers.json).' : '✓ Provider settings saved.');
                if (ok) { ctxChrProvOpen = false; renderChronicleInsidePopover(); }
            });
            pFoot.append(bTest, bSaveP);
            pb.append(pFoot);
            ctxPopover.append(pb);
        }

        // 4-plane switcher + clickable project chip
        const counts = ctxChrData?.counts || { plane1: 0, plane2: 0, plane3: 0, archive: 0, total: 0 };
        const navRow = mk('div', 'agy-sc-legend');
        navRow.style.flexShrink = '0';
        const seg = mk('div', 'agy-sc-pills');
        const tabs = ru
            ? [['plane1', `1-й (${counts.plane1 || 0})`], ['plane2', `2-й (${counts.plane2 || 0})`], ['plane3', `Радар (${counts.plane3 || 0})`], ['archive', `Архив (${counts.archive || 0})`]]
            : [['plane1', `P1 (${counts.plane1 || 0})`], ['plane2', `P2 (${counts.plane2 || 0})`], ['plane3', `Radar (${counts.plane3 || 0})`], ['archive', `Arch (${counts.archive || 0})`]];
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
        const isNoWs = !rawProjLbl || rawProjLbl === 'Global / No Workspace' || ctxChrData?.activeProjectKey === 'global-unassigned';
        const projText = isNoWs ? (ru ? 'Без папки' : 'No workspace') : rawProjLbl;
        const sibCnt = Number(ctxChrData?.siblingChatsCount || 0);
        const projChip = mk('button', 'agy-chr-proj-chip');
        projChip.type = 'button';
        projChip.innerHTML = AGY_CHR_FOLDER_SVG;
        const pTxt = mk('span', '', (!isNoWs && sibCnt > 1) ? `${projText} · ${sibCnt} ▾` : `${projText} ▾`);
        pTxt.style.cssText = 'overflow:hidden;text-overflow:ellipsis;';
        projChip.append(pTxt);
        projChip.title = ru
            ? `Память строго этого проекта (${projText}). Нажми, чтобы привязать этот чат к другому или новому проекту.`
            : `Scoped strictly to "${projText}". Click to assign this chat to another project.`;
        projChip.addEventListener('click', (e) => {
            e.stopPropagation();
            ctxChrAssignOpen = !ctxChrAssignOpen;
            if (ctxChrAssignOpen) ctxChrProvOpen = false;
            renderChronicleInsidePopover();
        });
        navRow.append(seg, projChip);
        ctxPopover.append(navRow);

        // Inline Project Reassignment panel
        if (ctxChrAssignOpen) {
            const ab = mk('div', 'agy-chr-panel-box');
            ab.addEventListener('click', (e) => e.stopPropagation());
            ab.append(mk('strong', '', ru ? 'Привязать текущий чат к проекту' : 'Assign current chat to project'));
            const prSel = mk('select', 'agy-chr-select');
            const projects = Array.isArray(ctxChrData?.projects) ? ctxChrData.projects : [];
            const emptyOpt = document.createElement('option');
            emptyOpt.value = '';
            emptyOpt.textContent = ru ? '— Выбрать существующий проект —' : '— Select existing project —';
            prSel.append(emptyOpt);
            for (const pr of projects) {
                const o = document.createElement('option');
                o.value = pr.projectKey;
                o.textContent = `${pr.label} (${pr.cardCount || 0} карточ. · ${pr.sessionCount || 0} чат.)`;
                if (pr.projectKey === ctxChrData?.activeProjectKey) o.selected = true;
                prSel.append(o);
            }
            const newInp = mk('input', 'agy-sc-input');
            newInp.type = 'text';
            newInp.placeholder = ru ? '…или ввести название / путь нового проекта' : '…or enter a new project name / path';
            const mvLbl = mk('label', '');
            mvLbl.style.cssText = 'display:inline-flex;align-items:center;gap:5px;font-size:10.5px;cursor:pointer;';
            const mvChk = document.createElement('input'); mvChk.type = 'checkbox'; mvChk.checked = true;
            mvLbl.append(mvChk, mk('span', '', ru ? 'Перенести карточки этого чата' : 'Move cards created in this chat'));
            const aFoot = mk('div', 'agy-sc-edit-actions');
            const aCan = mk('button', 'agy-sc-btn sm', ru ? 'Отмена' : 'Cancel'); aCan.type = 'button';
            aCan.addEventListener('click', () => { ctxChrAssignOpen = false; renderChronicleInsidePopover(); });
            const aGo = mk('button', 'agy-sc-btn sm primary', ru ? '✓ Привязать' : '✓ Assign'); aGo.type = 'button';
            aGo.addEventListener('click', async () => {
                const target = newInp.value.trim() || prSel.value;
                const convId = getActiveConversationId() || '';
                if (!target || !convId) {
                    ctxChrMsg = ru ? 'Укажите проект и откройте чат.' : 'Choose a project and open a chat.';
                    renderChronicleInsidePopover();
                    return;
                }
                aGo.disabled = true;
                try {
                    const r = await fetch('http://127.0.0.1:39228/api/crossmem/chronicle/assign-project', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ convId, targetProjectKey: target, moveSessionCards: mvChk.checked })
                    });
                    const d = await r.json();
                    if (d && d.ok) {
                        ctxChrAssignOpen = false;
                        ctxChrMsg = ru
                            ? `✓ Чат привязан к «${d.projectLabel}» (перенесено карточек: ${d.movedCards || 0}).`
                            : `✓ Assigned to "${d.projectLabel}" (moved ${d.movedCards || 0} cards).`;
                    } else {
                        ctxChrMsg = (d && d.error) || 'Error';
                    }
                } catch (err) { ctxChrMsg = String(err.message || err); }
                finally { await loadChronicleData(false); }
            });
            aFoot.append(aCan, aGo);
            ab.append(prSel, newInp, mvLbl, aFoot);
            ctxPopover.append(ab);
        }

        const curTurn = Number(ctxChrData?.currentTurn || 0);
        const planeDesc = ru
            ? {
                plane1: `Активный фокус (0–3 прямых шага), закреплённые правила и текущие баги${curTurn ? ` · ход проекта #${curTurn}` : ''}.`,
                plane2: 'Остывшие (4–8 шагов), припаркованные задачи и родительские темы для карточек с 1-го плана.',
                plane3: 'Радар открытых тем (9+ шагов и бэклог) — никогда не теряются, пока не закрыты явно.',
                archive: 'Карантин (≤10 шагов после закрытия) + глубокий архив и заменённые решения (возвращаются Радаром без потери истории).',
            }
            : {
                plane1: `Active focus (0–3 direct steps), pinned rules & open bugs${curTurn ? ` · project step #${curTurn}` : ''}.`,
                plane2: 'Cooled (4–8 steps), parked tasks & parent topics of Plane 1 subtopics.',
                plane3: 'Open-topic radar (9+ steps & backlog) — never lost until explicitly closed.',
                archive: 'Recently closed quarantine (≤10 steps) + deep archive & superseded decisions.',
            };
        ctxPopover.append(mk('div', 'agy-sc-scope-hint', planeDesc[ctxChrPlane] || ''));

        // Jump-to-linked-card across planes
        const jumpToTopic = (targetId) => {
            if (!ctxChrData || !targetId) return;
            for (const pk of ['plane1', 'plane2', 'plane3', 'archive']) {
                const arr = Array.isArray(ctxChrData[pk]) ? ctxChrData[pk] : [];
                if (arr.some((x) => x.topicId === targetId)) {
                    ctxChrPlane = pk;
                    ctxChrExpandedIds.add(targetId);
                    ctxChrHighlightId = targetId;
                    renderChronicleInsidePopover();
                    const el = ctxPopover.querySelector(`[data-topic-id="${CSS.escape(targetId)}"]`);
                    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                    return;
                }
            }
            ctxChrMsg = ru ? `Карточка ${targetId} не найдена в этом проекте.` : `Card ${targetId} not found in this project.`;
            renderChronicleInsidePopover();
        };

        // Scrollable cards
        const scroll = mk('div', 'agy-sc-scroll');
        scroll.addEventListener('wheel', (e) => { e.stopPropagation(); }, { passive: true });
        const list = (ctxChrData && Array.isArray(ctxChrData[ctxChrPlane])) ? ctxChrData[ctxChrPlane] : [];

        const runAct = async (payload, okMsg) => {
            try {
                const r = await fetch('http://127.0.0.1:39228/api/crossmem/chronicle/action', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...payload, convId: getActiveConversationId() || '' })
                });
                const d = await r.json();
                if (d && d.ok && okMsg) ctxChrMsg = okMsg;
                else if (d && !d.ok) ctxChrMsg = d.error || 'Error';
            } catch (err) { ctxChrMsg = String(err.message || err); }
            await loadChronicleData(false);
        };

        if (!list.length) {
            const emp = mk('div', 'agy-sc-card');
            emp.append(mk('div', 'agy-sc-preview', ru
                ? 'На этом плане пока пусто. Карточки автоматически переходят с 1-го на 2-й (через 4 шага) и на Радар (через 9 шагов), либо нажми «↻ Собрать» сверху.'
                : 'No cards on this plane yet. Cards cool automatically from P1 → P2 (4 steps) → Radar (9 steps).'));
            scroll.append(emp);
        }

        const KIND_LBL = ru
            ? { topic: 'Задача', decision: 'Решение', fact: 'Факт', handoff: 'Итог', exploration: 'Идея' }
            : { topic: 'Topic', decision: 'Decision', fact: 'Fact', handoff: 'Handoff', exploration: 'Idea' };

        for (const c of list) {
            const isEd = ctxChrEditId === c.topicId;
            const isL3 = ctxChrExpandedIds.has(c.topicId);
            const l3 = c.layer3 || {};
            const facts = Array.isArray(l3.canonFacts) ? l3.canonFacts : [];
            const adopted = l3.adoptedBranch || null;
            const rejected = Array.isArray(l3.rejectedAlternatives) ? l3.rejectedAlternatives : [];
            const defects = Array.isArray(l3.knownDefects) ? l3.knownDefects : [];
            const openDefs = defects.filter((d) => d && d.status !== 'resolved');
            const links = Array.isArray(c.links) ? c.links : [];
            const lineage = Array.isArray(l3.transformationLineage) ? l3.transformationLineage : [];
            const hasL3Depth = Boolean(l3.goal || facts.length || adopted || rejected.length || defects.length || links.length || lineage.length || (l3.nextSteps && l3.nextSteps.length));

            const card = mk('div', 'agy-sc-card');
            card.setAttribute('data-topic-id', c.topicId);
            if (ctxChrHighlightId === c.topicId) {
                card.style.borderColor = 'rgba(96, 165, 250, 0.72)';
                ctxChrHighlightId = '';
            } else if (c.pinned) {
                card.style.borderColor = 'rgba(251, 191, 36, 0.42)';
            }

            const top = mk('div', 'agy-sc-card-top');
            top.append(mk('div', 'agy-sc-title', (c.pinned ? '📌 ' : '') + c.title));
            const tagGroup = mk('span', '');
            tagGroup.style.cssText = 'display:inline-flex;gap:4px;align-items:center;flex-shrink:0;';
            if (c.inQuarantine) {
                tagGroup.append(mk('span', 'agy-sc-tag decision', ru ? `Карантин (${c.quarantineRemaining ?? 0}ш)` : `Quar. (${c.quarantineRemaining ?? 0})`));
            } else if (c.radarNote) {
                const rn = c.radarNote === 'PARENT_OF_ACTIVE' ? (ru ? 'Родитель' : 'Parent') : (ru ? 'Радар' : 'Radar');
                tagGroup.append(mk('span', 'agy-sc-tag active', rn));
            }
            const tagCls = c.pinned || c.epistemicStatus === 'user_canon'
                ? 'rule'
                : (c.state === 'active_defect_subtask' || openDefs.length > 0 ? 'dead_end' : (c.kind === 'decision' ? 'decision' : (ctxChrPlane === 'archive' ? 'done' : 'active')));
            const tagTxt = c.epistemicStatus === 'user_canon' && c.kind === 'decision'
                ? (ru ? 'Правило' : 'Rule')
                : (c.state === 'active_defect_subtask' ? (ru ? 'Баг' : 'Bug') : (KIND_LBL[c.kind] || c.kind));
            tagGroup.append(mk('span', 'agy-sc-tag ' + tagCls, tagTxt));
            top.append(tagGroup);
            card.append(top);

            if (!isEd && c.layer2Summary) {
                const pv = mk('div', 'agy-sc-preview', c.layer2Summary);
                pv.style.webkitLineClamp = isL3 ? 'unset' : '3';
                card.append(pv);
            }
            if (!isEd && !isL3 && Array.isArray(c.linkedFiles) && c.linkedFiles.length) {
                const fl = mk('div', 'agy-sc-scope-hint', '📄 ' + c.linkedFiles.slice(0, 4).join(' · '));
                fl.style.fontFamily = 'ui-monospace, Consolas, monospace';
                fl.style.fontSize = '10px';
                card.append(fl);
            }

            // Expandable Layer 3 depth box (M05 v1.30)
            if (isL3 && !isEd) {
                const box = mk('div', 'agy-l3-box');
                if (l3.goal) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? 'Цель' : 'Goal'));
                    box.append(mk('div', 'agy-l3-fact', l3.goal));
                }
                if (facts.length) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? `Атомарные факты (${facts.length})` : `Canon facts (${facts.length})`));
                    for (const f of facts) {
                        const row = mk('div', 'agy-l3-fact');
                        row.append(mk('span', 'agy-l3-fact-id', `[${f.id || 'F'}]`));
                        const stepSuf = Array.isArray(f.steps) && f.steps.length ? ` [#${f.steps.join(', #')}]` : '';
                        row.append(mk('span', '', `${f.text || ''}${stepSuf}`));
                        box.append(row);
                    }
                }
                if (adopted && adopted.title) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? 'Принятая ветка' : 'Adopted branch'));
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
                        const txt = `✕ «${r.title}»${r.reason ? ' — ' + r.reason : ''}${r.cons?.length ? ' (' + r.cons.join(', ') + ')' : ''}`;
                        const rr = mk('div', 'agy-l3-fact', txt);
                        rr.style.opacity = '0.82';
                        box.append(rr);
                    }
                }
                if (l3.sycophancyFlip) {
                    const sw = mk('div', 'agy-def-row');
                    sw.textContent = ru
                        ? `⚠ Спорный разворот на 180°: было «${l3.sycophancyFlip.originalClaim || ''}» → стало «${l3.sycophancyFlip.flippedClaim || ''}»`
                        : `⚠ Disputed 180° flip: "${l3.sycophancyFlip.originalClaim || ''}" → "${l3.sycophancyFlip.flippedClaim || ''}"`;
                    box.append(sw);
                }
                if (defects.length) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? `Дефекты (${openDefs.length} откр. / ${defects.length})` : `Defects (${openDefs.length} open / ${defects.length})`));
                    for (const d of defects) {
                        const st = d.status || 'open';
                        const dr = mk('div', 'agy-def-row' + (st === 'resolved' ? ' resolved' : ''));
                        dr.append(mk('span', '', `[${st}] ${d.title}${d.resolutionNote ? ' · ' + d.resolutionNote : ''}`));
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
                    box.append(mk('div', 'agy-l3-lbl', ru ? 'Связи графа' : 'Graph links'));
                    const chWrap = mk('div', 'agy-l3-chips');
                    for (const ln of links.slice(0, 8)) {
                        const chip = mk('button', 'agy-l3-chip', `${ln.relation}: ${ln.topicId}`);
                        chip.type = 'button';
                        chip.title = ln.title || ln.topicId;
                        chip.addEventListener('click', (e) => { e.stopPropagation(); jumpToTopic(ln.topicId); });
                        chWrap.append(chip);
                    }
                    box.append(chWrap);
                }
                if (Array.isArray(c.linkedFiles) && c.linkedFiles.length) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? 'Файлы' : 'Files'));
                    const fl = mk('div', 'agy-l3-fact', c.linkedFiles.join(' · '));
                    fl.style.fontFamily = 'ui-monospace, Consolas, monospace';
                    fl.style.fontSize = '10px';
                    box.append(fl);
                }
                if (lineage.length) {
                    box.append(mk('div', 'agy-l3-lbl', ru ? `История изменений (v${c.version || 1})` : `Lineage (v${c.version || 1})`));
                    for (const ln of lineage.slice(-3)) {
                        const lr = mk('div', 'agy-l3-fact', String(ln));
                        lr.style.fontSize = '10px';
                        lr.style.opacity = '0.72';
                        box.append(lr);
                    }
                }
                if (!hasL3Depth && !(c.linkedFiles && c.linkedFiles.length)) {
                    box.append(mk('div', 'agy-sc-scope-hint', ru ? 'Слой 3 пока пуст — пополнится при следующем разборе хода.' : 'Layer 3 empty — fills on next crystallizer run.'));
                }
                card.append(box);
            }

            const fRow = mk('div', 'agy-sc-card-foot');
            const metaParts = [String(c.lastSource || 'ide').toUpperCase(), `v${c.version || 1}`];
            if (facts.length) metaParts.push(`F:${facts.length}`);
            if (openDefs.length) metaParts.push(`!${openDefs.length}`);
            if (links.length) metaParts.push(`🔗${links.length}`);
            if (typeof c.directStepsAgo === 'number' && curTurn > 0) metaParts.push(ru ? `Δ${c.directStepsAgo}ш` : `Δ${c.directStepsAgo}`);
            const srcBadge = mk('span', 'agy-sc-scope-hint', metaParts.join(' · '));
            srcBadge.style.marginTop = '0';
            const acts = mk('span', 'agy-sc-meta-right');

            const bL3 = mk('button', 'agy-sc-link' + (isL3 ? ' pill-close' : ''), isL3 ? 'L3 ⌃' : 'L3 ⌄');
            bL3.type = 'button';
            bL3.title = ru ? 'Развернуть полную глубину карточки (факты, ЗА/ПРОТИВ, дефекты, связи, история)' : 'Expand full Layer 3 depth';
            bL3.addEventListener('click', (e) => {
                e.stopPropagation();
                if (isL3) ctxChrExpandedIds.delete(c.topicId);
                else ctxChrExpandedIds.add(c.topicId);
                renderChronicleInsidePopover();
            });
            acts.append(bL3);

            const bPin = mk('button', 'agy-sc-link', c.pinned ? (ru ? 'Откр.' : 'Unpin') : '📌');
            bPin.type = 'button';
            bPin.title = c.pinned ? (ru ? 'Снять защиту от перезаписи' : 'Unpin card') : (ru ? 'Закрепить (защищено от авто-перезаписи ИИ)' : 'Pin & protect from auto-edits');
            bPin.addEventListener('click', (e) => {
                e.stopPropagation();
                void runAct({ action: c.pinned ? 'unpin' : 'pin', topicId: c.topicId });
            });
            acts.append(bPin);

            if (ctxChrPlane !== 'plane1') {
                const b1 = mk('button', 'agy-sc-link', ru ? 'В 1-й' : 'Focus');
                b1.type = 'button';
                b1.addEventListener('click', (e) => { e.stopPropagation(); void runAct({ action: 'set_state', topicId: c.topicId, state: 'foreground_active' }); });
                acts.append(b1);
            }
            if (ctxChrPlane !== 'plane2') {
                const b2 = mk('button', 'agy-sc-link', ru ? 'На 2-й' : 'Park');
                b2.type = 'button';
                b2.addEventListener('click', (e) => { e.stopPropagation(); void runAct({ action: 'set_state', topicId: c.topicId, state: 'parked_needs_return' }); });
                acts.append(b2);
            }
            if (ctxChrPlane !== 'archive') {
                const ba = mk('button', 'agy-sc-link', ru ? 'Архив' : 'Arch');
                ba.type = 'button';
                ba.addEventListener('click', (e) => { e.stopPropagation(); void runAct({ action: 'set_state', topicId: c.topicId, state: 'completed_archived' }); });
                acts.append(ba);
            }
            if ((c.version || 1) > 1) {
                const bUndo = mk('button', 'agy-sc-link', '↩');
                bUndo.type = 'button';
                bUndo.title = ru ? `Откатить на предыдущую ревизию (сейчас v${c.version})` : `Undo to previous revision (v${c.version})`;
                bUndo.addEventListener('click', (e) => {
                    e.stopPropagation();
                    void runAct({ action: 'undo', topicId: c.topicId }, ru ? '↩ Карточка откачена на прошлую версию.' : '↩ Reverted to previous revision.');
                });
                acts.append(bUndo);
            }
            const bEd = mk('button', 'agy-sc-link' + (isEd ? ' pill-close' : ''), isEd ? '⌃' : '✎');
            bEd.type = 'button';
            bEd.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxChrEditId = isEd ? '' : c.topicId;
                renderChronicleInsidePopover();
            });
            acts.append(bEd);
            fRow.append(srcBadge, acts);
            card.append(fRow);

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
                eAct.append(mk('span', 'agy-sc-scope-hint', c.topicId), eb);
                edit.append(it, ta, eAct);
                card.append(edit);
            }
            scroll.append(card);
        }
        ctxPopover.append(scroll);
        if (prevTop > 0) scroll.scrollTop = prevTop;

        // Pinned Add Card bar
        if (!ctxChrAddOpen) {
            const qBar = mk('div', 'agy-sc-quickbar');
            const addBtn = mk('button', 'agy-sc-add-trigger', ru ? '+ Добавить карточку в Летописец' : '+ Add Chronicle card');
            addBtn.type = 'button';
            addBtn.style.cssText = 'flex:1;padding:7px 11px;';
            addBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                ctxChrAddOpen = true;
                renderChronicleInsidePopover();
                const el = ctxPopover.querySelector('#agy-chr-new-title');
                if (el) el.focus();
            });
            const scJump = mk('button', 'agy-sc-btn sm', ru ? '✂️ Сжатие' : '✂️ Compact');
            scJump.type = 'button';
            scJump.addEventListener('click', (e) => { e.stopPropagation(); openSmartCompactPopover(lastCtxAnchorEl); });
            qBar.append(addBtn, scJump);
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
                ? [['rule', 'Правило 📌'], ['topic', 'Задача'], ['fact', 'Факт (2-й)']]
                : [['rule', 'Rule 📌'], ['topic', 'Task'], ['fact', 'Fact (P2)']];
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
                }, ru ? '✓ Карточка добавлена в Летописец.' : '✓ Added to Chronicle.');
            });
            acts.append(bCan, bAdd);
            fRow.append(kPills, acts);
            nc.append(it, ta, fRow);
            ctxPopover.append(nc);
        }

        if (ctxChrMsg) {
            ctxPopover.append(mk('div', 'agy-sc-status', ctxChrMsg));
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
                    await navigator.clipboard.writeText('/compact');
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
        lastCtxAnchorEl = anchorEl || document.getElementById('agy-chronicle-topbar-btn') || document.getElementById('agy-ctx-mini-bar') || document.getElementById('antigravity-version-btn');
        if (ctxPopover.classList.contains('open') && ctxChronicleMode && anchorEl && anchorEl.id === 'agy-chronicle-topbar-btn') {
            ctxChronicleMode = false;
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

    const AGY_MSG_SELECTOR = '[data-testid="user-message-content"], [data-testid="voice-user-message"], [data-testid="agent-response"], [data-bubble-side="agent"], [data-testid="voice-agent-message"]';

    function toggleBookmarksPopover(anchorEl) {
        ctxPopover.classList.remove('open');
        commitInlinePopover(false);
        starToast.classList.remove('visible');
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
            const role = (tid === 'user-message-content' || tid === 'voice-user-message') ? 'user' : 'agent';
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

    let lastStageBox = { visible: false, top: -1, left: -1, width: -1, height: -1 };
    let hoverLastTx = NaN;
    let hoverLastTy = NaN;

    function syncStageBox(visible, top, left, width, height) {
        if (!visible) {
            if (lastStageBox.visible) {
                lastStageBox.visible = false;
                bmStage.style.display = 'none';
            }
            return;
        }
        if (!lastStageBox.visible) {
            lastStageBox.visible = true;
            bmStage.style.display = 'block';
        }
        if (lastStageBox.top !== top) {
            lastStageBox.top = top;
            bmStage.style.top = top + 'px';
        }
        if (lastStageBox.left !== left) {
            lastStageBox.left = left;
            bmStage.style.left = left + 'px';
        }
        if (lastStageBox.width !== width) {
            lastStageBox.width = width;
            bmStage.style.width = width + 'px';
        }
        if (lastStageBox.height !== height) {
            lastStageBox.height = height;
            bmStage.style.height = height + 'px';
        }
    }

    function onChatScrollSync() {
        if (overlayRafId) {
            cancelAnimationFrame(overlayRafId);
            overlayRafId = 0;
        }
        updateMessageBookmarkOverlays(true);
    }

    function onDocumentScrollCapture(e) {
        if (!attachedViewport || !attachedViewport.isConnected) return;
        const target = e && e.target;
        if (!target || target === attachedViewport) return;
        if (
            target === document ||
            (typeof target.contains === 'function' && target.contains(attachedViewport)) ||
            (typeof attachedViewport.contains === 'function' && attachedViewport.contains(target))
        ) {
            onChatScrollSync();
        }
    }

    function bindViewportListeners(viewport) {
        if (attachedViewport === viewport) return;
        if (attachedViewport) {
            try { attachedViewport.removeEventListener('scroll', onChatScrollSync); } catch (e) {}
        }
        if (vpResizeObserver) {
            try { vpResizeObserver.disconnect(); } catch (e) {}
            vpResizeObserver = null;
        }
        attachedViewport = viewport;
        if (viewport) {
            // Synchronous scroll handler commits transform updates in the same frame (zero rAF lag)
            viewport.addEventListener('scroll', onChatScrollSync, { passive: true });
            try {
                if (typeof ResizeObserver !== 'undefined') {
                    vpResizeObserver = new ResizeObserver(scheduleOverlayUpdate);
                    vpResizeObserver.observe(viewport);
                }
            } catch (e) {}
        }
    }

    function updateMessageBookmarkOverlays(isScrollSync) {
        if (!isScrollSync) overlayRafId = 0;
        const cfg = getToolkitSettings();
        const convId = getActiveConversationId();
        const viewport = (isScrollSync && attachedViewport && attachedViewport.isConnected)
            ? attachedViewport
            : document.querySelector('[data-testid="autoscroll-viewport"]');
        const hasOpenModal = hasVisibleBlockingModal();

        if (!cfg.promptNavEnabled || !convId || !viewport || hasOpenModal) {
            syncStageBox(false, 0, 0, 0, 0);
            bmHoverBtn.classList.remove('visible');
            return;
        }

        // ---- PHASE 1: PURE DOM READS (zero style writes to prevent layout thrashing) ----
        const vpRect = viewport.getBoundingClientRect();
        if (vpRect.width < 120 || vpRect.height < 120) {
            syncStageBox(false, 0, 0, 0, 0);
            bmHoverBtn.classList.remove('visible');
            return;
        }

        const colEl = viewport.querySelector(':scope > div.mx-auto.w-full') || viewport.firstElementChild;
        const colRect = colEl ? colEl.getBoundingClientRect() : null;
        const colRight = (colRect && colRect.width > 120) ? colRect.right : 0;

        const convBms = getConvBookmarks(convId);
        const visiblePlan = [];
        const seenKeys = new Set();

        for (let i = 0; i < cachedAllMsgs.length; i++) {
            const it = cachedAllMsgs[i];
            const bm = convBms[it.key];
            if (!bm || !it.el || !it.el.isConnected) continue;

            const r = it.el.getBoundingClientRect();
            // Render slightly past viewport edges so .agy-bm-stage overflow:hidden clips smoothly pixel-by-pixel
            if (r.height <= 0 || r.bottom <= vpRect.top - 48 || r.top >= vpRect.bottom + 48) continue;

            seenKeys.add(it.key);
            visiblePlan.push({
                item: it,
                noteText: String(bm.note || '').trim(),
                rect: r,
                badge: badgeNodeMap.get(it.key) || null
            });
        }

        let hoverRect = null;
        if (hoveredMsgItem && hoveredMsgItem.el && hoveredMsgItem.el.isConnected && !Object.prototype.hasOwnProperty.call(convBms, hoveredMsgItem.key)) {
            const hr = hoveredMsgItem.el.getBoundingClientRect();
            if (hr.height > 0 && hr.bottom > vpRect.top - 48 && hr.top < vpRect.bottom + 48) {
                hoverRect = hr;
            }
        }

        // ---- PHASE 2: CREATE / UPDATE BADGE CONTENT ONLY WHEN NEEDED ----
        bindViewportListeners(viewport);
        const stageTop = Math.round(vpRect.top);
        const stageLeft = Math.round(vpRect.left);
        const stageWidth = Math.round(vpRect.width);
        const stageHeight = Math.round(vpRect.height);
        syncStageBox(true, stageTop, stageLeft, stageWidth, stageHeight);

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
                badge.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    const curConvId = getActiveConversationId();
                    if (!curConvId) return;
                    const itemRef = cachedAllMsgs.find((m) => m.key === badge.dataset.bmKey);
                    if (itemRef) {
                        openInlineBookmarkPopover(curConvId, itemRef, badge.getBoundingClientRect());
                    }
                });
                bmBadgesLayer.appendChild(badge);
                badgeNodeMap.set(entry.item.key, badge);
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

        // Batch-measure ONLY newly created or note-updated badges (zero layout reads during pure scroll)
        for (let i = 0; i < dirtyBadges.length; i++) {
            const entry = dirtyBadges[i];
            const b = entry.badge;
            b._cachedW = b.offsetWidth || (entry.noteText ? Math.min(168, 34 + entry.noteText.length * 6.5) : 26);
            b._cachedH = b.offsetHeight || (entry.noteText ? 24 : 26);
        }

        // ---- PHASE 3: PURE TRANSFORM WRITES (zero reads) ----
        const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1;
        const snap = (v) => Math.round(v * dpr) / dpr;

        const computeAnchorPos = (r, btnW, btnH) => {
            const anchorRight = Math.max(r.right, colRight || r.right);
            const relX = Math.max(6, Math.min(anchorRight - vpRect.left + 10, vpRect.width - btnW - 14));
            let absY;
            if (r.height <= btnH + 14) {
                // Single-line / compact bubble: rigidly vertically centered on the message
                absY = (r.top + r.bottom) / 2 - btnH / 2;
            } else if (r.height <= 320) {
                // Normal multi-line message: 100% rigidly locked 1:1 to top-right of the message
                absY = r.top + 6;
            } else {
                // Tall message (>320px): C0-continuous CSS-sticky behavior at top:8px — zero jumps, zero 0.5x drift
                absY = Math.max(r.top + 6, Math.min(vpRect.top + 8, r.bottom - btnH - 6));
            }
            const relY = absY - vpRect.top;
            return { x: snap(relX), y: snap(relY) };
        };

        let inlinePopAnchorRect = null;
        for (let i = 0; i < visiblePlan.length; i++) {
            const entry = visiblePlan[i];
            const badge = entry.badge;
            const badgeW = badge._cachedW || (entry.noteText ? 68 : 26);
            const badgeH = badge._cachedH || (entry.noteText ? 24 : 26);
            const pos = computeAnchorPos(entry.rect, badgeW, badgeH);
            if (pos.x !== badge._lastTx || pos.y !== badge._lastTy) {
                badge._lastTx = pos.x;
                badge._lastTy = pos.y;
                badge.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
            }
            if (inlinePopState && inlinePopState.key === entry.item.key && bmInlinePop.classList.contains('open')) {
                inlinePopAnchorRect = {
                    left: vpRect.left + pos.x,
                    right: vpRect.left + pos.x + badgeW,
                    top: vpRect.top + pos.y,
                    bottom: vpRect.top + pos.y + badgeH
                };
            }
        }

        // Remove stale badges not currently visible or deleted
        badgeNodeMap.forEach((node, key) => {
            if (!seenKeys.has(key)) {
                try { node.remove(); } catch (e) {}
                badgeNodeMap.delete(key);
            }
        });

        // Keep open inline note editor smoothly tethered to its scrolled badge
        if (inlinePopAnchorRect) {
            positionInlinePopoverNearRect(inlinePopAnchorRect);
        }

        // Position hover button for unbookmarked hovered message
        if (hoverRect) {
            const pos = computeAnchorPos(hoverRect, 28, 28);
            const hoverVisibleInStage = pos.y > -28 && pos.y < vpRect.height;
            if (hoverVisibleInStage) {
                bmHoverBtn.title = tk('navBmAdd');
                if (pos.x !== hoverLastTx || pos.y !== hoverLastTy) {
                    hoverLastTx = pos.x;
                    hoverLastTy = pos.y;
                    bmHoverBtn.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
                }
                bmHoverBtn.classList.add('visible');
            } else {
                bmHoverBtn.classList.remove('visible');
            }
        } else {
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
    bmHoverBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const convId = getActiveConversationId();
        if (!convId || !hoveredMsgItem) return;
        const targetItem = hoveredMsgItem;
        const anchorRect = bmHoverBtn.getBoundingClientRect();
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
        const viewport = document.querySelector('[data-testid="autoscroll-viewport"]');
        if (!viewport || !viewport.contains(t)) {
            if (hoveredMsgItem && !hoverHideTimer) {
                hoverHideTimer = setTimeout(() => {
                    hoveredMsgItem = null;
                    hoverHideTimer = null;
                    scheduleOverlayUpdate();
                }, 260);
            }
            return;
        }

        let msgEl = t.closest(AGY_MSG_SELECTOR);
        let found = null;
        if (msgEl) {
            found = cachedAllMsgs.find((m) => m.el === msgEl) || null;
            if (!found) {
                cachedAllMsgs = collectAllChatMessages(viewport).allItems;
                found = cachedAllMsgs.find((m) => m.el === msgEl) || null;
            }
        }
        // Margin-friendly fallback: hovering right next to a message inside the chat viewport
        if (!found) {
            if (cachedAllMsgs.length === 0) {
                cachedAllMsgs = collectAllChatMessages(viewport).allItems;
            }
            const colEl = viewport.querySelector(':scope > div.mx-auto.w-full') || viewport.firstElementChild;
            const colRight = colEl ? colEl.getBoundingClientRect().right : 0;
            const cy = e.clientY;
            const cx = e.clientX;
            for (let i = 0; i < cachedAllMsgs.length; i++) {
                const m = cachedAllMsgs[i];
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
            if (!hoveredMsgItem || hoveredMsgItem.key !== found.key) {
                hoveredMsgItem = found;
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
        const viewport = document.querySelector('[data-testid="autoscroll-viewport"]');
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
                ctxLangMode = false;
                ctxChronicleMode = false;
                ctxPopover.classList.remove('open', 'is-lang-menu');
                syncNativePortalOverlay();
            }
        }
        if (quotaPopover.classList.contains('open')) {
            const qWrap = document.getElementById('agy-model-quota-wrap');
            if (!quotaPopover.contains(e.target) && (!qWrap || !qWrap.contains(e.target))) {
                closeQuotaPopover();
            }
        }
        if (bmPopover.classList.contains('open')) {
            const bmTop = document.getElementById('agy-bm-topbar-btn');
            if (!bmPopover.contains(e.target) && (!bmTop || !bmTop.contains(e.target))) {
                closePromptDrawer();
            }
        }
        if (bmInlinePop.classList.contains('open') && !bmInlinePop.contains(e.target) && !bmStage.contains(e.target)) {
            commitInlinePopover(false);
            syncPromptNavigator(true, false);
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
    const UPGRADE_EXCLUDE_SEL = '#antigravity-topbar-controls, #agy-lang-dropdown, .agy-search-backdrop, .agy-bm-popover, .agy-ctx-popover, #agy-quota-popover, #agy-model-quota-wrap, #update-popover, .monaco-editor, pre, code, blockquote, textarea, input';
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
            if (cur.closest('#antigravity-topbar-controls, #agy-lang-dropdown, .agy-search-backdrop, .agy-bm-popover, .agy-ctx-popover, #agy-quota-popover, #agy-model-quota-wrap, #update-popover')) break;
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
                (mergedFirstSeen > 0 && mergedFirstSeen !== cleanServer.firstSeenAt)
            );
            if (cur.starPromptDone) cleanServer.starPromptDone = true;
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
    const searchTabCur = searchBackdrop.querySelector('#agy-search-tab-cur');
    const searchRoleAll = searchBackdrop.querySelector('#agy-search-role-all');
    const searchRoleUser = searchBackdrop.querySelector('#agy-search-role-user');
    const searchRoleAgent = searchBackdrop.querySelector('#agy-search-role-agent');
    const searchSubWrap = searchBackdrop.querySelector('#agy-search-sub-wrap');
    const searchSubChk = searchBackdrop.querySelector('#agy-search-sub-chk');
    const searchSubLblTxt = searchBackdrop.querySelector('#agy-search-sub-lbl-txt');

    let chatSearchScope = 'all';
    let chatSearchRole = 'all';
    let chatSearchSubagents = false;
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
        if (!hasCur && chatSearchScope === 'current') chatSearchScope = 'all';
        if (searchTabCur) searchTabCur.disabled = !hasCur;
        if (searchTabAll) searchTabAll.classList.toggle('active', chatSearchScope === 'all');
        if (searchTabCur) searchTabCur.classList.toggle('active', chatSearchScope === 'current');
        if (searchRoleAll) searchRoleAll.classList.toggle('active', chatSearchRole === 'all');
        if (searchRoleUser) searchRoleUser.classList.toggle('active', chatSearchRole === 'user');
        if (searchRoleAgent) searchRoleAgent.classList.toggle('active', chatSearchRole === 'agent');
        if (searchSubWrap) searchSubWrap.style.display = chatSearchScope === 'all' ? 'inline-flex' : 'none';
        if (searchSubChk) searchSubChk.checked = chatSearchSubagents;
    }

    function applyChatSearchI18n() {
        if (searchInputEl) searchInputEl.placeholder = tk('searchPlaceholder');
        if (searchTabAll) searchTabAll.textContent = tk('searchScopeAll');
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
            const url = `http://127.0.0.1:39228/chat-turn-context?convId=${encodeURIComponent(item.convId)}&step=${encodeURIComponent(String(item.stepIndex || 0))}&limit=6`;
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

            card.innerHTML = `
                <div class="agy-search-card-top">
                    <span class="agy-search-card-title-wrap">
                        <span class="agy-role-pill ${rolePillCls}">${escSearchHtml(roleLabel)}</span>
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
                    ${showGraphBtn ? `<button type="button" class="agy-search-mini-btn agy-search-rel-btn">${escSearchHtml(tk('searchRelatedBtn'))}</button>` : ''}
                    ${!item.isCurrent ? `<button type="button" class="agy-search-mini-btn agy-search-open-btn">${escSearchHtml(tk('searchOpenChat'))} →</button>` : ''}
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
        const params = new URLSearchParams({
            q,
            scope: chatSearchScope,
            role: chatSearchRole,
            convId,
            smart: cfg.smartSearch !== false ? '1' : '0',
            graph: cfg.graphEnabled !== false ? '1' : '0',
            vector: cfg.vectorEnabled === true ? '1' : '0',
            vectorModel: cfg.vectorModel || 'e5-small',
            rerank: cfg.decisionRerankEnabled === true ? '1' : '0',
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
        if (opts && (opts.scope === 'current' || opts.scope === 'all')) {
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
    [searchTabAll, searchTabCur].forEach((btn) => {
        if (!btn) return;
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const sc = btn.getAttribute('data-scope');
            if (sc === 'current' && !getActiveConversationId()) return;
            chatSearchScope = sc === 'current' ? 'current' : 'all';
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
        },
        openContextPopover: openContextPopoverNearMiniBar,
        openSmartCompact: openSmartCompactPopover,
        openChronicle: openChroniclePopover,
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
    setTimeout(() => { void loadChronicleData(true); }, 1800);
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

    const routeWatchTimer = setInterval(handleConversationRouteChange, 150);
    const ctxPollTimer = setInterval(() => pollContextUsage(0), 4000);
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
            try { document.removeEventListener('pointerdown', onStarUserActivity, true); } catch (e) {}
            try { document.removeEventListener('keydown', onStarUserActivity, true); } catch (e) {}
            try { document.removeEventListener('keydown', onChatSearchGlobalKeydown, true); } catch (e) {}
            try { document.removeEventListener('click', onQuotaDocClick, true); } catch (e) {}
            try { document.removeEventListener('keydown', onQuotaComposerKeydown, true); } catch (e) {}
            if (chatSearchDebounceTimer) clearTimeout(chatSearchDebounceTimer);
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
            try { bmInlinePop.remove(); } catch (e) {}
            try { searchBackdrop.remove(); } catch (e) {}
        });
    }
}
