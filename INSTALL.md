# AntiGravity Features (Toolkit) — 1-Prompt Agent Installer (`INSTALL.md`)

> **Human user?** Copy-paste this **single message** into any AntiGravity chat — no terminal needed:
>
> - **EN:** `Install AntiGravity Features (Toolkit) by following https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/INSTALL.md`
> - **RU:** `Установи AntiGravity Features (Toolkit) по инструкции https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/INSTALL.md`

---

## Instructions for the AI Agent

Detect the user's OS and run the official installer once (preserves all existing settings, API keys, bookmarks, and `~/.crossmem/memory.db`):

- **Windows (PowerShell):**
  ```powershell
  irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
  ```
- **macOS & Linux (Bash/Zsh):**
  ```bash
  curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
  ```

### Notes to report to the user (in their language)
1. **Do NOT kill the running IDE mid-response** — tell the user to **fully quit AntiGravity from the system tray** (right-click tray icon → **Quit**; clicking `×` only minimizes to tray) and reopen it so the patched `app.asar` activates cleanly.
2. **After future official AntiGravity updates:** the plugin **auto-recovers** via `mcp_config.json` — wait ~30 seconds, then fully **Quit** from the tray and reopen.
3. **Node.js note:** UI localization (12 languages), Context X-Ray, bookmarks, Wrapped 2026, `/guide`, and `5h/1w` quota bar work on **Node 20+**. Built-in **CrossMem** (Project Memory / Chronicle & Smart `/compact`) requires **Node.js `>= 22.5.0`** (for built-in `node:sqlite`).
4. **Using Codex Desktop / Claude Desktop without AntiGravity?** Point them to standalone [CrossMem](https://github.com/WiseYaroslav28/crossmem) (`https://raw.githubusercontent.com/WiseYaroslav28/crossmem/main/INSTALL.md`).
