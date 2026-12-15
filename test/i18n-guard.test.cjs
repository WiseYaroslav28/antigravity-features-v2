const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..');
const LOCALE_FILES = ['de.json', 'es.json', 'fr.json', 'ja.json', 'ko.json', 'pt-BR.json', 'tr.json', 'uk.json', 'zh-CN.json', 'zh-TW.json'];
const REQUIRED_12 = ['en', 'ru', 'uk', 'de', 'es', 'fr', 'pt-BR', 'tr', 'zh-CN', 'zh-TW', 'ja', 'ko'];

test('AGY i18n Guard: every key in Russian dict-ui.js & dict-plugins.js exists in all 10 locales/*.json', () => {
  const ruKeys = new Set();
  for (const rel of ['src/dict-ui.js', 'src/dict-plugins.js']) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const m of src.matchAll(/^\s*"((?:[^"\\]|\\.)+)"\s*:\s*"((?:[^"\\]|\\.)+)"/gm)) {
      ruKeys.add(JSON.parse('"' + m[1] + '"'));
    }
  }
  assert.ok(ruKeys.size > 9000, `Expected >9000 Russian dict keys, got ${ruKeys.size}`);

  for (const lf of LOCALE_FILES) {
    const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', lf), 'utf8'));
    const dict = j.dict || {};
    const missing = [...ruKeys].filter((k) => !(k in dict) || !String(dict[k] || '').trim());
    assert.deepEqual(missing, [], `${lf} is missing keys from RU dict: ${missing.slice(0, 10).join(', ')}`);
  }
});

test('AGY i18n Guard: guide_ui.html & wrapped_ui.html support all 12 languages and toolkit UI has no bare RU/EN bypasses', () => {
  for (const html of ['guide_ui.html', 'wrapped_ui.html']) {
    const txt = fs.readFileSync(path.join(ROOT, html), 'utf8');
    const missing = REQUIRED_12.filter((l) => !new RegExp(`['"]?${l.replace('-', '\\-')}['"]?\\s*:\\s*\\{`).test(txt));
    assert.deepEqual(missing, [], `${html} missing language dicts: ${missing.join(', ')}`);
  }

  for (const rel of ['src/toolkit-features.js', 'src/topbar-ui.js']) {
    const lines = fs.readFileSync(path.join(ROOT, rel), 'utf8').split('\n');
    const bad = [];
    lines.forEach((line, i) => {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('*')) return;
      // Allow `shared.xxx || (ru ? ...)` defensive fallback; forbid bare `ru ? 'Кириллица' : 'English'`
      if (/\bru\s*\?\s*['"`][^'"`]*[А-Яа-яЁё]/.test(t) && !/shared\.\w+\s*\|\|/.test(t)) {
        bad.push(`${rel}:${i + 1} -> ${t.slice(0, 110)}`);
      }
    });
    assert.deepEqual(bad, [], `Bare RU/EN UI strings bypassing 12-lang dictionary in ${rel}:\n${bad.join('\n')}`);
  }
});
