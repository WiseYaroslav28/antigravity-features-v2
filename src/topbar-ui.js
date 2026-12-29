function initLanguageSwitcher() {
    const existingWrapper = document.getElementById('antigravity-topbar-controls');
    if (existingWrapper) existingWrapper.remove();
    const existingBackdrop = document.getElementById('antigravity-popup-backdrop');
    if (existingBackdrop) existingBackdrop.remove();
    const existingLangDrop = document.getElementById('agy-lang-dropdown');
    if (existingLangDrop) existingLangDrop.remove();
    const existingTourBackdrop = document.getElementById('agy-tour-backdrop');
    if (existingTourBackdrop) existingTourBackdrop.remove();
    const existingTourCard = document.getElementById('agy-tour-card');
    if (existingTourCard) existingTourCard.remove();
    const existingSwitcher = document.getElementById('antigravity-lang-switcher');
    if (existingSwitcher) existingSwitcher.remove();
    const existingStyle = document.getElementById('antigravity-lang-switcher-style');
    if (existingStyle) existingStyle.remove();
    if (window.__antigravity_status_interval) {
        clearInterval(window.__antigravity_status_interval);
        window.__antigravity_status_interval = null;
    }
    if (window.__antigravity_remote_check_interval) {
        clearInterval(window.__antigravity_remote_check_interval);
        window.__antigravity_remote_check_interval = null;
    }

    const FALLBACK_VERSION = AGY_TOOLKIT_VERSION;
    const DEFAULT_CHANGELOG_V300 = (typeof AGY_DEFAULT_CHANGELOG === 'string' && AGY_DEFAULT_CHANGELOG) ? AGY_DEFAULT_CHANGELOG : '';
    const isFreshFallbackBump = !window.__antigravity_local_version || compareSemverClient(FALLBACK_VERSION, window.__antigravity_local_version) >= 0;
    if (!window.__antigravity_local_version || compareSemverClient(FALLBACK_VERSION, window.__antigravity_local_version) > 0) {
        window.__antigravity_local_version = FALLBACK_VERSION;
    }
    let currentLocalVersion = window.__antigravity_local_version;
    if (!window.__antigravity_remote_version || compareSemverClient(currentLocalVersion, window.__antigravity_remote_version) >= 0 || (isFreshFallbackBump && !String(window.__antigravity_remote_changelog || '').includes('v' + FALLBACK_VERSION))) {
        window.__antigravity_remote_version = currentLocalVersion;
        if (DEFAULT_CHANGELOG_V300) {
            window.__antigravity_remote_changelog = DEFAULT_CHANGELOG_V300;
        }
    }
    let latestGithubVersion = window.__antigravity_remote_version;
    let latestGithubChangelog = window.__antigravity_remote_changelog || DEFAULT_CHANGELOG_V300;
    let isUpdatePending = false;
    let hasRemoteUpdate = false;
    let isBusyUpdating = false;
    let lastCheckedTimeStr = '';
    let autoUpdateEditedInSession = false;
    let updateChannelEditedInSession = false;
    const readPersistedUpdatePref = (lsKey, nativeCookieKey) => {
        try {
            const v = localStorage.getItem(lsKey);
            if (v != null && v !== '') return v;
        } catch (e) {}
        try {
            if (typeof readAgyNativeStorageKey === 'function') {
                const nv = readAgyNativeStorageKey(nativeCookieKey);
                if (nv != null && nv !== '') {
                    try { localStorage.setItem(lsKey, nv); } catch (e) {}
                    return nv;
                }
            }
        } catch (e) {}
        try {
            if (typeof readAgyCookie === 'function') {
                const cv = readAgyCookie(nativeCookieKey);
                if (cv != null && cv !== '') {
                    try { localStorage.setItem(lsKey, cv); } catch (e) {}
                    return cv;
                }
            }
        } catch (e) {}
        return null;
    };
    const persistAutoUpdateLocal = (enabled, opts) => {
        const val = enabled ? 'true' : 'false';
        try { localStorage.setItem('antigravity_auto_update', val); } catch (e) {}
        try { if (typeof writeAgyCookie === 'function') writeAgyCookie('agy_auto_update', val); } catch (e) {}
        if (!(opts && opts.skipNativeSync)) {
            try { if (typeof writeAgyNativeStorage === 'function') writeAgyNativeStorage({ agy_auto_update: val }); } catch (e) {}
        }
    };
    const persistUpdateChannelLocal = (ch, opts) => {
        const val = ch === 'beta' ? 'beta' : 'stable';
        try { localStorage.setItem('antigravity_update_channel', val); } catch (e) {}
        try { if (typeof writeAgyCookie === 'function') writeAgyCookie('agy_update_channel', val); } catch (e) {}
        if (!(opts && opts.skipNativeSync)) {
            try { if (typeof writeAgyNativeStorage === 'function') writeAgyNativeStorage({ agy_update_channel: val }); } catch (e) {}
        }
    };
    let autoUpdateEnabled = true;
    {
        const savedAutoUpd = readPersistedUpdatePref('antigravity_auto_update', 'agy_auto_update');
        if (savedAutoUpd === 'false' || savedAutoUpd === '0') autoUpdateEnabled = false;
    }
    let updateChannel = 'stable';
    {
        if (readPersistedUpdatePref('antigravity_update_channel', 'agy_update_channel') === 'beta') updateChannel = 'beta';
    }
    window.__agy_apply_hydrated_update_prefs = (nativeAutoUpd, nativeCh) => {
        let changed = false;
        if (!autoUpdateEditedInSession && (nativeAutoUpd === 'true' || nativeAutoUpd === 'false' || nativeAutoUpd === '1' || nativeAutoUpd === '0')) {
            let pending = false;
            try { pending = localStorage.getItem('antigravity_auto_update_pending_sync') === '1'; } catch (e) {}
            if (!pending) {
                const nextAuto = !(nativeAutoUpd === 'false' || nativeAutoUpd === '0');
                if (autoUpdateEnabled !== nextAuto) {
                    autoUpdateEnabled = nextAuto;
                    changed = true;
                }
                persistAutoUpdateLocal(autoUpdateEnabled, { skipNativeSync: true });
            }
        }
        if (!updateChannelEditedInSession && (nativeCh === 'beta' || nativeCh === 'stable')) {
            let pending = false;
            try { pending = localStorage.getItem('antigravity_update_channel_pending_sync') === '1'; } catch (e) {}
            if (!pending) {
                if (updateChannel !== nativeCh) {
                    updateChannel = nativeCh;
                    changed = true;
                }
                persistUpdateChannelLocal(updateChannel, { skipNativeSync: true });
            }
        }
        if (changed) {
            try { renderVersionState(); } catch (e) {}
        }
    };
    let statusFailStreak = 0;
    let sshStatusBlocked = false;
    let diagOverall = 'ok';
    let setupPending = false;
    function openExternalUrl(url) {
        if (window.electronNative && typeof window.electronNative.openExternal === 'function') {
            window.electronNative.openExternal(url);
        } else if (typeof window.__antigravity_open_external === 'function') {
            window.__antigravity_open_external(url);
        } else {
            window.open(url, '_blank', 'noopener,noreferrer');
        }
    }

    const langDropdown = document.createElement('div');
    langDropdown.id = 'agy-lang-dropdown';
    langDropdown.className = 'agy-lang-dropdown';
    langDropdown.setAttribute('role', 'listbox');
    let langOpenedAt = 0;

    const isMacPlatform = (typeof navigator !== 'undefined' && /mac/i.test(navigator.platform || navigator.userAgent || ''));
    const searchShortcutLabel = isMacPlatform ? '⌘⇧F' : 'Ctrl+Shift+F';

    const wrapper = document.createElement('div');
    wrapper.id = 'antigravity-topbar-controls';
    wrapper.className = 'topbar-controls-wrapper';
    wrapper.innerHTML = `
        <div id="antigravity-lang-switcher" class="lang-switcher">
            <div class="lang-btn" id="lang-btn-en" role="button" tabindex="0"><span>EN</span></div>
            <div class="lang-btn" id="lang-btn-alt" role="button" tabindex="0"><span id="lang-btn-alt-label">RU</span></div>
            <div class="lang-btn lang-caret-btn" id="lang-btn-menu" role="button" tabindex="0" aria-haspopup="listbox" aria-expanded="false"><span>▾</span></div>
        </div>
    `;

    const desktop = window.crossmemDesktop;
    const { controls } = desktop.createButtons(true);
    wrapper.prepend(...controls);
    const style = document.createElement('style');
    style.id = 'antigravity-lang-switcher-style';
    style.innerHTML = `
        .agy-popup-backdrop.active { display: block; }
        .topbar-controls-wrapper {
            position: fixed;
            top: 6px;
            right: 210px;
            height: 28px;
            z-index: 6490;
            display: flex;
            align-items: center;
            gap: 4px;
            font-family: inherit;
            -webkit-app-region: no-drag;
            user-select: none;
            opacity: 0;
            pointer-events: none;
            transition: none !important;
        }
        .topbar-controls-wrapper.agy-topbar-ready {
            opacity: 1;
            pointer-events: auto;
            transition: opacity 0.14s ease !important;
        }
        .topbar-controls-wrapper.show-popup { z-index: 6500; }

        .lang-switcher {
            display: flex;
            align-items: center;
            height: 28px;
            box-sizing: border-box;
            -webkit-app-region: no-drag;
            pointer-events: auto;
            background: var(--secondary, rgba(128, 128, 128, 0.06));
            border: 1px solid var(--card-border, var(--border, rgba(128, 128, 128, 0.28)));
            border-radius: 9999px;
            padding: 2px;
            gap: 1px;
            font-size: 11px;
            line-height: 1;
            color: var(--secondary-foreground, var(--muted-foreground, #64748b));
            transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
        }
        .lang-switcher:hover {
            border-color: var(--glass-border, var(--border, rgba(128, 128, 128, 0.35)));
        }
        .lang-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 3px;
            height: 100%;
            min-width: 28px;
            box-sizing: border-box;
            -webkit-app-region: no-drag;
            pointer-events: auto;
            padding: 0 7px;
            border-radius: 9999px;
            cursor: pointer;
            font-weight: 500;
            line-height: 1;
            letter-spacing: 0.01em;
            transition: background-color 0.15s ease, color 0.15s ease;
        }
        .lang-btn.lang-caret-btn {
            min-width: 24px;
            padding: 0 6px;
            font-size: 10.5px;
            opacity: 0.88;
        }
        .lang-btn > span {
            display: inline-block;
            line-height: 1;
            transform: translateY(0.5px);
            pointer-events: none;
        }
        .lang-btn.active {
            background: var(--secondary, rgba(128, 128, 128, 0.18));
            color: var(--foreground, #e8eaed);
            font-weight: 600;
        }
        .lang-btn:hover:not(.active) {
            background: var(--muted, rgba(128, 128, 128, 0.08));
            color: var(--secondary-foreground, var(--foreground));
        }

        /* 12-Language Dropdown (same proven fixed top-z stacking as #agy-ctx-popover) */
        .agy-lang-dropdown {
            position: fixed;
            inset: auto;
            margin: 0;
            top: 40px;
            right: auto;
            left: 16px;
            width: 228px;
            height: auto;
            box-sizing: border-box;
            max-height: min(420px, calc(100vh - 60px));
            overflow-y: auto;
            overscroll-behavior: contain;
            background: var(--popover, var(--card, var(--background, #1c1d22)));
            border: 1px solid var(--card-border, var(--border, #3c4043));
            border-radius: 12px;
            padding: 6px;
            box-shadow: 0 18px 42px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(0, 0, 0, 0.22);
            color: var(--foreground, #e8eaed);
            z-index: 2147483646;
            display: none;
            flex-direction: column;
            gap: 2px;
            font-family: inherit;
            backdrop-filter: blur(16px);
            -webkit-app-region: no-drag;
            pointer-events: auto;
            user-select: none;
        }
        .agy-lang-dropdown.open { display: flex !important; visibility: visible !important; opacity: 1 !important; }
        .agy-lang-drop-title {
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            color: var(--muted-foreground, #9aa0a6);
            padding: 4px 8px 6px;
        }
        /* Тумблер отключения DOM-перевода интерфейса IDE внутри меню выбора языка */
        .agy-lang-dom-toggle-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            width: 100%;
            box-sizing: border-box;
            padding: 6px 8px;
            margin-bottom: 4px;
            border: 1px solid var(--card-border, var(--border, rgba(128, 128, 128, 0.22)));
            border-radius: 8px;
            background: var(--muted, rgba(128, 128, 128, 0.08));
            color: var(--foreground, #e8eaed);
            font-size: 11px;
            font-weight: 500;
            cursor: pointer;
            text-align: left;
            transition: background 0.12s ease, border-color 0.12s ease;
        }
        .agy-lang-dom-toggle-row:hover {
            background: var(--secondary, rgba(128, 128, 128, 0.16));
        }
        .agy-lang-dom-toggle-label {
            background: transparent !important;
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
            color: inherit;
        }
        .agy-lang-switch {
            position: relative;
            flex-shrink: 0;
            width: 28px;
            height: 16px;
            border-radius: 999px;
            background: rgba(128, 128, 128, 0.36);
            transition: background 0.16s ease;
        }
        .agy-lang-switch::after {
            content: '';
            position: absolute;
            top: 2px;
            left: 2px;
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: #ffffff;
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.28);
            transition: transform 0.16s ease;
        }
        .agy-lang-switch.on {
            background: var(--cm-emerald, #10b981);
        }
        .agy-lang-switch.on::after {
            transform: translateX(12px);
        }
        .lang-switcher.agy-dom-trans-off .lang-btn.active {
            opacity: 0.62;
        }
        .agy-lang-option {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            width: 100%;
            box-sizing: border-box;
            padding: 6px 8px;
            border: none;
            border-radius: 7px;
            background: transparent;
            color: var(--foreground, #e8eaed);
            font-size: 11.5px;
            cursor: pointer;
            text-align: left;
            transition: background 0.12s ease;
        }
        .agy-lang-option:hover { background: var(--secondary, rgba(128, 128, 128, 0.14)); }
        .agy-lang-option.selected {
            background: var(--secondary, rgba(128, 128, 128, 0.22));
            font-weight: 600;
        }
        .agy-lang-opt-left {
            display: flex;
            align-items: center;
            gap: 7px;
            min-width: 0;
        }
        .agy-lang-code-tag {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-width: 26px;
            padding: 2px 4px;
            border-radius: 5px;
            background: var(--muted, rgba(128, 128, 128, 0.14));
            color: var(--muted-foreground, #9aa0a6);
            font-size: 9.5px;
            font-weight: 700;
        }
        .agy-lang-option.selected .agy-lang-code-tag {
            background: var(--cm-emerald-bg);
            color: var(--cm-emerald);
        }
        .agy-lang-os-badge {
            font-size: 9px;
            padding: 1px 5px;
            border-radius: 9999px;
            background: var(--cm-emerald-bg);
            color: var(--cm-emerald);
            font-weight: 600;
        }
        .agy-lang-check {
            color: var(--cm-emerald);
            font-size: 11px;
            font-weight: 700;
        }
        /* The common .cm-info supplies the button. AGY owns its update state. */
        .topbar-controls-wrapper.show-popup .version-status-btn {
            background: var(--cm-emerald-bg);
            border-color: var(--cm-emerald-bd);
            color: var(--cm-emerald);
        }
        .version-status-btn .agy-settings-svg {
            pointer-events: none;
            display: block;
        }
        .agy-info-dot {
            display: none;
            position: absolute;
            top: 3px;
            right: 3px;
            width: 6px;
            height: 6px;
            border-radius: 50%;
            pointer-events: none;
            transition: background-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
        }
        .version-status-btn.state-attention {
            border-color: rgba(251, 191, 36, 0.48);
        }
        .version-status-btn.state-attention .agy-info-dot {
            display: block;
            background-color: #fbbf24;
            box-shadow: 0 0 6px rgba(251, 191, 36, 0.95);
            animation: agy-dot-blink 1.2s infinite alternate;
        }
        .version-status-btn.state-error {
            border-color: rgba(248, 113, 113, 0.72);
            color: #fca5a5;
        }
        .version-status-btn.state-error .agy-info-dot {
            display: block;
            background-color: #ef4444;
            box-shadow: 0 0 8px rgba(239, 68, 68, 0.95);
            animation: agy-dot-blink 0.85s infinite alternate;
        }
        .version-status-btn.state-checking .agy-info-dot {
            display: block;
            background-color: #60a5fa;
            box-shadow: 0 0 6px #60a5fa;
            animation: agy-dot-blink 0.5s infinite alternate;
        }
        @keyframes agy-dot-blink {
            0% { transform: scale(0.75); opacity: 0.55; }
            100% { transform: scale(1.18); opacity: 1; }
        }

        /* Widen Model Selector dropdown beyond native max-w-80 (320px) so model names & badges never truncate */
        .agy-overlay:has([data-testid="model-selector-panel"]) {
            width: max-content !important;
            min-width: min(370px, calc(100vw - 24px)) !important;
            max-width: min(460px, calc(100vw - 24px)) !important;
        }
        [data-testid="model-selector-panel"] [role="menuitem"] {
            gap: 8px;
            padding-left: 10px;
            padding-right: 10px;
        }

    `;
    style.textContent += desktop.agyCss;
    document.head.appendChild(style);
    // Keep the two palettes in mutually exclusive <style> elements so neither can
    // fight the other over CSS specificity in light or dark mode.
    for (const oldId of ['agy-cm-standard-theme-style', 'agy-cm-native-theme-style']) {
        const prev = document.getElementById(oldId);
        if (prev) prev.remove();
    }
    const standardThemeStyle = document.createElement('style');
    standardThemeStyle.id = 'agy-cm-standard-theme-style';
    standardThemeStyle.textContent = `
        #antigravity-topbar-controls, #agy-lang-dropdown,
        .agy-model-quota-wrap, #agy-quota-popover, #agy-ctx-alert-toast, #agy-bm-popover,
        #agy-ctx-popover, .agy-star-toast, .agy-wn-toast, #agy-cm-slash-menu {
            --cm-bg: #0f131b;
            --cm-fg: #e6edf3;
            --cm-surface: #141822;
            --cm-card: #191f2c;
            --cm-muted: #94a3b8;
            --cm-hover: rgba(255, 255, 255, 0.06);
            --cm-border: rgba(255, 255, 255, 0.12);
            --cm-border-strong: rgba(255, 255, 255, 0.26);
            --cm-emerald: #34d399;
            --cm-emerald-solid: #10b981;
            --cm-emerald-bg: rgba(16, 185, 129, 0.16);
            --cm-emerald-bd: rgba(52, 211, 153, 0.45);
            --cm-pill-bg: rgba(255, 255, 255, 0.055);
            --cm-pill-bd: rgba(255, 255, 255, 0.13);
            --cm-pill-hover: rgba(255, 255, 255, 0.11);
            --cm-ctx-bg: rgba(16, 17, 22, 0.85);
            --cm-info-fg: #cbd5e1;
            --cm-amber: #fbbf24;
            --cm-danger: #f87171;
        }
        :is(html, body):is(.light, [data-theme="light"]) :is(
            #antigravity-topbar-controls, #agy-lang-dropdown,
            .agy-model-quota-wrap, #agy-quota-popover, #agy-ctx-alert-toast, #agy-bm-popover,
            #agy-ctx-popover, .agy-star-toast, .agy-wn-toast, #agy-cm-slash-menu) {
            --cm-bg: #ffffff;
            --cm-fg: #0f172a;
            --cm-surface: #ffffff;
            --cm-card: #f8fafc;
            --cm-muted: #475569;
            --cm-hover: rgba(15, 23, 42, 0.05);
            --cm-border: rgba(15, 23, 42, 0.14);
            --cm-border-strong: rgba(15, 23, 42, 0.28);
            --cm-emerald: #059669;
            --cm-emerald-solid: #059669;
            --cm-emerald-bg: rgba(5, 150, 105, 0.12);
            --cm-emerald-bd: rgba(5, 150, 105, 0.38);
            --cm-pill-bg: rgba(15, 23, 42, 0.045);
            --cm-pill-bd: rgba(15, 23, 42, 0.16);
            --cm-pill-hover: rgba(15, 23, 42, 0.09);
            --cm-ctx-bg: #f1f5f9;
            --cm-info-fg: #475569;
            --cm-amber: #b45309;
            --cm-danger: #dc2626;
        }
    `;
    document.head.appendChild(standardThemeStyle);
    const nativeThemeStyle = document.createElement('style');
    nativeThemeStyle.id = 'agy-cm-native-theme-style';
    nativeThemeStyle.textContent = `
        #antigravity-topbar-controls, #agy-crossmem-panel, #agy-lang-dropdown,
        .agy-model-quota-wrap, #agy-quota-popover, #agy-ctx-alert-toast, #agy-bm-popover,
        #agy-ctx-popover, .agy-star-toast, .agy-wn-toast, #agy-cm-slash-menu {
            color-scheme: inherit;
            --cm-bg: var(--background, Canvas);
            --cm-fg: var(--foreground, CanvasText);
            --cm-surface: var(--popover, var(--card, var(--cm-bg)));
            --cm-card: var(--secondary, color-mix(in srgb, var(--cm-fg) 8%, var(--cm-surface)));
            --cm-muted: color-mix(in srgb, var(--cm-fg) 78%, var(--cm-surface));
            --cm-hover: color-mix(in srgb, var(--cm-fg) 6%, transparent);
            --cm-border: var(--border, color-mix(in srgb, var(--cm-fg) 16%, transparent));
            --cm-border-strong: color-mix(in srgb, var(--cm-fg) 32%, transparent);
            --cm-emerald: var(--primary, var(--cm-fg));
            --cm-emerald-solid: var(--cm-emerald);
            --cm-emerald-bg: color-mix(in srgb, var(--cm-emerald) 12%, transparent);
            --cm-emerald-bd: color-mix(in srgb, var(--cm-emerald) 46%, transparent);
            --cm-pill-bg: var(--cm-hover);
            --cm-pill-bd: var(--cm-border);
            --cm-pill-hover: color-mix(in srgb, var(--cm-fg) 12%, transparent);
            --cm-ctx-bg: var(--cm-pill-bg);
            --cm-info-fg: var(--cm-fg);
            --cm-amber: light-dark(#915100, #fbbf24);
            --cm-danger: light-dark(#b42331, #f87171);
        }
        :is(html, body):is(.dark, [data-theme="dark"]) :is(#antigravity-topbar-controls, #agy-crossmem-panel) {
            color-scheme: dark;
        }
        :is(html, body):is(.light, [data-theme="light"]) :is(#antigravity-topbar-controls, #agy-crossmem-panel) {
            color-scheme: light;
        }
        #antigravity-topbar-controls [data-cm-btn]:hover { border-color: var(--cm-border-strong); }
        #antigravity-topbar-controls .cm-chr[aria-pressed="true"] { color: var(--cm-emerald); }
        #antigravity-topbar-controls .cm-chr.mode-rec:not(.rec-sync) .cm-nib { stroke: currentColor; }
        #agy-quota-popover .cm-q-head-ico { color: var(--cm-emerald); }
        #agy-quota-popover .cm-q-fill:not(.warn,.crit) { background: var(--cm-emerald); }
        #agy-quota-popover .cm-q-group[data-active] { border-inline-start-color: var(--cm-emerald); }
        #agy-ctx-alert-toast { background: var(--cm-surface); color: var(--cm-fg); border-color: var(--cm-border); }
        #agy-ctx-alert-toast .cm-cst-body { color: var(--cm-muted); }
        #agy-ctx-alert-toast .cm-cst-btn.primary {
            background: var(--cm-emerald-bg); color: var(--cm-emerald); border-color: var(--cm-emerald-bd);
        }
        #agy-ctx-alert-toast .cm-cst-btn.primary:hover {
            background: color-mix(in srgb, var(--cm-emerald) 22%, transparent);
        }
    `;
    document.head.appendChild(nativeThemeStyle);
    let nativeAccentsStyle = null;
    function setThemeSheetEnabled(sheetEl, enabled) {
        if (!sheetEl) return;
        sheetEl.media = enabled ? 'all' : 'not all';
        sheetEl.disabled = !enabled;
    }
    function applyPanelTheme(mode) {
        const useNative = mode !== 'crossmem';
        setThemeSheetEnabled(nativeThemeStyle, useNative);
        setThemeSheetEnabled(standardThemeStyle, !useNative);
        setThemeSheetEnabled(nativeAccentsStyle, useNative);
        try { document.documentElement.dataset.agyPanelTheme = useNative ? 'native' : 'crossmem'; } catch (e) {}
    }
    applyPanelTheme(getToolkitSettings().panelTheme);
    document.body.appendChild(langDropdown);
    document.body.appendChild(wrapper);

    const searchTopbarBtn = document.getElementById('agy-search-topbar-btn');
    const chronicleTopbarBtn = document.getElementById('agy-chronicle-topbar-btn');
    const bmTopbarBtn = document.getElementById('agy-bm-topbar-btn');
    const ctxMiniBar = document.getElementById('agy-ctx-mini-bar');
    const btnEn = document.getElementById('lang-btn-en');
    const btnAlt = document.getElementById('lang-btn-alt');
    const btnAltLabel = document.getElementById('lang-btn-alt-label');
    const btnLangMenu = document.getElementById('lang-btn-menu');
    const versionBtn = document.getElementById('antigravity-version-btn');

    const closePopup = () => window.__agy_crossmem_panel?.close();
    function renderToolkitControls() {
        const pill = document.getElementById('antigravity-lang-switcher');
        const ui = getToolkitSettings();
        applyPanelTheme(ui.panelTheme);
        if (pill) pill.style.display = ui.hideLangCapsule ? 'none' : '';
        for (const [el, visible] of [
            [searchTopbarBtn, ui.showSearchButton !== false && ui.smartSearch !== false],
            [chronicleTopbarBtn, ui.showMemoryButton !== false],
            [bmTopbarBtn, ui.showBookmarksButton !== false],
            [ctxMiniBar, ui.showContextButton !== false],
        ]) {
            if (!el) continue;
            if (!visible) { el.dataset.cmHidden = '1'; el.style.setProperty('display','none','important'); }
            else if (el.dataset.cmHidden) { delete el.dataset.cmHidden; el.style.removeProperty('display'); }
        }
        window.__agy_sync_pm_visibility?.();
        scheduleTopbarSync();
    }
    window.__agy_render_toolkit_controls = renderToolkitControls;

    function applyToolkitUiTranslations() {
        topbarActions.setLanguage(getSavedLanguage(), searchShortcutLabel, { search: tk('searchChatsBtn') });
        window.__agy_toolkit_api?.refreshI18n();
        window.__agy_crossmem_panel?.syncLanguage();
        renderVersionState();
    }

    function broadcastLanguageToSubframes(lang) {
        const domEnabled = typeof isDomTranslationEnabled === 'function' ? isDomTranslationEnabled() : true;
        try {
            document.querySelectorAll('iframe').forEach(frame => {
                try {
                    if (frame.contentWindow) {
                        frame.contentWindow.postMessage({ type: 'ANTIGRAVITY_LANG_SYNC', lang, domTranslationEnabled: domEnabled }, '*');
                    }
                } catch (e) {}
            });
        } catch (e) {}
    }

    if (!window.__antigravity_top_lang_responder_bound) {
        window.__antigravity_top_lang_responder_bound = true;
        window.addEventListener('message', (ev) => {
            try {
                if (ev && ev.data && ev.data.type === 'ANTIGRAVITY_LANG_QUERY' && ev.source && typeof ev.source.postMessage === 'function') {
                    const domEnabled = typeof isDomTranslationEnabled === 'function' ? isDomTranslationEnabled() : true;
                    ev.source.postMessage({ type: 'ANTIGRAVITY_LANG_SYNC', lang: getSavedLanguage(), domTranslationEnabled: domEnabled }, '*');
                }
            } catch (e) {}
        });
    }

    // Синхронизирует DOM-переводчик при переключении тумблера «Перевод интерфейса IDE»
    async function syncDomTranslationState(explicitEnabled) {
        const domEnabled = explicitEnabled !== undefined
            ? Boolean(explicitEnabled)
            : (typeof isDomTranslationEnabled === 'function' ? isDomTranslationEnabled() : true);
        const swEl = document.getElementById('antigravity-lang-switcher');
        if (swEl) swEl.classList.toggle('agy-dom-trans-off', !domEnabled);
        const active = getSavedLanguage();
        if (!domEnabled || active === 'en') {
            stopObserving();
            restoreOriginalTree();
            broadcastLanguageToSubframes(active);
            return;
        }
        regexTranslationCache.clear();
        if (active !== 'ru') {
            const loaded = await ensureLocaleLoaded(active, (code) => {
                if (getSavedLanguage() === code && isDomTranslationEnabled()) {
                    restoreOriginalTree();
                    startObserving();
                    translateTree(document.body);
                }
            });
            if (loaded && getSavedLanguage() === active && isDomTranslationEnabled()) {
                startObserving();
                translateTree(document.body);
            }
        } else {
            startObserving();
            translateTree(document.body);
        }
        if (typeof ensurePackLoaded === 'function') {
            ensurePackLoaded(active, (code) => {
                if (getSavedLanguage() === code && isDomTranslationEnabled()) {
                    regexTranslationCache.clear();
                    startObserving();
                    translateTree(document.body);
                }
            });
        }
        broadcastLanguageToSubframes(active);
    }
    window.__agy_sync_dom_translation = syncDomTranslationState;

    function renderLangPillAndMenu() {
        const active = getSavedLanguage();
        const prefNonEn = getPreferredNonEnLanguage();

        if (!prefNonEn) {
            // English OS user who never picked another language: clean [ 🌐 EN ▾ ]
            btnEn.style.display = 'inline-flex';
            btnEn.innerHTML = '<span>🌐 EN</span>';
            btnEn.classList.add('active');
            btnAlt.style.display = 'none';
        } else {
            const altMeta = getLocaleMeta(prefNonEn);
            btnEn.style.display = 'inline-flex';
            btnEn.innerHTML = '<span>EN</span>';
            btnAlt.style.display = 'inline-flex';
            btnAltLabel.textContent = altMeta.short;
            btnEn.classList.toggle('active', active === 'en');
            btnAlt.classList.toggle('active', active !== 'en');
        }

        const infoLangBadge = document.getElementById('update-lang-cur-badge');
        if (infoLangBadge) {
            infoLangBadge.textContent = `${getLocaleMeta(active).short} ▾`;
        }

        const domEnabled = typeof isDomTranslationEnabled === 'function' ? isDomTranslationEnabled() : true;
        const swElForDom = document.getElementById('antigravity-lang-switcher');
        if (swElForDom) swElForDom.classList.toggle('agy-dom-trans-off', !domEnabled);

        // Populate 12-language dropdown
        langDropdown.innerHTML = `<div class="agy-lang-drop-title">${tk('langMenuTitle')}</div>`;
        const domToggleBtn = document.createElement('button');
        domToggleBtn.type = 'button';
        domToggleBtn.className = 'agy-lang-dom-toggle-row';
        domToggleBtn.setAttribute('aria-pressed', String(domEnabled));
        domToggleBtn.innerHTML = `<span class="agy-lang-dom-toggle-label">${tk('domTranslationToggle')}</span><span class="agy-lang-switch${domEnabled ? ' on' : ''}"></span>`;
        domToggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const nextVal = !(typeof isDomTranslationEnabled === 'function' ? isDomTranslationEnabled() : true);
            if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.saveSettings === 'function') {
                window.__agy_toolkit_api.saveSettings({ domTranslationEnabled: nextVal });
            } else {
                void syncDomTranslationState(nextVal);
            }
            renderLangPillAndMenu();
        });
        langDropdown.appendChild(domToggleBtn);
        SUPPORTED_LOCALES.forEach((loc) => {
            const opt = document.createElement('button');
            opt.type = 'button';
            opt.className = 'agy-lang-option' + (loc.code === active ? ' selected' : '');
            const isOs = (loc.code === DETECTED_OS_LOCALE && loc.code !== 'en');
            opt.innerHTML = `
                <span class="agy-lang-opt-left">
                    <span class="agy-lang-code-tag">${loc.short}</span>
                    <span>${loc.native}</span>
                    ${isOs ? `<span class="agy-lang-os-badge">${tk('langAutoOs')}</span>` : ''}
                </span>
                <span class="agy-lang-check">${loc.code === active ? '✓' : ''}</span>
            `;
            opt.addEventListener('click', (e) => {
                e.stopPropagation();
                closeLangDropdown();
                selectLanguage(loc.code);
            });
            langDropdown.appendChild(opt);
        });
    }

    function closeLangDropdown() {
        langDropdown.classList.remove('open');
        langDropdown.style.display = 'none';
        if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.closeLangPopover === 'function') {
            try { window.__agy_toolkit_api.closeLangPopover(); } catch (e) {}
        }
        if (btnLangMenu) btnLangMenu.setAttribute('aria-expanded', 'false');
        if (typeof window.__agy_sync_portal_overlay === 'function') window.__agy_sync_portal_overlay();
    }

    function toggleLangDropdown() {
        // Primary path: render inside #agy-ctx-popover (proven 100% visible across Windows/macOS WebContentsView setups!)
        const swEl = document.getElementById('antigravity-lang-switcher');
        const verEl = document.getElementById('antigravity-version-btn');
        const anchorEl = (swEl && swEl.getBoundingClientRect().width > 0) ? swEl : verEl;
        if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.openLangPopover === 'function') {
            closePopup(true);
            langDropdown.classList.remove('open');
            langDropdown.style.display = 'none';
            const opened = window.__agy_toolkit_api.openLangPopover(anchorEl, {
                locales: SUPPORTED_LOCALES,
                active: getSavedLanguage(),
                detectedOs: DETECTED_OS_LOCALE,
                title: tk('langMenuTitle'),
                autoOsLabel: tk('langAutoOs'),
                domTranslationEnabled: typeof isDomTranslationEnabled === 'function' ? isDomTranslationEnabled() : true,
                domToggleLabel: tk('domTranslationToggle'),
                onToggleDomTranslation: (nextVal) => {
                    if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.saveSettings === 'function') {
                        window.__agy_toolkit_api.saveSettings({ domTranslationEnabled: nextVal });
                    } else {
                        void syncDomTranslationState(nextVal);
                    }
                },
                onSelect: (code) => {
                    if (btnLangMenu) btnLangMenu.setAttribute('aria-expanded', 'false');
                    selectLanguage(code);
                }
            });
            langOpenedAt = Date.now();
            if (btnLangMenu) btnLangMenu.setAttribute('aria-expanded', opened ? 'true' : 'false');
            return;
        }

        // Secondary fallback if toolkit popover API isn't initialized yet
        if (langDropdown.classList.contains('open')) {
            closeLangDropdown();
            return;
        }
        closePopup(true);
        try { document.body.appendChild(langDropdown); } catch (e) {}
        renderLangPillAndMenu();
        const swBox = swEl ? swEl.getBoundingClientRect() : null;
        const verBox = verEl ? verEl.getBoundingClientRect() : null;
        const anchorBox = (swBox && swBox.width > 0 && swBox.height > 0)
            ? swBox
            : ((verBox && verBox.width > 0 && verBox.height > 0) ? verBox : { bottom: 38, right: window.innerWidth - 16 });
        const dropW = 228;
        const anchorTop = (anchorBox && anchorBox.bottom > 4) ? Math.round(anchorBox.bottom + 6) : 40;
        const anchorRight = (anchorBox && anchorBox.right > 40) ? anchorBox.right : (window.innerWidth - 16);
        const leftPx = Math.max(10, Math.min(window.innerWidth - dropW - 10, Math.round(anchorRight - dropW)));
        const topPx = Math.max(8, Math.min(Math.max(8, window.innerHeight - 160), anchorTop));
        langDropdown.style.position = 'fixed';
        langDropdown.style.top = topPx + 'px';
        langDropdown.style.left = leftPx + 'px';
        langDropdown.style.right = 'auto';
        langDropdown.style.bottom = 'auto';
        langDropdown.style.margin = '0';
        langDropdown.style.width = dropW + 'px';
        langDropdown.style.zIndex = '2147483646';
        langDropdown.style.display = 'flex';
        langDropdown.style.visibility = 'visible';
        langDropdown.style.opacity = '1';
        langDropdown.classList.add('open');
        langOpenedAt = Date.now();
        if (btnLangMenu) btnLangMenu.setAttribute('aria-expanded', 'true');
        if (typeof window.__agy_sync_portal_overlay === 'function') window.__agy_sync_portal_overlay();
    }

    let hasManualLangSelectionInSession = false;
    let serverLangHydrated = false;

    function syncFromNativeIdeLocale() {
        try {
            const raw = typeof getNativeAgyRawLocale === 'function' ? getNativeAgyRawLocale() : '';
            if (!raw) return;
            const mapped = normalizeSystemLocaleTag(raw);
            if (!mapped) {
                if (typeof window !== 'undefined') delete window.__agy_explicit_widget_lang;
                void syncDomTranslationState(false);
                renderLangPillAndMenu();
                applyToolkitUiTranslations();
                return;
            }
            if (SUPPORTED_LOCALE_CODES.has(mapped)) {
                if (typeof window !== 'undefined') delete window.__agy_explicit_widget_lang;
                if (mapped !== getSavedLanguage()) {
                    void selectLanguage(mapped, { fromNativeIdeSync: true, skipNativeSync: true });
                } else {
                    void syncDomTranslationState();
                    renderLangPillAndMenu();
                    applyToolkitUiTranslations();
                }
            }
        } catch (e) {}
    }
    window.__agy_sync_from_native_ide_locale = syncFromNativeIdeLocale;
    document.addEventListener('agy-native-i18n-sync-v1', syncFromNativeIdeLocale);

    function applyHydratedLangIfIdle(uiLang, preferredLocale) {
        if (hasManualLangSelectionInSession) return;
        if (preferredLocale && preferredLocale !== 'en' && SUPPORTED_LOCALE_CODES.has(preferredLocale)) {
            try {
                if (typeof localStorage !== 'undefined' && !localStorage.getItem('antigravity_preferred_locale')) {
                    localStorage.setItem('antigravity_preferred_locale', preferredLocale);
                }
                if (typeof writeAgyCookie === 'function') writeAgyCookie('agy_pref_locale', preferredLocale);
            } catch (e) {}
        }
        if (uiLang && SUPPORTED_LOCALE_CODES.has(uiLang) && uiLang !== getSavedLanguage()) {
            void selectLanguage(uiLang, { fromServerHydration: true });
        } else {
            renderLangPillAndMenu();
        }
    }
    window.__agy_apply_hydrated_lang = applyHydratedLangIfIdle;

    async function selectLanguage(nextLang, opts) {
        const prevLang = getSavedLanguage();
        const isAutomatic = !!(opts && (opts.fromServerHydration || opts.fromNativeIdeSync));
        if (!isAutomatic) {
            hasManualLangSelectionInSession = true;
            if (typeof isUnsupportedNativeAgyLocale === 'function' && isUnsupportedNativeAgyLocale() && typeof window !== 'undefined') {
                window.__agy_explicit_widget_lang = SUPPORTED_LOCALE_CODES.has(nextLang) ? nextLang : 'en';
            }
        }
        const target = setSavedLanguage(nextLang, {
            skipServerSync: !!(opts && opts.fromServerHydration),
            skipNativeSync: !!(opts && (opts.fromServerHydration || opts.fromNativeIdeSync || opts.skipNativeSync)),
            fromNativeIdeSync: !!(opts && opts.fromNativeIdeSync)
        });
        regexTranslationCache.clear();
        renderLangPillAndMenu();
        applyToolkitUiTranslations();

        if (target === 'en' || (typeof isDomTranslationEnabled === 'function' && !isDomTranslationEnabled())) {
            stopObserving();
            restoreOriginalTree();
            broadcastLanguageToSubframes(target);
            startTopbarTrackingBurst(350);
            return;
        }

        // Always restore clean English first when switching between non-EN locales
        if (prevLang !== 'en' && prevLang !== target) {
            stopObserving();
            restoreOriginalTree();
        }

        if (target !== 'ru') {
            const loaded = await ensureLocaleLoaded(target, (code) => {
                if (getSavedLanguage() === code) {
                    restoreOriginalTree();
                    startObserving();
                    translateTree(document.body);
                }
            });
            if (loaded && getSavedLanguage() === target) {
                startObserving();
                translateTree(document.body);
            }
        } else {
            startObserving();
            translateTree(document.body);
        }
        if (typeof ensurePackLoaded === 'function') {
            ensurePackLoaded(target, (code) => {
                if (getSavedLanguage() === code) {
                    regexTranslationCache.clear();
                    startObserving();
                    translateTree(document.body);
                }
            });
        }
        broadcastLanguageToSubframes(target);
        startTopbarTrackingBurst(350);
    }

    btnEn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!getPreferredNonEnLanguage()) {
            toggleLangDropdown();
        } else {
            closeLangDropdown();
            selectLanguage('en');
        }
    });
    btnAlt.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
    });
    btnAlt.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const pref = getPreferredNonEnLanguage();
        if (!pref) {
            toggleLangDropdown();
            return;
        }
        // If user clicks the already-active non-EN pill (e.g. RU while RU is active), open 12-language list instead of no-op
        if (getSavedLanguage() === pref) {
            toggleLangDropdown();
            return;
        }
        closeLangDropdown();
        selectLanguage(pref);
    });
    btnLangMenu.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
    });
    btnLangMenu.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleLangDropdown();
    });
    btnLangMenu.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
            e.preventDefault();
            e.stopPropagation();
            toggleLangDropdown();
        }
    });
    langDropdown.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
    });
    langDropdown.addEventListener('wheel', (e) => {
        e.stopPropagation();
    }, { passive: true });

    // Topbar alignment & collision prevention (Windows + macOS)
    let topbarSyncRaf = 0;
    let topbarBurstUntil = 0;
    let topbarBurstRaf = 0;

    function runTopbarBurstFrame() {
        topbarBurstRaf = 0;
        syncTopbarPosition();
        if (performance.now() < topbarBurstUntil && document.body.contains(wrapper)) {
            topbarBurstRaf = requestAnimationFrame(runTopbarBurstFrame);
        }
    }
    function startTopbarTrackingBurst(durationMs = 650) {
        const until = performance.now() + durationMs;
        if (until > topbarBurstUntil) topbarBurstUntil = until;
        if (!topbarBurstRaf) topbarBurstRaf = requestAnimationFrame(runTopbarBurstFrame);
    }
    function scheduleTopbarSync() {
        startTopbarTrackingBurst(650);
        if (topbarSyncRaf) return;
        topbarSyncRaf = requestAnimationFrame(() => {
            topbarSyncRaf = 0;
            syncTopbarPosition();
        });
    }
    window.__agy_sync_topbar = scheduleTopbarSync;

    const topbarMountedAt = performance.now();
    let topbarReadyRevealed = false;
    let topbarBootMo = null;
    function revealTopbarOnce() {
        if (topbarReadyRevealed) return;
        topbarReadyRevealed = true;
        wrapper.classList.add('agy-topbar-ready');
        if (topbarBootMo) {
            try { topbarBootMo.disconnect(); } catch (e) {}
            topbarBootMo = null;
        }
    }
    if (typeof MutationObserver !== 'undefined' && document.body) {
        topbarBootMo = new MutationObserver(() => {
            if (topbarReadyRevealed) {
                try { topbarBootMo.disconnect(); } catch (e) {}
                topbarBootMo = null;
                return;
            }
            if (document.querySelector('div.absolute.right-0.z-50')) {
                scheduleTopbarSync();
            }
        });
        try { topbarBootMo.observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    }
    const topbarBootRevealTimer = setTimeout(() => {
        if (!topbarReadyRevealed) {
            syncTopbarPosition();
            revealTopbarOnce();
        }
    }, 1150);

    let observedTitlebar = null;
    let observedCorner = null;
    let observedChatRight = null;
    let observedAuxParent = null;
    let observedCornerMo = null;
    let observedTitlebarMo = null;
    let observedToolbarMo = null;
    let observedAuxMo = null;

    const localTopbarRo = (typeof ResizeObserver !== 'undefined') ? new ResizeObserver(scheduleTopbarSync) : null;
    const localCornerMo = (typeof MutationObserver !== 'undefined') ? new MutationObserver(scheduleTopbarSync) : null;

    function attachTopbarObservers() {
        try {
            const corner = document.querySelector('div.absolute.right-0.z-50');
            const toolbar = document.querySelector('[data-testid="pane-titlebar-toolbar"]');
            const titlebar = toolbar ? toolbar.closest('[class*="titlebar"]') : document.querySelector('[class*="titlebar"]');
            const auxParent = document.querySelector('.agy-aux-tab')?.closest('.agy-layout-vars') || null;
            if (localTopbarRo) {
                if (titlebar && titlebar !== observedTitlebar) { if (observedTitlebar) localTopbarRo.unobserve(observedTitlebar); localTopbarRo.observe(titlebar); observedTitlebar = titlebar; }
                if (corner && corner !== observedCorner) { if (observedCorner) localTopbarRo.unobserve(observedCorner); localTopbarRo.observe(corner); observedCorner = corner; }
                if (toolbar && toolbar !== observedChatRight) { if (observedChatRight) localTopbarRo.unobserve(observedChatRight); localTopbarRo.observe(toolbar); observedChatRight = toolbar; }
                if (auxParent && auxParent !== observedAuxParent) { if (observedAuxParent) localTopbarRo.unobserve(observedAuxParent); localTopbarRo.observe(auxParent); observedAuxParent = auxParent; }
            }
            if (localCornerMo) {
                if (corner && corner !== observedCornerMo) { localCornerMo.observe(corner, { childList: true, subtree: true }); observedCornerMo = corner; }
                if (titlebar && titlebar !== observedTitlebarMo) { localCornerMo.observe(titlebar, { childList: true, subtree: true }); observedTitlebarMo = titlebar; }
                if (toolbar && toolbar !== observedToolbarMo) { localCornerMo.observe(toolbar, { childList: true, subtree: true }); observedToolbarMo = toolbar; }
                if (auxParent && auxParent !== observedAuxMo) { localCornerMo.observe(auxParent, { childList: true, subtree: true }); observedAuxMo = auxParent; }
            }
        } catch (e) {}
    }

    function syncTopbarPosition() {
        try {
            if (!document.body.contains(wrapper)) return;
            attachTopbarObservers();
            const w = window.innerWidth;
            if (!w) return;

            const corner = document.querySelector('div.absolute.right-0.z-50');
            const toolbar = document.querySelector('[data-testid="pane-titlebar-toolbar"]');
            const toolbarInner = toolbar
                ? (Array.from(toolbar.children).find(el => el.tagName !== 'STYLE' && el.tagName !== 'SCRIPT' && el.getAttribute('aria-hidden') !== 'true') || toolbar)
                : null;
            const auxParent = document.querySelector('.agy-aux-tab')?.closest('.agy-layout-vars') || null;
            const wrapWidth = wrapper.getBoundingClientRect().width || 110;

            const isOverlayOrPopup = (el) => {
                if (!el || el.nodeType !== 1) return true;
                if (el.tagName === 'STYLE' || el.tagName === 'SCRIPT') return true;
                if (el.getAttribute('aria-hidden') === 'true') return true;
                if (el.hasAttribute('data-base-ui-portal') || el.hasAttribute('data-base-ui-backdrop') || el.hasAttribute('data-floating-ui-portal')) return true;
                const role = el.getAttribute('role') || '';
                if (role === 'menu' || role === 'dialog' || role === 'listbox' || role === 'tooltip' || role === 'presentation') return true;
                if (typeof el.closest === 'function' && el.closest('[role="menu"], [role="dialog"], [role="listbox"], [role="tooltip"], [data-base-ui-portal], [data-base-ui-backdrop]')) return true;
                const cs = window.getComputedStyle(el);
                if (cs.position === 'fixed' || cs.position === 'absolute') return true;
                return false;
            };

            const cornerItems = corner
                ? Array.from(corner.querySelectorAll('button, [role="button"], [data-testid="app-update-button"]')).filter(b => {
                    if (isOverlayOrPopup(b)) return false;
                    const r = b.getBoundingClientRect();
                    return r.width > 0 && r.height > 0 && r.height < 64;
                })
                : [];
            const cornerIconBtns = corner
                ? Array.from(corner.querySelectorAll('button')).filter(b => {
                    if (isOverlayOrPopup(b)) return false;
                    const r = b.getBoundingClientRect();
                    return r.width > 0 && r.height > 0 && r.height < 64;
                })
                : [];
            const cornerRect = corner ? corner.getBoundingClientRect() : null;

            const tbChildren = toolbarInner
                ? Array.from(toolbarInner.children).filter(el => {
                    if (isOverlayOrPopup(el)) return false;
                    const r = el.getBoundingClientRect();
                    return r.width > 0 && r.height > 0 && r.height < 64 && r.width < 360;
                })
                : [];
            const tbRects = tbChildren.map(el => el.getBoundingClientRect());
            const tbIconBtns = toolbarInner
                ? Array.from(toolbarInner.querySelectorAll('button')).filter(b => {
                    if (isOverlayOrPopup(b)) return false;
                    const r = b.getBoundingClientRect();
                    return r.width > 0 && r.height > 0 && r.height < 64;
                })
                : [];
            let firstTbLeft = null;
            let lastTbRight = null;
            for (const r of tbRects) {
                if (firstTbLeft === null || r.left < firstTbLeft) firstTbLeft = r.left;
                if (lastTbRight === null || r.right > lastTbRight) lastTbRight = r.right;
            }
            const steadyTbVertRect = tbIconBtns.length
                ? tbIconBtns[0].getBoundingClientRect()
                : (tbRects.length ? tbRects[0] : null);

            let auxContentRightX = 0;
            if (auxParent) {
                const auxItems = Array.from(auxParent.querySelectorAll('.agy-aux-tab, button, [role="button"]'));
                for (const item of auxItems) {
                    const r = item.getBoundingClientRect();
                    if (r.width > 0 && r.left < w && r.right > 0 && r.right > auxContentRightX) {
                        auxContentRightX = r.right;
                    }
                }
            }

            let targetRight = null;
            let refRect = null;
            let usedToolbarSlot = false;
            let computedTop = null;

            const cornerSlotRight = cornerRect && cornerRect.width > 0 && cornerRect.left > w * 0.5
                ? Math.max(40, Math.round(w - cornerRect.left + 6))
                : null;
            const cornerSlotLeftX = cornerSlotRight !== null ? (w - cornerSlotRight - wrapWidth) : 0;

            const isBootHydrating = !topbarReadyRevealed && (performance.now() - topbarMountedAt) < 1100;
            const canUseCornerSlot =
                cornerSlotRight !== null &&
                cornerItems.length > 1 &&
                (lastTbRight === null || lastTbRight <= cornerSlotLeftX - 8) &&
                (auxContentRightX <= cornerSlotLeftX - 8);

            if (canUseCornerSlot) {
                targetRight = cornerSlotRight;
                refRect = cornerIconBtns.length ? cornerIconBtns[0].getBoundingClientRect() : cornerItems[0].getBoundingClientRect();
            } else if (isBootHydrating) {
                // Prevent startup jump down to the lower toolbar row while the top-right `⋮` corner is still hydrating!
                if (cornerSlotRight !== null) {
                    targetRight = cornerSlotRight;
                    refRect = cornerIconBtns.length
                        ? cornerIconBtns[0].getBoundingClientRect()
                        : (cornerItems.length ? cornerItems[0].getBoundingClientRect() : cornerRect);
                } else {
                    targetRight = 210;
                    computedTop = 6;
                }
            } else if (firstTbLeft !== null && firstTbLeft > 120) {
                targetRight = Math.max(44, Math.round(w - firstTbLeft + 6));
                refRect = steadyTbVertRect;
                usedToolbarSlot = true;
            } else if (cornerSlotRight !== null) {
                targetRight = cornerSlotRight;
                refRect = cornerIconBtns.length
                    ? cornerIconBtns[0].getBoundingClientRect()
                    : (cornerItems.length ? cornerItems[0].getBoundingClientRect() : cornerRect);
            }

            if (window.__antigravity_padded_toolbar && window.__antigravity_padded_toolbar !== toolbar) {
                try { window.__antigravity_padded_toolbar.style.paddingLeft = ''; } catch (e) {}
                window.__antigravity_padded_toolbar = null;
            }
            if (toolbar) {
                const desiredPad = usedToolbarSlot ? (Math.ceil(wrapWidth) + 10) + 'px' : '';
                if (toolbar.style.paddingLeft !== desiredPad) toolbar.style.paddingLeft = desiredPad;
                window.__antigravity_padded_toolbar = usedToolbarSlot ? toolbar : null;
            }

            if (refRect && refRect.height > 0) {
                const btnCenterY = refRect.top + refRect.height / 2;
                const wrapRect = wrapper.getBoundingClientRect();
                if (wrapRect.height > 0) computedTop = Math.round(btnCenterY - wrapRect.height / 2);
            }

            const appUpdateBtn = document.querySelector('[data-testid="app-update-button"]');
            if (appUpdateBtn && targetRight !== null) {
                const uRect = appUpdateBtn.getBoundingClientRect();
                const effTopCheck = computedTop !== null ? computedTop : (wrapper.getBoundingClientRect().top || 6);
                if (uRect.width > 0 && uRect.height > 0 && Math.abs((uRect.top + uRect.height / 2) - (effTopCheck + 14)) < 20) {
                    const candRightX = w - targetRight;
                    const candLeftX = candRightX - wrapWidth;
                    if (candLeftX < uRect.right + 6 && candRightX > uRect.left - 6) {
                        targetRight = Math.max(targetRight, Math.round(w - uRect.left + 6));
                    }
                }
            }

            const isWinPlatform = typeof navigator !== 'undefined' && /Win/i.test(navigator.platform || navigator.userAgent || '');
            if (targetRight !== null) {
                const effectiveTop = computedTop !== null ? computedTop : (wrapper.getBoundingClientRect().top || 6);
                if (isWinPlatform && effectiveTop < 32 && targetRight < 160) targetRight = 160;
                wrapper.style.right = targetRight + 'px';
            }
            if (computedTop !== null) {
                wrapper.style.top = computedTop + 'px';
            } else if (targetRight === null) {
                const titleMenu = document.querySelector('[data-testid="title-menu-bar"]');
                const tmBottom = titleMenu ? titleMenu.getBoundingClientRect().bottom : 0;
                const tbTop = toolbar ? toolbar.getBoundingClientRect().top : 0;
                const row2Top = tmBottom > 0 ? Math.round(tmBottom + 6) : (tbTop >= 32 ? Math.round(tbTop - 14) : (isWinPlatform ? 41 : 6));
                wrapper.style.top = row2Top + 'px';
                wrapper.style.right = '16px';
            }
            if (!topbarReadyRevealed && (canUseCornerSlot || !isBootHydrating)) {
                revealTopbarOnce();
            }
        } catch (e) {}
    }

    function renderVersionState() {
        hasRemoteUpdate = compareSemverClient(latestGithubVersion, currentLocalVersion) > 0;
        const failed = diagOverall === 'error' || (!sshStatusBlocked && statusFailStreak >= 2);
        versionBtn.classList.remove('state-error', 'state-checking', 'state-attention', 'state-ok');
        versionBtn.classList.add(failed ? 'state-error' : isBusyUpdating ? 'state-checking' :
            (sshStatusBlocked || hasRemoteUpdate || isUpdatePending || setupPending) ? 'state-attention' : 'state-ok');
        const labels = window.CROSSMEM_I18N.strings;
        const lang = labels[getSavedLanguage()] || labels.en;
        const settings = lang.navSettings + (setupPending ? ' · ' + lang.setupPending : '');
        const label = hasRemoteUpdate ? tk('updAvailable', { ver: latestGithubVersion }) : settings + ' · AntiGravity Features';
        topbarActions.setLabel('settings', sshStatusBlocked ? label + ' · ' + lang.agySshBridge : label);
    }

    // Mirror the update preferences to the host for native disk storage
    // and hot backend handoff on restart.
    async function saveUpdatePrefs(patch) {
        if (typeof patch.autoUpdate === 'boolean') {
            autoUpdateEditedInSession = true;
            autoUpdateEnabled = patch.autoUpdate;
            persistAutoUpdateLocal(autoUpdateEnabled);
            try { localStorage.setItem('antigravity_auto_update_pending_sync', '1'); } catch {}
            await checkUpdateStatus();
        }
        if (patch.updateChannel === 'stable' || patch.updateChannel === 'beta') {
            updateChannelEditedInSession = true;
            updateChannel = patch.updateChannel;
            persistUpdateChannelLocal(updateChannel);
            try { localStorage.setItem('antigravity_update_channel_pending_sync', '1'); } catch {}
            await checkUpdateStatus();
        }
    }

    function updateState() {
        return { ok: true, currentVersion: currentLocalVersion, latestVersion: latestGithubVersion,
            updateAvailable: hasRemoteUpdate, autoUpdate: autoUpdateEnabled, updateChannel };
    }

    async function installToolkitUpdate() {
        if (isBusyUpdating) return { ok: false };
        isBusyUpdating = true;
        renderVersionState();
        try {
            const res = await fetch(getAgyHostOrigin() + '/check-update');
            const data = await res.json();
            if (!res.ok || !['updated', 'up_to_date'].includes(data.status)) return { ok: false, error: data.error || data.status };
            if (data.status === 'updated') {
                await pullHttpHotReload(data.to || latestGithubVersion, data.localizationHash, data.changelog);
            }
            return { ok: true };
        } catch (err) {
            return { ok: false, error: String(err.message || err) };
        } finally {
            isBusyUpdating = false;
            renderVersionState();
        }
    }

    const panel = mountAgyCrossmemPanel({
        isChatBusy: () => window.__agy_toolkit_api?.isChatBusy?.(),
        isHostOffline: () => !sshStatusBlocked && statusFailStreak >= 2,
        reconnectHost: async () => {
            statusFailStreak = 0;
            await checkUpdateStatus();
            if (!sshStatusBlocked && statusFailStreak === 0) {
                window.__agy_toolkit_api?.refreshChatContext?.();
                return true;
            }
            return false;
        },
        toolkit: window.__agy_toolkit_api, getActiveConversationId, getUrlConversationId,
        getSavedLanguage, isViewingBtwBranch, exportActiveChatMarkdown, tk,
        openExternalUrl, selectLanguage, saveUpdatePrefs, updateState,
        checkUpdate: checkGithubRemoteVersion,
        applyUpdate: installToolkitUpdate,
        onSetupPending(pending) {
            if (typeof pending !== 'boolean' || pending === setupPending) return;
            setupPending = pending;
            renderVersionState();
        },
        onDiagnostic: (result) => { diagOverall = result?.overall || 'ok'; renderVersionState(); },
    });
    const panelRoot = document.getElementById('agy-crossmem-panel')?.shadowRoot;
    // CrossMem re-renders the settings tab when the active profile changes.
    const shortcutObserver = isMacPlatform && panelRoot ? new MutationObserver(() => {
        const key = panelRoot.querySelector('[data-action="open-search-from-tab"] .cm-kbd-pill');
        if (key?.textContent === 'Ctrl+Shift+F') key.textContent = searchShortcutLabel;
    }) : null;
    shortcutObserver?.observe(panelRoot, { childList: true, subtree: true });
    if (panelRoot) {
        nativeAccentsStyle = document.createElement('style');
        nativeAccentsStyle.id = 'agy-cm-native-accents-style';
        nativeAccentsStyle.textContent = `
            #agy-crossmem-root .cm-panel.cm-settings { --settings-mint: var(--cm-emerald); }
            :host([data-theme="light"]) #agy-crossmem-root .cm-memory {
                --cm-emerald: var(--primary, var(--foreground, CanvasText));
            }
            #agy-crossmem-root :is(.cm-scope-btn[aria-pressed="true"], .cm-pill.on,
                .cm-sc-tag.active, .cm-sc-seg-btn.on-keep, .cm-btn.primary,
                .cm-status-pill:not(.muted), .cm-tip-pop-title) { color: var(--cm-emerald); }
            #agy-crossmem-root :is(.cm-btn-solid-emerald, .cm-settings .cm-settings-pending .cm-btn) {
                color: var(--primary-foreground, var(--cm-bg));
            }
            #agy-crossmem-root .cm-profile-bar {
                background: color-mix(in srgb, var(--cm-emerald) 6%, transparent);
                border-color: color-mix(in srgb, var(--cm-emerald) 24%, transparent);
            }
            #agy-crossmem-root .cm-btn.primary:hover:not(:disabled),
            #agy-crossmem-root .cm-lang-opt.active .cm-lang-code-tag {
                background: color-mix(in srgb, var(--cm-emerald) 22%, transparent);
            }
            #agy-crossmem-root :is(.cm-mode-card.active, .cm-prov-row.active, .cm-live-banner, .cm-info-callout) {
                background: color-mix(in srgb, var(--cm-emerald) 8%, transparent);
                border-color: color-mix(in srgb, var(--cm-emerald) 36%, transparent);
            }
            #agy-crossmem-root :is(.cm-eng-item.best, .cm-prov-block.active, .cm-key-row.ok) {
                background: color-mix(in srgb, var(--cm-emerald) 6%, transparent);
            }
            #agy-crossmem-root .cm-tip-callout {
                background: color-mix(in srgb, var(--cm-emerald) 6%, transparent);
                border-color: color-mix(in srgb, var(--cm-emerald) 25%, transparent);
            }
            #agy-crossmem-root :is(.cm-wiz-opt.active, .cm-dir-item.active, .cm-scope-btn.merge-cta) {
                background: color-mix(in srgb, var(--cm-emerald) 10%, transparent);
            }
            #agy-crossmem-root .cm-wiz-opt.active .cm-wiz-radio {
                background: color-mix(in srgb, var(--cm-emerald) 18%, transparent);
            }
            #agy-crossmem-root .cm-pm-wrap:hover {
                border-color: color-mix(in srgb, var(--cm-emerald) 38%, transparent);
                background: color-mix(in srgb, var(--cm-emerald) 4%, transparent);
            }
            #agy-crossmem-root [popover].cm-tip-pop {
                background: var(--cm-surface);
                color: var(--cm-fg);
                border-color: var(--cm-emerald-bd);
            }
            #agy-crossmem-root .cm-sc-pop-report { color: var(--cm-emerald); }
            #agy-crossmem-root .cm-sc-pop-report:hover { color: var(--cm-fg); }
            #agy-crossmem-root .cm-wrapped-btn {
                border-color: color-mix(in srgb, var(--cm-emerald) 36%, transparent);
                background: linear-gradient(135deg,
                    color-mix(in srgb, var(--cm-emerald) 14%, var(--cm-surface)),
                    color-mix(in srgb, var(--settings-violet, #a855f7) 14%, var(--cm-surface)));
            }
            #agy-crossmem-root .cm-dot-sm.ok {
                box-shadow: 0 0 6px color-mix(in srgb, var(--cm-emerald) 55%, transparent);
            }
            #agy-crossmem-root .cm-tab-dot:not(.amber) { box-shadow: none; }
        `;
        panelRoot.appendChild(nativeAccentsStyle);
        applyPanelTheme(getToolkitSettings().panelTheme);
    }
    window.__agy_crossmem_panel = panel;
    window.__agy_open_ai_models_tab = () => panel.open('settings', versionBtn, { settingsTab: 'models' });
    const topbarActions = window.bindCrossmemTopbar({
        buttons: { search: searchTopbarBtn, chronicle: chronicleTopbarBtn, bookmarks: bmTopbarBtn,
            context: ctxMiniBar, settings: versionBtn },
        handlers: {
            search(btn) { closeLangDropdown(); panel.open('search', btn); },
            chronicle(btn) { closeLangDropdown(); panel.open('chronicle', btn); },
            bookmarks(btn) { closeLangDropdown(); closePopup(); window.__agy_toolkit_api?.toggleBookmarksPopover(btn); },
            context(btn) { closeLangDropdown(); panel.open('context', btn); },
            settings(btn) { closeLangDropdown(); panel.open('settings', btn, { settingsTab: 'preferences' }); },
        },
    });
    const onOutsidePointerDown = e => {
        if (!langDropdown.contains(e.target) && !wrapper.contains(e.target) &&
            !document.getElementById('agy-ctx-popover')?.contains(e.target)) closeLangDropdown();
    };
    const onPopupKeyDown = e => { if (e.key === 'Escape') closeLangDropdown(); };
    const onWindowBlurClosePopup = () => closeLangDropdown();
    const onLangCaptureClick = (e) => {
        if (!e || typeof e.clientX !== 'number' || e.clientY > 48) return;
        const swEl = document.getElementById('antigravity-lang-switcher');
        if (!swEl || swEl.style.display === 'none') return;
        if (swEl.contains(e.target)) return; // normal direct listener handles it
        if (document.querySelector('[role="dialog"], [data-base-ui-backdrop]')) return;
        const cb = btnLangMenu ? btnLangMenu.getBoundingClientRect() : null;
        if (cb && cb.width > 0 && e.clientX >= cb.left - 2 && e.clientX <= cb.right + 2 && e.clientY >= cb.top - 2 && e.clientY <= cb.bottom + 2) {
            e.preventDefault();
            e.stopPropagation();
            toggleLangDropdown();
        }
    };
    document.addEventListener('click', onLangCaptureClick, true);
    document.addEventListener('pointerdown', onOutsidePointerDown, true);
    document.addEventListener('keydown', onPopupKeyDown, true);
    window.addEventListener('blur', onWindowBlurClosePopup);
    const localResizeHandler = scheduleTopbarSync;
    const localPointerHandler = (e) => {
        if (e && typeof e.clientY === 'number' && e.clientY <= 84) startTopbarTrackingBurst(650);
    };
    window.addEventListener('resize', localResizeHandler);
    window.addEventListener('pointerdown', localPointerHandler, true);
    const stopLayout = desktop.observeSurface({
        attributes: ['hidden','aria-hidden','inert','data-state'],
        ignore: record => wrapper.contains(record.target) || ![...record.addedNodes, ...record.removedNodes, record.target].some(el =>
            el.matches?.('[data-testid="pane-titlebar-toolbar"],header,[role="toolbar"]') ||
            el.querySelector?.('[data-testid="pane-titlebar-toolbar"],header,[role="toolbar"]')),
        update: scheduleTopbarSync,
    });

    async function pullHttpHotReload(targetVersion, targetHash, changelog) {
        if (window.__antigravity_http_reloading) return false;
        const now = Date.now();
        if (window.__antigravity_last_http_reload_at && (now - window.__antigravity_last_http_reload_at) < 2500) return false;
        window.__antigravity_http_reloading = true;
        try {
            const url = getAgyHostOrigin() + '/localization.js?v=' + encodeURIComponent(targetVersion || '') + '&cb=' + now;
            let resp = null;
            try {
                resp = await fetch(url, { cache: 'no-store' });
            } catch (e1) {
                // Retry once after 380ms in case backend is mid-Hot-Handoff (~150ms port swap)
                await new Promise((r) => setTimeout(r, 380));
                resp = await fetch(url + 'r', { cache: 'no-store' });
            }
            if (!resp || !resp.ok) return false;
            const code = await resp.text();
            if (!code || code.length < 50000 || !code.includes('ANTIGRAVITY_LOC_SUPERSEDED')) return false;
            window.__antigravity_last_loc_code = code;
            const fetchedVer = resp.headers.get('X-AG-Loc-Version') || targetVersion || currentLocalVersion;
            const fetchedHash = resp.headers.get('X-AG-Loc-Hash') || targetHash || '';
            window.__antigravity_last_http_reload_at = Date.now();
            if (fetchedHash) window.__antigravity_loaded_loc_hash = fetchedHash;
            if (fetchedVer && compareSemverClient(fetchedVer, currentLocalVersion) >= 0) {
                currentLocalVersion = fetchedVer;
                window.__antigravity_local_version = fetchedVer;
            }
            if (changelog) {
                latestGithubChangelog = changelog;
                window.__antigravity_remote_changelog = changelog;
            }
            if (typeof window.__antigravity_reload_subframes === 'function') {
                try { void window.__antigravity_reload_subframes(code); } catch (e) {}
            }
            let applied = false;
            try {
                if (panel.isOpen()) {
                    window.__agy_reopen_popup_state = { tab: panel.settingsTab(), at: Date.now() };
                }
                if (typeof window.__antigravity_reload_main === 'function') {
                    const ipcRes = await window.__antigravity_reload_main(code);
                    applied = !!(ipcRes && ipcRes.ok);
                }
                if (!applied && typeof document !== 'undefined' && document.head) {
                    const blobUrl = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
                    const s = document.createElement('script');
                    s.src = blobUrl;
                    s.async = false;
                    s.onload = () => { try { URL.revokeObjectURL(blobUrl); s.remove(); } catch (e) {} };
                    s.onerror = () => { try { URL.revokeObjectURL(blobUrl); s.remove(); } catch (e) {} };
                    document.head.appendChild(s);
                    applied = true;
                }
            } catch (reloadErr) {
                applied = false;
            }
            return applied;
        } catch (e) {
            return false;
        } finally {
            window.__antigravity_http_reloading = false;
        }
    }

    let statusTimer = null, statusDue = Infinity, statusRequest = null, statusRead = null;
    let controlDisposed = false, hostConnected = false, statusDirty = false, lastStatusAt = 0;
    let legacyDue = 0;
    function scheduleStatus(delay = 100) {
        if (controlDisposed || document.hidden || statusDue <= Date.now() + delay) return;
        clearTimeout(statusTimer);
        statusDue = Date.now() + delay;
        statusTimer = setTimeout(() => {
            statusTimer = null;
            statusDue = Infinity;
            if (!document.hidden) void checkUpdateStatus();
        }, delay);
    }
    function checkUpdateStatus() {
        if (controlDisposed) return;
        if (isBusyUpdating) return scheduleStatus(2500);
        if (statusRead) { statusDirty = true; return statusRead; }
        clearTimeout(statusTimer);
        statusDue = Infinity;
        statusRequest = new AbortController();
        const deadline = setTimeout(() => statusRequest?.abort(), 8000);
        statusRead = readUpdateStatus(statusRequest.signal).finally(() => {
            clearTimeout(deadline);
            statusRequest = statusRead = null;
            if (controlDisposed) return;
            if (statusDirty) {
                statusDirty = false;
                scheduleStatus();
            } else if (statusFailStreak) {
                scheduleStatus(Math.min(30000, 1500 * 2 ** Math.min(5, statusFailStreak - 1)));
            } else if (!hostConnected) {
                // Legacy servers still rely on the old HTTP heartbeat.
                if (statusDue === Infinity) {
                    scheduleStatus(8000);
                    legacyDue = statusDue;
                }
            }
        });
        return statusRead;
    }
    async function readUpdateStatus(signal) {
        let reachedHost = false;
        const hostBase = typeof getAgyHostOrigin === 'function' ? getAgyHostOrigin() : 'http://127.0.0.1:39228';
        try {
            const resp = await fetch(hostBase + '/status?ver=' + encodeURIComponent(currentLocalVersion),
                { cache: 'no-store', signal });
            reachedHost = true;
            sshStatusBlocked = false;
            panel.setHostReachable?.(true);
            if (!resp.ok) throw Error('Status unavailable');
            if (!controlDisposed) {
                const data = await resp.json();
                if (controlDisposed) return;
                const expectedOwner = typeof window.__agy_get_expected_owner_id === 'function' ? window.__agy_get_expected_owner_id() : '';
                if (expectedOwner && expectedOwner !== 'legacy-default' && data.ownerId && data.ownerId !== 'legacy-default' && data.ownerId !== expectedOwner) {
                    if (!readUpdateStatus._retried && typeof window.__agy_step_candidate_ports === 'function') {
                        readUpdateStatus._retried = true;
                        const stepped = await window.__agy_step_candidate_ports();
                        readUpdateStatus._retried = false;
                        if (stepped) return readUpdateStatus(signal);
                    }
                    throw Error('Foreign OS user daemon on port');
                }
                if (Number(data.corePort) >= 1024 && typeof window.__agy_set_core_port === 'function') {
                    window.__agy_set_core_port(Number(data.corePort));
                }
                lastStatusAt = Date.now();
                statusFailStreak = 0;
                if (data.latestRemoteVersion && compareSemverClient(data.latestRemoteVersion, latestGithubVersion) > 0) {
                    latestGithubVersion = data.latestRemoteVersion;
                    window.__antigravity_remote_version = latestGithubVersion;
                }
                const statusChangelog = (data.latestRemoteVersion && compareSemverClient(data.latestRemoteVersion, currentLocalVersion) > 0 && data.latestRemoteChangelog)
                    ? data.latestRemoteChangelog
                    : (data.changelog || '');
                if (statusChangelog && (!hasRemoteUpdate || (data.latestRemoteVersion && compareSemverClient(data.latestRemoteVersion, latestGithubVersion) >= 0))) {
                    latestGithubChangelog = statusChangelog;
                    window.__antigravity_remote_changelog = statusChangelog;
                }
                if (typeof data.autoUpdate === 'boolean') {
                    let hasPendingLocalSync = false;
                    try { hasPendingLocalSync = localStorage.getItem('antigravity_auto_update_pending_sync') === '1'; } catch (e) {}
                    if (hasPendingLocalSync) {
                        fetch(getAgyHostOrigin() + '/set-auto-update?enabled=' + (autoUpdateEnabled ? '1' : '0'))
                            .then((r) => { if (r.ok) { try { localStorage.removeItem('antigravity_auto_update_pending_sync'); } catch (e) {} } })
                            .catch(() => {});
                    } else {
                        if (autoUpdateEnabled !== data.autoUpdate) {
                            autoUpdateEnabled = data.autoUpdate;
                        }
                        persistAutoUpdateLocal(autoUpdateEnabled);
                    }
                }
                if (data.updateChannel === 'beta' || data.updateChannel === 'stable') {
                    let hasPendingChSync = false;
                    try { hasPendingChSync = localStorage.getItem('antigravity_update_channel_pending_sync') === '1'; } catch (e) {}
                    // Protect user's local 'beta' choice if server settings.json has never explicitly stored updateChannel yet!
                    const shouldPushLocal = hasPendingChSync || (data.updateChannelExplicit === false && updateChannel === 'beta' && data.updateChannel === 'stable');
                    if (shouldPushLocal) {
                        fetch(getAgyHostOrigin() + '/set-update-channel?channel=' + encodeURIComponent(updateChannel))
                            .then((r) => { if (r.ok) { try { localStorage.removeItem('antigravity_update_channel_pending_sync'); } catch (e) {} } })
                            .catch(() => {});
                    } else {
                        if (updateChannel !== data.updateChannel) {
                            updateChannel = data.updateChannel;
                        }
                        persistUpdateChannelLocal(updateChannel);
                    }
                }
                if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.syncFromServerStatus === 'function') {
                    window.__agy_toolkit_api.syncFromServerStatus(data);
                }
                if (!serverLangHydrated && Object.prototype.hasOwnProperty.call(data, 'uiLang')) {
                    serverLangHydrated = true;
                    applyHydratedLangIfIdle(data.uiLang, data.preferredLocale);
                }
                isUpdatePending = !!data.asarUnpatched || !!data.backendRestartPending;
                const serverVer = data.version || '';
                const serverHash = data.localizationHash || '';
                const isDiskVersionNewer = serverVer && compareSemverClient(serverVer, currentLocalVersion) > 0;
                const isHashChanged = !!(serverHash && window.__antigravity_loaded_loc_hash && serverHash !== window.__antigravity_loaded_loc_hash);
                // The ASAR may still contain an earlier panel on the first poll.
                const panelChanged = !!(data.crossmemPanelHash && window.__agy_crossmem_panel_hash &&
                    data.crossmemPanelHash !== window.__agy_crossmem_panel_hash);
                if (serverHash && !window.__antigravity_loaded_loc_hash && !isDiskVersionNewer && !panelChanged) {
                    window.__antigravity_loaded_loc_hash = serverHash;
                }
                if (isDiskVersionNewer || isHashChanged || panelChanged) {
                    const noticeChangelog = (data.hotUpdateNotice && data.hotUpdateNotice.changelog) ? data.hotUpdateNotice.changelog : '';
                    const reloaded = await pullHttpHotReload(serverVer, serverHash, noticeChangelog);
                    if (reloaded) return;
                    // A second file change can arrive during the hot reload cooldown.
                    scheduleStatus(5000);
                }
                if (data.hotUpdateNotice && data.hotUpdateNotice.to && compareSemverClient(data.hotUpdateNotice.to, currentLocalVersion) >= 0) {
                    currentLocalVersion = data.hotUpdateNotice.to;
                    window.__antigravity_local_version = currentLocalVersion;
                    if (data.hotUpdateNotice.changelog) latestGithubChangelog = data.hotUpdateNotice.changelog;
                }
                renderVersionState();
            }
        } catch (e) {
            if (controlDisposed) return;
            if (!reachedHost && !readUpdateStatus._retried && typeof window.__agy_step_candidate_ports === 'function') {
                const expectedOwner = typeof window.__agy_get_expected_owner_id === 'function' ? window.__agy_get_expected_owner_id() : '';
                if (expectedOwner && expectedOwner !== 'legacy-default') {
                    readUpdateStatus._retried = true;
                    const stepped = await window.__agy_step_candidate_ports(4);
                    readUpdateStatus._retried = false;
                    if (stepped && !controlDisposed) return readUpdateStatus(signal);
                }
            }
            if (!reachedHost && !readUpdateStatus._coreProbed && typeof getAgyCoreOrigin === 'function'
                && typeof window !== 'undefined' && typeof window.__agy_adopt_runtime_ports === 'function') {
                readUpdateStatus._coreProbed = true;
                let adopted = false;
                try {
                    const cr = await fetch(getAgyCoreOrigin() + '/api/status?host=agy', { cache: 'no-store', signal });
                    if (cr && cr.ok) {
                        const coreSt = await cr.json().catch(() => null);
                        if (coreSt && coreSt.runtimePorts) {
                            adopted = Boolean(window.__agy_adopt_runtime_ports(coreSt.runtimePorts));
                        }
                    }
                } catch {} finally {
                    readUpdateStatus._coreProbed = false;
                }
                if (adopted && !controlDisposed) return readUpdateStatus(signal);
            }
            sshStatusBlocked = !reachedHost && !!panel.remoteSsh;
            if (sshStatusBlocked) panel.setHostReachable?.(false);
            statusFailStreak++;
            renderVersionState();
        }
    }

    // Manual check reads manifests only. Never call /check-update here,
    // since the local service uses that endpoint for installation.
    async function checkGithubRemoteVersion(channel = updateChannel) {
        if (channel !== updateChannel || controlDisposed) return { ok: false };
        try {
            const cb = Date.now();
            const readManifest = async branch => {
                const res = await fetch(`https://raw.githubusercontent.com/${AGY_GITHUB_REPO}/${branch}/version.json?cb=${cb}`,
                    { cache: 'no-store', signal: AbortSignal.timeout(10000) });
                if (!res.ok) throw Error('HTTP ' + res.status);
                const meta = await res.json();
                if (!/^\d+\.\d+(?:\.\d+)*(?:[-+][\w.-]+)?$/.test(meta?.version || '')) throw Error('Invalid version');
                return meta;
            };
            const [stable, beta] = await Promise.all([readManifest('main'), channel === 'beta' ? readManifest('beta') : null]);
            if (controlDisposed || channel !== updateChannel) return { ok: false };
            const latest = beta && compareSemverClient(beta.version, stable.version) > 0 ? beta : stable;
            const newer = compareSemverClient(latest.version, currentLocalVersion) >= 0;
            latestGithubVersion = newer ? latest.version : currentLocalVersion;
            window.__antigravity_remote_version = latestGithubVersion;
            latestGithubChangelog = newer ? latest.changelog || '' : '';
            window.__antigravity_remote_changelog = latestGithubChangelog;
            lastCheckedTimeStr = new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
            renderVersionState();
            return { ...updateState(), checkedAt: Date.now(), channel };
        } catch {
            return { ok: false };
        }
    }

    // The host runs its own scheduled release checks. One SSE connection
    // carries both context changes and status invalidations for this window.
    const onHostConnected = () => {
        const reconnect = !hostConnected && lastStatusAt && Date.now() - lastStatusAt > 1000;
        hostConnected = true;
        if (statusDue === legacyDue) {
            clearTimeout(statusTimer);
            statusDue = Infinity;
        }
        if (reconnect || statusFailStreak) scheduleStatus();
    };
    const onHostOffline = () => {
        const wasConnected = hostConnected;
        hostConnected = false;
        if (wasConnected) scheduleStatus(800);
    };
    const onHostChanged = () => scheduleStatus();
    const onStatusVisibility = () => {
        if (document.hidden) {
            clearTimeout(statusTimer);
            statusDue = Infinity;
            hostConnected = false;
        } else scheduleStatus();
    };
    const onStatusFocus = () => {
        if (Date.now() - lastStatusAt > 15000) scheduleStatus();
    };
    window.addEventListener('agy-host-online', onHostConnected);
    window.addEventListener('agy-host-offline', onHostOffline);
    window.addEventListener('agy-host-changed', onHostChanged);
    document.addEventListener('visibilitychange', onStatusVisibility);
    window.addEventListener('focus', onStatusFocus);
    window.addEventListener('online', onHostChanged);

    if (typeof window.__ag_register_disposer === 'function') {
        window.__ag_register_disposer(() => {
            stopLayout();
            shortcutObserver?.disconnect();
            controlDisposed = true;
            clearTimeout(statusTimer);
            statusRequest?.abort();
            window.removeEventListener('agy-host-online', onHostConnected);
            window.removeEventListener('agy-host-offline', onHostOffline);
            window.removeEventListener('agy-host-changed', onHostChanged);
            document.removeEventListener('visibilitychange', onStatusVisibility);
            window.removeEventListener('focus', onStatusFocus);
            window.removeEventListener('online', onHostChanged);
            topbarActions.dispose();
            panel.dispose();
            if (window.__agy_crossmem_panel === panel) delete window.__agy_crossmem_panel;
            try { window.removeEventListener('resize', localResizeHandler); } catch (e) {}
            try { window.removeEventListener('pointerdown', localPointerHandler, true); } catch (e) {}
            try { document.removeEventListener('click', onLangCaptureClick, true); } catch (e) {}
            try { document.removeEventListener('pointerdown', onOutsidePointerDown, true); } catch (e) {}
            try { document.removeEventListener('keydown', onPopupKeyDown, true); } catch (e) {}
            try { document.removeEventListener('agy-native-i18n-sync-v1', syncFromNativeIdeLocale); } catch (e) {}
            try { window.removeEventListener('blur', onWindowBlurClosePopup); } catch (e) {}
            if (localTopbarRo) { try { localTopbarRo.disconnect(); } catch (e) {} }
            if (localCornerMo) { try { localCornerMo.disconnect(); } catch (e) {} }
            if (topbarBootMo) { try { topbarBootMo.disconnect(); topbarBootMo = null; } catch (e) {} }
            clearTimeout(topbarBootRevealTimer);
            try { langDropdown.remove(); } catch (e) {}
            try { standardThemeStyle.remove(); } catch (e) {}
            try { nativeThemeStyle.remove(); } catch (e) {}
        });
    }

    // Initial render & activation
    renderLangPillAndMenu();
    renderToolkitControls();
    applyToolkitUiTranslations();
    if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.refreshI18n === 'function') {
        window.__agy_toolkit_api.refreshI18n();
    }
    void checkUpdateStatus();
    startTopbarTrackingBurst(450);

    // Restore popup if user triggered an in-place hot-reload update while inspecting the panel
    try {
        const rs = window.__agy_reopen_popup_state;
        if (rs && rs.tab && (Date.now() - (rs.at || 0)) < 10000) {
            delete window.__agy_reopen_popup_state;
            setTimeout(() => {
                try {
                    panel.open('settings', versionBtn, { settingsTab: rs.tab === 'updates' ? 'info' : rs.tab });
                } catch (e) {}
            }, 60);
        }
    } catch (e) {}

    // Boot active language cleanly (including lazy-loading non-RU OS auto-detected locales)
    const bootLang = getSavedLanguage();
    if (bootLang !== 'en' && (typeof isDomTranslationEnabled !== 'function' || isDomTranslationEnabled())) {
        if (bootLang === 'ru') {
            startObserving();
            translateTree(document.body);
        } else {
            ensureLocaleLoaded(bootLang, (code) => {
                if (getSavedLanguage() === code && (typeof isDomTranslationEnabled !== 'function' || isDomTranslationEnabled())) {
                    restoreOriginalTree();
                    startObserving();
                    translateTree(document.body);
                }
            }).then((loaded) => {
                if (loaded && getSavedLanguage() === bootLang && (typeof isDomTranslationEnabled !== 'function' || isDomTranslationEnabled())) {
                    startObserving();
                    translateTree(document.body);
                }
            });
        }
        broadcastLanguageToSubframes(bootLang);
    }
}
