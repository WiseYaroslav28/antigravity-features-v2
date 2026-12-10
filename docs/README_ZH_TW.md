# 🚀 AntiGravity Features (Toolkit) v5.6 — 專為 Google AntiGravity 2.0 打造的多語系、跨 IDE 記憶與 AI 生產力套件

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.6.0-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.8.0-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-快速安裝單行指令)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#-12-種語言7-步驟導覽配額條與-wrapped-2026)
[![Hot Backend Handoff](https://img.shields.io/badge/Updates-Hot%20Backend%20Handoff%20(0%20Restart)-10b981.svg)](#-無縫更新hot-backend-handoff與-stable--beta-通道)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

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

> **專為 Google AntiGravity 2.0（Windows、macOS 與 Linux）設計的輕量、100% 本機執行模組化 UI、跨 IDE 記憶與 AI 生產力套件。**
> **無需任何 API 金鑰即可開箱即用**（12 種語言、`<50 ms` 跨 IDE 搜尋、`5h/1w` 配額條、Context X-Ray、書籤、Wrapped 2026）—— 一旦連結免費的 Google Gemini API 金鑰、訂閱制 CLI 或本機 Ollama，即可立刻解鎖**專案記憶「編年史 (Chronicle)」**、**對話分支與衝突合併**、**智慧 `/compact`** 以及**多模型／訂閱 CLI 協同調度**。

---

## 🧭 目錄
1. [快速安裝（單行指令）](#-快速安裝單行指令)
2. [開箱即用（0 金鑰）與選用 AI 功能](#-開箱即用0-金鑰與選用-ai-功能)
3. [即時介面預覽（v5.6 + CrossMem v1.8）](#-即時介面預覽v56--crossmem-v18)
4. [專案記憶「編年史 (Chronicle)」、原生專案與對話分支](#-專案記憶編年史-chronicle原生專案與對話分支)
5. [Codex 與 Claude 中的 1:1 統一體驗（CrossMem v1.8）](#-codex-與-claude-中的-11-統一體驗crossmem-v18)
6. [模型中心、即時訂閱 CLI 與 SSE 心跳串流](#-模型中心即時訂閱-cli-與-sse-心跳串流)
7. [智慧 `/compact` 壓縮與 Context X-Ray](#-智慧-compact-壓縮與-context-x-ray)
8. [4 層混合對話搜尋（`Ctrl+Shift+F`）](#-4-層混合對話搜尋ctrlshiftf--f)
9. [12 種語言、7 步驟導覽、配額條與 Wrapped 2026](#-12-種語言7-步驟導覽配額條與-wrapped-2026)
10. [無縫更新（Hot Backend Handoff）與 Stable / Beta 通道](#-無縫更新hot-backend-handoff與-stable--beta-通道)
11. [隱私、安全性與架構](#-隱私安全性與架構)
12. [贊助支持、貢獻者與授權條款](#-贊助與支持)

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
<summary>🤖 不想開啟終端機？直接將 1 段提示詞貼入 AntiGravity 對話框即可安裝</summary>

- **Windows：** `請在 PowerShell 中執行以下指令，從 https://github.com/WiseYaroslav28/antigravity-features-v2 安裝 AntiGravity Features (Toolkit)：irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux：** `請在 bash 中執行以下指令，從 https://github.com/WiseYaroslav28/antigravity-features-v2 安裝 AntiGravity Features (Toolkit)：curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

</details>

<details>
<summary>🗑️ 一鍵完整移除</summary>

開啟 **`(i)` 選單 → 資訊 → 移除 AntiGravity Features…**，或執行以下指令：
- **Windows：** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux：** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 官方 AntiGravity 更新（例如 `44.9.1`）後套件不見了？**  
> 你的設定、書籤、API 金鑰以及 `~/.crossmem/memory.db` **絕對不會被清除**。請開啟 AntiGravity，等待約 30 秒讓背景 MCP 服務準備好 `app.asar.patched`，然後**從系統匣完整結束 AntiGravity**（在系統匣圖示上按右鍵 → **結束 / Quit**）並重新啟動，系統便會自動修復。

---

## 🚦 開箱即用（0 金鑰）與選用 AI 功能

| 模組／功能 | 預設狀態 | 需要 API 金鑰／AI？ | Node.js |
| :--- | :---: | :---: | :---: |
| **12 種介面語言在地化**（每語系 `9,270+` 詞彙，自動偵測作業系統語言） | ✅ **開啟** | 否（`0` 金鑰） | `20+` |
| **透過 `agy usage --json` 顯示雙層 `5h / 1w` 模型配額條**（由 [@BasimovIF-AI](https://github.com/BasimovIF-AI) 貢獻） | ✅ **開啟** | 否（`0` token） | `20+` |
| **彈性跨 IDE 搜尋**（`Ctrl+Shift+F`：`全部 / 專案 / 目前對話` + 多選 `AGY · Codex · Claude` + `FTS5` + 關聯圖譜） | ✅ **開啟** | 否（`0` 金鑰） | `20+` *（跨 IDE 需 `22.5+`）* |
| **Context X-Ray**、**訊息書籤**、**對話寬度**、**一鍵匯出 MD** | ✅ **開啟** | 否（`0` 金鑰） | `20+` |
| **7 步驟互動式介面導覽** + **本機 `/guide` 手冊** + **Wrapped 2026** | ✅ **開啟** | 否（`0` 金鑰） | `20+` |
| **Hot Backend Handoff 熱交接** + **Stable / Beta 通道切換** | ✅ **開啟** | 否（`0` 金鑰） | `20+` |
| **專案記憶「編年史 (Chronicle)」(BETA)** — 原生專案、對話分支、衝突合併、增量勾點 | ⚪ **選擇性啟用** | 🤖 免費 Gemini API（`0%` IDE 配額）、CLI 或 Ollama | `>= 22.5.0` |
| **智慧 `/compact` (BETA)** — AI 論點篩選、媒體 `L0` 摘要與無損 Handoff | ⚪ **選擇性啟用** | 🤖 免費 Gemini API、CLI、Ollama、OpenAI 或 Claude | `>= 22.5.0` |
| **語意向量與重排（Rerank）**（`ONNX CPU` / `Ollama GPU` / `Gemini API` + `Decision / Ollama / API LLM` 重排，依 IDE 獨立設定檔） | ⚪ **選擇性啟用** | ONNX/Ollama 無需金鑰（啟用前佔用 `0 MB`） | `20+` |

---

## 🖼️ 即時介面預覽（v5.6 + CrossMem v1.8）

*（以下所有截圖皆於乾淨的合成展示工作區即時算繪——完全不含任何個人資料。）*

### 專案記憶「編年史 (Chronicle)」+ 每項設定皆附詳盡 `?` 懸停提示
![編年史記憶與詳盡提示](../assets/previews/zh-TW/chronicle.webp)

### 靈活 4 層混合搜尋（`Ctrl+Shift+F`：`全部 / 目前專案 / 目前對話` + `AGY · Codex · Claude`）
![AntiGravity Features v5.6 Search (zh-TW)](../assets/previews/zh-TW/search.webp)

### 第 2 階段：對話分支合併與逐筆衝突解決
![分支合併與衝突解決](../assets/previews/zh-TW/branch-merge.webp)

### 模型中心、即時訂閱 CLI 與雙引擎協同任務路由
<table><tr><td width="50%"><img src="../assets/previews/zh-TW/search-settings.webp" alt="AntiGravity Features v5.6 Search Settings (zh-TW)" /></td><td width="50%"><img src="../assets/previews/zh-TW/models-cli.webp" alt="模型中心與訂閱 CLI" /></td></tr></table>

### Codex 與 Claude 內的 1:1 統一 CrossMem v1.8 介面（置頂工具列）
![CrossMem 1:1 統一介面](../assets/previews/zh-TW/crossmem-unified.webp)

<details>
<summary>✨ Spotlight「v5.4 + CrossMem v1.7 新功能亮點」、多語系介面與影片導覽（12 種語言）</summary>

![v5.4 新功能 Spotlight](../assets/preview-spotlight-v54.png)

![多語系在地化 RU、ZH-CN、JA、ES](../assets/preview-multilang.png)

![多語系在地化 KO、DE、FR、PT-BR](../assets/preview-multilang-more.png)

[![在 YouTube 觀看完整導覽影片（12 種語言）](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🧠 專案記憶「編年史 (Chronicle)」、原生專案與對話分支

由內建 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem)（`~/.crossmem/memory.db`，SQLite WAL）核心驅動，編年史能在不膨脹脈絡視窗的前提下，跨工作階段持續維護結構化記憶：

- **依專案 ID 管理的原生 IDE 專案登錄表：** 直接讀取 AntiGravity（透過 `~/.gemini/config/projects/*.json` + `conversation_summaries.db` 取得 `agy:<uuid>`）與 Codex（透過 `.codex-global-state.json` 取得 `codex:<uuid>`）的原生專案實體。完整支援**零資料夾專案**、**多資料夾專案**以及**共用同一資料夾的不同專案**（絕不將同一 IDE 內的兩個獨立專案錯誤合併）。臨時性的 Codex 草稿目錄（`new-chat-*`、純 UUID）會自動隱藏。
- **跨 IDE 自動關聯與手動連結：** 依據重疊路徑或相符的 Git remote，嚴格僅在**不同 IDE 之間**（`AntiGravity ↔ Codex ↔ Claude`）自動連結對應專案，並於專案抽屜內提供手動**連結／取消連結**控制項。
- **嚴格的獨立對話隔離（`🔒 獨立對話`）：** 未歸屬專案的對話（`global-unassigned` / `outside-of-project`）預設採逐對話嚴格隔離——零跨對話外洩，也無幽靈外部 IDE 徽章。你可將任一獨立對話綁定至現有或新建的零資料夾專案（`manual_project_lock = 1`），或點擊**「🚀 移轉至專案對話」**（呼叫官方 `ConversationService/CreateConversation` 或複製無損 Handoff 簡報——**絕不改動 AntiGravity 的二進位 `.db`/Protobuf 檔案**）。
- **對話分支與「↗ 合併分支 (N)」：** 在任何真實專案中，都能將實驗性工作隔離於**對話分支**內。準備好後點擊**「↗ 合併分支 (N)」**即可預覽重疊與衝突，並逐張卡片單獨決定處理方式（`取代專案卡片`、`兩者皆保留`、`保留專案卡片` 或 `略過`），完整保存修訂歷程與 `supersedes` 關聯。
- **三平面無損記憶與增量注入：** `焦點`（完整 L3 核心事實、目標與檔案）· `背景`（1–2 行摘要）· `稍後`（僅標題，`~0` token）· `封存`（`0` token，被提及時自動喚醒）。無變動的回合注入 **0 額外 token**；`Stop` 勾點近乎即時更新卡片；自動結晶器**絕不會自行釘選**卡片。
- **詳盡的 `?` 懸停／聚焦提示：** 編年史抽屜中的每項設定（`記錄並傳送給代理`、`每回合`、`工作階段開始時`、`最多等待 3 秒`、`僅記錄`、`從完整紀錄建構`、`暫停`、`對話分支`、`合併分支`）都配有清晰的在地化 `?` 提示，完整說明功能用途、成本與必要條件。

---

## 🔗 Codex 與 Claude 中的 1:1 統一體驗（CrossMem v1.8）

在 AntiGravity、Codex Desktop 與 Claude Desktop/Code 之間切換工作，毫無認知負擔：
- **附置頂工具列的 1:1 相同介面：** CrossMem 的 MCP App (SEP-1865)、Sidecar 與 WebUI 共用同一套引擎與置頂工具列，完整重現 AntiGravity Features 的操作列（`🔍 搜尋 · 📝 記憶 · ✂️ /compact · 🖼️ 媒體 · ⚙️ 選單 · ✨ · 12 語系`）。
- **嚴格綁定目前使用中對話：** 在 Codex 或 Claude 中開啟時，CrossMem 嚴格鎖定該 IDE 當下開啟的對話與專案——**絕不會將 AntiGravity 的作用中勾點工作階段外洩至 Codex**。
- **一鍵啟動：** 在 Codex 使用 `$crossmem` 技能卡片或 `/prompts:crossmem`，在 Claude 使用 `/crossmem`。

---

## 🤖 模型中心、即時訂閱 CLI 與 SSE 心跳串流

開啟 **`(i) → 模型`** 即可自由串接各式推論引擎（所有 API 金鑰皆以 `0600` 權限嚴格儲存於本機）：

| 引擎 | 消耗 IDE 配額 | 核心優勢 | 最佳適用場景 |
| :--- | :---: | :--- | :--- |
| **離線模式** *（預設）* | `0%` | `<50 ms` 搜尋、關聯圖譜、12 種語言、配額條 | 所有使用者安裝即用 |
| **免費 Google Gemini API (BYOK)** | **`0%` IDE 配額** | 多金鑰輪替池、太平洋時間 `RPD / RPM` 追蹤、自動串聯回退（`3.5 Flash Lite → 3.1 Flash Lite → Gemma 4`）+ `gemini-decision-1`（`0` 輸出 token） | 編年史與 `/compact` 的最佳免費方案 |
| **OpenAI 相容／本機 PC／Anthropic** | `0%` IDE 配額 | Ollama、LM Studio、OpenRouter、NVIDIA NIM、DeepSeek、Claude API | 隱私優先的本機模型或自訂雲端 API |
| **訂閱制 CLI（`agy`、`codex`、`claude`、`gemini`）** | 使用本機 `5h/1w` 配額 | 即時自動探索可用模型（告別過時寫死 ID）+ 常駐熱代理池 | 無需 API 金鑰即享頂級推理品質 |
| **組合雙引擎 *（推薦）*** | 極低 | 免費 `gemini-decision-1` 負責雷達偵測與過濾（`0.4s`，`0%` IDE 配額），強力 CLI/API 僅在關鍵回合啟動 | 速度、精準度與配額消耗的最佳平衡 |

- **SSE 即時心跳串流（`:streamGenerateContent?alt=sse`）：** 只要分段資料持續回傳，Gemini/Gemma 的長篇回應就能穩定維持連線；真正卡住的請求則會迅速中止並立即容錯切換。
- **自動 `408 / 503` 冷卻機制：** 過載的模型會自動進入冷卻期，並流暢導向串聯清單中的下一個健康模型。

---

## ✂️ 智慧 `/compact` 壓縮與 Context X-Ray

- **本機 Context X-Ray（`<4 ms`）：** 可選的頂部迷你進度條（`[ ▓▓▓░░ 24% ]`）+ 結構拆解（`基礎 / 對話 / 工具 / 媒體`）、作用中模型、快取命中率與可自訂自動警示（`50%–95%`）。
- **智慧 `/compact` (BETA)：** 使用已連結的 AI 引擎分析整段對話，萃取出原子化論點與附帶連結的延遲載入媒體 `L0` 描述，讓你依主題選擇 `完整保留 / 1 行摘要 / 捨棄`，俐落觸發 AntiGravity 原生 `/compact` 膠囊——或複製無損 **Handoff** 交接提示詞以開啟全新對話。

---

## 🔍 4 層混合對話搜尋（`Ctrl+Shift+F` / `⌘⇧F`）

- **直接在 `Ctrl+Shift+F` 中進行多範圍與多 IDE 彈性篩選：** 無縫切換 **`全部對話 | 專案 | 目前對話`**，自由複選任意 IDE 組合（**`AGY · Codex · Claude`**），依 **`全部 | 你 | AI`** + **`☑ 子代理`** 過濾，並可在搜尋視窗內即時預覽／複製外部 Codex/Claude 對話輪次內容。
- **依 IDE 獨立搜尋設定檔 + 本機共用向量索引：** 針對各 IDE 獨立設定 `BM25+`、`圖譜`、`AI 向量` 與 `Rerank`，附一鍵 **`套用至所有 IDE`**；底層全機共用單一向量索引，並結合提供給代理的 **Narrow-First** `SKILL.md` 檢索策略。
1. **第 1 層 — SQLite `FTS5 BM25+`（~15–50 ms）：** 常駐啟用，支援詞幹還原與跨 IDE 檢索（`AntiGravity + Codex + Claude`）。
2. **第 2 層 — 本機關聯圖譜（~3 ms）：** 依編輯過的檔案、程式碼符號與 `conversation://` 參照連結相關工作階段。
3. **第 3 層 — 選用語意向量（`ONNX CPU` / `Ollama GPU` / `Gemini API`）：** 啟用前佔用 `0 MB`；支援本機 `e5-small` / `EmbeddingGemma 300M`、GPU 版 Ollama（`bge-m3`、`qwen3-embedding`、`nomic-embed-text`）或 `gemini-embedding-001`（`768d`）。
4. **第 4 層 — 選用精準重排（`Decision` / `Ollama 離線` / `API LLM`）：** 透過 `gemini-decision-1`（`~0.3s`，`0` 輸出 token）、100% 離線本機 Ollama 或高速 API LLM 重新排序前 12 筆候選結果（絕不消耗 `5h/1w` CLI 配額）。

---

## 🌍 12 種語言、7 步驟導覽、配額條與 Wrapped 2026

- **自動偵測作業系統的 12 種語言：** `EN`、`RU`、`UK`、`DE`、`ES`、`FR`、`PT-BR`、`TR`、`ZH-CN`、`ZH-TW`、`JA`、`KO`（每語系 `9,270+` 介面與外掛詞彙，延遲載入至 IndexedDB）。
- **7 步驟互動式介面導覽** + 完整 12 種語言的本機 **`/guide`** 手冊。
- **雙層 `5h / 1w` 模型配額條**（由 [@BasimovIF-AI](https://github.com/BasimovIF-AI) 貢獻）：模型選擇器旁常駐顯示翠綠 `5h` + 靛藍 `1w` 進度條，切換模型時即時同步。
- **對話生產力工具：** 寬度預設（`Std / 960px / 1200px / Full`）、任意回合懸停書籤、一鍵匯出 Markdown `.md`、多螢幕視窗幾何記憶、Windows 系統匣還原、macOS `codesign` 與 `mac_updater.cjs`。
- **AntiGravity Wrapped 2026：** 13 頁 100% 本機執行的年度回顧互動投影片 + 兼顧隱私的 `1080×1920 PNG` 分享卡片。

---

## 🔄 無縫更新（Hot Backend Handoff）與 Stable / Beta 通道

- **Hot Backend Handoff 後端熱交接：** 自 `v5.4` 起，後端（`index.js`）與內建 CrossMem 更新透過內部 HTTP 背景常駐程式即時交接（約 0.7 秒、零殭屍程序、MCP stdio 連線不中斷）—— **後端更新完全無需重啟 IDE！**
- **Stable 與 Beta 通道：** 預設所有使用者皆維持於 **Stable**（`main`）穩定通道。開啟 **`資訊 → Beta 更新（搶先體驗）`** 即可接收早期 `beta` 建置（同時於 GitHub Releases 標註為 **`Pre-release`**，絕不影響 Stable `Latest` 版本）。
- **安靜的 Spotlight 政策：** 重大功能亮點（`✨ 新功能`）隨時可從資訊選單重新檢視，絕不在錯誤修正、測試版或安裝首日跳出打擾。

---

## 🔒 隱私、安全性與架構

- **100% 本機執行、零遙測、零代理：** 無雲端資料庫、無帳號／OAuth 攔截、無 `eval`/`new Function`；僅限本機 `127.0.0.1` 伺服器，具備 Origin/CSRF 驗證與敏感密鑰遮罩。
- **對 AntiGravity 對話資料庫嚴格唯讀：** 絕不修改 AntiGravity 的二進位 `.db` 或 Protobuf 對話封包。

<details>
<summary>🗂️ 儲存庫結構總覽</summary>

| 檔案／資料夾 | 用途 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | 零相依性模組化 UI 建置器（與 `version.json` 同步版本），組裝產出 `localization_injected.js`。 |
| [`locales/`](../locales/) | 11 套延遲載入語言包（每套 `9,270+` 詞彙）。 |
| [`index.js`](../index.js) | 執行於 `127.0.0.1:39228` 的本機 MCP 伺服器、Hot Backend Handoff 常駐程式、GitHub Stable/Beta 自動更新器、Context X-Ray、搜尋與 CrossMem API。 |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | 內嵌 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) 橋接層（原生專案、分支合併、編年史、智慧 `/compact`、CLI 代理池、統一 Core Daemon）。 |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | 關聯圖譜、選用 ONNX 向量引擎與 BYOK `gemini-decision-1` 多模態用戶端。 |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | 經 V8 驗證的安全 `app.asar` 修補器、系統匣結束原子替換器與 macOS Google 簽章驗證更新器。 |

</details>

---

## 💜 贊助與支持

如果 **AntiGravity Features (Toolkit)** 每天都為你節省寶貴時間，歡迎點亮一顆 ⭐ **GitHub Star** 或贊助專案開發：

[![透過 Tribute Web 贊助](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![透過 Telegram 贊助](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 銀行卡（網頁端）：** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram（銀行卡與 Telegram Stars）：** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 加密貨幣（Ethereum `ETH` / `ERC-20` `USDT`、`USDC`）：** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 作者與貢獻者

由 **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** 開發 — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — macOS 支援、`codesign` 重新簽署、[`mac_updater.cjs`](../mac_updater.cjs)（[PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)、[#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)）、Wrapped 2026 靈感發想與 CDN 快取修正。
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — 透過 `agy usage --json` 實現常駐顯示的 `5h / 1w` **模型配額指示器**（[Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9)、[PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)）與 Windows 零 WMI `exit_patcher.cjs` CPU 修正（[Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)）。

依據 [MIT License](../LICENSE) 授權條款釋出。
