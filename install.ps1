# ==============================================================================
# Google AntiGravity 2.0 - Automatic Installer for Localization & MCP (v2)
# One-line PowerShell install:
#   irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
# ==============================================================================

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  AntiGravity Features (Toolkit) Installer (Windows)            " -ForegroundColor Cyan
Write-Host "  12 Languages (OS Auto-Detect) + Context Monitor + CrossMem    " -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""

# @electron/asar 4 is an ES module required by auto_patcher.cjs.
$MinimumNodeVersion = [version]'22.12.0'
$NodeVersion = 'not found'
if (Get-Command node -ErrorAction SilentlyContinue) {
    $NodeVersion = & node --version
}
if ($NodeVersion -notmatch '^v(\d+\.\d+\.\d+)$' -or [version]($Matches[1]) -lt $MinimumNodeVersion) {
    throw "Node.js $MinimumNodeVersion or newer is required (found: $NodeVersion). Install Node.js LTS from https://nodejs.org/ and retry in a new PowerShell window."
}

$InstallDir = Join-Path $env:USERPROFILE ".antigravity-features-v2"
if (Test-Path "C:\Antigravity projects\antigravity-features-v2\localization_injected.js") {
    $InstallDir = "C:\Antigravity projects\antigravity-features-v2"
}

Write-Host "[1/4] Downloading / updating files in: $InstallDir" -ForegroundColor Green
if (-not (Test-Path $InstallDir)) {
    New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
}

$ZipUrl = "https://github.com/WiseYaroslav28/antigravity-features-v2/archive/refs/heads/main.zip"
$TempZip = Join-Path $env:TEMP "antigravity-features-v2-main.zip"
$TempExtract = Join-Path $env:TEMP "antigravity-features-v2-extract"

if ($InstallDir -ne "C:\Antigravity projects\antigravity-features-v2") {
    $GitAvailable = Get-Command git -ErrorAction SilentlyContinue
    if ($GitAvailable -and (Test-Path (Join-Path $InstallDir ".git"))) {
        # Reset tracked files to origin/main cleanly so HTTPS auto-updates or npm lockfile edits never break re-installs.
        # Untracked user directories (backups/, node_modules/, crossmem-bundle/, logs) are preserved intact.
        git -C $InstallDir fetch origin main
        if (-not $LASTEXITCODE) { git -C $InstallDir reset --hard FETCH_HEAD }
        if ($LASTEXITCODE) { throw "Failed to update AntiGravity Features via Git." }
    } elseif ($GitAvailable -and -not (Get-ChildItem -LiteralPath $InstallDir -Force | Select-Object -First 1)) {
        git clone https://github.com/WiseYaroslav28/antigravity-features-v2.git $InstallDir
        if ($LASTEXITCODE) { throw "Failed to clone AntiGravity Features repository." }
    } else {
        # Preserve settings and existing install when .git is absent.
        Invoke-WebRequest -Uri $ZipUrl -OutFile $TempZip -UseBasicParsing
        if (Test-Path $TempExtract) { Remove-Item $TempExtract -Recurse -Force }
        Expand-Archive -Path $TempZip -DestinationPath $TempExtract -Force
        Copy-Item -Path (Join-Path $TempExtract "antigravity-features-v2-main\*") -Destination $InstallDir -Recurse -Force
        Remove-Item $TempZip -Force -ErrorAction SilentlyContinue
        Remove-Item $TempExtract -Recurse -Force -ErrorAction SilentlyContinue
    }
}

