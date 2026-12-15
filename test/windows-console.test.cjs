const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// No imports of the server, patchers or real child_process. Run small
// fragments with fake Windows paths, no apps, registry, services or network.
const source = fs.readFileSync(path.join(__dirname, '..', 'index.js'), 'utf8');
const root = 'C:\\Test Folder\\Features %ENV% & (Preview)';
const exe = root + '\\node.exe';

test('Windows update validation, patch and uninstall call hidden Node directly with literal arguments', () => {
  const calls = [];
  const vars = {
    process: { execPath: exe }, __dirname: root, path: path.win32,
    uninstallerPath: root + '\\uninstaller.cjs', tmpPath: root + '\\pending.tmp.js',
    execFileSync(file, args, options) { calls.push({ file, args: [...args], options }); },
  };
  for (const line of source.split(/\r?\n/)) {
    if (/^\s*execFileSync\(process\.execPath,/.test(line) && /tmpPath|uninstallerPath|auto_patcher\.cjs/.test(line)) {
      vm.runInNewContext(line, vars);
    }
  }
  assert.deepEqual(calls.map(c => c.args), [
    [vars.uninstallerPath, '--from-ui'], ['--check', vars.tmpPath], [root + '\\auto_patcher.cjs'],
  ]);
  for (const { file, options } of calls) {
    assert.equal(file, exe);
    assert.equal(options.windowsHide, true);
    assert.equal(options.stdio, 'ignore');
    assert.ok(!options.shell);
  }
});

test('Concurrent quota requests share one hidden agy.exe invocation and reuse the fresh result', async () => {
  const first = source.indexOf('async function refreshQuotaUsage(');
  const last = source.indexOf('function cleanExportUserText(', first);
  assert.ok(first >= 0 && last > first);
  const calls = [];
  const vars = {
    process: { env: {} }, IS_HEADLESS_SUBAGENT_CALL: false, QUOTA_CMD_TIMEOUT_MS: 20_000,
    QUOTA_SERVER_COOLDOWN_MS: 60_000, quotaNextAllowedAt: 0, quotaRefreshInFlight: null, lastQuotaResult: null,
    resolveAgyBinary: () => root + '\\agy.exe', parseAgyUsageOutput: () => ({ groups: ['test'] }),
    saveQuotaCacheToDisk() {}, execFile(file, args, options, callback) { calls.push({ file, args, options, callback }); },
  };
  const refresh = vm.runInNewContext(source.slice(first, last) + '\nrefreshQuotaUsage', vars);
  const a = refresh({ background: true }), b = refresh();
  assert.equal(calls.length, 1);
  const { file, args, options, callback } = calls[0];
  assert.equal(file, root + '\\agy.exe');
  assert.deepEqual([...args], ['usage', '--json']);
  assert.equal(options.windowsHide, true);
  assert.ok(!options.shell);
  assert.equal(options.env.AGY_CLI_DISABLE_AUTO_UPDATE, 'true');
  assert.ok(options.timeout > 0);
  callback(null, '{}');
  assert.equal((await a).ok, true);
  assert.equal((await b).ok, true);
  assert.equal((await refresh()).cached, true);
  assert.equal(calls.length, 1);
});

test('Issue #25: older agy CLI returning unexpected argument "usage" stops retrying until binary updates', async () => {
  const first = source.indexOf('async function refreshQuotaUsage(');
  const last = source.indexOf('function cleanExportUserText(', first);
  assert.ok(first >= 0 && last > first);
  const calls = [];
  const logs = [];
  let fakeMtime = 1000;
  const vars = {
    process: { env: {} }, IS_HEADLESS_SUBAGENT_CALL: false, QUOTA_CMD_TIMEOUT_MS: 20_000,
    QUOTA_SERVER_COOLDOWN_MS: 60_000, QUOTA_BACKOFF_STEPS_MS: [60_000],
    quotaNextAllowedAt: 0, quotaRefreshInFlight: null, lastQuotaResult: null,
    quotaErrorStreak: 0, quotaLastError: null, lastQuotaForceAt: 0, QUOTA_FORCE_COOLDOWN_MS: 8000,
    fs: { statSync: () => ({ size: 12345, mtimeMs: fakeMtime }) },
    log: (m) => logs.push(m),
    resolveAgyBinary: () => root + '\\agy.exe',
    parseAgyUsageOutput: () => ({ groups: [{ name: 'Gemini', buckets: [] }] }),
    buildQuotaFallbackPayload: (err) => ({ ok: true, available: false, lastError: err }),
    saveQuotaCacheToDisk() {},
    execFile(file, args, options, callback) { calls.push({ file, args, options, callback }); },
  };
  const refresh = vm.runInNewContext(source.slice(first, last) + '\nrefreshQuotaUsage', vars);

  // 1) Old agy.exe fails with unexpected argument "usage"
  const p1 = refresh({ background: true });
  assert.equal(calls.length, 1);
  calls[0].callback(new Error('exit 1'), '', 'Error: unexpected argument "usage".\n');
  const r1 = await p1;
  assert.equal(r1.reason, 'agy_usage_unsupported');
  assert.equal(logs.length, 1);
  assert.ok(!/failed|error/i.test(logs[0]), `Must log a clean non-error notice, got: ${logs[0]}`);

  // 2) Subsequent background poll does NOT spawn agy.exe again or spam logs
  const r2 = await refresh({ background: true });
  assert.equal(r2.reason, 'agy_usage_unsupported');
  assert.equal(calls.length, 1);
  assert.equal(logs.length, 1);

  // 3) Once user runs `agy update` (mtime changes), polling resumes automatically and succeeds
  fakeMtime = 99999;
  const p3 = refresh({ background: true });
  assert.equal(calls.length, 2);
  calls[1].callback(null, '{"groups":[{"name":"Gemini","buckets":[]}]}', '');
  const r3 = await p3;
  assert.equal(r3.available, true);
});
