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
