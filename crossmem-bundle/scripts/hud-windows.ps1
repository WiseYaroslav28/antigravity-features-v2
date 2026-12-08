param(
  [int]$Port = 39230,
  [string]$LogPath = "",
  [switch]$Pinned,
  [switch]$IncludeTerminals
)

$ErrorActionPreference = 'Continue'
if (-not $LogPath) {
  $LogPath = Join-Path $env:USERPROFILE ".crossmem\locks\hud-companion.log"
}
try {
  $logDir = Split-Path -Parent $LogPath
  if ($logDir -and -not (Test-Path $logDir)) { New-Item -ItemType Directory -Force -Path $logDir | Out-Null }
} catch {}

function Write-HudLog([string]$msg) {
  try {
    $ts = (Get-Date).ToString("HH:mm:ss.fff")
    [System.IO.File]::AppendAllText($LogPath, "[$ts] $msg`r`n", [System.Text.Encoding]::UTF8)
  } catch {}
}

Write-HudLog "Starting unified single-window CrossMem HUD companion (Port=$Port, Pinned=$Pinned, IncludeTerminals=$IncludeTerminals, PS=$($PSVersionTable.PSVersion))"

try {
  Add-Type -AssemblyName System.Windows.Forms
  Add-Type -AssemblyName System.Drawing
} catch {
  Write-HudLog "FATAL WinForms/Drawing load failed: $($_.Exception.Message)"
  exit 1
}

