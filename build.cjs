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
// Main-World WCV Portal Overlay Bridge (allows hot-reloaded preload builds to lower
// AntiGravity's native built-in Browser WebContentsView below Hub UI without restart).
if (typeof window !== 'undefined' && typeof document !== 'undefined' &&
    window.self === window.top &&
    document.documentElement && document.documentElement.dataset.agyMainBridgeOnly === '1') {
    delete document.documentElement.dataset.agyMainBridgeOnly;
    if (window.electronNative && window.electronNative.wcvBrowser &&
        typeof window.electronNative.wcvBrowser.setPortalOverlayOpen === 'function') {
        if (!window.__agy_main_portal_bridge_v1) {
            window.__agy_main_portal_bridge_v1 = true;
            let lastReassertTs = 0;
            let reassertBurst = 0;
            const applyPortalFromDom = () => {
                try {
                    const wantOpen = document.documentElement.dataset.agyPortalOpen === '1';
                    const res = window.electronNative.wcvBrowser.setPortalOverlayOpen(wantOpen);
                    if (res && typeof res.catch === 'function') res.catch(() => {});
                } catch (e) {}
            };
            document.addEventListener('agy-portal-overlay-sync', applyPortalFromDom);
            if (typeof window.electronNative.wcvBrowser.onZOrderChanged === 'function') {
                try {
                    window.electronNative.wcvBrowser.onZOrderChanged((st) => {
                        if (document.documentElement.dataset.agyPortalOpen === '1' && st && st.zOrder === 1) {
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
        document.documentElement.dataset.agyMainBridgeVer = '1';
        if (document.documentElement.dataset.agyPortalOpen === '1') {
            try {
                const res = window.electronNative.wcvBrowser.setPortalOverlayOpen(true);
                if (res && typeof res.catch === 'function') res.catch(() => {});
            } catch (e) {}
        }
    }
    return;
}
`.trim());

for (const mod of MODULES) {
    const modPath = path.join(SRC_DIR, mod);
    if (!fs.existsSync(modPath)) {
        throw new Error(`Missing source module: src/${mod}`);
    }
    const content = fs.readFileSync(modPath, 'utf8').replace(/\r\n/g, '\n').trim();
    parts.push(`\n// ===== [MODULE: src/${mod}] =====`);
    parts.push(content);
    if (mod === 'dict-plugins.js') {
        parts.push('\nconst translationDictionary = Object.assign({}, dictUi, dictPlugins);');
    }
}

parts.push('\n})();\n');

const eol = process.platform === 'win32' ? '\r\n' : '\n';
const bundle = parts.join('\n').replace(/\n/g, eol);

// Validate syntax in memory before touching localization_injected.js
new vm.Script(bundle, { filename: 'localization_injected.js' });

fs.writeFileSync(OUT_FILE, bundle, 'utf8');

const sizeKb = (Buffer.byteLength(bundle, 'utf8') / 1024).toFixed(1);
const lineCount = bundle.split(/\r?\n/).length;
console.log(`[build.cjs] Assembled ${MODULES.length} modules -> localization_injected.js (${lineCount} lines, ${sizeKb} KB) [syntax OK]`);
