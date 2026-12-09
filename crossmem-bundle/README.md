# 🧠 CrossMem — One Local Brain for All Your AI Coding Apps

[![Version](https://img.shields.io/badge/version-v1.1.0-10b981.svg)](https://github.com/WiseYaroslav28/crossmem/releases)
[![CI](https://github.com/WiseYaroslav28/crossmem/actions/workflows/ci.yml/badge.svg)](https://github.com/WiseYaroslav28/crossmem/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/Node.js-%3E%3D%2022.5-339933.svg)](https://nodejs.org)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#quick-install)
[![Zero Binary Patching](https://img.shields.io/badge/IDE%20Binaries-Read--Only%20(Zero%20Patching)-8b5cf6.svg)](#privacy--security)

<p align="center">
  <strong>🌐 README Languages (12):</strong><br/>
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
  <a href="docs/README_TR.md">Türkçe</a><br/>
  <a href="INSTALL.md">🤖 1-Prompt Agent Installer (no terminal)</a>
</p>

> **Sub-50ms offline cross-IDE memory search, 3-plane AI Project Memory (Chronicle), Smart `/compact`, and lazy media index — shared across AntiGravity 2.0, OpenAI Codex Desktop, and Claude Desktop / Code.**
>
> - **100% local & read-only on your IDE logs** — zero cloud sync, zero telemetry, zero binary patching.
> - **Zero native C++ addons** — built on Node.js (`>= 22.5.0`) built-in `node:sqlite` (`WAL` mode), only **2 runtime dependencies** (`@modelcontextprotocol/sdk` and `zod`).
> - **Native built-in UI right inside your IDE (MCP App `ui://`, SEP-1865)** — just ask *"open CrossMem"* in **Codex Desktop**, **Claude Desktop**, **Cursor**, or **AntiGravity** (inline, `+` side pane & left sidebar) for a 5-tab bilingual (`EN / RU`) dashboard with **Search, Chronicle Memory, Smart `/compact`, Media, and API key settings** — **zero browser, zero floating overlay, zero binary patching**. *(Terminal-only clients can also use the localhost fallback `http://127.0.0.1:39229`.)*
>
> **🇷🇺 Нужна инструкция на русском?** 👉 [**Читать полный README на русском**](docs/README_RU.md).  
> **🚀 Using Google AntiGravity 2.0 and want buttons built right into the IDE + 12-language UI + `5h/1w` quota bars?** CrossMem is already bundled inside [**AntiGravity Features (Toolkit) v5**](https://github.com/WiseYaroslav28/antigravity-features-v2).

---

## ⚡ Quick Install

### Option 1 — No Terminal Needed (1 Message in Any AI Chat)
Not a developer or don't want to open a shell? Copy-paste **one message** into **AntiGravity**, **Codex**, **Claude Code**, or **Cursor**:

```text
Install and configure CrossMem by following https://raw.githubusercontent.com/WiseYaroslav28/crossmem/main/INSTALL.md
```

Your AI agent checks Node.js `>= 22.5`, installs CrossMem into `~/.crossmem/app`, backs up and configures your detected IDEs (`mcp_config.json` / `config.toml` / `claude_desktop_config.json`), installs `SKILL.md`, and builds the local search index automatically.

### Option 2 — 1-Line Terminal Install

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/crossmem/main/install.ps1 | iex
```
*(Also creates a double-click `%USERPROFILE%\.crossmem\Start-CrossMem-UI.cmd` launcher for the local Web UI.)*

**macOS & Linux (Terminal):**
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/crossmem/main/install.sh | bash
```

**Requirement:** Node.js **`>= 22.5.0`** (provides built-in `node:sqlite`). Then restart your IDE once so it loads the `crossmem` MCP server.

---

## 🧩 What's Inside (0 API Keys vs Optional AI Model)

Everything lives in **one single SQLite database** (`~/.crossmem/memory.db`, WAL mode) — no need to install separate plugins or repos:

| Feature | Works with **0 API keys**? | Default | Where you use it |
| :--- | :---: | :---: | :--- |
| **Fast Cross-IDE Search (`< 50 ms`)** — SQLite `FTS5 BM25+` (RU/EN stemming) across **AntiGravity + Codex + Claude** | ✅ **Yes (100% offline)** | On | MCP (`memory_search`) + Web UI (`🔍 Search`) + CLI |
| **Cross-IDE Relation Graph** — links related chats across IDEs via shared files, symbols & citations | ✅ **Yes (100% offline)** | On | MCP (`memory_related`) |
| **Exact Turn Reader & Secret Redactor** — masks API keys, passwords, URL creds & giant base64 blobs | ✅ **Yes (100% offline)** | On | MCP (`memory_read_turns`) |
| **Lazy Media & Docs Index (`L0/L1/L2`)** — SHA-256 deduplicated screenshots, PDFs & audio | ✅ Metadata offline · Vision optional | On | MCP (`memory_media`) + Web UI (`🖼️ Media`) |
| **Smart `/compact` Prep** — reviews active chat before compaction, extracts theses so you pick what to keep | 🤖 Optional AI model *(offline skeleton without key)* | Ready | Web UI (`✂️ Smart /compact`) + CLI (`compact-prep`) |
| **AI Project Memory (Chronicle)** — 3-plane topic cards, 2-tier lossless disclosure, delta-only `PreInvocation`, **Project vs Isolated-Chat** scope & external IDE filter, write-side anti-hijack guards, `undo` | 🤖 Needs AI model *(free Gemini API key or local Ollama)* | **Off** (`provider: off`) | MCP (`memory_showcase` / `memory_save`) + Web UI (`🧠 Chronicle`) + Hooks |
| **Local Web UI Dashboard (`127.0.0.1:39229`)** — 5 tabs (`EN / RU`), key manager, quota tracker, IDE auto-connect | ✅ **Yes (100% local)** | Ready | `node ~/.crossmem/app/bin/crossmem.js ui` |

> **What is NOT in CrossMem?** IDE-specific UI patches like 12-language AntiGravity translation, `5h/1w` `agy usage` quota bar, bookmarks, and Wrapped live exclusively in [**antigravity-features-v2**](https://github.com/WiseYaroslav28/antigravity-features-v2).

---

## 🏗️ How It Works

```mermaid
flowchart LR
  AGY["AntiGravity 2.0 logs\n(read-only)"] --> IDX["Incremental Parser\n(byte_offset + Secret Redactor)"]
  CDX["Codex Desktop SQLite/JSONL\n(read-only)"] --> IDX
  CLD["Claude Desktop / Code\n(read-only)"] --> IDX
  IDX --> DB[("~/.crossmem/memory.db\nSQLite WAL · FTS5 · Graph · Chronicle · Media")]
  DB --> MCP["8 Explicit MCP Tools\n(stdio · 0 eval)"]
  DB --> WEB["Local Web UI\n127.0.0.1:39229 (EN/RU)"]
  DB --> HOOK["Delta-Only PreInvocation Hook\n(0 tokens on unchanged turns)"]
  LLM["Optional LLM\nGemini · OpenAI-compat · Anthropic · Ollama"] -. opt-in .-> DB
```

### Supported AI Providers (for Chronicle & Smart `/compact`)
Configure inside **`http://127.0.0.1:39229` → `⚙️ Settings`** (keys stored locally with `0600` permissions, never logged or leaked):
- `off` *(default)* — 100% offline, zero network calls.
- `byok-gemini` — **Google AI Studio** free-tier key pool with Pacific Time RPD/RPM quota guard + automatic cascade (`gemini-3.5-flash-lite` → `3.1-flash-lite` → `gemma-4-31b-it`).
- `openai-compat` — OpenAI, OpenRouter, **NVIDIA NIM (Nemotron)**, DeepSeek, Groq, LM Studio, vLLM, or any OpenAI-compatible server.
- `anthropic` — Anthropic Claude API.
- `ollama` — 100% private local models on your PC (`4B–9B+`).

---

## 🛠️ 9 Explicit MCP Tools + Native MCP App (`ui://`)

| Tool | Purpose |
| :--- | :--- |
| `memory_app_open` | **Open native 5-tab MCP App UI (`ui://crossmem/dashboard.html`)** right inside Codex Desktop, Claude Desktop, Cursor & AntiGravity (`tab: search\|chronicle\|compact\|media\|settings`) |
| `memory_search` | `< 50 ms` cross-IDE search (`sources`, `excludeSources`, `scope: project\|linked\|all`, `since`, `minScore`) |
| `memory_read_turns` | Read exact dialogue turns from any indexed session (`agy:*`, `codex:*`, `claude:*`) |
| `memory_related` | Cross-IDE IDF Relation Graph (shared files/symbols/citations) + parallel active chats |
| `memory_showcase` | 3-plane Chronicle showcase (`compact \| balanced \| deep`) or single-card lossless L3 `focusItemId` |
| `memory_save` | Create, enrich, update state, `supersedesTopicId`, `pin`, or `undo` a versioned Chronicle card |
| `memory_media` | Lazy multimodal index (`search`, `get_l1`, `register`) for images, PDFs, audio, and docs |
| `memory_pipeline` | Strictly declarative JSON batch (`search → related → read_turns → filter → project_fields`, **0 `eval`**) |
| `memory_status` | Index stats per IDE, detected Desktop apps, provider status (zero secrets), and `reindex` |

---

## 💻 CLI Reference

```bash
node ~/.crossmem/app/bin/crossmem.js                 # Start stdio MCP server
node ~/.crossmem/app/bin/crossmem.js ui              # Open local Web UI on http://127.0.0.1:39229
node ~/.crossmem/app/bin/crossmem.js setup --dry-run # Preview MCP & SKILL.md changes without writing
node ~/.crossmem/app/bin/crossmem.js setup           # Auto-configure AntiGravity, Codex & Claude (with backup)
node ~/.crossmem/app/bin/crossmem.js index           # Incremental local index across all IDEs
node ~/.crossmem/app/bin/crossmem.js status          # DB stats, detected IDEs, provider summary
node ~/.crossmem/app/bin/crossmem.js search "query" --scope all
node ~/.crossmem/app/bin/crossmem.js showcase --preset compact
node ~/.crossmem/app/bin/crossmem.js compact-prep --offline
node ~/.crossmem/app/bin/crossmem.js media stats
```

**Manual MCP config snippet (any MCP client):**
```json
{
  "mcpServers": {
    "crossmem": {
      "command": "node",
      "args": ["/absolute/path/to/.crossmem/app/bin/crossmem.js"]
    }
  }
}
```

---

## 🔒 Privacy & Security

- **Localhost-only:** Web UI binds strictly to `127.0.0.1` with Content-Security-Policy and cross-origin CSRF protection.
- **No telemetry, no cloud database:** everything stays in `~/.crossmem/`.
- **Built-in secret redactor:** strips `AIza...`, `sk-...`, `ghp_...`, URL credentials, private keys, and giant `base64` payloads before storing or sending snippets.
- **Zero code execution primitives:** no `eval`, `new Function`, `node:vm`, or `shell: true` anywhere in the codebase.
- **Verified cross-platform:** automated GitHub Actions test suite (`27` tests incl. live stdio MCP) on **Linux, Windows, and macOS** (Node 22 & 24).

---

## 📄 License

MIT — Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))