try {
Add-Type -ReferencedAssemblies System.Windows.Forms, System.Drawing @"
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

public static class CrossMemHudWin32 {
  [StructLayout(LayoutKind.Sequential)]
  public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }

  public sealed class TargetMatch {
    public IntPtr Hwnd;
    public string Kind;   // "codex" | "claude" | "terminal"
    public string Title;
    public RECT Rect;
    public float Scale;
    public bool IsForeground;
  }

  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr hWnd, int nIndex);
  [DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr dpiContext);
  [DllImport("user32.dll")] static extern uint GetDpiForWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern int SetWindowRgn(IntPtr hWnd, IntPtr hRgn, bool bRedraw);
  [DllImport("gdi32.dll")] public static extern IntPtr CreateRoundRectRgn(int nLeftRect, int nTopRect, int nRightRect, int nBottomRect, int nWidthEllipse, int nHeightEllipse);

  [DllImport("kernel32.dll", SetLastError=true)]
  static extern IntPtr OpenProcess(uint dwDesiredAccess, bool bInheritHandle, uint dwProcessId);
  [DllImport("kernel32.dll", SetLastError=true)]
  static extern bool CloseHandle(IntPtr hObject);
  [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
  static extern bool QueryFullProcessImageName(IntPtr hProcess, int dwFlags, StringBuilder lpExeName, ref int lpdwSize);

  [DllImport("dwmapi.dll")]
  static extern int DwmGetWindowAttribute(IntPtr hwnd, int dwAttribute, out int pvAttribute, int cbAttribute);

  public static readonly IntPtr HWND_TOPMOST = new IntPtr(-1);
  public const uint SWP_NOSIZE = 0x0001;
  public const uint SWP_NOMOVE = 0x0002;
  public const uint SWP_NOACTIVATE = 0x0010;
  public const uint SWP_FRAMECHANGED = 0x0020;
  public const uint SWP_SHOWWINDOW = 0x0040;
  public const int SW_HIDE = 0;
  public const int GWL_EXSTYLE = -20;
  public const int WS_EX_TOOLWINDOW = 0x00000080;
  public const int WS_EX_APPWINDOW = 0x00040000;
  public const int WS_EX_TRANSPARENT = 0x00000020;
  const uint PROCESS_QUERY_LIMITED_INFORMATION = 0x1000;
  const int DWMWA_CLOAKED = 14;

  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

  public static void EnablePerMonitorDpi() {
    try {
      if (!SetProcessDpiAwarenessContext(new IntPtr(-4))) SetProcessDPIAware();
    } catch {
      try { SetProcessDPIAware(); } catch {}
    }
  }

  public static float GetScaleForWindow(IntPtr hwnd) {
    try {
      uint dpi = GetDpiForWindow(hwnd);
      if (dpi >= 72 && dpi <= 480) return dpi / 96.0f;
    } catch {}
    return 1.0f;
  }

  public static void ApplyRoundRegion(IntPtr hwnd, int left, int top, int right, int bottom, int ellipse) {
    try {
      int l = Math.Max(0, left);
      int t = Math.Max(0, top);
      int r = Math.Max(l + 20, right);
      int b = Math.Max(t + 16, bottom);
      int el = Math.Max(0, Math.Min(ellipse, Math.Min(r - l, b - t)));
      IntPtr rgn = CreateRoundRectRgn(l, t, r + 1, b + 1, el, el);
      if (rgn != IntPtr.Zero) SetWindowRgn(hwnd, rgn, true);
    } catch {}
  }

  public static bool IsCloaked(IntPtr hwnd) {
    try {
      int cloaked = 0;
      if (DwmGetWindowAttribute(hwnd, DWMWA_CLOAKED, out cloaked, sizeof(int)) == 0) return cloaked != 0;
    } catch {}
    return false;
  }

  static readonly Dictionary<uint, string> _exeCache = new Dictionary<uint, string>();
  public static string GetImagePath(uint pid) {
    if (pid == 0) return "";
    string cached;
    if (_exeCache.TryGetValue(pid, out cached)) return cached;
    string result = "";
    IntPtr h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
    if (h != IntPtr.Zero) {
      try {
        var sb = new StringBuilder(512);
        int cap = sb.Capacity;
        if (QueryFullProcessImageName(h, 0, sb, ref cap)) result = sb.ToString();
      } finally {
        CloseHandle(h);
      }
    }
    if (string.IsNullOrEmpty(result)) {
      try { result = Process.GetProcessById((int)pid).ProcessName; } catch {}
    }
    if (_exeCache.Count > 512) _exeCache.Clear();
    _exeCache[pid] = result;
    return result;
  }

  public static string GetTitle(IntPtr hwnd) {
    var sb = new StringBuilder(256);
    GetWindowText(hwnd, sb, 256);
    return sb.ToString();
  }

  public static string ClassifyWindow(IntPtr hwnd, string title, bool includeTerminals) {
    uint pid = 0;
    GetWindowThreadProcessId(hwnd, out pid);
    if (pid == 0) return "";
    string img = GetImagePath(pid);
    string low = (img ?? "").ToLowerInvariant();
    string file = low;
    int slash = low.LastIndexOf('\\');
    if (slash >= 0) file = low.Substring(slash + 1);
    string tLow = (title ?? "").ToLowerInvariant();

    if (file == "antigravity.exe" || file == "antigravity") return "antigravity";
    // Microsoft Store OpenAI Codex Desktop runs its GUI as ChatGPT.exe inside WindowsApps\OpenAI.Codex_*
    if (low.Contains("\\openai.codex")) return "codex";
    if (file == "codex.exe" || file == "codex") return "codex";
    if ((file == "chatgpt.exe" || file == "chatgpt") && tLow.Contains("codex")) return "codex";
    // Anthropic Claude Desktop
    if (low.Contains("\\claude_") || low.Contains("\\anthropicclaude") || file == "claude.exe" || file == "claude") return "claude";
    if (includeTerminals && (file == "windowsterminal.exe" || file == "wt.exe" || file == "windowsterminal" || file == "wt")) return "terminal";
    return "";
  }

  public static IntPtr FindHudBrowserWindow(int browserPid, int port) {
    IntPtr found = IntPtr.Zero;
    string portHint = "127.0.0.1:" + port;
    EnumWindows((hWnd, lParam) => {
      string t = GetTitle(hWnd);
      if (string.IsNullOrEmpty(t)) return true;
      if (t == "CrossMem HUD" || t.StartsWith("CrossMem HUD")) { found = hWnd; return false; }
      if (t.Contains(portHint) || t.StartsWith("127.0.0.1_")) { found = hWnd; return false; }
      if (browserPid > 0) {
        uint pid = 0;
        GetWindowThreadProcessId(hWnd, out pid);
        if ((int)pid == browserPid) {
          var cb = new StringBuilder(64);
          GetClassName(hWnd, cb, 64);
          if (cb.ToString().StartsWith("Chrome_WidgetWin")) { found = hWnd; return false; }
        }
      }
      return true;
    }, IntPtr.Zero);
    return found;
  }

  public static TargetMatch FindBestTarget(IntPtr hudHwnd, bool includeTerminals) {
    IntPtr fgHwnd = GetForegroundWindow();
    var aboveRects = new List<RECT>();
    TargetMatch best = null;

    EnumWindows((hWnd, lParam) => {
      if (hudHwnd != IntPtr.Zero && hWnd == hudHwnd) return true;
      if (!IsWindowVisible(hWnd) || IsIconic(hWnd) || IsCloaked(hWnd)) return true;
      int ex = GetWindowLong(hWnd, GWL_EXSTYLE);
      if ((ex & WS_EX_TRANSPARENT) != 0) return true;

      RECT r;
      if (!GetWindowRect(hWnd, out r)) return true;
      int w = r.Right - r.Left;
      int h = r.Bottom - r.Top;
      if (w < 80 || h < 32) return true;

      var cb = new StringBuilder(64);
      GetClassName(hWnd, cb, 64);
      string cls = cb.ToString();
      if (cls == "Shell_TrayWnd" || cls == "Shell_SecondaryTrayWnd" || cls == "Progman" || cls == "WorkerW" || cls == "Windows.UI.Core.CoreWindow") return true;

      string title = GetTitle(hWnd);
      if (w >= 400 && h >= 220) {
        string kind = ClassifyWindow(hWnd, title, includeTerminals);
        if (kind == "codex" || kind == "claude" || kind == "terminal") {
          float sc = GetScaleForWindow(hWnd);
          // Probe center of Codex/Claude titlebar (matching centered pill placement!)
          int probeX = r.Left + (w / 2);
          int maxRightX = r.Right - (int)Math.Round(270 * sc);
          if (probeX > maxRightX) probeX = Math.Max(r.Left + 80, maxRightX);
          int probeY = r.Top + (int)Math.Round(18 * sc);
          bool occluded = false;
          for (int i = 0; i < aboveRects.Count; i++) {
            RECT ar = aboveRects[i];
            if (probeX >= ar.Left && probeX <= ar.Right && probeY >= ar.Top && probeY <= ar.Bottom) {
              occluded = true;
              break;
            }
          }
          if (!occluded) {
            best = new TargetMatch {
              Hwnd = hWnd, Kind = kind, Title = title, Rect = r, Scale = sc, IsForeground = (hWnd == fgHwnd)
            };
            return false;
          }
        }
      }
      if ((ex & WS_EX_TOOLWINDOW) == 0 && w >= 200 && h >= 120) aboveRects.Add(r);
      return true;
    }, IntPtr.Zero);
    return best;
  }
}
"@
} catch {
  Write-HudLog "FATAL Add-Type failed: $($_.Exception.Message)"
  exit 1
}

