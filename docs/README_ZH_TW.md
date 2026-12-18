# 🚀 AntiGravity Features (Toolkit) — 專為 Google AntiGravity 2.0 打造的多語系、原生主題、跨 IDE 記憶與 AI 生產力套件

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Release](https://img.shields.io/github/v/release/WiseYaroslav28/antigravity-features-v2?color=3b82f6&label=release)](https://github.com/WiseYaroslav28/antigravity-features-v2/releases)
[![CrossMem](https://img.shields.io/github/v/release/WiseYaroslav28/crossmem?color=10b981&label=CrossMem)](https://github.com/WiseYaroslav28/crossmem/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-平台與-ide-支援誠實狀態)
[![Languages](https://img.shields.io/badge/語言-12%20種%20(自動偵測系統)-8b5cf6.svg)](#-4-12-種語言原生-ide-主題5h1w-額度與日常體驗)
[![Hot Backend Handoff](https://img.shields.io/badge/更新-Hot%20Backend%20Handoff%20(免重啟)-10b981.svg)](#-無縫更新hot-backend-handoff與-stable--beta-通道)
[![Donate Tribute](https://img.shields.io/badge/💜_贊助支持-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-操作示範%20(12%20種語言)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=ZRVDhSiAtB8)

<p align="center">
  <strong>🌐 README 語言 (12):</strong><br/>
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

> **100% 本機執行的 Google AntiGravity 2.0（Windows、macOS 與 Linux）模組化工具套件，內建 CrossMem。**
> 開箱即用（`0` 組 API 金鑰）：完整 12 語系 AntiGravity `2.41.1` 介面、全部 **127 款 Marketplace 外掛與 71 份外掛 `README.md` 檔案**（`11,196` 個詞條 + 11 個含 Anti-Frankenstein 防護的離線延遲載入語系包）、即時 **原生 IDE 主題 / CrossMem 預設**調色盤配對、橫跨 5 款 IDE 的 `<50 ms` 跨 IDE 搜尋（外加離線 PDF/DOCX/XLSX/Markdown 解析與 CPU `EmbeddingGemma 2` 向量）、雙 `5h/1w` 額度條、Context X-Ray、本機書籤（主對話與 `/btw` 分支）、Wrapped 2026 與自我診斷。只要連結免費的 Gemini API 金鑰、IDE CLI 或本機 Ollama，60 秒內即可啟用 **AI 專案記憶（「Chronicle」）**、**睡眠整合（「Tidy Memory」）**、**主動矛盾防護**與**互動式智慧 `/compact`**。

---

## 🧭 AntiGravity Features 還是 CrossMem —— 我該安裝哪一個？

- **正在使用 Google AntiGravity 2.0？** 直接在這裡安裝 **AntiGravity Features** —— 內部**已經內建 [**CrossMem**](https://github.com/WiseYaroslav28/crossmem)**，安裝程式會自動為 AntiGravity、Codex、Claude、OpenCode 與 Kiro 執行 CrossMem 的整合設定與 60 秒設定精靈。
- **僅使用 OpenAI Codex Desktop / CLI、Claude Code / Desktop、OpenCode、Kiro IDE 或 Cursor** *(不含 AntiGravity)*？請改裝獨立版 [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) —— 同一個 `~/.crossmem/memory.db` 大腦、同樣的 1-in-1 介面，且完全不依賴 AntiGravity。

### ✨ 最新亮點 *(完整更新日誌請見 [GitHub Releases](https://github.com/WiseYaroslav28/antigravity-features-v2/releases))*
- **完整 12 語系 AntiGravity `2.41.1`、127 款外掛與 71 份 `README.md` 離線延遲載入語系包：** 將全部 12 種語言擴充至 **`11,196` 個靜態詞條**（`locales/*.json` `rev 11`，涵蓋 AntiGravity `2.41.1`、終端機、Swarm Board 與全部 **127 款 Marketplace 外掛**的 `plugin.json`、`suggestedPrompts`、`SKILL.md`、指令與規則），外加 **11 個離線延遲載入語系包**（`locales/packs/pack-<lang>.json`，每包 `419–603 KB`，快取於 IndexedDB `rev 9`），內含 **`1,043` 個複數感知動態範本**與 **`1,629` 個保留行內格式區塊**，涵蓋全部 **71 份外掛 `README.md` 檔案**與富文本 UI 連結（零 `innerHTML`、可點擊 `<a>`/`<code>`、0 ms 熱切換回 EN）；新增 **Anti-Frankenstein 防護**（未收錄的未來外掛 README 將保持純淨英文，避免出現混雜語系碎片）、對話框外掛卡片偵測、Unicode 刪節號（`Working…`）修正、`app.asar` 中的俄語系統匣在地化以及 `backendApiVersion 26`。
- **Day-1 首發支援 `Gemini Decision 2` + 雙模型 20K 免費每日額度與零閃爍統一介面：** 將內建 CrossMem 的 `When2Call` 雷達、搜尋重排（Top-24）、智慧 `/compact`（`choice` + 校準後的 `confidence` + `i` 推薦理由提示）、多模態 **Media Gate**、睡眠整合矛盾稽核與 `gemini_decide` MCP 工具全面升級至 **`gemini-decision-2`**（實測 106 張卡片耗時 `665 ms` 對比 `1,175 ms`，加速 `1.77x`），並支援自動備援回退至 **`gemini-decision-1`**（每組金鑰每日最高 **20,000 次免費請求**）；整合「專案記憶」控制器實現零閃爍開啟，再次點擊捷徑可從系統匣還原視窗，並新增依 IDE 獨立的模組開關與支援 12 語系的依任務 **`關閉（Off）`** 選項（[crossmem#12](https://github.com/WiseYaroslav28/crossmem/issues/12)）。
- **原生 AntiGravity 主題調色盤、即時切換器與原生 macOS 快速鍵（[@MrRay57](https://github.com/MrRay57) 提交的 [PR #30](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/30) 與 [crossmem#10](https://github.com/WiseYaroslav28/crossmem/pull/10)）：** 頂欄、彈出視窗、CrossMem 選單、標誌、狀態標籤、漸層與個人資料橫幅現已自動匹配 AntiGravity 目前的淺色/深色主題色彩與強調色（`--primary`），並在 **按鈕與小工具** 提供支援 12 語系的即時 **「IDE 主題 / CrossMem 預設」**切換開關；macOS 顯示原生 `⌘⇧F` / `⌘Q` 快速鍵提示；內建 CrossMem 現可偵測打包於 `ChatGPT.app` 內的新版 macOS Codex。
- **100% 統一 12 語系在地化與本機 ONNX 推論代理：** 在嚴格 CI 多國語系檢查下消除兩個倉庫中所有寫死的雙語後備字串（涵蓋 12 種語言的 `11,196` 個基礎 AntiGravity UI/外掛詞條 + `11` 個離線延遲載入語系包與每一個 CrossMem 控制項），在 Core Daemon（`127.0.0.1:39229`，排隊期間暫停計時器）中新增共用 FIFO ONNX 佇列與串流 CLI 活動看門狗，並將 Claude Code/Desktop 從 Beta 正式升格為主力支援。
- **統一 60 秒引導、Remote-SSH MCP 側邊欄與高可靠安裝程式：** `install.ps1` / `install.sh` 現已執行與 CrossMem 完全相同的設定管線（`setup`、離線 `index`、`daemon start`、全新安裝設定精靈）；貼上免費 Gemini API 金鑰即刻啟用 `every_turn` 記憶與 `gemini-decision-2` 重排；Remote-SSH 視窗（`--agy-backend=ssh`，[Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)）在不繞過 Electron 安全機制下完整保留官方 `plugin://` MCP App 側邊欄；Windows/macOS 安裝程式強化了 `git fetch + reset --hard`、脫離 Job Object 的 Explorer COM `ShellWindows` 重新啟動、`\\?\` 長路徑解壓縮以及支援 Proxy 的 `curl` 更新（[Issues #25–#29](https://github.com/WiseYaroslav28/antigravity-features-v2/issues)）。

<details>
<summary>📜 早期里程碑</summary>

- **睡眠整合（「Tidy Memory」）、矛盾防護與離線 PDF/DOCX/XLSX 搜尋：** 支援預覽確認後套用的安全記憶整理與**一鍵復原**、透過 `gemini-decision-2` 檢查釘選規則衝突、離線 CPU 解析 PDF/DOCX/XLSX/HTML/CSV、**NVIDIA NIM** 預設方案、**Wrapped 2026**、12 語系診斷頂欄橫幅，以及嚴格**自願開啟**的雙重去識別化錯誤回報（支援雙向匿名開發者回覆）。
- **EmbeddingGemma 2 (Gemma 4 · 8K)、BGE-M3 1024d 與即時 `/smartcompact` 選單：** 將預設 CPU 語意搜尋升級為 `EmbeddingGemma 2`（`~180 MB` `q4`，`768d`，`8K`）與 `BGE-M3`，新增完整脈絡送出 `KEEP / BRIEF / SILENTLY OMIT` 的即時 `/smartcompact` 斜線選單、Ollama GPU 卡片搜尋，以及 Windows 11 工作列 `AppUserModelID`（`com.google.antigravity`）圖示分離。

</details>

---

## ⚡ 快速安裝（一行指令）

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS & Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 免終端機（對話中傳送 1 則指令） · 🗑️ 一鍵乾淨移除 · 🍎 macOS 鑰匙圈簽章提示</summary>

**在 AntiGravity 對話中輸入 1 則訊息即可安裝：**
- **Windows：** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux：** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**一鍵乾淨移除：** 開啟 **CrossMem 選單 → 關於 → 解除安裝 AntiGravity Features…**，或執行：
- **Windows：** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux：** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

**macOS 鑰匙圈提示（[@MrRay57](https://github.com/MrRay57) 提交的 [PR #16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16)）：** 在「鑰匙圈存取」中建立名為 **`Antigravity Local`** 的本機自我簽署根**程式碼簽章**憑證（信任 → 程式碼簽章 → 永遠信任），讓 macOS 在 AntiGravity 更新後不再反覆要求「文件/桌面/下載」資料夾權限。

</details>

> **🛟 官方 AntiGravity 更新後套件不見了？**  
> 你的設定、書籤、API 金鑰與 `~/.crossmem/memory.db` **絕對不會被清除**。開啟 AntiGravity，等待約 30 秒讓 MCP 服務備妥 `app.asar.patched`，接著**從系統匣完整結束 AntiGravity**（macOS 按 `⌘Q` / Windows 右鍵點選系統匣圖示 → **Quit**）後重新開啟 —— 它就會自動自我修復。

---

## 🚦 首次執行機制（開箱即用 vs 60 秒 AI 設定）

| 層級 | 是否需要 API 金鑰 / AI？ | 立即生效功能 |
| :--- | :---: | :--- |
| **開箱即用（立即生效）** | **否（`0` 組金鑰）** | 完整 12 語系 AntiGravity `2.41.1` 介面、全部 **127 款外掛與 71 份 `README.md` 檔案**（`11,196` 個詞條 + 11 個離線延遲載入語系包）、即時**原生 IDE 主題 / CrossMem 預設**調色盤配對、`<50 ms` 跨 IDE 搜尋（`FTS5` + 圖譜 + CPU `EmbeddingGemma 2`）、離線 **PDF/DOCX/XLSX/Markdown** 索引、雙 `5h/1w` 額度條、Context X-Ray（`%`）、主對話 + `/btw` 書籤、對話寬度預設、Wrapped 2026 與自我診斷。 |
| **AI 記憶與壓縮（60 秒設定）** | **是** *（免費 Gemini API、IDE CLI 或本機 Ollama）* | 橫跨 5 款 IDE 的**自動專案記憶（「Chronicle」）**卡片擷取與注入、**睡眠整合（「Tidy Memory」）**、**主動矛盾防護**、**互動式智慧 `/compact`**，以及約 `0.3 s` **精準搜尋重排**（`gemini-decision-2` + `gemini-decision-1` 備援）。 |

### 首次啟動步驟
1. **執行安裝程式並重新啟動一次 AntiGravity：** 安裝程式會自動設定 AntiGravity + CrossMem（`setup`、初始離線 `index`、`daemon start`）、加入頂欄（`[🔍][📝][🔖][██%][i][EN|RU]`），並在全新安裝時開啟 **Setup Wizard（設定精靈）**。
2. **在設定精靈中挑選你的模式：**
   - **自動記憶 *（推薦）*：** 貼上一組**免費的 Google Gemini API 金鑰**（消耗 `0%` AntiGravity 額度，30 秒內透過 `gemini-decision-2` + `gemini-decision-1` 備援解鎖自動記憶與每日最高 `20,000 req/day` 免費重排、`When2Call` 雷達與矛盾防護），或選擇偵測到的 **IDE CLI 訂閱**（`agy`、`codex`、`claude`、`gemini`），或連結**本機 Ollama / LM Studio**（`>= 8B`，100% 私有）。
   - **隨選載入：** 僅在透過 MCP 請求時才載入記憶。
   - **僅限搜尋與小工具（`0` 組金鑰）：** 維持本機 CPU 搜尋、12 語系介面、額度條與書籤清爽運作，完全不會跳出任何 AI 設定提示。

![AntiGravity Features 60 秒設定精靈 (zh-TW)](../assets/previews/zh-TW/wizard.webp)
*整合式 3 步驟設定精靈（以原生 IDE 主題顯示）：不到一分鐘即可選好 IDE 範圍、語言與工作模式。*

3. **隨時自訂外觀與小工具：** 開啟 **CrossMem 選單**（頂欄的 `i` 按鈕）→ **按鈕與小工具**，即可隱藏/顯示任何頂欄按鈕，或隨時在 **IDE 主題**（承襲目前 AntiGravity 主題與強調色）與 **CrossMem 預設**（經典祖母綠）之間即時切換。

![AntiGravity Features 原生主題下的選單 (zh-TW)](../assets/previews/zh-TW/menu.webp)
*AntiGravity 內全新設計的 CrossMem 選單（原生 IDE 主題）：「自動記憶運作中」、按鈕與小工具、語言、模型與金鑰、診斷、更新、Wrapped 2026 與設定精靈。*

![AntiGravity Features 按鈕與即時主題切換器 (zh-TW)](../assets/previews/zh-TW/widgets-theme.webp)
*按鈕與小工具設定：個別開關頂欄控制項、對話書籤與額度條，並在原生 IDE 主題與經典 CrossMem 預設之間即時切換。*

---

## 🔍 1. 4 層跨 IDE 搜尋（`Ctrl+Shift+F` / `⌘⇧F`）與本機文件

**為什麼需要它：** 按下 `Ctrl+Shift+F`（macOS 為 `⌘⇧F`）即可在 **`<50 ms`** 內搜尋**橫跨 AntiGravity、Codex、Claude、OpenCode 與 Kiro 的每一段對話、專案記憶卡片與本機 `PDF / DOCX / XLSX / Markdown` 檔案** —— 再也不必為了 grep 原始紀錄而白白消耗訂閱對話額度。
- **第 1 層（`FTS5 BM25+`）+ 第 2 層（`關聯圖譜`，`~3 ms`）：** 即時關鍵字 + 檔案/符號圖譜搜尋（`0` 組金鑰，100% 離線）。
- **第 3 層（透過 ONNX Broker 共用語意向量）：** 跨對話與記憶卡片依語意及同義詞搜尋（預設 `EmbeddingGemma 2` `180 MB` CPU、`BGE-M3 1024d` CPU、`Ollama GPU` 或 `Gemini API`）。
- **第 4 層（精準重排）：** 使用**免費的 `gemini-decision-2`（`~0.3 s`，`0` 輸出 token，自動回退至 `gemini-decision-1`）**、**離線 `Ollama`** 或高速 **API LLM** 對前 24 筆結果重新排序（絕不消耗 `5h/1w` CLI 額度）。

![AntiGravity Features 4 層跨 IDE 搜尋 (zh-TW)](../assets/previews/zh-TW/search.webp)
*`<50 ms` 跨 IDE 搜尋涵蓋記憶卡片、多 IDE 對話訊息與已索引的 `PDF / DOCX / Markdown` 檔案，具備完整的來源與發言者篩選器。*

---

## 🧠 2. 專案記憶「Chronicle」、睡眠整合與對話分支

**為什麼需要它：** 新對話會遺忘昨天的架構決策，超長對話又會把規則埋沒在工具紀錄檔裡。由內建 [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) 驅動的 **Chronicle** 在 **3 個省 Token 的平面**中維護活知識卡片（`Focus` 完整 L3 事實 · `Background` 1–2 行 · `Later` 僅標題 `~0` tokens · `Archive` `0` tokens，只要一提到舊主題就會自動喚醒）。
- **原生專案與獨立隔離：** 讀取全部 5 款 IDE 的真實專案 ID（安全相容 0 資料夾、多資料夾與共享資料夾專案）。無所屬專案的對話會嚴格保持隔離（`🔒 獨立對話`），直到手動綁定為止。
- **睡眠整合（「Tidy Memory」）+ 一鍵復原：** 安全封存已完成計畫、合併重複卡片、精簡冗長摘要、稽核矛盾與過期缺陷並標記磁碟上遺失的 `linked_files`，完全不耗費 CLI 額度。
- **主動矛盾防護：** 透過 `gemini-decision-2`（精準度約 `98–99%`，自動使用 `gemini-decision-1` 備援）捕捉與已釘選規則相牴觸或重複先前失敗做法的情況。
- **對話分支與「合併分支」：** 在私有分支中放心驗證高風險構想，合入共用專案記憶前可逐張卡片解決衝突。

![AntiGravity Features 專案記憶 Chronicle (zh-TW)](../assets/previews/zh-TW/memory.webp)
*AntiGravity 內的專案記憶：「自動記憶」、「AI 所見內容」、`專案 / 目前對話` 切換鈕、`Focus / Background / Later / Archive` 平面計數、5 IDE 篩選、已釘選規則與「合併分支」。*

---

## ✂️ 3. 互動式智慧 `/compact` 與即時 Context X-Ray（`<4 ms`）

**為什麼需要它：** 內建自動壓縮在黑箱中默默摘要，經常把關鍵規則遺漏。
- **即時 Context X-Ray（`<4 ms`）：** 精巧的頂欄指示器（`42%`）+ 佔用明細（`Base / Chat / Tools / Media`）、目前模型、快取命中率與可自訂的警示門檻（`50%–95%`）。
- **互動式智慧 `/compact` 與 `/smartcompact` 斜線選單：** 輸入 `/sm` 或點擊脈絡指示條，即可萃取出原子化論點與惰性媒體 `L0` 描述，檢視各主題的 **`i` 推薦理由**，挑選 **`保留 / 簡述 / 捨棄`** 並即時預覽節省幅度（`75–89%`），再觸發乾淨壓縮或無損交接。

![AntiGravity Features 互動式智慧壓縮 (zh-TW)](../assets/previews/zh-TW/compact.webp)
*互動式智慧 `/compact`：即時 `84.2k → 14.2k (≈−83%)` 縮減計量表、目前路由模型、彩色主題標籤與逐主題 `保留 / 簡述 / 捨棄` 分流。*

---

## 🌍 4. 12 種語言、原生 IDE 主題、`5h/1w` 額度與日常體驗

- **12 語系原生 IDE、127 款外掛與 71 份 `README.md` 翻譯（`0` 組金鑰）：** `EN`、`RU`、`UK`、`DE`、`ES`、`FR`、`PT-BR`、`TR`、`ZH-CN`、`ZH-TW`、`JA`、`KO`（`11,196` 個基礎詞條 + `11` 個包含 `1,043` 個複數感知範本與 `1,629` 個保留行內格式區塊的離線延遲載入語系包，針對未收錄外掛的 Anti-Frankenstein 防護、自動偵測作業系統語系、IndexedDB `rev 9` 快取，100% CI 檢查）。
- **即時原生 IDE 主題與切換器：** 自動適應每一種淺色與深色 AntiGravity 主題（包含自訂強調色），並支援隨時一鍵切回經典 CrossMem 祖母綠配色。
- **常駐顯示的 `5h / 1w` 模型額度條**（由 [@BasimovIF-AI](https://github.com/BasimovIF-AI) 貢獻）：模型選擇器旁即時顯示 `5h` 與 `1w` 用量條，切換模型時同步更新。
- **本機對話書籤（`🔖`）：** 在主對話與 `/btw` 側邊分支中標記重要提問與回覆，一鍵跳轉定位。
- **日常打磨細節：** 對話寬度預設（`Std / 960px / 1200px / Full`）、一鍵匯出 Markdown `.md`、**Wrapped 2026** 跨 IDE 年度回顧、Windows 11 工作列 `AppUserModelID` 圖示分離、系統匣還原、Remote-SSH 官方 `plugin://` MCP 側邊欄，以及 macOS `codesign` 與 `mac_updater.cjs`。

<details>
<summary>✨ 展示廊：12 語系 AntiGravity 在地化與 YouTube 操作示範</summary>

![多語系在地化 RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![多語系在地化 KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![在 YouTube 觀看操作示範（12 種語言）](https://img.youtube.com/vi/ZRVDhSiAtB8/maxresdefault.jpg)](https://www.youtube.com/watch?v=ZRVDhSiAtB8)

</details>

---

## 🤖 4 組即開即用引擎預設

| 預設方案 | 需要連結 | IDE 額度消耗 | 獲得能力 |
| :--- | :--- | :---: | :--- |
| **1. 零金鑰離線** *（預設）* | 無需設定 | `0%` | 12 語系介面、原生主題、`5h/1w` 額度條、`<50 ms` FTS5 + 圖譜 + CPU `EmbeddingGemma 2` 搜尋、PDF/DOCX/XLSX 索引、Context X-Ray、書籤、Wrapped 2026。 |
| **2. 免費雲端（`0%` IDE 額度）** | 免費 Google Gemini API 金鑰 | **`0%`** | 以上全部 + Chronicle 專案記憶、Tidy Memory、矛盾防護、智慧 `/compact`、約 `0.3 s` `gemini-decision-2` 重排（含 `gemini-decision-1` 備援，最高 `20,000 req/day`）、SSE 即時心跳與多金鑰集區。 |
| **3. 100% 私有本機 PC** | 本機 `Ollama` / `LM Studio`（`>= 8B`） | `0%` | 完整 AI 記憶、GPU 語意向量（`bge-m3` / `qwen3-embedding`）、離線重排與智慧 `/compact` —— **0 位元組離開你的電腦**。 |
| **4. 組合搭檔 *（推薦）*** | 免費 `Gemini Decision` + 訂閱制 CLI（`agy`/`codex`/`claude`）或 API（`NVIDIA NIM` / OpenAI / Anthropic） | 極低 | 免費 `0.4 s` 雷達負責過濾與重排；只有重要的架構回合才會透過常駐複用的 CLI 連線池呼叫你的最強模型。 |

---

## 🖥️ 平台與 IDE 支援（誠實狀態）

| 目標平台 / IDE | 狀態 | 詳細說明 |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **已驗證** | 每日實機測試：完整 AntiGravity UI、Hot Backend Handoff、系統匣還原、Explorer COM `exit_patcher`、Codex 零修補頂欄與 OpenCode 小工具。 |
| **macOS** | ✅ **已驗證** | 實機驗證通過（[@MrRay57](https://github.com/MrRay57) 貢獻的 `codesign`、`mac_updater.cjs`、原生 `⌘⇧F`/`⌘Q` 快速鍵與 `ChatGPT.app` Codex 支援）。 |
| **Linux** | ✅ **通過 CI 測試** | 在 `ubuntu-latest` 上通過完整安裝、建置與無頭 Chromium E2E 測試套件 *（Codex 桌面應用程式僅提供 Win/macOS 版）*。 |
| **Google AntiGravity 2.0** | ✅ **主力支援** | 完整原生整合、12 語系 DOM/外掛翻譯、原生 IDE 主題、`/btw` 書籤、Remote-SSH `plugin://` MCP 側邊欄與自我診斷。 |
| **Codex、Claude 與 OpenCode** | ✅ **主力支援** | 內建 CrossMem 在 Codex、Claude Code/Desktop 與 OpenCode 之間共用 `~/.crossmem/memory.db` 與完全一致的 1-in-1 介面。 |
| **Kiro IDE / CLI** | 🧪 **Beta 測試** | 透過內建 CrossMem 提供 `~/.kiro/sessions/` 增量解析器、MCP 與勾點支援（[@Vldmrkh](https://github.com/Vldmrkh) 提交的 [crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)）。 |

---

## 🔄 無縫更新（Hot Backend Handoff）與 Stable / Beta 通道

- **Hot Backend Handoff（免重啟）：** 後端（`index.js`）與內建 CrossMem 更新透過本機 HTTP 常駐程式即時熱交接（`~0.7 s`，零殭屍程序，MCP stdio 維持不斷線）。
- **Stable vs Beta 通道：** 預設所有人都在 **Stable**（`main`）通道。可於 **CrossMem 選單 → 更新** 切換，搶先測試 `beta` 預先發行版。
- **100% 本機與私密：** 無雲端資料庫、無遙測、僅限本機 `127.0.0.1` 的伺服器（具備 Origin/CSRF 驗證）、唯讀存取 AntiGravity 的二進位 `.db`/Protobuf 檔案，以及嚴格自願開啟的雙重去識別化診斷報告。詳見 [`SECURITY.md`](../SECURITY.md)。

<details>
<summary>🗂️ 倉庫結構導覽</summary>

| 檔案 / 資料夾 | 用途 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | 零相依性模組化 UI 建置器（與 `version.json` 同步），用於組裝 `localization_injected.js`。 |
| [`locales/`](../locales/) | 10 份基礎語系辭典（每份 `11,196` 個詞條）+ [`locales/packs/`](../locales/packs/)（11 個離線延遲載入語系包，含 `1,043` 個複數感知範本與 `1,629` 個區塊，涵蓋 71 份外掛 README，100% CI 檢查）。 |
| [`index.js`](../index.js) | 執行於 `127.0.0.1:39228` 的本機 MCP 伺服器、Hot Backend Handoff 常駐程式、Stable/Beta 自動更新器、Context X-Ray、搜尋與 CrossMem API。 |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | 內嵌的 [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) 橋接層（原生專案、分支合併、Chronicle、智慧 `/compact`、ONNX 代理、整合 Core Daemon）。 |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | 經 V8 驗證的安全 `app.asar` 修補程式、由 Explorer 啟動的系統匣結束替換器，以及驗證 Google 簽章的 macOS 更新器。 |

</details>

---

## 💜 贊助與支持

如果 **AntiGravity Features (Toolkit)** 每天都在幫你省下時間，歡迎留下一顆 ⭐ **GitHub Star** 或贊助專案開發：

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 銀行卡（網頁）：** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram（銀行卡 & Telegram Stars）：** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 加密貨幣（Ethereum `ETH` / `ERC-20` `USDT`, `USDC`）：** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 作者與貢獻者

由 **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** 建立 — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** —— macOS 支援、持久性鑰匙圈 `codesign` 與 [`mac_updater.cjs`](../mac_updater.cjs)（[PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)、[#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)、[#16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16)）、即時原生 AntiGravity 主題調色盤與 macOS 快速鍵（[PR #30](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/30)）、macOS `ChatGPT.app` Codex 偵測（[crossmem#10](https://github.com/WiseYaroslav28/crossmem/pull/10)）、Wrapped 2026 靈感與 CDN 快取修復。
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** —— 基於 `agy usage --json` 的常駐 **`5h / 1w` 模型額度指示器**（[Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9)、[PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)）與 Windows 零 WMI 的 `exit_patcher.cjs` CPU 修正（[Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)）。
- **[@Vldmrkh](https://github.com/Vldmrkh)** —— CrossMem Claude Code `Stop` 勾點修復（[crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)）、增量 **Kiro IDE** 解析器（[crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)）與語意卡片搜尋 / Ollama GPU Radar（[crossmem#8](https://github.com/WiseYaroslav28/crossmem/issues/8)）。
- **社群診斷與構想：** **[@DiMaSta16](https://github.com/DiMaSta16)**（Remote-SSH `remoteWindowSecurity.js` 分析，[Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)）、**[@Soodoqie](https://github.com/Soodoqie)**（依任務指定本機 `OpenAI / Ollama` 路由，[Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)）、**[@kuko21061-prog](https://github.com/kuko21061-prog)**（Windows CP1251 右鍵選單編碼，[Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)）以及 **Nilesh Sharma**（`maxChars` 對話輪次讀取預算）。

依 [MIT License](../LICENSE) 條款授權。
