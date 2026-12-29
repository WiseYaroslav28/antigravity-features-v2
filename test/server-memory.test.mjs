import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { connectAgyMemory, resolveCrossmemRoot, startCrossmemCoreDaemonLease, stopCrossmemCoreDaemonLease } from '../crossmem_bridge.js';

const tmp = process.platform === 'win32' && os.tmpdir().length > 180 ? process.cwd() : os.tmpdir();
const dir = fs.mkdtempSync(path.join(tmp, 'agy-memory-fixture-'));
const host = fileURLToPath(new URL('../', import.meta.url));
const source = resolveCrossmemRoot(host)?.root;
const hasShared = Boolean(source && fs.existsSync(path.join(source, 'src', 'antigravity_store.js')));
process.env.CROSSMEM_HOME = path.join(dir, 'core');
process.env.CROSSMEM_NO_AUTO_SYNC = '1';
process.env.HOME = process.env.USERPROFILE = process.env.APPDATA = process.env.LOCALAPPDATA = dir;
const files = { settingsFile: path.join(dir, 'settings.json'), bookmarksFile: path.join(dir, 'bookmarks.json') };
const load = name => import(pathToFileURL(path.join(source, 'src', name + '.js')).href);
const json = (file, data) => fs.writeFileSync(file, JSON.stringify(data));
const fixture = (label, fn) => test(label, { skip: !hasShared }, fn);
// The CLI module registers an exit handler which consults its lock file.
// Register cleanup after all dynamic imports so no empty lock folders survive.
after(() => process.once('exit', () => {
  if (path.dirname(dir) === tmp && path.basename(dir).startsWith('agy-memory-fixture-')) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}));