[CrossMemHudWin32]::EnablePerMonitorDpi()

$hudUrl = "http://127.0.0.1:$Port"
$pf86 = ${env:ProgramFiles(x86)}
$pf64 = $env:ProgramFiles
$localApp = $env:LOCALAPPDATA
$browserCandidates = @(
  $(if ($pf86) { Join-Path $pf86 "Microsoft\Edge\Application\msedge.exe" }),
  $(if ($pf64) { Join-Path $pf64 "Microsoft\Edge\Application\msedge.exe" }),
  $(if ($localApp) { Join-Path $localApp "Microsoft\Edge\Application\msedge.exe" }),
  $(if ($pf64) { Join-Path $pf64 "Google\Chrome\Application\chrome.exe" }),
  $(if ($pf86) { Join-Path $pf86 "Google\Chrome\Application\chrome.exe" }),
  $(if ($localApp) { Join-Path $localApp "Google\Chrome\Application\chrome.exe" }),
  $(if ($pf64) { Join-Path $pf64 "BraveSoftware\Brave-Browser\Application\brave.exe" })
) | Where-Object { $_ -and (Test-Path $_) }
$browserExe = $browserCandidates | Select-Object -First 1
if (-not $browserExe) {
  Write-HudLog "FATAL No Chromium browser (Edge/Chrome/Brave) found."
  exit 1
}
$profileDir = Join-Path $localApp "CrossMem\hud-profile"
New-Item -ItemType Directory -Force -Path $profileDir | Out-Null

