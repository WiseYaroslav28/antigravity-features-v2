const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
test('busy state only trusts the active composer and distinguishes dictation', () => {
    const src = read('src/toolkit-features.js');
    const body = src.slice(src.indexOf('    function isChatBusy()'), src.indexOf('    function getActiveComposerText()'));
    const buttons = [];
    const editor = { parentElement: { matches: () => true,
        querySelectorAll: selector => selector.startsWith('button') ? buttons : [editor] } };
    const detect = require('node:vm').runInNewContext(body + '\nisChatBusy', {
        findActiveComposerEl: () => editor, document: {}, getComputedStyle: () => ({visibility:'visible'}),
    });
    const add = (name, tag='', hidden=false) => buttons.push({
        getAttribute: attr => attr === 'aria-label' ? name : tag,
        closest: () => null, getClientRects: () => hidden ? [] : [1],
    });
    assert.equal(detect(), undefined);
    add('Stop dictation', 'stop-button');
    add('Stop generating', '', true);
    assert.equal(detect(), undefined);
    add('Отправить сообщение');
    assert.equal(detect(), false);
    buttons.splice(0);
    add('Отправить сообщение Enter');
    assert.equal(detect(), false);
    buttons.splice(0);
    add('Send message ⏎');
    assert.equal(detect(), false);
    add('Остановить генерацию');
    assert.equal(detect(), true);
    buttons.splice(0);
    add('', 'stop-generation-button');
    assert.equal(detect(), true);
    buttons.splice(0);
    add('Start Voice mode', 'voice-start-button');
    add('Voice input', 'chat-composer-mic');
    assert.equal(detect(), false);
    add('Cancel (Ctrl+D)', 'input-cancel-button');
    assert.equal(detect(), true);
    buttons.splice(0);
    add('Start Voice mode', 'voice-start-button');
    add('Отменить (Ctrl+D)', '');
    assert.equal(detect(), true);
    buttons.splice(0);
    add('', 'send-button-loading');
    assert.equal(detect(), true);
    const bridge = read('crossmem_bridge.js');
    assert.match(bridge, /params\.badge \? \{ viewScope: 'all', limit: 1 \}/);
    assert.ok(src.includes('d.viewTotals?.focus ?? d.counts?.plane1'));
});

