import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import { watchAgyContext, watchAgyStatus } from '../crossmem_bridge.js';

const parent = '11111111-1111-4111-8111-111111111111';
const side = '22222222-2222-4222-8222-222222222222';

async function until(check) {
  const end = Date.now() + 4000;
  while (!check() && Date.now() < end) await wait(30);
  assert.ok(check(), 'the expected file notification did not arrive');
}

test('two windows share directory handles and the branch query but unsubscribe independently', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-multi-'));
  const summariesFile = path.join(dir, 'conversation_summaries.db');
  const logs = path.join(dir, 'brain', parent, '.system_generated', 'logs');
  fs.mkdirSync(logs, { recursive: true });
  const handles = new Set();
  const watch = fs.watch;
  t.mock.method(fs, 'watch', (...args) => {
    const handle = watch(...args);
    handles.add(handle);
    handle.once('close', () => handles.delete(handle));
    return handle;
  });
  let reads = 0;
  const errors = [], events = [[], []];
  const opts = {
    brainDir: path.join(dir, 'brain'), parentId: parent, convId: parent, summariesFile,
    readChildren: async () => { reads++; return []; }, onError: err => errors.push(err),
  };
  const stop = events.map(list => watchAgyContext({ ...opts, notify: event => list.push(event) }));
  t.after(() => { stop.forEach(close => close()); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); });
  await until(() => handles.size === 2 && reads === 1);
  const file = path.join(logs, 'transcript.jsonl');
  fs.appendFileSync(file, 'a');
  await until(() => events.every(list => list.some(event => event.context)));
  stop[0]();
  assert.equal(handles.size, 2);
  fs.appendFileSync(file, 'b');
  await until(() => events[1].length === 2);
  assert.equal(events[0].length, 1);
  assert.equal(reads, 1);
  stop[1]();
  await until(() => !handles.size);
  assert.deepEqual(errors, []);
});

test('a quiet chat emits nothing and observes new /btw files, rotation and removal', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-context-'));
  const brainDir = path.join(dir, 'brain');
  const summariesFile = path.join(dir, 'conversation_summaries.db');
  const transcript = id => path.join(brainDir, id, '.system_generated', 'logs', 'transcript.jsonl');
  let children = [], reads = 0;
  const events = [], errors = [];
  const start = convId => watchAgyContext({
    brainDir, summariesFile, parentId: parent, convId, since: Date.now() + 60000,
    readChildren: async id => { assert.equal(id, parent); reads++; return children; },
    notify: event => events.push(event), onError: err => errors.push(err),
  });
  let close = start(parent);
  t.after(() => { close(); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); });
  await wait(240);
  assert.deepEqual(events, []);
  assert.equal(reads, 1);
  fs.mkdirSync(path.dirname(transcript(parent)), { recursive: true });
  for (let i = 0; i < 6; i++) fs.appendFileSync(transcript(parent), 'a');
  await until(() => events.length);
  assert.deepEqual(events.splice(0), [{ context: true, branches: false }]);
  fs.writeFileSync(path.join(dir, 'irrelevant'), 'noise');
  fs.writeFileSync(summariesFile, 'unrelated change');
  await until(() => reads > 1);
  assert.deepEqual(events, []);
  children = [side];
  fs.writeFileSync(summariesFile + '-wal', 'branch');
  await until(() => events.length);
  assert.deepEqual(events.splice(0), [{ context: false, branches: true }]);
  fs.mkdirSync(path.dirname(transcript(side)), { recursive: true });
  fs.writeFileSync(transcript(side), 'child');
  await until(() => events.length);
  assert.deepEqual(events.splice(0), [{ context: false, branches: true }]);
  close();
  close = start(side);
  await wait(40);
  fs.writeFileSync(transcript(side) + '.new', 'replacement');
  fs.renameSync(transcript(side) + '.new', transcript(side));
  await until(() => events.length);
  assert.deepEqual(events.splice(0), [{ context: true, branches: true }]);
  fs.unlinkSync(transcript(side));
  await until(() => events.length);
  assert.deepEqual(events.splice(0), [{ context: true, branches: true }]);
  fs.writeFileSync(transcript(side), 'aborted callback');
  close();
  await wait(300);
  assert.deepEqual(errors, []);
  assert.deepEqual(events, []);
});

