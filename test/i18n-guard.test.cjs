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

  for (const lf of LOCALE_FILES) {
    const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', lf), 'utf8'));
    const dict = j.dict || {};
    const missing = ruKeys.filter((k) => !(k in dict) || typeof dict[k] !== 'string' || !dict[k].trim());
    assert.deepEqual(missing, [], `${lf} is missing keys from RU dict: ${missing.slice(0, 10).join(', ')}`);
    assert.equal(j.meta?.count, Object.keys(dict).length, `${lf} meta.count (${j.meta?.count}) must match actual dict size (${Object.keys(dict).length})`);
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
