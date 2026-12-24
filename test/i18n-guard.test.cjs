const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const LOCALE_FILES = ['de.json', 'es.json', 'fr.json', 'ja.json', 'ko.json', 'pt-BR.json', 'tr.json', 'uk.json', 'zh-CN.json', 'zh-TW.json'];
const REQUIRED_12 = ['en', 'ru', 'uk', 'de', 'es', 'fr', 'pt-BR', 'tr', 'zh-CN', 'zh-TW', 'ja', 'ko'];

test('AGY i18n Guard: every key in evaluated dictUi & dictPlugins exists in all 10 locales/*.json with exact meta.count', () => {
  const dictUiSrc = fs.readFileSync(path.join(ROOT, 'src', 'dict-ui.js'), 'utf8');
  const dictPluginsSrc = fs.readFileSync(path.join(ROOT, 'src', 'dict-plugins.js'), 'utf8');
  const sandbox = {};
  vm.runInNewContext(dictUiSrc + '\n' + dictPluginsSrc + '\nthis.__all = { ...dictUi, ...dictPlugins };', sandbox);
  const ruKeys = Object.keys(sandbox.__all || {});
  assert.ok(ruKeys.length > 9500, `Expected >9500 evaluated Russian dict keys, got ${ruKeys.length}`);

  const i18nCoreSrc = fs.readFileSync(path.join(ROOT, 'src', 'i18n-core.js'), 'utf8');
  const revMatch = i18nCoreSrc.match(/const\s+AGY_LOCALE_CACHE_REV\s*=\s*(\d+)/);
  assert.ok(revMatch, 'AGY_LOCALE_CACHE_REV must exist in src/i18n-core.js');
  const expectedRev = Number(revMatch[1]);

  for (const lf of LOCALE_FILES) {
    const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', lf), 'utf8'));
    const dict = j.dict || {};
    const missing = ruKeys.filter((k) => !(k in dict) || typeof dict[k] !== 'string' || !dict[k].trim());
    assert.deepEqual(missing, [], `${lf} is missing keys from RU dict: ${missing.slice(0, 10).join(', ')}`);
    assert.equal(j.meta?.count, Object.keys(dict).length, `${lf} meta.count (${j.meta?.count}) must match actual dict size (${Object.keys(dict).length})`);
    assert.equal(j.meta?.rev, expectedRev, `${lf} meta.rev (${j.meta?.rev}) must match AGY_LOCALE_CACHE_REV (${expectedRev})`);
  }
});