test('Standalone installs retain legacy dispatch and no scoped query can silently widen', async () => {
  assert.equal(await connectAgyMemory(path.join(dir, 'standalone'), files), null);
  const code = fs.readFileSync(path.join(host, 'index.js'), 'utf8');
  const dispatch = code.slice(code.indexOf('async function searchConversationMemory'), code.indexOf('async function searchConversationsLocal'));
  const bind = new Function('sharedMemory', 'UUID_V4_RE', 'searchConversationsLocal', dispatch + '\nreturn searchConversationMemory;');
  const legacy = bind(null, /^[a-z]+$/, opts => opts);
  assert.equal((await legacy({ scope: 'all' })).scope, 'all');
  assert.equal((await legacy({ scope: 'project', workspace: 'lost' })).ok, false);
  assert.equal((await legacy({ scope: 'current', convId: 'bad id' })).ok, false);
  assert.equal((await legacy({ scope: 'all', sources: ['codex'] })).ok, false);
  const empty = bind({ search: () => ({ ok: true, results: [] }) }, /.*/, () => assert.fail('legacy ran'));
  assert.deepEqual((await empty({ scope: 'all' })).results, []);
  assert.match(code, /if \(!sharedMemory && process.env.CROSSMEM_NO_AUTO_SYNC/);
  for (const route of ['searchConversationMemory', 'readConversationMemory', 'relatedConversationMemory']) {
    assert.ok(code.split(route + '(').length >= 4, 'both HTTP and local MCP use ' + route);
  }
});

test('graph and vector routes use only Core while connected and preserve the offline ONNX fallback', async () => {
  const code = fs.readFileSync(path.join(host, 'index.js'), 'utf8');
  assert.ok(!/from ["']\.\/memory_(graph|vectors)\.js/.test(code), 'legacy engines must not load unconditionally');
  const actions = code.slice(code.indexOf('function vectorOptions('), code.indexOf('// Only invalidation hints'));
  const bind = new Function('sharedMemory', 'legacyGraph', 'legacyVectors', 'fetchCrossmemDaemonJson', 'saveSettings',
    code.match(/const graphSummary = .*;/)[0] + '\n' + [
      'const normalizeEmbeddingProviderAgy = v => v || "onnx", normalizeVectorProfile = v => v || "gemma-2";',
      'const MEMORY_GRAPH_DB = "mock", MEMORY_VECTOR_RUNTIME_DIR = "mock", MEMORY_VECTORS_DB = "mock";',
      actions, 'return { vectorAction, graphSummary };',
    ].join('\n'));
  const never = () => assert.fail('unexpected local or remote engine');
  const calls = [];
  const remote = async (url, opts) => {
    calls.push({ url, ...opts });
    return { ok: true, embeddingProvider: 'ollama', status: { ok: true } };
  };
  const shared = bind({ graphStats: () => 'shared' }, null, null, remote, never);
  assert.equal(await shared.graphSummary(), 'shared');
  for (const action of ['status', 'install', 'reindex', 'uninstall']) {
    const result = await shared.vectorAction(action, { embeddingProvider: 'ollama', ollamaEmbedModel: 'test' });
    assert.equal(result.ok, true);
  }
  assert.deepEqual(calls.map(c => c.url.split('?')[0]),
    ['/api/vectors/status', '/api/vectors/install', '/api/vectors/sync', '/api/vectors/uninstall']);
  assert.ok(calls[0].url.includes('provider=ollama') && calls[0].url.includes('ollamaModel=test'));
  assert.ok(calls.slice(1).every(c => c.body.targetIde === 'agy'));
  const status = () => ({ ok: true, local: true });
  const local = bind(null, { getMemoryGraphStats: async () => 'local' }, { getVectorStatus: status }, never, never);
  assert.equal(await local.graphSummary(), 'local');
  assert.equal((await local.vectorAction('status', {})).local, true);
  const offline = bind({}, null, null, async () => null, never);
  assert.equal((await offline.vectorAction('status', {})).ok, false);
});

test('AGY leases opt in to Core ownership, old hosts keep their timers', async () => {
  const mock = path.join(dir, 'mock');
  fs.mkdirSync(path.join(mock, 'crossmem-bundle', 'src'), { recursive: true });
  fs.mkdirSync(path.join(mock, 'crossmem-bundle', 'bin'), { recursive: true });
  json(path.join(mock, 'crossmem-bundle', 'package.json'), { type: 'module' });
  fs.writeFileSync(path.join(mock, 'crossmem-bundle', 'bin', 'crossmem.js'), '');
  fs.writeFileSync(path.join(mock, 'crossmem-bundle', 'src', 'index.js'),
    'export function startCoreDaemonLeaseClient(opts) { return {ready:Promise.resolve({ok:true}),getState:()=>opts,stop:async()=>({ok:true})}; }');
  delete process.env.CROSSMEM_NO_AUTO_SYNC;
  try {
    const lease = await startCrossmemCoreDaemonLease(mock, null, { clientKind: 'antigravity-features-daemon' });
    assert.equal(lease.clientKind, 'antigravity-features-core-daemon');
    assert.equal(lease.host, 'agy');
    assert.ok(lease.clientKind.length <= 48);
  } finally { await stopCrossmemCoreDaemonLease(); process.env.CROSSMEM_NO_AUTO_SYNC = '1'; }
});

fixture('Native preferences use the effective AGY profile, preserving other hosts and the rollback files', async t => {
  const cm = await load('config');
  assert.equal(cm.getPaths().home, process.env.CROSSMEM_HOME);
  cm.patchIdeProfile('codex', { ui: { chatWidth: 'wide' }, search: { vectorEnabled: true } });
  cm.patchIdeProfile('agy', { ui: { ctxAlertThreshold: 75 } });
  json(files.settingsFile, { uiLang: 'ru', toolkitSettings: { chatWidth: 'wider', hideUpgradeBanner: true,
    contextThreshold: 92, hideLangCapsule: true, graphEnabled: false } });
  const saved = fs.readFileSync(files.settingsFile, 'utf8');
  const fields = { preview: 'hello', role: 'agent', createdAt: 1610000000000, note: 'first' };
  json(files.bookmarksFile, { one: { items: { 'a:foo#0': fields } } });
  const memory = await connectAgyMemory(host, files);
  t.after(() => memory.close());
  const store = memory.getStore();
  const first = store.getSettings();
  assert.equal(first.uiLang, 'ru');
  assert.equal(first.toolkitSettings.contextThreshold, 75);
  assert.equal(first.toolkitSettings.chatWidth, 'wider');
  assert.equal(first.toolkitSettings.hideUpgradeBanner, true);
  assert.equal(first.toolkitSettings.hideLangCapsule, true);
  store.saveSettings({ toolkitSettings: { chatWidth: 'full', decisionRerankEnabled: true, promptNavEnabled: false } });
  let cfg = cm.loadConfig();
  assert.equal(cfg.profiles.agy.ui.chatWidth, 'full');
  assert.equal(cfg.profiles.agy.ui.bookmarksEnabled, false);
  assert.equal(cfg.profiles.agy.search.rerankEnabled, true);
  assert.equal(cfg.profiles.codex.ui.chatWidth, 'wide');
  assert.equal(cfg.profiles.codex.search.vectorEnabled, true);
  assert.equal(cfg.search.vectorEnabled, false);
  cm.patchIdeProfile('agy', { ui: { chatWidth: 'default', panelTheme: 'crossmem' }, search: { rerankEnabled: false } });
  assert.equal(store.getSettings().toolkitSettings.chatWidth, 'default');
  assert.equal(store.getSettings().toolkitSettings.panelTheme, 'crossmem');
  store.saveSettings({ toolkitSettings: { panelTheme: 'native' } });
  assert.equal(cm.loadConfig().profiles.agy.ui.panelTheme, 'native');
  assert.equal(store.getSettings().toolkitSettings.panelTheme, 'native');
  assert.equal(fs.readFileSync(files.settingsFile, 'utf8'), saved);
});

fixture('Bookmark migration is idempotent, covers >200 chats and applies explicit changes only', async t => {
  const { saveBookmark, deleteBookmark } = await load('bookmarks');
  const memory = await connectAgyMemory(host, files);
  t.after(() => memory.close());
  let store = memory.getStore();
  let db = store.db;
  const before = store.getBookmarks();
  assert.equal(before.one.items['a:foo#0'].role, 'agent');
  const migrated = db.prepare('SELECT * FROM bookmarks WHERE session_uid=?').get('agy:one');
  assert.equal(migrated.role, 'assistant');
  const extra = saveBookmark(db, { sessionUid: 'agy:two', role: 'user', anchorText: 'outside', note: 'outside' }).item;
  const others = saveBookmark(db, { sessionUid: 'codex:two', role: 'assistant', anchorText: 'other ide' }).item;
  const stale = store.getBookmarks();
  saveBookmark(db, { id: extra.id, sessionUid: 'agy:two', role: 'user', note: 'edited in core' });
  stale.one.items['a:foo#0'].note = 'changed';
  store.saveBookmarks(stale, { changed: ['one::a:foo#0'] });
  assert.equal(db.prepare('SELECT note FROM bookmarks WHERE id=?').get(extra.id).note, 'edited in core');
  assert.equal(db.prepare('SELECT note FROM bookmarks WHERE id=?').get(migrated.id).note, 'changed');
  store.saveBookmarks({}, { deleted: ['one::a:foo#0', 'codex:two::key'], changed: [] });
  assert.ok(db.prepare('SELECT 1 FROM bookmarks WHERE id=?').get(others.id));
  const revision = store.bookmarkRevision();
  deleteBookmark(db, extra.id);
  assert.notEqual(store.bookmarkRevision(), revision);
  memory.close();
  store = memory.getStore();
  db = store.db;
  assert.equal(store.getBookmarks().one, undefined, 'a restart must not replay the old file');
  assert.equal(store.getBookmarks().two, undefined);
  const rows = {};
  for (let i=0; i<205; i++) rows['c'+i] = { items: { x: { preview: 'text', note: 'z'.repeat(300) } } };
  store.saveBookmarks(rows);
  assert.equal(Object.keys(store.getBookmarks()).length, 205);
  assert.equal(store.getBookmarks().c1.items.x.note.length, 300);
  const id = 'bm_agy_' + createHash('sha1').update('agy:collision|mark').digest('hex').slice(0,12);
  saveBookmark(db, { id, sessionUid: 'codex:foreign', anchorText: 'must not change' });
  assert.throws(() => store.saveBookmarks({ collision: { items: { mark: { note: 'conflict' } } } }), /conflict/);
  assert.equal(db.prepare('SELECT anchor_text FROM bookmarks WHERE id=?').get(id).anchor_text, 'must not change');
});

function seed(db) {
  for (const key of ['first', 'second']) db.prepare('INSERT INTO projects(project_key,label,updated_at) VALUES(?,?,?)')
    .run(key, key + ' label', new Date().toISOString());
  for (const [uid, project] of [['agy:one','first'], ['agy:two','second'], ['codex:third','first']]) {
    const [source,id] = uid.split(':');
    db.prepare('INSERT INTO sessions(session_uid,source,native_id,project_key,title,file_path,turn_count,last_activity_at) VALUES(?,?,?,?,?,?,?,?)')
      .run(uid, source, id, project, 'Fixture ' + id, '', 2, new Date(Date.now()-120_000).toISOString());
    for (let i=0; i<2; i++) db.prepare('INSERT INTO messages(session_uid,turn_index,native_step,role,text) VALUES(?,?,?,?,?)')
      .run(uid, i, i*50+4, i ? 'assistant' : 'user', 'quartzneedle ' + id);
  }
}

fixture('Search, related conversations and native turn positions share one index', async t => {
  const memory = await connectAgyMemory(host, files);
  t.after(() => memory.close());
  const db = memory.getStore().db;
  seed(db);
  const { upsertSessionSignals } = await load('graph');
  for (const uid of ['agy:one','agy:two','codex:third']) upsertSessionSignals(db, uid, { files: ['example.js'] });
  const search = opts => memory.search({ query: 'quartzneedle', role: 'agent', vector: false, rerank: false, ...opts });
  assert.deepEqual((await search({ scope: 'project', workspace: 'first label' })).results.map(r=>r.convId), ['one']);
  assert.deepEqual((await search({ scope: 'project', convId: 'two' })).results.map(r=>r.convId), ['two']);
  for (const workspace of ['', '%', 'missing', 'label']) {
    assert.equal((await search({ scope: 'project', workspace })).ok, false);
  }
  assert.equal((await search({ scope: 'all', convId: 'one' })).results.length, 2);
  assert.equal((await search({ scope: 'all', sources: ['codex'] })).results[0].convId, 'codex:third');
  const match = (await search({ scope: 'current', convId: 'one' })).results[0];
  assert.equal(match.stepIndex, 54);
  const turn = memory.turns({ convId: 'one', aroundStep: 54, limit: 1 });
  assert.equal(turn.turns[0].role, 'agent');
  assert.equal(turn.turns[0].stepIndex, 54);
  assert.equal(memory.graphStats().indexedChats, 2);
  const cfg = await load('config');
  cfg.patchIdeProfile('agy', { search: { graphEnabled: true } });
  assert.deepEqual(memory.related('one', { limit: 5 }).related.map(r=>r.convId), ['two']);
});

fixture('The watcher honours lease, source, per-host provider, Stop lock, cursor and disabled recording', async t => {
  const { createChronicleWatcher } = await load('chronicle_watcher');
  const { openDatabase } = await load('db');
  const { getPaths } = await load('config');
  const paths = { ...getPaths(), dbPath: path.join(dir, 'worker.db') };
  const db = openDatabase(paths.dbPath);
  seed(db);
  db.exec("UPDATE sessions SET is_subagent=1 WHERE source='agy'");
  db.close();
  let active = false;
  let scans = 0;
  let vectors = 0;
  const calls = [];
  const cfg = { enabledSources: ['agy','codex'], chronicle: {}, search: { vectorEnabled: true, embeddingProvider: 'onnx' },
    profiles: { agy: { chronicle: { provider: 'agy-dummy', recordEnabled: false } },
      codex: { chronicle: { provider: 'codex-dummy', recordEnabled: false } } } };
  const services = {
    getPaths: () => paths, loadConfig: () => cfg,
    indexAllSources(_db, _cfg, opts) { assert.deepEqual(opts.sources, ['agy','codex']); scans++; },
    scanMediaSources() {}, getVectorStatus: () => ({ runtimeInstalled:true, modelCached:true }),
    syncVectorIndex: async () => { vectors++; },
    resolveTaskEngineChain: c => ({ chain: c.chronicle.provider ? ['test'] : [] }),
    async runAsyncCrystallizer(_db, c, p) { calls.push([c.chronicle.provider,p.policyHostSource,p.sessionUid]); return { ok:true, applied:[] }; },
  };
  delete process.env.CROSSMEM_NO_AUTO_SYNC;
  const worker = createChronicleWatcher({ schedule: false, isActive: () => active, services });
  t.after(() => { worker.stop(); process.env.CROSSMEM_NO_AUTO_SYNC = '1'; });
  await worker.tick();
  assert.equal(scans, 0);
  active = true;
  await worker.tick();
  assert.equal(worker.getState().lastOutcome, 'record_disabled');
  assert.equal(scans, 1);
  assert.equal(vectors, 1);
  cfg.profiles.agy.chronicle.recordEnabled = true;
  cfg.search.embeddingProvider = 'gemini';
  await worker.tick();
  assert.equal(vectors, 1);
  assert.equal(calls.length, 0);
  cfg.profiles.codex.chronicle.recordEnabled = true;
  const hash = createHash('sha1').update('codex:third').digest('hex').slice(0, 12);
  const lock = path.join(paths.locksDir, 'write-' + hash + '.lock');
  json(lock, { pid:process.pid, startedAt:Date.now() });
  await worker.tick();
  assert.equal(calls.length, 0);
  fs.unlinkSync(lock);
  // An idle transcript alone cannot authorize analysis of Codex commentary.
  await worker.tick();
  assert.equal(calls.length, 0);
  const final = openDatabase(paths.dbPath);
  final.exec("UPDATE messages SET turn_id='turn-1', phase=CASE role WHEN 'assistant' THEN 'final_answer' ELSE 'user' END WHERE session_uid='codex:third'");
  final.exec("INSERT INTO native_turns(session_uid,turn_id,start_index,state) VALUES('codex:third','turn-1',0,'completed')");
  final.close();
  await Promise.all([worker.tick(),worker.tick()]);
  assert.deepEqual(calls, [['codex-dummy','codex','codex:third']], worker.getState().lastOutcome);
  await worker.tick();
  assert.equal(calls.length, 1);
  worker.stop();
  const before = scans;
  await worker.tick();
  assert.equal(scans, before);
});

test('Issue #24: offline Core diagnostics auto-wake, repairable fallback, and post-swap wake guard', () => {
  const indexSrc = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'index.js'), 'utf8');
  const bridgeSrc = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'crossmem_bridge.js'), 'utf8');
  assert.match(indexSrc, /CrossMem Core \(:(?:39229|\$\{corePortNow\})\) offline[\s\S]{0,260}fixable:\s*true[\s\S]{0,120}actionKind:\s*'repair'/);
  assert.match(indexSrc, /reqPath === '\/api\/diagnostics'[\s\S]{0,1400}ensureCrossmemWebUi\(__dirname\)/);
  assert.match(indexSrc, /reqPath === '\/api\/diagnostics\/repair'[\s\S]{0,1400}ensureCrossmemWebUi\(__dirname\)/);
  assert.match(bridgeSrc, /stoppedCoreForSwap[\s\S]{0,3500}ensureCrossmemWebUi\(toolkitDir\)/);
});

