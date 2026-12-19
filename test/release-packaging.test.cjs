const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');
const minimum = JSON.parse(read('package-lock.json')).packages['node_modules/@electron/asar'].engines.node;

test('installers share a non-destructive MCP writer and require a usable CrossMem release', async t => {
    for (const script of [read('install.sh'), read('install.ps1')]) {
        assert.match(script, /await installFeaturesIntegration\(process\.cwd\(\), process\.argv\.slice\(1\)\)/);
        assert.doesNotMatch(script, /let cfg = \{ mcpServers: \{\} \}/);
    }
    const { installFeaturesIntegration } = await import('../crossmem_bridge.js');
    const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'features-mcp-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const modern = path.join(dir, 'folder with spaces', 'mcp_config.json');
    const legacy = path.join(dir, 'legacy.json');
    fs.mkdirSync(path.dirname(modern));
    fs.writeFileSync(path.join(dir, 'version.json'), JSON.stringify({ crossmemVersion: '1.12.2' }));
    const original = { other: true, mcpServers: { crossmem: { command: 'node', args: ['crossmem.js'] }, custom: { command: 'example' } } };
    const content = '\uFEFF' + JSON.stringify(original);
    fs.writeFileSync(modern, content);
    const run = (ok = true) => installFeaturesIntegration(dir, [modern, legacy], async (cwd, version) => {
        assert.equal(cwd, dir);
        assert.equal(version, '1.12.2');
        return { ok };
    });
    await assert.rejects(run(false), /CrossMem installation failed/);
    await assert.rejects(run(), /missing bin/);
    const bin = path.join(dir, 'crossmem-bundle', 'bin', 'crossmem.js');
    fs.mkdirSync(path.dirname(bin), { recursive: true });
    fs.writeFileSync(bin, '');
    assert.ok(!fs.existsSync(legacy));
    assert.equal(fs.readFileSync(modern, 'utf8'), content);
    for (const broken of ['{', 'null', '{"mcpServers":[]}']) {
        fs.writeFileSync(legacy, broken);
        await assert.rejects(run(), /Invalid mcp_config/);
        assert.equal(fs.readFileSync(legacy, 'utf8'), broken);
        assert.equal(fs.readFileSync(modern, 'utf8'), content);
    }
    const disabled = '{"mcpServers":{"antigravity-features-v2":{"disabled":true}}}';
    fs.writeFileSync(legacy, disabled);
    assert.deepEqual((await run()).map(x => x.changed), [true, false]);
    const updated = JSON.parse(fs.readFileSync(modern, 'utf8'));
    const entry = updated.mcpServers['antigravity-features-v2'];
    assert.equal(entry.command, process.execPath);
    assert.deepEqual(entry.args, [path.join(dir, 'index.js')]);
    delete updated.mcpServers['antigravity-features-v2'];
    assert.deepEqual(updated, original);
    assert.equal(fs.readFileSync(legacy, 'utf8'), disabled);
    assert.deepEqual((await run()).map(x => x.changed), [false, false]);
    const backups = fs.readdirSync(path.dirname(modern)).filter(f => f.includes('.features-bak-'));
    assert.equal(backups.length, 1);
    assert.equal(fs.readFileSync(path.join(path.dirname(modern), backups[0]), 'utf8'), content);
});

test('Features #18, #19, #21: install repairs a missing CrossMem server and respects custom or disabled entries', async t => {
    const { installFeaturesIntegration } = await import('../crossmem_bridge.js');
    const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'features registration-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const bin = path.join(dir, 'crossmem-bundle', 'bin', 'crossmem.js');
    fs.mkdirSync(path.dirname(bin), { recursive: true });
    fs.writeFileSync(bin, '');
    fs.writeFileSync(path.join(dir, 'version.json'), JSON.stringify({ crossmemVersion: '1.12.2' }));
    const modern = path.join(dir, 'mcp_config.json');
    const legacy = path.join(dir, 'legacy.json');
    const install = () => installFeaturesIntegration(dir, [modern, legacy], async () => ({ ok: true }));
    const readServers = file => JSON.parse(fs.readFileSync(file, 'utf8')).mcpServers;
    const toolkit = { command: process.execPath, args: [path.join(dir, 'index.js')] };
    fs.writeFileSync(modern, JSON.stringify({ mcpServers: { 'antigravity-features-v2': toolkit } }));
    assert.deepEqual((await install()).map(v => v.changed), [true, true]);
    for (const file of [modern, legacy]) {
        assert.deepEqual(readServers(file).crossmem, { command: process.execPath, args: [bin] });
        assert.deepEqual(readServers(file)['antigravity-features-v2'], toolkit);
    }
    assert.deepEqual((await install()).map(v => v.changed), [false, false]);
    for (const entry of [{ disabled: true }, { enabled: false }, { serverUrl: 'http://localhost:1234' }]) {
        fs.writeFileSync(legacy, JSON.stringify({ mcpServers: { crossmem: entry } }));
        fs.writeFileSync(modern, '{}');
        await install();
        assert.equal(readServers(modern).crossmem, undefined);
        assert.deepEqual(readServers(legacy).crossmem, entry);
    }
});