$script:hudProc = $null
$script:hudHwnd = [IntPtr]::Zero
$script:hudVisible = $false
$script:isPinned = [bool]$Pinned
$script:manualHidden = $false
$script:exiting = $false
$script:curMode = "pill"
$script:expandedAtMs = 0
$script:chromeTop = 0
$script:chromeLeft = 0
$script:pillLeft = 0
$script:pillTop = 0
$script:pillWidth = 0
$script:pillHeight = 0
$script:uiReady = $false
$script:lastPosSig = ""
$script:lastRgnSig = ""
$script:lastDockedLog = ""
$script:lastTargetHwnd = [IntPtr]::Zero
$script:failPings = 0
$script:waitLogged = $false

$script:wc = New-Object System.Net.WebClient
$script:wc.Proxy = $null
$script:wc.Encoding = [System.Text.Encoding]::UTF8

function Post-HudJson([string]$path, [string]$json) {
  try {
    $c = New-Object System.Net.WebClient
    $c.Proxy = $null
    $c.Encoding = [System.Text.Encoding]::UTF8
    $c.Headers.Add("Content-Type", "application/json")
    $res = $c.UploadString("$hudUrl$path", "POST", $json)
    $c.Dispose()
    return $res
  } catch {
    return ""
  }
}

function Hide-HudWindow() {
  if ($script:hudHwnd -ne [IntPtr]::Zero -and [CrossMemHudWin32]::IsWindow($script:hudHwnd)) {
    [void][CrossMemHudWin32]::ShowWindow($script:hudHwnd, [CrossMemHudWin32]::SW_HIDE)
  }
  $script:hudVisible = $false
  $script:lastPosSig = ""
}

function Stop-StaleHudBrowser() {
  try {
    $procs = Get-CimInstance Win32_Process -Filter "Name = 'msedge.exe' OR Name = 'chrome.exe' OR Name = 'brave.exe'" -ErrorAction SilentlyContinue |
      Where-Object { $_.CommandLine -and $_.CommandLine.IndexOf('CrossMem\hud-profile', [System.StringComparison]::OrdinalIgnoreCase) -ge 0 -and $_.CommandLine -notlike '*--type=*' }
    foreach ($pr in $procs) {
      try {
        Stop-Process -Id ([int]$pr.ProcessId) -Force -ErrorAction SilentlyContinue
        Write-HudLog "Cleaned stale HUD browser PID=$($pr.ProcessId)"
      } catch {}
    }
    if ($procs) { Start-Sleep -Milliseconds 220 }
  } catch {}
}

