const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Importing the patcher would launch it. Run just its two string transforms
// on in-memory fixtures, without process, filesystem or application access.
const source = fs.readFileSync(path.join(__dirname, '..', 'auto_patcher.cjs'), 'utf8');
function section(start, end) {
    const from = source.indexOf(start);
    const to = source.indexOf(end, from);
    assert.ok(from >= 0 && to > from, start);
    return source.slice(from, to);
}
const transform = new vm.Script([
    section('const CONTEXT_MENU_RU_ASCII =', 'function isAntigravityRunning('),
    section('const ctxMapCode =', 'const localizationBuf ='),
    section('const ipcMapCode =', 'ipcContent = ipcContent.replace(/showErrorBox'),
    '({preloadContent, ipcContent})',
].join('\n'));
const clean = {
    preloadContent: "({showContextMenu: (items) => electron_1.ipcRenderer.invoke('window:show-context-menu', items),})",
    ipcContent: `function buildContextMenuTemplate(items, onSelect) {
        return items.map(item => ({
            label: item.label ?? '',
            submenu: item.submenu && buildContextMenuTemplate(item.submenu, onSelect),
        }));
    }`,
};
function patch(input = clean, decoder = TextDecoder) {
    const { preloadContent, ipcContent } = transform.runInNewContext({ ...input, Buffer, TextDecoder: decoder });
    return { preloadContent, ipcContent };
}
function load({ preloadContent, ipcContent } = patch(), lang = 'ru') {
    const ipc = vm.runInNewContext(ipcContent + '\nbuildContextMenuTemplate');
    const api = vm.runInNewContext(preloadContent, {
        window: { __antigravity_get_lang: () => lang, __antigravity_translate_string: s => 'tr-' + s },
        electron_1: { ipcRenderer: { invoke(channel, items) {
            assert.equal(channel, 'window:show-context-menu');
            return items;
        } } },
    });
    return { preload: api.showContextMenu, ipc };
}
const english = ['Cut', 'Copy', 'Paste', 'Select All'];
const russian = ['Вырезать', 'Копировать', 'Вставить', 'Выделить всё'];
const labels = items => Array.from(items, item => item.label);
const menu = names => names.map(label => ({ label }));
const damaged = (label, encoding) => new TextDecoder(encoding).decode(Buffer.from(label));

test('preload and IPC each repair exact Windows edit labels already corrupted upstream', () => {
    const { preload, ipc } = load();
    for (const encoding of ['windows-1251', 'windows-1252', 'latin1']) {
        const broken = russian.map(label => encoding === 'latin1'
            ? Buffer.from(label).toString('latin1') : damaged(label, encoding));
        if (encoding === 'windows-1251') assert.equal(broken[0], 'Р’С‹СЂРµР·Р°С‚СЊ');
        const original = [{ label: broken[0], submenu: menu(broken) }];
        for (const result of [preload(original), ipc(original), ipc(preload(original))]) {
            assert.equal(result[0].label, russian[0]);
            assert.deepEqual(labels(result[0].submenu), russian);
        }
        assert.deepEqual(labels(original[0].submenu), broken);
        assert.equal(ipc([{ label: 'custom ' + broken[0] }])[0].label, 'custom ' + broken[0]);
    }
});

test('updating an old literal map replaces both blocks once and emits ASCII-only JS', () => {
    const bad = damaged('Вырезать', 'windows-1251');
    const old = {
        preloadContent: `({showContextMenu: (items) => {
            // ANTIGRAVITY PRELOAD CONTEXT MENU TRANSLATE
            const ctxMap = { cut: '${bad}' };
            const mapItems = arr => arr.map(i => ({ label: ctxMap[i.label.toLowerCase()] }));
            return electron_1.ipcRenderer.invoke('window:show-context-menu', mapItems(items));
        },})`,
        ipcContent: `// ANTIGRAVITY CONTEXT MENU LOCALIZATION PATCH
        const CONTEXT_MENU_RU_MAP = { cut: '${bad}' };
        function translateContextMenuLabel(lbl) { return CONTEXT_MENU_RU_MAP[lbl] || lbl; }
        ${clean.ipcContent.replace('label: item.label', 'label: translateContextMenuLabel(item.label)')}`,
    };
    const upgraded = patch(old);
    assert.deepEqual(upgraded, patch());
    assert.deepEqual(patch(upgraded), upgraded);
    for (const code of Object.values(upgraded)) assert.doesNotMatch(code, /[^\x00-\x7f]/);
    const { preload, ipc } = load(upgraded);
    assert.deepEqual(labels(ipc(preload(menu(english)))), russian);
    assert.deepEqual(labels(ipc(load(old).preload(menu(['Cut'])))), ['Вырезать']);
});