test('the bundle has one renderer and no legacy modals', () => {
    const bundle = read('localization_injected.js');
    const shared = path.join(root, '../crossmem/src/ui_bundle.cjs');
    if (fs.existsSync(shared)) {
        const ui = require(shared);
        const live = ui.createAgyDelivery()(bundle);
        assert.ok(live.content.includes(ui.unifiedSource()));
        assert.equal(live.hash, ui.agyPanel().hash);
    }
    for (const fn of ['renderContextView','renderCompactView','renderChronicleView','renderSearchView','renderSettingsView','panelController','smartCompactSlash','welcomeToast','starToast','formatStarReceipt']) {
        assert.equal(bundle.split('function ' + fn + '(').length, 2, fn);
    }
    for (const legacy of ['renderContextPopover','renderSmartCompactInsidePopover','renderChronicleInsidePopover','renderChatSearchResults','renderByokPanel','matchSmartCompactSlashPrefix','buildAgyStarReceiptBody']) {
        assert.ok(!bundle.includes('function ' + legacy + '('), legacy);
    }
    const agyFeat = read('src/toolkit-features.js');
    assert.match(agyFeat, /desktop\.smartCompactSlash\(/);
    assert.match(agyFeat, /desktop\.welcomeToast\(/);
    assert.match(agyFeat, /desktop\.starToast\(/);
    assert.match(agyFeat, /desktop\.formatStarReceipt\(/);
    assert.doesNotMatch(agyFeat, /const\s+(?:SMART_COMPACT_CMD_RE|NATIVE_SMART_COMPACT_OPT_RE)\s*=/);
    assert.match(bundle, /hostSource: 'agy', styleRoot: shadow/);
    assert.match(bundle, /createCrossmemHttpAdapter/);
    assert.ok(!fs.readFileSync(path.join(root, 'install.sh')).includes(13));
    assert.ok(read('index.js').includes('const BACKEND_API_VERSION = ' + JSON.parse(read('version.json')).backendApiVersion + ';'));
});

test('Issue #37: Smart Search click scrolls to assistant bubble by snippet/stem/turnIndex and queues cross-chat jump', async () => {
    const src = read('src/toolkit-features.js');
    const start = src.indexOf("    const PENDING_SEARCH_JUMP_STORAGE_KEY = 'agy_pending_search_jump_v1';");
    const end = src.indexOf('    const slashMenu = desktop.smartCompactSlash(', start);
    assert.ok(start > 0 && end > start, 'Search jump helpers must exist in src/toolkit-features.js');
    const body = src.slice(start, end);

    const makeEl = (text, role, attrs = {}) => {
        const classes = new Set();
        return {
            textContent: text,
            isConnected: true,
            scrolled: 0,
            role,
            attrs,
            classList: {
                add: c => classes.add(c),
                remove: c => classes.delete(c),
                contains: c => classes.has(c),
            },
            scrollIntoView() { this.scrolled++; },
            closest: () => null,
            matches: () => false,
            getAttribute: k => attrs[k] ?? null,
        };
    };

    const mainId = '11111111-1111-4111-8111-111111111111';
    const otherId = '11111111-1111-4111-8111-111111111113';
    let currentId = mainId;
    let closedSearch = 0;
    let clickedHref = '';
    const store = new Map();

    const msg0 = makeEl('У нас есть ссылка на документ в базе', 'user');
    const msg1 = makeEl('Клик по ссылке перелистывает чат к найденному контексту и подсвечивает блок', 'agent');
    const msg2 = makeEl('Повторное упоминание контекста позже в диалоге', 'agent');
    const otherMsg0 = makeEl('Целевая реплика во втором чате проекта', 'user');

    let activeItems = [
        { el: msg0, role: 'user', idx: 0, text: msg0.textContent },
        { el: msg1, role: 'agent', idx: 1, text: msg1.textContent },
        { el: msg2, role: 'agent', idx: 2, text: msg2.textContent },
    ];
    const viewport = {
        isConnected: true,
        get textContent() { return activeItems.map(m => m.text).join(' '); },
    };
    const otherLink = {
        closest: () => null,
        getAttribute: k => k === 'href' ? '/c/' + otherId : null,
        click() {
            clickedHref = '/c/' + otherId;
            currentId = otherId;
            setTimeout(() => {
                activeItems = [{ el: otherMsg0, role: 'user', idx: 0, text: otherMsg0.textContent }];
            }, 30);
        },
    };
    const decoys = [{ closest: () => null, getAttribute: () => '/c/' + otherId + '99', click() { throw Error('Matched prefix instead of exact ID'); } }];

    const sandbox = {
        Date, Math, Set, Map, RegExp, JSON, Object, Array, Number, String, Boolean,
        encodeURIComponent, setTimeout, clearTimeout,
        requestAnimationFrame: fn => fn(),
        contextDisposed: false,
        lastContextData: { convId: mainId },
        activeConvId: mainId,
        getUrlConversationId: () => currentId,
        getActiveConversationId: () => currentId,
        getSplitLayoutInfo: () => ({ isSplit: false, panes: [{ el: viewport }] }),
        resolvePaneConvId: () => mainId,
        isViewingBtwBranch: () => false,
        setSelectedBtwBranch: () => {},
        getActiveChatViewport: () => viewport,
        collectAllChatMessages: () => ({ allItems: activeItems }),
        sessionStorage: {
            getItem: k => store.get(k) ?? null,
            setItem: (k, v) => store.set(k, String(v)),
            removeItem: k => store.delete(k),
        },
        window: {
            __agy_crossmem_panel: { isOpen: () => true, close: () => { closedSearch++; } },
            location: { hash: '#/c/' + mainId, protocol: 'http:', assign() {} },
            addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
        },
        document: {
            querySelectorAll: sel => sel.includes('a[href*="/c/"]') ? [...decoys, otherLink] : [],
            getElementById: () => null,
            body: null,
        },
        history: { pushState() {} },
    };
    const api = require('node:vm').runInNewContext(
        body + '\n({ openSearchHit, tryScrollToMessageInCurrentChat, clearPendingSearchJump })',
        sandbox
    );

    // 1. Assistant hit with Markdown snippet, no matchAnchor, and Russian inflected query ("ссылка" -> "ссылкой"/"ссылке")
    const okInChat = api.openSearchHit({
        sessionUid: 'agy:' + mainId,
        role: 'assistant',
        turnIndex: 1,
        snippet: '…Клик по **ссылке** перелистывает чат к найденному контексту…',
    }, 'ссылка');
    assert.equal(okInChat, true);
    assert.equal(closedSearch, 1);
    assert.ok(msg1.scrolled >= 1 && msg1.classList.contains('agy-prompt-flash'));
    assert.equal(msg0.scrolled, 0);

    // 2. Cross-chat hit switches conversation via exact /c/<id> link and flushes pending scroll once target messages mount
    const okCross = api.openSearchHit({
        sessionUid: 'agy:' + otherId,
        role: 'user',
        turnIndex: 0,
        snippet: 'Целевая реплика во втором чате проекта',
    }, 'реплика');
    assert.equal(okCross, true);
    assert.equal(clickedHref, '/c/' + otherId);
    await new Promise(r => setTimeout(r, 180));
    assert.ok(otherMsg0.scrolled >= 1 && otherMsg0.classList.contains('agy-prompt-flash'));
    api.clearPendingSearchJump(true);
});

// Optional Chromium smoke test. All API calls are in-memory fakes. CSP also
// denies real connections. A fresh private profile keeps browser data isolated.
test('AGY titlebar, scopes, bilingual preferences, compact and hot reload', {
    skip: !process.env.CROSSMEM_TEST_CHROMIUM,
}, async () => {
    const tools = path.join(root, '../crossmem/dev/ui-tools/package.json');
    if (fs.existsSync(path.join(path.dirname(tools), 'node_modules/playwright/package.json'))) {
        // Real browser time keeps Web Locks and the bookmark debounce on
        // the same clock. Virtual time in --dump-dom can outrun lock delivery.
        const { chromium } = require('node:module').createRequire(tools)('playwright');
        const browser = await chromium.launch({executablePath:process.env.CROSSMEM_TEST_CHROMIUM,
            headless:true, args:['--disable-background-networking']});
        try {
            const page = await browser.newPage({viewport:{width:1160,height:860}});
            await page.goto(pathToFileURL(path.join(__dirname,'native-shell.html')).href);
            await page.waitForFunction(() => {
                const el = document.getElementById('result');
                return el?.dataset.test==='passed' || (el?.textContent && JSON.parse(el.textContent).errors.length);
            }, null, {timeout:30000});
            const report = JSON.parse(await page.locator('#result').textContent());
            assert.deepEqual(report.errors, []);
            assert.equal(await page.locator('#result').getAttribute('data-test'), 'passed');
        } finally { await browser.close(); }
        return;
    }
    const base = fs.realpathSync(os.tmpdir());
    const prefix = path.join(base, 'agy-ui-test-');
    const dir = fs.mkdtempSync(prefix);
    try {
        const fixture = pathToFileURL(path.join(__dirname,'native-shell.html')).href;
        const result = spawnSync(process.env.CROSSMEM_TEST_CHROMIUM, [
            '--headless=new','--disable-background-networking','--no-first-run','--disable-extensions',
            '--no-default-browser-check','--user-data-dir=' + dir, '--window-size=1160,860',
            '--virtual-time-budget=20000','--dump-dom', fixture,
        ], { encoding:'utf8', timeout:30000, windowsHide:true, maxBuffer:5*1024*1024 });
        assert.equal(result.status, 0, result.error?.message || result.stderr.slice(-500));
        const summary = result.stdout.match(/<div id="result"[^>]*>.*?<\/div>/s)?.[0];
        console.log(summary?.slice(-1500));
        assert.match(summary || '', /data-test="passed"/);
    } finally {
        if (fs.realpathSync(dir)===dir && path.dirname(dir)===base && dir.startsWith(prefix)) {
            fs.rmSync(dir, { recursive:true, force:true, maxRetries:4 });
        }
    }
});
