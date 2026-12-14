# ==============================================================================
# Google AntiGravity 2.0 — Автоматический веб-установщик русификатора и MCP (v2)
# Запуск в 1 строку в PowerShell:
#   irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
# ==============================================================================

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  🚀 AntiGravity Features (Toolkit) v3.0 Installer (Windows)   " -ForegroundColor Cyan
Write-Host "     12 Languages (OS Auto-Detect) + Context Monitor + Chat UX  " -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""

# @electron/asar 4 is an ES module required by auto_patcher.cjs.
$MinimumNodeVersion = [version]'22.12.0'
$NodeVersion = 'не найден'
if (Get-Command node -ErrorAction SilentlyContinue) {
    $NodeVersion = & node --version
}
if ($NodeVersion -notmatch '^v(\d+\.\d+\.\d+)$' -or [version]($Matches[1]) -lt $MinimumNodeVersion) {
    throw "Требуется Node.js $MinimumNodeVersion или новее (сейчас $NodeVersion). Установите Node.js LTS с https://nodejs.org/ и повторите запуск в новом окне PowerShell."
}

$InstallDir = Join-Path $env:USERPROFILE ".antigravity-features-v2"
if (Test-Path "C:\Antigravity projects\antigravity-features-v2\localization_injected.js") {
    $InstallDir = "C:\Antigravity projects\antigravity-features-v2"
}

Write-Host "[1/4] Загрузка / обновление файлов в: $InstallDir" -ForegroundColor Green
if (-not (Test-Path $InstallDir)) {
    New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
}

$ZipUrl = "https://github.com/WiseYaroslav28/antigravity-features-v2/archive/refs/heads/main.zip"
$TempZip = Join-Path $env:TEMP "antigravity-features-v2-main.zip"
$TempExtract = Join-Path $env:TEMP "antigravity-features-v2-extract"

if ($InstallDir -ne "C:\Antigravity projects\antigravity-features-v2") {
    $GitAvailable = Get-Command git -ErrorAction SilentlyContinue
    if ($GitAvailable -and (Test-Path (Join-Path $InstallDir ".git"))) {
        git -C $InstallDir pull origin main --ff-only
        if ($LASTEXITCODE) { throw "Не удалось обновить AntiGravity Features через Git." }
    } elseif ($GitAvailable -and -not (Get-ChildItem -LiteralPath $InstallDir -Force | Select-Object -First 1)) {
        git clone https://github.com/WiseYaroslav28/antigravity-features-v2.git $InstallDir
        if ($LASTEXITCODE) { throw "Не удалось загрузить AntiGravity Features." }
    } else {
        # Сохраняем настройки и существующую установку без .git.
        Invoke-WebRequest -Uri $ZipUrl -OutFile $TempZip -UseBasicParsing
        if (Test-Path $TempExtract) { Remove-Item $TempExtract -Recurse -Force }
        Expand-Archive -Path $TempZip -DestinationPath $TempExtract -Force
        Copy-Item -Path (Join-Path $TempExtract "antigravity-features-v2-main\*") -Destination $InstallDir -Recurse -Force
        Remove-Item $TempZip -Force -ErrorAction SilentlyContinue
        Remove-Item $TempExtract -Recurse -Force -ErrorAction SilentlyContinue
    }
}

Write-Host "[2/4] Установка npm-зависимостей..." -ForegroundColor Green
Push-Location $InstallDir
try {
if (-not (Test-Path (Join-Path $InstallDir "node_modules"))) {
    npm install --no-audit --no-fund
    if ($LASTEXITCODE) { throw "Не удалось установить зависимости AntiGravity Features." }
}
Write-Host "[3/4] Подключение CrossMem и регистрация AntiGravity Features" -ForegroundColor Green
$ConfigPaths = @(
    (Join-Path $env:USERPROFILE ".gemini\config\mcp_config.json"),
    (Join-Path $env:USERPROFILE ".gemini\antigravity\mcp_config.json")
)
node --input-type=module -e "import { installFeaturesIntegration } from './crossmem_bridge.js'; await installFeaturesIntegration(process.cwd(), process.argv.slice(1));" @ConfigPaths
if ($LASTEXITCODE) { throw "Установка не завершена. Проверьте загрузку CrossMem и файл mcp_config.json." }

Write-Host "[4/4] Сборка и применение патча локализации app.asar..." -ForegroundColor Green
node (Join-Path $InstallDir "auto_patcher.cjs") --once

$AsarPath = Join-Path $env:LOCALAPPDATA "Programs\Antigravity\resources\app.asar"
$PatchedAsar = Join-Path $InstallDir "app.asar.patched"

if (Test-Path $PatchedAsar) {
    Copy-Item $PatchedAsar (Join-Path $env:LOCALAPPDATA "Programs\Antigravity\resources\app.asar.patched") -Force -ErrorAction SilentlyContinue
    $agRunning = Get-Process -Name "Antigravity" -ErrorAction SilentlyContinue
    if ($agRunning) {
        Write-Host "[ИНФО] AntiGravity сейчас запущена — не перезаписываем живой app.asar (чтобы не ломать окна из трея). Патч применится автоматически при полном закрытии IDE." -ForegroundColor Yellow
        Start-Process -FilePath "node" -ArgumentList "`"$(Join-Path $InstallDir 'exit_patcher.cjs')`"" -WindowStyle Hidden -ErrorAction SilentlyContinue
    } else {
        try {
            Copy-Item $PatchedAsar $AsarPath -Force -ErrorAction Stop
            Write-Host "[УСПЕХ] app.asar успешно обновлён!" -ForegroundColor Green
        } catch {
            Write-Host "[ИНФО] Не удалось заменить app.asar прямо сейчас — патч app.asar.patched подготовлен и применится при закрытии IDE." -ForegroundColor Yellow
            Start-Process -FilePath "node" -ArgumentList "`"$(Join-Path $InstallDir 'exit_patcher.cjs')`"" -WindowStyle Hidden -ErrorAction SilentlyContinue
        }
    }
}

# Попытка мгновенной горячей инжекции через CDP (если открыт порт 9222)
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
          ws.onmessage = () => { ws.close(); if (++done === targets.length) { console.log('[CDP] Локализация применена на лету без перезапуска!'); process.exit(0); } };
          ws.onerror = () => process.exit(0);
        });
      } catch (e) { process.exit(0); }
    });
  }).on('error', () => process.exit(0));
" (Join-Path $InstallDir "localization_injected.js")

} finally {
    Pop-Location
}

Write-Host ""
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  ✅ Installation complete! Language switcher & Toolkit ready.  " -ForegroundColor Green
Write-Host "  ✅ Установка завершена! Язык ОС определится автоматически.   " -ForegroundColor Green
Write-Host "  ⭐ Star on GitHub / Поставить звезду на GitHub:" -ForegroundColor Yellow
Write-Host "     https://github.com/WiseYaroslav28/antigravity-features-v2" -ForegroundColor White
Write-Host "================================================================" -ForegroundColor Cyan
