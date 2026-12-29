import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import * as agyPorts from '../user_ports.js';

const require = createRequire(import.meta.url);
const agyPortsCjs = require('../user_ports.cjs');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('Issue #42: user_ports ESM, CJS, browser i18n-core, and CrossMem produce bit-identical per-user ports and ownerIds', async () => {
  const i18nSrc = fs.readFileSync(path.join(ROOT, 'src', 'i18n-core.js'), 'utf8');
  const start = i18nSrc.indexOf('function __agyFnv1a32(');
  const end = i18nSrc.indexOf('function __agyResolveBrowserUserKey(');
  assert.ok(start >= 0 && end > start);
  const sandbox = {};
  vm.runInNewContext(i18nSrc.slice(start, end) + '\nthis.compute = __agyComputeUserPortSet;', sandbox);

  let cmPorts = null;
  const cmPath = path.resolve(ROOT, '..', 'crossmem', 'src', 'user_ports.js');
  if (fs.existsSync(cmPath)) {
    cmPorts = await import('file:///' + cmPath.replace(/\\/g, '/'));
  }

  const cases = [
    { platform: 'win32', env: { USERNAME: 'Alice', USERDOMAIN: 'RDS01' } },
    { platform: 'win32', env: { USERNAME: 'Bob', USERDOMAIN: 'RDS01' } },
    { platform: 'win32', env: { USERNAME: 'Acme Dev User', USERDOMAIN: 'DESKTOP-MAIN' } },
    { platform: 'win32', env: { USERNAME: 'Иван Петров', USERDOMAIN: 'WORKGROUP' } },
    { platform: 'linux', env: { USER: 'dev1' } },
    { platform: 'linux', env: { USER: 'dev2' } },
    { platform: 'darwin', env: { USER: 'sharedmac' } },
  ];

  const seenAgyPorts = new Set();
  for (const c of cases) {
    const esm = agyPorts.resolveUserPorts(c);
    const cjs = agyPortsCjs.resolveUserPorts(c);
    const brw = sandbox.compute(esm.userKey, 0);
    assert.deepEqual(cjs, esm);
    assert.equal(brw.agyPort, esm.agyPort);
    assert.equal(brw.corePort, esm.corePort);
    assert.equal(brw.ownerId, esm.ownerId);
    assert.match(esm.ownerId, /^[0-9a-f]{16}$/);
    assert.ok(esm.agyPort >= 39300 && esm.agyPort < 49300);
    assert.equal(esm.corePort, esm.agyPort + 1);
    if (cmPorts) {
      const cm = cmPorts.resolveUserPorts(c);
      assert.deepEqual(cm, esm);
    }
    seenAgyPorts.add(esm.agyPort);
  }
  assert.equal(seenAgyPorts.size, cases.length);
});

