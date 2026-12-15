# 🚀 AntiGravity Features (Toolkit) v5.6 — 專為 Google AntiGravity 2.0 打造的多語系、跨 IDE 記憶與 AI 生產力套件

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.8.6-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.12.15-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-平台與-ide-支援真實狀態)
[![Languages](https://img.shields.io/badge/語言-12%20種%20(自動偵測系統)-8b5cf6.svg)](#-4-12-種語言5h1w-配額對話書籤與日常體驗)
[![Hot Backend Handoff](https://img.shields.io/badge/更新-Hot%20Backend%20Handoff%20(免重啟)-10b981.svg)](#-無縫更新hot-backend-handoff與-stable--beta-通道)
[![Donate Tribute](https://img.shields.io/badge/💜_贊助支持-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-操作示範%20(12%20種語言)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 README 語言（12 種）：</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_TR.md">Türkçe</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <strong>繁體中文</strong> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a>
</p>

> **100% 本機執行的 Google AntiGravity 2.0（Windows、macOS 與 Linux）模組化工具套件，內建 CrossMem v1.8。**
> 開箱即用（`0` 組 API 金鑰），立即享有 `<50 ms` 跨 IDE 搜尋、12 種語言介面翻譯、`5h/1w` 雙模型配額條、Context X-Ray 與本機書籤；只要連結免費的 Gemini API 金鑰、本機 Ollama 或訂閱制 CLI，就能隨時解鎖 **AI 專案記憶「編年史 (Chronicle)」**、**對話分支與合併**以及**互動式智慧 `/compact`**。

---

## 🧭 AntiGravity Features 還是 CrossMem —— 該安裝哪一個？

- **正在使用 Google AntiGravity 2.0？** 直接在這裡安裝 **AntiGravity Features v5.6** —— [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) **已經內建其中**，並可直接從 `(i)` 選單啟動 Codex / Claude 的 CrossMem 設定。
- **只使用 OpenAI Codex Desktop / CLI、Claude Code / Desktop 或 Cursor**（未使用 AntiGravity）？請改裝獨立版 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) —— 同一個 `~/.crossmem/memory.db` 記憶大腦、完全相同的 1:1 介面，零 AntiGravity 相依性。

## 🖥️ 平台與 IDE 支援（真實狀態）

| 目標平台 / IDE | 狀態 | 說明 |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **已實機驗證** | 每日實際使用驗證：完整 AntiGravity 介面、Hot Backend Handoff 熱交接、系統匣還原、零 WMI `exit_patcher`，以及 Codex Zero-Patch 頂部工具列。 |
| **macOS** | ✅ **已實機驗證** | 經 60+ 台活躍 Mac 實機驗證（`codesign` 重新簽署與 `mac_updater.cjs` 由 [@MrRay57](https://github.com/MrRay57) 貢獻）。*（Codex 的 CrossMem 頂部列透過 `crossmem launch codex` CLI 啟動。）* |
| **Linux** | 🧪 **CI 已測試** | 安裝腳本與 CrossMem 核心已於 `ubuntu-latest` 驗證*（Codex 桌面版目前僅支援 Win/macOS）*。 |
| **Google AntiGravity 2.0** | ✅ **已實機驗證** | 主要宿主 IDE —— 完整原生整合。 |
| **OpenAI Codex Desktop & CLI** | ✅ **已實機驗證** | 內建的 CrossMem v1.8 提供 1:1 完全一致的介面、Zero-Patch 頂部列與共享專案記憶。 |
| **Claude Desktop / Claude Code** | 🧪 **Beta — 歡迎社群測試！** | JSONL 解析器、MCP 與 `/crossmem` 技能均已實作並通過單元測試，**但尚未在付費 Claude 訂閱環境中進行實機測試**。歡迎 Claude 使用者到 [Issues](https://github.com/WiseYaroslav28/antigravity-features-v2/issues) 分享回饋！ |

---

## ⚡ 快速安裝（單行指令）

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS 與 Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 免終端機（1 則對話提示詞） · 🗑️ 一鍵乾淨移除</summary>

**在 AntiGravity 對話視窗用 1 則提示詞完成安裝：**
- **Windows：** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux：** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**一鍵乾淨移除：** 開啟 **`(i)` 選單 → 資訊 → 移除 AntiGravity Features…**，或執行：
- **Windows：** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux：** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 官方更新 AntiGravity 後工具消失了？**  
> 你的設定、書籤、金鑰與 `~/.crossmem/memory.db` **絕不會被清除**。開啟 AntiGravity，等待約 30 秒讓 MCP 服務備妥 `app.asar.patched`，然後**從系統匣徹底結束 AntiGravity**（右鍵點擊系統匣圖示 → **Quit**）再重新開啟 —— 系統會自動修復還原。

---

## 🔍 1. 彈性的 4 層跨 IDE 搜尋（`Ctrl+Shift+F` / `⌘⇧F`）

**為何遠勝預設搜尋：** 不用再來回捲動歷史對話，也別再讓 Agent 用 `grep` 翻原始紀錄白白消耗訂閱額度 —— 按下 `Ctrl+Shift+F`（`⌘⇧F`），就能在 **`<50 ms` 內搜尋 AntiGravity、Codex 與 Claude 中的所有對話**。內建的 **Narrow-First `SKILL.md`** 也會引導 Agent 依序搜尋 **目前對話 → 目前專案 → 已選外部 IDE**，大幅減少無關雜訊。

![AntiGravity Features v5.6 搜尋介面 (zh-TW)](../assets/previews/zh-TW/search.webp)
*AntiGravity 內建 `<50 ms` 即時搜尋：支援 `全部 / 專案 / 此對話` 範圍、複選 `AGY · Codex · Claude`、發言者篩選（`你 / AI`）與子 Agent 切換。*

### 如何強化並自由組合搜尋層級
- **預設啟用（`0` 金鑰、`100%` 離線）：** **第 1 層（`SQLite FTS5 BM25+`）**詞幹還原全文搜尋 + **第 2 層（`關聯圖譜`，~3 ms）**自動串聯曾編輯相同檔案、符號或包含 `conversation://` 連結的對話。
- **+ 第 3 層 — 語意 AI 向量（啟用前 `0 MB`）：** 透過**跨所有 IDE 共用的單一本機索引**，依語意與同義詞找回想法：
  - **100% 離線 CPU：** `ONNX`（`EmbeddingGemma 2` `180 MB` / `BGE-M3 1024d` `545 MB`）
  - **100% 離線 GPU：** `Ollama`（`bge-m3`、`qwen3-embedding`、`nomic-embed-text`、`mxbai-embed-large`）
  - **雲端 API：** `Gemini API`（`gemini-embedding-001`，768 維）
- **+ 第 4 層 — 精準重排（Rerank）：** 使用**免費的 `Gemini Decision`（`~0.3 s`、`0` 輸出 token）**、**100% 離線 `Ollama`** 或高速 **`API LLM`** 重新排序前 12 筆命中結果（嚴格不消耗 `5h/1w` 訂閱 CLI 配額）。
- **逐 IDE 獨立控制與嚴格隱私界線：** 可針對每個 IDE 獨立開關每一層（支援一鍵 `套用至所有 IDE`），需要嚴格單一應用隔離時也能隨時停用外部 IDE。

![AntiGravity Features v5.6 搜尋設定 (zh-TW)](../assets/previews/zh-TW/search-settings.webp)
*各 IDE 獨立搜尋設定檔、可插拔 `ONNX CPU / Ollama GPU / Gemini API` 向量索引、`Decision / Ollama / API` 重排與跨 IDE 範圍控制。*

---

## 🧠 2. 專案記憶「編年史 (Chronicle)」、原生專案與對話分支

**為何遠勝每次從零開始：** 每次開啟新對話都會忘記架構規範，而冗長對話又會把關鍵決策埋進工具紀錄裡。由內建 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) 驅動的 **編年史 (Chronicle)** 會在 **3 個極省 Token 的層級**維護即時專案記憶卡片（`焦點` 完整 L3 事實 · `背景` 1–2 行摘要 · `稍後` 僅標題 `~0` token · `封存` `0` token，一旦你再次提起舊主題便自動喚醒）。差異 Hook 在無變更輪次注入 **0 額外 token**，僅在每次最終回覆後更新卡片，絕不會將臨時任務釘選為長期記憶。

![編年史記憶與詳盡工具提示](../assets/previews/zh-TW/chronicle.webp)
*AntiGravity 內的專案記憶抽屜 —— 原生專案選擇器、焦點/背景/稍後層級、隔離的對話分支，以及每個設定旁清晰易懂的 `?` 提示。*

### 專為多資料夾專案、私密實驗與跨 IDE 工作流打造
- **原生 IDE 專案實體（依 Project ID）：** 直接讀取真實的 AntiGravity（`agy:<uuid>`）與 Codex（`codex:<uuid>`）專案 —— 無衝突支援 **0 資料夾**、**多資料夾**，以及**多個不同專案共用同一個資料夾**。
- **嚴格的獨立對話隔離（`🔒 獨立對話`）：** 未歸屬專案的對話各自維持隔離、零外洩。可將任何獨立對話連結至專案（`manual_project_lock = 1`），或點擊 **「🚀 移轉至專案對話」**（透過官方 `CreateConversation` / 無損 Handoff，絕不更動 AntiGravity 的二進位 `.db`/Protobuf 檔案）。
- **對話分支與「↗ 合併分支 (N)」：** 在私密的**對話分支**中驗證高風險假設，完全不影響共享專案記憶。準備就緒後點擊 **「↗ 合併分支」**，逐張檢視重疊內容並個別決定處理方式（`取代專案卡片`、`兩者皆保留`、`保留專案卡片`、`略過`），並保存完整修訂歷程。

![分支合併與衝突解決](../assets/previews/zh-TW/branch-merge.webp)
*對話分支衝突審閱 —— 並排檢視每一張變更的卡片，合併前自由選擇取代、兩者皆保留、保留專案版本或略過。*

- **Codex 與 Claude 中的 1:1 一致介面：** 在 Codex Desktop 或 Claude Code 中開啟完全相同的專案記憶、搜尋與 `/compact` 介面 —— 嚴格繫結至該 IDE 的目前作用中對話（零跨 IDE 串流外洩）。

![CrossMem 1:1 統一介面](../assets/previews/zh-TW/crossmem-unified.webp)
*在 OpenAI Codex Desktop 內原生執行的 1:1 固定頂部列 CrossMem v1.8 介面。*

### 如何驅動編年史（依需求選擇權衡）
- **免費且 `0%` IDE 配額：** 免費 Google Gemini API 金鑰池（`gemini-decision-1` 雷達 + SSE 即時心跳串流 + `408/503` 自動冷卻）。
- **100% 離線隱私：** 本機 **`Ollama` / `LM Studio`** —— 零資料離開你的電腦。
- **零 API 金鑰：** **訂閱制 CLI（`agy`、`codex`、`claude`、`gemini`）**，支援即時自動探索可用模型。
- **組合雙引擎 *(推薦)*：** 免費的 `gemini-decision-1` 在 `~0.4 s` 內濾除雜訊（`0%` IDE 配額），而你最強的 CLI/API 模型只在關鍵架構決策輪次才被喚醒。

---

## ✂️ 3. 智慧 `/compact` 與 Context X-Ray（`<4 ms`）

**為何勝過內建 `/compact`：** 內建的自動壓縮會在黑箱中默默摘要對話，經常把你仍需要的限制條件或 Bug 細節一併刪掉。
- **即時 Context X-Ray（`<4 ms`）：** 精巧的頂部列計量條（`[ ▓▓▓░░ 24% ]`）+ 組成明細（`基礎 / 對話 / 工具 / 媒體`）、使用中模型、快取命中率，以及可自訂警告門檻（`50%–95%`）。
- **互動式智慧 `/compact`：** 擷取原子化論點 **+ 延遲載入媒體 `L0` 描述**（截圖、PDF、音訊），讓你針對每個主題選擇 **`完整保留 / 單行摘要 / 捨棄`** 並即時預覽節省比例（`75–89%`），再乾淨觸發 AntiGravity 原生 `/compact` —— 或複製無損 **Handoff** 交接摘要展開新對話。
- **可插拔 AI 後端：** 可使用免費 Gemini API 金鑰（`0%` IDE 配額）、100% 離線 Ollama、OpenAI/Anthropic API 或訂閱制 CLI 執行。

---

## 🌍 4. 12 種語言、`5h/1w` 配額、對話書籤與日常體驗

- **12 種語言原生 IDE 翻譯（`0` 金鑰）：** `EN`、`RU`、`UK`、`DE`、`ES`、`FR`、`PT-BR`、`TR`、`ZH-CN`、`ZH-TW`、`JA`、`KO`（每種語系 `9,270+` 筆 UI 與外掛詞條、自動偵測作業系統語言、延遲載入至 IndexedDB）。
- **常駐顯示的 `5h / 1w` 模型配額條**（由 [@BasimovIF-AI](https://github.com/BasimovIF-AI) 貢獻）：透過 `agy usage --json` 在模型選擇器旁即時顯示翠綠（`5h`）+ 靛藍（`1w`）雙配額條，切換模型瞬間同步。
- **[@Vldmrkh](https://github.com/Vldmrkh)** — Claude Code `Stop` 鉤子修正（[crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)）與 **Kiro IDE** 增量解析器（[crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)）。
- **社群診斷與建議：** **[@DiMaSta16](https://github.com/DiMaSta16)**（AntiGravity 2.40+ Remote-SSH `remoteWindowSecurity.js` 根因分析，[Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)）、**[@Soodoqie](https://github.com/Soodoqie)**（[Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)）、**[@kuko21061-prog](https://github.com/kuko21061-prog)**（[Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)）與 **Nilesh Sharma**（`maxChars`）。
- **本機對話書籤（`🔖`）：** 在游標旁即可為任一訊息加上行內標籤，一鍵跳回關鍵決策（嚴格逐對話隔離，零雜亂干擾）。
- **日常細節打磨：** 對話寬度預設（`Std / 960px / 1200px / Full`）、一鍵匯出 Markdown `.md`、**7 步驟互動式 UI 導覽** + 12 語言本機 `/guide`、**AntiGravity Wrapped 2026**（13 頁本機年度故事卡片 + 保護隱私的 PNG 圖片）、多螢幕視窗幾何記憶、Windows 系統匣還原，以及 macOS `codesign` 與 `mac_updater.cjs`。

<details>
<summary>✨ 圖片集：「新功能亮點」Spotlight、12 種語言預覽與 YouTube 導覽</summary>

![「新功能亮點」Spotlight v5.4](../assets/preview-spotlight-v54.png)

![多語系在地化預覽 RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![多語系在地化預覽 KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![前往 YouTube 觀看功能導覽（12 種語言）](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🤖 模型中心與 4 套即用引擎預設

開啟 **`(i) → 模型`** 即可自由混搭引擎（所有 API 金鑰皆以 `0600` 權限留存於本機；Gemini/Gemma 採用 `:streamGenerateContent?alt=sse` 即時心跳串流並具備 `408/503` 自動冷卻）：

![模型中心與 CLI 訂閱](../assets/previews/zh-TW/models-cli.webp)
*模型中心：免費 Gemini API 金鑰池、100% 離線 Ollama、即時訂閱制 CLI 自動探索與雙引擎任務路由。*

| 預設方案 | 需要連結的項目 | 消耗的 IDE 配額 | 你會獲得 |
| :--- | :--- | :---: | :--- |
| **1. 零金鑰純離線** *（預設）* | 不需連結任何項目 | `0%` | 12 語系介面、`5h/1w` 配額條、`<50 ms` FTS5 + 圖譜搜尋、ONNX 向量（選用）、Context X-Ray、書籤、Wrapped 2026。 |
| **2. 免費雲端（`0%` IDE 配額）** | 免費 Google Gemini API 金鑰 | **`0%`** | 以上全部 + 編年史專案記憶、智慧 `/compact`、`~0.3 s` Decision 重排、SSE 即時心跳與多金鑰池。 |
| **3. 100% 隱私本機電腦** | 本機 `Ollama` / `LM Studio` | `0%` | 完整 AI 記憶、GPU 語意向量（`bge-m3`/`qwen3-embedding`）、離線重排與智慧 `/compact` —— **0 位元組離開你的電腦**。 |
| **4. 組合雙引擎 *（推薦）*** | 免費 `Gemini Decision` + 訂閱 CLI 或 API | 極少 | 免費 `0.4 s` 雷達負責過濾與重排；你最強的 CLI/API 模型僅在關鍵輪次啟動。 |

---

## 🔄 無縫更新（Hot Backend Handoff）與 Stable / Beta 通道

- **Hot Backend Handoff（免重啟）：** 後端（`index.js`）與內建 CrossMem 更新可透過本機 HTTP 背景服務即時熱交接（`~0.7 s`，無殭屍程序，MCP stdio 保持連線）—— 更新後端**無需重新啟動 IDE**。
- **Stable 與 Beta 通道：** 預設所有使用者均維持在 **Stable**（`main`）。切換 **`資訊 → Beta 更新（搶先體驗）`** 即可加入 `beta` 搶先版（於 GitHub Releases 亦標示為 `Pre-release`）。
- **安靜的 Spotlight 政策：** **`✨ 新功能`** 隨時可由「資訊」選單重新開啟，絕不在錯誤修正、Beta 版或安裝首日跳出打擾。

---

## 🔒 隱私、安全與架構

- **100% 本機、零遙測、零代理：** 無雲端資料庫、不攔截 OAuth/帳號、不使用 `eval`/`new Function`，僅限本機 `127.0.0.1` 伺服器，具備 Origin/CSRF 驗證與自動機密遮罩。
- **對 AntiGravity 對話資料庫嚴格唯讀：** 絕不修改 AntiGravity 的二進位 `.db` 或 Protobuf 對話檔案。私密漏洞回報方式請參閱 [`SECURITY.md`](../SECURITY.md)。

<details>
<summary>🗂️ 儲存庫架構導覽</summary>

| 檔案 / 資料夾 | 用途 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | 零相依模組化 UI 建置器（與 `version.json` 同步版本），組裝產生 `localization_injected.js`。 |
| [`locales/`](../locales/) | 11 套延遲載入的語系套件（每套 `9,270+` 筆詞條）。 |
| [`index.js`](../index.js) | 本機 MCP 伺服器、Hot Backend Handoff 背景服務、Stable/Beta 自動更新器、Context X-Ray、搜尋與 CrossMem API（`127.0.0.1:39228`）。 |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | 內建 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) 橋接層（原生專案、分支合併、編年史、智慧 `/compact`、CLI 池、統一 Core Daemon）。 |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | 關聯圖譜、選用 ONNX 向量引擎，以及 BYOK `gemini-decision-1` 多模態用戶端。 |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | 經 V8 驗證的安全 `app.asar` 修補器、零 WMI 系統匣結束置換器，以及經 Google 簽章驗證的 macOS 更新器。 |

</details>

---

## 💜 支持與贊助

如果 **AntiGravity Features (Toolkit)** 每天都為你省下寶貴時間，請給專案一顆 ⭐ **GitHub Star** 或贊助支持開發：

[![透過 Tribute Web 贊助](https://img.shields.io/badge/💳_銀行卡_(全球與獨聯體)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![透過 Telegram 贊助](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_與銀行卡-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 銀行卡（Web）：** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram（銀行卡與 Telegram Stars）：** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 加密貨幣（Ethereum `ETH` / `ERC-20` `USDT`、`USDC`）：** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 作者與貢獻者

由 **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** 打造 — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — macOS 支援、`codesign` 重新簽署、[`mac_updater.cjs`](../mac_updater.cjs)（[PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)、[#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)）、Wrapped 2026 靈感與 CDN 快取修正。
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — 透過 `agy usage --json` 實現的常駐 `5h / 1w` **模型配額指示器**（[Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9)、[PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)）以及 Windows 零 WMI `exit_patcher.cjs` CPU 修正（[Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)）。

依據 [MIT License](../LICENSE) 授權釋出。