test('shell changes use a single invalidation and ignore unrelated writes to memory.db', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-shell-'));
  const file = path.join(dir, 'version.json'), database = path.join(dir, 'memory.db');
  let revision = 0, reads = 0, events = 0;
  const errors = [];
  const close = watchAgyStatus({
    files: [file], database,
    revision: () => { reads++; return revision; },
    notify: () => { events++; }, onError: err => errors.push(err),
  });
  t.after(() => { close(); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); });
  fs.appendFileSync(database + '-wal', 'other IDE');
  await until(() => reads > 1);
  assert.equal(events, 0);
  revision++;
  fs.appendFileSync(database + '-wal', 'bookmark');
  await until(() => events === 1);
  fs.writeFileSync(file, '{}');
  fs.writeFileSync(file, '{"version":1}');
  await until(() => events === 2);
  close();
  fs.writeFileSync(file, 'closed');
  await wait(400);
  assert.equal(events, 2);
  assert.deepEqual(errors, []);
});

const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
test('SSE validates both IDs and local origins, releases a disconnected observer, sends only flags', () => {
  // Bind only the route, never import the production server or open a port.
  let subscribed = 0, stopped = 0, notify;
  const bind = new Function('watchAgyContext', 'readSideChatIds', 'ANTIGRAVITY_BRAIN_DIR',
    'ANTIGRAVITY_SUMMARIES_DB', [
      index.match(/const UUID_V4_RE = [^;]+;/)[0],
      'let statusRetry, lastUiHeartbeatAt; function observeHostStatus(){} function stopObservingHostStatus(){}',
      index.slice(index.indexOf('const contextStreams ='), index.indexOf('// Tiny Local HTTP Control Server')),
      index.slice(index.indexOf('function isLocalRequestOriginAllowed'), index.indexOf('function persistHotHandoffNotice')),
      'return { serveContextEvents, contextStreams, closeContextStreams };',
    ].join('\n'));
  const api = bind(opts => { subscribed++; notify = opts.notify; return () => stopped++; }, null, '', '');
  const request = (origin, convId = side, parentId = parent) => {
    const res = Object.assign(new EventEmitter(), {
      body: '', writeHead(code) { this.code = code; return this; },
      write(text) { this.body += text; return true; }, end() { this.writableEnded = true; },
    });
    api.serveContextEvents({ method: 'GET', headers: { origin },
      url: '/api/context-events?host=agy&parentId=' + parentId + '&convId=' + convId }, res);
    return res;
  };
  assert.equal(request('http://localhost.example.org').code, 403);
  assert.equal(request('app://-', '../other').code, 400);
  assert.equal(request('app://-', side, '../other').code, 400);
  assert.equal(subscribed, 0);
  const res = request('app://-');
  try {
    assert.equal(res.code, 200);
    assert.equal(api.contextStreams.size, 1);
    for (const client of api.contextStreams) client.statusChanged();
    assert.match(res.body, /data: {"status":true}/);
    notify({ context: true, branches: false });
    assert.match(res.body, /data: {"context":true,"branches":false}\n\n/);
    assert.ok(!res.body.includes(parent) && !res.body.includes(side));
  } finally { res.emit('close'); }
  const noChat = request('app://-', '', '');
  try {
    assert.equal(noChat.code, 200);
    assert.equal(subscribed, 1);
  } finally { noChat.emit('close'); }
  assert.equal(stopped, 1);
  const a = request('app://-'), b = request('app://-', parent), c = request('app://-', '', '');
  try {
    assert.equal(api.contextStreams.size, 3);
    a.emit('close');
    assert.equal(api.contextStreams.size, 2);
    for (const client of api.contextStreams) client.statusChanged();
    assert.ok(!a.body.includes('status') && b.body.includes('status') && c.body.includes('status'));
  } finally { api.closeContextStreams(); }
  assert.equal(stopped, 3);
  assert.ok(b.writableEnded && c.writableEnded);
  assert.equal(api.contextStreams.size, 0);
  assert.match(index, /function stopAllPrimaryLoops\(\) \{\s+closeContextStreams\(\)/);
});
