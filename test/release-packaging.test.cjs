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