function Start-UnifiedHudWindow() {
  if ($script:hudHwnd -ne [IntPtr]::Zero -and [CrossMemHudWin32]::IsWindow($script:hudHwnd)) {
    return $true
  }
  Stop-StaleHudBrowser
  # Send early heartbeat so control server knows companion is alive during Chromium startup
  try { [void]$script:wc.DownloadString("$hudUrl/api/hud/shell-state?hb=1&docked=starting") } catch {}
  # Spawn completely off-screen (-32000,-32000) so the user NEVER sees a stray window or teleport!
  $url = "$hudUrl/?mode=pill"
  $args = @(
    "--app=`"$url`"",
    "--user-data-dir=`"$profileDir`"",
    "--window-position=-32000,-32000",
    "--window-size=500,600",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--disable-background-mode",
    "--disable-features=msEdgeSidebarV2"
  )
  try {
    $script:hudProc = Start-Process -FilePath $browserExe -ArgumentList $args -PassThru
    Write-HudLog "Spawned unified HUD off-screen PID=$($script:hudProc.Id) exe=$browserExe"
  } catch {
    Write-HudLog "ERR Start-Process failed: $($_.Exception.Message)"
    return $false
  }

  $hwnd = [IntPtr]::Zero
  for ($i = 0; $i -lt 60; $i++) {
    Start-Sleep -Milliseconds 120
    [System.Windows.Forms.Application]::DoEvents()
    $bPid = if ($script:hudProc) { [int]$script:hudProc.Id } else { 0 }
    $hwnd = [CrossMemHudWin32]::FindHudBrowserWindow($bPid, $Port)
    if ($hwnd -ne [IntPtr]::Zero) { break }
  }
  if ($hwnd -eq [IntPtr]::Zero) {
    Write-HudLog "ERR Timed out attaching to unified HUD HWND."
    return $false
  }
  $script:hudHwnd = $hwnd
  # Strip taskbar button / Alt+Tab presence BEFORE ever bringing window onto a real monitor
  $ex = [CrossMemHudWin32]::GetWindowLong($hwnd, [CrossMemHudWin32]::GWL_EXSTYLE)
  [void][CrossMemHudWin32]::SetWindowLong($hwnd, [CrossMemHudWin32]::GWL_EXSTYLE, (($ex -bor [CrossMemHudWin32]::WS_EX_TOOLWINDOW) -band (-bnot [CrossMemHudWin32]::WS_EX_APPWINDOW)))

  # Wait briefly (still off-screen!) until hud.html reports exact chromeTop + pillRect
  for ($j = 0; $j -lt 25; $j++) {
    try {
      $raw = $script:wc.DownloadString("$hudUrl/api/hud/shell-state?hb=1")
      $st = $raw | ConvertFrom-Json
      if ($st.uiReady) {
        $script:uiReady = $true
        if ($st.chromeTop -gt 8) { $script:chromeTop = [int]$st.chromeTop }
        if ($st.chromeLeft -ge 0) { $script:chromeLeft = [int]$st.chromeLeft }
        if ($st.pillWidth -gt 80) {
          $script:pillLeft = [int]$st.pillLeft
          $script:pillTop = [int]$st.pillTop
          $script:pillWidth = [int]$st.pillWidth
          $script:pillHeight = [int]$st.pillHeight
        }
        break
      }
    } catch {}
    Start-Sleep -Milliseconds 100
    [System.Windows.Forms.Application]::DoEvents()
  }
  [void][CrossMemHudWin32]::ShowWindow($hwnd, [CrossMemHudWin32]::SW_HIDE)
  $script:hudVisible = $false
  $script:lastPosSig = ""
  $script:lastRgnSig = ""
  Write-HudLog "Unified HUD ready HWND=$hwnd uiReady=$($script:uiReady) chromeTop=$($script:chromeTop) chromeLeft=$($script:chromeLeft) pill=$($script:pillWidth)x$($script:pillHeight)@$($script:pillLeft),$($script:pillTop)"
  return $true
}

[void](Start-UnifiedHudWindow)

# Native System Tray Icon
$bmp = New-Object System.Drawing.Bitmap(16, 16)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::Transparent)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.FillEllipse((New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 79, 70, 229))), 1, 1, 14, 14)
$g.FillEllipse((New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 52, 211, 153))), 5, 5, 6, 6)
$g.Dispose()
$trayIcon = New-Object System.Windows.Forms.NotifyIcon
$trayIcon.Icon = [System.Drawing.Icon]::FromHandle($bmp.GetHicon())
$trayIcon.Text = "CrossMem HUD (Codex / Claude)"
$trayIcon.Visible = $true

$menu = New-Object System.Windows.Forms.ContextMenuStrip
$miToggle = $menu.Items.Add("Показать / Скрыть панель")
$miPin = $menu.Items.Add("Закрепить поверх всех окон")
$miPin.Checked = $script:isPinned
$menu.Items.Add("-") | Out-Null
$miExit = $menu.Items.Add("Выключить CrossMem HUD")

