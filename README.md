# 🚀 AntiGravity Features (Toolkit) v5.6 — Multi-Language, Cross-IDE Memory & AI Suite for Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.6.0-blue.svg)](version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.8.0-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-quick-install-1-line)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#-12-languages-with-os-auto-detection)
[![Hot Backend Handoff](https://img.shields.io/badge/Updates-Hot%20Backend%20Handoff%20(0%20Restart)-10b981.svg)](#-seamless-updates--stable--beta-channels)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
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

> **A lightweight, 100% local modular UI, Cross-IDE Memory & AI Productivity Suite for Google AntiGravity 2.0 (Windows, macOS & Linux).**
> Works out of the box with **0 API keys** (12 languages, `<50 ms` cross-IDE search, `5h/1w` quota bars, Context X-Ray, Bookmarks, Wrapped 2026) — and unlocks **AI Project Memory (Chronicle)**, **Chat Branches & Conflict Merge**, **Smart `/compact`**, and **Multi-Model / Subscription CLI Tandem** the moment you connect a free Google Gemini API key, Subscription CLI, or local Ollama.
>
> **🇷🇺 Ищете русификатор, память проекта и инструменты для Google AntiGravity 2.0?** 👉 [**Читать полное руководство на русском**](docs/README_RU.md).

---

## 🧭 Table of Contents
1. [Quick Install (1-Line)](#-quick-install-1-line)
2. [What Works Immediately (0 Keys) vs Optional AI](#-what-works-immediately-0-keys-vs-optional-ai)
3. [Live Interface Previews (v5.6 + CrossMem v1.8)](#-live-interface-previews-v56--crossmem-v18)
4. [Project Memory «Chronicle», Native Projects & Chat Branches](#-project-memory-chronicle-native-projects--chat-branches)
5. [1-in-1 Shared Experience in Codex & Claude (CrossMem v1.8)](#-1-in-1-shared-experience-in-codex--claude-crossmem-v18)
6. [Models Hub, Live CLI Subscriptions & SSE Heartbeat](#-models-hub-live-cli-subscriptions--sse-heartbeat)
7. [Smart `/compact` & Context X-Ray](#-smart-compact--context-x-ray)
8. [4-Layer Hybrid Chat Search (`Ctrl+Shift+F`)](#-4-layer-hybrid-chat-search-ctrlshiftf)
9. [12 Languages, 7-Step Tour, Quota HUD & Wrapped 2026](#-12-languages-7-step-tour-quota-hud--wrapped-2026)
10. [Seamless Updates (Hot Backend Handoff) & Stable / Beta Channels](#-seamless-updates-hot-backend-handoff--stable--beta-channels)
11. [Privacy, Security & Architecture](#-privacy-security--architecture)
12. [Support, Contributors & License](#-support--donate)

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
<summary>🤖 Prefer zero terminal? Copy-paste 1 prompt directly into AntiGravity chat</summary>

- **Windows:** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

</details>

<details>
<summary>🗑️ Clean 1-Click Uninstall</summary>

Open **`(i)` Menu → Info → Uninstall AntiGravity Features…**, or run:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 Disappeared after an official AntiGravity update (e.g. `44.9.1`)?**  
> Your settings, bookmarks, API keys, and `~/.crossmem/memory.db` are **never erased**. Open AntiGravity, wait ~30 seconds for the background MCP service to stage `app.asar.patched`, then **fully quit AntiGravity from the system tray** (right-click tray icon → **Quit**) and reopen — it self-heals automatically.

---

## 🚦 What Works Immediately (0 Keys) vs Optional AI

| Module / Feature | Default | API Key / AI Needed? | Node.js |
| :--- | :---: | :---: | :---: |
| **12-Language UI Localization** (`9,270+` terms/locale, OS auto-detect) | ✅ **On** | No (`0` keys) | `20+` |
| **Dual `5h / 1w` Model Quota Bars** via `agy usage --json` (by [@BasimovIF-AI](https://github.com/BasimovIF-AI)) | ✅ **On** | No (`0` tokens) | `20+` |
| **Flexible Cross-IDE Search** (`Ctrl+Shift+F`: `All / Project / Current chat` + multi-select `AGY · Codex · Claude` + `FTS5` + Graph) | ✅ **On** | No (`0` keys) | `20+` *(cross-IDE `22.5+`)* |
| **Context X-Ray**, **Bookmarks**, **Chat Width**, **1-Click MD Export** | ✅ **On** | No (`0` keys) | `20+` |
| **7-Step Interactive UI Tour** + **Local `/guide`** + **Wrapped 2026** | ✅ **On** | No (`0` keys) | `20+` |
| **Hot Backend Handoff** + **Stable / Beta Channel Switcher** | ✅ **On** | No (`0` keys) | `20+` |
| **Project Memory «Chronicle» (BETA)** — native projects, chat branches, conflict merge, delta hook | ⚪ **Opt-in** | 🤖 Free Gemini API (`0%` IDE quota), CLI or Ollama | `>= 22.5.0` |
| **Smart `/compact` (BETA)** — AI thesis triage, media `L0` summaries & lossless Handoff | ⚪ **Opt-in** | 🤖 Free Gemini API, CLI, Ollama, OpenAI or Claude | `>= 22.5.0` |
| **Semantic Vectors & Rerank** (`ONNX CPU` / `Ollama GPU` / `Gemini API` + `Decision / Ollama / API LLM` Rerank, per-IDE profiles) | ⚪ **Opt-in** | No for ONNX/Ollama (`0 MB` until enabled) | `20+` |

---

## 🖼️ Live Interface Previews (v5.6 + CrossMem v1.8)

*(All previews below are rendered live on clean synthetic demo workspaces — zero personal data.)*

### Project Memory «Chronicle» + Rich `?` Hover Tooltips on Every Setting
![Chronicle Memory & Rich Tooltips](assets/previews/en/chronicle.webp)

### Flexible 4-Layer Search (`Ctrl+Shift+F`: `All / Project / This chat` + `AGY · Codex · Claude`)
![AntiGravity Features v5.6 Search (en)](assets/previews/en/search.webp)

### Stage 2: Chat Branch Merge & Per-Conflict Resolution
![Branch Merge & Conflict Resolution](assets/previews/en/branch-merge.webp)

### Models Hub, Live CLI Subscriptions & Tandem Task Routing
<table><tr><td width="50%"><img src="assets/previews/en/search-settings.webp" alt="AntiGravity Features v5.6 Search Settings (en)" /></td><td width="50%"><img src="assets/previews/en/models-cli.webp" alt="Models & CLI Subscriptions" /></td></tr></table>

### 1-in-1 Shared CrossMem v1.8 UI Inside Codex & Claude (Sticky Topbar)
![CrossMem 1-in-1 Unified UI](assets/previews/en/crossmem-unified.webp)

<details>
<summary>✨ Spotlight «What's New in v5.4 + CrossMem v1.7», Multi-Language UI & Video Walkthrough (12 Languages)</summary>

![What's New Spotlight v5.4](assets/preview-spotlight-v54.png)

![Multi-Language Localization RU, ZH-CN, JA, ES](assets/preview-multilang.png)

![Multi-Language Localization KO, DE, FR, PT-BR](assets/preview-multilang-more.png)

[![Watch Walkthrough on YouTube (12 Languages)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🧠 Project Memory «Chronicle», Native Projects & Chat Branches

Powered by bundled [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) (`~/.crossmem/memory.db`, SQLite WAL), Chronicle maintains durable, structured memory across sessions without bloating your context window:

- **Native IDE Project Registry (by Project ID):** reads native project entities directly from AntiGravity (`agy:<uuid>` via `~/.gemini/config/projects/*.json` + `conversation_summaries.db`) and Codex (`codex:<uuid>` via `.codex-global-state.json`). Supports **0-folder projects**, **multi-folder projects**, and **distinct projects sharing the same folder** (never merges two separate projects inside the same IDE). Ephemeral Codex scratch dirs (`new-chat-*`, bare UUIDs) are hidden automatically.
- **Cross-IDE Auto-Linking & Manual Links:** automatically links matching projects strictly **across different IDEs** (`AntiGravity ↔ Codex ↔ Claude`) via overlapping paths or matching Git remotes — plus manual **Link / Unlink** controls right inside the project drawer.
- **Strict Standalone Chat Isolation (`🔒 Standalone chat`):** projectless chats (`global-unassigned` / `outside-of-project`) are strictly isolated per chat by default — zero cross-chat leaks and zero phantom external IDE badges. You can link any standalone chat to an existing or brand-new 0-folder project (`manual_project_lock = 1`), or click **«🚀 Migrate to project chat»** (uses official `ConversationService/CreateConversation` or copies a lossless Handoff brief — **never mutating AntiGravity's binary `.db`/Protobuf files**).
- **Chat Branches & «↗ Merge branch (N)»:** inside any real project, isolate experimental work into a **Chat branch** (`Ветка чата`). When ready, click **«↗ Merge branch (N)»** to preview overlaps/conflicts and resolve each card individually (`Replace project card`, `Keep both`, `Keep project card`, or `Skip`) with full revision history and `supersedes` links.
- **3-Plane Lossless Memory & Delta Injection:** `Focus` (full L3 canon facts, goal, files) · `Background` (1–2 line summary) · `Later` (title only, `~0` tokens) · `Archive` (`0` tokens, auto-revived on mention). Unchanged turns inject **0 extra tokens**; `Stop` hook updates cards in near real-time; automated crystallizers can **never self-pin** cards.
- **Rich `?` Hover / Focus Tooltips:** every setting in the Chronicle drawer (`Record + send to agent`, `Every turn`, `Session start`, `Wait up to 3s`, `Record only`, `Build from full history`, `Pause`, `Chat branch`, `Merge branch`) includes a clear, localized `?` tooltip explaining what it does, what it costs, and what it requires.

---

## 🔗 1-in-1 Shared Experience in Codex & Claude (CrossMem v1.8)

Work across AntiGravity, Codex Desktop, and Claude Desktop/Code without mental friction:
- **Identical 1-in-1 UI with Sticky Topbar:** CrossMem's MCP App (SEP-1865), Sidecar, and WebUI share one unified engine with a sticky topbar mimicking AntiGravity Features (`🔍 Search · 📝 Memory · ✂️ /compact · 🖼️ Media · ⚙️ Menu · ✨ · 12 langs`).
- **Strict Active Chat Binding:** when opened inside Codex or Claude, CrossMem binds strictly to that IDE's active conversation and project — **never leaking AntiGravity's active hook session into Codex**.
- **1-Click Launch:** `$crossmem` skill card or `/prompts:crossmem` in Codex, `/crossmem` in Claude.

---

## 🤖 Models Hub, Live CLI Subscriptions & SSE Heartbeat

Open **`(i) → Models`** to connect any combination of engines (API keys stored strictly locally with `0600` permissions):

| Engine | IDE Quota Used | Strengths | Best For |
| :--- | :---: | :--- | :--- |
| **Offline Mode** *(default)* | `0%` | `<50 ms` search, relation graph, 12 languages, quotas | Everyone out of the box |
| **Free Google Gemini API (BYOK)** | **`0%` IDE quota** | Multi-key pool, Pacific Time `RPD / RPM` tracker, auto-cascade (`3.5 Flash Lite → 3.1 Flash Lite → Gemma 4`) + `gemini-decision-1` (`0` output tokens) | Best free setup for Chronicle & `/compact` |
| **OpenAI-compat / Local PC / Anthropic** | `0%` IDE quota | Ollama, LM Studio, OpenRouter, NVIDIA NIM, DeepSeek, Claude API | Privacy-first local or custom cloud |
| **Subscription CLI (`agy`, `codex`, `claude`, `gemini`)** | Uses local `5h/1w` quota | Live model auto-discovery (zero stale hardcoded IDs) + warm broker pool | Maximum reasoning quality without API keys |
| **Combo Tandem *(Recommended)*** | Minimal | Free `gemini-decision-1` runs radar/filtering (`0.4s`, `0%` IDE quota), strong CLI/API runs only on meaningful turns | Best speed, accuracy & quota balance |

- **SSE Live Heartbeat Streaming (`:streamGenerateContent?alt=sse`):** long Gemini/Gemma responses stay alive as long as chunks arrive, while truly frozen requests abort quickly and fail over immediately.
- **Automatic `408 / 503` Cooldown:** overloaded models cool down automatically and route cleanly to the next healthy model in the cascade.

---

## ✂️ Smart `/compact` & Context X-Ray

- **Local Context X-Ray (`<4 ms`):** optional miniature topbar bar (`[ ▓▓▓░░ 24% ]`) + breakdown (`Base / Chat / Tools / Media`), active model, cache hit rate, and customizable auto-alert (`50%–95%`).
- **Smart `/compact` (BETA):** analyzes your conversation with your connected AI engine, extracts atomic theses + lazy media `L0` descriptions with links, lets you pick `Keep full / 1-line / Drop` per topic, and triggers AntiGravity's native `/compact` pill cleanly — or copies a lossless **Handoff** prompt for a fresh chat.

---

## 🔍 4-Layer Hybrid Chat Search (`Ctrl+Shift+F` / `⌘⇧F`)

- **Flexible Multi-Scope & Multi-IDE Filters right inside `Ctrl+Shift+F`:** switch seamlessly between **`All chats | Project | Current chat`**, combine any set of IDEs (**`AGY · Codex · Claude`**), filter by **`All | You | AI`** + **`☑ Subagents`**, and preview/copy external Codex/Claude turn context inline.
- **Per-IDE Search Profiles + Shared PC Vector Index:** configure `BM25+`, `Graph`, `AI Vectors`, and `Rerank` independently per IDE with **`Apply to all IDEs`**, backed by one shared vector index across the machine and **Narrow-First** `SKILL.md` guidance for agents.
1. **Layer 1 — SQLite `FTS5 BM25+` (~15–50 ms):** always on, RU/EN stemming, cross-IDE (`AntiGravity + Codex + Claude`).
2. **Layer 2 — Local Relation Graph (~3 ms):** links sessions by edited files, code symbols, and `conversation://` citations.
3. **Layer 3 — Opt-In Semantic Vectors (`ONNX CPU` / `Ollama GPU` / `Gemini API`):** `0 MB` until enabled; supports local `e5-small` / `EmbeddingGemma 300M`, GPU Ollama (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`), or `gemini-embedding-001` (`768d`).
4. **Layer 4 — Opt-In Precision Rerank (`Decision` / `Ollama offline` / `API LLM`):** re-orders top-12 candidates via `gemini-decision-1` (`~0.3s`, `0` output tokens), 100% offline local Ollama, or fast API LLM (never burning `5h/1w` CLI quotas).

---

## 🌍 12 Languages, 7-Step Tour, Quota HUD & Wrapped 2026

- **12 Languages with OS Auto-Detection:** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`9,270+` UI & plugin terms per locale, lazy-loaded into IndexedDB).
- **7-Step Interactive UI Tour** + **Local `/guide`** handbook in all 12 languages.
- **Dual `5h / 1w` Model Quota Bars** (by [@BasimovIF-AI](https://github.com/BasimovIF-AI)): always-visible `5h` emerald + `1w` indigo bars next to the model selector, instant sync on model switch.
- **Chat Productivity:** width presets (`Std / 960px / 1200px / Full`), hover bookmarks on any turn, 1-click Markdown `.md` export, multi-monitor geometry persistence, Windows tray restore, macOS `codesign` & `mac_updater.cjs`.
- **AntiGravity Wrapped 2026:** 13 interactive 100%-local year-in-review story slides + privacy-safe `1080×1920 PNG` share card.

---

## 🔄 Seamless Updates (Hot Backend Handoff) & Stable / Beta Channels

- **Hot Backend Handoff:** starting from `v5.4`, backend (`index.js`) and bundled CrossMem updates hand off live via an internal HTTP daemon (~0.7s, zero zombie processes, MCP stdio stays connected) — **no IDE restart required** for backend updates!
- **Stable vs Beta Channels:** by default, everyone stays on **Stable** (`main`). Turn on **`Info → Beta updates (early access)`** to receive early `beta` builds (also published on GitHub Releases as **`Pre-release`** so Stable `Latest` is never disturbed).
- **Quiet Spotlight Policy:** major feature highlights (`✨ What's new`) are always re-openable from the Info menu and never nag on bugfixes, betas, or Day-0 installs.

---

## 🔒 Privacy, Security & Architecture

- **100% Local, Zero Telemetry, Zero Proxies:** no cloud DB, no account/OAuth interception, no `eval`/`new Function`, localhost-only `127.0.0.1` servers with Origin/CSRF checks and secret redaction.
- **Read-Only on AntiGravity Chat Databases:** never modifies AntiGravity's binary `.db` or Protobuf conversation blobs.

<details>
<summary>🗂️ Repository Map</summary>

| File / Folder | Purpose |
| :--- | :--- |
| [`src/`](src/) + [`build.cjs`](build.cjs) | Zero-dependency modular UI builder (`version.json`-synced) assembling `localization_injected.js`. |
| [`locales/`](locales/) | 11 lazy-loaded locale packs (`9,270+` terms each). |
| [`index.js`](index.js) | Local MCP server, Hot Backend Handoff daemon, GitHub Stable/Beta auto-updater, Context X-Ray, Search & CrossMem APIs on `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](crossmem_bridge.js) + [`modules.json`](modules.json) | Embedded [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) bridge (native projects, branch merge, Chronicle, Smart `/compact`, CLI pool, unified Core Daemon). |
| [`memory_graph.js`](memory_graph.js) / [`memory_vectors.js`](memory_vectors.js) / [`byok_decisions.js`](byok_decisions.js) | Relation Graph, opt-in ONNX Vectors, and BYOK `gemini-decision-1` multimodal client. |
| [`auto_patcher.cjs`](auto_patcher.cjs) / [`exit_patcher.cjs`](exit_patcher.cjs) / [`mac_updater.cjs`](mac_updater.cjs) | Safe V8-validated `app.asar` patcher, atomic tray-quit swapper, and macOS Google-signature-verified updater. |

</details>

---

## 💜 Support & Donate

If **AntiGravity Features (Toolkit)** saves you time every day, please leave a ⭐ **GitHub Star** or support development:

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Bank Cards (Web):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (Cards & Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Crypto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Author & Contributors

Created by **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — macOS support, `codesign` re-signing, [`mac_updater.cjs`](mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), Wrapped 2026 spark & CDN cache fix.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — Always-visible `5h / 1w` **Model Quota Indicator** via `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) & Windows zero-WMI `exit_patcher.cjs` CPU fix ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

Licensed under the [MIT License](LICENSE).
