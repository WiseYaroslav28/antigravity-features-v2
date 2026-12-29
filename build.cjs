#!/usr/bin/env node
'use strict';

/**
 * Zero-dependency modular builder for localization_injected.js.
 * Assembles src/*.js into the single backwards-compatible localization_injected.js
 * bundle and validates syntax via V8 vm.Script before writing.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const SRC_DIR = path.join(ROOT, 'src');
const OUT_FILE = path.join(ROOT, 'localization_injected.js');

// This snapshot also boots offline. The local server substitutes the active
// CrossMem installation's compatible panel without rebuilding Features.
const PANEL_ROOT = path.resolve(ROOT, '..', 'crossmem', 'src');
function sharedCrossmemUi() {
    const renderer = path.join(PANEL_ROOT, 'ui_bundle.cjs');
    if (!process.argv.includes('--offline') && fs.existsSync(renderer)) {
        const shared = require(renderer);
        if (shared.api !== 1 || shared.capabilities?.bookmarks !== 1 || shared.capabilities?.desktop !== 1) throw Error('CrossMem with the shared bookmark panel is required');
        return shared.agyPanel().code;
    }
    const old = fs.existsSync(OUT_FILE) ? fs.readFileSync(OUT_FILE, 'utf8').replace(/\r\n/g, '\n') : '';
    const from = '// ===== [CrossMem shared UI start v1] =====';
    const to = '// ===== [CrossMem shared UI end v1] =====';
    const begin = old.indexOf(from), end = old.indexOf(to);
    if (begin < 0 || end <= begin || begin !== old.lastIndexOf(from) || end !== old.lastIndexOf(to)) throw Error('Place the CrossMem checkout next to this repository before building.');
    console.warn('[build.cjs] Preserving the compatible offline panel.');
    const snapshot = old.slice(begin, end + to.length);
    if (!['createCrossmemBookmarks','createCrossmemBookmarkStore','createCrossmemBookmarkMirror','createButtons','contextAlert','quotaPanel'].every(fn => snapshot.includes('function ' + fn + '('))) throw Error('Rebuild the bookmark panel with a compatible CrossMem checkout');
    if (!['data-pm-coverage', 'data-pm-compare', 'refreshCompactAction'].every(key => snapshot.includes(key))) {
        throw Error('Rebuild the shared memory panel from CrossMem before packaging offline.');
    }
    if (process.argv.includes('--check') && fs.existsSync(renderer) &&
        require(renderer).agyPanel().code.replace(/\r\n/g, '\n').trim() !== snapshot.trim()) {
        throw Error('Shared panel differs from the paired CrossMem checkout. Run node build.cjs.');
    }
    return snapshot;
}

const MODULES = [
    'i18n-core.js',
    'helpers.js',
    'dict-ui.js',
    'dict-plugins.js',
    'step-engine.js',
    'regex-rules.js',
    'dom-engine.js',
    'toolkit-features.js',
    'topbar-ui.js',
    'terminal-boot.js'
];

const parts = [];
parts.push('// AntiGravity Features (Toolkit) v3.0 (auto-assembled by build.cjs from src/*.js)');
parts.push('// Do not edit this bundle directly — edit files in src/ and run: node build.cjs');
parts.push('');
parts.push('(() => {');
parts.push(`
// Main-World Bridge v3:
// 1) WCV Portal Overlay Bridge (lowers AntiGravity's native Built-in Browser WebContentsView below Hub UI)
// 2) Native Storage Bridge (exposes window.nativeStorage.getItems / updateItems to isolated preload world on macOS & Windows)
if (typeof window !== 'undefined' && typeof document !== 'undefined' &&
    window.self === window.top &&
    document.documentElement && document.documentElement.dataset.agyMainBridgeOnly === '1') {
    delete document.documentElement.dataset.agyMainBridgeOnly;
    if (window.electronNative && window.electronNative.wcvBrowser &&
        typeof window.electronNative.wcvBrowser.setPortalOverlayOpen === 'function') {
        const isAnyAgyPopupOpenInDom = () => {
            const ld = document.getElementById('agy-lang-dropdown');
            const cp = document.getElementById('agy-ctx-popover');
            const bp = document.getElementById('agy-bm-popover');
            const ct = document.getElementById('agy-ctx-alert-toast');
            const st = document.getElementById('agy-star-toast');
            const wlt = document.getElementById('agy-welcome-toast');
            const wn = document.getElementById('agy-wn-toast');
            const bi = document.querySelector('[data-cm-bm-surface]:not([hidden])');
            const qp = document.getElementById('agy-quota-popover');
            const tb = document.getElementById('agy-tour-backdrop');
            return !!(
                document.querySelector('#agy-crossmem-panel:not([hidden])') ||
                (ld && ld.classList.contains('open')) ||
                (cp && cp.classList.contains('open')) ||
                (bp && bp.classList.contains('open')) ||
                (ct && ct.classList.contains('visible')) ||
                (st && st.classList.contains('visible')) ||
                (wlt && wlt.classList.contains('visible')) ||
                (wn && wn.classList.contains('visible')) ||
                !!bi ||
                (qp && qp.classList.contains('open')) ||
                (tb && tb.classList.contains('open'))
            );
        };
        if (!window.__agy_main_portal_bridge_v2) {
            window.__agy_main_portal_bridge_v2 = true;
            let lastReassertTs = 0;
            let reassertBurst = 0;
            const applyPortalFromDom = () => {
                try {
                    const wantOpen = document.documentElement.dataset.agyPortalOpen === '1' && isAnyAgyPopupOpenInDom();
                    if (!wantOpen) document.documentElement.dataset.agyPortalOpen = '0';
                    const res = window.electronNative.wcvBrowser.setPortalOverlayOpen(wantOpen);
                    if (res && typeof res.catch === 'function') res.catch(() => {});
                } catch (e) {}
            };
            document.addEventListener('agy-portal-overlay-sync-v2', applyPortalFromDom);
            if (typeof window.electronNative.wcvBrowser.onZOrderChanged === 'function') {
                try {
                    window.electronNative.wcvBrowser.onZOrderChanged((st) => {
                        if (document.documentElement.dataset.agyPortalOpen === '1' && isAnyAgyPopupOpenInDom() && st && st.zOrder === 1) {
                            const now = Date.now();
                            if (now - lastReassertTs > 1000) {
                                lastReassertTs = now;
                                reassertBurst = 0;
                            }
                            if (++reassertBurst <= 6) {
                                applyPortalFromDom();
                            }
                        }
                    });
                } catch (e) {}
            }
        }
        try {
            const wantNow = document.documentElement.dataset.agyPortalOpen === '1' && isAnyAgyPopupOpenInDom();
            if (!wantNow) document.documentElement.dataset.agyPortalOpen = '0';
            const res = window.electronNative.wcvBrowser.setPortalOverlayOpen(wantNow);
            if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch (e) {}
    }
    if (window.nativeStorage &&
        typeof window.nativeStorage.getItems === 'function' &&
        typeof window.nativeStorage.updateItems === 'function') {
        const AGY_NATIVE_KEYS = ['agy_toolkit_settings', 'agy_ui_lang', 'agy_pref_locale', 'agy.locale', 'agy_native_i18n_capsule_migrated_v1', 'agy_bookmarks_v1', 'agy_auto_update', 'agy_update_channel'];
        const publishNativeI18nState = () => {
            try {
                const hasNative = !!(window.chrome && window.chrome.i18n && typeof window.chrome.i18n.getUILanguage === 'function');
                if (hasNative) document.documentElement.dataset.agyHasNativeI18n = '1';
                const uiLang = hasNative ? String(window.chrome.i18n.getUILanguage() || '').trim() : '';
                if (uiLang && document.documentElement.dataset.agyNativeUiLang !== uiLang) {
                    document.documentElement.dataset.agyNativeUiLang = uiLang;
                    document.dispatchEvent(new Event('agy-native-i18n-sync-v1'));
                }
            } catch (e) {}
        };
        const publishNativeSnapshot = () => {
            try {
                const p = window.nativeStorage.getItems();
                if (p && typeof p.then === 'function') {
                    p.then((items) => {
                        if (!items || typeof items !== 'object') return;
                        const subset = {};
                        for (let i = 0; i < AGY_NATIVE_KEYS.length; i++) {
                            const k = AGY_NATIVE_KEYS[i];
                            if (Object.prototype.hasOwnProperty.call(items, k) && items[k] != null) {
                                subset[k] = items[k];
                            }
                        }
                        document.documentElement.dataset.agyNativeStorageData = JSON.stringify(subset);
                        document.dispatchEvent(new Event('agy-native-storage-loaded-v3'));
                        publishNativeI18nState();
                    }).catch(() => {});
                }
            } catch (e) {}
        };
        if (!window.__agy_main_storage_bridge_v3) {
            window.__agy_main_storage_bridge_v3 = true;
            document.addEventListener('agy-native-storage-write-v3', () => {
                try {
                    const raw = document.documentElement.dataset.agyNativeStorageWrite;
                    if (!raw) return;
                    delete document.documentElement.dataset.agyNativeStorageWrite;
                    const changes = JSON.parse(raw);
                    if (changes && typeof changes === 'object') {
                        const res = window.nativeStorage.updateItems(changes);
                        if (res && typeof res.catch === 'function') res.catch(() => {});
                    }
                } catch (e) {}
            });
            document.addEventListener('agy-native-storage-read-v3', publishNativeSnapshot);
            if (typeof window.nativeStorage.onDidChange === 'function') {
                try {
                    window.nativeStorage.onDidChange(() => {
                        publishNativeSnapshot();
                        setTimeout(publishNativeI18nState, 25);
                    });
                } catch (e) {}
            }
            if (typeof MutationObserver !== 'undefined' && document.documentElement) {
                try {
                    new MutationObserver(() => publishNativeI18nState()).observe(document.documentElement, {
                        attributes: true,
                        attributeFilter: ['lang']
                    });
                } catch (e) {}
            }
        }
        publishNativeSnapshot();
        publishNativeI18nState();
    }
    if (typeof window.__AGY_RUNTIME_PORTS__ === 'object' && window.__AGY_RUNTIME_PORTS__ && document.documentElement) {
        try { document.documentElement.dataset.agyRuntimePorts = JSON.stringify(window.__AGY_RUNTIME_PORTS__); } catch (e) {}
    } else if (document.documentElement && document.documentElement.dataset.agyRuntimePorts) {
        try { window.__AGY_RUNTIME_PORTS__ = JSON.parse(document.documentElement.dataset.agyRuntimePorts); } catch (e) {}
    }
    document.documentElement.dataset.agyMainBridgeVer = '3';
    return;
}
`.trim());

let buildChangelog = '';
let buildVersion = '';
try {
    const verMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
    if (verMeta && typeof verMeta.changelog === 'string') buildChangelog = verMeta.changelog;
    if (verMeta && typeof verMeta.version === 'string') buildVersion = verMeta.version;
    // Permanent release guardrail: verify index.js BACKEND_API_VERSION >= version.json backendApiVersion
    // and package.json version matches version.json version (prevents silent auto-update aborts!)
    const pkgMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    if (pkgMeta?.version && verMeta?.version && pkgMeta.version !== verMeta.version) {
        throw new Error(`Version mismatch: package.json (${pkgMeta.version}) !== version.json (${verMeta.version})`);
    }
    // Cultural version policy guard: never release versions containing unlucky segments (4, 13, 17, 666)
    const assertLuckyVersion = (label, vStr) => {
        const nums = String(vStr || '').replace(/^v/i, '').match(/\d+/g) || [];
        for (const n of nums) {
            if (n.includes('4') || n === '13' || n === '17' || n === '666') {
                throw new Error(`Forbidden unlucky version number in ${label}="${vStr}" (segment "${n}" — skip 4, 13, 17, 666!)`);
            }
        }
    };
    if (verMeta?.version) assertLuckyVersion('version.json.version', verMeta.version);
    if (verMeta?.crossmemVersion) assertLuckyVersion('version.json.crossmemVersion', verMeta.crossmemVersion);
    const idxSrc = fs.readFileSync(path.join(ROOT, 'index.js'), 'utf8');
    const apiMatch = idxSrc.match(/const\s+BACKEND_API_VERSION\s*=\s*(\d+)/);
    const idxApiVer = apiMatch ? parseInt(apiMatch[1], 10) : 0;
    const expectedApiVer = Number.isInteger(verMeta?.backendApiVersion) ? verMeta.backendApiVersion : 0;
    if (expectedApiVer > 0 && idxApiVer < expectedApiVer) {
        throw new Error(`BACKEND_API_VERSION mismatch: index.js has ${idxApiVer}, but version.json requires >= ${expectedApiVer}`);
    }
} catch (e) {
    if (/mismatch|forbidden unlucky version/i.test(String(e?.message || ''))) throw e;
}
parts.push(`\nconst AGY_BUILD_VERSION = ${JSON.stringify(buildVersion)};`);
parts.push(`const AGY_DEFAULT_CHANGELOG = ${JSON.stringify(buildChangelog)};`);

for (const mod of MODULES) {
    const modPath = path.join(SRC_DIR, mod);
    if (!fs.existsSync(modPath)) {
        throw new Error(`Missing source module: src/${mod}`);
    }
    const content = fs.readFileSync(modPath, 'utf8').replace(/\r\n/g, '\n').trim();
    parts.push(`\n// ===== [MODULE: src/${mod}] =====`);
    parts.push(content);
    if (mod === 'dom-engine.js') parts.push(sharedCrossmemUi());
    if (mod === 'dict-plugins.js') {
        parts.push('\nconst translationDictionary = Object.assign({}, dictUi, dictPlugins);');
    }
}

parts.push('\n})();\n');

const eol = process.platform === 'win32' ? '\r\n' : '\n';
const bundle = parts.join('\n').replace(/\n/g, eol);

// Validate syntax in memory before touching localization_injected.js
new vm.Script(bundle, { filename: 'localization_injected.js' });

if (process.argv.includes('--check')) {
    const existing = fs.readFileSync(OUT_FILE, 'utf8');
    if (existing.replace(/\r\n/g, '\n') !== parts.join('\n')) {
        throw Error('Stale AntiGravity bundle. Rebuild with node build.cjs');
    }
} else {
    fs.writeFileSync(OUT_FILE, bundle, 'utf8');
}

const sizeKb = (Buffer.byteLength(bundle, 'utf8') / 1024).toFixed(1);
const lineCount = bundle.split(/\r?\n/).length;
console.log(`[build.cjs] Assembled ${MODULES.length} modules -> localization_injected.js (${lineCount} lines, ${sizeKb} KB) [syntax OK]`);