test('non-Russian choices and explicitly exempt items skip the Russian fallback', () => {
    for (const lang of ['en', 'fr']) {
        const { preload, ipc } = load(patch(), lang);
        assert.deepEqual(labels(ipc(preload(menu(english)))), english.map(s => lang === 'en' ? s : 'tr-' + s));
        const bad = damaged('Копировать', 'windows-1251');
        assert.equal(ipc([{ label: bad, __agNoRuFallback: true }])[0].label, bad);
    }
});

test('Features #7: without ICU, recover CP1251 labels and retain accelerators in the native chat menu', () => {
    class UnsupportedDecoder { constructor() { throw Error('unsupported encoding'); } }
    const { preload, ipc } = load(patch(clean, UnsupportedDecoder));
    const bad = russian.map(s => '&' + damaged(s, 'windows-1251') + '\tCtrl+Key');
    const good = russian.map(s => '&' + s + '\tCtrl+Key');
    assert.deepEqual(labels(preload(menu(bad))), good);
    assert.deepEqual(labels(ipc(menu(bad))), good);
    assert.deepEqual(labels(ipc(preload(menu(bad)))), good);
    assert.deepEqual(labels(ipc(menu(['constructor', '__proto__']))), ['constructor', '__proto__']);
    assert.deepEqual(labels(ipc(preload([{ label: bad[0], __agNoRuFallback: true }]))), [bad[0]]);
});

test('Electron main-process i18n module honors native AntiGravity 2.43+ agy.locale', () => {
    const os = require('node:os');
    const helperFrom = source.indexOf('function serializeAsciiJsObject(');
    const helperTo = source.indexOf('\nfunction ', helperFrom + 10);
    const mainFrom = source.indexOf('const NATIVE_MAIN_I18N_12 =');
    const mainTo = source.indexOf('function buildMainI18nModuleSource(', mainFrom);
    const fnEnd = source.indexOf('\nfunction ', mainTo + 10);
    assert.ok(helperFrom >= 0 && mainFrom >= 0 && mainTo > mainFrom && fnEnd > mainTo);
    const genCode = vm.runInNewContext([
        source.slice(helperFrom, helperTo),
        source.slice(mainFrom, fnEnd),
        'buildMainI18nModuleSource()',
    ].join('\n'), {});
    const mod = { exports: {} };
    vm.runInNewContext(genCode, { require, module: mod, exports: mod.exports, process, console });
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-main-i18n-'));
    const sp = path.join(tmpDir, 'app_storage.json');
    try {
        fs.writeFileSync(sp, JSON.stringify({ 'agy.locale': 'ru', agy_ui_lang: 'en' }));
        mod.exports._resetCacheForTest(sp);
        assert.equal(mod.exports.getLang(), 'ru');

        fs.writeFileSync(sp, JSON.stringify({ 'agy.locale': 'es-419', agy_ui_lang: 'ru' }));
        mod.exports._resetCacheForTest(sp);
        assert.equal(mod.exports.getLang(), 'es');

        fs.writeFileSync(sp, JSON.stringify({ 'agy.locale': 'pl', agy_ui_lang: 'ru' }));
        mod.exports._resetCacheForTest(sp);
        assert.equal(mod.exports.getLang(), 'en');
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
});