test('Issue #42: AntiGravity Features HTTP daemon steps past foreign OS user on port collision without exiting', {
  skip: !fs.existsSync(path.join(ROOT, 'node_modules', '@modelcontextprotocol', 'sdk')),
}, async (t) => {
  const userEnvB = { USERNAME: 'CollisionBob', USERDOMAIN: 'MULTIHOST' };
  const runtimeEnv = {
    USERNAME: userEnvB.USERNAME,
    USERDOMAIN: userEnvB.USERDOMAIN,
    USER: userEnvB.USERNAME,
    LOGNAME: userEnvB.USERNAME,
  };
  const userKeyRuntime = agyPorts.resolveOsUserKey({ platform: process.platform, env: runtimeEnv });
  const expectedRuntimeSlot0 = agyPorts.computeUserPortSetForStep(userKeyRuntime, 0);
  const expectedRuntimeSlot1 = agyPorts.computeUserPortSetForStep(userKeyRuntime, 1);
  const foreignOwnerId = agyPorts.computeOwnerIdFromKey('win32:multihost\\collisionalice');

  // Occupy User B's primary slot0.agyPort BEFORE spawning User B's daemon
  const foreignServer = http.createServer((req, res) => {
    if (req.url && req.url.startsWith('/status')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ version: '5.8.27', ownerId: foreignOwnerId, port: expectedRuntimeSlot0.agyPort }));
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((resolve, reject) => {
    foreignServer.once('error', reject);
    foreignServer.listen(expectedRuntimeSlot0.agyPort, '127.0.0.1', resolve);
  });
  t.after(() => new Promise((r) => foreignServer.close(r)));

  const tmpCmHome = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-multiuser-'));
  t.after(() => { try { fs.rmSync(tmpCmHome, { recursive: true, force: true }); } catch {} });

  const child = spawn(process.execPath, [path.join(ROOT, 'index.js'), '--http-daemon', '--test-minimal'], {
    cwd: ROOT,
    stdio: ['ignore', 'ignore', 'pipe'],
    windowsHide: true,
    env: {
      ...process.env,
      CROSSMEM_HOME: tmpCmHome,
      CROSSMEM_NO_DAEMON: '1',
      CROSSMEM_FIXED_DEFAULT_PORTS: '',
      AGY_FIXED_DEFAULT_PORTS: '',
      AGY_CONTROL_PORT: '',
      ...runtimeEnv,
    },
  });
  t.after(() => { try { child.kill(); } catch {} });

  let statusB = null;
  const deadline = Date.now() + 7000;
  while (Date.now() < deadline) {
    for (const step of [1, 2, 0]) {
      const cand = agyPorts.computeUserPortSetForStep(userKeyRuntime, step);
      try {
        const r = await fetch(`http://127.0.0.1:${cand.agyPort}/status?internal=1`, { signal: AbortSignal.timeout(400) });
        if (r.ok) {
          const d = await r.json();
          if (d?.ownerId === expectedRuntimeSlot0.ownerId) {
            statusB = d;
            break;
          }
        }
      } catch {}
    }
    if (statusB) break;
    await new Promise((r) => setTimeout(r, 150));
  }

  assert.ok(statusB, 'User B daemon must step past foreign user collision and start cleanly');
  assert.equal(statusB.ownerId, expectedRuntimeSlot0.ownerId);
  assert.equal(statusB.port, expectedRuntimeSlot1.agyPort);
  assert.equal(statusB.httpHotReloadUrl, `http://127.0.0.1:${expectedRuntimeSlot1.agyPort}/localization.js`);

  // /localization.js must inject __AGY_RUNTIME_PORTS__ pointing at User B's stepped port
  const locRes = await fetch(`http://127.0.0.1:${expectedRuntimeSlot1.agyPort}/localization.js`);
  assert.equal(locRes.status, 200);
  const locText = await locRes.text();
  assert.ok(locText.startsWith('window.__AGY_RUNTIME_PORTS__ = '), 'must prepend runtime ports banner');
  assert.ok(locText.includes(`"agyPort":${expectedRuntimeSlot1.agyPort}`));
  assert.ok(locText.includes(`"ownerId":"${expectedRuntimeSlot0.ownerId}"`));
});

test('Live upgrade resilience: checkAsarHashAndAutoBuildPatch tracks patcherSha256/locSha256, :39228 bridge stays active, and bundle supports runtime port adoption + Core context fallback', () => {
  const indexSrc = fs.readFileSync(path.join(ROOT, 'index.js'), 'utf8');
  assert.ok(indexSrc.includes('function getCurrentPatchInputHashes()'), 'index.js must hash auto_patcher.cjs and localization_injected.js');
  assert.ok(indexSrc.includes('savedHash.patcherSha256 !== inputHashes.patcherSha256'), 'checkAsarHashAndAutoBuildPatch must detect updated auto_patcher.cjs');
  assert.ok(indexSrc.includes('savedHash.locSha256 !== inputHashes.locSha256'), 'checkAsarHashAndAutoBuildPatch must detect updated localization_injected.js');
  assert.ok(indexSrc.includes('EXPLICIT_CONTROL_PORT === USER_PORTS.agyPort') && indexSrc.includes('CONTROL_PORT !== 39228'), ':39228 compat bridge must not require AGY_HANDOFF_FROM_VER');

  const bundleSrc = fs.readFileSync(path.join(ROOT, 'localization_injected.js'), 'utf8');
  assert.ok(bundleSrc.includes('window.__agy_adopt_runtime_ports ='), 'bundle must expose __agy_adopt_runtime_ports');
  assert.ok(bundleSrc.includes("'/api/status?host=agy&session='"), 'pollContextUsage must fall back to Core Daemon /api/status');
  assert.ok(bundleSrc.includes('adoptCoreContextUsage'), 'toolkit API must expose adoptCoreContextUsage');
  assert.ok(bundleSrc.includes('agyHostOfflineSum'), 'bundled CrossMem UI must include localized host-offline diagnostic message');
});
