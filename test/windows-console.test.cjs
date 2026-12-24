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

test('Issue #26: install.ps1/install.sh use fetch+reset --hard, sync npm deps, have no UTF-8 BOM, and spawnExitPatcher breaks out of Windows Job Object', () => {
  const psRawBuf = fs.readFileSync(path.join(__dirname, '..', 'install.ps1'));
  assert.notEqual(psRawBuf[0], 0xef, 'install.ps1 must NOT start with UTF-8 BOM (breaks irm | iex line 1 in PS 5.1)');
  const psText = psRawBuf.toString('utf8');
  assert.equal([...psText].some(c => c.charCodeAt(0) > 127), false, 'install.ps1 must be pure 7-bit ASCII for PS 5.1 Win-1251/CP936 safety');
  assert.match(psText, /git -C \$InstallDir fetch origin main/);
  assert.match(psText, /git -C \$InstallDir reset --hard FETCH_HEAD/);
  assert.doesNotMatch(psText, /pull origin main --ff-only/);
  assert.doesNotMatch(psText, /if \(-not \(Test-Path \(Join-Path \$InstallDir "node_modules"\)\)\)/);

  const shText = fs.readFileSync(path.join(__dirname, '..', 'install.sh'), 'utf8');
  assert.match(shText, /git -C "\$INSTALL_DIR" fetch origin main/);
  assert.match(shText, /git -C "\$INSTALL_DIR" reset --hard FETCH_HEAD/);
  assert.doesNotMatch(shText, /pull --ff-only/);

  // Verify spawnExitPatcher uses explorer.exe ShellWindows out-of-proc breakaway on Windows
  const spStart = source.indexOf('function spawnExitPatcher(');
  const spEnd = source.indexOf('function inferContextCeiling(', spStart);
  assert.ok(spStart > 0 && spEnd > spStart);
  const spSrc = source.slice(spStart, spEnd);
  assert.match(spSrc, /9BA05972-F6A8-11CF-A442-00A0C90A8F39/);
  assert.match(spSrc, /FindWindowSW\(0, \$null, 8, \[ref\]\$hwnd, 1\)/);
  assert.match(spSrc, /ShellExecute/);
});