test('Features removal leaves standalone CrossMem servers intact in both fallback scripts and the main uninstaller', () => {
    const vm = require('node:vm');
    const root = path.resolve('fixture toolkit');
    const file = path.join(root, '.gemini', 'config', 'mcp_config.json');
    const main = read('uninstaller.cjs');
    const scripts = [main.slice(main.indexOf('function unregisterMcpConfigs()'), main.indexOf('function prepareCleanAsar')) + 'unregisterMcpConfigs()'];
    for (const script of ['uninstall.sh', 'uninstall.ps1']) {
        const source = read(script);
        const start = source.indexOf('const fs = require(');
        const end = source.indexOf('} catch (e) {}', start);
        assert.ok(start >= 0 && end > start);
        scripts.push(source.slice(start, end) + '} catch (e) { throw e; }');
    }
    for (const script of scripts) {
        for (const local of [true, false]) {
            const crossmem = { args: [path.join(root, local ? 'crossmem-bundle' : 'standalone', 'bin', 'crossmem.js')] };
            let data = JSON.stringify({ mcpServers: { crossmem, 'antigravity-features-v2': {}, other: {} } });
            const io = { existsSync: f => f === file, readFileSync: () => data, writeFileSync: (f, raw) => { data = raw; } };
            vm.runInNewContext(script, { fs: io, require: name => name === 'path' ? path : io, path, os: { homedir: () => root },
                isDryRun: false, INSTALL_DIR: root, process: { argv: ['node', file, root] } });
            assert.deepEqual(JSON.parse(data).mcpServers, local ? { other: {} } : { crossmem, other: {} });
        }
    }
});

test('both release branches ship standalone install and removal scripts', () => {
    const workflow = read('.github/workflows/release.yml');
    assert.match(workflow, /node --test .*test\/context-menu-encoding\.test\.cjs/);
    assert.doesNotMatch(workflow, /install_on_new_pc\.bat/);
    const sections = workflow.split(/gh release (?:upload|create) /);
    assert.equal(sections.length, 3);
    for (const name of ['install.ps1', 'uninstall.ps1', 'install.sh', 'uninstall.sh']) {
        assert.ok(read(name).length);
        for (const section of sections.slice(1)) assert.ok(section.includes(' ' + name + ' \\'), name);
    }
});

// Execute only the version check with a mock node function. No installer
// entry point, download, dependency installation or real profile is used.
function preflight(file, end) {
    const text = read(file);
    const start = text.indexOf('# @electron/asar');
    const stop = text.indexOf(end);
    assert.ok(start >= 0 && stop > start);
    const script = text.slice(start, stop);
    assert.equal(minimum, '>=22.12.0');
    assert.ok(script.includes(minimum.slice(2)));
    return script;
}

const windows = process.platform === 'win32';
const bash = windows ? path.join(process.env.ProgramFiles, 'Git', 'bin', 'bash.exe') : 'bash';
const powershell = windows ? 'powershell.exe' : 'pwsh';
function check(shell, args) {
    for (const version of ['', 'v20.19.0', 'v22.11.9', 'v22.12.0', 'v24.0.0']) {
        const result = spawnSync(shell, args, {
            encoding: 'utf8', timeout: 15000, windowsHide: true,
            env: { ...process.env, TEST_NODE_VERSION: version },
        });
        assert.ifError(result.error);
        const allowed = version === 'v22.12.0' || version === 'v24.0.0';
        assert.equal(result.status, allowed ? 0 : 1, version + ': ' + result.stderr);
        if (!allowed) assert.match(result.stderr, /22\.12\.0/);
    }
}