Write-Host "[2/4] Syncing npm dependencies..." -ForegroundColor Green
Push-Location $InstallDir
try {
npm install --no-audit --no-fund
if ($LASTEXITCODE) { throw "Failed to install AntiGravity Features npm dependencies." }

Write-Host "[3/4] Connecting CrossMem and registering AntiGravity Features..." -ForegroundColor Green
$ConfigPaths = @(
    (Join-Path $env:USERPROFILE ".gemini\config\mcp_config.json"),
    (Join-Path $env:USERPROFILE ".gemini\antigravity\mcp_config.json")
)
node --input-type=module -e "import { installFeaturesIntegration } from './crossmem_bridge.js'; await installFeaturesIntegration(process.cwd(), process.argv.slice(1));" @ConfigPaths
if ($LASTEXITCODE) { throw "Installation incomplete. Check CrossMem download and mcp_config.json." }

Write-Host "[4/4] Building and applying app.asar localization patch..." -ForegroundColor Green
node (Join-Path $InstallDir "auto_patcher.cjs") --once

$AsarPath = Join-Path $env:LOCALAPPDATA "Programs\Antigravity\resources\app.asar"
$PatchedAsar = Join-Path $InstallDir "app.asar.patched"

if (Test-Path $PatchedAsar) {
    Copy-Item $PatchedAsar (Join-Path $env:LOCALAPPDATA "Programs\Antigravity\resources\app.asar.patched") -Force -ErrorAction SilentlyContinue
    $agRunning = Get-Process -Name "Antigravity" -ErrorAction SilentlyContinue
    if ($agRunning) {
        Write-Host "[INFO] AntiGravity is currently running - skipping live app.asar overwrite. Patch will apply automatically on full IDE exit." -ForegroundColor Yellow
        Start-Process -FilePath "node" -ArgumentList "`"$(Join-Path $InstallDir 'exit_patcher.cjs')`"" -WindowStyle Hidden -ErrorAction SilentlyContinue
    } else {
        try {
            Copy-Item $PatchedAsar $AsarPath -Force -ErrorAction Stop
            Write-Host "[OK] app.asar updated successfully!" -ForegroundColor Green
        } catch {
            Write-Host "[INFO] Could not replace app.asar right now - app.asar.patched is staged and will apply on IDE exit." -ForegroundColor Yellow
            Start-Process -FilePath "node" -ArgumentList "`"$(Join-Path $InstallDir 'exit_patcher.cjs')`"" -WindowStyle Hidden -ErrorAction SilentlyContinue
        }
    }
}

# Attempt instant hot-injection via CDP if port 9222 is open
node -e "
  const fs = require('fs');
  const http = require('http');
  const code = fs.readFileSync(process.argv[1], 'utf8');
  http.get('http://127.0.0.1:9222/json', (res) => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', () => {
      try {
        const targets = JSON.parse(data).filter(t => t.type === 'page' && t.webSocketDebuggerUrl);
        let done = 0;
        if (!targets.length) process.exit(0);
        targets.forEach((t, i) => {
          const ws = new WebSocket(t.webSocketDebuggerUrl);
          ws.onopen = () => ws.send(JSON.stringify({ id: i + 1, method: 'Runtime.evaluate', params: { expression: code } }));
          ws.onmessage = () => { ws.close(); if (++done === targets.length) { console.log('[CDP] Localization hot-injected without restart!'); process.exit(0); } };
          ws.onerror = () => process.exit(0);
        });
      } catch (e) { process.exit(0); }
    });
  }).on('error', () => process.exit(0));
" (Join-Path $InstallDir "localization_injected.js")

# Finalize unified CrossMem setup, offline index, Core Daemon, and fresh Setup Wizard
$WizardOpened = $false
$CorePort = "39229"
try {
    $IsInteractiveInstall = [Environment]::UserInteractive -and -not [Console]::IsInputRedirected -and -not $env:CI -and -not $env:CROSSMEM_NON_INTERACTIVE -and $env:CROSSMEM_NO_OPEN -ne '1'
    $PostInstallFlag = if ($IsInteractiveInstall) { '1' } else { '0' }
    $PostOut = & node --input-type=module -e "import { runCrossmemPostInstall } from './crossmem_bridge.js'; const r = runCrossmemPostInstall(process.cwd(), { interactive: process.argv[1] === '1' }); console.log(JSON.stringify(r));" $PostInstallFlag 2>$null
    if ($PostOut -match '"wizardOpened"\s*:\s*true') {
        $WizardOpened = $true
    }
    if ($PostOut -match '"corePort"\s*:\s*(\d+)') {
        $CorePort = $Matches[1]
    }
} catch {}

} finally {
    Pop-Location
}

Write-Host ""
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  [OK] Installation complete! Language switcher & Toolkit ready." -ForegroundColor Green
Write-Host "       OS language is auto-detected on next launch.             " -ForegroundColor Green
if ($WizardOpened) {
    Write-Host "  [OK] Opened 1-minute Setup Wizard (http://127.0.0.1:$CorePort/?view=wizard)" -ForegroundColor Green
} else {
    Write-Host "       Setup Wizard: http://127.0.0.1:$CorePort/?view=wizard" -ForegroundColor White
}
Write-Host "  Star on GitHub:" -ForegroundColor Yellow
Write-Host "     https://github.com/WiseYaroslav28/antigravity-features-v2" -ForegroundColor White
Write-Host "================================================================" -ForegroundColor Cyan
