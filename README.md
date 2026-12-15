# 🚀 AntiGravity Features (Toolkit) v5.8 — Multi-Language, Cross-IDE Memory & AI Suite for Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.8.6-blue.svg)](version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.12.15-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-platform--ide-support-honest-status)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#-4-12-languages-5h1w-quotas-chat-bookmarks--daily-ux)
[![Hot Backend Handoff](https://img.shields.io/badge/Updates-Hot%20Backend%20Handoff%20(0%20Restart)-10b981.svg)](#-seamless-updates-hot-backend-handoff--stable--beta-channels)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 README Languages (12):</strong><br/>
  <strong>English</strong> ·
  <a href="docs/README_RU.md">Русский</a> ·
  <a href="docs/README_UK.md">Українська</a> ·
  <a href="docs/README_DE.md">Deutsch</a> ·
  <a href="docs/README_ES.md">Español</a> ·
  <a href="docs/README_FR.md">Français</a> ·
  <a href="docs/README_PT_BR.md">Português (BR)</a> ·
  <a href="docs/README_TR.md">Türkçe</a> ·
  <a href="docs/README_ZH_CN.md">简体中文</a> ·
  <a href="docs/README_ZH_TW.md">繁體中文</a> ·
  <a href="docs/README_JA.md">日本語</a> ·
  <a href="docs/README_KO.md">한국어</a>
</p>

> **A 100% local modular toolkit for Google AntiGravity 2.0 (Windows, macOS & Linux) with bundled CrossMem v1.12.15.**
> Get instant `<50 ms` cross-IDE search across 5 IDEs (including offline PDF/DOCX/XLSX parsing & EmbeddingGemma 2 CPU vectors), 12-language UI & plugin translation, dual `5h/1w` model quota bars, Context X-Ray, local Bookmarks (main chat & `/btw` branches), Wrapped 2026, and opt-in Self-Diagnostics out of the box (`0` API keys) — and activate **AI Project Memory («Chronicle»)**, **Sleep Consolidation**, **Proactive Contradiction Guard**, and **interactive Smart `/compact`** in 30 seconds via a free Gemini API key, Subscription CLI, or local Ollama.
>
> **🇷🇺 Ищете русификатор, память проекта и инструменты для Google AntiGravity 2.0?** 👉 [**Читать полное руководство на русском**](docs/README_RU.md)

---

## 🧭 AntiGravity Features vs CrossMem — Which One Should You Install?

- **Using Google AntiGravity 2.0?** Install **AntiGravity Features v5.8.6** right here — [**CrossMem v1.12.15**](https://github.com/WiseYaroslav28/crossmem) is **already bundled inside**, and the installer automatically runs CrossMem's unified setup & 1-minute Setup Wizard for AntiGravity, Codex, Claude, OpenCode, and Kiro.
- **Only using OpenAI Codex Desktop / CLI, OpenCode, Claude Code / Desktop, Kiro IDE, or Cursor** (without AntiGravity)? Install standalone [**CrossMem v1.12.15**](https://github.com/WiseYaroslav28/crossmem) instead — same `~/.crossmem/memory.db` brain, same 1-in-1 UI, zero AntiGravity dependency.

### ✨ What's New in v5.8.0 – v5.8.6 + CrossMem v1.12.9 – v1.12.15
- **Unified Onboarding, 60-Second Memory Activation & 5-Chat Warmup (`v5.8.6` + `CrossMem v1.12.15`):** AntiGravity Features installers (`install.ps1` / `install.sh`) now invoke the exact same CrossMem post-install pipeline (`setup` + offline `index` + `daemon start` + fresh-install Setup Wizard); adding a Gemini API key automatically activates `every_turn` hooks and `gemini-decision-1` search rerank (while respecting manual `on_demand`); empty Project Memory shows an inline Quick-Start card + 1-click **"Build from last 5 chats (~20s)"** warmup; `crossmem_bridge.js` delegates `setupPending` / `welcomeDue` directly to CrossMem core; and proxy-aware `curl` fallback + clean log recovery resolve [Issue #28](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/28) and [Issue #29](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/29).
- **Bulletproof Windows/macOS Installers, Explorer Job-Object Restart & Long-Path Patching (`v5.8.5`, [Issue #26](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/26), [Issue #27](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/27), [Issue #25](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/25)):** Replaced `git pull --ff-only` with clean `git fetch + reset --hard` + unconditional `npm install`, stripped UTF-8 BOM from `install.ps1` for pure 7-bit ASCII PowerShell 5.1 safety, launched `exit_patcher.cjs` via out-of-proc `explorer.exe` COM `ShellWindows` to survive AntiGravity's Windows Job Object on restart, added `extractAsarSafe()` with `\\?\` long paths for missing factory unpacked files, silenced legacy `agy usage` CLI warnings, and fixed 3 macOS stability issues.
- **Sleep Consolidation ("Tidy Memory"), Proactive Contradiction Guard & Offline PDF/DOCX/XLSX Search (`v5.8.2` – `v5.8.5`):** Safe preview-and-apply memory cleanup with **1-click Undo**, pinned-rule & failure-memory contradiction checks via `gemini-decision-1`, offline CPU parsing of PDF/DOCX/XLSX/HTML/CSV, **NVIDIA NIM** preset, **Wrapped 2026** multi-IDE card, topbar 12-language diagnostic alert banner, strictly **opt-in** double-redacted bug reports with anonymous two-way developer replies inside IDE Settings, and 100% 12-language translation including AntiGravity 2.41.1 tray menus.

### ✨ Earlier Highlights from v5.7.6 – v5.7.8
- **EmbeddingGemma 2 (Gemma 4 · 8K), BGE-M3 1024d, Guided Onboarding & Global Star Deduplication (`v5.7.8` + `CrossMem v1.12.8`):** Upgraded default offline CPU semantic search to **EmbeddingGemma 2** (`~180 MB` `q4` on Gemma 4, `768d`, `8,192` tokens, auto-prepared in background) and **BGE-M3 568M** (`~545 MB` `q8`, `1,024d`, `8,192` tokens) while retiring obsolete `e5-small`; added visible `Setup` topbar badge, 4-row Readiness Checklist, inline 30s Golden Standard Gemini API recipe, 1-click AntiGravity topbar activation from standalone CrossMem, and strict global cross-IDE Star deduplication (offering both repos inside AntiGravity and CrossMem alone elsewhere).
- **Full-Context Smart Compact, Instant `/smartcompact` Interception & Uniform 5-IDE Buttons (`v5.7.7` + `CrossMem v1.12.7`):** Smart `/compact` sends the complete AI-curated `KEEP / BRIEF / SILENTLY OMIT` prompt without truncation, skips Pre-Turn Radar on `/compact` turns, delivers oversized Codex post-compact handoffs via `.crossmem/compact-handoff.md` with automatic `.git/info/exclude`, unifies button placement and styling across all 5 IDEs with a 12-language `Recommended` label, removes duplicate `smartcompact` skills in AntiGravity/Codex, and intercepts native slash menu clicks cleanly on `pointerdown`.
- **Live `/smartcompact` Slash Menu, 1-Click Compaction & Windows 11 Taskbar Separation (`v5.7.6`):** Typing `/sm` or `/sma` opens a floating CrossMem menu (`/smartcompact` and `/smartcompact auto`) with zero model-token overhead, 1-click compaction saves the full checkpoint into `memory.db` and sends a concise `/compact` command automatically, and AntiGravity windows now stamp their own Windows 11 `AppUserModelID` (`com.google.antigravity`) and relaunch cleanly via Explorer so they never group under Codex/ChatGPT in the taskbar.
- **Semantic Card Search, Ollama GPU Radar & Unused Vector Pruning (`CrossMem v1.12.6`, [crossmem#8](https://github.com/WiseYaroslav28/crossmem/issues/8) by [@Vldmrkh](https://github.com/Vldmrkh)):** Bundled CrossMem now runs semantic vector search over both chats and Chronicle cards, supports **Ollama (GPU)** in local Pre-Turn Radar, adds `qwen3-embedding` query prompting + short-noise chunk filtering, updates the Search subtitle dynamically, adds a 1-click **Clear unused models** button, and ships a permanent multi-DPI `Codex (CrossMem)` Windows icon.
- **Auto-Healing CrossMem MCP, Native Context Menu Fix & Remote-SSH Diagnostics (`v5.7.5`):** Automatically registers missing `crossmem` MCP entries on install and background updates (preserving UTF-8 BOM, custom entries & opt-outs), repairs corrupted CP1251 right-click chat edit labels on Windows, replaces false red daemon errors in Remote-SSH windows with an accurate Remote-SSH bridge warning, and adds `maxChars` budget support to `read_conversation_turns`.
- **Per-Task Local Server Routing, Multiplexed Warm CLI Broker & Adaptive Chronicle (`CrossMem v1.12.6`):** Assign saved local `OpenAI-compatible` servers (e.g. local Qwen / LM Studio / Ollama) per task, run up to 8 parallel isolated sessions through one warm `agy` / `codex` process, scale reasoning depth adaptively, and re-verify disputed claims individually without losing valid cards.
- **Built-In Self-Diagnostics & 1-Click Bug Reports:** Inspect all 6 subsystems live (daemons, SQLite DB, hooks, models, vectors, sanitized logs), run 1-click Auto-Repair, or send double-redacted diagnostic reports directly to GitHub Issues without needing a GitHub account.
- **12-Language UI & Plugin Translation Polish:** Fixed inline single-word skips in `dom-engine.js` and filled all missing plugin/skill descriptions across 12 languages (`10,069` keys, `0` gaps).
- **5-IDE Parity & Codex Trust Verification:** Bundled CrossMem v1.12.8 unifies `AntiGravity`, `Codex`, `Claude`, `OpenCode`, and `Kiro` (upgraded to full MCP + hooks), adds live 4-state Codex Desktop `hooks/list` Trust checks in the Setup Wizard, fixes Smart Compact active routed model display, and keeps settings persistently in `~/.crossmem/memory.db`.

## 🖥️ Platform & IDE Support (Honest Status)

| Target | Status | Details |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **Verified** | Live-tested daily: full AntiGravity UI, Hot Backend Handoff, Tray Restore, zero-WMI `exit_patcher`, plus Codex Zero-Patch Topbar & OpenCode Beta widget. |
| **macOS** | ✅ **Verified** | Live-verified by 60+ active Macs (`codesign` re-signing & `mac_updater.cjs` by [@MrRay57](https://github.com/MrRay57)). *(CrossMem Codex topbar launches via `crossmem launch codex` CLI.)* |
| **Linux** | 🧪 **CI-Tested** | Install script & CrossMem core verified on `ubuntu-latest` *(Codex Desktop app is Win/macOS only)*. |
| **Google AntiGravity 2.0** | ✅ **Verified** | Primary host IDE — full native integration, 12-language DOM/plugin translation, `/btw` branch bookmarks & Self-Diagnostics. |
| **OpenAI Codex Desktop & CLI** | ✅ **Verified** | Bundled CrossMem v1.12.8 provides 1-in-1 UI, Zero-Patch Topbar, `.turn-action-controls` bookmarks & live 4-state `hooks/list` Trust verification. |
| **OpenCode Desktop & CLI** | 🧪 **Beta (Live-Verified)** | Native `opencode.db` parser, MCP + plugin hook, live widget & zero vendor lock across 75+ providers. |

---

## ⚡ Quick Install (1-Line)

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS & Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 Zero terminal (1 chat prompt) · 🗑️ Clean 1-Click Uninstall</summary>

**1-Prompt Install inside AntiGravity chat:**
- **Windows:** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**Clean 1-Click Uninstall:** Open **`(i)` Menu → Info → Uninstall AntiGravity Features…**, or run:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

<details>
<summary>🍎 macOS Tip: Stop repeated TCC folder permission prompts after updates (persistent Keychain certificate)</summary>

Starting in `v5.6.1` ([PR #16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16) by [@MrRay57](https://github.com/MrRay57)), `auto_patcher.cjs` and `exit_patcher.cjs` automatically detect a local Code Signing certificate (`Antigravity Local`, `Antigravity Patcher`, `Antigravity Code Signing`, or `AGY_CODESIGN_IDENTITY`) in Keychain so macOS preserves Documents/Desktop/Downloads permissions across updates (with safe fallback to ad-hoc `-`):

1. Open **Keychain Access** via Spotlight (`Cmd + Space`). *(On macOS 27+, if prompted to open Passwords, choose **Open Keychain Access**.)*
2. Top menu: **Keychain Access → Certificate Assistant → Create a Certificate…**
3. Fill in: Name = **`Antigravity Local`**, Identity Type = **Self Signed Root**, Certificate Type = **Code Signing** → **Create → Continue → Done**.
4. In the **login** keychain (**My Certificates**), double-click **Antigravity Local** → expand **Trust** → set **Code Signing** to **Always Trust**, then close and confirm with Touch ID / password.

</details>

> **🛟 Disappeared after an official AntiGravity update?**  
> Your settings, bookmarks, keys, and `~/.crossmem/memory.db` are **never erased**. Open AntiGravity, wait ~30 seconds for the MCP service to stage `app.asar.patched`, then **fully quit AntiGravity from the system tray** (right-click tray icon → **Quit**) and reopen — it self-heals automatically.

---

## 🔍 1. Flexible 4-Layer Cross-IDE Search (`Ctrl+Shift+F` / `⌘⇧F`)

**Why it beats default search:** Instead of hunting through scrollback or watching your agent burn subscription turns grepping raw logs, press `Ctrl+Shift+F` (`⌘⇧F`) to search **every conversation across AntiGravity, Codex, and Claude in `<50 ms`**. The bundled **Narrow-First `SKILL.md`** also trains agents to search **current chat → current project → selected external IDEs**, cutting unrelated noise.

![AntiGravity Features v5.6 Search (en)](assets/previews/en/search.webp)
*Instant `<50 ms` search inside AntiGravity with `All / Project / This chat` scope, multi-select `AGY · Codex · Claude`, speaker filter (`You / AI`), and subagent toggle.*

### How to Enhance & Combine Search Layers
- **Default (`0` keys, `100%` offline):** **Layer 1 (`SQLite FTS5 BM25+`)** with morphological stemming + **Layer 2 (`Relation Graph`, ~3 ms)** linking chats that touched the same files, symbols, or `conversation://` links.
- **+ Layer 3 — Semantic AI Vectors (`0 MB` until enabled):** Find ideas by meaning & synonyms using **one shared PC index** across all IDEs:
  - **100% offline CPU:** `ONNX` (`EmbeddingGemma 2` `180 MB` / `BGE-M3 1024d` `545 MB`)
  - **100% offline GPU:** `Ollama` (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`, `mxbai-embed-large`)
  - **Cloud API:** `Gemini API` (`gemini-embedding-001`, 768d)
- **+ Layer 4 — Precision Rerank:** Re-rank top-12 hits with **free `Gemini Decision` (`~0.3 s`, `0` output tokens)**, **100% offline `Ollama`**, or fast **`API LLM`** (strictly never burning `5h/1w` CLI quotas).
- **Per-IDE control & strict privacy:** Toggle every layer independently per IDE (`Apply to all IDEs` in 1 click) or disable external IDEs whenever you want strict single-app boundaries.

![AntiGravity Features v5.6 Search Settings (en)](assets/previews/en/search-settings.webp)
*Per-IDE search profiles, pluggable `ONNX CPU / Ollama GPU / Gemini API` vector index, `Decision / Ollama / API` reranking, and cross-IDE scope controls.*

---

## 🧠 2. Project Memory «Chronicle», Native Projects & Chat Branches

**Why it beats starting fresh every session:** Every new chat forgets architectural rules, and long threads bury decisions under tool logs. Powered by bundled [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem), **Chronicle** maintains living project cards across **3 token-efficient planes** (`Focus` full L3 facts · `Background` 1–2 lines · `Later` title-only `~0` tokens · `Archive` `0` tokens, auto-revived the moment you bring up an older topic again). A delta hook injects **0 extra tokens** on unchanged turns and updates cards after each final response without ever self-pinning temporary tasks.

![Chronicle Memory & Rich Tooltips](assets/previews/en/chronicle.webp)
*Project Memory drawer inside AntiGravity — native project selector, Focus/Background/Later planes, isolated Chat Branches, and plain-language `?` tooltips on every setting.*

### Built for Multi-Folder Projects, Private Experiments & Cross-IDE Flow
- **Native IDE Project Entities (by Project ID):** Reads real AntiGravity (`agy:<uuid>`) and Codex (`codex:<uuid>`) projects — supports **0-folder**, **multi-folder**, and **multiple distinct projects sharing one folder** without collisions.
- **Strict Standalone Isolation (`🔒 Standalone chat`):** Projectless chats stay isolated per chat with zero leaks. Link any standalone chat to a project (`manual_project_lock = 1`) or click **«🚀 Migrate to project chat»** (uses official `CreateConversation` / lossless Handoff — never mutating AntiGravity's binary `.db`/Protobuf files).
- **Chat Branches & «↗ Merge branch (N)»:** Test risky hypotheses inside a private **Chat branch** without touching shared project memory. When ready, click **«↗ Merge branch»** to review overlaps and resolve each card individually (`Replace project card`, `Keep both`, `Keep project card`, `Skip`) with full revision history.

![Branch Merge & Conflict Resolution](assets/previews/en/branch-merge.webp)
*Chat Branch conflict review — inspect every changed card side-by-side and choose Replace, Keep both, Keep project, or Skip before merging.*

- **Identical 1-in-1 UI in Codex & Claude:** Open the exact same Project Memory, Search, and `/compact` interface inside Codex Desktop or Claude Code — strictly bound to that IDE's active chat (zero cross-IDE leaks).

![CrossMem 1-in-1 Unified UI](assets/previews/en/crossmem-unified.webp)
*Identical 1-in-1 sticky-topbar CrossMem v1.8 UI running natively inside OpenAI Codex Desktop.*

### How to Power Chronicle (Choose Your Tradeoff)
- **Free & `0%` IDE quota:** Free Google Gemini API key pool (`gemini-decision-1` radar + SSE live heartbeat streaming + `408/503` cooldown).
- **100% Offline Privacy:** Local **`Ollama` / `LM Studio`** — zero data ever leaves your machine.
- **Zero API Keys:** **Subscription CLI (`agy`, `codex`, `claude`, `gemini`)** with live model auto-discovery.
- **Combo Tandem *(Recommended)*:** Free `gemini-decision-1` filters noise in `~0.4 s` (`0%` IDE quota) while your strongest CLI/API model only wakes up on key architectural turns.

---

## ✂️ 3. Smart `/compact` & Context X-Ray (`<4 ms`)

**Why it beats default `/compact`:** Built-in auto-compact silently summarizes your dialogue behind closed doors — often dropping the exact constraint or bug detail you still need.
- **Live Context X-Ray (`<4 ms`):** Compact topbar meter (`[ ▓▓▓░░ 24% ]`) + breakdown (`Base / Chat / Tools / Media`), active model, cache hit rate, and customizable warning threshold (`50%–95%`).
- **Interactive Smart `/compact`:** Extracts atomic theses **+ lazy media `L0` descriptions** (screenshots, PDFs, audio) so you choose **`Keep full / 1-line / Drop`** per topic with live savings preview (`75–89%`), then triggers AntiGravity's native `/compact` cleanly — or copies a lossless **Handoff** brief for a fresh chat.
- **Pluggable AI backend:** Runs on your free Gemini API key (`0%` IDE quota), 100% offline Ollama, OpenAI/Anthropic API, or Subscription CLI.

---

## 🌍 4. 12 Languages, `5h/1w` Quotas, Chat Bookmarks & Daily UX

- **12-Language Native IDE Translation (`0` keys):** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`9,270+` UI & plugin terms per locale, OS auto-detection, lazy-loaded into IndexedDB).
- **Always-Visible `5h / 1w` Model Quota Bars** (by [@BasimovIF-AI](https://github.com/BasimovIF-AI)): Live emerald (`5h`) + indigo (`1w`) quota bars via `agy usage --json` right next to the model selector — instant sync when switching models.
- **[@Vldmrkh](https://github.com/Vldmrkh)** — CrossMem Claude Code `Stop` hook fix ([crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)) & incremental **Kiro IDE** parser ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)).
- **Community diagnostics & ideas:** **[@DiMaSta16](https://github.com/DiMaSta16)** (AntiGravity 2.40+ Remote-SSH `remoteWindowSecurity.js` analysis, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)), **[@Soodoqie](https://github.com/Soodoqie)** (per-task local `OpenAI / Ollama` routing report, [Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)), **[@kuko21061-prog](https://github.com/kuko21061-prog)** (Windows CP1251 context-menu encoding report, [Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)), and **Nilesh Sharma** (`maxChars` turn-reading cap).
- **Local Chat Bookmarks (`🔖`):** Pin any message with an inline label right next to your cursor to jump back to key decisions in 1 click (strictly per-chat, zero clutter).
- **Everyday Polish:** Chat Width presets (`Std / 960px / 1200px / Full`), 1-click Markdown `.md` export, **7-Step Interactive UI Tour** + local `/guide` in 12 languages, **AntiGravity Wrapped 2026** (13 local story slides + privacy-safe PNG card), multi-monitor geometry persistence, Windows tray restore, and macOS `codesign` & `mac_updater.cjs`.

<details>
<summary>✨ Gallery: «What's New» Spotlight, 12-Language Previews & YouTube Walkthrough</summary>

![What's New Spotlight v5.4](assets/preview-spotlight-v54.png)

![Multi-Language Localization RU, ZH-CN, JA, ES](assets/preview-multilang.png)

![Multi-Language Localization KO, DE, FR, PT-BR](assets/preview-multilang-more.png)

[![Watch Walkthrough on YouTube (12 Languages)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🤖 Models Hub & 4 Ready-to-Use Engine Presets

Open **`(i) → Models`** to mix and match engines freely (all API keys stay local with `0600` permissions; Gemini/Gemma use `:streamGenerateContent?alt=sse` live heartbeat streaming with automatic `408/503` cooldown):

![Models & CLI Subscriptions](assets/previews/en/models-cli.webp)
*Models Hub with free Gemini API pool, 100% offline Ollama, live Subscription CLI discovery, and tandem task routing.*

| Preset | What You Connect | IDE Quota Used | What You Get |
| :--- | :--- | :---: | :--- |
| **1. Zero-Key Offline** *(Default)* | Nothing | `0%` | 12-language UI, `5h/1w` quota bars, `<50 ms` FTS5 + Graph search, ONNX vectors (opt-in), Context X-Ray, Bookmarks, Wrapped 2026. |
| **2. Free Cloud (`0%` IDE Quota)** | Free Google Gemini API key(s) | **`0%`** | Everything above + Chronicle Project Memory, Smart `/compact`, `~0.3 s` Decision Rerank, SSE live heartbeat & multi-key pool. |
| **3. 100% Private Local PC** | Local `Ollama` / `LM Studio` | `0%` | Full AI memory, GPU semantic vectors (`bge-m3`/`qwen3-embedding`), offline Rerank & Smart `/compact` — **0 bytes leave your machine**. |
| **4. Combo Tandem *(Recommended)*** | Free `Gemini Decision` + Subscription CLI or API | Minimal | Free `0.4 s` radar handles filtering & reranking; your strongest CLI/API model fires only on important turns. |

---

## 🔄 Seamless Updates (Hot Backend Handoff) & Stable / Beta Channels

- **Hot Backend Handoff (Zero Restart):** Backend (`index.js`) and bundled CrossMem updates hand off live via the local HTTP daemon (`~0.7 s`, zero zombie processes, MCP stdio stays connected) — **no IDE restart needed** for backend updates.
- **Stable vs Beta Channels:** Everyone stays on **Stable** (`main`) by default. Toggle **`Info → Beta updates (early access)`** to opt into `beta` pre-releases (also marked `Pre-release` on GitHub Releases).
- **Quiet Spotlight Policy:** **`✨ What's new`** is always re-openable from the Info menu and never nags on bugfixes, betas, or Day-0 installs.

---

## 🔒 Privacy, Security & Architecture

- **100% Local, Zero Telemetry, Zero Proxies:** No cloud DB, no OAuth/account interception, no `eval`/`new Function`, localhost-only `127.0.0.1` servers with Origin/CSRF checks and automatic secret redaction.
- **Read-Only on AntiGravity Chat Databases:** Never modifies AntiGravity's binary `.db` or Protobuf conversation files. See [`SECURITY.md`](SECURITY.md) for private vulnerability reporting.

<details>
<summary>🗂️ Repository Map</summary>

| File / Folder | Purpose |
| :--- | :--- |
| [`src/`](src/) + [`build.cjs`](build.cjs) | Zero-dependency modular UI builder (`version.json`-synced) assembling `localization_injected.js`. |
| [`locales/`](locales/) | 11 lazy-loaded locale packs (`9,270+` terms each). |
| [`index.js`](index.js) | Local MCP server, Hot Backend Handoff daemon, Stable/Beta auto-updater, Context X-Ray, Search & CrossMem APIs on `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](crossmem_bridge.js) + [`modules.json`](modules.json) | Embedded [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) bridge (native projects, branch merge, Chronicle, Smart `/compact`, CLI pool, unified Core Daemon). |
| [`memory_graph.js`](memory_graph.js) / [`memory_vectors.js`](memory_vectors.js) / [`byok_decisions.js`](byok_decisions.js) | Relation Graph, opt-in ONNX Vectors, and BYOK `gemini-decision-1` multimodal client. |
| [`auto_patcher.cjs`](auto_patcher.cjs) / [`exit_patcher.cjs`](exit_patcher.cjs) / [`mac_updater.cjs`](mac_updater.cjs) | Safe V8-validated `app.asar` patcher, zero-WMI tray-quit swapper, and macOS Google-signature-verified updater. |

</details>

---

## 💜 Support & Donate

If **AntiGravity Features (Toolkit)** saves you time every day, please leave a ⭐ **GitHub Star** or support development:

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 Bank Cards (Web):** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram (Cards & Telegram Stars):** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 Crypto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Author & Contributors

Created by **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — macOS support, persistent Keychain `codesign` & [`mac_updater.cjs`](mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8), [#16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16)), Wrapped 2026 spark & CDN cache fix.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — Always-visible `5h / 1w` **Model Quota Indicator** via `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) & Windows zero-WMI `exit_patcher.cjs` CPU fix ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

Licensed under the [MIT License](LICENSE).
