// ---------------------------------------------------------------------------
// AntiGravity Features (Toolkit) v3.0 — Context Monitor, Chat Layout, Export & Prompt Navigator + Bookmarks
// ---------------------------------------------------------------------------
const AGY_TOOLKIT_SETTINGS_KEY = 'antigravity_toolkit_settings';
const AGY_TOOLKIT_COOKIE_NAME = 'agy_toolkit_settings';
const AGY_TOOLKIT_PENDING_SYNC_KEY = 'antigravity_toolkit_settings_pending_sync';
const AGY_BOOKMARKS_KEY = 'antigravity_prompt_bookmarks_v1';
const AGY_BOOKMARKS_PENDING_SYNC_KEY = 'antigravity_bookmarks_pending_sync';
let __agyToolkitEditedInSession = false;

const AGY_BM_SVG_OUTLINE = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
const AGY_BM_SVG_FILLED = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
const AGY_BM_SVG_SM = '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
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

// Keep only unsent edits in the retry queue. Never acknowledge a later
// change when an earlier request completes (including across popup reloads).
const __agyPendingWrites = new Map();
const __agyActiveWrites = new Set();
function pendingWrite(key) {
    if (__agyPendingWrites.has(key)) return __agyPendingWrites.get(key);
    try { return JSON.parse(localStorage.getItem(key) || 'null'); }
    catch { return __agyPendingWrites.get(key) || null; }
}
function queueWrite(key, edit) {
    try {
        localStorage.setItem(key, JSON.stringify(edit));
        __agyPendingWrites.delete(key);
    } catch { __agyPendingWrites.set(key, edit); }
}
async function flushWrite(key, send) {
    if (typeof fetch !== 'function' || __agyActiveWrites.has(key)) return;
    const pending = pendingWrite(key);
    if (!pending) return;
    __agyActiveWrites.add(key);
    try {
        const res = await send(pending);
        if (res?.ok && JSON.stringify(pendingWrite(key)) === JSON.stringify(pending)) {
            __agyPendingWrites.delete(key);
            try { localStorage.removeItem(key); } catch {}
        }
    } catch {} finally {
        __agyActiveWrites.delete(key);
        if (pendingWrite(key) && JSON.stringify(pendingWrite(key)) !== JSON.stringify(pending)) {
            void flushWrite(key, send);
        }
    }
}