$miToggle.Add_Click({
  $script:manualHidden = -not $script:manualHidden
  if ($script:manualHidden) {
    Hide-HudWindow
  } else {
    $script:isPinned = $true
    $miPin.Checked = $true
  }
})
$miPin.Add_Click({
  $script:isPinned = -not $script:isPinned
  $miPin.Checked = $script:isPinned
  if ($script:isPinned) { $script:manualHidden = $false }
  [void](Post-HudJson "/api/hud/resize" "{`"pinned`":$($script:isPinned.ToString().ToLowerInvariant())}")
})
$miExit.Add_Click({
  if ($script:exiting) { return }
  $script:exiting = $true
  Write-HudLog "Shutting down unified HUD companion."
  [void](Post-HudJson "/api/hud/shutdown" "{}")
  try {
    if ($script:hudHwnd -ne [IntPtr]::Zero -and [CrossMemHudWin32]::IsWindow($script:hudHwnd)) {
      [uint32]$hp = 0
      [void][CrossMemHudWin32]::GetWindowThreadProcessId($script:hudHwnd, [ref]$hp)
      if ($hp -gt 0) {
        $p = Get-Process -Id $hp -ErrorAction SilentlyContinue
        if ($p) { $p.CloseMainWindow() | Out-Null; Start-Sleep -Milliseconds 160; if (-not $p.HasExited) { $p.Kill() } }
      }
    }
    Stop-StaleHudBrowser
  } catch {}
  try { $script:wc.Dispose() } catch {}
  try { $trayIcon.Visible = $false; $trayIcon.Dispose() } catch {}
  [System.Windows.Forms.Application]::Exit()
})
$trayIcon.Add_DoubleClick({ $miToggle.PerformClick() })
$trayIcon.ContextMenuStrip = $menu

function Apply-HudPlacement([int]$x, [int]$y, [int]$winW, [int]$winH, [float]$sc, [int]$cropL, [int]$cropT, [string]$mode) {
  if ($script:hudHwnd -eq [IntPtr]::Zero -or -not [CrossMemHudWin32]::IsWindow($script:hudHwnd)) { return }

  # Compute exact SetWindowRgn clip BEFORE showing the window so ZERO uncropped frames ever appear!
  $rgnL = $cropL
  $rgnT = $cropT
  $rgnR = $winW - $cropL
  $rgnB = $winH - $cropL
  $el = [int][Math]::Round(28 * $sc)

  if ($mode -ne "panel") {
    $pw = if ($script:pillWidth -gt 80) { $script:pillWidth } else { [int][Math]::Round(228 * $sc) }
    $ph = if ($script:pillHeight -gt 16) { $script:pillHeight } else { [int][Math]::Round(28 * $sc) }
    $clientW = [Math]::Max($pw, $winW - ($cropL * 2))
    $pl = if ($script:pillWidth -gt 80 -and ($script:pillLeft + $pw) -le ($clientW + 8)) { $script:pillLeft } else { [int][Math]::Round(($clientW - $pw) / 2.0) }
    $pt = if ($script:pillHeight -gt 16) { $script:pillTop } else { [int][Math]::Round(1 * $sc) }
    $rgnL = $cropL + $pl
    $rgnT = $cropT + $pt
    $rgnR = $rgnL + $pw
    $rgnB = $rgnT + $ph
    $el = $ph
  }

  $posSig = "$x,$y,${winW}x${winH}"
  $rgnSig = "$mode|$rgnL,$rgnT,$rgnR,$rgnB,$el"

  if (-not $script:hudVisible) {
    # Move & crop while still hidden, then show in place (ZERO teleport, ZERO chrome flash!)
    [void][CrossMemHudWin32]::SetWindowPos($script:hudHwnd, [CrossMemHudWin32]::HWND_TOPMOST, $x, $y, $winW, $winH, [CrossMemHudWin32]::SWP_NOACTIVATE)
    [CrossMemHudWin32]::ApplyRoundRegion($script:hudHwnd, $rgnL, $rgnT, $rgnR, $rgnB, $el)
    [void][CrossMemHudWin32]::SetWindowPos($script:hudHwnd, [CrossMemHudWin32]::HWND_TOPMOST, $x, $y, $winW, $winH, ([CrossMemHudWin32]::SWP_NOACTIVATE -bor [CrossMemHudWin32]::SWP_SHOWWINDOW))
    $script:hudVisible = $true
    $script:lastPosSig = $posSig
    $script:lastRgnSig = $rgnSig
    return
  }

  if ($posSig -ne $script:lastPosSig) {
    [void][CrossMemHudWin32]::SetWindowPos($script:hudHwnd, [CrossMemHudWin32]::HWND_TOPMOST, $x, $y, $winW, $winH, [CrossMemHudWin32]::SWP_NOACTIVATE)
    $script:lastPosSig = $posSig
  }
  if ($rgnSig -ne $script:lastRgnSig) {
    [CrossMemHudWin32]::ApplyRoundRegion($script:hudHwnd, $rgnL, $rgnT, $rgnR, $rgnB, $el)
    $script:lastRgnSig = $rgnSig
  }
}

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 140
$timer.Add_Tick({
  if ($script:exiting) { return }

  if ($script:hudHwnd -eq [IntPtr]::Zero -or -not [CrossMemHudWin32]::IsWindow($script:hudHwnd)) {
    $script:hudHwnd = [IntPtr]::Zero
    $script:hudVisible = $false
    return
  }

  $target = [CrossMemHudWin32]::FindBestTarget($script:hudHwnd, [bool]$IncludeTerminals)
  $dockedTag = if ($target) { $target.Kind } elseif ($script:isPinned) { "pinned" } else { "waiting" }
  $reportApp = if ($target) { $target.Kind } else { "" }
  $reportTitle = if ($target) { $target.Title } else { "" }

  $st = $null
  try {
    $qs = "hb=1&fg=$([uri]::EscapeDataString($reportApp))&docked=$([uri]::EscapeDataString($dockedTag))&title=$([uri]::EscapeDataString($reportTitle))"
    $rawJson = $script:wc.DownloadString("$hudUrl/api/hud/shell-state?$qs")
    $st = $rawJson | ConvertFrom-Json
    $script:failPings = 0
    if ($st.wantShutdown) { $miExit.PerformClick(); return }
    if ($null -ne $st.pinned -and ([bool]$st.pinned -ne $script:isPinned)) {
      $script:isPinned = [bool]$st.pinned
      $miPin.Checked = $script:isPinned
    }
    if ($st.uiReady) { $script:uiReady = $true }
    if ($st.chromeTop -gt 8) { $script:chromeTop = [int]$st.chromeTop }
    if ($null -ne $st.chromeLeft -and [int]$st.chromeLeft -ge 0) { $script:chromeLeft = [int]$st.chromeLeft }
    if ($st.pillWidth -gt 80) {
      $script:pillLeft = [int]$st.pillLeft
      $script:pillTop = [int]$st.pillTop
      $script:pillWidth = [int]$st.pillWidth
      $script:pillHeight = [int]$st.pillHeight
    }

    $nextMode = if ($st.mode -eq "panel") { "panel" } else { "pill" }
    if ($nextMode -eq "panel" -and $script:curMode -ne "panel") {
      $script:expandedAtMs = [Environment]::TickCount
    } elseif ($nextMode -eq "pill" -and $script:curMode -eq "panel") {
      # Collapsed via X / Esc / tab click: return keyboard focus gently to Codex/Claude if HUD still held it
      if ([CrossMemHudWin32]::GetForegroundWindow() -eq $script:hudHwnd -and $script:lastTargetHwnd -ne [IntPtr]::Zero -and [CrossMemHudWin32]::IsWindow($script:lastTargetHwnd)) {
        [void][CrossMemHudWin32]::SetForegroundWindow($script:lastTargetHwnd)
      }
    }
    $script:curMode = $nextMode
  } catch {
    $script:failPings++
    if ($script:failPings -ge 10) {
      Write-HudLog "HUD HTTP server unreachable ($($script:failPings)x); exiting companion."
      $miExit.PerformClick()
    }
    return
  }

  # Auto-collapse dropdown panel smoothly when user clicks back inside Codex or another app
  if ($script:curMode -eq "panel" -and $script:hudVisible) {
    $elapsed = [Environment]::TickCount - $script:expandedAtMs
    if ($elapsed -gt 550 -or $elapsed -lt 0) {
      $fg = [CrossMemHudWin32]::GetForegroundWindow()
      if ($fg -ne $script:hudHwnd) {
        [uint32]$fgPid = 0
        [uint32]$hudPid = 0
        [void][CrossMemHudWin32]::GetWindowThreadProcessId($fg, [ref]$fgPid)
        [void][CrossMemHudWin32]::GetWindowThreadProcessId($script:hudHwnd, [ref]$hudPid)
        if ($fgPid -eq 0 -or $fgPid -ne $hudPid) {
          $script:curMode = "pill"
          [void](Post-HudJson "/api/hud/open-tab" '{"tab":""}')
        }
      }
    }
  }

  if ($script:manualHidden) {
    if ($script:hudVisible) { Hide-HudWindow }
    return
  }

  if ($target) {
    $script:lastTargetHwnd = $target.Hwnd
    $sc = [float]$target.Scale
    $cropT = if ($script:chromeTop -gt 8) { $script:chromeTop } else { [int][Math]::Round(36 * $sc) }
    $cropL = [int][Math]::Max(0, [Math]::Min([int][Math]::Round(16 * $sc), $script:chromeLeft))
    $scr = [System.Windows.Forms.Screen]::FromHandle($target.Hwnd)
    $wa = $scr.WorkingArea
    $r = $target.Rect
    $topEdge = [Math]::Max($r.Top, $wa.Top)
    $leftEdge = [Math]::Max($r.Left, $wa.Left)
    $rightEdge = [Math]::Min($r.Right, $wa.Right)
    $tw = [Math]::Max(320, $rightEdge - $leftEdge)

    $panelW = [int][Math]::Round(500 * $sc)
    $panelH = [int][Math]::Round(590 * $sc)
    $visTop = $topEdge + [int][Math]::Round(4 * $sc)
    if ($visTop + $panelH -gt $wa.Bottom - 8) {
      $panelH = [Math]::Max([int][Math]::Round(360 * $sc), $wa.Bottom - $visTop - 10)
    }
    $winW = $panelW + ($cropL * 2)
    $winH = $panelH + $cropT + $cropL

    # SAFE CENTERED PLACEMENT in Codex/Claude titlebar — far away from left menu bar AND far away from right minimize/close!
    $x = $leftEdge + [int][Math]::Round(($tw - $winW) / 2.0)

    # Guard left menu bar ("Файл Правка Вид Справка" ~330 logical px) when window is wide enough
    $pillWEst = if ($script:pillWidth -gt 80) { $script:pillWidth } else { [int][Math]::Round(228 * $sc) }
    $pillOffsetL = [int][Math]::Round(($winW - $pillWEst) / 2.0)
    $minPillX = $leftEdge + [int][Math]::Round(335 * $sc)
    if ($tw -ge [int][Math]::Round(940 * $sc) -and ($x + $pillOffsetL) -lt $minPillX) {
      $x = $minPillX - $pillOffsetL
    }

    # HARD RIGHT SAFETY MARGIN: keep expanded panel's X button at least 195 logical px clear of window right edge (clears — □ × completely!)
    $maxWinRight = $rightEdge - [int][Math]::Round(195 * $sc)
    if ($tw -ge [int][Math]::Round(760 * $sc) -and ($x + $winW) -gt $maxWinRight) {
      $x = $maxWinRight - $winW
    }

    # Final monitor working area clamp
    $x = [Math]::Max($wa.Left + 8, [Math]::Min($wa.Right - $winW - 8, $x))
    $y = $visTop - $cropT

    Apply-HudPlacement $x $y $winW $winH $sc $cropL $cropT $script:curMode

    $sig = "$($target.Kind)@($x,$y,${winW}x${winH},crop=$cropT/$cropL,dpi=$([Math]::Round($sc*100))%)"
    if ($sig -ne $script:lastDockedLog) {
      $script:lastDockedLog = $sig
      Write-HudLog "Docked unified HUD to $sig title='$($target.Title)'"
    }
  } elseif ($script:isPinned) {
    $wa = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
    $sc = [CrossMemHudWin32]::GetScaleForWindow($script:hudHwnd)
    $cropT = if ($script:chromeTop -gt 8) { $script:chromeTop } else { [int][Math]::Round(36 * $sc) }
    $cropL = [int][Math]::Max(0, [Math]::Min([int][Math]::Round(16 * $sc), $script:chromeLeft))
    $winW = [int][Math]::Round(500 * $sc) + ($cropL * 2)
    $winH = [int][Math]::Round(590 * $sc) + $cropT + $cropL
    $x = $wa.Left + [int][Math]::Round(($wa.Width - $winW) / 2.0)
    $y = $wa.Top + [int][Math]::Round(8 * $sc) - $cropT
    Apply-HudPlacement $x $y $winW $winH $sc $cropL $cropT $script:curMode
  } else {
    $fg = [CrossMemHudWin32]::GetForegroundWindow()
    if ($fg -ne $script:hudHwnd) {
      if ($script:hudVisible) { Hide-HudWindow }
    }
    if (-not $script:waitLogged) {
      $script:waitLogged = $true
      Write-HudLog "Waiting for visible Codex or Claude Desktop window."
    }
  }
})
$timer.Start()

[System.Windows.Forms.Application]::Run()