test('AGY i18n Guard: guide_ui.html & wrapped_ui.html cover 12 languages and toolkit UI / index.js have zero half-measure RU/EN bypasses', () => {
  for (const html of ['guide_ui.html', 'wrapped_ui.html']) {
    const txt = fs.readFileSync(path.join(ROOT, html), 'utf8');
    const missing = REQUIRED_12.filter((l) => !new RegExp(`['"]?${l.replace('-', '\\-')}['"]?\\s*:\\s*\\{`).test(txt));
    assert.deepEqual(missing, [], `${html} missing language dicts: ${missing.join(', ')}`);
  }

  for (const rel of ['src/toolkit-features.js', 'src/topbar-ui.js']) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    if (rel === 'src/toolkit-features.js') {
      // Verify the 12-lang What's New table covers all 12 locales
      const wnStart = src.indexOf('const AGY_WHATS_NEW_I18N = {');
      assert.ok(wnStart >= 0, 'AGY_WHATS_NEW_I18N table must exist');
      const wnEnd = src.indexOf('\n    };', wnStart);
      const wnSlice = src.slice(wnStart, wnEnd + 6);
      for (const lang of REQUIRED_12) {
        const re = new RegExp(`(?:^|\\s)['"]?${lang.replace('-', '\\-')}['"]?\\s*:\\s*\\{`, 'm');
        assert.ok(re.test(wnSlice), `AGY_WHATS_NEW_I18N missing locale ${lang}`);
      }
    }
    const lines = src.split('\n');
    const bad = [];
    let inWhatsNewTable = false;
    lines.forEach((line, i) => {
      const t = line.trim();
      if (t.startsWith('const AGY_WHATS_NEW_I18N = {')) { inWhatsNewTable = true; return; }
      if (inWhatsNewTable) {
        if (line.startsWith('    };')) inWhatsNewTable = false;
        return;
      }
      if (t.startsWith('//') || t.startsWith('*')) return;
      // Forbid binary RU/EN bypasses (allow only built-in RU locale-pack loader branch `bootLang === 'ru'`)
      if (/\b(?:isRuLocale|isRu)\b|\b(?:curLang|lang)\s*===?\s*['"](?:ru|uk)['"]|\bru\s*\?\s*['"`]/.test(t)) {
        bad.push(`[binary-lang] ${rel}:${i + 1} -> ${t.slice(0, 110)}`);
      }
      // Forbid hardcoded Cyrillic string literals in toolkit UI (allow regex matchers & slash-command parser alias)
      const isDomMatcher = /querySelectorAll\(|native:\s*'Русский'|autoWords\s*=/.test(t);
      if (!isDomMatcher) {
        const withoutRegex = t.replace(/\/(?:\\.|[^/\\])+\/[gimsuvy]*/g, '');
        for (const m of withoutRegex.matchAll(/(['"`])([^'"`\\]*(?:\\.[^'"`\\]*)*)\1/g)) {
          if (/[А-Яа-яЁё]/.test(m[2])) {
            bad.push(`[hardcoded-cyrillic] ${rel}:${i + 1} -> ${m[0].slice(0, 80)}`);
          }
        }
      }
    });
    assert.deepEqual(bad, [], `i18n zero-half-measures violations in ${rel}:\n${bad.join('\n')}`);
  }

  // Verify index.js HTTP endpoints do not hardcode RU HTML/locale fallbacks
  const idxSrc = fs.readFileSync(path.join(ROOT, 'index.js'), 'utf8');
  assert.ok(!/<html lang="ru">/.test(idxSrc), 'index.js must not hardcode <html lang="ru">');
  assert.ok(!/toLocaleString\(['"]ru-RU['"]\)/.test(idxSrc), 'index.js must not hardcode toLocaleString("ru-RU")');
  assert.ok(!/body\?\.lang\s*===\s*['"]ru['"]\s*\|\|\s*body\?\.lang\s*===\s*['"]en['"]/.test(idxSrc), 'index.js must accept all 12 VALID_UI_LANGS');
  assert.ok(!/pu\.searchParams\.get\(['"]lang['"]\)\s*\|\|\s*['"]ru['"]/.test(idxSrc), 'index.js must use resolveActiveUiLang() instead of defaulting to "ru"');
});

test('AGY i18n Guard: all 11 lazy locale packs (templates + 71 plugin READMEs) have 100% parity and valid slots', () => {
  const PACK_LANGS = ['ru', 'uk', 'de', 'es', 'fr', 'pt-BR', 'tr', 'zh-CN', 'zh-TW', 'ja', 'ko'];
  const packsDir = path.join(ROOT, 'locales', 'packs');
  const ruPack = JSON.parse(fs.readFileSync(path.join(packsDir, 'pack-ru.json'), 'utf8'));
  const ruTplKeys = (ruPack.templates || []).map((t) => t[0]);
  const ruBlockKeys = Object.keys(ruPack.blocks || {}).sort();
  assert.ok(ruTplKeys.length >= 1000, `Expected >=1000 dynamic templates in pack-ru.json, got ${ruTplKeys.length}`);
  assert.ok(ruBlockKeys.length >= 1500, `Expected >=1500 README/rich blocks in pack-ru.json, got ${ruBlockKeys.length}`);

  const extractPh = (s) => [...String(s).matchAll(/\{(\d+)\}/g)].map((m) => m[0]).sort().join(',');
  const extractCode = (s) => [...String(s).matchAll(/\{\{c(\d+)\}\}/g)].map((m) => m[0]).sort().join(',');
  const extractSlots = (s) => [...String(s).matchAll(/\[\[(\d+):/g)].map((m) => m[1]).sort((a, b) => Number(a) - Number(b)).join(',');

  const i18nCoreSrc = fs.readFileSync(path.join(ROOT, 'src', 'i18n-core.js'), 'utf8');
  const revMatch = i18nCoreSrc.match(/const\s+AGY_LOCALE_CACHE_REV\s*=\s*(\d+)/);
  assert.ok(revMatch, 'AGY_LOCALE_CACHE_REV must exist in src/i18n-core.js');
  const expectedRev = Number(revMatch[1]);

  for (const lang of PACK_LANGS) {
    const pPath = path.join(packsDir, `pack-${lang}.json`);
    assert.ok(fs.existsSync(pPath), `Missing lazy pack: pack-${lang}.json`);
    const pack = JSON.parse(fs.readFileSync(pPath, 'utf8'));
    assert.equal(pack.meta?.lang, lang, `pack-${lang}.json meta.lang mismatch`);
    assert.equal(pack.meta?.rev, expectedRev, `pack-${lang}.json meta.rev (${pack.meta?.rev}) must match AGY_LOCALE_CACHE_REV (${expectedRev})`);
    assert.equal(pack.meta?.templatesCount, pack.templates.length, `pack-${lang}.json templatesCount mismatch`);
    assert.equal(pack.meta?.blocksCount, Object.keys(pack.blocks).length, `pack-${lang}.json blocksCount mismatch`);
    assert.deepEqual(pack.templates.map((t) => t[0]), ruTplKeys, `pack-${lang}.json template keys differ from RU`);
    assert.deepEqual(Object.keys(pack.blocks).sort(), ruBlockKeys, `pack-${lang}.json block keys differ from RU`);

    const expectedPluralForms = (lang === 'ru' || lang === 'uk') ? 3 : (['de', 'es', 'fr', 'pt-BR', 'tr'].includes(lang) ? 2 : 1);
    for (const entry of pack.templates) {
      const [enPat, trPat, countIdx] = entry;
      assert.ok(typeof trPat === 'string' && trPat.trim(), `Empty template in pack-${lang}: ${enPat}`);
      if (typeof countIdx === 'number' && countIdx >= 0) {
        const forms = trPat.split('|');
        assert.equal(forms.length, expectedPluralForms, `Plural form count in pack-${lang} for "${enPat}": got ${forms.length}`);
        for (const f of forms) assert.equal(extractPh(f), extractPh(enPat), `Placeholder mismatch in plural pack-${lang} for "${enPat}"`);
      } else {
        assert.equal(extractPh(trPat), extractPh(enPat), `Placeholder mismatch in pack-${lang} for "${enPat}"`);
      }
    }
    for (const [bk, bv] of Object.entries(pack.blocks)) {
      assert.ok(typeof bv === 'string' && bv.trim(), `Empty block in pack-${lang}: ${bk.slice(0, 60)}`);
      assert.equal(extractPh(bv), extractPh(bk), `Block {n} mismatch in pack-${lang}: ${bk.slice(0, 60)}`);
      assert.equal(extractCode(bv), extractCode(bk), `Block {{cN}} mismatch in pack-${lang}: ${bk.slice(0, 60)}`);
      assert.equal(extractSlots(bv), extractSlots(bk), `Block [[N:...]] mismatch in pack-${lang}: ${bk.slice(0, 60)}`);
    }
  }
});

test('AGY i18n Guard: auto_patcher.cjs 12-language main-process tray & menu module is ASCII-only and switches dynamically across all 12 locales', () => {
  const os = require('node:os');
  const apSrc = fs.readFileSync(path.join(ROOT, 'auto_patcher.cjs'), 'utf8');
  const startFn = apSrc.indexOf('function serializeAsciiJsObject(');
  const endFn = apSrc.indexOf('function contextMenuRuMap(', startFn);
  const startMain = apSrc.indexOf('const NATIVE_MAIN_I18N_12 =');
  const endMain = apSrc.indexOf('function detectUnpackedDirs(', startMain);
  assert.ok(startFn >= 0 && endFn > startFn && startMain >= 0 && endMain > startMain, 'Main i18n helper anchors missing in auto_patcher.cjs');

  const sb = {};
  vm.runInNewContext(
    apSrc.slice(startFn, endFn) + '\n' + apSrc.slice(startMain, endMain) + '\nthis.modSrc = buildMainI18nModuleSource(); this.dict12 = NATIVE_MAIN_I18N_12;',
    sb
  );
  assert.doesNotMatch(sb.modSrc, /[^\x00-\x7f]/, 'Generated __ag_main_i18n.js must be pure ASCII (\\uXXXX)');
  const enKeys = Object.keys(sb.dict12.en).sort();
  assert.ok(enKeys.length >= 30, `Expected >=30 native main keys, got ${enKeys.length}`);
  for (const lang of REQUIRED_12) {
    assert.ok(sb.dict12[lang], `Missing ${lang} in NATIVE_MAIN_I18N_12`);
    assert.deepEqual(Object.keys(sb.dict12[lang]).sort(), enKeys, `Key parity mismatch in NATIVE_MAIN_I18N_12[${lang}]`);
  }

  // Evaluate generated module against a temporary app_storage.json
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-main-i18n-'));
  const storagePath = path.join(tmpDir, 'app_storage.json');
  try {
    const mod = { exports: {} };
    const fn = new Function('require', 'module', 'exports', 'process', sb.modSrc);
    fn((id) => (id === 'electron' ? { app: null } : require(id)), mod, mod.exports, process);
    const api = mod.exports;

    const setLang = (lang) => {
      fs.writeFileSync(storagePath, JSON.stringify({ agy_ui_lang: lang }), 'utf8');
      api._resetCacheForTest(storagePath);
    };

    setLang('en');
    assert.equal(api.getLang(), 'en');
    assert.equal(api.t('stop_all_agents'), 'Stop all desktop agents');
    assert.equal(api.t('toggle_devtools'), 'Toggle Developer Tools');
    assert.equal(api.t('agent_needs_confirmation'), 'An agent needs your confirmation');
    assert.equal(api.t('agent_needs_permission'), 'An agent needs your permission');
    assert.equal(api.t('needs_confirmation'), 'Needs confirmation');
    assert.equal(api.t('clipboard_access'), 'Clipboard access');
    assert.equal(api.t('clipboard_read_msg', 'https://example.com'), 'https://example.com wants to read your clipboard.');
    assert.equal(api.agentsRunning(0), 'No agents running');
    assert.equal(api.agentsRunning(1), '1 agent running');
    assert.equal(api.agentsRunning(3), '3 agents running');

    setLang('ru');
    assert.equal(api.t('review_in_hub'), 'Открыть в Hub');
    assert.equal(api.t('toggle_devtools'), 'Инструменты разработчика');
    assert.equal(api.t('agent_needs_confirmation'), 'Агенту требуется ваше подтверждение');
    assert.equal(api.t('agent_needs_permission'), 'Агенту требуется ваше разрешение');
    assert.equal(api.t('needs_confirmation'), 'Требуется подтверждение');
    assert.equal(api.t('youre_in_control'), 'Управление у вас');
    assert.equal(api.t('clipboard_access'), 'Доступ к буферу обмена');
    assert.equal(api.t('clipboard_read_msg', 'https://example.com'), 'Сайт https://example.com запрашивает чтение буфера обмена.');
    assert.equal(api.agentsRunning(1), '1 активный агент');
    assert.equal(api.agentsRunning(2), '2 активных агента');
    assert.equal(api.agentsRunning(5), '5 активных агентов');

    setLang('uk');
    assert.equal(api.agentsRunning(2), '2 активні агенти');
    assert.equal(api.agentsRunning(5), '5 активних агентів');

    setLang('de');
    assert.equal(api.t('new_window'), 'Neues Fenster');
    assert.equal(api.t('toggle_devtools'), 'Entwicklertools umschalten');
    assert.equal(api.t('clipboard_access'), 'Zugriff auf Zwischenablage');
    assert.equal(api.t('open_app', 'Antigravity'), 'Antigravity öffnen');
    assert.equal(api.agentsRunning(2), '2 Agents aktiv');

    setLang('ja');
    assert.match(api.t('stop_all_agents'), /デスクトップ/);
    assert.match(api.t('toggle_devtools'), /デベロッパー/);
    assert.match(api.agentsRunning(3), /3/);

    setLang('zh-TW');
    assert.match(api.t('agent'), /代理程式/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