test('Issue #27: auto_patcher.cjs extractAsarSafe recovers when factory app.asar.unpacked misses non-essential files', () => {
  const os = require('node:os');
  const patcherSrc = fs.readFileSync(path.join(__dirname, '..', 'auto_patcher.cjs'), 'utf8');
  const fnStart = patcherSrc.indexOf('function toWinLongPath(');
  const fnEnd = patcherSrc.indexOf('async function runUnpatchTo(', fnStart);
  assert.ok(fnStart > 0 && fnEnd > fnStart);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-issue27-'));
  try {
    const mockAsar = {
      extractAll() {
        throw new Error("Unable to extract some files:\n\nError: ENOENT: no such file or directory, open 'app.asar.unpacked\\node_modules\\chrome-devtools-mcp\\skills\\debug-optimize-lcp\\references\\x.md'");
      },
      getRawHeader() {
        return {
          header: {
            files: {
              dist: { files: { 'preload.js': { size: 17, offset: '0' } } },
              node_modules: {
                files: {
                  'chrome-devtools-mcp': {
                    files: {
                      skills: {
                        files: {
                          'SKILL.md': { size: 42, unpacked: true },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        };
      },
      extractFile(_arch, rel) {
        if (rel === 'dist/preload.js') return Buffer.from('console.log("ok")');
        throw new Error('unexpected file: ' + rel);
      },
    };
    const extractAsarSafe = vm.runInNewContext(
      patcherSrc.slice(fnStart, fnEnd) + '\nextractAsarSafe',
      { fs, path, process, console, Buffer, asar: mockAsar }
    );
    const dest = path.join(tmpDir, 'out');
    const res = extractAsarSafe(path.join(tmpDir, 'app.asar'), dest);
    assert.equal(res.skippedUnpacked, 1);
    assert.equal(fs.readFileSync(path.join(dest, 'dist', 'preload.js'), 'utf8'), 'console.log("ok")');
    assert.equal(fs.existsSync(path.join(dest, 'node_modules', 'chrome-devtools-mcp', 'skills', 'SKILL.md')), true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Issue #29: fetchHttpsText uses proxy-aware curl fallback and AutoUpdater logs offline timeouts without error keyword', async () => {
  const fnStart = source.indexOf('function isTransientNetworkErrorMessage(');
  const fnEnd = source.indexOf('const IS_HEADLESS_SUBAGENT_CALL =', fnStart);
  assert.ok(fnStart > 0 && fnEnd > fnStart);
  const curlCalls = [];
  const httpsCalls = [];
  const vars = {
    process: { env: { HTTPS_PROXY: 'http://127.0.0.1:7890' } },
    URL,
    Buffer,
    https: {
      get(url) {
        httpsCalls.push(url);
        const ev = { on() {} };
        return ev;
      },
    },
    execFile(bin, args, opts, cb) {
      curlCalls.push({ bin, args, opts });
      cb(null, '{"version":"5.8.5"}', '');
    },
  };
  const fetchHttpsText = vm.runInNewContext(source.slice(fnStart, fnEnd) + '\nfetchHttpsText', vars);
  const out = await fetchHttpsText('https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/version.json');
  assert.equal(out, '{"version":"5.8.5"}');
  assert.equal(curlCalls.length, 1);
  assert.equal(curlCalls[0].bin, 'curl');
  assert.equal(curlCalls[0].opts.windowsHide, true);
  assert.equal(httpsCalls.length, 0, 'When HTTPS_PROXY is set, curl should run first without waiting for https.get timeout');
  assert.match(source, /\[AutoUpdater\] Update check skipped \(network unreachable or timeout\):/);
});

test('Unified post-install: AntiGravity Features install.ps1/install.sh delegate setup, index, daemon & fresh wizard to CrossMem CLI', async () => {
  const psText = fs.readFileSync(path.join(__dirname, '..', 'install.ps1'), 'utf8');
  const shText = fs.readFileSync(path.join(__dirname, '..', 'install.sh'), 'utf8');
  assert.match(psText, /runCrossmemPostInstall/);
  assert.match(shText, /runCrossmemPostInstall/);

  const { runCrossmemPostInstall } = await import('../crossmem_bridge.js');
  const os = require('node:os');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-postinstall-'));
  try {
    const fakeBinDir = path.join(tmpDir, 'crossmem-bundle', 'bin');
    fs.mkdirSync(fakeBinDir, { recursive: true });
    fs.writeFileSync(path.join(fakeBinDir, 'crossmem.js'), 'console.log("ok");\n');

    const prevCi = process.env.CI;
    delete process.env.CI;
    try {
      const interactiveCalls = [];
      const resInteractive = runCrossmemPostInstall(tmpDir, {
        interactive: true,
        runStep(args) {
          interactiveCalls.push(args);
          if (args[0] === 'wizard') return '{"ok":true,"opened":true}';
          return '{"ok":true}';
        },
      });
      assert.deepEqual(interactiveCalls, [
        ['setup'],
        ['index'],
        ['daemon', 'start'],
        ['wizard', '--if-fresh', '--source', 'agy'],
      ]);
      assert.equal(resInteractive.wizardOpened, true);

      const nonInteractiveCalls = [];
      const resNonInteractive = runCrossmemPostInstall(tmpDir, {
        interactive: false,
        runStep(args) {
          nonInteractiveCalls.push(args);
          return '{"ok":true}';
        },
      });
      assert.deepEqual(nonInteractiveCalls, [['setup'], ['index'], ['daemon', 'start']]);
      assert.equal(resNonInteractive.wizardOpened, false);
    } finally {
      if (prevCi !== undefined) process.env.CI = prevCi;
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Issue #31: memory_vectors resolveNpmInvocation runs node + npm-cli.js directly even with empty Windows PATH', async () => {
  const { resolveNpmInvocation } = await import('../memory_vectors.js');
  const winCli = 'C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js';
  const r = resolveNpmInvocation(['install', '--no-audit', '@huggingface/transformers@^4.3.2'], {
    platform: 'win32',
    execPath: 'C:\\Program Files\\nodejs\\node.exe',
    env: { Path: '' },
    existsSync: (p) => p === winCli,
  });
  assert.equal(r.strategy, 'node-npm-cli');
  assert.equal(r.shell, false);
  assert.equal(r.command, 'C:\\Program Files\\nodejs\\node.exe');
  assert.equal(r.args[0], winCli);
  assert.ok(r.env.PATH.includes('C:\\Program Files\\nodejs'));
});

test('Issue #32: agy CLI sign-in required tracks agyCliAuthState, exposes it in /status, pauses polling for 15m, and resets on login', async () => {
  const first = source.indexOf('async function refreshQuotaUsage(');
  const last = source.indexOf('function cleanExportUserText(', first);
  assert.ok(first >= 0 && last > first);
  assert.ok(source.includes('agyCliAuthState,') && source.includes("agyCliAuthRequired: agyCliAuthState === 'sign_in_required'"),
    '/status must expose agyCliAuthState and agyCliAuthRequired for CrossMem diagnostics');
  const toolkitSrc = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'toolkit-features.js'), 'utf8');
  assert.ok(toolkitSrc.includes('shared.quotaSignInAgy') && toolkitSrc.includes('shared.quotaUpdateAgyCli'),
    'toolkit-features.js quota popover must show localized agy login / update hints');
  const calls = [];
  const logs = [];
  const vars = {
    process: { env: {} }, IS_HEADLESS_SUBAGENT_CALL: false, QUOTA_CMD_TIMEOUT_MS: 20_000,
    QUOTA_SERVER_COOLDOWN_MS: 60_000, QUOTA_BACKOFF_STEPS_MS: [60_000],
    quotaNextAllowedAt: 0, quotaRefreshInFlight: null, lastQuotaResult: null,
    quotaErrorStreak: 0, quotaLastError: null, lastQuotaForceAt: 0, QUOTA_FORCE_COOLDOWN_MS: 8000,
    agyCliAuthState: 'unknown',
    fs: { statSync: () => ({ size: 12345, mtimeMs: 1000 }) },
    log: (m) => logs.push(m),
    resolveAgyBinary: () => root + '\\agy.exe',
    parseAgyUsageOutput: () => ({ description: 'Pro', groups: [{ name: 'Gemini', buckets: [] }] }),
    buildQuotaFallbackPayload: (err, _s, _l, retryAfterMs) => ({ ok: true, available: false, lastError: err, retryAfterMs }),
    saveQuotaCacheToDisk() {},
    execFile(file, args, options, callback) { calls.push({ file, args, options, callback }); },
  };
  const refresh = vm.runInNewContext(source.slice(first, last) + '\nrefreshQuotaUsage', vars);

  const p1 = refresh({ background: true });
  assert.equal(calls.length, 1);
  calls[0].callback(new Error('exit 1'), '', 'Error: Please sign in to view account usage. Launch the CLI without arguments to sign in.\n');
  const r1 = await p1;
  assert.equal(r1.reason, 'agy_sign_in_required');
  assert.equal(r1.retryAfterMs, 15 * 60_000);
  assert.equal(vars.agyCliAuthState, 'sign_in_required');
  assert.equal(logs.length, 1);
  assert.ok(!/failed|error/i.test(logs[0]), `Must log a clean non-error notice, got: ${logs[0]}`);

  // Subsequent background poll stays paused within 15m window and preserves agy_sign_in_required reason
  const r2 = await refresh({ background: true });
  assert.equal(calls.length, 1);
  assert.equal(logs.length, 1);
  assert.equal(r2.reason, 'agy_sign_in_required');

  // After user signs in and clicks Refresh (force: true), agyCliAuthState flips cleanly to 'ok'
  const p3 = refresh({ force: true });
  assert.equal(calls.length, 2);
  calls[1].callback(null, '{"groups":[]}', '');
  const r3 = await p3;
  assert.equal(r3.available, true);
  assert.equal(vars.agyCliAuthState, 'ok');
});

test('Issue #11: quota and auto_patcher --build-only error logs include stdout/timeout/exit code instead of bare Command failed', async () => {
  // 1) Verify auto_patcher --build-only callback reads (err, stdout, stderr) and formats code/timeout/tail cleanly
  assert.ok(source.includes("auto_patcher.cjs'), '--build-only'], { windowsHide: true, timeout: 120_000 }, async (err, stdout, stderr) =>"),
    'auto_patcher --build-only execFile callback must inspect stdout and stderr');
  assert.ok(source.includes("err.killed ? 'timeout(120s)' : ''"),
    'auto_patcher --build-only error log must report 120s timeout explicitly');

  // 2) Verify refreshQuotaUsage detects sign-in message printed to stdout AND reports timeout when stderr/stdout are empty
  const first = source.indexOf('async function refreshQuotaUsage(');
  const last = source.indexOf('function cleanExportUserText(', first);
  const calls = [];
  const logs = [];
  const vars = {
    process: { env: {} }, IS_HEADLESS_SUBAGENT_CALL: false, QUOTA_CMD_TIMEOUT_MS: 20_000,
    QUOTA_SERVER_COOLDOWN_MS: 60_000, QUOTA_BACKOFF_STEPS_MS: [60_000],
    quotaNextAllowedAt: 0, quotaRefreshInFlight: null, lastQuotaResult: null,
    quotaErrorStreak: 0, quotaLastError: null, lastQuotaForceAt: 0, QUOTA_FORCE_COOLDOWN_MS: 8000,
    agyCliAuthState: 'unknown',
    fs: { statSync: () => ({ size: 12345, mtimeMs: 1000 }) },
    log: (m) => logs.push(m),
    resolveAgyBinary: () => root + '\\agy.exe',
    parseAgyUsageOutput: () => ({ description: 'Pro', groups: [] }),
    buildQuotaFallbackPayload: (err, _s, _l, retryAfterMs) => ({ ok: true, available: false, lastError: err, retryAfterMs }),
    saveQuotaCacheToDisk() {},
    execFile(file, args, options, callback) { calls.push({ file, args, options, callback }); },
  };
  const refresh = vm.runInNewContext(source.slice(first, last) + '\nrefreshQuotaUsage', vars);

  const pTimeout = refresh({ force: true });
  const timeoutErr = Object.assign(new Error('Command failed: agy.exe usage --json'), { killed: true, code: null });
  calls[0].callback(timeoutErr, '', '');
  const rTimeout = await pTimeout;
  assert.ok(/timeout \(20s\)/i.test(rTimeout.lastError), `Expected timeout (20s) in detail, got: ${rTimeout.lastError}`);

  const pStdoutSignIn = refresh({ force: true });
  calls[1].callback(new Error('Command failed: agy.exe usage --json'), 'Please sign in to view account usage.\n', '');
  const rStdout = await pStdoutSignIn;
  assert.equal(rStdout.reason, 'agy_sign_in_required');
  assert.equal(vars.agyCliAuthState, 'sign_in_required');
});

test('Issue #35: refreshQuotaUsage classifies Google Eligibility check failed as agy_region_blocked with 10m backoff', async () => {
  const first = source.indexOf('async function refreshQuotaUsage(');
  const last = source.indexOf('function cleanExportUserText(', first);
  const calls = [];
  const logs = [];
  const vars = {
    process: { env: {} }, IS_HEADLESS_SUBAGENT_CALL: false, QUOTA_CMD_TIMEOUT_MS: 20_000,
    QUOTA_SERVER_COOLDOWN_MS: 60_000, QUOTA_BACKOFF_STEPS_MS: [60_000],
    quotaNextAllowedAt: 0, quotaRefreshInFlight: null, lastQuotaResult: null,
    quotaErrorStreak: 0, quotaLastError: null, lastQuotaForceAt: 0, QUOTA_FORCE_COOLDOWN_MS: 8000,
    agyCliAuthState: 'unknown',
    fs: { statSync: () => ({ size: 12345, mtimeMs: 2000 }) },
    log: (m) => logs.push(m),
    resolveAgyBinary: () => root + '\\agy.exe',
    parseAgyUsageOutput: () => ({ description: 'Pro', groups: [] }),
    buildQuotaFallbackPayload: (err, _s, _l, retryAfterMs) => ({ ok: true, available: false, lastError: err, retryAfterMs }),
    saveQuotaCacheToDisk() {},
    execFile(file, args, options, callback) { calls.push({ file, args, options, callback }); },
  };
  const refresh = vm.runInNewContext(source.slice(first, last) + '\nrefreshQuotaUsage', vars);

  const p1 = refresh({ background: true });
  assert.equal(calls.length, 1);
  calls[0].callback(new Error('exit 1'), '', 'Error: Eligibility check failed: Post "https://daily-cloudcode-pa.googleapis.com/v1internal:loadCodeAssist": region blocked\n');
  const r1 = await p1;
  assert.equal(r1.reason, 'agy_region_blocked');
  assert.equal(r1.retryAfterMs, 10 * 60_000);
  assert.equal(vars.agyCliAuthState, 'region_blocked');
  assert.equal(logs.length, 1);

  // Subsequent background poll stays paused within 10m window and keeps agy_region_blocked reason
  const r2 = await refresh({ background: true });
  assert.equal(calls.length, 1);
  assert.equal(logs.length, 1);
  assert.equal(r2.reason, 'agy_region_blocked');

  // After switching VPN and clicking Refresh (force: true), state recovers cleanly to 'ok'
  const p3 = refresh({ force: true });
  assert.equal(calls.length, 2);
  calls[1].callback(null, '{"groups":[]}', '');
  const r3 = await p3;
  assert.equal(r3.available, true);
  assert.equal(vars.agyCliAuthState, 'ok');
});

test('Issue #38: refreshQuotaUsage logs explicit recovery milestone after transient timeout & auto_patcher retries locked tempDir rmSync', async () => {
  const first = source.indexOf('async function refreshQuotaUsage(');
  const last = source.indexOf('function cleanExportUserText(', first);
  assert.ok(first >= 0 && last > first);
  const calls = [];
  const logs = [];
  let stdinEnded = 0;
  const vars = {
    process: { env: {} }, IS_HEADLESS_SUBAGENT_CALL: false, QUOTA_CMD_TIMEOUT_MS: 20_000,
    QUOTA_SERVER_COOLDOWN_MS: 60_000, QUOTA_BACKOFF_STEPS_MS: [60_000, 120_000, 300_000],
    quotaNextAllowedAt: 0, quotaRefreshInFlight: null, lastQuotaResult: null,
    quotaErrorStreak: 0, quotaLastError: null, lastQuotaForceAt: 0, QUOTA_FORCE_COOLDOWN_MS: 8000,
    agyCliAuthState: 'unknown',
    fs: { statSync: () => ({ size: 12345, mtimeMs: 3000 }) },
    log: (m) => logs.push(m),
    resolveAgyBinary: () => root + '\\agy.exe',
    parseAgyUsageOutput: () => ({ description: 'Pro', groups: [] }),
    buildQuotaFallbackPayload: (err, _s, _l, retryAfterMs) => ({ ok: true, available: false, lastError: err, retryAfterMs }),
    saveQuotaCacheToDisk() {},
    execFile(file, args, options, callback) {
      calls.push({ file, args, options, callback });
      return { stdin: { end() { stdinEnded++; } } };
    },
  };
  const refresh = vm.runInNewContext(source.slice(first, last) + '\nrefreshQuotaUsage', vars);

  // 1) Transient timeout logs #1 failure and closes child stdin immediately
  const p1 = refresh({ background: true });
  assert.equal(stdinEnded, 1);
  const timeoutErr = Object.assign(new Error('Command failed: agy.exe usage --json'), { killed: true });
  calls[0].callback(timeoutErr, '', '');
  await p1;
  assert.equal(vars.quotaErrorStreak, 1);
  assert.match(logs[0], /\[Quota\] agy usage failed \(#1/);

  // 2) Subsequent success logs explicit recovery milestone (zero error keywords)
  const p2 = refresh({ force: true });
  calls[1].callback(null, '{"groups":[]}', '');
  const r2 = await p2;
  assert.equal(r2.available, true);
  assert.equal(vars.quotaErrorStreak, 0);
  assert.match(logs[1], /\[Quota\] agy usage recovered after 1 retry attempt\(s\)\./);
  assert.doesNotMatch(logs[1], /\b(?:error|fail(?:ed|ure)?)\b/i);

  // 3) Verify auto_patcher.cjs uses removeDirWithRetrySync after saving patch-hash.json
  const apSrc = fs.readFileSync(path.join(__dirname, '..', 'auto_patcher.cjs'), 'utf8');
  assert.match(apSrc, /function removeDirWithRetrySync\(/);
  const hashSaveIdx = apSrc.indexOf("Saved patch SHA-256 hash:");
  const tempCleanIdx = apSrc.indexOf("removeDirWithRetrySync(tempDir, { swallowOnFinalBusy: true });", hashSaveIdx);
  assert.ok(hashSaveIdx > 0 && tempCleanIdx > hashSaveIdx, 'tempDir cleanup must run AFTER patch-hash.json is written');
});
