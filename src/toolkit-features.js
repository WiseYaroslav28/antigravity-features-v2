// ---------------------------------------------------------------------------
// AntiGravity Features (Toolkit) v3.0 — Context Monitor, Chat Layout, Export & Prompt Navigator
// ---------------------------------------------------------------------------
const AGY_TOOLKIT_SETTINGS_KEY = 'antigravity_toolkit_settings';

const DEFAULT_TOOLKIT_SETTINGS = {
    contextEnabled: true,
    contextShowMiniBar: true,
    contextAutoPopup: true,
    contextThreshold: 80,
    chatWidth: 'default',   // 'default' | 'wide' | 'wider' | 'full'
    compactMode: false,
    promptNavEnabled: true
};

function getToolkitSettings() {
    try {
        const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(AGY_TOOLKIT_SETTINGS_KEY) : null;
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                const merged = Object.assign({}, DEFAULT_TOOLKIT_SETTINGS, parsed);
                const thr = Number(merged.contextThreshold);
                merged.contextThreshold = Number.isFinite(thr) ? Math.min(95, Math.max(50, Math.round(thr))) : 80;
                if (!['default', 'wide', 'wider', 'full'].includes(merged.chatWidth)) merged.chatWidth = 'default';
                return merged;
            }
        }
    } catch (e) {}
    return Object.assign({}, DEFAULT_TOOLKIT_SETTINGS);
}

function saveToolkitSettings(patch) {
    const next = Object.assign({}, getToolkitSettings(), patch || {});
    const thr = Number(next.contextThreshold);
    next.contextThreshold = Number.isFinite(thr) ? Math.min(95, Math.max(50, Math.round(thr))) : 80;
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(AGY_TOOLKIT_SETTINGS_KEY, JSON.stringify(next));
        }
    } catch (e) {}
    return next;
}