test('Bash rejects missing and old Node before installation', { skip: windows && !fs.existsSync(bash) }, () => {
    const script = preflight('install.sh', 'REPO_URL=');
    check(bash, ['--noprofile', '--norc', '-c', [
        'set -e', 'PATH=""', 'if [[ -n "$TEST_NODE_VERSION" ]]; then node() { echo "$TEST_NODE_VERSION"; }; fi',
        script, 'echo ok',
    ].join('\n')]);
});

test('PowerShell rejects missing and old Node before installation', { skip: !windows && !process.env.GITHUB_ACTIONS }, () => {
    const script = preflight('install.ps1', '$InstallDir = Join-Path');
    check(powershell, ['-NoProfile', '-NonInteractive', '-Command', [
        '$ErrorActionPreference = "Stop"', '$env:PATH = ""',
        'if ($env:TEST_NODE_VERSION) { function node { $env:TEST_NODE_VERSION } }',
        script, 'Write-Output ok',
    ].join('\n')]);
});


test('autoHealBundledCrossmemMcpOnce repairs missing crossmem once per version and respects manual user removal', async t => {
    const { autoHealBundledCrossmemMcpOnce } = await import('../crossmem_bridge.js');
    const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'features-autoheal-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const bin = path.join(dir, 'crossmem-bundle', 'bin', 'crossmem.js');
    fs.mkdirSync(path.dirname(bin), { recursive: true });
    fs.writeFileSync(bin, '');
    fs.writeFileSync(path.join(dir, 'crossmem-bundle', 'package.json'), JSON.stringify({ version: '1.12.3' }));
    const mcpFile = path.join(dir, 'mcp_config.json');
    const locksDir = path.join(dir, 'locks');
    const toolkit = { command: process.execPath, args: [path.join(dir, 'index.js')] };
    fs.writeFileSync(mcpFile, JSON.stringify({ mcpServers: { 'antigravity-features-v2': toolkit } }));

    const r1 = autoHealBundledCrossmemMcpOnce(dir, null, { force: true, files: [mcpFile], locksDir });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.deepEqual(JSON.parse(fs.readFileSync(mcpFile, 'utf8')).mcpServers.crossmem, { command: process.execPath, args: [bin] });

    // User later removes crossmem manually -> same version marker prevents re-adding behind their back
    fs.writeFileSync(mcpFile, JSON.stringify({ mcpServers: { 'antigravity-features-v2': toolkit } }));
    const r2 = autoHealBundledCrossmemMcpOnce(dir, null, { force: true, files: [mcpFile], locksDir });
    assert.equal(r2.skipped, 'already_checked');
    assert.equal(JSON.parse(fs.readFileSync(mcpFile, 'utf8')).mcpServers.crossmem, undefined);
});

test('read_conversation_turns enforces maxChars budget and marks truncated turns', () => {
    const code = read('index.js');
    const start = code.indexOf('export function formatConversationTurnsResponse(');
    const end = code.indexOf('\nserver.tool(\n  "read_conversation_turns"', start);
    assert.ok(start > 0 && end > start);
    const fnSrc = code.slice(start, end).replace(/^export\s+/, '');
    const formatFn = new Function(fnSrc + '\nreturn formatConversationTurnsResponse;')();
    const sample = {
        title: 'Demo Chat',
        totalTurns: 4,
        turns: [
            { role: 'user', stepIndex: 1, time: '2026-12-14T03:00:00Z', text: 'A'.repeat(300) },
            { role: 'assistant', stepIndex: 2, time: '2026-12-14T03:01:00Z', text: 'B'.repeat(400) },
            { role: 'user', stepIndex: 3, time: '2026-12-14T03:02:00Z', text: 'C'.repeat(400) },
        ],
    };
    const res = formatFn('00000000-0000-4000-8000-000000000001', sample, 550);
    assert.equal(res.truncated, true);
    assert.equal(res.returnedTurns, 2);
    assert.match(res.text, /truncated at maxChars=550/);
    assert.match(res.text, /\[clipped\]/);
    assert.doesNotMatch(res.text, /CCCCCCCC/);
});

