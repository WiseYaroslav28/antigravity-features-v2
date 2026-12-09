# 🚀 AntiGravity Features (Toolkit) v5.0.1 — 專為 Google AntiGravity 2.0 打造的多語系、記憶與 AI 增強套件

![AntiGravity Features (Toolkit) v5.0.1](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.0.1-blue.svg)](../version.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Target](https://img.shields.io/badge/Google%20AntiGravity-2.0%2B-orange.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#1--12-種語言支援作業系統自動偵測與延遲載入)
[![Zero CDP](https://img.shields.io/badge/Hot--Reload-Zero%20CDP%20Required-10b981.svg)](../index.js)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_贊助支持-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 README 語言：</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <strong>繁體中文</strong> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_TR.md">Türkçe</a>
</p>

> **專為 Google AntiGravity 2.0（Windows、macOS 與 Linux）設計的純淨、輕量、100% 本地端模組化 UI、跨 IDE 記憶與 AI 工具套件：**
> **內建 [CrossMem v1.0.1](https://github.com/WiseYaroslav28/crossmem)**（**專案記憶／編年史**，具備雙層無損漸進式揭露、僅增量 `PreInvocation`、**整個專案／此對話**隔離、Codex/Claude 跨端來源，以及含媒體辨識的**智慧 `/compact` 壓縮**）、**4 層混合對話搜尋**（`Ctrl+Shift+F`）、**統一三標準模型中心**（Google Gemini API 含 `RPD|RPM`、OpenAI 相容／本機 Ollama／NVIDIA NIM、Anthropic Claude）、**雙層 `5h/1w` 模型配額條**（由 [@BasimovIF-AI](https://github.com/BasimovIF-AI) 貢獻）、**12 種介面語言與作業系統自動偵測（每語系 9,270+ 詞彙）**、**AntiGravity Wrapped 2026**、本機 **`/guide` 手冊**、**Context X-Ray**、**訊息書籤**、**一鍵匯出 Markdown**，以及**免 CDP 即時熱更新（Zero-CDP）**。

---

## 🎬 v3.9 完整功能實機展示（支援12種語言配音與字幕）

[![在 YouTube 觀看 AntiGravity Features Toolkit 展示影片（12種語言）](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

*點擊前往 YouTube 觀看 — 已內建繁體中文及其他11種語言配音與字幕。*

---
## 🖼️ 實際介面預覽

### Toolkit 控制項、本地端 Context 監控器與 12 語系選單
![AntiGravity Features (Toolkit) 控制項](../assets/preview-toolkit.png)

### 即時多語系在地化（`RU`、`简体中文`、`日本語`、`Español`）
![多語系在地化 RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

<details>
<summary>🌍 查看更多語系（<code>한국어</code>、<code>Deutsch</code>、<code>Français</code>、<code>Português (BR)</code>、<code>繁體中文</code>、<code>Українська</code>、<code>Türkçe</code>）</summary>

![多語系在地化 KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

</details>

---

## ✨ `v5.0` 新增功能（為何從 `v3.11` 直接跳至 `v5.0`）

`v5.0` 是一次**重大架構躍升**：套件現改採簡潔的模組化註冊表（[`modules.json`](../modules.json)），並將完整的跨 IDE 記憶引擎 [**CrossMem v1.0.1**](https://github.com/WiseYaroslav28/crossmem) 直接內建於 `crossmem-bundle/`，完全無需額外安裝。

### 🚦 預設啟用 vs 選用功能

| 模組／功能 | 預設狀態 | 需要 API 金鑰？ | Node.js |
| :--- | :---: | :---: | :---: |
| **12 語系 UI 在地化**（作業系統自動偵測） | ✅ **開啟** | 否（`0` 金鑰） | `20+` |
| **Context X-Ray、書籤、對話欄寬、MD 匯出** | ✅ **開啟** | 否（`0` 金鑰） | `20+` |
| **AntiGravity Wrapped 2026** ＋ **本機 `/guide`（12 語）** | ✅ **開啟** | 否（`0` 金鑰） | `20+` |
| **智慧對話搜尋**（`Ctrl+Shift+F`，SQLite `FTS5` ＋關聯圖譜） | ✅ **開啟** | 否（`0` 金鑰） | `20+` *（跨 IDE 需 `22.5+`）* |
| **模型配額指示器（`5h / 1w`）**（`@BasimovIF-AI`，PR #10） | ✅ **開啟** | 否（`0` Token） | `20+` |
| **智慧對話壓縮（`/compact`）**（壓縮前重點挑選＋媒體 L0） | ✅ **開啟** *（按鈕就緒）* | 🤖 是 *（需 AI 模型擷取重點）* | `>= 22.5.0` |
| **專案記憶／編年史（CrossMem）** — 自動卡片與 Hook 注入 | ⚪ **關閉** *（手動啟用）* | 🤖 是 *（免費 Gemini／Ollama／OpenAI／Claude）* | `>= 22.5.0` |
| **離線 ONNX 語意向量**（`e5-small`／`EmbeddingGemma`） | ⚪ **關閉** *（手動啟用）* | 否（本機 ONNX） | `20+` |

*（在 Node 20 環境下，所有核心 UI、多語系、配額條與 Context X-Ray 功能皆可正常運作；開啟 CrossMem 時會清楚提示升級至 Node `>= 22.5.0` 以使用內建 `node:sqlite`。）*

### `v5.0.0 – v5.0.1` 重點亮點
- **🧠 專案記憶／編年史（內建 [CrossMem v1.0.1](https://github.com/WiseYaroslav28/crossmem)）：** 三平面主題記憶（`Focus · Background · Later · Archive`），儲存於本機 `~/.crossmem/memory.db`，跨 **AntiGravity、Codex Desktop 與 Claude Desktop/Code** 共用（另提供獨立儲存庫 [`WiseYaroslav28/crossmem`](https://github.com/WiseYaroslav28/crossmem) 與本機 Web UI `127.0.0.1:39229`）。支援雙層無損漸進式揭露、**僅增量 `PreInvocation` Hook**（未變動回合 `0` 額外 Token）、一鍵 **整個專案／此對話（Full Project / This Chat）** 隔離工具列＋`Codex`／`Claude` 外部 IDE 標籤、即時 **👁 Agent Context 檢視器**、寫入端防劫持防護（`coherence_gate`、`lockIdentity`、`wrong_target`）、`[PLAN]` 與已實作防幻覺規則，以及乾淨的**空白歡迎畫面隔離**（尚未開啟對話時不顯示無關的 `No workspace` 卡片或誤判沙漏）。
- **✂️ 智慧對話壓縮（`/compact`）：** 在執行 `/compact` 前檢視目前對話，擷取原子化重點與延遲載入媒體摘要（`L0 + 連結`），讓您自由決定要保留、精簡或捨棄的內容。
- **🤖 統一三標準模型中心（`(i) → AI`）：** 單一介面整合 **Google Gemini API**（多金鑰池＋雙欄 `RPD | RPM` `<progress>` 追蹤，依太平洋時間重置）、**OpenAI 相容／本機模型**（OpenRouter、NVIDIA NIM／Nemotron、DeepSeek、Ollama、LM Studio）與 **Anthropic Claude**。
- **📊 雙層堆疊 `5h / 1w` 模型配額條（由 [@BasimovIF-AI](https://github.com/BasimovIF-AI) 貢獻）：** 在模型選擇器旁清楚呈現翠綠（`5h`）＋靛藍（`1w`）堆疊進度條，透過官方 `agy usage --json` 取得資料，切換模型時即時更新（`MutationObserver`）。
- **🛡️ Windows AntiGravity `44.9.1` 修補存活修復＋12 語系系統通知：** 修復 `exit_patcher.cjs` 中 `taskkill /T` 誤終止自身的問題，加入原子化 `app.asar.patched` 暫存與 4× SHA-256 驗證，並在 AntiGravity 更新後等待從系統匣完整結束時，顯示一次溫和的原生母語系統通知。

---

## 🛟 疑難排解：AntiGravity 更新後外掛消失了？

當官方 Google AntiGravity 自動更新（例如 `44.9.1`）時，會以全新的未修補檔案取代 `app.asar` —— **您的 `mcp_config.json`、設定、書籤與記憶資料庫（`~/.crossmem/memory.db`）都不會被清除**，因此**通常無需重新安裝**：

1. **自動復原（建議）：** 開啟 AntiGravity，等待 **約 30 秒**讓背景 MCP 伺服器（`index.js`）自動下載 `v5.0` 並建置 `app.asar.patched`，接著**從系統匣完整結束 AntiGravity**（在系統匣圖示按右鍵 → **Quit／結束**；點擊視窗 `×` 只會縮小到系統匣！），再重新開啟即可。
2. **一行指令備援方案**（若先前關閉了 `autoUpdate` 或仍顯示未修補）：執行下方安裝指令（所有設定、API 金鑰與 `~/.crossmem/memory.db` 皆會完整保留）：
   - **Windows：** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
   - **macOS & Linux：** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

---

## ✨ 核心功能（`v3.x` → `v5.0`）

### 1. 🌍 12 種語言支援：作業系統自動偵測與延遲載入
Google AntiGravity 2.0 原生僅提供英文介面。**AntiGravity Features (Toolkit)** 會在首次啟動時自動偵測您的作業系統語言（`navigator.languages` / `Intl`），無需任何手動設定：
- **日文作業系統** → 直接以日文介面開啟（`[ EN | JA ▾ ]`）
- **俄文作業系統** → 直接以旗艦級 100% 精修俄文開啟（`[ EN | RU ▾ ]`）
- **英文作業系統** → 維持原始英文介面（`[ 🌐 EN ▾ ]`），同時啟用所有 UX Toolkit 功能，絕不強制翻譯
- **即時切換且零負擔：** 非英文語系包（各含 `9,270+` 筆 UI 與外掛詞彙）採用按需延遲載入並快取於 `IndexedDB`，記憶體中僅保留**單一**啟用中的語系。

| 語言代碼 | 語言 | README | 涵蓋範圍 |
| :--- | :--- | :--- | :--- |
| `en` | **English** | [README.md](../README.md) | 原生英文介面＋完整 Toolkit UI |
| `ru` | **Русский** | [docs/README_RU.md](README_RU.md) | 旗艦級 100% 人工精修 UI＋116 個 Marketplace 外掛＋動態步驟引擎 |
| `zh-CN` | **简体中文** | [docs/README_ZH_CN.md](README_ZH_CN.md) | 完整 UI 與外掛詞庫（9,270+ 詞彙）＋動態範本＋Toolkit UI |
| `zh-TW` | **繁體中文** | [docs/README_ZH_TW.md](README_ZH_TW.md) | 完整 UI 與外掛詞庫（9,270+ 詞彙）＋動態範本＋Toolkit UI |
| `es` | **Español** | [docs/README_ES.md](README_ES.md) | 完整 UI 與外掛詞庫（9,270+ 詞彙）＋動態範本＋Toolkit UI |
| `pt-BR` | **Português (BR)** | [docs/README_PT_BR.md](README_PT_BR.md) | 完整 UI 與外掛詞庫（9,270+ 詞彙）＋動態範本＋Toolkit UI |
| `ja` | **日本語** | [docs/README_JA.md](README_JA.md) | 完整 UI 與外掛詞庫（9,270+ 詞彙）＋動態範本＋Toolkit UI |
| `ko` | **한국어** | [docs/README_KO.md](README_KO.md) | 完整 UI 與外掛詞庫（9,270+ 詞彙）＋動態範本＋Toolkit UI |
| `de` | **Deutsch** | [docs/README_DE.md](README_DE.md) | 完整 UI 與外掛詞庫（9,270+ 詞彙）＋動態範本＋Toolkit UI |
| `fr` | **Français** | [docs/README_FR.md](README_FR.md) | 完整 UI 與外掛詞庫（9,270+ 詞彙）＋動態範本＋Toolkit UI |
| `uk` | **Українська** | [docs/README_UK.md](README_UK.md) | 完整 UI 與外掛詞庫（9,270+ 詞彙）＋動態範本＋Toolkit UI |
| `tr` | **Türkçe** | [docs/README_TR.md](README_TR.md) | 完整 UI 與外掛詞庫（9,270+ 詞彙）＋動態範本＋Toolkit UI |

---

### 2. 🧠 本地端 Context Window 監控器（零延遲、高度可自訂）
不再於任務進行到一半時被突如其來的自動壓縮（auto-compaction）打斷。直接從磁碟讀取目前對話的本地 `transcript.jsonl` 結尾資料，耗時 **< 4 ms**（零伺服器輪詢、零卡頓）：
- **隨時開關：** 可在 Toolkit 面板中隨時啟用或停用。
- **行內迷你進度條**（可選核取方塊）：流暢地嵌於頂部工具列語言切換器左側（`[ ▓▓▓░░ 42% ]`），切換對話時呈現平滑載入微光動畫，具備階段色彩提示（翠綠 → 琥珀 → 珊瑚紅），點擊即可展開緊貼進度條下方的詳細統計（精確 Token 用量 `used / limit`、使用中模型、快取命中率、上一則回覆 Token 數，以及一鍵 `Copy /compact`）。
- **可自訂臨界值自動提醒**（`50%` – `95%`，預設 `80%`）：當隱藏迷你進度條時，每當目前對話接近您設定的臨界值，會在每個填滿週期從頂部工具列下方平穩滑出提示一次。

---

### 3. 📐 對話版面與生產力工具（原生外觀設定所缺少的功能）
AntiGravity 原生已提供色彩主題與字體大小設定，因此 **Toolkit** 避免重複造輪，專注於補足真正缺少的實用功能：
- **對話欄寬調整：** 可在 `Std`、`960px`、`1200px` 與 `Full (94%)` 之間切換，完美適配超寬螢幕。
- **對話訊息書籤：** 將游標移至你的訊息或 AI 回覆上並點擊右側書籤圖示即可收藏（支援選填自訂備註），隨時從頂部工具列書籤按鈕一鍵跳轉回重點內容，可在 Toolkit 設定中自由開關。
- **一鍵匯出對話為 Markdown（`.md`）：** 直接從磁碟完整匯出目前對話（包含已捲動出畫面的歷史回合），輸出為結構清晰的 Markdown 檔案。
- **UI 與系統層級修復：** 加寬模型選擇器面板（避免模型名稱／標籤被截斷）、多螢幕視窗位置與幾何尺寸記憶、Windows 系統匣左鍵點擊還原視窗，以及安全的 macOS `codesign` 與 `mac_updater.cjs` 支援。

---

### 4. 🛡️ 純淨、安全且 100% 本地運行
- **不使用 Proxy、不攔截網路流量、不竄改 OAuth／帳號資訊，且零遙測（Zero Telemetry）。**
- **無需開啟 CDP 連接埠：** 透過 `127.0.0.1:39228` 進行熱重載，並在套用前使用 V8 語法檢查（`node --check`）驗證每一個更新後的檔案。
- **一鍵乾淨解除安裝：** 可直接從頂部工具列的 Toolkit 面板（或一行終端機指令）完整移除並還原原廠 `app.asar`。

---

## ⚡ 一行指令安裝（Windows 與 macOS）

### 方式一 — 終端機安裝（無需預裝 Git）

**Windows（PowerShell）：**
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

**macOS（支援 Apple Silicon 與 Intel — 含自動 `codesign` 重新簽章）：**
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

### 方式二 — 直接讓 AntiGravity 自行安裝（自我安裝提示詞）
將以下提示詞貼到任一 AntiGravity 對話視窗即可：
- **Windows：**
  > `請在 PowerShell 中執行以下命令，從 https://github.com/WiseYaroslav28/antigravity-features-v2 安裝 AntiGravity Features (Toolkit)：irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS：**
  > `請在 bash 中執行以下命令，從 https://github.com/WiseYaroslav28/antigravity-features-v2 安裝 macOS 版 AntiGravity Features (Toolkit)：curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

### 🗑️ 乾淨解除安裝
開啟 **`i`** Toolkit 面板 → **Updates** 分頁 → 點擊 **Uninstall toolkit…**，或執行以下指令：
- **Windows：** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS：** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

---

## 🗂️ 專案架構

| 檔案 / 資料夾 | 用途說明 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | 模組化原始碼（`i18n-core.js`、`helpers.js`、`dict-ui.js`、`dict-plugins.js`、`step-engine.js`、`regex-rules.js`、`dom-engine.js`、`toolkit-features.js`、`topbar-ui.js`、`terminal-boot.js`），零外部相依即可建置（`npm run build`）。 |
| [`locales/`](../locales/) | 按需延遲載入的 JSON 詞庫（每語系 9,270+ 詞彙），包含 `zh-CN`、`zh-TW`、`es`、`pt-BR`、`ja`、`ko`、`de`、`fr`、`uk`、`tr`（快取於本地 IndexedDB）。 |
| [`index.js`](../index.js) | 本地 MCP 伺服器、GitHub 自動更新器、HTTP 熱重載（`/localization.js`）、按需語系伺服器（`/locales/:lang.json`）、本地 Context 監控（`/context-usage`）以及 Markdown 匯出器（`/export-chat`），運行於 `127.0.0.1:39228`。 |
| [`auto_patcher.cjs`](../auto_patcher.cjs) & [`exit_patcher.cjs`](../exit_patcher.cjs) | 具備 V8 語法驗證與靜默背景更新替換機制的 `app.asar` 安全修補程式。 |
| [`mac_updater.cjs`](../mac_updater.cjs) | 安全的 macOS AntiGravity 更新程式，具備 SHA-512 與 Google LLC `EQHXZ8M8AV` 簽章驗證以及原子化回滾（atomic rollback）。 |
| [`backup_manager.js`](../backup_manager.js) | 多螢幕視窗位置與幾何尺寸記憶模組。 |

---

## 💜 支持與贊助

如果 **AntiGravity Features (Toolkit)** 每天都能為您節省寶貴時間，歡迎從世界各地贊助支持本專案的持續開發：

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 銀行卡贊助（網頁版）：** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram（銀行卡與 Telegram Stars）：** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 加密貨幣（Ethereum `ETH` / `ERC-20` `USDT`、`USDC`）：** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨💻 作者與貢獻者

由 **Yaroslav Wise（[@WiseYaroslav28](https://github.com/WiseYaroslav28)）** 建立 — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Hashnode (繁中 · 8種語言)](https://wiseyaroslav.hashnode.dev) · [Dev.to (EN)](https://dev.to/yaroslav_wise_48c47c08c84) · [Qiita (JA)](https://qiita.com/WiseYaroslav28) · [Velog (KO)](https://velog.io/@wiseyaroslav28/posts) · [TabNews (PT-BR)](https://www.tabnews.com.br/Yaroslav) · [Habr (RU)](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru (RU)](https://vc.ru/id6168328)

特別感謝 **[@MrRay57](https://github.com/MrRay57)** 協助完成 macOS 適配、`codesign` 重新簽章、自適應頂部工具列樣式，以及 [`mac_updater.cjs`](../mac_updater.cjs)（[PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)）。

特別感謝 **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** 提案並實作透過官方 `agy usage --json` 顯示的常駐 5 小時與每週 **模型配額指示器（`5h / 1w`）**（[Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9)、[PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)）。

本專案採用 [MIT License](../LICENSE) 授權。
