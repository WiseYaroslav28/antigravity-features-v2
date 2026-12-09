# 🚀 AntiGravity Features (Toolkit) — Multi-Language, Memory & AI Suite for Google AntiGravity 2.0

![AntiGravity Features (Toolkit) v5.0](assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.0.1-blue.svg)](version.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Target](https://img.shields.io/badge/Google%20AntiGravity-2.0%2B-orange.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#-3-12-languages-with-os-auto-detection--lazy-loading)
[![Zero CDP](https://img.shields.io/badge/Hot--Reload-Zero%20CDP%20Required-10b981.svg)](index.js)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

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

> **A clean, lightweight, 100% local modular UI, Cross-IDE Memory & AI Toolkit for Google AntiGravity 2.0 (Windows, macOS & Linux):**
> **Built-in [CrossMem v1.0.1](https://github.com/WiseYaroslav28/crossmem)** (**AI Project Memory / Chronicle** with 2-Tier Lossless Progressive Disclosure, delta-only `PreInvocation`, **Full Project vs This Chat** isolation & Codex/Claude sources + **Smart `/compact` prep** with media recognition), **4-Layer Hybrid Chat Search** (`Ctrl+Shift+F` + SQLite `FTS5 BM25+` + Relation Graph + optional offline ONNX Vectors + `gemini-decision-1` Rerank), **Unified 3-Standard Model Hub** (Google Gemini API with 2-col `RPD|RPM`, OpenAI-compatible / local Ollama / NVIDIA NIM, Anthropic Claude), **Dual `5h/1w` Model Quota Bars** (by [@BasimovIF-AI](https://github.com/BasimovIF-AI)), **12 interface languages with OS auto-detection (9,270+ terms/locale)**, **AntiGravity Wrapped 2026**, **Local `/guide` handbook**, **Context X-Ray**, **Bookmarks**, **1-Click Markdown Export**, and **Zero-CDP Live Auto-Updates**.
>
> **🇷🇺 Ищете русификатор, поиск и память для Google AntiGravity 2.0?** Это тот же проект — теперь **AntiGravity Features (Toolkit) v5.0** (модульная архитектура + встроенный [**CrossMem v1.0.1**](https://github.com/WiseYaroslav28/crossmem) «Память проекта / Летописец» с режимами **Весь проект / Только чат** и источниками Codex/Claude, **Умное сжатие чата** перед `/compact`, единый центр **Модели** с 3 стандартами Gemini / OpenAI / Anthropic, двойные шкалы квот **5h/1w** и автовосстановление патча после обновлений AntiGravity `44.9.1`). 👉 [**Читать полную инструкцию на русском**](docs/README_RU.md).

---

## 🎬 Full Walkthrough v3.9 (12 Audio Languages & Subtitles)

[![Watch AntiGravity Features Toolkit Demo on YouTube (12 Languages)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

*Click to watch on YouTube — native voiceover & subtitles available in all 12 languages.*

---
## 🖼️ Live Interface Previews

### Toolkit Controls, Local Context Monitor & 12-Language Menu
![AntiGravity Features (Toolkit) Controls](assets/preview-toolkit.png)

### Live Multi-Language Localization (`RU`, `简体中文`, `日本語`, `Español`)
![Multi-Language Localization RU, ZH-CN, JA, ES](assets/preview-multilang.png)

<details>
<summary>🌍 View more languages (<code>한국어</code>, <code>Deutsch</code>, <code>Français</code>, <code>Português (BR)</code>, <code>繁體中文</code>, <code>Українська</code>, <code>Türkçe</code>)</summary>

![Multi-Language Localization KO, DE, FR, PT-BR](assets/preview-multilang-more.png)

</details>

---

## ✨ What's New in `v5.0` (Why We Jumped from `v3.11` → `v5.0`)

`v5.0` is a **major architectural leap**: the toolkit now runs on a clean modular registry ([`modules.json`](modules.json)) with the full cross-IDE [**CrossMem v1.0.1**](https://github.com/WiseYaroslav28/crossmem) memory engine bundled right inside (`crossmem-bundle/`), zero external installation required.

### 🚦 What Is Enabled by Default vs Optional

| Module / Feature | Default | API Key Needed? | Node.js |
| :--- | :---: | :---: | :---: |
| **12-Language UI Localization** (OS auto-detect) | ✅ **On** | No (`0` keys) | `20+` |
| **Context X-Ray, Bookmarks, Chat Width, MD Export** | ✅ **On** | No (`0` keys) | `20+` |
| **AntiGravity Wrapped 2026** + **Local `/guide` (12 langs)** | ✅ **On** | No (`0` keys) | `20+` |
| **Smart Chat Search** (`Ctrl+Shift+F`, SQLite `FTS5` + Relation Graph) | ✅ **On** | No (`0` keys) | `20+` *(cross-IDE `22.5+`)* |
| **Model Quota Indicator (`5h / 1w`)** via `agy usage --json` (PR #10) | ✅ **On** | No (`0` tokens) | `20+` |
| **Smart Chat Compact** (thesis picker before `/compact` + media L0) | ✅ **On** *(button ready)* | 🤖 Yes (for AI theses) | `>= 22.5.0` |
| **Project Memory / Chronicle (CrossMem)** — auto cards & hook injection | ⚪ **Off** *(opt-in)* | 🤖 Yes *(free Gemini / Ollama / OpenAI / Claude)* | `>= 22.5.0` |
| **Offline ONNX Semantic Vectors** (`e5-small` / `EmbeddingGemma`) | ⚪ **Off** *(opt-in)* | No (local ONNX) | `20+` |

*(On Node 20, all core UI/localization/quota/X-Ray features keep working normally; CrossMem shows a clear prompt to upgrade to Node `>= 22.5.0` for built-in `node:sqlite`.)*

### Highlights of `v5.0.0 – v5.0.1`
- **🧠 Project Memory / Chronicle (Bundled CrossMem v1.0.1):** 3-plane topic memory (`Focus · Background · Later · Archive`) stored locally in `~/.crossmem/memory.db` (shared across **AntiGravity, Codex Desktop & Claude Desktop/Code**). Features **2-Tier Lossless Progressive Disclosure**, **delta-only `PreInvocation` hook** (`0` extra tokens on unchanged turns), 1-click **Full Project / This Chat** isolation toolbar + external IDE chips (`Codex`, `Claude`), live **👁 Agent Context Inspector**, write-side anti-hijack guards (`coherence_gate`, `lockIdentity`, `wrong_target`), `[PLAN]` vs implemented anti-hallucination rule, and clean **empty welcome-screen state** (no unrelated `No workspace` cards or hourglass when no chat is open).
- **✂️ Smart Chat Compact:** reviews your active conversation before `/compact`, extracts atomic theses + lazy media summaries (`L0 + link`), and lets you choose what to keep, shorten, or drop.
- **🤖 Unified 3-Standard Model Hub (`(i) → AI`):** one place for **Google Gemini API** (multi-key pool + 2-column `RPD | RPM` `<progress>` tracking with Pacific Time reset), **OpenAI-compatible / Local PC** (OpenRouter, NVIDIA NIM / Nemotron, DeepSeek, Ollama, LM Studio), and **Anthropic Claude**.
- **📊 Dual Stacked `5h / 1w` Model Quota Bars (by [@BasimovIF-AI](https://github.com/BasimovIF-AI)):** crisp emerald (`5h`) + indigo (`1w`) stacked bars next to the model selector with instant updates on model switch (`MutationObserver`).
- **🛡️ Windows AntiGravity `44.9.1` Patch-Survival Fix + 12-Language OS Notification:** fixed the `taskkill /T` self-kill bug in `exit_patcher.cjs`, added atomic `app.asar.patched` staging + 4× SHA-256 verification, and added a gentle 1-time native OS notification in your language whenever AntiGravity updates and waits for a full tray quit.
- **🔌 Standalone CrossMem for Codex / Claude (without AntiGravity):** [`WiseYaroslav28/crossmem`](https://github.com/WiseYaroslav28/crossmem) includes its own bilingual local Web UI (`127.0.0.1:39229`), `install.ps1`/`install.sh`, and 1-prompt zero-terminal agent installer (`INSTALL.md`).

---

## 🛟 Troubleshooting: Plugin Disappeared After an AntiGravity Update?

When official Google AntiGravity updates itself (e.g. `44.9.1`), it replaces `app.asar` with a fresh unpatched copy — **your `mcp_config.json`, settings, bookmarks, and memory DB are NOT erased**, so **you usually do NOT need to reinstall**:

1. **Automatic self-recovery (recommended):** open AntiGravity, wait **~30 seconds** so the background MCP server (`index.js`) auto-downloads `v5.0` and builds `app.asar.patched`, then **fully quit AntiGravity from the system tray** (right-click tray icon → **Quit**; clicking `×` only minimizes to tray!) and reopen it.
2. **If `autoUpdate` was disabled or it still looks unpatched:** run the 1-line installer below (all settings, API keys, and `~/.crossmem/memory.db` stay intact).

---

## ✨ Core Features (from `v3.x` → `v5.0`)

### 0. 🎄 AntiGravity Wrapped 2026 — 100% Local Year in Review (`1080×1920 PNG`)
Click **✨ Wrapped 2026 — Year in Review** inside **`(i) → Info`** (opens `http://127.0.0.1:39228/wrapped` in your browser; zero overhead in the IDE — [`wrapped_stats.js`](wrapped_stats.js) loads lazily on demand):
- **13 interactive mobile-first story slides** across **all 12 UI languages**: active hours & quick guess quiz, first prompt of 2026, 12-month activity heatmap & longest streak, 24h coding clock + **Twin City on Earth**, swipeable **Top 5 Projects collector deck**, **Top AI Model**, total tokens + **prompt cache hit rate** + auto-compacts survived, thermal **API value receipt**, agent toolbox & subagents, top languages & files from Memory Graph, playful **Prompt Age & Developer Archetype**.
- **Privacy-Safe `1080×1920 PNG` Share Card** in **4 color themes** (*Prism Dark, Acid Lime, Solar Sunset, Ultraviolet*) — hides project names and prompts by default so it's safe to post to X / Telegram / Reddit / LinkedIn.
- **Fast & Incremental:** skips giant tool outputs during streaming and caches per-file summaries in `backups/wrapped-cache-v1.json` (first scan of 2,000+ chats in seconds, reopens in ~150 ms). Secret-like tokens are redacted automatically.

---

### 1. 🔍 4-Layer Hybrid Chat Search & Cross-Chat Agent Memory (`Ctrl+Shift+F` / `⌘⇧F` + MCP)
Find anything across **thousands of past AntiGravity conversations** in milliseconds — and let AntiGravity's own AI agents recall past decisions automatically instead of grepping raw transcript files:
- **Layer 1 — Smart SQLite `FTS5 BM25+` (always on, ~15–55 ms):** RU/EN stemming, stopword filtering, `AND → OR` fallback, recency & workspace boost, and full history search even inside giant >32 MB chats.
- **Layer 2 — Local Conversation Relation Graph ([`memory_graph.js`](memory_graph.js)):** builds in **~0.5 s** across 2,000+ chats (~3 ms lookup, ~1.2 MB SQLite DB) — links chats by shared edited files, code symbols, direct `conversation://` citations, and same-project sessions. Surfaces *"Related to this chat"* in `Ctrl+Shift+F` and via MCP `get_related_conversations`.
- **Layer 3 — Optional Local ONNX Semantic Vectors ([`memory_vectors.js`](memory_vectors.js)):** **0 MB base bloat** (installed on demand into isolated `backups/vector-runtime/` only when toggled ON, 1-click removal). Choose **Fast (`multilingual-e5-small`, ~130 MB)** or **Accurate (`EmbeddingGemma 300M`, ~210 MB)** for synonym & cross-lingual `RU↔EN` search fused via calibrated **Hybrid RRF**.
- **Layer 4 — Optional Cross-Encoder Search Reranker:** re-scores top-12 candidates in a single `gemini-decision-1` pass (`1 request / search`) for maximum conceptual precision.
- **Auto-Synced Global Skill ([`antigravity-memory`](skills/antigravity-memory/SKILL.md)):** automatically teaches every AntiGravity agent to use `search_conversations`, `get_related_conversations`, and `read_conversation_turns` with progressive retrieval.

---

### 2. ⚡ BYOK Gemini Decisions (`gemini-decision-1` — 10,000 Free Checks/Day, 0 Output Tokens)
Paste your own free Google AI Studio key in the **AI** tab of the `(i)` menu ([`byok_decisions.js`](byok_decisions.js)):
- **Up to 1,000 parallel typed questions in ONE call (`1 RPD`, `0` output tokens):** `noul` (calibrated Yes/No probability), `choice` (2–255 classes), and `score` (2–255 ordered rubric levels) over up to **256K multimodal input tokens** (text, logs, code diffs, local PNG/JPG/WebP screenshots, PDFs, audio/video).
- **MCP Tools + Auto-Synced Skill ([`antigravity-decisions`](skills/antigravity-decisions/SKILL.md)):** exposes `gemini_decide` and `gemini_decision_status` so AI agents offload rubric grading, visual QA, and triage without spending main AntiGravity quota.
- **Built-in Quota Guard & Multi-Key Pool:** tracks per-key daily usage with exact **00:00 America/Los_Angeles (PT)** reset, 60 s sliding `RPM`/`TPM` windows, configurable daily soft cap (`5k / 9.5k / 25k / 100k`), and optional **Failover** / **Round-robin** switching with automatic `429` cooldown.
- **Local-Only Security:** API keys are stored strictly server-side in `.gitignore`'d `backups/byok-secrets.json` (`0600`), never stored in `localStorage`/cookies, and never exposed in plaintext to the UI or agents.
- **Not just for search — 1-click prompt examples inside `(i) → AI`:** ask any agent directly in chat:
  - *"Read the `antigravity-decisions` skill, check my quota via `gemini_decision_status`, and suggest which checks in this project to offload to `gemini_decide`."*
  - *"Audit my current `git diff` in one `gemini_decide` call: leaked API keys, SQL injection, debug logs, breaking API changes, and quality score 1–5."*
  - *"Check `screenshot.png` directly from disk via `gemini_decide` (no base64): overlapping text, readable contrast, primary CTA visibility."*
  - *"Run a checklist on `contract.pdf` in one `gemini_decide` call: auto-renewal, penalties, IP ownership, hidden fees, risk score 1–5."*

---

### 3. 🌍 12 Languages with OS Auto-Detection & Lazy Loading
Google AntiGravity 2.0 ships in English only. **AntiGravity Features (Toolkit)** automatically detects your OS language on first launch (`navigator.languages` / `Intl`) — with zero manual setup:
- **Japanese OS** → opens directly in Japanese (`[ EN | JA ▾ ]`)
- **Russian OS** → opens directly in flagship 100%-polished Russian (`[ EN | RU ▾ ]`)
- **English OS** → stays in original English (`[ 🌐 EN ▾ ]`) with all UX, Search & AI Toolkit features active, never forcing translation
- **Instant switching & zero bloat:** non-English locale packs (`9,270+` UI & plugin terms each) are loaded lazily on demand and cached in `IndexedDB` — only **one** active language stays in memory.

| Code | Language | README | Coverage |
| :--- | :--- | :--- | :--- |
| `en` | **English** | [README.md](README.md) | Native original + full Toolkit UI |
| `ru` | **Русский** | [docs/README_RU.md](docs/README_RU.md) | Flagship 100% hand-polished UI + 116 Marketplace plugins + dynamic step engine |
| `zh-CN` | **简体中文** | [docs/README_ZH_CN.md](docs/README_ZH_CN.md) | Full UI & plugins dictionary (9,270+ terms) + dynamic templates + Toolkit UI |
| `zh-TW` | **繁體中文** | [docs/README_ZH_TW.md](docs/README_ZH_TW.md) | Full UI & plugins dictionary (9,270+ terms) + dynamic templates + Toolkit UI |
| `es` | **Español** | [docs/README_ES.md](docs/README_ES.md) | Full UI & plugins dictionary (9,270+ terms) + dynamic templates + Toolkit UI |
| `pt-BR` | **Português (BR)** | [docs/README_PT_BR.md](docs/README_PT_BR.md) | Full UI & plugins dictionary (9,270+ terms) + dynamic templates + Toolkit UI |
| `ja` | **日本語** | [docs/README_JA.md](docs/README_JA.md) | Full UI & plugins dictionary (9,270+ terms) + dynamic templates + Toolkit UI |
| `ko` | **한국어** | [docs/README_KO.md](docs/README_KO.md) | Full UI & plugins dictionary (9,270+ terms) + dynamic templates + Toolkit UI |
| `de` | **Deutsch** | [docs/README_DE.md](docs/README_DE.md) | Full UI & plugins dictionary (9,270+ terms) + dynamic templates + Toolkit UI |
| `fr` | **Français** | [docs/README_FR.md](docs/README_FR.md) | Full UI & plugins dictionary (9,270+ terms) + dynamic templates + Toolkit UI |
| `uk` | **Українська** | [docs/README_UK.md](docs/README_UK.md) | Full UI & plugins dictionary (9,270+ terms) + dynamic templates + Toolkit UI |
| `tr` | **Türkçe** | [docs/README_TR.md](docs/README_TR.md) | Full UI & plugins dictionary (9,270+ terms) + dynamic templates + Toolkit UI |

---

### 4. 🧠 Local Context Window Monitor (Context X-Ray, Zero-Lag)
Never get blindsided by sudden auto-compaction mid-task again. Reads your active conversation's local `transcript.jsonl` tail on disk in **< 4 ms** (zero server polling, zero lag):
- **Toggleable On/Off** anytime in the **Chat** tab.
- **Inline Miniature Progress Bar** (optional): sits cleanly in the topbar (`[ ▓▓▓░░ 42% ]`) with color stages (emerald → amber → coral) and click-to-inspect **Context X-Ray** breakdown (`Base / Chat / Tools / Media`, exact tokens `used / limit`, active model, cache hit rate, 1-click `Copy /compact`).
- **Customizable Threshold Auto-Alert** (`50%` – `95%`, default `80%`): drops down calmly below the topbar once per fill cycle when the miniature bar is hidden.

---

### 5. 📐 Compact 4-Tab `(i)` Menu & Chat Productivity Tools
Everything fits cleanly into **4 compact tabs (`Chat · Search · AI · Info`)** (~450 px tall — fits 13" laptops without scrolling) without duplicating native Appearance settings:
- **Chat Column Width:** switch between `Std`, `960px`, `1200px`, and `Full (94%)` for ultrawide monitors.
- **Chat Message Bookmarks:** hover any of your messages or AI replies and click the bookmark ribbon on the right (with an optional custom label), then jump straight back from the topbar button.
- **1-Click Chat Export to Markdown (`.md`):** exports the full active conversation cleanly from disk into a structured Markdown file.
- **UI & OS Fixes:** widened Model Selector panel, slash-command name protection (`/plan`, `/goal`, `/compact`), multi-monitor window geometry persistence, Windows system tray left-click restore, and safe macOS `codesign` & `mac_updater.cjs` support.

---

### 6. 🛡️ Clean, Safe & 100% Local
- **No proxies, no network interception, no OAuth/account manipulation, zero telemetry.**
- **Zero CDP port required:** hot-reloads over `127.0.0.1:39228` and validates every updated file with V8 syntax checking (`node --check`) before applying.
- **1-click clean uninstall** directly from the `(i)` menu → **Info** tab → **Uninstall toolkit…** (or 1-line terminal command), cleanly restoring factory `app.asar` and removing synced skills.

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
  > `Install AntiGravity Features (Toolkit) for macOS/Linux from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

### 🗑️ Clean Uninstall
Open the **`i`** Toolkit panel → **Info** tab → **Uninstall toolkit…**, or run:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS & Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

---

## 🗂️ Architecture

| File / Folder | Purpose |
| :--- | :--- |
| [`src/`](src/) + [`build.cjs`](build.cjs) | Modular UI source (`i18n-core.js`, `helpers.js`, `dict-ui.js`, `dict-plugins.js`, `step-engine.js`, `regex-rules.js`, `dom-engine.js`, `toolkit-features.js`, `topbar-ui.js`, `terminal-boot.js`) assembled with zero dependencies (`npm run build`). |
| [`locales/`](locales/) | Lazy-loaded JSON dictionaries (9,270+ terms each) for `zh-CN`, `zh-TW`, `es`, `pt-BR`, `ja`, `ko`, `de`, `fr`, `uk`, `tr` (cached locally in IndexedDB). |
| [`index.js`](index.js) | Local MCP server (10 tools), GitHub auto-updater, 12-language OS patch-ready notification, HTTP hot-reload (`/localization.js`), context monitor (`/context-usage`), hybrid search (`/search-chats`), BYOK & CrossMem APIs on `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](crossmem_bridge.js) + [`modules.json`](modules.json) + `crossmem-bundle/` | Modular feature registry and embedded runtime of [**CrossMem v1.0.1**](https://github.com/WiseYaroslav28/crossmem) (cross-IDE SQLite `FTS5`, graph, 3-plane Chronicle, Smart `/compact`, media index, no `node_modules` duplication). |
| [`memory_graph.js`](memory_graph.js) | Zero-dependency SQLite Conversation Relation Graph (`backups/memory-graph.db`, ~0.5 s build, ~3 ms lookup). |
| [`memory_vectors.js`](memory_vectors.js) | Opt-in isolated ONNX semantic vector engine (`e5-small` / `EmbeddingGemma 300M`, `backups/vector-runtime/`, 0 MB until enabled). |
| [`byok_decisions.js`](byok_decisions.js) | BYOK `gemini-decision-1` client, secure local key pool (`0600`), Pacific Time RPD/RPM/TPM quota guard, multimodal loader & Layer 4 Search Reranker. |
| [`skills/`](skills/) | Auto-synced global AntiGravity agent skills ([`antigravity-memory`](skills/antigravity-memory/SKILL.md) & [`antigravity-decisions`](skills/antigravity-decisions/SKILL.md)). |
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

Created by **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to (EN)](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode (8 langs)](https://wiseyaroslav.hashnode.dev) · [Habr (RU)](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru (RU)](https://vc.ru/id6168328) · [Qiita (JA)](https://qiita.com/WiseYaroslav28) · [Velog (KO)](https://velog.io/@wiseyaroslav28/posts) · [TabNews (PT-BR)](https://www.tabnews.com.br/Yaroslav)

Special thanks to **Arseniy ([@MrRay57](https://github.com/MrRay57))** for macOS adaptation, `codesign` re-signing, adaptive topbar styling, [`mac_updater.cjs`](mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)), Upgrade-banner detection improvements ([PR #8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), sparking the **AntiGravity Wrapped 2026** feature idea (`v3.10.0`), and helping catch the CDN cache race (`v3.10.1`).

Special thanks to **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** for proposing and implementing the always-visible 5-hour & weekly **Model Quota Indicator** via official `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)).

> 💡 **Have an idea for a new feature?** Open a [GitHub Issue](https://github.com/WiseYaroslav28/antigravity-features-v2/issues) or drop a comment on [YouTube](https://www.youtube.com/@Yaroslav_Wise) — the best community suggestions ship in future releases with full credit!

Licensed under the [MIT License](LICENSE).
