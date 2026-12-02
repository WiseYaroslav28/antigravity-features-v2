function initLanguageSwitcher() {
    const existingWrapper = document.getElementById('antigravity-topbar-controls');
    if (existingWrapper) existingWrapper.remove();
    const existingBackdrop = document.getElementById('antigravity-popup-backdrop');
    if (existingBackdrop) existingBackdrop.remove();
    const existingLangDrop = document.getElementById('agy-lang-dropdown');
    if (existingLangDrop) existingLangDrop.remove();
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
    const DEFAULT_CHANGELOG_V300 = 'AntiGravity Features (Toolkit) v3.1.1: единое выравнивание всех выпадающих окон тулкита (Закладки, Context X-Ray, Инфо/Настройки, Выбор языка) строго по правому краю кнопки-триггера с отступом 6px вниз + Context X-Ray на всех 12 языках.';
    const isFreshFallbackBump = !window.__antigravity_local_version || compareSemverClient(FALLBACK_VERSION, window.__antigravity_local_version) >= 0;
    if (!window.__antigravity_local_version || compareSemverClient(FALLBACK_VERSION, window.__antigravity_local_version) > 0) {
        window.__antigravity_local_version = FALLBACK_VERSION;
    }
    let currentLocalVersion = window.__antigravity_local_version;
    if (!window.__antigravity_remote_version || compareSemverClient(currentLocalVersion, window.__antigravity_remote_version) > 0 || (isFreshFallbackBump && !String(window.__antigravity_remote_changelog || '').includes('v' + FALLBACK_VERSION))) {
        window.__antigravity_remote_version = currentLocalVersion;
        window.__antigravity_remote_changelog = DEFAULT_CHANGELOG_V300;
    }
    let latestGithubVersion = window.__antigravity_remote_version;
    let latestGithubChangelog = window.__antigravity_remote_changelog || DEFAULT_CHANGELOG_V300;
    let isUpdatePending = false;
    let isHotUpdated = false;
    let hasRemoteUpdate = false;
    let isBusyUpdating = false;
    let lastCheckedTimeStr = '';
    let activeTab = 'toolkit'; // 'toolkit' | 'updates'
    let autoUpdateEnabled = true;
    try {
        const savedAutoUpd = localStorage.getItem('antigravity_auto_update');
        if (savedAutoUpd === 'false' || savedAutoUpd === '0') autoUpdateEnabled = false;
    } catch (e) {}

    function openExternalUrl(url) {
        if (window.electronNative && typeof window.electronNative.openExternal === 'function') {
            window.electronNative.openExternal(url);
        } else if (typeof window.__antigravity_open_external === 'function') {
            window.__antigravity_open_external(url);
        } else {
            window.open(url, '_blank', 'noopener,noreferrer');
        }
    }

    const popupBackdrop = document.createElement('div');
    popupBackdrop.id = 'antigravity-popup-backdrop';
    popupBackdrop.className = 'agy-popup-backdrop';

    const langDropdown = document.createElement('div');
    langDropdown.id = 'agy-lang-dropdown';
    langDropdown.className = 'agy-lang-dropdown';

    const wrapper = document.createElement('div');
    wrapper.id = 'antigravity-topbar-controls';
    wrapper.className = 'topbar-controls-wrapper';
    wrapper.innerHTML = `
        <div id="agy-bm-topbar-btn" class="agy-bm-topbar-btn" role="button" tabindex="0">
            <span class="agy-bm-topbar-icon"></span>
            <span class="agy-bm-topbar-count" style="display:none;">0</span>
        </div>
        <div id="agy-ctx-mini-bar" class="agy-ctx-mini-bar" role="button" tabindex="0">
            <div class="agy-ctx-mini-track"><div class="agy-ctx-mini-fill"></div></div>
            <span class="agy-ctx-mini-pct">0%</span>
        </div>
        <div id="antigravity-version-btn" class="version-status-btn state-ok" role="button" tabindex="0">
            <span class="agy-info-glyph" aria-hidden="true">
                <span class="agy-info-dot" id="version-btn-dot"></span>
                <span class="agy-info-stem"></span>
            </span>
        </div>
        <div id="antigravity-lang-switcher" class="lang-switcher">
            <div class="lang-btn" id="lang-btn-en"><span>EN</span></div>
            <div class="lang-btn" id="lang-btn-alt"><span id="lang-btn-alt-label">RU</span></div>
            <div class="lang-btn lang-caret-btn" id="lang-btn-menu" aria-haspopup="listbox"><span>▾</span></div>
        </div>
        <div class="update-popup" id="update-popup-card">
            <div class="update-popup-header">
                <div class="agy-brand-title" id="agy-brand-title">AntiGravity Features (Toolkit)</div>
                <div class="update-popup-close" id="update-popup-close">✕</div>
            </div>
            <div class="agy-tabs-row">
                <button type="button" class="agy-tab-btn active" id="agy-tab-toolkit">🛠 <span id="agy-tab-toolkit-lbl">Toolkit</span></button>
                <button type="button" class="agy-tab-btn" id="agy-tab-updates">🔄 <span id="agy-tab-updates-lbl">Updates</span><span class="agy-tab-dot" id="agy-tab-updates-dot"></span></button>
            </div>

            <!-- TAB 1: TOOLKIT -->
            <div class="agy-tab-pane active" id="agy-pane-toolkit">
                <div class="agy-section-card">
                    <div class="agy-section-title" id="tk-sec-ctx">Context Window Monitor</div>
                    <div class="update-toggle-row" id="tk-row-ctx-enable">
                        <span class="update-toggle-label" id="tk-lbl-ctx-enable">Monitor chat context usage</span>
                        <div class="update-toggle-switch active" id="tk-sw-ctx-enable" role="switch" aria-checked="true">
                            <div class="update-toggle-knob"></div>
                        </div>
                    </div>
                    <div class="agy-sub-options" id="tk-ctx-sub">
                        <label class="agy-check-row">
                            <input type="checkbox" id="tk-chk-ctx-minibar" checked />
                            <span id="tk-lbl-ctx-minibar">Show mini bar before language pill</span>
                        </label>
                        <label class="agy-check-row">
                            <input type="checkbox" id="tk-chk-ctx-autopopup" checked />
                            <span id="tk-lbl-ctx-autopopup">Auto-alert when threshold reached</span>
                        </label>
                        <div class="agy-slider-row">
                            <span class="agy-slider-lbl" id="tk-lbl-ctx-threshold">Alert threshold</span>
                            <input type="range" id="tk-rng-ctx-threshold" min="50" max="95" step="5" value="80" />
                            <span class="agy-slider-val" id="tk-val-ctx-threshold">80%</span>
                        </div>
                    </div>
                </div>

                <div class="agy-section-card">
                    <div class="agy-section-title" id="tk-sec-ux">Chat Layout & Tools</div>
                    <div class="agy-width-block">
                        <span class="update-toggle-label" id="tk-lbl-chat-width">Chat column width</span>
                        <div class="agy-seg-group" id="tk-seg-width">
                            <button type="button" class="agy-seg-btn" data-width="default" id="tk-w-default">Std</button>
                            <button type="button" class="agy-seg-btn" data-width="wide" id="tk-w-wide">960px</button>
                            <button type="button" class="agy-seg-btn" data-width="wider" id="tk-w-wider">1200px</button>
                            <button type="button" class="agy-seg-btn" data-width="full" id="tk-w-full">Full</button>
                        </div>
                    </div>
                    <div class="update-toggle-row" id="tk-row-pnav">
                        <span class="update-toggle-label" id="tk-lbl-pnav">Quick prompt navigator</span>
                        <div class="update-toggle-switch active" id="tk-sw-pnav" role="switch" aria-checked="true">
                            <div class="update-toggle-knob"></div>
                        </div>
                    </div>
                    <button type="button" class="update-action-btn secondary" id="tk-btn-export-md">📥 <span id="tk-lbl-export-md">Export chat to Markdown (.md)</span></button>
                </div>
            </div>

            <!-- TAB 2: UPDATES & SUPPORT -->
            <div class="agy-tab-pane" id="agy-pane-updates">
                <div class="update-popup-title" id="update-popup-title">🟢 Up to date</div>
                <div class="update-version-badge" id="update-version-badge">v${currentLocalVersion} • GitHub: v${latestGithubVersion}</div>
                <div class="update-popup-desc" id="update-popup-desc">${latestGithubChangelog}</div>
                <div class="update-popup-actions">
                    <button type="button" class="update-action-btn primary" id="update-check-install-btn">🔄 Check & install updates</button>
                    <button type="button" class="update-action-btn secondary" id="update-restart-action-btn">⚡ Restart AntiGravity</button>
                    <button type="button" class="update-action-btn star-btn" id="update-star-action-btn">⭐ Star on GitHub</button>
                    <button type="button" class="update-action-btn support-btn" id="update-support-action-btn">💜 Support project (Tribute)</button>
                    <button type="button" class="update-action-btn secondary" id="update-feedback-action-btn">💬 Suggest feature / Report bug</button>
                </div>
                <div class="update-popup-footer">
                    <div class="update-toggle-row" id="update-autoupdate-row">
                        <span class="update-toggle-label" id="update-autoupdate-label">🔄 Auto-update from GitHub</span>
                        <div class="update-toggle-control">
                            <span class="update-toggle-state" id="update-autoupdate-state">${autoUpdateEnabled ? 'On' : 'Off'}</span>
                            <div class="update-toggle-switch ${autoUpdateEnabled ? 'active' : ''}" id="update-autoupdate-switch" role="switch" aria-checked="${autoUpdateEnabled}">
                                <div class="update-toggle-knob"></div>
                            </div>
                        </div>
                    </div>
                    <button type="button" class="update-uninstall-link" id="update-uninstall-trigger-btn">🗑️ Uninstall toolkit…</button>
                    <div class="update-uninstall-confirm" id="update-uninstall-confirm-box" style="display: none;">
                        <div class="update-uninstall-warn" id="update-uninstall-warn-text"></div>
                        <div class="update-uninstall-btn-row">
                            <button type="button" class="update-action-btn danger-btn" id="update-uninstall-confirm-btn">Yes, uninstall</button>
                            <button type="button" class="update-action-btn secondary" id="update-uninstall-cancel-btn">Cancel</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    const style = document.createElement('style');
    style.id = 'antigravity-lang-switcher-style';
    style.innerHTML = `
        .agy-popup-backdrop {
            position: fixed;
            inset: 0;
            z-index: 6499;
            background: transparent;
            -webkit-app-region: no-drag;
            display: none;
        }
        .agy-popup-backdrop.active { display: block; }
        .topbar-controls-wrapper {
            position: fixed;
            top: 6px;
            right: 210px;
            height: 28px;
            z-index: 55;
            display: flex;
            align-items: center;
            gap: 4px;
            font-family: inherit;
            -webkit-app-region: no-drag;
            user-select: none;
            transition: none !important;
        }
        .topbar-controls-wrapper.show-popup { z-index: 6500; }

        .lang-switcher {
            display: flex;
            align-items: center;
            height: 28px;
            box-sizing: border-box;
            background: transparent;
            border: 1px solid var(--border, rgba(128, 128, 128, 0.22));
            border-radius: 9999px;
            padding: 2px;
            gap: 1px;
            font-size: 11px;
            line-height: 1;
            color: var(--muted-foreground, #80868b);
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
            padding: 0 7px;
            border-radius: 9999px;
            cursor: pointer;
            font-weight: 500;
            line-height: 1;
            letter-spacing: 0.01em;
            transition: background-color 0.15s ease, color 0.15s ease;
        }
        .lang-btn.lang-caret-btn {
            min-width: 20px;
            padding: 0 5px;
            font-size: 10px;
            opacity: 0.8;
        }
        .lang-btn > span {
            display: inline-block;
            line-height: 1;
            transform: translateY(0.5px);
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

        /* 12-Language Dropdown */
        .agy-lang-dropdown {
            position: fixed;
            top: 40px;
            right: 180px;
            width: 224px;
            max-height: 360px;
            overflow-y: auto;
            background: var(--card, var(--background, #1e1f22));
            border: 1px solid var(--card-border, var(--border, #3c4043));
            border-radius: 10px;
            padding: 6px;
            box-shadow: 0 10px 28px rgba(0, 0, 0, 0.36);
            color: var(--foreground, #e8eaed);
            z-index: 6650;
            display: none;
            flex-direction: column;
            gap: 2px;
            font-family: inherit;
            backdrop-filter: blur(12px);
            -webkit-app-region: no-drag;
            user-select: none;
        }
        .agy-lang-dropdown.open { display: flex; }
        .agy-lang-drop-title {
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            color: var(--muted-foreground, #9aa0a6);
            padding: 4px 8px 6px;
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
            background: rgba(16, 185, 129, 0.18);
            color: #34d399;
        }
        .agy-lang-os-badge {
            font-size: 9px;
            padding: 1px 5px;
            border-radius: 9999px;
            background: rgba(99, 102, 241, 0.16);
            color: #a5b4fc;
            font-weight: 600;
        }
        .agy-lang-check {
            color: #34d399;
            font-size: 11px;
            font-weight: 700;
        }

        /* Minimalist "i" Status Icon */
        .version-status-btn {
            position: relative;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 28px;
            height: 28px;
            background: transparent;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            transition: background-color 0.15s ease, opacity 0.15s ease;
            padding: 0;
            box-sizing: border-box;
            opacity: 0.85;
        }
        .version-status-btn:hover {
            opacity: 1;
            background: var(--secondary, rgba(128, 128, 128, 0.14));
        }
        .agy-info-glyph {
            display: inline-flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 2.5px;
            pointer-events: none;
        }
        .agy-info-dot {
            width: 2.5px;
            height: 2.5px;
            border-radius: 50%;
            transition: background-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
        }
        .agy-info-stem {
            width: 2px;
            height: 7px;
            border-radius: 1px;
            transition: background-color 0.2s ease, box-shadow 0.2s ease;
        }
        .version-status-btn.state-ok .agy-info-dot,
        .version-status-btn.state-ok .agy-info-stem {
            background-color: var(--secondary-foreground, var(--muted-foreground, #80868b));
        }
        .version-status-btn.state-ok:hover .agy-info-dot {
            background-color: #34d399;
            box-shadow: 0 0 4px rgba(52, 211, 153, 0.7);
        }
        .version-status-btn.state-ok:hover .agy-info-stem {
            background-color: var(--foreground, #e8eaed);
        }
        .version-status-btn.state-attention { opacity: 1; }
        .version-status-btn.state-attention .agy-info-dot {
            background-color: #fbbf24;
            box-shadow: 0 0 6px rgba(251, 191, 36, 0.95);
            animation: agy-dot-blink 1.2s infinite alternate;
        }
        .version-status-btn.state-attention .agy-info-stem {
            background-color: #f59e0b;
            box-shadow: 0 0 5px rgba(245, 158, 11, 0.55);
        }
        .version-status-btn.state-checking { opacity: 1; }
        .version-status-btn.state-checking .agy-info-dot {
            background-color: #60a5fa;
            box-shadow: 0 0 6px #60a5fa;
            animation: agy-dot-blink 0.5s infinite alternate;
        }
        .version-status-btn.state-checking .agy-info-stem { background-color: #3b82f6; }
        @keyframes agy-dot-blink {
            0% { transform: scale(0.7); opacity: 0.5; }
            100% { transform: scale(1.25); opacity: 1; }
        }

        /* Unified Tabbed Toolkit Popup */
        .update-popup {
            position: fixed;
            top: 40px;
            left: 16px;
            width: 320px;
            max-height: calc(100vh - 54px);
            overflow-y: auto;
            background: var(--card, var(--background, #1e1f22));
            border: 1px solid var(--card-border, var(--border, #3c4043));
            border-radius: 12px;
            padding: 12px;
            box-shadow: 0 10px 28px rgba(0, 0, 0, 0.36);
            color: var(--foreground, #e8eaed);
            display: none;
            flex-direction: column;
            gap: 9px;
            z-index: 1000000;
            backdrop-filter: blur(14px);
        }
        .update-popup.warn-mode { border-color: #f59e0b; }
        .topbar-controls-wrapper.show-popup .update-popup { display: flex !important; }
        .update-popup-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }
        .agy-brand-title {
            font-size: 11.5px;
            font-weight: 700;
            color: var(--foreground, #e8eaed);
            letter-spacing: -0.01em;
        }
        .update-popup-close {
            font-size: 11px;
            color: var(--muted-foreground, #9aa0a6);
            cursor: pointer;
            padding: 2px 5px;
            border-radius: 5px;
        }
        .update-popup-close:hover {
            color: var(--foreground, #ffffff);
            background: var(--secondary, rgba(128,128,128,0.14));
        }

        .agy-tabs-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 4px;
            padding: 3px;
            background: var(--secondary, rgba(128, 128, 128, 0.12));
            border-radius: 8px;
        }
        .agy-tab-btn {
            position: relative;
            border: none;
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            font-size: 10.5px;
            font-weight: 600;
            padding: 5px 8px;
            border-radius: 6px;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            transition: background 0.15s ease, color 0.15s ease;
        }
        .agy-tab-btn.active {
            background: var(--card, var(--background, #2b2d31));
            color: var(--foreground, #ffffff);
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
        }
        .agy-tab-dot {
            display: none;
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: #fbbf24;
        }
        .agy-tab-dot.show { display: inline-block; }

        .agy-tab-pane {
            display: none;
            flex-direction: column;
            gap: 8px;
        }
        .agy-tab-pane.active { display: flex; }

        .agy-section-card {
            display: flex;
            flex-direction: column;
            gap: 6px;
            padding: 8px 9px;
            border-radius: 8px;
            background: var(--secondary, rgba(128, 128, 128, 0.08));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.14));
        }
        .agy-section-title {
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-sub-options {
            display: flex;
            flex-direction: column;
            gap: 5px;
            padding-top: 4px;
            border-top: 1px dashed var(--border, rgba(128, 128, 128, 0.18));
        }
        .agy-sub-options.disabled {
            opacity: 0.42;
            pointer-events: none;
        }
        .agy-check-row {
            display: flex;
            align-items: center;
            gap: 7px;
            font-size: 10.5px;
            color: var(--secondary-foreground, var(--foreground, #bdc1c6));
            cursor: pointer;
            padding: 2px 3px;
        }
        .agy-check-row input[type="checkbox"] {
            accent-color: #10b981;
            width: 13px;
            height: 13px;
            cursor: pointer;
            margin: 0;
        }
        .agy-slider-row {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 2px 3px;
            font-size: 10px;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-slider-row input[type="range"] {
            flex: 1;
            accent-color: #f59e0b;
            height: 4px;
            cursor: pointer;
        }
        .agy-slider-val {
            min-width: 30px;
            text-align: right;
            font-weight: 700;
            font-variant-numeric: tabular-nums;
            color: #fbbf24;
        }
        .agy-width-block {
            display: flex;
            flex-direction: column;
            gap: 5px;
            padding: 2px 3px;
        }
        .agy-seg-group {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 3px;
            padding: 2px;
            border-radius: 7px;
            background: var(--muted, rgba(128, 128, 128, 0.12));
        }
        .agy-seg-btn {
            border: none;
            border-radius: 5px;
            padding: 4px 4px;
            font-size: 10px;
            font-weight: 600;
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            cursor: pointer;
            transition: background 0.12s ease, color 0.12s ease;
        }
        .agy-seg-btn.active {
            background: var(--card, var(--background, #2b2d31));
            color: var(--foreground, #ffffff);
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
        }

        .update-popup-title {
            font-size: 11px;
            font-weight: 700;
            color: var(--success, #34d399);
            line-height: 1.3;
        }
        .update-popup.warn-mode .update-popup-title { color: var(--warning, #fbbf24); }
        .update-version-badge {
            display: inline-block;
            align-self: flex-start;
            background: var(--secondary, rgba(128, 128, 128, 0.12));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.2));
            border-radius: 6px;
            padding: 2px 6px;
            font-size: 10px;
            font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
            color: var(--foreground, #e8eaed);
            font-weight: 600;
        }
        .update-popup-desc {
            font-size: 10px;
            line-height: 1.45;
            color: var(--muted-foreground, #9aa0a6);
            max-height: 92px;
            overflow-y: auto;
            white-space: pre-line;
        }
        .update-popup-actions {
            display: flex;
            flex-direction: column;
            gap: 5px;
        }
        .update-action-btn {
            background: #10b981;
            color: #ffffff;
            border: none;
            border-radius: 6px;
            padding: 6px 10px;
            font-size: 10.5px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.15s ease;
            text-align: center;
        }
        .update-popup.warn-mode .update-action-btn.primary {
            background: #f59e0b;
            color: #1e1f22;
            font-weight: 700;
        }
        .update-action-btn.secondary {
            background: var(--secondary, rgba(128, 128, 128, 0.12));
            color: var(--secondary-foreground, var(--foreground, #bdc1c6));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.18));
        }
        .update-action-btn.primary:hover { background: #059669; }
        .update-popup.warn-mode .update-action-btn.primary:hover { background: #fbbf24; }
        .update-action-btn.secondary:hover {
            background: var(--onyx-selected, var(--secondary, rgba(128, 128, 128, 0.2)));
            color: var(--foreground, #ffffff);
        }
        .update-action-btn.star-btn {
            background: rgba(251, 191, 36, 0.12);
            color: var(--warning, #fbbf24);
            border: 1px solid rgba(251, 191, 36, 0.30);
        }
        .update-action-btn.star-btn:hover { background: rgba(251, 191, 36, 0.22); }
        .update-action-btn.support-btn {
            background: rgba(168, 85, 247, 0.14);
            color: #c084fc;
            border: 1px solid rgba(168, 85, 247, 0.34);
        }
        .update-action-btn.support-btn:hover { background: rgba(168, 85, 247, 0.24); }
        [data-theme="light"] .update-action-btn.support-btn { color: #7e22ce; }
        .update-action-btn:disabled { opacity: 0.6; cursor: wait; }

        .update-popup-footer {
            display: flex;
            flex-direction: column;
            gap: 6px;
            padding-top: 6px;
            border-top: 1px solid var(--border, rgba(128, 128, 128, 0.15));
        }
        .update-toggle-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 3px 4px;
            border-radius: 6px;
            cursor: pointer;
            transition: background 0.15s ease;
        }
        .update-toggle-row:hover { background: var(--muted, rgba(128, 128, 128, 0.08)); }
        .update-toggle-label {
            font-size: 10.5px;
            color: var(--secondary-foreground, var(--foreground, #bdc1c6));
            font-weight: 500;
        }
        .update-toggle-control { display: flex; align-items: center; gap: 5px; }
        .update-toggle-state {
            font-size: 9.5px;
            font-weight: 600;
            color: var(--muted-foreground, #9aa0a6);
            min-width: 24px;
            text-align: right;
        }
        .update-toggle-switch {
            position: relative;
            width: 26px;
            height: 14px;
            background: #4b5563;
            border-radius: 999px;
            transition: background-color 0.18s ease;
            flex-shrink: 0;
        }
        .update-toggle-switch.active { background: #10b981; }
        .update-toggle-knob {
            position: absolute;
            top: 2px;
            left: 2px;
            width: 10px;
            height: 10px;
            background: #ffffff;
            border-radius: 50%;
            transition: transform 0.18s ease;
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
        }
        .update-toggle-switch.active .update-toggle-knob { transform: translateX(12px); }
        .update-uninstall-link {
            background: transparent;
            border: none;
            color: #80868b;
            font-size: 9.5px;
            padding: 3px 6px;
            border-radius: 4px;
            cursor: pointer;
            text-align: center;
        }
        .update-uninstall-link:hover { color: #fca5a5; background: rgba(239, 68, 68, 0.10); }
        .update-uninstall-confirm {
            display: flex;
            flex-direction: column;
            gap: 6px;
            background: rgba(239, 68, 68, 0.08);
            border: 1px solid rgba(239, 68, 68, 0.28);
            border-radius: 6px;
            padding: 7px 8px;
        }
        .update-uninstall-warn { font-size: 9.5px; line-height: 1.4; color: var(--foreground, #e8eaed); }
        .update-uninstall-btn-row { display: flex; gap: 5px; }
        .update-uninstall-btn-row .update-action-btn { flex: 1; padding: 5px 8px; }
        .update-action-btn.danger-btn { background: #ef4444; color: #ffffff; }
        .update-action-btn.danger-btn:hover { background: #dc2626; }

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
    document.head.appendChild(style);
    document.body.appendChild(popupBackdrop);
    document.body.appendChild(langDropdown);
    document.body.appendChild(wrapper);

    const bmTopbarBtn = document.getElementById('agy-bm-topbar-btn');
    const ctxMiniBar = document.getElementById('agy-ctx-mini-bar');
    const btnEn = document.getElementById('lang-btn-en');
    const btnAlt = document.getElementById('lang-btn-alt');
    const btnAltLabel = document.getElementById('lang-btn-alt-label');
    const btnLangMenu = document.getElementById('lang-btn-menu');
    const versionBtn = document.getElementById('antigravity-version-btn');
    const popupCard = document.getElementById('update-popup-card');
    const popupClose = document.getElementById('update-popup-close');
    const tabToolkitBtn = document.getElementById('agy-tab-toolkit');
    const tabUpdatesBtn = document.getElementById('agy-tab-updates');
    const tabUpdatesDot = document.getElementById('agy-tab-updates-dot');
    const paneToolkit = document.getElementById('agy-pane-toolkit');
    const paneUpdates = document.getElementById('agy-pane-updates');
    const popupTitle = document.getElementById('update-popup-title');
    const popupVersionBadge = document.getElementById('update-version-badge');
    const popupDesc = document.getElementById('update-popup-desc');
    const checkInstallBtn = document.getElementById('update-check-install-btn');
    const restartBtn = document.getElementById('update-restart-action-btn');
    const starBtn = document.getElementById('update-star-action-btn');
    const supportBtn = document.getElementById('update-support-action-btn');
    const feedbackBtn = document.getElementById('update-feedback-action-btn');
    const autoUpdateRow = document.getElementById('update-autoupdate-row');
    const autoUpdateSwitch = document.getElementById('update-autoupdate-switch');
    const autoUpdateStateLabel = document.getElementById('update-autoupdate-state');
    const uninstallTriggerBtn = document.getElementById('update-uninstall-trigger-btn');
    const uninstallConfirmBox = document.getElementById('update-uninstall-confirm-box');
    const uninstallWarnText = document.getElementById('update-uninstall-warn-text');
    const uninstallConfirmBtn = document.getElementById('update-uninstall-confirm-btn');
    const uninstallCancelBtn = document.getElementById('update-uninstall-cancel-btn');

    function switchTab(nextTab) {
        activeTab = nextTab === 'updates' ? 'updates' : 'toolkit';
        tabToolkitBtn.classList.toggle('active', activeTab === 'toolkit');
        tabUpdatesBtn.classList.toggle('active', activeTab === 'updates');
        paneToolkit.classList.toggle('active', activeTab === 'toolkit');
        paneUpdates.classList.toggle('active', activeTab === 'updates');
    }
    tabToolkitBtn.addEventListener('click', (e) => { e.stopPropagation(); switchTab('toolkit'); });
    tabUpdatesBtn.addEventListener('click', (e) => { e.stopPropagation(); switchTab('updates'); });

    function renderToolkitControls() {
        const api = window.__agy_toolkit_api;
        if (!api) return;
        const cfg = api.getSettings();
        const swCtx = document.getElementById('tk-sw-ctx-enable');
        const subCtx = document.getElementById('tk-ctx-sub');
        const chkMini = document.getElementById('tk-chk-ctx-minibar');
        const chkAuto = document.getElementById('tk-chk-ctx-autopopup');
        const rngThr = document.getElementById('tk-rng-ctx-threshold');
        const valThr = document.getElementById('tk-val-ctx-threshold');
        const swPnav = document.getElementById('tk-sw-pnav');

        if (swCtx) {
            swCtx.classList.toggle('active', !!cfg.contextEnabled);
            swCtx.setAttribute('aria-checked', String(!!cfg.contextEnabled));
        }
        if (subCtx) subCtx.classList.toggle('disabled', !cfg.contextEnabled);
        if (chkMini) chkMini.checked = !!cfg.contextShowMiniBar;
        if (chkAuto) {
            chkAuto.checked = !!cfg.contextAutoPopup;
            const autoRow = chkAuto.closest('.agy-check-row');
            if (autoRow) {
                autoRow.style.opacity = cfg.contextShowMiniBar ? '0.48' : '1';
                autoRow.style.pointerEvents = cfg.contextShowMiniBar ? 'none' : '';
            }
        }
        if (rngThr) rngThr.value = String(cfg.contextThreshold);
        if (valThr) valThr.textContent = cfg.contextThreshold + '%';
        if (swPnav) {
            swPnav.classList.toggle('active', !!cfg.promptNavEnabled);
            swPnav.setAttribute('aria-checked', String(!!cfg.promptNavEnabled));
        }
        document.querySelectorAll('#tk-seg-width .agy-seg-btn').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-width') === cfg.chatWidth);
        });
    }
    window.__agy_render_toolkit_controls = renderToolkitControls;

    function applyToolkitUiTranslations() {
        const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setTxt('agy-brand-title', tk('brand'));
        setTxt('agy-tab-toolkit-lbl', tk('tabToolkit'));
        setTxt('agy-tab-updates-lbl', tk('tabUpdates'));
        setTxt('tk-sec-ctx', tk('ctxSection'));
        setTxt('tk-lbl-ctx-enable', tk('ctxEnable'));
        setTxt('tk-lbl-ctx-minibar', tk('ctxShowMiniBar'));
        setTxt('tk-lbl-ctx-autopopup', tk('ctxAutoPopup'));
        setTxt('tk-lbl-ctx-threshold', tk('ctxThreshold'));
        setTxt('tk-sec-ux', tk('uxSection'));
        setTxt('tk-lbl-chat-width', tk('chatWidth'));
        setTxt('tk-w-default', tk('wDefault'));
        setTxt('tk-w-wide', tk('wWide'));
        setTxt('tk-w-wider', tk('wWider'));
        setTxt('tk-w-full', tk('wFull'));
        setTxt('tk-lbl-pnav', tk('promptNav'));
        setTxt('tk-lbl-export-md', tk('exportChat'));
        setTxt('update-autoupdate-label', '🔄 ' + tk('autoUpdate'));
        if (starBtn) starBtn.textContent = '⭐ ' + tk('btnStar');
        if (supportBtn) supportBtn.textContent = '💜 ' + tk('btnSupport');
        if (feedbackBtn) feedbackBtn.textContent = '💬 ' + tk('btnFeedback');
        if (uninstallTriggerBtn) uninstallTriggerBtn.textContent = '🗑️ ' + tk('btnUninstall');
        if (uninstallConfirmBtn && !uninstallConfirmBtn.dataset.cliFallback) uninstallConfirmBtn.textContent = tk('btnConfirmUninstall');
        if (uninstallCancelBtn) uninstallCancelBtn.textContent = tk('btnCancel');
        if (uninstallWarnText) uninstallWarnText.textContent = tk('uninstallWarn');
        renderAutoUpdateToggle();
        renderVersionState();
        if (window.__agy_toolkit_api) window.__agy_toolkit_api.refreshI18n();
    }

    // Bind Toolkit tab interactive controls
    const rowCtxEnable = document.getElementById('tk-row-ctx-enable');
    if (rowCtxEnable) {
        rowCtxEnable.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            window.__agy_toolkit_api.saveSettings({ contextEnabled: !cur.contextEnabled });
            renderToolkitControls();
        });
    }
    const chkMiniEl = document.getElementById('tk-chk-ctx-minibar');
    if (chkMiniEl) {
        chkMiniEl.addEventListener('change', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            window.__agy_toolkit_api.saveSettings({ contextShowMiniBar: !!chkMiniEl.checked });
            renderToolkitControls();
            startTopbarTrackingBurst(350);
        });
    }
    const chkAutoEl = document.getElementById('tk-chk-ctx-autopopup');
    if (chkAutoEl) {
        chkAutoEl.addEventListener('change', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            window.__agy_toolkit_api.saveSettings({ contextAutoPopup: !!chkAutoEl.checked });
        });
    }
    const rngThrEl = document.getElementById('tk-rng-ctx-threshold');
    if (rngThrEl) {
        rngThrEl.addEventListener('input', (e) => {
            e.stopPropagation();
            const val = parseInt(rngThrEl.value, 10) || 80;
            const valEl = document.getElementById('tk-val-ctx-threshold');
            if (valEl) valEl.textContent = val + '%';
            if (window.__agy_toolkit_api) window.__agy_toolkit_api.saveSettings({ contextThreshold: val });
        });
    }
    document.querySelectorAll('#tk-seg-width .agy-seg-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            window.__agy_toolkit_api.saveSettings({ chatWidth: btn.getAttribute('data-width') });
            renderToolkitControls();
        });
    });
    const rowPnav = document.getElementById('tk-row-pnav');
    if (rowPnav) {
        rowPnav.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            window.__agy_toolkit_api.saveSettings({ promptNavEnabled: !cur.promptNavEnabled });
            renderToolkitControls();
        });
    }
    const btnExport = document.getElementById('tk-btn-export-md');
    if (btnExport) {
        btnExport.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const lbl = document.getElementById('tk-lbl-export-md');
            btnExport.disabled = true;
            if (lbl) lbl.textContent = tk('exporting');
            try {
                const res = await window.__agy_toolkit_api.exportChat();
                if (lbl) lbl.textContent = res && res.ok ? ('✅ ' + tk('exported')) : tk('exportEmpty');
            } catch (err) {
                if (lbl) lbl.textContent = tk('exportEmpty');
            } finally {
                btnExport.disabled = false;
                setTimeout(() => { if (lbl) lbl.textContent = tk('exportChat'); }, 2200);
            }
        });
    }

    if (bmTopbarBtn) {
        bmTopbarBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeLangDropdown();
            closePopup();
            if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.toggleBookmarksPopover === 'function') {
                window.__agy_toolkit_api.toggleBookmarksPopover(bmTopbarBtn);
            }
        });
    }

    if (ctxMiniBar) {
        ctxMiniBar.addEventListener('click', (e) => {
            e.stopPropagation();
            closeLangDropdown();
            closePopup();
            if (window.__agy_toolkit_api) window.__agy_toolkit_api.openContextPopover(ctxMiniBar);
        });
    }

    function renderAutoUpdateToggle() {
        if (!autoUpdateSwitch || !autoUpdateStateLabel) return;
        autoUpdateSwitch.classList.toggle('active', !!autoUpdateEnabled);
        autoUpdateSwitch.setAttribute('aria-checked', String(!!autoUpdateEnabled));
        autoUpdateStateLabel.innerText = autoUpdateEnabled ? tk('on') : tk('off');
    }

    function resetUninstallConfirmUI() {
        if (!uninstallTriggerBtn || !uninstallConfirmBox) return;
        uninstallConfirmBox.style.display = 'none';
        uninstallTriggerBtn.style.display = '';
        if (uninstallConfirmBtn) {
            uninstallConfirmBtn.disabled = false;
            uninstallConfirmBtn.innerText = tk('btnConfirmUninstall');
            delete uninstallConfirmBtn.dataset.cliFallback;
        }
        if (uninstallWarnText) uninstallWarnText.textContent = tk('uninstallWarn');
    }

    function broadcastLanguageToSubframes(lang) {
        try {
            document.querySelectorAll('iframe').forEach(frame => {
                try {
                    if (frame.contentWindow) {
                        frame.contentWindow.postMessage({ type: 'ANTIGRAVITY_LANG_SYNC', lang }, '*');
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
                    ev.source.postMessage({ type: 'ANTIGRAVITY_LANG_SYNC', lang: getSavedLanguage() }, '*');
                }
            } catch (e) {}
        });
    }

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

        // Populate 12-language dropdown
        langDropdown.innerHTML = `<div class="agy-lang-drop-title">${tk('langMenuTitle')}</div>`;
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
        if (typeof window.__agy_sync_portal_overlay === 'function') window.__agy_sync_portal_overlay();
    }

    function toggleLangDropdown() {
        if (langDropdown.classList.contains('open')) {
            closeLangDropdown();
            return;
        }
        closePopup();
        if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.closePopovers === 'function') {
            window.__agy_toolkit_api.closePopovers();
        }
        renderLangPillAndMenu();
        const swRect = document.getElementById('antigravity-lang-switcher').getBoundingClientRect();
        langDropdown.style.top = Math.round(swRect.bottom + 6) + 'px';
        langDropdown.style.left = 'auto';
        langDropdown.style.right = Math.max(10, Math.round(window.innerWidth - swRect.right)) + 'px';
        langDropdown.classList.add('open');
        if (typeof window.__agy_sync_portal_overlay === 'function') window.__agy_sync_portal_overlay();
    }

    let hasManualLangSelectionInSession = false;
    let serverLangHydrated = false;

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
        if (!(opts && opts.fromServerHydration)) hasManualLangSelectionInSession = true;
        const target = setSavedLanguage(nextLang, {
            skipServerSync: !!(opts && opts.fromServerHydration),
            skipNativeSync: !!(opts && opts.fromServerHydration)
        });
        regexTranslationCache.clear();
        renderLangPillAndMenu();
        applyToolkitUiTranslations();

        if (target === 'en') {
            stopObserving();
            restoreOriginalTree();
            broadcastLanguageToSubframes('en');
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
    btnAlt.addEventListener('click', (e) => {
        e.stopPropagation();
        closeLangDropdown();
        const pref = getPreferredNonEnLanguage();
        if (pref) selectLanguage(pref);
    });
    btnLangMenu.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleLangDropdown();
    });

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

            const cornerSlotRight = cornerRect && cornerRect.width > 0 && cornerRect.left > w * 0.5
                ? Math.max(40, Math.round(w - cornerRect.left + 6))
                : null;
            const cornerSlotLeftX = cornerSlotRight !== null ? (w - cornerSlotRight - wrapWidth) : 0;

            const canUseCornerSlot =
                cornerSlotRight !== null &&
                cornerItems.length > 1 &&
                (lastTbRight === null || lastTbRight <= cornerSlotLeftX - 8) &&
                (auxContentRightX <= cornerSlotLeftX - 8);

            if (canUseCornerSlot) {
                targetRight = cornerSlotRight;
                refRect = cornerIconBtns.length ? cornerIconBtns[0].getBoundingClientRect() : cornerItems[0].getBoundingClientRect();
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

            let computedTop = null;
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
                if (isWinPlatform && effectiveTop < 32 && targetRight < 148) targetRight = 148;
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
        } catch (e) {}
    }

    const positionMainPopupDirectly = () => {
        if (!popupCard) return;
        const anchorEl = (versionBtn && versionBtn.getBoundingClientRect().width > 0) ? versionBtn : wrapper;
        const aRect = anchorEl.getBoundingClientRect();
        const popW = popupCard.offsetWidth || 320;
        const idealRight = Math.round(window.innerWidth - aRect.right);
        const maxRight = Math.max(10, window.innerWidth - popW - 10);
        const right = Math.max(10, Math.min(idealRight, maxRight));
        const top = Math.max(8, Math.round(aRect.bottom + 6));
        popupCard.style.top = top + 'px';
        popupCard.style.left = 'auto';
        popupCard.style.right = right + 'px';
    };

    const setPopupPinned = (pinned) => {
        wrapper.classList.toggle('show-popup', !!pinned);
        if (popupBackdrop) popupBackdrop.classList.toggle('active', !!pinned);
        if (pinned) {
            closeLangDropdown();
            if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.closePopovers === 'function') {
                window.__agy_toolkit_api.closePopovers();
            }
            positionMainPopupDirectly();
            renderToolkitControls();
            applyToolkitUiTranslations();
        }
        if (typeof window.__agy_sync_portal_overlay === 'function') window.__agy_sync_portal_overlay();
    };
    const closePopup = () => {
        setPopupPinned(false);
        resetUninstallConfirmUI();
    };
    const onOutsidePointerDown = (e) => {
        if (langDropdown.classList.contains('open') && e && e.target && !langDropdown.contains(e.target) && !wrapper.contains(e.target)) {
            closeLangDropdown();
        }
        if (wrapper.classList.contains('show-popup') && e && e.target && !wrapper.contains(e.target)) {
            closePopup();
        }
    };
    const onPopupKeyDown = (e) => {
        if (e && e.key === 'Escape') {
            closePopup();
            closeLangDropdown();
        }
    };
    const onWindowBlurClosePopup = () => {
        closePopup();
        closeLangDropdown();
    };
    popupBackdrop.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        closePopup();
        closeLangDropdown();
    });
    document.addEventListener('pointerdown', onOutsidePointerDown, true);
    document.addEventListener('keydown', onPopupKeyDown, true);
    window.addEventListener('blur', onWindowBlurClosePopup);
    if (popupClose) {
        popupClose.addEventListener('click', (e) => {
            e.stopPropagation();
            closePopup();
        });
    }

    const localResizeHandler = scheduleTopbarSync;
    const localPointerHandler = (e) => {
        if (e && typeof e.clientY === 'number' && e.clientY <= 84) startTopbarTrackingBurst(650);
    };
    window.addEventListener('resize', localResizeHandler);
    window.addEventListener('pointerdown', localPointerHandler, true);
    const localTopbarInterval = setInterval(syncTopbarPosition, 1500);

    function renderVersionState(extraStatusText) {
        if (isBusyUpdating) return;
        hasRemoteUpdate = compareSemverClient(latestGithubVersion, currentLocalVersion) > 0;
        versionBtn.classList.remove('state-ok', 'state-attention', 'state-checking');
        popupCard.classList.remove('warn-mode');
        if (tabUpdatesDot) tabUpdatesDot.classList.toggle('show', hasRemoteUpdate || isUpdatePending);

        if (hasRemoteUpdate) {
            versionBtn.classList.add('state-attention');
            popupCard.classList.add('warn-mode');
            versionBtn.title = tk('updAvailable', { ver: latestGithubVersion });
            popupTitle.innerText = '🟠 ' + tk('updAvailable', { ver: latestGithubVersion });
            popupVersionBadge.innerText = `v${currentLocalVersion} → v${latestGithubVersion}`;
            popupDesc.innerText = latestGithubChangelog || '';
            checkInstallBtn.innerText = '⬇️ ' + tk('btnCheckUpdate') + ' (v' + latestGithubVersion + ')';
            restartBtn.innerText = '⚡ ' + tk('btnRestart');
        } else if (isUpdatePending) {
            versionBtn.classList.add('state-attention');
            popupCard.classList.add('warn-mode');
            versionBtn.title = tk('updPending');
            popupTitle.innerText = '🟠 ' + tk('updPending');
            popupVersionBadge.innerText = tk('updVersionBadge', { local: currentLocalVersion, remote: latestGithubVersion });
            popupDesc.innerText = latestGithubChangelog || '';
            checkInstallBtn.innerText = '🔄 ' + tk('btnCheckUpdate');
            restartBtn.innerText = '🔄 ' + tk('btnRestart');
        } else if (isHotUpdated) {
            versionBtn.classList.add('state-ok');
            versionBtn.title = tk('updHotDone', { ver: currentLocalVersion });
            popupTitle.innerText = '🟢 ' + tk('updHotDone', { ver: currentLocalVersion });
            popupVersionBadge.innerText = tk('updVersionBadge', { local: currentLocalVersion, remote: latestGithubVersion });
            popupDesc.innerText = (latestGithubChangelog || '') + (extraStatusText ? '\n(' + extraStatusText + ')' : '');
            checkInstallBtn.innerText = '🔄 ' + tk('btnCheckUpdate');
            restartBtn.innerText = '⚡ ' + tk('btnRestart');
        } else {
            versionBtn.classList.add('state-ok');
            versionBtn.title = `${tk('brand')} v${currentLocalVersion}`;
            popupTitle.innerText = '🟢 ' + tk('updLatest');
            popupVersionBadge.innerText = tk('updVersionBadge', { local: currentLocalVersion, remote: latestGithubVersion });
            popupDesc.innerText = (latestGithubChangelog || '') + (lastCheckedTimeStr ? '\n' + lastCheckedTimeStr : '');
            checkInstallBtn.innerText = '🔄 ' + tk('btnCheckUpdate');
            restartBtn.innerText = '⚡ ' + tk('btnRestart');
        }
    }

    async function pullHttpHotReload(targetVersion, targetHash, changelog) {
        if (window.__antigravity_http_reloading) return false;
        const now = Date.now();
        if (window.__antigravity_last_http_reload_at && (now - window.__antigravity_last_http_reload_at) < 2500) return false;
        window.__antigravity_http_reloading = true;
        try {
            const url = 'http://127.0.0.1:39228/localization.js?v=' + encodeURIComponent(targetVersion || '') + '&cb=' + now;
            const resp = await fetch(url, { cache: 'no-store' });
            if (!resp.ok) return false;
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
                (new Function(code))();
                applied = true;
            } catch (evalErr) {
                if (typeof window.__antigravity_reload_main === 'function') {
                    const ipcRes = await window.__antigravity_reload_main(code);
                    applied = !!(ipcRes && ipcRes.ok);
                }
            }
            return applied;
        } catch (e) {
            return false;
        } finally {
            window.__antigravity_http_reloading = false;
        }
    }

    async function checkUpdateStatus() {
        if (isBusyUpdating) return;
        try {
            const resp = await fetch('http://127.0.0.1:39228/status?ver=' + encodeURIComponent(currentLocalVersion), { cache: 'no-store' });
            if (resp.ok) {
                const data = await resp.json();
                if (data.latestRemoteVersion && compareSemverClient(data.latestRemoteVersion, latestGithubVersion) > 0) {
                    latestGithubVersion = data.latestRemoteVersion;
                    window.__antigravity_remote_version = latestGithubVersion;
                }
                if (typeof data.autoUpdate === 'boolean') {
                    let hasPendingLocalSync = false;
                    try { hasPendingLocalSync = localStorage.getItem('antigravity_auto_update_pending_sync') === '1'; } catch (e) {}
                    if (hasPendingLocalSync) {
                        fetch('http://127.0.0.1:39228/set-auto-update?enabled=' + (autoUpdateEnabled ? '1' : '0'))
                            .then((r) => { if (r.ok) { try { localStorage.removeItem('antigravity_auto_update_pending_sync'); } catch (e) {} } })
                            .catch(() => {});
                    } else if (autoUpdateEnabled !== data.autoUpdate) {
                        autoUpdateEnabled = data.autoUpdate;
                        try { localStorage.setItem('antigravity_auto_update', autoUpdateEnabled ? 'true' : 'false'); } catch (e) {}
                        renderAutoUpdateToggle();
                    }
                }
                if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.syncFromServerStatus === 'function') {
                    window.__agy_toolkit_api.syncFromServerStatus(data);
                }
                if (!serverLangHydrated && Object.prototype.hasOwnProperty.call(data, 'uiLang')) {
                    serverLangHydrated = true;
                    applyHydratedLangIfIdle(data.uiLang, data.preferredLocale);
                }
                isUpdatePending = !!data.asarUnpatched;
                const serverVer = data.version || '';
                const serverHash = data.localizationHash || '';
                const isDiskVersionNewer = serverVer && compareSemverClient(serverVer, currentLocalVersion) > 0;
                const isHashChanged = !!(serverHash && window.__antigravity_loaded_loc_hash && serverHash !== window.__antigravity_loaded_loc_hash);
                if (serverHash && !window.__antigravity_loaded_loc_hash && !isDiskVersionNewer) {
                    window.__antigravity_loaded_loc_hash = serverHash;
                }
                if (isDiskVersionNewer || isHashChanged) {
                    const noticeChangelog = (data.hotUpdateNotice && data.hotUpdateNotice.changelog) ? data.hotUpdateNotice.changelog : '';
                    const reloaded = await pullHttpHotReload(serverVer, serverHash, noticeChangelog);
                    if (reloaded) return;
                }
                if (data.hotUpdateNotice && data.hotUpdateNotice.to && compareSemverClient(data.hotUpdateNotice.to, currentLocalVersion) >= 0) {
                    isHotUpdated = true;
                    currentLocalVersion = data.hotUpdateNotice.to;
                    window.__antigravity_local_version = currentLocalVersion;
                    if (data.hotUpdateNotice.changelog) latestGithubChangelog = data.hotUpdateNotice.changelog;
                }
                renderVersionState();
            }
        } catch (e) {
            renderVersionState();
        }
    }

    async function checkGithubRemoteVersion() {
        try {
            const ghResp = await fetch(`https://raw.githubusercontent.com/${AGY_GITHUB_REPO}/main/version.json?cb=` + Date.now(), { cache: 'no-store' });
            if (ghResp.ok) {
                const ghMeta = await ghResp.json();
                if (ghMeta && ghMeta.version) {
                    if (compareSemverClient(ghMeta.version, currentLocalVersion) >= 0) {
                        latestGithubVersion = ghMeta.version;
                        window.__antigravity_remote_version = latestGithubVersion;
                        if (ghMeta.changelog) {
                            latestGithubChangelog = ghMeta.changelog;
                            window.__antigravity_remote_changelog = latestGithubChangelog;
                        }
                    } else {
                        latestGithubVersion = currentLocalVersion;
                        window.__antigravity_remote_version = latestGithubVersion;
                    }
                    const now = new Date();
                    lastCheckedTimeStr = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                    renderVersionState();
                    return ghMeta;
                }
            }
        } catch (e) {}
        return null;
    }

    async function triggerUpdateCheckAndInstall(forceInstall = false) {
        if (isBusyUpdating) return;
        isBusyUpdating = true;
        setPopupPinned(true);
        switchTab('updates');
        versionBtn.classList.remove('state-ok', 'state-attention');
        versionBtn.classList.add('state-checking');
        popupTitle.innerText = '⏳ ' + tk('updChecking');
        checkInstallBtn.disabled = true;

        try {
            const ghMeta = await checkGithubRemoteVersion();
            const remoteVer = (ghMeta && ghMeta.version) ? ghMeta.version : latestGithubVersion;
            const isNewerOnGh = compareSemverClient(remoteVer, currentLocalVersion) > 0;
            let serverUpdated = false;
            try {
                const url = 'http://127.0.0.1:39228/check-update' + (forceInstall ? '?force=1' : '');
                const resp = await fetch(url);
                if (resp.ok) {
                    const resData = await resp.json();
                    if (resData.status === 'updated') {
                        serverUpdated = true;
                        currentLocalVersion = resData.to || remoteVer;
                        window.__antigravity_local_version = currentLocalVersion;
                        isHotUpdated = true;
                        await pullHttpHotReload(currentLocalVersion, resData.localizationHash || '', resData.changelog || '');
                    } else if (resData.remoteVersion && compareSemverClient(resData.remoteVersion, currentLocalVersion) >= 0) {
                        latestGithubVersion = resData.remoteVersion;
                        window.__antigravity_remote_version = latestGithubVersion;
                    }
                }
            } catch (errServer) {}

            const isNotOlderOnGh = compareSemverClient(remoteVer, currentLocalVersion) >= 0;
            if ((isNewerOnGh || (forceInstall && isNotOlderOnGh)) && !serverUpdated) {
                const scriptResp = await fetch(`https://raw.githubusercontent.com/${AGY_GITHUB_REPO}/main/localization_injected.js?cb=` + Date.now(), { cache: 'no-store' });
                if (scriptResp.ok) {
                    const scriptCode = await scriptResp.text();
                    currentLocalVersion = remoteVer;
                    window.__antigravity_local_version = currentLocalVersion;
                    isHotUpdated = true;
                    setTimeout(() => { try { (0, eval)(scriptCode); } catch (e) {} }, 50);
                }
            }

            const now = new Date();
            lastCheckedTimeStr = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            isBusyUpdating = false;
            checkInstallBtn.disabled = false;
            renderVersionState();
        } catch (err) {
            isBusyUpdating = false;
            checkInstallBtn.disabled = false;
            renderVersionState();
        }
    }

    versionBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeLangDropdown();
        if (wrapper.classList.contains('show-popup')) {
            closePopup();
            return;
        }
        switchTab((hasRemoteUpdate || isUpdatePending) ? 'updates' : 'toolkit');
        setPopupPinned(true);
        checkGithubRemoteVersion();
    });

    checkInstallBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await triggerUpdateCheckAndInstall(true);
    });

    if (autoUpdateRow) {
        autoUpdateRow.addEventListener('click', async (e) => {
            e.stopPropagation();
            autoUpdateEnabled = !autoUpdateEnabled;
            try {
                localStorage.setItem('antigravity_auto_update', autoUpdateEnabled ? 'true' : 'false');
                localStorage.setItem('antigravity_auto_update_pending_sync', '1');
            } catch (err) {}
            renderAutoUpdateToggle();
            renderVersionState();
            try {
                const r = await fetch('http://127.0.0.1:39228/set-auto-update?enabled=' + (autoUpdateEnabled ? '1' : '0'));
                if (r.ok) { try { localStorage.removeItem('antigravity_auto_update_pending_sync'); } catch (err) {} }
            } catch (err) {}
        });
    }

    if (uninstallTriggerBtn && uninstallConfirmBox) {
        uninstallTriggerBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            setPopupPinned(true);
            uninstallTriggerBtn.style.display = 'none';
            uninstallConfirmBox.style.display = 'flex';
        });
    }
    if (uninstallCancelBtn) {
        uninstallCancelBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            resetUninstallConfirmUI();
        });
    }
    if (uninstallConfirmBtn) {
        uninstallConfirmBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const isMacClient = /Mac|iPhone|iPad/i.test((navigator && navigator.platform) || '');
            const cliCmd = isMacClient
                ? `curl -fsSL https://raw.githubusercontent.com/${AGY_GITHUB_REPO}/main/uninstall.sh | bash`
                : `irm https://raw.githubusercontent.com/${AGY_GITHUB_REPO}/main/uninstall.ps1 | iex`;
            if (uninstallConfirmBtn.dataset.cliFallback === '1') {
                try { await navigator.clipboard.writeText(cliCmd); uninstallConfirmBtn.innerText = '✅ Copied!'; } catch (copyErr) {}
                return;
            }
            uninstallConfirmBtn.disabled = true;
            uninstallConfirmBtn.innerText = '⏳ …';
            try {
                const resp = await fetch('http://127.0.0.1:39228/uninstall');
                if (resp.ok) {
                    const data = await resp.json();
                    if (data && data.success) {
                        try {
                            ['antigravity_ui_lang', 'antigravity_lang', 'antigravity_preferred_locale', 'antigravity_auto_update', 'antigravity_auto_update_pending_sync', 'antigravity_toolkit_settings', 'agy_toolkit_settings_pending_sync', 'antigravity_prompt_bookmarks_v1', 'agy_bookmarks_pending_sync'].forEach(k => localStorage.removeItem(k));
                            if (typeof deleteAgyCookie === 'function') {
                                ['agy_toolkit_settings', 'agy_ui_lang', 'agy_pref_locale'].forEach(c => deleteAgyCookie(c));
                            }
                            if (typeof writeAgyNativeStorage === 'function') {
                                writeAgyNativeStorage({
                                    agy_toolkit_settings: null,
                                    agy_ui_lang: null,
                                    agy_pref_locale: null,
                                    agy_bookmarks_v1: null
                                });
                            }
                        } catch (lsErr) {}
                        uninstallConfirmBtn.innerText = '⏳ Restarting…';
                        return;
                    }
                }
            } catch (err) {}
            uninstallConfirmBtn.disabled = false;
            uninstallConfirmBtn.dataset.cliFallback = '1';
            uninstallConfirmBtn.innerText = '📋 Copy command';
        });
    }

    if (restartBtn) {
        restartBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            restartBtn.innerText = '⏳ …';
            restartBtn.disabled = true;
            try { await fetch('http://127.0.0.1:39228/restart'); } catch (err) {}
        });
    }
    if (starBtn) starBtn.addEventListener('click', (e) => { e.stopPropagation(); openExternalUrl(`https://github.com/${AGY_GITHUB_REPO}`); });
    if (supportBtn) supportBtn.addEventListener('click', (e) => { e.stopPropagation(); openExternalUrl(AGY_TRIBUTE_URL); });
    if (feedbackBtn) feedbackBtn.addEventListener('click', (e) => { e.stopPropagation(); openExternalUrl(`https://github.com/${AGY_GITHUB_REPO}/issues/new/choose`); });

    const localStatusInterval = setInterval(checkUpdateStatus, 4000);
    const localRemoteCheckInterval = setInterval(checkGithubRemoteVersion, 45000);

    if (typeof window.__ag_register_disposer === 'function') {
        window.__ag_register_disposer(() => {
            clearInterval(localTopbarInterval);
            clearInterval(localStatusInterval);
            clearInterval(localRemoteCheckInterval);
            try { window.removeEventListener('resize', localResizeHandler); } catch (e) {}
            try { window.removeEventListener('pointerdown', localPointerHandler, true); } catch (e) {}
            try { document.removeEventListener('pointerdown', onOutsidePointerDown, true); } catch (e) {}
            try { document.removeEventListener('keydown', onPopupKeyDown, true); } catch (e) {}
            try { window.removeEventListener('blur', onWindowBlurClosePopup); } catch (e) {}
            if (localTopbarRo) { try { localTopbarRo.disconnect(); } catch (e) {} }
            if (localCornerMo) { try { localCornerMo.disconnect(); } catch (e) {} }
            try { popupBackdrop.remove(); } catch (e) {}
            try { langDropdown.remove(); } catch (e) {}
        });
    }

    // Initial render & activation
    renderLangPillAndMenu();
    renderToolkitControls();
    applyToolkitUiTranslations();
    if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.refreshI18n === 'function') {
        window.__agy_toolkit_api.refreshI18n();
    }
    checkUpdateStatus();
    checkGithubRemoteVersion();
    startTopbarTrackingBurst(450);

    // Boot active language cleanly (including lazy-loading non-RU OS auto-detected locales)
    const bootLang = getSavedLanguage();
    if (bootLang !== 'en') {
        if (bootLang === 'ru') {
            startObserving();
            translateTree(document.body);
        } else {
            ensureLocaleLoaded(bootLang, (code) => {
                if (getSavedLanguage() === code) {
                    restoreOriginalTree();
                    startObserving();
                    translateTree(document.body);
                }
            }).then((loaded) => {
                if (loaded && getSavedLanguage() === bootLang) {
                    startObserving();
                    translateTree(document.body);
                }
            });
        }
        broadcastLanguageToSubframes(bootLang);
    }
}