test('BYOK Decisions uses gemini-decision-2 primary with automatic gemini-decision-1 reserve fallback', async () => {
  const { addByokKey, callGeminiDecisions } = await import('../byok_decisions.js');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-d2-'));
  const secPath = path.join(tmp, 'byok-secrets.json');
  const usagePath = path.join(tmp, 'byok-usage.json');
  try {
    const added = await addByokKey(secPath, usagePath, {
      apiKey: 'mock-gemini-key-decision2-fallback-0001',
      label: 'Primary',
      skipVerify: true,
    });
    assert.equal(added.ok, true);

    const seenModels = [];
    const res = await callGeminiDecisions(secPath, usagePath, {
      input: 'Check fallback from Decision 2 to Decision 1 on 404.',
      questions: { ok: { type: 'noul', instructions: 'Is this a test?' } },
      fetchImpl: async (_url, init) => {
        const body = JSON.parse(init.body);
        seenModels.push(body.model);
        if (body.model === 'gemini-decision-2') {
          return { ok: false, status: 404, text: async () => JSON.stringify({ error: { message: 'Not found' } }) };
        }
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({
            answers: { ok: { type: 'noul', noul: 0.98, confidence: 0.98 } },
            usage: { total_input_tokens: 40, total_output_tokens: 0 },
          }),
        };
      },
    });
    assert.equal(res.ok, true);
    assert.deepEqual(seenModels, ['gemini-decision-2', 'gemini-decision-1']);
    assert.equal(res.model, 'gemini-decision-1');
    assert.equal(res.fallbackUsed, true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