test('surviving --http-daemon re-checks app.asar after AntiGravity updates and ignores internal /status probes', () => {
    const code = read('index.js');
    // 1. /api/adopt-parent must re-verify app.asar when a newly launched IDE reconnects to a surviving daemon
    const adoptBlock = code.slice(code.indexOf("if (reqPath === '/api/adopt-parent')"), code.indexOf('const sanitizeAgyDiagText'));
    assert.match(adoptBlock, /checkAsarHashAndAutoBuildPatch\(\{\s*trigger:\s*'adopt_parent'\s*\}\)/);
    // 2. startPrimaryLoops must poll ASAR_PATH stat signature periodically
    const loopsBlock = code.slice(code.indexOf('function startPrimaryLoops()'));
    assert.match(loopsBlock, /checkAsarHashAndAutoBuildPatch\(\{\s*trigger:\s*'periodic_asar_watch'\s*\}\)/);
    // 3. /status must NOT update lastUiHeartbeatAt on internal probes or requests without UI markers
    const statusBlock = code.slice(code.indexOf("if (reqPath === '/status')"), code.indexOf('const localInfo = getLocalVersionInfo();', code.indexOf("if (reqPath === '/status')")));
    assert.match(statusBlock, /isInternalProbe/);
    assert.match(statusBlock, /if \(!isInternalProbe && hasUiMarker\)\s*\{\s*lastUiHeartbeatAt = Date\.now\(\);/);
    assert.match(code, /\/status\?internal=1/);
    // 4. Unpatched app.asar on disk must require live SSE stream (contextStreams.size > 0), never stale heartbeat
    const rebuildBlock = code.slice(code.indexOf('function rebuildPatchedAsarInBackground('), code.indexOf('async function checkAndApplyGithubUpdate('));
    assert.match(rebuildBlock, /directlyPatched\s*\?\s*\(contextStreams\.size > 0 \|\| \(Date\.now\(\) - lastUiHeartbeatAt\) < 15000\)\s*:\s*\(contextStreams\.size > 0\)/);
    // 5. trackTimer(...) must only exist inside startPrimaryLoops(), never leaked into helper functions
    const loopsStart = code.indexOf('function startPrimaryLoops()');
    const loopsEnd = code.indexOf('\nconst ANTIGRAVITY_WIN_AUMID =', loopsStart);
    assert.ok(loopsStart > 0 && loopsEnd > loopsStart);
    assert.doesNotMatch(code.slice(0, loopsStart) + code.slice(loopsEnd), /\btrackTimer\s*\(/);
});

test('auto_patcher.cjs isolates tempDir per PID and matches AntiGravity 2.40.1 anchors', () => {
    const patcher = read('auto_patcher.cjs');
    // Per-PID tempDir avoids race conditions during simultaneous auto-update + hot-handoff rebuilds
    assert.match(patcher, /temp_patcher_asar_\$\{process\.pid\}/);
    // dist/utils.js plugin:// subframe patch must match both legacy win.loadURL(url) and 2.40.1 loadHubWindowUrl(...)
    const hubLoadMatch = patcher.match(/const hubLoadRe = (\/.*\/);/);
    assert.ok(hubLoadMatch, 'hubLoadRe must be defined');
    const hubLoadRe = new RegExp(hubLoadMatch[1].slice(1, -1));
    assert.ok(hubLoadRe.test('    void win.loadURL(url);'));
    assert.ok(hubLoadRe.test('    void loadHubWindowUrl(win, url, { skipBootstrapMint });'));
    // dist/updater.js macOS hooks must match both legacy and 2.40.1 multi-line autoInstallOnAppQuit + async quitAndInstall
    const autoInstallMatch = patcher.match(/const autoInstallRe = (\/.*\/);/);
    assert.ok(autoInstallMatch, 'autoInstallRe must be defined');
    const autoInstallRe = new RegExp(autoInstallMatch[1].slice(1, -1));
    assert.ok(autoInstallRe.test('electron_updater_1.autoUpdater.autoInstallOnAppQuit = electron_1.app.isPackaged;'));
    assert.ok(autoInstallRe.test("electron_updater_1.autoUpdater.autoInstallOnAppQuit =\n        electron_1.app.isPackaged && process.platform !== 'win32';"));
    const quitMatch = patcher.match(/const quitAndInstallRe = (\/.*\/);/);
    assert.ok(quitMatch, 'quitAndInstallRe must be defined');
    const quitRe = new RegExp(quitMatch[1].slice(1, -1));
    assert.ok(quitRe.test('function quitAndInstall() {'));
    assert.ok(quitRe.test('async function quitAndInstall(isSilent = false) {'));
    // dist/ipcHandlers.js maximize guard must match both legacy height: 30 and 2.40.1 dynamic height spread
    assert.match(patcher, /height !== undefined \\\? \\\{ height \\\} : \\\{\\\}/);
});

const hasMcpSdk = fs.existsSync(path.join(__dirname, '..', 'node_modules', '@modelcontextprotocol', 'sdk'));
test('live HTTP daemon serves /status and /api/adopt-parent without crashing', { skip: !hasMcpSdk }, async t => {
    const net = require('node:net');
    const { spawn } = require('node:child_process');
    const port = await new Promise((resolve, reject) => {
        const srv = net.createServer();
        srv.listen(0, '127.0.0.1', () => {
            const p = srv.address().port;
            srv.close(() => resolve(p));
        });
        srv.on('error', reject);
    });
    const child = spawn(process.execPath, [
        path.join(__dirname, '..', 'index.js'),
        '--http-daemon', '--test-minimal', '--port', String(port), '--watch-pid', String(process.pid)
    ], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    let stderr = '';
    child.stderr.on('data', d => { stderr += String(d); });
    t.after(() => { try { child.kill(); } catch {} });

    let ready = false;
    for (let i = 0; i < 40; i++) {
        try {
            const r = await fetch(`http://127.0.0.1:${port}/status?internal=1`);
            if (r.ok) {
                const st = await r.json();
                assert.equal(st.isHttpDaemon, true);
                ready = true;
                break;
            }
        } catch {}
        if (child.exitCode !== null) break;
        await new Promise(r => setTimeout(r, 100));
    }
    assert.ok(ready, `HTTP daemon failed to serve /status (exit=${child.exitCode}, stderr=${stderr})`);
    const stUi = await fetch(`http://127.0.0.1:${port}/status?ver=5.7.9`);
    assert.equal(stUi.status, 200);
    const adopt = await fetch(`http://127.0.0.1:${port}/api/adopt-parent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pid: process.pid }),
    });
    assert.equal(adopt.status, 200);
    const adoptJson = await adopt.json();
    assert.equal(adoptJson.ok, true);
    const packRes = await fetch(`http://127.0.0.1:${port}/locales/packs/pack-ru.json?rev=9`);
    assert.equal(packRes.status, 200);
    const packJson = await packRes.json();
    assert.ok(Array.isArray(packJson.templates) && packJson.templates.length >= 1000);
    assert.ok(packJson.blocks && Object.keys(packJson.blocks).length >= 1500);
    assert.equal(child.exitCode, null, `HTTP daemon exited unexpectedly: ${stderr}`);
});

test('Issues #33 & #34: AutoUpdater unwraps Node AggregateError and Linux exit_patcher guards root EACCES', () => {
    const vm = require('node:vm');
    const idx = read('index.js');
    const start = idx.indexOf('function formatNetworkError(err)');
    const end = idx.indexOf('function hasEnvProxyConfig()', start);
    assert.ok(start >= 0 && end > start, 'formatNetworkError / isTransientNetworkErrorMessage must exist in index.js');
    const fnSrc = idx.slice(start, end) + '\n({ formatNetworkError, isTransientNetworkErrorMessage })';
    const { formatNetworkError, isTransientNetworkErrorMessage } = vm.runInNewContext(fnSrc, {});

    // Node 22/26 Happy-Eyeballs AggregateError has empty .message === ""
    const agg = new AggregateError([
        Object.assign(new Error(''), { code: 'ETIMEDOUT' }),
        Object.assign(new Error(''), { code: 'ECONNREFUSED' }),
    ], '');
    const formatted = formatNetworkError(agg);
    assert.match(formatted, /ETIMEDOUT/);
    assert.match(formatted, /ECONNREFUSED/);
    assert.equal(isTransientNetworkErrorMessage(agg), true);
    assert.equal(isTransientNetworkErrorMessage(new Error('SyntaxError: unexpected token')), false);

    // index.js passes full error object into isTransientNetworkErrorMessage & guards non-writable Linux app.asar
    assert.match(idx, /if \(!isTransientNetworkErrorMessage\(directErr\)\) throw directErr;/);
    assert.match(idx, /else if \(isTransientNetworkErrorMessage\(err\)\)/);
    assert.match(idx, /fs\.accessSync\(ASAR_PATH,\s*fs\.constants\.W_OK\)/);

    // exit_patcher.cjs exits immediately on Linux EACCES/EPERM and supports pkexec on explicit --restart
    const ep = read('exit_patcher.cjs');
    assert.match(ep, /execFileSync\('pkexec',\s*\['cp',\s*PATCHED_PATH,\s*ASAR_PATH\]/);
    assert.match(ep, /if \(isLinux && \(err\.code === 'EACCES' \|\| err\.code === 'EPERM'\)\)/);
});