function formatCompactTokens(num) {
    const n = Number(num || 0);
    if (n >= 1000000) return (n / 1000000).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (n >= 1000) return (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'k';
    return String(n);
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
    const cfg = getToolkitSettings();
    let styleEl = document.getElementById('agy-toolkit-layout-style');
    if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'agy-toolkit-layout-style';
        document.head.appendChild(styleEl);
    }

    const rules = [];
    if (cfg.chatWidth === 'wide') {
        rules.push('[data-testid="autoscroll-viewport"] > div.mx-auto.w-full { max-width: 960px !important; }');
    } else if (cfg.chatWidth === 'wider') {
        rules.push('[data-testid="autoscroll-viewport"] > div.mx-auto.w-full { max-width: 1200px !important; }');
    } else if (cfg.chatWidth === 'full') {
        rules.push('[data-testid="autoscroll-viewport"] > div.mx-auto.w-full { max-width: 94% !important; }');
    }

    if (cfg.compactMode) {
        rules.push(`
            [data-testid="autoscroll-viewport"] [data-testid="agent-response"] { gap: 2px !important; }
            [data-testid="autoscroll-viewport"] [data-step-list="true"] { gap: 6px !important; }
            [data-testid="autoscroll-viewport"] .py-4 { padding-top: 8px !important; padding-bottom: 8px !important; }
            [data-testid="autoscroll-viewport"] .py-3 { padding-top: 6px !important; padding-bottom: 6px !important; }
            [data-testid="autoscroll-viewport"] .my-4 { margin-top: 6px !important; margin-bottom: 6px !important; }
            [data-testid="autoscroll-viewport"] .gap-6 { gap: 12px !important; }
            [data-testid="autoscroll-viewport"] .gap-4 { gap: 8px !important; }
        `);
    }

    styleEl.textContent = rules.join('\n');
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
    ['agy-toolkit-features-style', 'agy-toolkit-layout-style', 'agy-ctx-popover', 'agy-ctx-alert-toast', 'agy-prompt-nav'].forEach(id => {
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

        /* Context Detail Popover */
        .agy-ctx-popover {
            position: fixed;
            top: 40px;
            right: 220px;
            width: 268px;
            background: var(--card, var(--background, #1e1f22));
            border: 1px solid var(--card-border, var(--border, #3c4043));
            border-radius: 10px;
            padding: 12px;
            box-shadow: 0 10px 28px rgba(0, 0, 0, 0.36);
            color: var(--foreground, #e8eaed);
            z-index: 6600;
            display: none;
            flex-direction: column;
            gap: 8px;
            font-family: inherit;
            font-size: 11px;
            backdrop-filter: blur(12px);
            -webkit-app-region: no-drag;
        }
        .agy-ctx-popover.open { display: flex; }
        .agy-ctx-pop-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-weight: 700;
            font-size: 11.5px;
        }
        .agy-ctx-pop-close {
            cursor: pointer;
            color: var(--muted-foreground, #9aa0a6);
            padding: 1px 5px;
            border-radius: 4px;
        }
        .agy-ctx-pop-close:hover { background: var(--secondary, rgba(128,128,128,0.16)); color: var(--foreground); }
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
        .agy-ctx-grid {
            display: grid;
            grid-template-columns: 1fr auto;
            gap: 4px 10px;
            font-size: 10.5px;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-ctx-grid strong {
            color: var(--foreground, #e8eaed);
            font-weight: 600;
            font-variant-numeric: tabular-nums;
            text-align: right;
        }
        .agy-ctx-pop-actions {
            display: flex;
            gap: 6px;
            margin-top: 2px;
        }
        .agy-mini-btn {
            flex: 1;
            padding: 6px 10px;
            border-radius: 7px;
            border: 1px solid var(--border, rgba(128, 128, 128, 0.22));
            background: var(--secondary, rgba(128, 128, 128, 0.12));
            color: var(--foreground, #e8eaed);
            font-size: 10.5px;
            font-weight: 600;
            cursor: pointer;
            text-align: center;
            white-space: nowrap;
            transition: background 0.15s ease;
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
            width: 316px;
            background: var(--card, var(--background, #1e1f22));
            border: 1px solid var(--card-border, var(--border, #3c4043));
            border-radius: 11px;
            padding: 11px 12px;
            box-shadow: 0 10px 28px rgba(0, 0, 0, 0.36);
            color: var(--foreground, #e8eaed);
            z-index: 6620;
            display: none;
            flex-direction: column;
            gap: 8px;
            font-family: inherit;
            backdrop-filter: blur(14px);
            -webkit-app-region: no-drag;
            animation: agy-toast-in 0.18s ease-out;
        }
        .agy-ctx-alert-toast.visible { display: flex; }
        @keyframes agy-toast-in {
            from { opacity: 0; transform: translateY(-6px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .agy-ctx-alert-title {
            font-size: 11.5px;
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
            font-size: 10.5px;
            line-height: 1.45;
            color: var(--muted-foreground, #9aa0a6);
        }

        /* Floating Quick Prompt Navigator */
        .agy-prompt-nav {
            position: fixed;
            right: 18px;
            bottom: 92px;
            z-index: 54;
            display: none;
            flex-direction: column;
            align-items: flex-end;
            gap: 6px;
            font-family: inherit;
            -webkit-app-region: no-drag;
            user-select: none;
        }
        .agy-prompt-nav.visible { display: flex; }
        .agy-prompt-nav-pill {
            display: inline-flex;
            align-items: center;
            gap: 2px;
            padding: 3px;
            border-radius: 9999px;
            background: var(--card, rgba(24, 24, 27, 0.88));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.24));
            box-shadow: 0 4px 14px rgba(0, 0, 0, 0.24);
            backdrop-filter: blur(10px);
            opacity: 0.72;
            transition: opacity 0.15s ease;
        }
        .agy-prompt-nav:hover .agy-prompt-nav-pill,
        .agy-prompt-nav.drawer-open .agy-prompt-nav-pill {
            opacity: 1;
        }
        .agy-pnav-btn {
            height: 24px;
            min-width: 24px;
            padding: 0 6px;
            border: none;
            border-radius: 9999px;
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            font-size: 11px;
            font-weight: 600;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 3px;
            transition: background 0.15s ease, color 0.15s ease;
        }
        .agy-pnav-btn:hover {
            background: var(--secondary, rgba(128, 128, 128, 0.18));
            color: var(--foreground, #e8eaed);
        }
        .agy-prompt-drawer {
            display: none;
            flex-direction: column;
            width: 270px;
            max-height: 290px;
            background: var(--card, var(--background, #1e1f22));
            border: 1px solid var(--card-border, var(--border, #3c4043));
            border-radius: 10px;
            box-shadow: 0 10px 28px rgba(0, 0, 0, 0.36);
            overflow: hidden;
            backdrop-filter: blur(12px);
        }
        .agy-prompt-nav.drawer-open .agy-prompt-drawer { display: flex; }
        .agy-prompt-drawer-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 10px;
            font-size: 11px;
            font-weight: 700;
            color: var(--foreground, #e8eaed);
            border-bottom: 1px solid var(--border, rgba(128, 128, 128, 0.18));
        }
        .agy-prompt-drawer-list {
            overflow-y: auto;
            padding: 4px;
            display: flex;
            flex-direction: column;
            gap: 2px;
        }
        .agy-prompt-item {
            display: flex;
            align-items: flex-start;
            gap: 6px;
            padding: 5px 7px;
            border-radius: 6px;
            border: none;
            background: transparent;
            color: var(--foreground, #e8eaed);
            font-size: 11px;
            text-align: left;
            cursor: pointer;
            line-height: 1.35;
        }
        .agy-prompt-item:hover { background: var(--secondary, rgba(128, 128, 128, 0.16)); }
        .agy-prompt-num {
            color: var(--muted-foreground, #9aa0a6);
            font-size: 10px;
            font-weight: 700;
            min-width: 18px;
            font-variant-numeric: tabular-nums;
        }
        .agy-prompt-text {
            overflow: hidden;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            word-break: break-word;
        }
        .agy-prompt-flash {
            outline: 2px solid rgba(99, 102, 241, 0.7) !important;
            outline-offset: 4px;
            border-radius: 8px;
            transition: outline-color 0.6s ease;
        }
    `;
    document.head.appendChild(featStyle);

    // Context detail popover
    const ctxPopover = document.createElement('div');
    ctxPopover.id = 'agy-ctx-popover';
    ctxPopover.className = 'agy-ctx-popover';
    document.body.appendChild(ctxPopover);

    // Threshold Auto-Popup Toast
    const ctxToast = document.createElement('div');
    ctxToast.id = 'agy-ctx-alert-toast';
    ctxToast.className = 'agy-ctx-alert-toast';
    document.body.appendChild(ctxToast);

    // Floating Quick Prompt Navigator
    const promptNav = document.createElement('div');
    promptNav.id = 'agy-prompt-nav';
    promptNav.className = 'agy-prompt-nav';
    promptNav.innerHTML = `
        <div class="agy-prompt-drawer" id="agy-prompt-drawer">
            <div class="agy-prompt-drawer-head">
                <span id="agy-prompt-drawer-title"></span>
                <span class="agy-ctx-pop-close" id="agy-prompt-drawer-close">✕</span>
            </div>
            <div class="agy-prompt-drawer-list" id="agy-prompt-drawer-list"></div>
        </div>
        <div class="agy-prompt-nav-pill">
            <button type="button" class="agy-pnav-btn" id="agy-pnav-top">↑</button>
            <button type="button" class="agy-pnav-btn" id="agy-pnav-list">☰ <span id="agy-pnav-count">0</span></button>
            <button type="button" class="agy-pnav-btn" id="agy-pnav-bottom">↓</button>
        </div>
    `;
    document.body.appendChild(promptNav);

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

    function renderContextPopover() {
        if (!ctxPopover.classList.contains('open')) return;
        const cfg = getToolkitSettings();
        const convId = getActiveConversationId();
        const d = (lastContextData && lastContextData.convId === convId) ? lastContextData : null;
        if (isLoadingContext && convId) {
            ctxPopover.innerHTML = `
                <div class="agy-ctx-pop-head">
                    <span>🧠 ${tk('ctxTitle')}</span>
                    <span class="agy-ctx-pop-close" id="agy-ctx-pop-close">✕</span>
                </div>
                <div class="agy-ctx-bar-lg" style="position:relative;">
                    <div class="agy-ctx-bar-lg-fill" style="width:45%;background:linear-gradient(90deg,transparent,rgba(148,163,184,0.75),transparent);animation:agy-ctx-shimmer 0.9s linear infinite;"></div>
                </div>
                <div style="color:var(--muted-foreground,#9aa0a6);font-size:10.5px;">⏳ ${tk('ctxLoading')}</div>
            `;
        } else if (!d || !d.available) {
            ctxPopover.innerHTML = `
                <div class="agy-ctx-pop-head">
                    <span>🧠 ${tk('ctxTitle')}</span>
                    <span class="agy-ctx-pop-close" id="agy-ctx-pop-close">✕</span>
                </div>
                <div style="color:var(--muted-foreground,#9aa0a6);font-size:10.5px;">${tk('ctxNoChat')}</div>
            `;
        } else {
            const color = getLevelColor(d.percent, cfg.contextThreshold);
            ctxPopover.innerHTML = `
                <div class="agy-ctx-pop-head">
                    <span>🧠 ${tk('ctxTitle')}</span>
                    <span class="agy-ctx-pop-close" id="agy-ctx-pop-close">✕</span>
                </div>
                <div class="agy-ctx-bar-lg">
                    <div class="agy-ctx-bar-lg-fill" style="width:${d.percent}%;background:${color};"></div>
                </div>
                <div class="agy-ctx-grid">
                    <span>${tk('ctxTokens')}</span><strong>${formatCompactTokens(d.contextUsed)} / ${formatCompactTokens(d.contextLimit)} (${d.percent}%)</strong>
                    <span>${tk('ctxModel')}</span><strong>${d.model || '—'}</strong>
                    <span>${tk('ctxCacheHit')}</span><strong>${d.cacheHitRate}%</strong>
                    <span>${tk('ctxLastOut')}</span><strong>${formatCompactTokens(d.outputTokens)}</strong>
                    <span>${tk('ctxThreshold')}</span><strong>${cfg.contextThreshold}%</strong>
                </div>
                <div class="agy-ctx-pop-actions">
                    <button type="button" class="agy-mini-btn accent" id="agy-ctx-copy-compact">📋 ${tk('ctxCopyCompact')}</button>
                </div>
            `;
        }

        const closeBtn = ctxPopover.querySelector('#agy-ctx-pop-close');
        if (closeBtn) closeBtn.addEventListener('click', () => ctxPopover.classList.remove('open'));
        const copyBtn = ctxPopover.querySelector('#agy-ctx-copy-compact');
        if (copyBtn) {
            copyBtn.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText('/compact');
                    copyBtn.textContent = '✅ ' + tk('ctxCopied');
                    setTimeout(() => { copyBtn.textContent = '📋 ' + tk('ctxCopyCompact'); }, 1500);
                } catch (e) {}
            });
        }
    }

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
        const w = panelWidth || panelEl.offsetWidth || 300;
        const top = Math.min(Math.max(8, window.innerHeight - 210), Math.round(r.bottom + 8));
        const left = Math.min(Math.max(12, Math.round(r.left)), Math.max(12, window.innerWidth - w - 12));
        panelEl.style.top = top + 'px';
        panelEl.style.left = left + 'px';
        panelEl.style.right = 'auto';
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
                <button type="button" class="agy-mini-btn accent" id="agy-toast-copy">📋 ${tk('ctxCopyCompact')}</button>
                <button type="button" class="agy-mini-btn" id="agy-toast-dismiss">${tk('ctxDismiss')}</button>
            </div>
        `;
        positionDropdownUnderAnchor(ctxToast, null, 316);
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
                    cpBtn.textContent = '✅ ' + tk('ctxCopied');
                    setTimeout(dismissFn, 1100);
                } catch (e) {}
            });
        }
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
            renderContextPopover();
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
                renderContextPopover();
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
            renderContextPopover();
            maybeTriggerThresholdToast(data);
        } catch (e) {
            if (mySeq !== ctxReqSeq) return;
            isLoadingContext = false;
            renderContextMiniBar();
            renderContextPopover();
        }
    }

    function handleConversationRouteChange() {
        const nextConvId = getActiveConversationId();
        if (nextConvId === activeConvId) return;
        activeConvId = nextConvId;
        lastContextData = null;
        ctxReqSeq++;
        ctxToast.classList.remove('visible');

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
        syncPromptNavigator();
    }

    function openContextPopoverNearMiniBar(anchorEl) {
        if (ctxPopover.classList.contains('open')) {
            ctxPopover.classList.remove('open');
            return;
        }
        positionDropdownUnderAnchor(ctxPopover, anchorEl, 268);
        ctxPopover.classList.add('open');
        renderContextPopover();
    }

    // Prompt Navigator logic
    function syncPromptNavigator() {
        const cfg = getToolkitSettings();
        const convId = getActiveConversationId();
        const viewport = document.querySelector('[data-testid="autoscroll-viewport"]');
        if (!cfg.promptNavEnabled || !convId || !viewport) {
            promptNav.classList.remove('visible', 'drawer-open');
            return;
        }
        const msgs = Array.from(viewport.querySelectorAll('[data-testid="user-message-content"]'));
        if (msgs.length < 2) {
            promptNav.classList.remove('visible', 'drawer-open');
            return;
        }
        promptNav.classList.add('visible');
        const cntEl = document.getElementById('agy-pnav-count');
        const titleEl = document.getElementById('agy-prompt-drawer-title');
        const topBtn = document.getElementById('agy-pnav-top');
        const botBtn = document.getElementById('agy-pnav-bottom');
        if (cntEl) cntEl.textContent = String(msgs.length);
        if (titleEl) titleEl.textContent = `${tk('navTitle')} (${msgs.length})`;
        if (topBtn) topBtn.title = tk('navTop');
        if (botBtn) botBtn.title = tk('navBottom');

        if (promptNav.classList.contains('drawer-open')) {
            const listEl = document.getElementById('agy-prompt-drawer-list');
            if (listEl) {
                listEl.innerHTML = '';
                msgs.forEach((el, idx) => {
                    const txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'agy-prompt-item';
                    btn.innerHTML = `<span class="agy-prompt-num">#${idx + 1}</span><span class="agy-prompt-text"></span>`;
                    btn.querySelector('.agy-prompt-text').textContent = txt.slice(0, 120) || '(attachment)';
                    btn.addEventListener('click', () => {
                        try {
                            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            el.classList.add('agy-prompt-flash');
                            setTimeout(() => el.classList.remove('agy-prompt-flash'), 1200);
                        } catch (e) {}
                        promptNav.classList.remove('drawer-open');
                    });
                    listEl.appendChild(btn);
                });
            }
        }
    }

    const pnavTop = document.getElementById('agy-pnav-top');
    const pnavBot = document.getElementById('agy-pnav-bottom');
    const pnavList = document.getElementById('agy-pnav-list');
    const pnavClose = document.getElementById('agy-prompt-drawer-close');
    if (pnavTop) {
        pnavTop.addEventListener('click', () => {
            const vp = document.querySelector('[data-testid="autoscroll-viewport"]');
            if (vp) vp.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
    if (pnavBot) {
        pnavBot.addEventListener('click', () => {
            const vp = document.querySelector('[data-testid="autoscroll-viewport"]');
            if (vp) vp.scrollTo({ top: vp.scrollHeight, behavior: 'smooth' });
        });
    }
    if (pnavList) {
        pnavList.addEventListener('click', (e) => {
            e.stopPropagation();
            promptNav.classList.toggle('drawer-open');
            syncPromptNavigator();
        });
    }
    if (pnavClose) {
        pnavClose.addEventListener('click', () => promptNav.classList.remove('drawer-open'));
    }

    const onOutsideClick = (e) => {
        if (ctxPopover.classList.contains('open')) {
            const mini = document.getElementById('agy-ctx-mini-bar');
            if (!ctxPopover.contains(e.target) && (!mini || !mini.contains(e.target))) {
                ctxPopover.classList.remove('open');
            }
        }
        if (promptNav.classList.contains('drawer-open') && !promptNav.contains(e.target)) {
            promptNav.classList.remove('drawer-open');
        }
    };
    document.addEventListener('pointerdown', onOutsideClick, true);

    // Expose clean API for topbar-ui.js
    window.__agy_toolkit_api = {
        getSettings: getToolkitSettings,
        saveSettings: (patch) => {
            const next = saveToolkitSettings(patch);
            applyToolkitLayoutCss();
            if (!next.contextEnabled) {
                ctxPopover.classList.remove('open');
                ctxToast.classList.remove('visible');
            } else if (next.contextShowMiniBar || !next.contextAutoPopup) {
                ctxToast.classList.remove('visible');
            }
            renderContextMiniBar();
            renderContextPopover();
            if (next.contextEnabled && lastContextData) maybeTriggerThresholdToast(lastContextData);
            syncPromptNavigator();
            if (next.contextEnabled) pollContextUsage(0);
            return next;
        },
        refreshI18n: () => {
            renderContextMiniBar();
            renderContextPopover();
            syncPromptNavigator();
            if (ctxToast.classList.contains('visible') && lastContextData) {
                maybeTriggerThresholdToast(lastContextData);
            }
        },
        openContextPopover: openContextPopoverNearMiniBar,
        exportChat: exportActiveChatMarkdown,
        pollContextNow: pollContextUsage,
        getLastContextData: () => lastContextData
    };

    applyToolkitLayoutCss();
    renderContextMiniBar();
    pollContextUsage(180);
    syncPromptNavigator();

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

    const routeWatchTimer = setInterval(handleConversationRouteChange, 150);
    const ctxPollTimer = setInterval(() => pollContextUsage(0), 4000);
    const navSyncTimer = setInterval(syncPromptNavigator, 2500);

    if (typeof window.__ag_register_disposer === 'function') {
        window.__ag_register_disposer(() => {
            clearInterval(routeWatchTimer);
            clearInterval(ctxPollTimer);
            clearInterval(navSyncTimer);
            try { window.removeEventListener('popstate', handleConversationRouteChange); } catch (e) {}
            try {
                if (history.pushState === wrappedPushState) history.pushState = origPushState;
                if (history.replaceState === wrappedReplaceState) history.replaceState = origReplaceState;
            } catch (e) {}
            try { document.removeEventListener('pointerdown', onOutsideClick, true); } catch (e) {}
            try { featStyle.remove(); } catch (e) {}
            const lay = document.getElementById('agy-toolkit-layout-style');
            if (lay) try { lay.remove(); } catch (e) {}
            try { ctxPopover.remove(); } catch (e) {}
            try { ctxToast.remove(); } catch (e) {}
            try { promptNav.remove(); } catch (e) {}
        });
    }
}
