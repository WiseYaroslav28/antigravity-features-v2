# 🚀 AntiGravity Features (Toolkit) — Multi-Language & UX Suite for Google AntiGravity 2.0

![AntiGravity Features (Toolkit) v3.0](assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v3.3.0-blue.svg)](version.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Target](https://img.shields.io/badge/Google%20AntiGravity-2.0%2B-orange.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#-1-12-languages-with-os-auto-detection--lazy-loading)
[![Zero CDP](https://img.shields.io/badge/Hot--Reload-Zero%20CDP%20Required-10b981.svg)](index.js)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=3LvMOjH44-U)

<p align="center">
  <strong>🌐 README Languages:</strong><br/>
  <strong>English</strong> ·
  <a href="docs/README_RU.md">Русский</a> ·
  <a href="docs/README_ZH_CN.md">简体中文</a> ·
  <a href="docs/README_ZH_TW.md">繁體中文</a> ·
  <a href="docs/README_ES.md">Español</a> ·
  <a href="docs/README_PT_BR.md">Português (BR)</a> ·
  <a href="docs/README_JA.md">日本語</a> ·
  <a href="docs/README_KO.md">한국어</a> ·
  <a href="docs/README_DE.md">Deutsch</a> ·
  <a href="docs/README_FR.md">Français</a> ·
  <a href="docs/README_UK.md">Українська</a> ·
  <a href="docs/README_TR.md">Türkçe</a>
</p>

> **A clean, lightweight, 100% local UI & UX Toolkit for Google AntiGravity 2.0 (Windows, macOS & Linux):**
> **12 interface languages with automatic OS language detection (7,077 terms/locale)**, a **local real-time Chat Context Window Monitor** (miniature topbar progress bar + customizable threshold auto-alert before compaction), **Chat Width Control**, **Chat Message Bookmarks**, **1-Click Markdown Chat Export**, **Multi-Monitor & Tray fixes**, and **Zero-CDP Live Auto-Updates**.
>
> **🇷🇺 Ищете русификатор Google AntiGravity 2.0?** Это тот же проект — теперь выросший до **AntiGravity Features (Toolkit) v3.0**: 100% ручной русский перевод (включая все 116 плагинов и навыки) сохраняется и включается автоматически на русской ОС, плюс добавились ещё 10 языков мира, локальный монитор контекста чата, управление шириной чата, закладки сообщений в чате с подписями и экспорт в Markdown. 👉 [**Читать полную инструкцию на русском**](docs/README_RU.md).

---

## 🎬 1-Minute Live Demo (12 Audio Languages)

[![Watch AntiGravity Features Toolkit v3.0 Demo on YouTube (12 Languages)](https://img.youtube.com/vi/3LvMOjH44-U/maxresdefault.jpg)](https://www.youtube.com/watch?v=3LvMOjH44-U)

*Click to watch on YouTube — native voiceover & subtitles available in all 12 languages.*

---
## 🖼️ Live Interface Previews

### Toolkit Controls, Local Context Monitor & 12-Language Menu
![AntiGravity Features (Toolkit) v3.0 Controls](assets/preview-toolkit.png)

### Live Multi-Language Localization (`RU`, `简体中文`, `日本語`, `Español`)
![Multi-Language Localization RU, ZH-CN, JA, ES](assets/preview-multilang.png)

<details>
<summary>🌍 View more languages (<code>한국어</code>, <code>Deutsch</code>, <code>Français</code>, <code>Português (BR)</code>, <code>繁體中文</code>, <code>Українська</code>, <code>Türkçe</code>)</summary>

![Multi-Language Localization KO, DE, FR, PT-BR](assets/preview-multilang-more.png)

</details>

---

## ✨ What's New in `v3.3.0`

### 1. 🌍 12 Languages with OS Auto-Detection & Lazy Loading
Google AntiGravity 2.0 ships in English only. **AntiGravity Features (Toolkit)** automatically detects your OS language on first launch (`navigator.languages` / `Intl`) — with zero manual setup:
- **Japanese OS** → opens directly in Japanese (`[ EN | JA ▾ ]`)
- **Russian OS** → opens directly in flagship 100%-polished Russian (`[ EN | RU ▾ ]`)
- **English OS** → stays in original English (`[ 🌐 EN ▾ ]`) with all UX Toolkit features active, never forcing translation
- **Instant switching & zero bloat:** non-English locale packs (`7,077` UI & plugin terms each) are loaded lazily on demand and cached in `IndexedDB` — only **one** active language stays in memory.

| Code | Language | README | Coverage |
| :--- | :--- | :--- | :--- |
| `en` | **English** | [README.md](README.md) | Native original + full Toolkit UI |
| `ru` | **Русский** | [docs/README_RU.md](docs/README_RU.md) | Flagship 100% hand-polished UI + 116 Marketplace plugins + dynamic step engine |
| `zh-CN` | **简体中文** | [docs/README_ZH_CN.md](docs/README_ZH_CN.md) | Full UI & plugins dictionary (7,077 terms) + dynamic templates + Toolkit UI |
| `zh-TW` | **繁體中文** | [docs/README_ZH_TW.md](docs/README_ZH_TW.md) | Full UI & plugins dictionary (7,077 terms) + dynamic templates + Toolkit UI |
| `es` | **Español** | [docs/README_ES.md](docs/README_ES.md) | Full UI & plugins dictionary (7,077 terms) + dynamic templates + Toolkit UI |
| `pt-BR` | **Português (BR)** | [docs/README_PT_BR.md](docs/README_PT_BR.md) | Full UI & plugins dictionary (7,077 terms) + dynamic templates + Toolkit UI |
| `ja` | **日本語** | [docs/README_JA.md](docs/README_JA.md) | Full UI & plugins dictionary (7,077 terms) + dynamic templates + Toolkit UI |
| `ko` | **한국어** | [docs/README_KO.md](docs/README_KO.md) | Full UI & plugins dictionary (7,077 terms) + dynamic templates + Toolkit UI |
| `de` | **Deutsch** | [docs/README_DE.md](docs/README_DE.md) | Full UI & plugins dictionary (7,077 terms) + dynamic templates + Toolkit UI |
| `fr` | **Français** | [docs/README_FR.md](docs/README_FR.md) | Full UI & plugins dictionary (7,077 terms) + dynamic templates + Toolkit UI |
| `uk` | **Українська** | [docs/README_UK.md](docs/README_UK.md) | Full UI & plugins dictionary (7,077 terms) + dynamic templates + Toolkit UI |
| `tr` | **Türkçe** | [docs/README_TR.md](docs/README_TR.md) | Full UI & plugins dictionary (7,077 terms) + dynamic templates + Toolkit UI |

---

### 2. 🧠 Local Context Window Monitor (Zero-Lag, Fully Configurable)
Never get blindsided by sudden auto-compaction mid-task again. Reads your active conversation's local `transcript.jsonl` tail on disk in **< 4 ms** (zero server polling, zero lag):
- **Toggleable On/Off** anytime in the Toolkit panel.
- **Inline Miniature Progress Bar** (optional checkbox): sits sleekly right before the language switcher in the topbar (`[ ▓▓▓░░ 42% ]`), with smooth loading shimmer on chat switches, color stages (emerald → amber → coral), and click-to-inspect breakdown anchored cleanly beneath the bar (exact tokens `used / limit`, active model, cache hit rate, last reply tokens, 1-click `Copy /compact`).
- **Customizable Threshold Auto-Alert** (`50%` – `95%`, default `80%`): when the miniature bar is hidden, automatically drops down calmly below the topbar once per fill cycle as your active chat approaches your chosen threshold.

---

### 3. 📐 Chat Layout & Productivity Tools (Things Not in Native Appearance Settings)
AntiGravity already handles color themes & font size natively — so **Toolkit** avoids duplication and adds only what's genuinely missing:
- **Chat Column Width:** switch between `Std`, `960px`, `1200px`, and `Full (94%)` for ultrawide monitors.
- **Chat Message Bookmarks:** hover any of your messages or AI replies and click the bookmark ribbon on the right to save it (with an optional custom label), then jump straight back to any bookmarked topic from the compact bookmark button in the topbar. Toggleable On/Off in Toolkit.
- **1-Click Chat Export to Markdown (`.md`):** exports the full active conversation cleanly from disk (including scrolled-out turns) into a structured Markdown file.
- **UI & OS Fixes:** widened Model Selector panel (prevents truncated model names/badges), multi-monitor window geometry persistence, Windows system tray left-click restore, and safe macOS `codesign` & `mac_updater.cjs` support.

---

### 4. 🛡️ Clean, Safe & 100% Local
- **No proxies, no network interception, no OAuth/account manipulation, zero telemetry.**
- **Zero CDP port required:** hot-reloads over `127.0.0.1:39228` and validates every updated file with V8 syntax checking (`node --check`) before applying.
- **1-click clean uninstall** directly from the topbar Toolkit panel (or 1-line terminal command) restoring factory `app.asar`.

---

## ⚡ 1-Line Installation (Windows, macOS & Linux)

### Option 1 — Terminal (Works even without Git)

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

**macOS & Linux (Debian/Ubuntu, Fedora, Arch, `/opt` & portable — auto-detects `app.asar`, includes macOS `codesign` & Linux `sudo`):**
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

### Option 2 — Ask AntiGravity Itself (Self-Install Prompt)
Paste this into any AntiGravity chat:
- **Windows:**
  > `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS & Linux:**
  > `Install AntiGravity Features (Toolkit) for macOS from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

### 🗑️ Clean Uninstall
Open the **`i`** Toolkit panel → **Updates** tab → **Uninstall toolkit…**, or run:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS & Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

---

## 🗂️ Architecture

| File / Folder | Purpose |
| :--- | :--- |
| [`src/`](src/) + [`build.cjs`](build.cjs) | Modular source (`i18n-core.js`, `helpers.js`, `dict-ui.js`, `dict-plugins.js`, `step-engine.js`, `regex-rules.js`, `dom-engine.js`, `toolkit-features.js`, `topbar-ui.js`, `terminal-boot.js`) assembled with zero dependencies (`npm run build`). |
| [`locales/`](locales/) | Lazy-loaded JSON dictionaries (7,077 terms each) for `zh-CN`, `zh-TW`, `es`, `pt-BR`, `ja`, `ko`, `de`, `fr`, `uk`, `tr` (cached locally in IndexedDB). |
| [`index.js`](index.js) | Local MCP server, GitHub auto-updater, HTTP hot-reload (`/localization.js`), on-demand locale server (`/locales/:lang.json`), local context monitor (`/context-usage`), and Markdown exporter (`/export-chat`) on `127.0.0.1:39228`. |
| [`auto_patcher.cjs`](auto_patcher.cjs) & [`exit_patcher.cjs`](exit_patcher.cjs) | Safe `app.asar` patcher with V8 syntax validation and silent background update swapping. |
| [`mac_updater.cjs`](mac_updater.cjs) | Safe macOS AntiGravity updater with SHA-512 + Google LLC `EQHXZ8M8AV` signature verification and atomic rollback. |
| [`backup_manager.js`](backup_manager.js) | Multi-monitor window position & geometry persistence. |

---

## 💜 Support & Donate

If **AntiGravity Features (Toolkit)** saves you time every day, you can support its development from anywhere in the world:

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Bank Cards (Web):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (Cards & Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Crypto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Author & Contributors

Created by **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Habr](https://habr.com/ru/articles/1104106/) · [VC.ru](https://vc.ru/id6168328/3229744-rusifikator-google-antigravity-2-0-avtoobnovleniem-cherez-mcp)

Special thanks to **[@MrRay57](https://github.com/MrRay57)** for macOS adaptation, `codesign` re-signing, adaptive topbar styling, and [`mac_updater.cjs`](mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)).

Licensed under the [MIT License](LICENSE).
