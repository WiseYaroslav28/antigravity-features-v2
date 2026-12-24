const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..');

test('Packs & Blocks: live Chromium verifies Google Health Developer card+README, modal detection, plurals, rich UI links, anti-Frankenstein guard, and lossless restore', {
    skip: !process.env.CROSSMEM_TEST_CHROMIUM,
}, async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-packs-test-'));
    const htmlPath = path.join(tmpDir, 'fixture.html');
    const bundleUrl = pathToFileURL(path.join(ROOT, 'localization_injected.js')).href;
    const ruPack = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', 'packs', 'pack-ru.json'), 'utf8'));
    const dePack = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', 'packs', 'pack-de.json'), 'utf8'));
    const jaPack = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', 'packs', 'pack-ja.json'), 'utf8'));

    const html = `<!doctype html><html><head><meta charset="utf-8"></head><body>
    <div id="modal-host" data-testid="plugin-detail-modal">
      <p id="gh-desc">Search and retrieve Google Health API documentation and Android Health Connect guides via the Health Developer MCP server.</p>
      <div id="plugin-detail-tabpanel" role="tabpanel">
        <section aria-label="Overview" class="markdown-body">
          <p id="gh-readme-p1">Equip your coding agent with direct access to official <a id="gh-link-1" href="https://developers.google.com/health">Google Health API</a> documentation and <a id="gh-link-2" href="https://developer.android.com/health-and-fitness/health-connect">Android Health Connect</a> guides through the remote Google Health Developer Model Context Protocol (MCP) server (<code id="gh-code-1">https://healthdevelopers.googleapis.com/mcp</code>).</p>
          <p id="future-unknown-p">Connect <a href="https://example.com">Settings</a> and <strong>Search</strong> with <code>my-future-plugin</code> to automate completely novel workflows across unknown future servers.</p>
          <p id="future-add-prose">Add a new helper function to validate user sessions across multiple tabs.</p>
        </section>
      </div>
    </div>
    <div id="ui-controls">
      <p id="rich-ui-1">Add <a id="ai-studio-link" href="https://aistudio.google.com">your Google AI Studio key</a> to use Gemini models at API pricing for chats on this computer.</p>
      <span id="tpl-plural-1">1 tool enabled</span>
      <span id="tpl-plural-2">2 tools enabled</span>
      <span id="tpl-plural-5">5 tools enabled</span>
      <span id="tpl-plain">Failed to create workspace: disk full</span>
      <span id="tpl-mcp-err">3 MCP servers failed to start</span>
      <span id="ellipsis-ru">Working…</span>
      <span id="agy242-voice">Configure voice mode and speech dictation preferences.</span>
      <span id="agy242-remote">2 remote devices connected to this computer.</span>
      <span id="agy242-cua">Using computer · Thinking (5s)…</span>
      <span id="agy242-sites">No sites match “example.com”.</span>
      <p id="agy242-snap">Select the latest snapshot from the <strong id="snap-b">quick pick</strong>.</p>
      <span id="agy243-rc">Checking Remote Control…</span>
      <span id="agy243-mkt">Add marketplace</span>
      <span id="agy243-holiday">Holiday reset gift</span>
      <span id="agy243-upd">Updated 3 plugins</span>
      <span id="agy243-mem">Review, understand, update, or delete what the agent remembers across chats.</span>
      <span id="agy2431-hat">Hide holiday hat</span>
      <span id="agy2431-pdf">Loading PDF viewer</span>
      <span id="agy2431-bill">Billing is not enabled for your organization. Please ask your administrator to review billing in the Gemini Admin Console at https://admin.google.com.</span>
      <span id="agy2431-swarm-stuck">Stuck: no recent progress</span>
      <span id="agy2431-swarm-tpl">Narrator read up to #12 of 24</span>
      <p id="agy2431-swarm-empty">Swarms started in this conversation appear here automatically, with their board, members and @mention graph. Start one with <code id="swarm-cmd">/swarm</code>.</p>
    </div>
    <div id="result"></div>
    <script>
      // Offline mock so test never hangs waiting on 127.0.0.1:39228 or SSE
      window.fetch = () => Promise.resolve(new Response('{}', { status: 404, headers: { 'Content-Type': 'application/json' } }));
      window.EventSource = class { close() {} addEventListener() {} };
      window.__antigravity_force_shell = true;
      localStorage.setItem('antigravity_ui_lang', 'ru');
      localStorage.setItem('antigravity_lang', 'ru');
    </script>
    <script src="${bundleUrl}"></script>
    <script>
      const RU_PACK = ${JSON.stringify(ruPack)};
      const DE_PACK = ${JSON.stringify(dePack)};
      const JA_PACK = ${JSON.stringify(jaPack)};
      setTimeout(() => {
        const errors = [];
        const check = (cond, msg) => { if (!cond) errors.push(msg); };
        try {
          window.__antigravity_load_pack_data('ru', RU_PACK);
          window.__antigravity_load_pack_data('de', DE_PACK);
          window.__antigravity_load_pack_data('ja', JA_PACK);
          window.__antigravity_restore_tree();
          window.__antigravity_translate_tree(document.body);

          // 1. Google Health Developer header description (modal context)
          const ghDesc = document.getElementById('gh-desc').textContent;
          check(/[А-Яа-яЁё]/.test(ghDesc) && !ghDesc.includes('Search and retrieve'), 'gh-desc not translated: ' + ghDesc);

          // 2. Google Health Developer README block with preserved <a> and <code>
          const ghP1 = document.getElementById('gh-readme-p1');
          check(ghP1.getAttribute('data-agy-block-translated') === 'true', 'gh-readme-p1 not block-translated: ' + ghP1.textContent);
          check(/[А-Яа-яЁё]/.test(ghP1.textContent) && !ghP1.textContent.includes('Equip your coding agent'), 'gh-readme-p1 text mismatch: ' + ghP1.textContent);
          check(document.getElementById('gh-link-1').getAttribute('href') === 'https://developers.google.com/health', 'gh-link-1 href lost');
          check(document.getElementById('gh-code-1').textContent === 'https://healthdevelopers.googleapis.com/mcp', 'gh-code-1 mutated');

          // 3. Anti-Frankenstein guards on unknown future plugin README & short-template prose protection
          const futP = document.getElementById('future-unknown-p').textContent;
          check(!/[А-Яа-яЁё]/.test(futP), 'Anti-Frankenstein failed (leaked Russian into unknown README): ' + futP);
          const futAdd = document.getElementById('future-add-prose').textContent;
          check(!/[А-Яа-яЁё]/.test(futAdd), 'Short-template guard failed (Add {0} mangled prose): ' + futAdd);

          // 4. Rich UI $START_LINK$ block
          const rich1 = document.getElementById('rich-ui-1');
          check(rich1.getAttribute('data-agy-block-translated') === 'true', 'rich-ui-1 not block-translated: ' + rich1.textContent);
          check(/[А-Яа-яЁё]/.test(rich1.textContent) && !rich1.textContent.includes('to use Gemini models'), 'rich-ui-1 partial: ' + rich1.textContent);
          check(document.getElementById('ai-studio-link').getAttribute('href') === 'https://aistudio.google.com', 'ai-studio-link href lost');

          // 5. Russian dynamic templates & 3-form plurals + Unicode ellipsis
          const p2 = document.getElementById('tpl-plural-2').textContent;
          const p5 = document.getElementById('tpl-plural-5').textContent;
          const pl = document.getElementById('tpl-plain').textContent;
          const mcpErr = document.getElementById('tpl-mcp-err').textContent;
          const ell = document.getElementById('ellipsis-ru').textContent;
          check(/[А-Яа-яЁё]/.test(p2) && p2.includes('2') && !/tools enabled/i.test(p2), 'p2 failed: ' + p2);
          check(/[А-Яа-яЁё]/.test(p5) && p5.includes('5') && !/tools enabled/i.test(p5), 'p5 failed: ' + p5);
          check(/[А-Яа-яЁё]/.test(pl) && pl.includes('disk full'), 'plain tpl failed: ' + pl);
          check(/[А-Яа-яЁё]/.test(mcpErr) && mcpErr.includes('3'), 'mcpErr failed: ' + mcpErr);
          check(/[А-Яа-яЁё]/.test(ell), 'Unicode ellipsis failed: ' + ell);

          // 5b. AntiGravity 2.42.0 Voice Mode, Remote Control, Computer Use, Curly-Quote template & Rich Block
          const voiceRu = document.getElementById('agy242-voice').textContent;
          const remoteRu = document.getElementById('agy242-remote').textContent;
          const cuaRu = document.getElementById('agy242-cua').textContent;
          const sitesRu = document.getElementById('agy242-sites').textContent;
          const snapEl = document.getElementById('agy242-snap');
          check(/[А-Яа-яЁё]/.test(voiceRu) && !/voice mode/i.test(voiceRu), 'agy242-voice failed: ' + voiceRu);
          check(/[А-Яа-яЁё]/.test(remoteRu) && remoteRu.includes('2') && !/remote devices/i.test(remoteRu), 'agy242-remote failed: ' + remoteRu);
          check(/[А-Яа-яЁё]/.test(cuaRu) && cuaRu.includes('5') && !/Using computer/i.test(cuaRu), 'agy242-cua failed: ' + cuaRu);
          check(/[А-Яа-яЁё]/.test(sitesRu) && sitesRu.includes('example.com') && !/No sites match/i.test(sitesRu), 'agy242-sites failed: ' + sitesRu);
          check(snapEl.getAttribute('data-agy-block-translated') === 'true' && /[А-Яа-яЁё]/.test(snapEl.textContent) && document.getElementById('snap-b'), 'agy242-snap failed: ' + snapEl.textContent);

          // 5c. AntiGravity 2.43.0 UI (Remote Control, Marketplaces, Holiday Reset, Plurals & /memory skill)
          const rcRu = document.getElementById('agy243-rc').textContent;
          const mktRu = document.getElementById('agy243-mkt').textContent;
          const holRu = document.getElementById('agy243-holiday').textContent;
          const updRu = document.getElementById('agy243-upd').textContent;
          const memRu = document.getElementById('agy243-mem').textContent;
          check(/[А-Яа-яЁё]/.test(rcRu) && !/Checking Remote Control/i.test(rcRu), 'agy243-rc failed: ' + rcRu);
          check(/[А-Яа-яЁё]/.test(mktRu) && !/Add marketplace/i.test(mktRu), 'agy243-mkt failed: ' + mktRu);
          check(/[А-Яа-яЁё]/.test(holRu) && !/Holiday reset gift/i.test(holRu), 'agy243-holiday failed: ' + holRu);
          check(/[А-Яа-яЁё]/.test(updRu) && updRu.includes('3') && !/Updated 3 plugins/i.test(updRu), 'agy243-upd failed: ' + updRu);
          check(/[А-Яа-яЁё]/.test(memRu) && !/Review, understand/i.test(memRu), 'agy243-mem failed: ' + memRu);

          // 5d. AntiGravity 2.43.1 English-leak fixes & Swarm Board plugin UI/templates/blocks
          const hatRu = document.getElementById('agy2431-hat').textContent;
          const pdfRu = document.getElementById('agy2431-pdf').textContent;
          const billRu = document.getElementById('agy2431-bill').textContent;
          const stuckRu = document.getElementById('agy2431-swarm-stuck').textContent;
          const swTplRu = document.getElementById('agy2431-swarm-tpl').textContent;
          const swEmptyEl = document.getElementById('agy2431-swarm-empty');
          check(/[А-Яа-яЁё]/.test(hatRu) && !/Hide holiday hat/i.test(hatRu), 'agy2431-hat failed: ' + hatRu);
          check(/[А-Яа-яЁё]/.test(pdfRu) && !/Loading PDF viewer/i.test(pdfRu), 'agy2431-pdf failed: ' + pdfRu);
          check(/[А-Яа-яЁё]/.test(billRu) && billRu.includes('https://admin.google.com') && !/Billing is not enabled/i.test(billRu), 'agy2431-bill failed: ' + billRu);
          check(/[А-Яа-яЁё]/.test(stuckRu) && !/no recent progress/i.test(stuckRu), 'agy2431-swarm-stuck failed: ' + stuckRu);
          check(/[А-Яа-яЁё]/.test(swTplRu) && swTplRu.includes('12') && swTplRu.includes('24') && !/Narrator read/i.test(swTplRu), 'agy2431-swarm-tpl failed: ' + swTplRu);
          check(swEmptyEl.getAttribute('data-agy-block-translated') === 'true' && /[А-Яа-яЁё]/.test(swEmptyEl.textContent) && document.getElementById('swarm-cmd')?.textContent === '/swarm', 'agy2431-swarm-empty failed: ' + swEmptyEl.textContent);

          // 6. Test German & Japanese dynamic template switching via __antigravity_translate_string
          localStorage.setItem('antigravity_ui_lang', 'de');
          const de5 = window.__antigravity_translate_string('5 tools enabled');
          check(de5.includes('5') && !/tools enabled/i.test(de5), 'DE plural failed: ' + de5);
          localStorage.setItem('antigravity_ui_lang', 'ja');
          const ja5 = window.__antigravity_translate_string('5 tools enabled');
          check(ja5.includes('5') && /[\u3040-\u30ff\u4e00-\u9fff]/.test(ja5), 'JA plural failed: ' + ja5);

          // 7. Lossless restore back to exact English
          localStorage.setItem('antigravity_ui_lang', 'en');
          window.__antigravity_restore_tree();
          check(document.getElementById('gh-desc').textContent.startsWith('Search and retrieve Google Health API'), 'gh-desc restore failed: ' + document.getElementById('gh-desc').textContent);
          check(ghP1.textContent.startsWith('Equip your coding agent with direct access to official Google Health API'), 'gh-readme-p1 restore failed: ' + ghP1.textContent);
          check(rich1.textContent.startsWith('Add your Google AI Studio key to use Gemini models'), 'rich-ui-1 restore failed: ' + rich1.textContent);
          check(document.getElementById('tpl-plural-5').textContent === '5 tools enabled', 'tpl-plural-5 restore failed: ' + document.getElementById('tpl-plural-5').textContent);
          check(document.getElementById('agy243-mkt').textContent === 'Add marketplace', 'agy243-mkt restore failed: ' + document.getElementById('agy243-mkt').textContent);
          check(document.getElementById('agy243-upd').textContent === 'Updated 3 plugins', 'agy243-upd restore failed: ' + document.getElementById('agy243-upd').textContent);
          check(document.getElementById('agy2431-hat').textContent === 'Hide holiday hat', 'agy2431-hat restore failed: ' + document.getElementById('agy2431-hat').textContent);
          check(swEmptyEl.textContent.startsWith('Swarms started in this conversation appear here automatically'), 'agy2431-swarm-empty restore failed: ' + swEmptyEl.textContent);
        } catch (e) {
          errors.push('EXCEPTION: ' + (e && e.stack ? e.stack : String(e)));
        }
        const res = document.getElementById('result');
        res.dataset.test = errors.length === 0 ? 'passed' : 'failed';
        res.textContent = JSON.stringify({ errors });
      }, 150);
    </script></body></html>`;

    fs.writeFileSync(htmlPath, html, 'utf8');
    const tools = path.join(ROOT, '../crossmem/dev/ui-tools/package.json');
    try {
        if (fs.existsSync(path.join(path.dirname(tools), 'node_modules/playwright/package.json'))) {
            const { chromium } = require('node:module').createRequire(tools)('playwright');
            const browser = await chromium.launch({
                executablePath: process.env.CROSSMEM_TEST_CHROMIUM,
                headless: true,
                args: ['--disable-background-networking'],
            });
            try {
                const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
                await page.goto(pathToFileURL(htmlPath).href);
                await page.waitForFunction(() => {
                    const el = document.getElementById('result');
                    return el && (el.dataset.test === 'passed' || el.dataset.test === 'failed');
                }, null, { timeout: 30000 });
                const report = JSON.parse(await page.locator('#result').textContent());
                assert.deepEqual(report.errors, []);
                assert.equal(await page.locator('#result').getAttribute('data-test'), 'passed');
            } finally {
                await browser.close();
            }
            return;
        }
        const profileDir = path.join(tmpDir, 'profile');
        const run = spawnSync(process.env.CROSSMEM_TEST_CHROMIUM, [
            '--headless=new', '--disable-background-networking', '--no-first-run', '--disable-extensions',
            '--no-default-browser-check', '--user-data-dir=' + profileDir, '--window-size=1024,768',
            '--virtual-time-budget=5000', '--dump-dom', pathToFileURL(htmlPath).href,
        ], { encoding: 'utf8', timeout: 30000, windowsHide: true, maxBuffer: 5 * 1024 * 1024 });
        assert.equal(run.status, 0, run.error?.message || run.stderr.slice(-500));
        const m = run.stdout.match(/<div id="result"[^>]*>([\s\S]*?)<\/div>/);
        assert.ok(m, 'Missing #result in Chromium DOM output');
        const report = JSON.parse(m[1]);
        assert.deepEqual(report.errors, []);
        assert.match(m[0], /data-test="passed"/);
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
});