const DEFAULT_TOOLKIT_SETTINGS = {
    contextEnabled: true,
    contextShowMiniBar: true,
    contextAutoPopup: true,
    contextThreshold: 80,
    chatWidth: 'default',   // 'default' | 'wide' | 'wider' | 'full'
    panelTheme: 'native',   // 'native' | 'crossmem'
    showSearchButton: true, showMemoryButton: true, showBookmarksButton: true, showContextButton: true,
    promptNavEnabled: true,
    quotaEnabled: true,
    hideUpgradeBanner: false,
    hideLangCapsule: true,
    domTranslationEnabled: true,
    smartSearch: true,
    graphEnabled: true,
    vectorEnabled: false,
    vectorModel: 'gemma-2',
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
    merged.panelTheme = merged.panelTheme === 'crossmem' ? 'crossmem' : 'native';
    for (const key of ["showSearchButton","showMemoryButton","showBookmarksButton","showContextButton"]) merged[key] = merged[key] !== false;
    merged.promptNavEnabled = merged.promptNavEnabled !== false;
    merged.quotaEnabled = merged.quotaEnabled !== false;
    merged.hideUpgradeBanner = merged.hideUpgradeBanner === true;
    merged.hideLangCapsule = merged.hideLangCapsule === true;
    merged.domTranslationEnabled = merged.domTranslationEnabled !== false;
    merged.smartSearch = merged.smartSearch !== false;
    merged.graphEnabled = merged.graphEnabled !== false;
    merged.vectorEnabled = merged.vectorEnabled === true;
    merged.vectorModel = (merged.vectorModel === 'bge-m3') ? 'bge-m3' : 'gemma-2';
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

function pushToolkitSettingsToServer(patch) {
    if (patch) {
        const current = pendingWrite(AGY_TOOLKIT_PENDING_SYNC_KEY);
        const previous = current === 1 ? getToolkitSettings() : current;
        queueWrite(AGY_TOOLKIT_PENDING_SYNC_KEY, { ...previous, ...patch });
    }
    void flushWrite(AGY_TOOLKIT_PENDING_SYNC_KEY, pending => {
        const toolkitSettings = pending === 1 ? getToolkitSettings() : pending;
        const encoded = encodeURIComponent(JSON.stringify({ toolkitSettings }));
        return fetch(getAgyHostOrigin() + '/set-toolkit-settings?data=' + encoded, { cache: 'no-store' });
    });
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
        const changed = Object.keys(patch || {}).filter(key => Object.hasOwn(DEFAULT_TOOLKIT_SETTINGS, key));
        if (changed.length) pushToolkitSettingsToServer(Object.fromEntries(changed.map(key => [key, next[key]])));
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

async function exportActiveChatMarkdown(opts = {}) {
    const convId = getActiveConversationId();
    let md = null;

    if (convId) {
        try {
            const resp = await fetch(getAgyHostOrigin() + '/export-chat?convId=' + encodeURIComponent(convId), { cache: 'no-store' });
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
    if (opts.returnData) return { ok: true, filename, markdown: md };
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
    ['agy-toolkit-features-style', 'agy-toolkit-layout-style', 'agy-ctx-popover', 'agy-ctx-alert-toast', 'agy-star-toast', 'agy-wn-toast', 'agy-prompt-nav', 'agy-bm-popover', 'agy-bm-stage', 'agy-bm-stage-side', 'agy-search-backdrop', 'agy-search-modal', 'agy-quota-popover', 'agy-model-quota-wrap'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.remove();
    });
    document.querySelectorAll('.agy-model-quota-wrap').forEach((el) => { try { el.remove(); } catch (e) {} });

    const featStyle = document.createElement('style');
    featStyle.id = 'agy-toolkit-features-style';
    featStyle.textContent = `
        /* Compact 12x12 Split-Pane Indicator inside Context Capsule (0 extra topbar buttons!) */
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
        .agy-ctx-popover.open { display: flex; }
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
            border-color: var(--cm-emerald-bd);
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
            background: var(--cm-emerald-bg);
            border: 1px solid var(--cm-emerald-bd);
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
            background: var(--cm-emerald-bg);
            border-color: var(--cm-emerald-bd);
            color: var(--cm-emerald);
            font-weight: 600;
        }
        .agy-mini-btn.wn-cta:hover {
            background: var(--cm-pill-hover);
            border-color: var(--cm-emerald-bd);
            color: var(--cm-fg);
        }

        /* Optional Hide Upgrade to AI Ultra / Pro promo banner (React-safe, reversible) */
        html[data-agy-hide-upgrade="1"] [data-agy-upgrade-banner="1"] {
            display: none !important;
        }
        html[data-agy-hide-upgrade="1"] [data-agy-upgrade-prev-sep="1"] {
            border-bottom: none !important;
        }

        /* Topbar Search & Bookmarks Buttons (high contrast on both Light & Dark themes) */
        /* Topbar-Anchored Bookmarks & Navigator Dropdown */
        .agy-bm-popover {
            position: fixed;
            top: 40px;
            left: 16px;
            box-sizing: border-box;
            width: 360px;
            max-width: calc(100vw - 20px);
            max-height: min(460px, calc(100vh - 64px));
            padding: 0;
            gap: 0;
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
        .agy-prompt-flash {
            outline: 2px solid color-mix(in srgb, var(--cm-bm-gold,#facc15) 75%, transparent) !important;
            outline-offset: 4px;
            border-radius: 8px;
            transition: outline-color 0.6s ease;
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
            color: var(--cm-bm-gold,#facc15);
            border-color: color-mix(in srgb, var(--cm-bm-gold,#facc15) 65%, transparent);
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
            border: 1px solid color-mix(in srgb, var(--cm-bm-gold,#facc15) 42%, transparent);
            background: rgba(30, 25, 16, 0.90);
            color: var(--cm-bm-gold,#facc15);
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
            border-color: var(--cm-bm-gold,#facc15);
            background: rgba(45, 36, 18, 0.96);
            color: var(--cm-bm-gold,#facc15);
        }
        .agy-msg-bm-badge-text {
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
        .agy-quota-popover {
            position: fixed;
            z-index: 2147483645;
            width: 334px;
            display: none;
            flex-direction: column;
            gap: 11px;
            padding: 14px;
            border-radius: 16px;
            background: var(--cm-surface, #141822);
            border: 1px solid rgba(148, 163, 184, 0.16);
            box-shadow: 0 18px 42px rgba(0, 0, 0, 0.50);
            color: var(--cm-fg, #f1f5f9);
            font-size: 12.5px;
            box-sizing: border-box;
        }
        .agy-quota-popover.open {
            display: flex;
        }
    `;
    featStyle.textContent += '\n' + (window.crossmemBookmarkCss || '');
    document.head.appendChild(featStyle);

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

    // Non-blocking First-Run Onboarding Welcome Toast
    const welcomeToast = document.createElement('div');
    welcomeToast.id = 'agy-welcome-toast';
    welcomeToast.className = 'agy-ctx-alert-toast agy-star-toast';
    welcomeToast.style.borderColor = 'var(--cm-emerald-bd)';
    document.body.appendChild(welcomeToast);

    // One-Time Major Release "What's New" Feature Discovery Toast (12 languages)
    const whatsNewToast = document.createElement('div');
    whatsNewToast.id = 'agy-wn-toast';
    whatsNewToast.className = 'agy-ctx-alert-toast agy-wn-toast';
    document.body.appendChild(whatsNewToast);

    // React-safe On-Message Bookmark Overlay Stages (Main Pane + Side /btw Pane)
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

    // Topbar-Anchored Bookmarks Popover (Bookmarks-only, clean & focused)
    const bmPopover = document.createElement('div');
    bmPopover.id = 'agy-bm-popover';
    bmPopover.className = 'agy-bm-popover';
    document.body.appendChild(bmPopover);

    let lastContextData = null;
    let contextFetchFailed = false;
    let activeConvId = getActiveConversationId();
    let isLoadingContext = !!activeConvId;
    let ctxReqSeq = 0;
    const desktop = window.crossmemDesktop;
    const meterAlert = desktop.contextAlert(ctxToast, () => {
        if (getToolkitSettings().smartCompactEnabled === false) {
            navigator.clipboard.writeText('[/compact](slashCommand;compact) ').catch(() => {});
            return;
        }
        openSmartCompactPopover(document.getElementById('agy-ctx-mini-bar'));
    }, true);

    function adoptCoreContextUsage(convId, cu) {
        if (!convId || convId !== getActiveConversationId() || !cu || !cu.available) return false;
        const used = Number(cu.tokensUsed ?? cu.contextUsed ?? 0);
        const limit = Number(cu.contextLimit || 0);
        const pct = Number.isFinite(Number(cu.percent))
            ? Math.max(0, Math.min(100, Math.round(Number(cu.percent))))
            : (limit > 0 ? Math.max(0, Math.min(100, Math.round((used / limit) * 100))) : 0);
        lastContextData = {
            available: true,
            convId,
            percent: pct,
            contextUsed: used,
            contextLimit: limit,
            model: cu.modelName || cu.model || '',
            limitEstimated: !!cu.limitEstimated,
            limitUnknown: !!cu.limitUnknown,
            hasExactTokens: cu.hasExactTokens !== false,
        };
        contextFetchFailed = false;
        isLoadingContext = false;
        renderContextMiniBar();
        return true;
    }

    function renderContextMiniBar() {
        const el = document.getElementById('agy-ctx-mini-bar');
        if (!el) return;
        const cfg = getToolkitSettings();
        const convId = getActiveConversationId();
        const data = lastContextData?.convId === convId && lastContextData;
        const visible = !!(cfg.contextEnabled && cfg.contextShowMiniBar && convId && (isLoadingContext || data?.available || contextFetchFailed));
        el.classList.toggle('visible', visible);
        if (visible) {
            const chat = window.__agy_crossmem_panel?.knownTitle?.(convId);
            const title = isLoadingContext ? tk('ctxLoading') : data?.available ? [
                chat, isViewingBtwBranch() && '/btw',
                tk('ctxTitle') + ' ' + data.percent + '% (' + formatCompactTokens(data.contextUsed) + ' / ' + formatCompactTokens(data.contextLimit) + ')'
            ].filter(Boolean).join(' · ') : [
                chat, isViewingBtwBranch() && '/btw', tk('ctxTitle')
            ].filter(Boolean).join(' · ');
            desktop.paintMeter(el, { percent:data?.percent, threshold:cfg.contextThreshold, title,
                loading:isLoadingContext, unavailable:!data?.available,
                sessionKey:convId, tokensUsed:Number(data?.contextUsed || 0) });
        }
        window.__agy_sync_topbar?.();
    }

    // A single stream follows the visible conversation, including its /btw
    // children. Older hosts can still serve snapshots without this endpoint.
    let contextSubscription = null;
    let contextDisposed = false;
    let lastSideChatsPollTs = 0;
    let sideRequest = null;
    let contextRequest = null;

    function stopContextSubscription() {
        const prev = contextSubscription;
        contextSubscription = null;
        if (prev) {
            clearTimeout(prev.retry);
            prev.stream?.close();
        }
        ctxReqSeq++;
        contextRequest?.abort();
        sideRequest?.abort();
        contextRequest = sideRequest = null;
        lastSideChatsPollTs = 0;
    }

    function syncContextSubscription() {
        // Keep shell invalidations available on the welcome screen too.
        const parentId = getUrlConversationId() || '', convId = getActiveConversationId() || '';
        if (contextDisposed || document.hidden) {
            stopContextSubscription();
            return;
        }
        if (contextSubscription?.convId === convId && contextSubscription.parentId === parentId) return;
        stopContextSubscription();
        const sub = contextSubscription = { parentId, convId };
        const current = () => sub === contextSubscription && !document.hidden &&
            parentId === (getUrlConversationId() || '') && convId === (getActiveConversationId() || '');
        function recover() {
            sub.stream?.close();
            if (!current() || sub.retry) return;
            window.dispatchEvent(new Event('agy-host-offline'));
            // Recover quickly after a backend handoff, gently on older servers.
            sub.retry = setTimeout(() => {
                if (!current()) return;
                stopContextSubscription();
                syncContextSubscription();
                void pollContextUsage();
                void pollSideChatsForParent(true);
            }, sub.connected ? 1500 : 30000);
        }
        try {
            const query = new URLSearchParams({ host: 'agy', parentId, convId, since: String(Date.now()) });
            const stream = sub.stream = new EventSource(getAgyHostOrigin() + '/api/context-events?' + query);
            stream.onopen = () => {
                if (!current() || sub.retry) return;
                sub.connected = true;
                window.dispatchEvent(new Event('agy-host-online'));
            };
            stream.onerror = recover;
            stream.onmessage = event => {
                if (!current() || sub.retry) return;
                let data;
                try { data = JSON.parse(event.data); } catch { return; }
                if (data?.status) window.dispatchEvent(new Event('agy-host-changed'));
                if (data?.context && getToolkitSettings().contextEnabled) void pollContextUsage();
                if (data?.branches) void pollSideChatsForParent(true);
            };
        } catch { recover(); }
    }

    function onContextVisibilityChange() {
        if (document.hidden) return stopContextSubscription();
        if (contextDisposed) return;
        if (getActiveConversationId() !== activeConvId) return handleConversationRouteChange();
        if (contextSubscription) return;
        syncContextSubscription();
        void pollContextUsage();
        void pollSideChatsForParent(true);
    }


    function renderBtwTopbarPill() {
        const glyph = document.getElementById('agy-ctx-split-glyph');
        if (!glyph) return;
        const layout = getSplitLayoutInfo();
        const split = layout.isSplit && __agySideChatsByParent.get(getUrlConversationId())?.length;
        glyph.classList.toggle('visible', !!split);
        desktop.paintPane(glyph, split, isViewingBtwBranch(), layout.orientation === 'horizontal');
    }

    function setSelectedBtwBranch(nextSideConvId) {
        const mainId = getUrlConversationId();
        if (!mainId) return;
        const normalized = (nextSideConvId && nextSideConvId !== mainId) ? String(nextSideConvId) : null;
        const prev = __agySelectedBtwByParent.get(mainId) || null;
        if (prev === normalized) return;
        if (normalized) __agySelectedBtwByParent.set(mainId, normalized);
        else __agySelectedBtwByParent.delete(mainId);
        // Both panes remain scrollable after changing focus. Keep their
        // listeners registered until the viewport is unmounted or disposed.
        hoveredMsgItem = null;
        renderBtwTopbarPill();
        handleConversationRouteChange();
        renderQuotaPill();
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

    function buildBtwBranchStripEl(onSwitch, titleFor) {
        const mainId = getUrlConversationId();
        const list = mainId ? (__agySideChatsByParent.get(mainId) || []) : [];
        if (!mainId || !list.length) return null;
        const activeBtwId = __agySelectedBtwByParent.get(mainId) || null;
        const strip = document.createElement('div');
        strip.className = 'agy-btw-strip';

        const mainBtn = document.createElement('button');
        mainBtn.type = 'button';
        mainBtn.className = 'agy-btw-chip' + (!activeBtwId ? ' active' : '');
        const sharedSide = window.CROSSMEM_I18N?.strings?.[getSavedLanguage()] || window.CROSSMEM_I18N?.strings?.en || {};
        mainBtn.textContent = titleFor ? titleFor(mainId) : (sharedSide.cmCtxBranchMain || 'Main chat');
        if (titleFor) mainBtn.title = mainBtn.textContent;
        mainBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            setSelectedBtwBranch(null);
            onSwitch?.();
        });
        strip.appendChild(mainBtn);

        (titleFor ? list : list.slice(0, 3)).forEach((sc, idx) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'agy-btw-chip' + (activeBtwId === sc.convId ? ' active' : '');
            const pctStr = Number.isFinite(sc.percent) ? ` · ${sc.percent}%` : '';
            const title = titleFor ? titleFor(sc.convId) : sc.title;
            const shortT = title ? title.slice(0, 22) + (title.length > 22 ? '…' : '') : `#${idx + 1}`;
            b.textContent = `↳ /btw${list.length > 1 ? ` ${idx + 1}` : ''}: ${shortT}${pctStr}`;
            b.title = `${title || '/btw'}${pctStr}`;
            b.addEventListener('click', (e) => {
                e.stopPropagation();
                setSelectedBtwBranch(sc.convId);
                onSwitch?.();
            });
            strip.appendChild(b);
        });
        return strip;
    }

    async function pollSideChatsForParent(force) {
        if (contextDisposed || document.hidden) return;
        const mainId = getUrlConversationId();
        if (!mainId) {
            renderBtwTopbarPill();
            return;
        }
        const now = Date.now();
        if (!force && (sideRequest || (now - lastSideChatsPollTs) < 6000)) return;
        sideRequest?.abort();
        const request = sideRequest = new AbortController();
        lastSideChatsPollTs = now;
        try {
            const r = await fetch(getAgyHostOrigin() + '/api/side-chats?parentId=' + encodeURIComponent(mainId), { cache: 'no-store', signal: request.signal });
            if (!r.ok) return;
            const data = await r.json();
            if (request !== sideRequest || getUrlConversationId() !== mainId || data?.ok === false ||
                (data?.parentId && data.parentId !== mainId)) return;
            const list = Array.isArray(data?.sideChats) ? data.sideChats : [];
            __agySideChatsByParent.set(mainId, list);
            const curSel = __agySelectedBtwByParent.get(mainId);
            if (curSel && !list.some((x) => x.convId === curSel)) {
                __agySelectedBtwByParent.delete(mainId);
                handleConversationRouteChange();
            }
            renderBtwTopbarPill();
            window.__agy_crossmem_panel?.refreshContext();
        } catch (e) {
            // Silent on legacy backend (< v19)
        } finally {
            if (sideRequest === request) sideRequest = null;
        }
    }

    // Smart Auto-Follow: supports BOTH vertical (left/right) and horizontal (top/bottom) split layouts!
    const onBtwPaneFocusCapture = (e) => {
        try {
            const target = e && e.target;
            if (!target || typeof target.closest !== 'function') return;
            if (target.closest('#antigravity-topbar-controls, #agy-crossmem-panel, #agy-ctx-popover, #agy-bm-popover, #agy-quota-popover, #agy-chat-search-backdrop, .agy-bm-stage, #agy-msg-bm-hover, .agy-msg-bm-badge, [data-cm-bm-surface]')) return;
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

    const AGY_CTX_ICONS = {
        scissors: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>',
        star: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="flex-shrink:0;"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
    };

    const QUOTA_DEBOUNCE_MS = 8000;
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

    // Only the bucket shape, active provider and reset metadata are native.
    function quotaWindows(group) {
        const { b5h, b7d } = findQuotaBuckets(group);
        return [b5h,b7d].map((bucket,i) => {
            if (!bucket) return null;
            const raw = bucket.remaining_fraction;
            const pct = raw == null || raw === '' || !Number.isFinite(Number(raw)) ? null :
                Math.round(Math.min(1,Math.max(0,Number(raw)))*100);
            const unstarted = isQuotaResetUnstarted(bucket);
            const resetsIn = unstarted ? tk('quotaFull') : formatResetCountdown(bucket.reset_time);
            const meta = unstarted ? resetsIn : [resetsIn && tk('quotaReset', {time:resetsIn}),
                formatLocalResetTime(bucket.reset_time)].filter(Boolean).join(' · ');
            return { shortLabel:i ? '1w' : '5h', name:tk(i ? 'quota7d' : 'quota5h'), remainingPercent:pct,
                resetsAtMs:unstarted ? 0 : Date.parse(bucket.reset_time), resetsIn, meta,
                windowMinutes:(i ? AGY_QUOTA_WEEK_MS : AGY_QUOTA_FIVE_HOURS_MS)/60000 };
        }).filter(Boolean);
    }

    function renderSingleQuotaPill(wrap, modelLabel) {
        wrap.classList.toggle('is-loading', isQuotaLoading);
        wrap.setAttribute('aria-expanded', String(quotaPopover.classList.contains('open') && lastQuotaPopoverAnchorEl === wrap));
        const group = lastQuotaData?.available && selectActiveQuotaGroup(lastQuotaData.groups || [], modelLabel);
        if (!group) {
            const regionBlocked = !isQuotaLoading && lastQuotaData?.reason === 'agy_region_blocked';
            wrap.classList.toggle('is-blocked', regionBlocked);
            if (regionBlocked) {
                const shared = getCrossmemUiStrings(getSavedLanguage());
                wrap.title = shared.quotaRegionBlockedAgy || 'Google blocked the 5h/1w subscription quota check by region or VPN (agy.exe -> daily-cloudcode-pa.googleapis.com). Route agy.exe through a non-RU VPN or disable this widget. The local chat context monitor works offline.';
                wrap.setAttribute('aria-label', wrap.title);
                desktop.quotaPill(wrap, [{ shortLabel: '5h', statusText: '!' }, { shortLabel: '1w', statusText: '!' }]);
                return true;
            }
            wrap.title = tk('quotaLoading');
            desktop.quotaPill(wrap, [{shortLabel:'5h'},{shortLabel:'1w'}]);
            return isQuotaLoading;
        }
        wrap.classList.toggle('is-blocked', false);
        const windows = quotaWindows(group);
        if (!windows.some(w => w.remainingPercent != null)) return false;
        wrap.title = [group.name || tk('quotaTitle'), ...windows.map(w =>
            w.shortLabel + ' ' + (w.remainingPercent == null ? '—' : w.remainingPercent + '%') + ' (' + w.resetsIn + ')')].join(' · ');
        wrap.setAttribute('aria-label',wrap.title);
        desktop.quotaPill(wrap, windows);
        return true;
    }

    function renderQuotaPill() {
        const cfg = getToolkitSettings();
        if (cfg.quotaEnabled === false || window.__agy_quota_available === false) {
            removeQuotaPillEl();
            return;
        }
        const regionBlocked = lastQuotaData?.reason === 'agy_region_blocked';
        if (!lastQuotaData || !lastQuotaData.available || !Array.isArray(lastQuotaData.groups) || lastQuotaData.groups.length === 0) {
            if (!isQuotaLoading && !regionBlocked) {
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

    function renderQuotaPopover() {
        if (!quotaPopover.classList.contains('open')) return;
        const raw = lastQuotaData?.available && Array.isArray(lastQuotaData.groups) ? lastQuotaData.groups : [];
        const active = raw.length && selectActiveQuotaGroup(raw, getActiveModelLabelFromDom(lastActiveQuotaPopoverTrigger));
        const updated = raw.length && formatQuotaUpdatedAgo(lastQuotaData.updatedAt, Date.now());
        const curLang = getSavedLanguage();
        const shared = getCrossmemUiStrings(curLang);
        const unavailableHint = lastQuotaData?.reason === 'agy_region_blocked'
            ? (shared.quotaRegionBlockedAgy || 'Google blocked the 5h/1w subscription quota check by region or VPN (agy.exe -> daily-cloudcode-pa.googleapis.com). Route agy.exe through a non-RU VPN or disable this widget. The local chat context monitor works offline.')
            : (lastQuotaData?.reason === 'agy_sign_in_required'
                ? (shared.quotaSignInAgy || 'Sign in to AGY CLI (run "agy login" in terminal) to enable quota monitoring.')
                : (lastQuotaData?.reason === 'agy_usage_unsupported'
                    ? (shared.quotaUpdateAgyCli || 'Update AGY CLI ("agy update") to enable quota monitoring.')
                    : tk('quotaUnavailable')));
        const hint = raw.length ? [
            updated && tk('quotaUpdated', {time:updated}),
            lastQuotaData.stale && lastQuotaData.lastError && '⚠ ' + String(lastQuotaData.lastError).slice(0,32)
        ].filter(Boolean).join(' · ') : (isQuotaLoading ? tk('quotaLoading') : unavailableHint);
        const localizeQuotaGroup = (rawName) => {
            const s = String(rawName || '').trim();
            if (!s) return s;
            if (/^gemini models$/i.test(s)) return shared.quotaGroupGemini || s;
            if (/^claude and gpt models$/i.test(s)) return shared.quotaGroupClaudeGpt || s;
            return s;
        };
        const disableAction = (!raw.length && !isQuotaLoading)
            ? {
                label: shared.quotaDisableWidgetBtn || 'Disable 5h/1w quota widget',
                run: () => {
                    const next = saveToolkitSettings({ quotaEnabled: false });
                    applyToolkitSettingsUiSideEffects(next);
                    closeQuotaPopover();
                },
            }
            : null;
        desktop.quotaPanel(quotaPopover, {
            agy:true, lang: curLang, labels: shared, title:tk('quotaTitle'), hint, loading:isQuotaLoading,
            refresh:{label:tk('quotaRefresh')}, close:{label: shared.close || shared.wizClose || 'Close'},
            disable: disableAction,
            groups:raw.map(g => ({ name:localizeQuotaGroup(g.name), active:raw.length > 1 && g === active,
                description:String(g.description || '').replace(/^Models within this group:\s*/i,'').trim(),
                windows:quotaWindows(g) })),
        });
        requestAnimationFrame(() => positionQuotaPopover(lastQuotaPopoverAnchorEl));
    }

    function openQuotaPopover(anchorEl) {
        ctxPopover.classList.remove('open');
        closePromptDrawer();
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
                    ? getAgyHostOrigin() + '/quota-usage?force=1&cb=' + Date.now()
                    : getAgyHostOrigin() + '/quota-usage?cb=' + Date.now();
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

    // The host keeps only the context indicator, bookmarks and language menu.
    // Smart Compact, project memory, settings and search live in CrossMem.
    let ctxLangMode = false;
    let ctxLangPayload = null;
    let ctxChrLastConvId = '';

    let chrRequest = null;
    let chrChangeTimer;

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

    // Only trust a control inside this composer's own container. A second
    // editor or voice control cannot establish that this conversation is idle.
    function isChatBusy() {
        const input = findActiveComposerEl();
        if (!input) return undefined;
        const visible = el => el.getClientRects().length && !el.closest('[hidden], [aria-hidden="true"]')
            && getComputedStyle(el).visibility !== 'hidden';
        for (let root = input.parentElement; root && root !== document.body; root = root.parentElement) {
            if (Array.from(root.querySelectorAll('textarea, [contenteditable="true"]'))
                .some(el => el !== input && !input.contains(el) && !el.contains(input) && visible(el))) return undefined;
            let idle = false;
            for (const button of root.querySelectorAll('button, [role="button"], [role="status"][data-testid]')) {
                if (!visible(button) || button.closest('[data-testid="autoscroll-viewport"], #antigravity-topbar-controls')) continue;
                const tag = button.getAttribute('data-testid') || '';
                const rawLabel = (button.getAttribute('aria-label') || button.title || '').trim();
                const origLabel = (button.getAttribute('data-agy-orig-aria-label') || button.getAttribute('data-agy-orig-title') || '').trim();
                const combined = tag + ' ' + rawLabel + ' ' + origLabel;
                if (/^(?:voice-end-button|voice-call-end)$/i.test(tag)) return true;
                if (/^voice-start-button$/i.test(tag)) { idle = true; continue; }
                if (/voice|audio|record|dictat|mic\b|запис|диктов|голос|микрофон/i.test(combined)) continue;
                const matchesStop = s => s && (/(?:^(?:stop(?: (?:generating|generation|response))?|stopping(?:\.{3}|…)?|cancel (?:response|generation)|остановить(?: (?:генерацию|ответ))?|остановка(?:\.{3}|…)?|отменить (?:ответ|генерацию))(?:$|\s*(?:[(⌘⌃⏎↵]|esc\b|ctrl\b)))|(?:^(?:cancel|отменить|отмена)\s*[(⌘⌃])/i.test(s));
                if (/^(?:input-cancel-button|chat-composer-stop|send-button-loading|send-button-pending|(?:stop-button|stop-generation|stop-generating|stop-response|cancel-generation)(?:-button)?)$/i.test(tag)
                    || matchesStop(rawLabel) || matchesStop(origLabel)) return true;
                const matchesSend = s => s && /^(?:send(?: (?:message|prompt))?|submit(?: message)?|отправить(?: (?:сообщение|запрос|немедленно))?)(?:$|\s*(?:[(⌘⌃⏎↵]|enter\b|ctrl\b|cmd\b))/i.test(s);
                if (/^(?:send|send-message|submit)(?:-button)?$/i.test(tag)
                    || (button.classList?.contains('agy-send-button') && !/^send-button-loading$/i.test(tag))
                    || button.getAttribute('type') === 'submit'
                    || matchesSend(rawLabel) || matchesSend(origLabel)) idle = true;
            }
            if (idle) return false;
            if (root.matches('form, [data-testid="chat-composer"], [data-testid="composer"], [data-testid="agent-input-box"]')) break;
        }
        return undefined;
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

    function clearActiveComposerEl(box) {
        if (!box) return false;
        try {
            box.focus();
            if (box.tagName === 'TEXTAREA' || box.tagName === 'INPUT') {
                const proto = Object.getOwnPropertyDescriptor(
                    box.tagName === 'INPUT' ? window.HTMLInputElement.prototype : window.HTMLTextAreaElement.prototype,
                    'value'
                );
                if (proto && proto.set) proto.set.call(box, '');
                else box.value = '';
                box.dispatchEvent(new Event('input', { bubbles: true }));
                return true;
            }
            const cur = String(box.innerText || box.textContent || '').replace(/\u200B/g, '').trim();
            if (!cur) return true;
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
            if (!deleted || String(box.innerText || box.textContent || '').replace(/\u200B/g, '').trim()) {
                try {
                    const isMac = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || '');
                    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', ctrlKey: !isMac, metaKey: isMac, bubbles: true, cancelable: true }));
                    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', code: 'Backspace', bubbles: true, cancelable: true }));
                } catch (e) {}
                if (String(box.innerText || box.textContent || '').replace(/\u200B/g, '').trim()) {
                    box.textContent = '';
                    box.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' }));
                }
            }
            return true;
        } catch (e) {
            return false;
        }
    }

    function findActiveComposerSendButton(box) {
        if (!box) return null;
        const visible = el => el.getClientRects().length && !el.closest('[hidden], [aria-hidden="true"]')
            && getComputedStyle(el).visibility !== 'hidden';
        const matchesSend = s => s && /^(?:send(?: (?:message|prompt))?|submit(?: message)?|отправить(?: (?:сообщение|запрос|немедленно))?)(?:$|\s*(?:[(⌘⌃⏎↵]|enter\b|ctrl\b|cmd\b))/i.test(s);
        for (let root = box.parentElement; root && root !== document.body; root = root.parentElement) {
            if (Array.from(root.querySelectorAll('textarea, [contenteditable="true"]'))
                .some(el => el !== box && !box.contains(el) && !el.contains(box) && visible(el))) return null;
            for (const button of root.querySelectorAll('button, [role="button"]')) {
                if (!visible(button) || button.disabled || button.getAttribute('aria-disabled') === 'true'
                    || button.closest('[data-testid="autoscroll-viewport"], #antigravity-topbar-controls')) continue;
                const tag = button.getAttribute('data-testid') || '';
                const rawLabel = (button.getAttribute('aria-label') || button.title || '').trim();
                const origLabel = (button.getAttribute('data-agy-orig-aria-label') || button.getAttribute('data-agy-orig-title') || '').trim();
                if (/voice|audio|record|dictat|mic\b|запис|диктов|голос|микрофон|cancel|stop|останов|отмен/i.test(tag + ' ' + rawLabel + ' ' + origLabel)) continue;
                if (/^(?:(?:composer-|input-|chat-)?(?:send|submit)(?:-message)?(?:-button)?)$/i.test(tag)
                    || (button.classList?.contains('agy-send-button') && !/^send-button-loading$/i.test(tag))
                    || button.getAttribute('type') === 'submit'
                    || /^(?:send|submit|отправить)\b/i.test(rawLabel)
                    || /^(?:send|submit|отправить)\b/i.test(origLabel)
                    || matchesSend(rawLabel) || matchesSend(origLabel)) {
                    return button;
                }
            }
            if (root.matches('form, [data-testid="chat-composer"], [data-testid="composer"], [data-testid="agent-input-box"]')) break;
        }
        return null;
    }

    function composerHasAttachments(box) {
        if (!box) return false;
        for (let root = box.parentElement; root && root !== document.body; root = root.parentElement) {
            if (root.querySelector('[data-attachment-id], [data-composer-attachment-pill], [data-testid*="attachment" i]')) return true;
            if (root.matches('form, [data-testid="chat-composer"], [data-testid="composer"], [data-testid="agent-input-box"]')) break;
        }
        return false;
    }

    function insertTextIntoActiveComposer(text, opts = {}) {
        try {
            const box = findActiveComposerEl();
            if (!box) return false;
            const rawText = String(text || '');
            const isSlashCompact = opts.raw !== true && (opts.asSlashCompact === true || /^\/compact(?:\s|$)/i.test(rawText.trim()));
            const scheduleAutoSendIfRequested = () => {
                if (!opts.autoSend) return;
                const attempt = (retry) => {
                    setTimeout(() => {
                        try {
                            if (contextDisposed || !box.isConnected || isChatBusy() === true) return;
                            const curTxt = (box.tagName === 'TEXTAREA' || box.tagName === 'INPUT')
                                ? String(box.value || '')
                                : String(box.innerText || box.textContent || '');
                            if (!curTxt.trim() || curTxt.includes('(slashCommand;compact)')) {
                                if (retry < 2) attempt(retry + 1);
                                return;
                            }
                            const sendBtn = findActiveComposerSendButton(box);
                            if (sendBtn) {
                                sendBtn.click();
                                return;
                            }
                            if (retry < 2) {
                                attempt(retry + 1);
                                return;
                            }
                            box.focus();
                            box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
                        } catch (err) {}
                    }, retry === 0 ? 90 : 120);
                };
                attempt(0);
            };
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
                scheduleAutoSendIfRequested();
                return true;
            }
            const clearComposerBeforePaste = () => clearActiveComposerEl(box);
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
                        return (scheduleAutoSendIfRequested(), true);
                    }
                } catch (err) {}
            }
            // 2) Line-by-line execCommand fallback (plain text only — never dump raw scope-item syntax)
            if (document.execCommand) {
                const lines = safePlainText.split(/\r?\n/);
                if (lines.length === 1) {
                    if (document.execCommand('insertText', false, lines[0])) { scheduleAutoSendIfRequested(); return true; }
                } else {
                    let anyOk = false;
                    for (let i = 0; i < lines.length; i++) {
                        if (i > 0) document.execCommand('insertLineBreak', false);
                        if (lines[i] && document.execCommand('insertText', false, lines[i])) anyOk = true;
                    }
                    if (anyOk) { scheduleAutoSendIfRequested(); return true; }
                }
            }
            box.innerText = safePlainText;
            box.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: safePlainText }));
            scheduleAutoSendIfRequested();
            return true;
        } catch (e) {
            return false;
        }
    }

    function getCrossmemUiStrings(lang) {
        const code = lang || (typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'en');
        const all = window.CROSSMEM_I18N?.strings;
        return (all && (all[code] || all.en)) || {};
    }

    function fmtSharedTpl(tpl, vars) {
        let out = String(tpl || '');
        if (vars && typeof vars === 'object') {
            for (const [k, v] of Object.entries(vars)) out = out.replaceAll('{' + k + '}', String(v ?? ''));
        }
        return out;
    }

    function renderLangMenuInsidePopover() {
        const payload = ctxLangPayload;
        if (!payload) return;
        ctxPopover.classList.add('is-lang-menu');
        positionDropdownUnderAnchor(ctxPopover, payload.anchorEl, 244);
        ctxPopover.replaceChildren();
        const titleEl = document.createElement('div');
        titleEl.className = 'agy-lang-drop-title';
        titleEl.textContent = payload.title || 'Interface Language';
        ctxPopover.appendChild(titleEl);
        // Тумблер отключения перевода DOM (удобно, когда включён нативный русский в AntiGravity)
        const domEnabled = getToolkitSettings().domTranslationEnabled !== false;
        const domToggleRow = document.createElement('button');
        domToggleRow.type = 'button';
        domToggleRow.className = 'agy-lang-dom-toggle-row';
        domToggleRow.setAttribute('aria-pressed', String(domEnabled));
        const domLabel = document.createElement('span');
        domLabel.className = 'agy-lang-dom-toggle-label';
        domLabel.textContent = payload.domToggleLabel || tk('domTranslationToggle');
        const domSwitch = document.createElement('span');
        domSwitch.className = 'agy-lang-switch' + (domEnabled ? ' on' : '');
        domToggleRow.append(domLabel, domSwitch);
        domToggleRow.addEventListener('click', (e) => {
            e.stopPropagation();
            const nextVal = !(getToolkitSettings().domTranslationEnabled !== false);
            if (typeof payload.onToggleDomTranslation === 'function') {
                payload.onToggleDomTranslation(nextVal);
            } else {
                saveToolkitSettings({ domTranslationEnabled: nextVal });
            }
            payload.domTranslationEnabled = nextVal;
            renderLangMenuInsidePopover();
        });
        ctxPopover.appendChild(domToggleRow);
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

    function syncProjectMemoryTopbarVisibility(explicitVal) {
        const enabled = explicitVal !== undefined
            ? Boolean(explicitVal)
            : (getToolkitSettings().projectMemoryEnabled === true);
        const btn = document.getElementById('agy-chronicle-topbar-btn');
        if (btn) {
            btn.classList.toggle('visible', enabled);
        }
        if (enabled && explicitVal === true) {
            void loadChronicleData(true);
        }
        return enabled;
    }
    window.__agy_sync_pm_visibility = syncProjectMemoryTopbarVisibility;

    function isWatcherBusyForProject(watcher, activeProjectKey, activeSessionUid = '') {
        const w = watcher || {};
        if (!activeProjectKey || !activeSessionUid) return false;
        const busy = w.crystallizing === true || (w.crystallizing === undefined && w.running);
        if (!busy) return false;
        if (w.activeSessionUid) return w.activeSessionUid === activeSessionUid;
        return !w.activeProjectKey || w.activeProjectKey === activeProjectKey;
    }

    let lastAgySetupPending = false;
    let lastAgyUsageValue = null;
    let agyWelcomeShownInSession = false;

    function syncChronicleTopbarBadge(count, isAutoOn = false, isSyncing = false, projLabel = '', injectMode = 'on_demand', lastHook = null, setupPending = false) {
        const btn = document.getElementById('agy-chronicle-topbar-btn');
        const n = Math.max(0, Number(count || 0));
        if (btn) {
            const autoInject = Boolean(isAutoOn && injectMode !== 'on_demand');
            const hookTs = Number(lastHook?.ts || 0);
            const shared = getCrossmemUiStrings();
            desktop.paintMemory(btn, {
                count: n,
                busy: isSyncing,
                hookTs,
                setupNeeded: Boolean(setupPending),
                setupLabel: shared.setupShortBadge || 'Set up',
                mode: !isAutoOn ? 'mode-pause' : autoInject ? '' : 'mode-rec',
            });
            if (projLabel === '__no_chat__') {
                btn.title = shared.pmTtNoChat
                    || 'Project Memory: no active chat\nOpen a conversation or click to browse projects';
                btn.setAttribute('aria-label', btn.title);
                return;
            }
            const cleanLbl = !projLabel || projLabel === 'Global / No Workspace'
                ? (shared.noWorkspaceShort || 'no workspace')
                : projLabel;
            const modeLabel = isSyncing
                ? (shared.pmModeAnalyzing || 'analyzing')
                : (autoInject
                    ? (injectMode === 'session_start'
                        ? (shared.pmModeStart || 'record + session start')
                        : (shared.pmModeEveryTurn || 'record + every turn'))
                    : (isAutoOn
                        ? (shared.pmModeRecordOnly || 'record only')
                        : (shared.pmModePaused || 'paused')));
            const hookLine = hookTs > 0
                ? '\n' + fmtSharedTpl(
                    shared.pmTtSentLine || 'Sent to agent: {p1} focus · {p2} background · {time}',
                    { p1: Number(lastHook.p1 || 0), p2: Number(lastHook.p2 || 0), time: formatShortTime(hookTs) }
                )
                : '';
            btn.title = fmtSharedTpl(
                shared.pmTtActive || 'Project Memory: "{label}" ({mode})\nIn focus: {n}',
                { label: cleanLbl, mode: modeLabel, n }
            ) + hookLine;
            btn.setAttribute('aria-label', btn.title);
        }
    }

    // Native pen badge stays live even while the shared UI is closed.
    function scheduleChronicleRefresh() {
        clearTimeout(chrChangeTimer);
        if (contextDisposed || document.hidden || !getToolkitSettings().projectMemoryEnabled) return;
        chrChangeTimer = setTimeout(loadChronicleData, 180);
    }
    async function loadChronicleData() {
        if (contextDisposed || document.hidden || !syncProjectMemoryTopbarVisibility()) return;
        clearTimeout(chrChangeTimer);
        chrRequest?.abort();
        const req = chrRequest = new AbortController();
        const convId = getActiveConversationId() || '';
        ctxChrLastConvId = convId;
        try {
            const qs = '?convId=' + encodeURIComponent(convId) + '&projectKey=current&badge=1';
            const r = await fetch(getAgyHostOrigin() + '/api/crossmem/chronicle' + qs, { cache: 'no-store', signal:req.signal });
            const d = await r.json();
            if (req !== chrRequest || contextDisposed) return;
            if (!r.ok || !d.ok) throw new Error(d?.error || ('HTTP ' + r.status));
            if (convId !== (getActiveConversationId() || '')) return;
            const hsBusy = !d.noActiveChat && isHsBusyStatus(d.historySyncState?.status);
            const cliActiveCount = Array.isArray(d.providerSettings?.routing?.cliEnabled) ? d.providerSettings.routing.cliEnabled.length : 0;
            const autoOn = Boolean(((d.providerMode && d.providerMode !== 'off') || cliActiveCount > 0) && d.recordEnabled !== false);
            const watcherBusyHere = !d.noActiveChat && isWatcherBusyForProject(d.watcher, d.activeProjectKey, convId ? ('agy:' + convId) : '');
            const running = Boolean(watcherBusyHere || hsBusy);
            lastAgySetupPending = Boolean(d.setupPending);
            if (d.usageValue && typeof d.usageValue === 'object') {
                lastAgyUsageValue = d.usageValue;
                if (d.usageValue.alreadyDone || d.usageValue.triggerReason === 'already_done') {
                    if (!getToolkitSettings().starPromptDone) saveToolkitSettings({ starPromptDone: true }, { fromHydration: true });
                    cancelStarPromptTimers();
                    starToast.classList.remove('visible');
                } else if (d.usageValue.due && !starPromptShownInSession && !getToolkitSettings().starPromptDone) {
                    scheduleStarPrompt(4000);
                }
            }
            syncChronicleTopbarBadge(
                d.noActiveChat ? 0 : (d.viewTotals?.focus ?? d.counts?.plane1 ?? 0),
                autoOn,
                running,
                d.noActiveChat ? '__no_chat__' : (d.activeProjectLabel || ''),
                d.injectMode || 'on_demand',
                d.noActiveChat ? null : (d.lastHookInjection || null),
                lastAgySetupPending
            );
            if (d.welcomeDue === true && !agyWelcomeShownInSession) {
                maybeShowAgyWelcomeToast();
            } else if (!d.welcomeDue && welcomeToast.classList.contains('visible')) {
                welcomeToast.classList.remove('visible');
            }
        } catch (err) {
            if (req === chrRequest && !contextDisposed) document.getElementById('agy-chronicle-topbar-btn')?.classList.remove('rec-sync');
        } finally {
            if (req === chrRequest) chrRequest = null;
        }
    }

    function refreshContextUi() {
        if (ctxLangMode && ctxPopover.classList.contains('open')) renderLangMenuInsidePopover();
        window.__agy_crossmem_panel?.refreshContext();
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
            window.__agy_crossmem_panel?.isOpen() ||
            ctxToast.classList.contains('visible') ||
            starToast.classList.contains('visible') ||
            welcomeToast.classList.contains('visible') ||
            whatsNewToast.classList.contains('visible') ||
            !!document.querySelector('[data-cm-bm-surface]:not([hidden])') ||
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
                    const resp = await fetch(getAgyHostOrigin() + '/localization.js?bridge=3&cb=' + Date.now(), { cache: 'no-store' });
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
        const uid = getActiveConversationId();
        const lang = getSavedLanguage();
        const shared = window.CROSSMEM_I18N?.strings?.[lang] || {};
        const shown = meterAlert.update({
            uid, epoch:data?.compactionAnchor, threshold:cfg.contextThreshold, pct:data?.percent,
            used:data?.contextUsed, limit:data?.contextLimit,
            enabled:cfg.contextEnabled && cfg.contextAutoPopup &&
                !cfg.contextShowMiniBar && !!document.querySelector('[data-testid="autoscroll-viewport"]'),
            available:!isLoadingContext && data?.available && uid === data.convId,
            labels:{ ctxAlertTitle:tk('ctxAlertTitle'), ctxAlertBody:shared.ctxAlertBody || tk('ctxAlertBody'),
                ctxAlertCompact:cfg.smartCompactEnabled === false ? tk('ctxCopyCompact') : (shared.ctxAlertCompact || tk('scHeaderTitle')), ctxAlertDismiss:tk('ctxDismiss'), close:tk('close') }
        });
        if (shown) positionDropdownUnderAnchor(ctxToast, null, 332);
    }

    // One-time polite GitHub Star prompt (localized in all 12 languages, shown after 3 days of active use, persisted forever on any action)
    const AGY_STAR_MIN_AGE_MS = 72 * 60 * 60 * 1000; // 3 days (72 hours)
    let starPromptTimer = null;
    let starPromptRetries = 0;
    let starPromptShownInSession = false;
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

    const agyRepoUrl = 'https://github.com/' + ((typeof AGY_GITHUB_REPO === 'string' && AGY_GITHUB_REPO)
        ? AGY_GITHUB_REPO
        : 'WiseYaroslav28/antigravity-features-v2');
    const cmRepoUrl = 'https://github.com/WiseYaroslav28/crossmem';

    const welcomeCard = desktop.welcomeToast({
        container: welcomeToast,
        agy: true,
        onDismiss: () => dismissWelcomeToastAgy(true),
        onStart: () => {
            dismissWelcomeToastAgy(false);
            const btn = document.getElementById('agy-chronicle-topbar-btn') || document.getElementById('antigravity-version-btn');
            window.__agy_crossmem_panel?.open('wizard', btn, { forceOpen: true });
        },
    });

    const starCard = desktop.starToast({
        container: starToast,
        agy: true,
        primaryRepoUrl: agyRepoUrl,
        secondaryRepoUrl: cmRepoUrl,
        primaryRepoLabel: 'AntiGravity Features',
        secondaryRepoLabel: 'CrossMem',
        onDismiss: ({ openRepo, openBoth, repoUrl, secondaryRepoUrl, thanksMs }) => {
            if (openBoth) {
                openExternalUrl(repoUrl);
                setTimeout(() => openExternalUrl(secondaryRepoUrl), 220);
            } else if (openRepo && repoUrl) {
                openExternalUrl(repoUrl);
            }
            dismissStarPromptForever(thanksMs || 0);
        },
    });

    function cancelStarPromptTimers() {
        if (starPromptTimer) {
            clearTimeout(starPromptTimer);
            starPromptTimer = null;
        }
        starCard.cancelTimers();
    }

    function dismissWelcomeToastAgy(deferWizard) {
        agyWelcomeShownInSession = true;
        welcomeCard.hide();
        syncNativePortalOverlay();
        try {
            fetch(getAgyCoreOrigin() + '/api/ui-prefs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    targetIde: 'agy',
                    welcomeDismissed: true,
                    ...(deferWizard ? { wizardDeferred: true } : {}),
                }),
            }).then(() => scheduleChronicleRefresh()).catch(() => {});
        } catch (e) {}
    }

    function renderAgyWelcomeToast(positionFn = null) {
        welcomeCard.update({
            show: true,
            labels: getCrossmemUiStrings(),
            position: positionFn,
        });
    }

    function maybeShowAgyWelcomeToast() {
        if (typeof window === 'undefined' || window.self !== window.top) return;
        if (agyWelcomeShownInSession || document.hidden || isAnyAgyPopupOpen() || hasVisibleBlockingModal()) return;
        const controlsEl = document.getElementById('antigravity-topbar-controls');
        if (!controlsEl || controlsEl.getBoundingClientRect().width <= 0) return;
        agyWelcomeShownInSession = true;
        renderAgyWelcomeToast((el) => positionDropdownUnderAnchor(el, document.getElementById('agy-chronicle-topbar-btn') || controlsEl, 340));
    }

    function dismissStarPromptForever(showThanksMs) {
        cancelStarPromptTimers();
        saveToolkitSettings({ starPromptDone: true });
        try {
            fetch(getAgyCoreOrigin() + '/api/ui-prefs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ starPromptDone: true }),
            }).catch(() => {});
        } catch (e) {}
        if (showThanksMs > 0) {
            starCard.showThanks(tk('starThanks'), showThanksMs);
        } else {
            starCard.hide();
        }
    }

    function renderStarToast(positionFn = null) {
        const shared = getCrossmemUiStrings();
        const bodyTxt = desktop.formatStarReceipt(lastAgyUsageValue, shared, {
            includeDualHint: true,
            fallbackBody: tk('starBody'),
        });
        starCard.update({
            show: true,
            both: true,
            labels: {
                ...shared,
                starToastTitle: tk('starTitle') || shared.starToastTitle,
                starAlready: tk('starAlready') || shared.starAlready,
            },
            body: bodyTxt,
            position: positionFn,
        });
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
            if (lastAgySetupPending) return;
            if (lastAgyUsageValue && typeof lastAgyUsageValue === 'object') {
                if (!lastAgyUsageValue.due) return;
            } else {
                const elapsedMs = now - cfg.firstSeenAt;
                if (elapsedMs < AGY_STAR_MIN_AGE_MS) {
                    const remainingMs = AGY_STAR_MIN_AGE_MS - elapsedMs;
                    if (remainingMs <= 6 * 60 * 60 * 1000) {
                        scheduleStarPrompt(remainingMs + 5000);
                    }
                    return;
                }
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
            renderStarToast((el) => positionDropdownUnderAnchor(el, controlsEl, 348));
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
                <span class="agy-star-toast-title"><span style="color:var(--cm-emerald);">✨</span><span>${wnText('title')}</span></span>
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

    async function pollContextUsage(showLoadingMinMs = 0) {
        if (contextDisposed) return;
        contextRequest?.abort();
        contextRequest = null;
        const mySeq = ++ctxReqSeq;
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
            window.__agy_crossmem_panel?.refreshContext();
            ctxToast.classList.remove('visible');
            if (ctxChrLastConvId) {
                void loadChronicleData();
            }
            return;
        }
        const request = contextRequest = new AbortController();
        const startedAt = Date.now();
        const tryCoreFallback = async () => {
            try {
                const coreResp = await fetch(getAgyCoreOrigin() + '/api/status?host=agy&session=' + encodeURIComponent('agy:' + convId), { cache: 'no-store', signal: request.signal });
                if (mySeq !== ctxReqSeq || getActiveConversationId() !== convId) return true;
                if (!coreResp.ok) return false;
                const coreData = await coreResp.json();
                if (mySeq !== ctxReqSeq || getActiveConversationId() !== convId) return true;
                if (coreData?.runtimePorts && typeof window.__agy_adopt_runtime_ports === 'function') {
                    window.__agy_adopt_runtime_ports(coreData.runtimePorts);
                }
                if (coreData?.contextUsage?.available) {
                    adoptCoreContextUsage(convId, coreData.contextUsage);
                    window.__agy_crossmem_panel?.refreshContext();
                    maybeTriggerThresholdToast(lastContextData);
                    return true;
                }
                if (coreData?.ok) {
                    contextFetchFailed = false;
                    isLoadingContext = false;
                    lastContextData = { convId, available: false };
                    renderContextMiniBar();
                    window.__agy_crossmem_panel?.refreshContext();
                    return true;
                }
                return false;
            } catch {
                return false;
            }
        };
        try {
            const resp = await fetch(getAgyHostOrigin() + '/context-usage?convId=' + encodeURIComponent(convId), { cache: 'no-store', signal: request.signal });
            if (mySeq !== ctxReqSeq || getActiveConversationId() !== convId) return;
            if (!resp.ok) {
                if (await tryCoreFallback()) return;
                contextFetchFailed = true;
                isLoadingContext = false;
                renderContextMiniBar();
                window.__agy_crossmem_panel?.refreshContext();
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
            contextFetchFailed = false;
            isLoadingContext = false;
            lastContextData = data?.convId === convId ? data : null;
            renderContextMiniBar();
            window.__agy_crossmem_panel?.refreshContext();
            const activeCidForChr = getActiveConversationId() || '';
            if (activeCidForChr && activeCidForChr !== ctxChrLastConvId) {
                void loadChronicleData();
            }
            maybeTriggerThresholdToast(lastContextData);
            if (lastContextData) maybeScheduleQuotaOnContextGrowth(lastContextData);
        } catch (e) {
            if (mySeq !== ctxReqSeq || getActiveConversationId() !== convId) return;
            if (e && e.name === 'AbortError') return;
            if (await tryCoreFallback()) return;
            contextFetchFailed = true;
            isLoadingContext = false;
            renderContextMiniBar();
            window.__agy_crossmem_panel?.refreshContext();
        } finally {
            if (contextRequest === request) contextRequest = null;
        }
    }

    let bookmarkScope = '';
    let hoveredMsgItem = null;
    let hoverHideTimer = null;
    let vpResizeObserver = null;
    let overlayRafId = 0;
    const badgeNodeMap = new Map(); // key -> HTMLElement

    function closePromptDrawer() {
        bmPopover.classList.remove('open');
        document.getElementById('agy-bm-topbar-btn')?.setAttribute('aria-expanded', 'false');
        bookmarkScope = '';
    }

    // The browser mirror survives offline use. CrossMem owns its queue, writes
    // and reconciliation. Only storage and the local control port are native.
    let bookmarkRaw, bookmarkSnapshot;
    function loadAllBookmarksStore() {
        const raw = localStorage.getItem(AGY_BOOKMARKS_KEY);
        if (raw === bookmarkRaw) return bookmarkSnapshot;
        const parsed = JSON.parse(raw || '{}');
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Error('Invalid bookmark mirror');
        bookmarkRaw = raw;
        return bookmarkSnapshot = parsed;
    }
    function saveAllBookmarksStore(store, mirrorNative = true) {
        const serialized = JSON.stringify(store);
        localStorage.setItem(AGY_BOOKMARKS_KEY, serialized);
        bookmarkRaw = serialized;
        bookmarkSnapshot = store;
        if (mirrorNative && serialized.length <= 48000 && typeof writeAgyNativeStorage === 'function') {
            try { writeAgyNativeStorage({ agy_bookmarks_v1: serialized }); } catch {}
        }
    }
    const bookmarkMirror = window.createCrossmemBookmarkMirror({
        read: loadAllBookmarksStore, write: saveAllBookmarksStore,
        pending: () => pendingWrite(AGY_BOOKMARKS_PENDING_SYNC_KEY),
        queue: value => queueWrite(AGY_BOOKMARKS_PENDING_SYNC_KEY, value),
        clear() {
            __agyPendingWrites.delete(AGY_BOOKMARKS_PENDING_SYNC_KEY);
            try { localStorage.removeItem(AGY_BOOKMARKS_PENDING_SYNC_KEY); } catch {}
        },
        async receive() {
            const res = await fetch(getAgyHostOrigin() + '/bookmarks', { cache: 'no-store', signal: AbortSignal.timeout(3800) });
            return res.ok ? res.json() : null;
        },
        async send(data) {
            const res = await fetch(getAgyHostOrigin() + '/bookmarks', {
                method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify(data), signal: AbortSignal.timeout(3800),
            });
            return res.ok;
        },
        changed: syncPromptNavigator,
        onError(_code, refs) {
            if (refs.some(ref => ref.startsWith(getActiveConversationId() + '::'))) bp.syncPending();
        },
    });
    function getConvBookmarks(scope) {
        return Object.fromEntries(bookmarks.itemsIn(scope).map(item => [item.id, item]));
    }
    const confirmedOrphanBookmarks = new Set();

    function resolveBookmarkViewport(scope) {
        const info = getSplitLayoutInfo();
        if (info.isSplit && scope && scope === resolvePaneConvId(1)) {
            return info.panes[info.panes.length - 1]?.el || getActiveChatViewport();
        }
        return (info.isSplit ? info.panes[0]?.el : null) || getActiveChatViewport();
    }

    function findAgyBookmarkMessage(item, allItems) {
        if (!item || !Array.isArray(allItems) || !allItems.length) return null;
        const wantKey = String(item.messageKey || item.id || '');
        if (wantKey) {
            const exact = allItems.find((m) => m.key === wantKey);
            if (exact) return exact;
            const baseKey = wantKey.split('#')[0];
            if (baseKey) {
                const sameHash = allItems.filter((m) => m.key.split('#')[0] === baseKey);
                if (sameHash.length === 1) return sameHash[0];
            }
        }
        const rawAnchor = String(item.anchorText || item.preview || '').trim();
        const normAnchor = normalizeSearchHitText(rawAnchor);
        if (normAnchor.length < 4) return null;
        const wantRole = (item.role === 'user' || item.native?.role === 'user') ? 'user' : 'agent';
        for (let i = 0; i < allItems.length; i++) {
            const m = allItems[i];
            if (!m || m.role !== wantRole) continue;
            const normMsg = normalizeSearchHitText(m.text || m.el?.textContent || '');
            if (!normMsg) continue;
            if (normMsg === normAnchor) return m;
            if (normAnchor.length >= 12 && normMsg.startsWith(normAnchor.slice(0, 72))) return m;
            if (normAnchor.length >= 18 && normMsg.includes(normAnchor.slice(0, 60))) return m;
        }
        return null;
    }

    function highlightAgyBookmarkEl(target, instant = false) {
        if (!target || !target.isConnected) return false;
        try {
            target.scrollIntoView({ behavior: instant ? 'auto' : 'smooth', block: 'center' });
            target.classList.remove('agy-prompt-flash');
            void target.offsetWidth;
            target.classList.add('agy-prompt-flash');
            setTimeout(() => {
                try { target.classList.remove('agy-prompt-flash'); } catch (e) {}
            }, 1400);
            scheduleOverlayUpdate();
            return true;
        } catch (e) {
            return false;
        }
    }

    function bookmarkMessageData(scope, message) {
        if (!scope || !message?.el?.isConnected) return null;
        const vp = message.viewport || resolveBookmarkViewport(scope);
        const maxScroll = vp ? Math.max(0, (vp.scrollHeight || 0) - (vp.clientHeight || 0)) : 0;
        const scrollRatio = (vp && maxScroll > 8)
            ? Math.round(Math.max(0, Math.min(1, (vp.scrollTop || 0) / maxScroll)) * 10000) / 10000
            : undefined;
        return {
            scope, messageKey: message.key, anchorText: String(message.text || '').slice(0, 120),
            role: message.role === 'agent' ? 'assistant' : 'user',
            native: scrollRatio !== undefined ? { role: message.role, scrollRatio } : { role: message.role },
        };
    }

    function visibleBookmarkMessage() {
        const viewport = getActiveChatViewport();
        if (!viewport || !viewport.isConnected) return null;
        const rect = viewport.getBoundingClientRect();
        const top = Math.max(0, rect.top);
        const bottom = Math.min(window.innerHeight, rect.bottom);
        if (bottom <= top) return null;
        const center = top + (bottom - top) * 0.45;
        let closest = null;
        let best = Infinity;
        for (const message of collectAllChatMessages(viewport).allItems) {
            const r = message.el.getBoundingClientRect();
            if (!r.width || !r.height || r.bottom <= top || r.top >= bottom ||
                r.right <= rect.left || r.left >= rect.right) continue;
            const distance = Math.abs((Math.max(r.top, top) + Math.min(r.bottom, bottom)) / 2 - center);
            if (distance < best) { closest = message; best = distance; }
        }
        return closest;
    }

    function bookmarkIsCurrent(scope) {
        return scope === getActiveConversationId() ||
            (scope === getUrlConversationId() + '__btw' && scope === resolvePaneConvId(1));
    }
    const bookmarks = window.createCrossmemBookmarkStore({
        source: 'agy', adapter: bookmarkMirror, current: bookmarkIsCurrent,
        changed: syncPromptNavigator, onError: code => bp.error(code),
    });
    const bp = window.createCrossmemBookmarks({
        store: bookmarks, container: bmPopover, lang: () => getSavedLanguage(), maxNoteLength: 80, onClose: closePromptDrawer,
        capture: () => bookmarkMessageData(bookmarkScope, visibleBookmarkMessage()),
        onJump(item) {
            if (!item || item.orphan || !bookmarkIsCurrent(item.scope)) return false;
            const targetScope = item.scope;
            const vpNow = resolveBookmarkViewport(targetScope);
            const direct = vpNow && findAgyBookmarkMessage(item, collectAllChatMessages(vpNow).allItems)?.el;
            if (direct?.isConnected) {
                confirmedOrphanBookmarks.delete(targetScope + '::' + item.id);
                highlightAgyBookmarkEl(direct);
                closePromptDrawer();
                return true;
            }
            if (!vpNow || typeof window.seekCrossmemVirtualBookmark !== 'function') return false;
            closePromptDrawer();
            void window.seekCrossmemVirtualBookmark({
                scrollRatio: item.native?.scrollRatio,
                isAlive: () => !contextDisposed && bookmarkIsCurrent(targetScope),
                getScroller: () => resolveBookmarkViewport(targetScope),
                findTarget: (scroller) => findAgyBookmarkMessage(item, collectAllChatMessages(scroller).allItems)?.el || null,
                onFound: (el) => {
                    confirmedOrphanBookmarks.delete(targetScope + '::' + item.id);
                    highlightAgyBookmarkEl(el, true);
                },
                onNotFound: () => {
                    confirmedOrphanBookmarks.add(targetScope + '::' + item.id);
                    bp.error('BOOKMARK_ORPHAN');
                    if (bmPopover.classList.contains('open')) syncPromptNavigator();
                },
            });
            return true;
        },
    });

    function handleConversationRouteChange() {
        const nextConvId = getActiveConversationId();
        if (contextDisposed || (nextConvId === activeConvId &&
            (!contextSubscription || contextSubscription.parentId === (getUrlConversationId() || '')))) return;
        confirmedOrphanBookmarks.clear();
        syncContextSubscription();
        void pollSideChatsForParent(true);
        bp.reset();
        closePromptDrawer();
        window.__agy_crossmem_panel?.onRouteChange();
        activeConvId = nextConvId;
        lastContextData = null;
        contextFetchFailed = false;
        ctxReqSeq++;
        hoveredMsgItem = null;
        bmHoverBtn.classList.remove('visible');
        ctxToast.classList.remove('visible');
        applyToolkitLayoutCss();

        const cfg = getToolkitSettings();
        if (nextConvId && cfg.contextEnabled) {
            isLoadingContext = true;
            renderContextMiniBar();
            refreshContextUi();
            pollContextUsage(240);
        } else {
            isLoadingContext = false;
            renderContextMiniBar();
            refreshContextUi();
        }
        syncPromptNavigator();
        tryFlushPendingSearchJump();
    }

    function openContextPopoverNearMiniBar(anchorEl) {
        window.__agy_crossmem_panel?.open('context', anchorEl);
    }

    function openSmartCompactPopover(anchorEl) {
        window.__agy_crossmem_panel?.open('compact', anchorEl);
    }

    function openChroniclePopover(anchorEl) {
        window.__agy_crossmem_panel?.open('chronicle', anchorEl);
    }

    function openLangPopover(anchorEl, payload) {
        closePromptDrawer();
        closeQuotaPopover();
        starToast.classList.remove('visible');
        whatsNewToast.classList.remove('visible');
        if (ctxPopover.classList.contains('open') && ctxLangMode) {
            ctxLangMode = false;
            ctxPopover.classList.remove('open', 'is-lang-menu');
            syncNativePortalOverlay();
            return false;
        }
        ctxLangMode = true;
        ctxLangPayload = Object.assign({}, payload || {}, { anchorEl: anchorEl || document.getElementById('antigravity-lang-switcher') });
        ctxPopover.classList.add('open', 'is-lang-menu');
        renderLangMenuInsidePopover();
        syncNativePortalOverlay();
        return true;
    }

    const AGY_MSG_SELECTOR = '[data-testid="user-message-content"], [data-testid="voice-user-message"], [data-testid="agent-response"], [data-bubble-side="agent"], [data-bubble-side="user"], [data-testid="voice-agent-message"]';

    function toggleBookmarksPopover(anchorEl) {
        ctxPopover.classList.remove('open');
        starToast.classList.remove('visible');
        whatsNewToast.classList.remove('visible');
        if (bmPopover.classList.contains('open')) {
            closePromptDrawer();
            return;
        }
        positionDropdownUnderAnchor(bmPopover, anchorEl, Math.min(360, window.innerWidth - 20));
        bmPopover.style.maxHeight = 'min(460px, calc(100vh - ' + (parseInt(bmPopover.style.top || '40', 10) + 10) + 'px))';
        document.getElementById('agy-bm-topbar-btn')?.setAttribute('aria-expanded', 'true');
        bmPopover.classList.add('open');
        syncPromptNavigator();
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
                if (!d || d.closest('#agy-bm-popover, #agy-ctx-popover, [data-cm-bm-surface], #antigravity-topbar-controls')) continue;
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

    function resolvePaneConvId(paneIndex) {
        const mainId = getUrlConversationId();
        if (!mainId) return null;
        if (paneIndex <= 0) return mainId;
        const sel = __agySelectedBtwByParent.get(mainId);
        if (sel && sel !== mainId) return sel;
        const list = __agySideChatsByParent.get(mainId) || [];
        if (list.length > 0 && list[0].convId) return list[0].convId;
        if (!__agySideChatsByParent.has(mainId)) void pollSideChatsForParent(false);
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
        for (const vp of attachedViewportsSet) {
            if (vp.isConnected) continue;
            vp.removeEventListener('scroll', onChatScrollSync);
            vpResizeObserver?.unobserve(vp);
            attachedViewportsSet.delete(vp);
        }
        if (attachedViewportsSet.has(viewport)) return;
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
            if (!isScrollSync || paneChanged || slot.msgs.length === 0 || slot.msgs.some((m) => !m.el || !m.el.isConnected)) {
                slot.msgs = collectAllChatMessages(viewport).allItems;
            }
            slot.viewport = viewport;
            slot.convId = pane.convId;

            const colEl = viewport.querySelector(':scope > div.mx-auto.w-full') || viewport.firstElementChild;
            const colRect = colEl ? colEl.getBoundingClientRect() : null;
            const colRight = (colRect && colRect.width > 120) ? colRect.right : 0;

            const convBms = getConvBookmarks(pane.convId);
            const convBmList = Object.values(convBms);
            const visiblePlan = [];
            const seenKeys = new Set();
            const usedBmIds = new Set();

            for (let i = 0; i < slot.msgs.length; i++) {
                const it = slot.msgs[i];
                let bm = convBms[it.key];
                if (!bm && convBmList.length > 0 && convBmList.length <= 32) {
                    for (let j = 0; j < convBmList.length; j++) {
                        const cand = convBmList[j];
                        if (cand && !usedBmIds.has(cand.id) && findAgyBookmarkMessage(cand, [it]) === it) {
                            bm = cand;
                            break;
                        }
                    }
                }
                if (!bm || !it.el || !it.el.isConnected) continue;
                const r = it.el.getBoundingClientRect();
                if (r.height <= 0 || r.bottom <= vpRect.top - 48 || r.top >= vpRect.bottom + 48) continue;
                usedBmIds.add(bm.id);
                seenKeys.add(it.key);
                visiblePlan.push({
                    item: it,
                    bmId: bm.id,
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
                        const targetConvId = boundSlot.convId;
                        if (!targetConvId || targetConvId !== resolvePaneConvId(boundSlot === paneStageSlots[1] ? 1 : 0)) return;
                        const itemRef = boundSlot.msgs.find((m) => m.key === badge.dataset.bmKey);
                        if (!itemRef?.el?.isConnected) return;
                        if (boundSlot === paneStageSlots[1] && !targetConvId.endsWith('__btw')) {
                            setSelectedBtwBranch(targetConvId);
                        } else if (boundSlot === paneStageSlots[0] && isViewingBtwBranch()) {
                            setSelectedBtwBranch(null);
                        }
                        const savedMap = getConvBookmarks(targetConvId);
                        const saved = savedMap[badge.dataset.bmId || itemRef.key] || savedMap[itemRef.key];
                        if (saved) {
                            hoveredMsgItem = null;
                            void bp.toggle(saved, null, ev.detail);
                        }
                    });
                    slot.badgesLayer.appendChild(badge);
                    slot.badgeMap.set(entry.item.key, badge);
                    entry.badge = badge;
                }
                badge.dataset.bmKey = entry.item.key;
                badge.dataset.bmId = entry.bmId || entry.item.key;
                badge.title = [entry.noteText, bp.label('remove')].filter(Boolean).join(' \u2014 ');
                badge.setAttribute('aria-label', badge.title);
                const prevNote = badge.dataset.noteVal || '';
                if (prevNote !== entry.noteText || !badge.innerHTML) {
                    badge.dataset.noteVal = entry.noteText;
                    if (entry.noteText) {
                        badge.classList.remove('icon-only');
                        badge.innerHTML = `${AGY_BM_SVG_SM}<span class="agy-msg-bm-badge-text"></span>`;
                        badge.querySelector('.agy-msg-bm-badge-text').textContent = entry.noteText;
                    } else {
                        badge.classList.add('icon-only');
                        badge.innerHTML = AGY_BM_SVG_FILLED;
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
            }

            slot.badgeMap.forEach((node, key) => {
                if (!seenKeys.has(key)) {
                    try { node.remove(); } catch (e) {}
                    slot.badgeMap.delete(key);
                }
            });

            if (hoverRect) {
                const pos = computeAnchorPos(hoverRect, 28, 28);
                const hoverVisibleInStage = pos.y > -28 && pos.y < vpRect.height;
                if (hoverVisibleInStage) {
                    if (bmHoverBtn.parentElement !== slot.stage) {
                        slot.stage.appendChild(bmHoverBtn);
                        hoverLastTx = NaN;
                        hoverLastTy = NaN;
                    }
                    bmHoverBtn.title = bp.label('add');
                    bmHoverBtn.setAttribute('aria-label', bmHoverBtn.title);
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
        const convId = targetItem.convId;
        if (!convId || convId !== resolvePaneConvId(targetItem.paneIndex) || !targetItem.el?.isConnected) return;
        // Keep topbar active branch synced when bookmarking inside an inactive pane (main or /btw)
        if (targetItem.paneIndex > 0 && !convId.endsWith('__btw')) {
            setSelectedBtwBranch(convId);
        } else if (targetItem.paneIndex === 0 && isViewingBtwBranch()) {
            setSelectedBtwBranch(null);
        }
        hoveredMsgItem = null;
        bmHoverBtn.classList.remove('visible');
        void bp.toggle(null, bookmarkMessageData(convId, targetItem), ev.detail);
    });

    const onChatPointerMove = (e) => {
        if (e.target?.closest?.('#agy-bm-popover')) return;
        const cfg = getToolkitSettings();
        if (!cfg.promptNavEnabled) return;
        const rawT = e.target;
        const t = (rawT && rawT.nodeType === 1) ? rawT : (rawT && rawT.parentElement);
        if (!t || typeof t.closest !== 'function') return;
        if (t.closest('#agy-msg-bm-hover, .agy-msg-bm-badge, [data-cm-bm-surface]')) {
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
    function syncPromptNavigator() {
        applyToolkitLayoutCss();
        const cfg = getToolkitSettings();
        const convId = getActiveConversationId();
        const bmTopBtn = document.getElementById('agy-bm-topbar-btn');

        if (cfg.showBookmarksButton === false || !convId) {
            if (bmPopover.classList.contains('open')) closePromptDrawer();
            if (bmTopBtn) {
                const wasVis = bmTopBtn.classList.contains('visible');
                bmTopBtn.classList.remove('visible', 'has-items');
                if (wasVis && typeof window.__agy_sync_topbar === 'function') window.__agy_sync_topbar();
            }
            lastTopbarBmSig = '';
            lastBmTopBtnEl = bmTopBtn || null;
            scheduleOverlayUpdate();
            return;
        }

        scheduleOverlayUpdate();
        const convBms = getConvBookmarks(convId);
        const bmTotal = Object.keys(convBms).length;

        // Always show topbar bookmark button in any active chat whenever enabled (even with 0 bookmarks!)
        if (bmTopBtn) {
            const topSig = `1|${bmTotal}|${getSavedLanguage()}`;
            if (bmTopBtn !== lastBmTopBtnEl || topSig !== lastTopbarBmSig || !bmTopBtn.classList.contains('visible')) {
                lastBmTopBtnEl = bmTopBtn;
                lastTopbarBmSig = topSig;
                bmTopBtn.classList.add('visible');
                desktop.paintBookmarks(bmTopBtn, bmTotal, bp.label('title'), bmPopover.classList.contains('open'));
                if (typeof window.__agy_sync_topbar === 'function') window.__agy_sync_topbar();
            }
        }

        if (!bmPopover.classList.contains('open')) return;
        const viewport = resolveBookmarkViewport(convId);
        const allMounted = viewport ? collectAllChatMessages(viewport).allItems : [];
        const canSeek = Boolean(viewport && (typeof window.canCrossmemVirtualSeek === 'function'
            ? window.canCrossmemVirtualSeek(viewport)
            : ((viewport.scrollTop || 0) > 2 || ((viewport.scrollHeight || 0) - (viewport.clientHeight || 0)) > 8)));
        const items = [];
        for (const item of Object.values(convBms)) {
            const matched = findAgyBookmarkMessage(item, allMounted);
            if (matched) {
                confirmedOrphanBookmarks.delete(convId + '::' + item.id);
                items.push({ ...item, orphan: false, preview: (matched.text || item.anchorText).slice(0, 120) });
            } else {
                const isOrphan = !canSeek || confirmedOrphanBookmarks.has(convId + '::' + item.id);
                items.push({ ...item, orphan: isOrphan, preview: item.anchorText });
            }
        }
        bookmarkScope = convId;
        bp.render({ scope: convId, items });
    }

    const onOutsideClick = (e) => {
        if (e.target?.closest?.('[data-cm-bm-surface]')) return;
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
    let coreSettings = false;
    let lastSettingsSnapshot = null;
    let bookmarkRevision;
    const hydrationRetryTimers = [];

    // React-safe optional hiding of Google AI Pro / Upgrade to AI Ultra promo banners (PR #8 by @MrRay57)
    let upgradeBannerMo = null;
    let upgradeScanTimer = null;
    const UPGRADE_CTA_RE = /^(?:upgrade(?:\s+now|\s+your\s+plan|\s+plan|\s+to\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro|plus))?|get\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro)|(?:google\s+)?ai\s+(?:pro|ultra)|перейти\s+на\s+(?:тариф\s+|план\s+)?(?:google\s+)?(?:ai\s+)?(?:ultra|pro|plus)|обновление\s+to\s+ai\s+(?:ultra|pro)|обновить\s+(?:тариф|план|подписку|до\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro))|повысить\s+(?:тариф|план|уровень)|сменить\s+(?:тариф|план)|улучшить\s+(?:тариф|план|подписку|до\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro))|оформить\s+(?:подписку\s+)?(?:google\s+)?(?:ai\s+)?(?:ultra|pro)|получить\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro)|подключить\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro)|auf\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro)\s+upgraden|cambiar\s+a\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro)|passer\s+à\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro)|fazer\s+upgrade\s+para\s+(?:google\s+)?(?:ai\s+)?(?:ultra|pro)|ai\s+(?:ultra|pro)\s*(?:にアップグレード|로\s*업그레이드|planına\s*geç)|升级到\s*(?:google\s+)?ai\s*(?:ultra|pro)|升級至\s*(?:google\s+)?ai\s*(?:ultra|pro))(?:\s*[↗→›»>])?$/i;
    const UPGRADE_PROMO_TEXT_RE = /(?:google\s+ai\s+(?:pro|ultra|plus)|ai\s+ultra|(?:higher|more|increased)\s+(?:rate\s+)?limits|(?:повышенн[а-яё]+|более\s+высок[а-яё]+|увеличенн[а-яё]+|больш[а-яё]+)\s+лимит[а-яё]*|(?:более\s+высокий\s+)?(?:тариф|план|подписк[а-яё]*)\s+google\s+ai|higher\s+google\s+ai\s+ultra\s+plan|(?:upgrade|get)\s+(?:to\s+)?(?:google\s+)?ai\s+(?:ultra|pro)|(?:перейти|улучшить|обновить|оформить|подключить|получить)\s+(?:на\s+|до\s+)?(?:тариф\s+|план\s+)?(?:google\s+)?ai\s+(?:ultra|pro))/i;
    const UPGRADE_EXPLICIT_BANNER_TEXT_RE = /(?:(?:higher|more|increased)\s+(?:rate\s+)?limits\s+(?:on|in|with|for)\s+(?:google\s+)?ai\s+(?:ultra|pro)|(?:повышенн[а-яё]+|более\s+высок[а-яё]+|увеличенн[а-яё]+|больш[а-яё]+)\s+лимит[а-яё]*\s+(?:в|с|на|для)\s+(?:google\s+)?ai\s+(?:ultra|pro)|you\s+can\s+upgrade\s+to\s+a\s+higher\s+google\s+ai|вы\s+можете\s+перейти\s+на\s+более\s+высокий\s+тариф\s+google\s+ai|^(?:upgrade\s+to|перейти\s+на|улучшить\s+до|оформить)\s+(?:тариф\s+|план\s+)?(?:google\s+)?ai\s+(?:ultra|pro)(?:\s*[↗→›»>])?$)/i;
    const UPGRADE_TITLE_ONLY_RE = /^google\s+ai\s+(?:pro|ultra)$/i;
    const UPGRADE_SINGLE_ACTION_RE = /^(?:upgrade|улучшить|обновить|перейти|оформить|подключить|подробнее)(?:\s*[↗→›»>])?$/i;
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
                if (!UPGRADE_PROMO_TEXT_RE.test(kTxt) && !UPGRADE_CTA_RE.test(kTxt) && !UPGRADE_SINGLE_ACTION_RE.test(kTxt)) {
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
                // Короткая кнопка действия («Улучшить», «Обновить», «Оформить») внутри компактной карточки Google AI Pro/Ultra
                if (txt.length <= 28 && UPGRADE_SINGLE_ACTION_RE.test(txt)) {
                    const parentCard = b.parentElement && b.parentElement.parentElement ? b.parentElement.parentElement : b.parentElement;
                    const pTxt = parentCard ? (parentCard.textContent || '').replace(/\s+/g, ' ').trim() : '';
                    if (pTxt && pTxt.length <= 240 && UPGRADE_PROMO_TEXT_RE.test(pTxt) && !UPGRADE_STOP_RE.test(pTxt) && !hasQuotaOrLimitsIndicator(parentCard, pTxt)) {
                        hits.push(b);
                        continue;
                    }
                }
                // Whole promo card wrapped in a single link/button
                if (txt.length <= 220 && UPGRADE_PROMO_TEXT_RE.test(txt) && /(?:upgrade|перейти|улучшить|обновить|повысить|сменить|оформить|получить|подключить|upgraden|cambiar|passer|升级|升級)/i.test(txt)) {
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
                if (!txt || txt.length > 180) continue;
                const isExplicit = UPGRADE_EXPLICIT_BANNER_TEXT_RE.test(txt);
                const isTitleOnly = !isExplicit && UPGRADE_TITLE_ONLY_RE.test(txt);
                if (!isExplicit && !isTitleOnly) continue;
                if (el.closest('[data-agy-upgrade-banner="1"]') || el.closest(UPGRADE_EXCLUDE_SEL)) continue;
                if (UPGRADE_STOP_RE.test(txt) || hasQuotaOrLimitsIndicator(el, txt)) continue;
                if (el.querySelectorAll('button, a, [role="button"]').length > 1) continue;
                const rect = el.getBoundingClientRect();
                if (rect.height > 240 || (rect.width > 520 && rect.height > 200)) continue;
                if (isTitleOnly) {
                    // Для заголовка «Google AI Pro» требуем наличие кнопки апгрейда внутри его компактной карточки
                    const card = promoteToUpgradeBannerCard(el);
                    if (!card || card === el || !card.querySelector || card.querySelectorAll('button, a, [role="button"]').length !== 1) continue;
                    candidates.push(card);
                    continue;
                }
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
    }

    function applyToolkitSettingsUiSideEffects(next) {
        applyToolkitLayoutCss();
        syncUpgradeBannerVisibility();
        if (typeof window.__agy_sync_dom_translation === 'function') {
            void window.__agy_sync_dom_translation(next.domTranslationEnabled !== false);
        }
        if (!next.contextEnabled) {
            ctxPopover.classList.remove('open');
            ctxToast.classList.remove('visible');
        } else if (next.contextShowMiniBar || !next.contextAutoPopup) {
            ctxToast.classList.remove('visible');
        }
        if (!next.promptNavEnabled) {
            hoveredMsgItem = null;
        }
        if (next.quotaEnabled === false) {
            closeQuotaPopover();
        }
        if (next.starPromptDone) {
            if (!starCard.isShowingThanks()) {
                cancelStarPromptTimers();
                starCard.hide();
            } else if (starPromptTimer) {
                clearTimeout(starPromptTimer);
                starPromptTimer = null;
            }
        }
        if (isSpotlightAlreadySeen(next)) {
            cancelWhatsNewTimer();
            whatsNewToast.classList.remove('visible');
        }
        renderContextMiniBar();
        refreshContextUi();
        renderQuotaPill();
        renderQuotaPopover();
        if (next.contextEnabled && lastContextData) maybeTriggerThresholdToast(lastContextData);
        syncPromptNavigator();
        if (typeof window.__agy_render_toolkit_controls === 'function') {
            try { window.__agy_render_toolkit_controls(); } catch (e) {}
        }
    }

    function reconcileToolkitSettingsFromServer(serverToolkitCfg, serverHasSaved, authoritative = false) {
        coreSettings = authoritative;
        if (pendingWrite(AGY_TOOLKIT_PENDING_SYNC_KEY)) {
            pushToolkitSettingsToServer();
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
            if (changed) saveToolkitSettings(cleanServer, { skipServerSync: true, fromHydration: true });
            if (needPushMeta) {
                const { firstSeenAt, starPromptDone, lastSeenWhatsNewVer, lastSeenSpotlightId } = cleanServer;
                pushToolkitSettingsToServer({ firstSeenAt, starPromptDone, lastSeenWhatsNewVer, lastSeenSpotlightId });
            }
            lastSettingsSnapshot = JSON.stringify(serverToolkitCfg);
            settingsHydratedFromServer = true;
            if (changed) {
                applyToolkitSettingsUiSideEffects(cleanServer);
                if (cleanServer.contextEnabled) pollContextUsage(0);
                if (cleanServer.quotaEnabled !== false && !lastQuotaData) void pollQuotaUsage(false);
            } else {
                applyToolkitLayoutCss();
            }
            maybeMigrateCapsuleForNativeI18nOnce();
            return;
        }

        // Server has no persisted toolkit settings yet: migrate any existing local/cookie settings up to disk
        if (!serverHasSaved && hasExplicitLocalToolkitSettings()) {
            pushToolkitSettingsToServer(getToolkitSettings());
        }
        settingsHydratedFromServer = true;
        maybeMigrateCapsuleForNativeI18nOnce();
    }

    function maybeMigrateCapsuleForNativeI18nOnce() {
        try {
            if (typeof hasNativeAgyI18nRuntime !== 'function' || !hasNativeAgyI18nRuntime()) return;
            const localDone = (typeof localStorage !== 'undefined') && localStorage.getItem('agy_native_i18n_capsule_migrated_v1') === '1';
            const nativeDone = (typeof readAgyNativeStorageKey === 'function') && readAgyNativeStorageKey('agy_native_i18n_capsule_migrated_v1') === '1';
            if (localDone || nativeDone) {
                if (!localDone && typeof localStorage !== 'undefined') {
                    try { localStorage.setItem('agy_native_i18n_capsule_migrated_v1', '1'); } catch (e) {}
                }
                return;
            }
            if (typeof localStorage !== 'undefined') {
                try { localStorage.setItem('agy_native_i18n_capsule_migrated_v1', '1'); } catch (e) {}
            }
            if (typeof writeAgyNativeStorage === 'function') {
                writeAgyNativeStorage({ agy_native_i18n_capsule_migrated_v1: '1' });
            }
            if (!getToolkitSettings().hideLangCapsule) {
                saveToolkitSettings({ hideLangCapsule: true });
            }
        } catch (e) {}
    }

    const onNativeI18nSyncInToolkit = () => {
        maybeMigrateCapsuleForNativeI18nOnce();
    };
    document.addEventListener('agy-native-i18n-sync-v1', onNativeI18nSyncInToolkit);

    function applyNativeStorageSnapshot(items) {
        if (!items || typeof items !== 'object') return;
        if (typeof mergeAgyNativeStorageCache === 'function') {
            mergeAgyNativeStorageCache(items);
        }
        if (typeof flushPendingAgyNativeWrites === 'function') {
            flushPendingAgyNativeWrites();
        }
        // 1) Hydrate toolkit settings (chatWidth, context monitor, prompt nav) unless user already clicked in this session
        if (!settingsHydratedFromServer && !pendingWrite(AGY_TOOLKIT_PENDING_SYNC_KEY) && !__agyToolkitEditedInSession && typeof items.agy_toolkit_settings === 'string' && items.agy_toolkit_settings) {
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
        if (!bookmarksHydratedFromServer && !pendingWrite(AGY_BOOKMARKS_PENDING_SYNC_KEY) &&
            typeof items.agy_bookmarks_v1 === 'string' && items.agy_bookmarks_v1) {
            try {
                const parsedBm = JSON.parse(items.agy_bookmarks_v1);
                if (parsedBm && typeof parsedBm === 'object' && !Array.isArray(parsedBm) && !Object.keys(loadAllBookmarksStore()).length) {
                    saveAllBookmarksStore(parsedBm, false);
                }
            } catch (e) {}
        }
        // 3) Hydrate manual language selection or follow native AntiGravity 2.43+ agy.locale
        if (typeof items['agy.locale'] === 'string' && items['agy.locale'].trim() && typeof window.__agy_sync_from_native_ide_locale === 'function') {
            try {
                window.__agy_sync_from_native_ide_locale();
            } catch (e) {}
        } else if (typeof window.__agy_apply_hydrated_lang === 'function' && (items.agy_ui_lang || items.agy_pref_locale)) {
            try {
                window.__agy_apply_hydrated_lang(items.agy_ui_lang || null, items.agy_pref_locale || null);
            } catch (e) {}
        }
        maybeMigrateCapsuleForNativeI18nOnce();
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
                const resp = await fetch(getAgyHostOrigin() + '/toolkit-settings', { cache: 'no-store' });
                if (resp.ok) {
                    const data = await resp.json();
                    if (!settingsHydratedFromServer) reconcileToolkitSettingsFromServer(data.toolkitSettings, !!data.hasSaved, !!data.authoritative);
                    okAny = true;
                }
            } catch (e) {}
        }
        if (!bookmarksHydratedFromServer) {
            try {
                if (await bookmarkMirror.hydrate()) {
                    bookmarksHydratedFromServer = true;
                    okAny = true;
                }
            } catch (e) {}
        }
        return okAny;
    }

    const PENDING_SEARCH_JUMP_STORAGE_KEY = 'agy_pending_search_jump_v1';
    let pendingSearchJump = null;
    let pendingSearchJumpTimer = null;
    let pendingNavFallbackTimer = null;
    let searchSettleTimer = null;

    function normalizeSearchHitText(str) {
        return String(str || '')
            .replace(/<\/?mark>/gi, ' ')
            .replace(/\[\[|\]\]/g, ' ')
            .replace(/^[\s.…]+|[\s.…]+$/g, '')
            .replace(/[`*_~>#]/g, ' ')
            .replace(/[^\p{L}\p{N}]+/gu, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    function stemSearchWord(word) {
        return word.length >= 5 ? word.slice(0, word.length - 2) : word;
    }

    function scrollAndFlashSearchElement(el) {
        if (!el || !el.isConnected) return false;
        try {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.classList.remove('agy-prompt-flash');
            void el.offsetWidth;
            el.classList.add('agy-prompt-flash');
            if (typeof requestAnimationFrame === 'function') {
                requestAnimationFrame(() => {
                    if (el.isConnected) {
                        try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
                    }
                });
            }
            setTimeout(() => {
                try { el.classList.remove('agy-prompt-flash'); } catch (e) {}
            }, 1500);
        } catch (e) {}
        return true;
    }

    function tryScrollToMessageInCurrentChat(item, rawQuery, explicitViewport, opts = {}) {
        const viewport = explicitViewport || getActiveChatViewport();
        if (!viewport || !viewport.isConnected) return null;
        const collected = collectAllChatMessages(viewport);
        const allItems = collected?.allItems || [];
        if (!allItems.length) return null;

        const wantRole = item?.role === 'user'
            ? 'user'
            : ((item?.role === 'assistant' || item?.role === 'agent') ? 'agent' : '');
        const rawAnchor = String(item?.matchAnchor || item?.snippet || '');
        const normAnchor = normalizeSearchHitText(rawAnchor);
        const anchorWords = [...new Set(normAnchor.split(' ').filter((w) => w.length >= 3))];
        const anchorMid = normAnchor.length >= 24
            ? normAnchor.slice(Math.floor(normAnchor.length * 0.2), Math.floor(normAnchor.length * 0.2) + 40).trim()
            : '';
        const phrases = [];
        const rawAnchorWords = normAnchor ? normAnchor.split(' ').filter(Boolean) : [];
        for (const n of [4, 3]) {
            if (rawAnchorWords.length >= n && phrases.length < 6) {
                const step = Math.max(1, Math.floor((rawAnchorWords.length - n) / 4));
                for (let i = 0; i <= rawAnchorWords.length - n && phrases.length < 6; i += step) {
                    const ph = rawAnchorWords.slice(i, i + n).join(' ');
                    if (ph.length >= 12 && !phrases.includes(ph)) phrases.push(ph);
                }
            }
        }
        const normQuery = normalizeSearchHitText(rawQuery);
        const queryWords = [...new Set(normQuery.split(' ').filter((w) => w.length >= 2))];
        const turnIdx = Number.isInteger(item?.turnIndex) && item.turnIndex >= 0 ? item.turnIndex : -1;

        let bestEl = null;
        let bestScore = 0;

        for (const msg of allItems) {
            const normMsg = normalizeSearchHitText(msg.el?.textContent || msg.text || '');
            if (!normMsg) continue;
            let textScore = 0;
            if (normAnchor.length >= 12 && normMsg.includes(normAnchor)) {
                textScore += 10000;
            } else if (anchorMid.length >= 16 && normMsg.includes(anchorMid)) {
                textScore += 6000;
            }
            if (phrases.length) {
                let phraseHits = 0;
                for (const ph of phrases) {
                    if (normMsg.includes(ph)) phraseHits++;
                }
                textScore += Math.min(4000, phraseHits * 800);
            }
            if (anchorWords.length) {
                const msgWords = new Set(normMsg.split(' '));
                for (const w of anchorWords) {
                    if (msgWords.has(w) || normMsg.includes(w)) textScore += 45;
                    else {
                        const stem = stemSearchWord(w);
                        if (stem.length >= 3 && normMsg.includes(stem)) textScore += 25;
                    }
                }
            }
            if (queryWords.length) {
                for (const qw of queryWords) {
                    if (normMsg.includes(qw)) textScore += 60;
                    else {
                        const qStem = stemSearchWord(qw);
                        if (qStem.length >= 3 && normMsg.includes(qStem)) textScore += 35;
                    }
                }
            }
            if (textScore <= 0) continue;
            let totalScore = textScore;
            if (wantRole) totalScore += (msg.role === wantRole ? 150 : -60);
            if (turnIdx >= 0) totalScore += Math.max(0, 80 - Math.abs(msg.idx - turnIdx) * 6);
            if (totalScore > bestScore) {
                bestScore = totalScore;
                bestEl = msg.el;
            }
        }

        if (!bestEl && !opts.strictMatch && turnIdx >= 0) {
            let fallback = null;
            if (wantRole) {
                let bestDist = Infinity;
                for (const msg of allItems) {
                    if (msg.role !== wantRole) continue;
                    const dist = Math.abs(msg.idx - turnIdx);
                    if (dist <= 3 && dist < bestDist) {
                        bestDist = dist;
                        fallback = msg.el;
                    }
                }
            }
            bestEl = fallback || allItems[Math.min(allItems.length - 1, turnIdx)]?.el || null;
        }

        if (bestEl && scrollAndFlashSearchElement(bestEl)) {
            return bestEl;
        }
        return null;
    }

    function resolveSearchHitViewport(convId) {
        const mainId = getUrlConversationId() || lastContextData?.convId || activeConvId || null;
        const info = getSplitLayoutInfo();
        if (info.isSplit && convId && convId !== mainId && convId === resolvePaneConvId(1)) {
            return {
                matchedActive: true,
                viewport: info.panes[info.panes.length - 1]?.el || getActiveChatViewport(),
                selectSide: convId,
            };
        }
        if (convId && (convId === mainId || convId === getActiveConversationId())) {
            return {
                matchedActive: true,
                viewport: (info.isSplit ? info.panes[0]?.el : null) || getActiveChatViewport(),
                selectSide: (info.isSplit && isViewingBtwBranch() && convId === mainId) ? null : undefined,
            };
        }
        return { matchedActive: false, mainId, viewport: getActiveChatViewport() };
    }

    function clearPendingSearchJump(clearStorage = true) {
        pendingSearchJump = null;
        if (pendingSearchJumpTimer) {
            clearTimeout(pendingSearchJumpTimer);
            pendingSearchJumpTimer = null;
        }
        if (pendingNavFallbackTimer) {
            clearTimeout(pendingNavFallbackTimer);
            pendingNavFallbackTimer = null;
        }
        if (clearStorage) {
            try { sessionStorage.removeItem(PENDING_SEARCH_JUMP_STORAGE_KEY); } catch (e) {}
        }
    }

    function tryFlushPendingSearchJump() {
        if (!pendingSearchJump || contextDisposed) return false;
        const jump = pendingSearchJump;
        if (Date.now() > jump.expiresAt) {
            clearPendingSearchJump(true);
            return false;
        }
        const urlId = getUrlConversationId();
        const curActiveId = getActiveConversationId();
        const onTargetRoute = (urlId === jump.convId) || (curActiveId === jump.convId);
        if (onTargetRoute) {
            const resolved = resolveSearchHitViewport(jump.convId);
            const vp = resolved.viewport || getActiveChatViewport();
            const items = vp ? (collectAllChatMessages(vp).allItems || []) : [];
            const nowSnap = vp?.textContent?.slice(0, 120) || '';
            const prevElGone = Boolean(jump.prevFirstEl && (!jump.prevFirstEl.isConnected || items[0]?.el !== jump.prevFirstEl));
            const domChanged = (!jump.prevSnapshot && !jump.prevFirstEl) || nowSnap !== jump.prevSnapshot || prevElGone;
            const nearExpiry = (jump.expiresAt - Date.now()) <= 1200;
            if (vp && items.length > 0 && (domChanged || nearExpiry)) {
                const strict = !nearExpiry;
                const hitEl = tryScrollToMessageInCurrentChat(jump.item, jump.query, vp, { strictMatch: strict });
                if (hitEl) {
                    clearPendingSearchJump(true);
                    if (searchSettleTimer) clearTimeout(searchSettleTimer);
                    searchSettleTimer = setTimeout(() => {
                        searchSettleTimer = null;
                        if (!contextDisposed && hitEl.isConnected) {
                            try { hitEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
                        }
                    }, 240);
                    return true;
                }
            }
        }
        if (!pendingSearchJumpTimer) {
            pendingSearchJumpTimer = setTimeout(() => {
                pendingSearchJumpTimer = null;
                tryFlushPendingSearchJump();
            }, 100);
        }
        return false;
    }

    function schedulePendingSearchJump(convId, item, query) {
        clearPendingSearchJump(true);
        const curVp = getActiveChatViewport();
        const curItems = curVp ? (collectAllChatMessages(curVp).allItems || []) : [];
        const payload = {
            convId,
            prevSnapshot: curVp?.textContent?.slice(0, 120) || '',
            prevFirstEl: curItems[0]?.el || null,
            item: {
                sessionUid: item?.sessionUid || item?.session_uid || ('agy:' + convId),
                role: item?.role || '',
                turnIndex: Number.isInteger(item?.turnIndex) ? item.turnIndex : -1,
                snippet: String(item?.snippet || '').slice(0, 320),
                matchAnchor: String(item?.matchAnchor || '').slice(0, 160),
                title: String(item?.title || '').slice(0, 160),
            },
            query: String(query || '').slice(0, 200),
            expiresAt: Date.now() + 8000,
        };
        pendingSearchJump = payload;
        try {
            const { prevFirstEl, ...serializable } = payload;
            sessionStorage.setItem(PENDING_SEARCH_JUMP_STORAGE_KEY, JSON.stringify({ ...serializable, prevSnapshot: '', expiresAt: Date.now() + 10000 }));
        } catch (e) {}
        pendingSearchJumpTimer = setTimeout(() => {
            pendingSearchJumpTimer = null;
            tryFlushPendingSearchJump();
        }, 100);
    }

    function restorePendingSearchJumpFromStorage() {
        try {
            const raw = sessionStorage.getItem(PENDING_SEARCH_JUMP_STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (!parsed || !parsed.convId || !parsed.expiresAt || Date.now() > parsed.expiresAt) {
                sessionStorage.removeItem(PENDING_SEARCH_JUMP_STORAGE_KEY);
                return;
            }
            pendingSearchJump = parsed;
            tryFlushPendingSearchJump();
        } catch (e) {}
    }

    function findConversationNavTarget(targetConvId, targetTitle) {
        if (!targetConvId) return null;
        const escapedId = targetConvId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const hrefRe = new RegExp('(?:#)?/c/' + escapedId + '(?:[/?#]|$)', 'i');
        const links = Array.from(document.querySelectorAll('a[href*="/c/"]'));
        const sidebarLink = links.find((a) => !a.closest('[data-testid="autoscroll-viewport"], #agy-crossmem-panel') && hrefRe.test(String(a.getAttribute('href') || '')));
        if (sidebarLink) return sidebarLink;
        const anyLink = links.find((a) => !a.closest('#agy-crossmem-panel') && hrefRe.test(String(a.getAttribute('href') || '')));
        if (anyLink) return anyLink;

        const attrNodes = Array.from(document.querySelectorAll('[data-conversation-id], [data-chat-id], [data-side-question-id]'));
        for (const el of attrNodes) {
            if (el.closest('[data-testid="autoscroll-viewport"], #agy-crossmem-panel')) continue;
            const idVal = el.getAttribute('data-conversation-id') || el.getAttribute('data-chat-id') || el.getAttribute('data-side-question-id');
            if (idVal === targetConvId) {
                return el.matches('a, button') ? el : (el.querySelector('a, button') || el);
            }
        }

        const wantTitle = String(targetTitle || '').replace(/\s+/g, ' ').trim().toLowerCase();
        if (wantTitle.length >= 3) {
            const candidates = [];
            const items = document.querySelectorAll('nav a, nav button, aside a, aside button, [aria-label^="Conversation:" i], [aria-label^="Диалог:" i], [data-original-aria^="Conversation:" i]');
            for (const el of items) {
                if (el.closest('[data-testid="autoscroll-viewport"], #agy-crossmem-panel, #antigravity-topbar-controls')) continue;
                const rawLbl = String(el.getAttribute('aria-label') || el.dataset?.originalAria || el.textContent || '')
                    .replace(/^(?:Conversation|Диалог|Чат):\s*/i, '')
                    .replace(/\s+/g, ' ')
                    .trim()
                    .toLowerCase();
                if (rawLbl === wantTitle) candidates.push(el);
            }
            if (candidates.length === 1) return candidates[0];
        }
        return null;
    }

    function navigateToConversationById(targetConvId, targetTitle) {
        if (!targetConvId) return false;
        const navTarget = findConversationNavTarget(targetConvId, targetTitle);
        if (navTarget) {
            try { navTarget.click(); return true; } catch (e) {}
        }
        const encoded = encodeURIComponent(targetConvId);
        const targetPath = '/c/' + encoded;
        if (String(window.location.hash || '').startsWith('#/c/') || window.location.protocol === 'file:') {
            try {
                window.location.hash = targetPath;
                return true;
            } catch (e) {}
        }
        try {
            const hostEl = document.getElementById('root') || document.getElementById('app') || document.body;
            if (hostEl && typeof MouseEvent === 'function') {
                const link = document.createElement('a');
                link.href = targetPath;
                link.style.display = 'none';
                hostEl.appendChild(link);
                const guard = (ev) => { if (!ev.defaultPrevented) ev.preventDefault(); };
                window.addEventListener('click', guard, { once: true });
                try {
                    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, button: 0 }));
                } finally {
                    window.removeEventListener('click', guard);
                    link.remove();
                }
                if (getUrlConversationId() === targetConvId) return true;
            }
        } catch (e) {}
        try {
            history.pushState(null, '', targetPath);
            window.dispatchEvent(new PopStateEvent('popstate'));
            if (String(window.location.protocol || '').startsWith('http')) {
                const startText = getActiveChatViewport()?.textContent?.slice(0, 120) || '';
                if (pendingNavFallbackTimer) clearTimeout(pendingNavFallbackTimer);
                pendingNavFallbackTimer = setTimeout(() => {
                    pendingNavFallbackTimer = null;
                    if (contextDisposed || !pendingSearchJump || pendingSearchJump.convId !== targetConvId) return;
                    const nowText = getActiveChatViewport()?.textContent?.slice(0, 120) || '';
                    if (nowText === startText) {
                        try { window.location.assign(targetPath); } catch (e) {}
                    }
                }, 350);
            }
            return true;
        } catch (e) {}
        try {
            window.location.assign(targetPath);
            return true;
        } catch (e) {}
        return false;
    }

    function openChatSearchModal() {
        window.__agy_crossmem_panel?.open('search', document.getElementById('agy-search-topbar-btn'));
    }

    function closeChatSearchModal() {
        if (window.__agy_crossmem_panel?.isOpen('search')) window.__agy_crossmem_panel.close();
    }

    function openSearchHit(item, query) {
        const target = String(item?.sessionUid || item?.session_uid || '');
        if (!/^agy:[a-f0-9-]+$/i.test(target)) return false;
        const convId = target.slice(4);
        const resolved = resolveSearchHitViewport(convId);
        if (resolved.matchedActive) {
            if (resolved.selectSide !== undefined) setSelectedBtwBranch(resolved.selectSide);
            closeChatSearchModal();
            return Boolean(tryScrollToMessageInCurrentChat(item, query, resolved.viewport));
        }
        if (!resolved.mainId && resolved.viewport) {
            const directHit = tryScrollToMessageInCurrentChat(item, query, resolved.viewport, { strictMatch: true });
            if (directHit) {
                closeChatSearchModal();
                return true;
            }
        }
        closeChatSearchModal();
        schedulePendingSearchJump(convId, item, query);
        return navigateToConversationById(convId, item?.title || '');
    }

    const slashMenu = desktop.smartCompactSlash({
        mountTarget: document.body,
        id: 'agy-cm-slash-menu',
        isActive: () => window.self === window.top && Boolean(window.__agy_crossmem_panel?.open),
        getLabels: () => getCrossmemUiStrings(),
        getEditor: () => findActiveComposerEl(),
        readText: (box) => {
            if (!box || composerHasAttachments(box)) return null;
            return ((box.tagName === 'TEXTAREA' || box.tagName === 'INPUT')
                ? String(box.value || '')
                : String(box.innerText || box.textContent || '')).replace(/\u200B/g, '');
        },
        clearEditor: (box) => clearActiveComposerEl(box),
        getAnchorRect: (box) => {
            for (let p = box.parentElement; p && p !== document.body; p = p.parentElement) {
                if (p.matches('form, [data-testid="chat-composer"], [data-testid="composer"], [data-testid="agent-input-box"]')) {
                    return p.getBoundingClientRect();
                }
            }
            return box.getBoundingClientRect();
        },
        isIgnoredPopup: (pop) => Boolean(pop.closest('#agy-crossmem-panel, #agy-ctx-popover, #agy-bm-popover')),
        isIgnoredTarget: (target) => Boolean(target.closest?.('#agy-crossmem-panel, #agy-ctx-popover, #agy-bm-popover, #antigravity-topbar-controls')),
        isSendButton: (clickedBtn, box) => {
            const sendBtn = findActiveComposerSendButton(box);
            return Boolean(sendBtn && (clickedBtn === sendBtn || sendBtn.contains(clickedBtn)));
        },
        onExecute: (_box, autoMode) => {
            const trigger = document.getElementById('agy-ctx-mini-bar') || document.getElementById('antigravity-version-btn');
            void window.__agy_crossmem_panel?.open('compact', trigger, {
                forceOpen: true,
                fromSlashCommand: true,
                autoSubmit: Boolean(autoMode),
            });
        },
    });

    const onChatSearchGlobalKeydown = (e) => {
        if (window.self !== window.top) return;
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && (e.code === 'KeyF' || String(e.key || '').toLowerCase() === 'f')) {
            e.preventDefault();
            e.stopPropagation();
            if (window.__agy_crossmem_panel?.isOpen('search')) {
                closeChatSearchModal();
            } else {
                openChatSearchModal();
            }
            return;
        }
        if (e.key === 'Escape' && window.__agy_crossmem_panel?.isOpen('search')) {
            e.preventDefault();
            e.stopPropagation();
            closeChatSearchModal();
        }
    };
    document.addEventListener('keydown', onChatSearchGlobalKeydown, true);

    // Expose clean API for topbar-ui.js
    window.__agy_toolkit_api = {
        isChatBusy,
        adoptCoreContextUsage,
        openSearchHit,
        canRevealCompact() {
            if (isAnyAgyPopupOpen() || hasVisibleBlockingModal()) return false;
            const menus = document.querySelectorAll('[role="menu"], [role="listbox"], dialog[open], [aria-modal="true"]');
            return !Array.from(menus).some(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
        },
        insertTextIntoActiveComposer,
        getActiveComposerText,
        formatAgySlashCompactPaste,
        buildBtwBranchStripEl,
        getContextBranches: () => (__agySideChatsByParent.get(getUrlConversationId()) || [])
            .map(({convId, title, percent}) => [convId, title, percent]),
        getSettings: getToolkitSettings,
        usesCoreSettings: () => coreSettings,
        saveSettings: (patch, opts) => {
            const next = saveToolkitSettings(patch, { skipServerSync: !!opts?.mirrorOnly });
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
            const authoritative = !!statusData.toolkitSettingsAuthoritative;
            if (!settingsHydratedFromServer || coreSettings !== authoritative ||
                (authoritative && JSON.stringify(statusData.toolkitSettings) !== lastSettingsSnapshot)) {
                reconcileToolkitSettingsFromServer(statusData.toolkitSettings, !!statusData.toolkitSettings, authoritative);
            } else if (pendingWrite(AGY_TOOLKIT_PENDING_SYNC_KEY)) {
                pushToolkitSettingsToServer();
            }
            if (pendingWrite(AGY_BOOKMARKS_PENDING_SYNC_KEY)) {
                void bookmarkMirror.flush();
                return;
            }
            if (statusData.bookmarkRevision != null && statusData.bookmarkRevision !== bookmarkRevision) {
                bookmarkRevision = statusData.bookmarkRevision;
                bookmarksHydratedFromServer = false;
            }
            if (!bookmarksHydratedFromServer) void hydrateToolkitStateFromServer();
        },
        refreshI18n: () => {
            renderBtwTopbarPill();
            renderContextMiniBar();
            refreshContextUi();
            renderQuotaPill();
            renderQuotaPopover();
            syncPromptNavigator();
            if (ctxToast.classList.contains('visible') && lastContextData) {
                maybeTriggerThresholdToast(lastContextData);
            }
            if (starToast.classList.contains('visible') && !starCard.isShowingThanks()) {
                renderStarToast();
            }
            if (welcomeToast.classList.contains('visible')) {
                renderAgyWelcomeToast();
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
        closePopovers: (opts) => {
            ctxLangMode = false;
            ctxPopover.classList.remove('open', 'is-lang-menu');
            closeQuotaPopover();
            closePromptDrawer();
            if (!opts?.keepPanel) window.__agy_crossmem_panel?.close();
            if (!starCard.isShowingThanks()) {
                starCard.hide();
            }
            welcomeCard.hide();
            whatsNewToast.classList.remove('visible');
        },
        exportChat: exportActiveChatMarkdown,
        hasUpgradePlan: () => findNativeUpgradeButtons().length > 0,
        openUpgradePlan: triggerUpgradePlanAction,
        pollContextNow: pollContextUsage,
        isContextLoading: () => isLoadingContext,
        refreshChatContext: () => pollContextUsage(),
        scheduleChronicleRefresh,
        getLastContextData: () => lastContextData
    };

    applyToolkitLayoutCss();
    syncUpgradeBannerVisibility();
    renderContextMiniBar();
    syncContextSubscription();
    pollContextUsage(180);
    void pollSideChatsForParent(true);
    restorePendingSearchJumpFromStorage();
    document.addEventListener('visibilitychange', onContextVisibilityChange);
    window.addEventListener('pagehide', stopContextSubscription);
    window.addEventListener('pageshow', onContextVisibilityChange);
    window.addEventListener('hashchange', handleConversationRouteChange);
    renderQuotaPill();
    syncProjectMemoryTopbarVisibility();
    scheduleChronicleRefresh();
    const onResumeTelemetry = () => {
        if (document.hidden || contextDisposed) return;
        scheduleChronicleRefresh();
        renderQuotaPill();
        if (quotaPopover.classList.contains('open')) renderQuotaPopover();
    };
    document.addEventListener('visibilitychange', onResumeTelemetry);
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
    syncPromptNavigator();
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
    let composerMo, lastBusy;
    function queueComposerState(records) {
        if (contextDisposed || !records.some(r => r.type === 'attributes'
            ? r.target.matches('button, [role="button"]')
            : [...r.addedNodes, ...r.removedNodes].some(node => node.nodeType === 1 &&
                (node.matches('button, [role="button"], textarea, [contenteditable]') ||
                node.querySelector('button, [role="button"], textarea, [contenteditable]'))))) return;
        const busy = isChatBusy();
        if (busy !== lastBusy) {
            lastBusy = busy;
            window.__agy_crossmem_panel?.refreshCompactAction?.();
        }
    }
    try {
        lastBusy = isChatBusy();
        composerMo = new MutationObserver(queueComposerState);
        composerMo.observe(document.body, { childList:true, subtree:true, attributes:true,
            attributeFilter:['aria-label','title','data-testid','hidden','aria-hidden'] });
    } catch {}
    let portalClassMo = null;
    try {
        portalClassMo = new MutationObserver(records => {
            if (records.some(record => record.type === 'attributes' ||
                [...record.addedNodes, ...record.removedNodes].some(node => node.matches?.('[data-cm-bm-surface]')))) {
                syncNativePortalOverlay();
            }
        });
        portalClassMo.observe(document.body, { childList: true });
        [ctxPopover, quotaPopover, bmPopover, ctxToast, starToast, welcomeToast].forEach((el) => {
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

    // Observe native layout changes once per frame. Exclude our own overlays:
    // updating a count, status or quota must not trigger a second UI pass.
    const ownSurface = '#antigravity-topbar-controls,#agy-crossmem-panel,#agy-ctx-popover,#agy-ctx-alert-toast,#agy-star-toast,#agy-welcome-toast,#agy-wn-toast,#agy-quota-popover,.agy-model-quota-wrap,#agy-bm-popover,#agy-bm-stage,#agy-bm-stage-side,#agy-prompt-nav,[data-cm-bm-surface]';
    const stopSurface = desktop.observeSurface({
        attributes: ['data-conversation-id','data-testid','aria-hidden','hidden','inert','data-state','aria-selected'],
        ignore(record) {
            return !!record.target.closest?.(ownSurface);
        },
        update() {
            if (contextDisposed) return;
            handleConversationRouteChange();
            syncQuotaOnModelLabelChange();
            renderBtwTopbarPill();
            syncPromptNavigator();
            if (lastQuotaData?.available || isQuotaLoading) ensureQuotaPillMounted();
            if (agyPortalOverlayActive && !isAnyAgyPopupOpen()) syncNativePortalOverlay();
        }
    });

    if (typeof window.__ag_register_disposer === 'function') {
        window.__ag_register_disposer(() => {
            stopSurface();
            contextDisposed = true;
            composerMo?.disconnect();
            stopContextSubscription();
            document.removeEventListener('visibilitychange', onContextVisibilityChange);
            window.removeEventListener('pagehide', stopContextSubscription);
            window.removeEventListener('pageshow', onContextVisibilityChange);
            window.removeEventListener('hashchange', handleConversationRouteChange);
            document.removeEventListener('visibilitychange', onResumeTelemetry);
            chrRequest?.abort();
            clearTimeout(chrChangeTimer);
            clearPendingSearchJump(false);
            if (searchSettleTimer) { clearTimeout(searchSettleTimer); searchSettleTimer = null; }
            clearTimeout(quotaBootTimer);
            if (quotaModelSwitchTimer) clearTimeout(quotaModelSwitchTimer);
            disconnectQuotaModelLabelObserver();
            if (quotaDebounceTimer) clearTimeout(quotaDebounceTimer);
            hydrationRetryTimers.forEach((tid) => clearTimeout(tid));
            hydrationRetryTimers.length = 0;
            cancelStarPromptTimers();
            bookmarkMirror.destroy();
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
            if (vpResizeObserver) {
                try { vpResizeObserver.disconnect(); } catch (e) {}
            }
            try { document.removeEventListener('scroll', onDocumentScrollCapture, true); } catch (e) {}
            try { document.removeEventListener('agy-native-storage-loaded-v3', onNativeStorageBridgeLoaded); } catch (e) {}
            try { document.removeEventListener('agy-native-i18n-sync-v1', onNativeI18nSyncInToolkit); } catch (e) {}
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
            try { slashMenu.dispose(); } catch (e) {}
            try { cancelStarPromptTimers(); } catch (e) {}
            try { document.removeEventListener('keydown', onChatSearchGlobalKeydown, true); } catch (e) {}
            try { document.removeEventListener('click', onQuotaDocClick, true); } catch (e) {}
            try { document.removeEventListener('keydown', onQuotaComposerKeydown, true); } catch (e) {}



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
            try { welcomeToast.remove(); } catch (e) {}
            try { bp.destroy(); } catch (e) {}
            try { bmPopover.remove(); } catch (e) {}
            try { bmStage.remove(); } catch (e) {}
            try { bmStageSide.remove(); } catch (e) {}
        });
    }
}
