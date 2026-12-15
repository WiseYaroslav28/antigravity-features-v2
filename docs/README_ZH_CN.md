# 🚀 AntiGravity Features (Toolkit) v5.6 — Google AntiGravity 2.0 多语言、跨 IDE 记忆与 AI 效率套件

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.8.6-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.12.15-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-平台与-ide-支持真实状态)
[![Languages](https://img.shields.io/badge/语言-12%20种%20(自动检测系统)-8b5cf6.svg)](#-4-12-种语言5h1w-配额聊天书签与日常体验)
[![Hot Backend Handoff](https://img.shields.io/badge/更新-Hot%20Backend%20Handoff%20(免重启)-10b981.svg)](#-无缝更新hot-backend-handoff与-stable--beta-通道)
[![Donate Tribute](https://img.shields.io/badge/💜_支持项目-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-演示视频%20(12%20种语言)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 README 语言（12 种）：</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_TR.md">Türkçe</a> ·
  <strong>简体中文</strong> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a>
</p>

> **100% 本地运行的 Google AntiGravity 2.0（Windows、macOS 与 Linux）模块化工具套件，内置 CrossMem v1.8。**
> 开箱即用（`0` API 密钥），即刻拥有 `<50 ms` 跨 IDE 极速搜索、12 种语言界面本地化、`5h/1w` 双模型配额条、Context X-Ray 与本地书签；只要连接免费的 Gemini API 密钥、本地 Ollama 或订阅制 CLI，即可解锁 **AI 项目记忆「编年史 (Chronicle)」**、**聊天分支与合并**以及**交互式智能 `/compact`**。

---

## 🧭 AntiGravity Features 还是 CrossMem —— 该装哪一个？

- **正在使用 Google AntiGravity 2.0？** 直接在这里安装 **AntiGravity Features v5.6** 即可 —— [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) **已内置其中**，并且可以直接从 `(i)` 菜单一键启动 Codex / Claude 的 CrossMem 配置。
- **仅使用 OpenAI Codex Desktop / CLI、Claude Code / Desktop 或 Cursor**（不用 AntiGravity）？请安装独立版 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) —— 同一个 `~/.crossmem/memory.db` 记忆大脑、完全一致的 1:1 界面，零 AntiGravity 依赖。

## 🖥️ 平台与 IDE 支持（真实状态）

| 目标平台 / IDE | 状态 | 详情 |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **已实测验证** | 每日真实环境验证：完整 AntiGravity 界面、Hot Backend Handoff 热切换、系统托盘恢复、零 WMI `exit_patcher`，以及 Codex Zero-Patch 顶栏。 |
| **macOS** | ✅ **已实测验证** | 经 60+ 台活跃 Mac 实机验证（`codesign` 重签名与 `mac_updater.cjs` 由 [@MrRay57](https://github.com/MrRay57) 贡献）。*（Codex 的 CrossMem 顶栏通过 `crossmem launch codex` CLI 启动。）* |
| **Linux** | 🧪 **CI 已测** | 安装脚本与 CrossMem 核心已在 `ubuntu-latest` 上验证*（Codex 桌面端目前仅支持 Win/macOS）*。 |
| **Google AntiGravity 2.0** | ✅ **已实测验证** | 核心宿主 IDE —— 完整原生集成。 |
| **OpenAI Codex Desktop & CLI** | ✅ **已实测验证** | 内置的 CrossMem v1.8 提供 1:1 完全一致的界面、Zero-Patch 顶栏及共享项目记忆。 |
| **Claude Desktop / Claude Code** | 🧪 **Beta — 欢迎社区测试！** | JSONL 解析器、MCP 与 `/crossmem` 技能已实现并通过单元测试，**但尚未在付费 Claude 订阅环境中进行实机验证**。欢迎 Claude 用户在 [Issues](https://github.com/WiseYaroslav28/antigravity-features-v2/issues) 反馈体验！ |

---

## ⚡ 快速安装（一行命令）

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS 与 Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 零终端操作（1 条聊天提示词） · 🗑️ 一键彻底卸载</summary>

**在 AntiGravity 聊天框内 1 条提示词完成安装：**
- **Windows：** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux：** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**一键彻底卸载：** 打开 **`(i)` 菜单 → 信息 → 卸载 AntiGravity Features…**，或运行：
- **Windows：** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux：** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 官方更新 AntiGravity 后插件消失了？**  
> 你的设置、书签、密钥以及 `~/.crossmem/memory.db` **绝不会被删除**。打开 AntiGravity，等待约 30 秒让 MCP 服务自动准备好 `app.asar.patched`，然后**从系统托盘彻底退出 AntiGravity**（右键托盘图标 → **Quit**）再重新打开 —— 插件会自动自愈恢复。

---

## 🔍 1. 灵活的 4 层跨 IDE 搜索（`Ctrl+Shift+F` / `⌘⇧F`）

**为什么完胜默认搜索：** 无需再手动翻历史记录，也不用看着 Agent 用 `grep` 扫原始日志白白消耗订阅额度 —— 按下 `Ctrl+Shift+F`（`⌘⇧F`），即可在 **`<50 ms` 内搜遍 AntiGravity、Codex 和 Claude 的全部对话**。内置的 **Narrow-First `SKILL.md`** 还会引导 Agent 按 **当前对话 → 当前项目 → 已勾选外部 IDE** 的顺序由窄到宽检索，大幅减少无关噪声。

![AntiGravity Features v5.6 搜索界面 (zh-CN)](../assets/previews/zh-CN/search.webp)
*AntiGravity 内置 `<50 ms` 极速搜索：支持 `全部 / 项目 / 当前对话` 范围、多选 `AGY · Codex · Claude`、发言者筛选（`你 / AI`）与子 Agent 开关。*

### 如何增强并自由组合搜索层级
- **默认开启（`0` 密钥，`100%` 离线）：** **第 1 层（`SQLite FTS5 BM25+`）**词形还原全文检索 + **第 2 层（`关系图谱`，~3 ms）**自动关联触及相同文件、符号或 `conversation://` 链接的历史对话。
- **+ 第 3 层 — 语义 AI 向量（启用前 `0 MB`）：** 通过**跨全 IDE 共享的单一本机索引**，按语义和同义词召回思路：
  - **100% 离线 CPU：** `ONNX`（`EmbeddingGemma 2` `180 MB` / `BGE-M3 1024d` `545 MB`）
  - **100% 离线 GPU：** `Ollama`（`bge-m3`、`qwen3-embedding`、`nomic-embed-text`、`mxbai-embed-large`）
  - **云端 API：** `Gemini API`（`gemini-embedding-001`，768 维）
- **+ 第 4 层 — 精准重排（Rerank）：** 使用**免费的 `Gemini Decision`（`~0.3 s`，`0` 输出 token）**、**100% 离线 `Ollama`** 或高速 **`API LLM`** 对前 12 条结果重排（严格不消耗 `5h/1w` 订阅 CLI 配额）。
- **按 IDE 独立控制与严格隐私边界：** 每个 IDE 都可独立开关各搜索层（支持一键 `应用到所有 IDE`），需要严格单应用隔离时可随时关闭外部 IDE。

![AntiGravity Features v5.6 搜索设置 (zh-CN)](../assets/previews/zh-CN/search-settings.webp)
*按 IDE 独立配置搜索方案、可插拔 `ONNX CPU / Ollama GPU / Gemini API` 向量索引、`Decision / Ollama / API` 重排与跨 IDE 范围控制。*

---

## 🧠 2. 项目记忆「编年史 (Chronicle)」、原生项目与聊天分支

**为什么远胜每次重开白纸对话：** 每次新建对话都会忘掉架构规范，而超长对话会把关键决策淹没在工具日志里。依托内置的 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem)，**编年史 (Chronicle)** 在 **3 个省 Token 层级**中维护鲜活的项目记忆卡片（`焦点` 完整 L3 事实 · `背景` 1–2 行摘要 · `稍后` 仅标题 `~0` token · `归档` `0` token，当你再次提起旧话题时自动唤醒）。增量 Hook 在无变化轮次注入 **0 额外 token**，仅在每次最终回复后更新卡片，绝不会把临时任务锁死成长期记忆。

![编年史记忆与详尽提示](../assets/previews/zh-CN/chronicle.webp)
*AntiGravity 内的项目记忆抽屉 —— 原生项目选择器、焦点/背景/稍后层级、隔离的聊天分支，以及每项设置旁通俗易懂的 `?` 提示。*

### 专为多文件夹项目、私密实验与跨 IDE 工作流而生
- **原生 IDE 项目实体（按 Project ID）：** 直接读取真实的 AntiGravity（`agy:<uuid>`）与 Codex（`codex:<uuid>`）项目 —— 无冲突支持 **0 文件夹**、**多文件夹**以及**多个独立项目共用同一文件夹**。
- **严格的独立对话隔离（`🔒 独立对话`）：** 无归属项目的对话各自完全隔离、零串味。可将任意独立对话绑定到项目（`manual_project_lock = 1`），或点击 **「🚀 迁移到项目对话」**（调用官方 `CreateConversation` / 无损 Handoff，绝不篡改 AntiGravity 的二进制 `.db`/Protobuf 文件）。
- **聊天分支与「↗ 合并分支 (N)」：** 在私密的**聊天分支**中大胆验证高风险设想，完全不污染共享项目记忆。确认成熟后点击 **「↗ 合并分支」**，逐条审阅重叠项并单独决策（`替换项目卡片`、`保留两者`、`保留项目卡片`、`跳过`），全程保留修订历史。

![分支合并与冲突解决](../assets/previews/zh-CN/branch-merge.webp)
*聊天分支冲突审阅 —— 逐一并排对比每张变更卡片，在合并前自由选择替换、保留两者、保留项目版本或跳过。*

- **Codex 与 Claude 中的 1:1 统一界面：** 在 Codex Desktop 或 Claude Code 中打开完全一致的项目记忆、搜索与 `/compact` 界面 —— 严格绑定到当前 IDE 的活跃对话（零跨 IDE 串味）。

![CrossMem 1:1 统一界面](../assets/previews/zh-CN/crossmem-unified.webp)
*在 OpenAI Codex Desktop 内原生运行的 1:1 固定顶栏 CrossMem v1.8 界面。*

### 如何驱动编年史（按需权衡）
- **免费且 `0%` IDE 配额：** 免费 Google Gemini API 密钥池（`gemini-decision-1` 雷达 + SSE 实时心跳流 + `408/503` 自动冷却）。
- **100% 离线隐私：** 本地 **`Ollama` / `LM Studio`** —— 没有任何数据离开你的电脑。
- **零 API 密钥：** **订阅制 CLI（`agy`、`codex`、`claude`、`gemini`）**，支持实时自动发现可用模型。
- **组合双引擎 *(推荐)*：** 免费的 `gemini-decision-1` 在 `~0.4 s` 内过滤噪声（`0%` IDE 配额），而你最强的 CLI/API 模型仅在关键架构决策轮次才被唤醒。

---

## ✂️ 3. 智能 `/compact` 与 Context X-Ray（`<4 ms`）

**为什么胜过内置 `/compact`：** IDE 自带的自动压缩会在暗箱中静默总结对话，常常把你正需要的约束条件或 Bug 细节一并抹掉。
- **实时 Context X-Ray（`<4 ms`）：** 紧凑顶栏仪表（`[ ▓▓▓░░ 24% ]`）+ 构成明细（`基础 / 对话 / 工具 / 媒体`）、当前模型、缓存命中率，以及可自定义预警阈值（`50%–95%`）。
- **交互式智能 `/compact`：** 自动提炼原子化要点 **+ 惰性媒体 `L0` 描述**（截图、PDF、音频），让你对每个主题逐一选择 **`保留完整 / 单行摘要 / 丢弃`** 并实时预览压缩节省比例（`75–89%`），随后干净触发 AntiGravity 原生 `/compact` —— 或一键复制无损 **Handoff** 交接摘要开启全新对话。
- **可插拔 AI 后端：** 支持免费 Gemini API 密钥（`0%` IDE 配额）、100% 离线 Ollama、OpenAI/Anthropic API 或订阅制 CLI。

---

## 🌍 4. 12 种语言、`5h/1w` 配额、聊天书签与日常体验

- **12 种语言原生 IDE 翻译（`0` 密钥）：** `EN`、`RU`、`UK`、`DE`、`ES`、`FR`、`PT-BR`、`TR`、`ZH-CN`、`ZH-TW`、`JA`、`KO`（每种语言 `9,270+` 条界面与插件词条，自动检测系统语言，按需懒加载至 IndexedDB）。
- **常驻可见的 `5h / 1w` 模型配额条**（由 [@BasimovIF-AI](https://github.com/BasimovIF-AI) 贡献）：通过 `agy usage --json` 在模型选择器旁实时显示翠绿（`5h`）+ 靛蓝（`1w`）双配额条，切换模型即时同步。
- **[@Vldmrkh](https://github.com/Vldmrkh)** — Claude Code `Stop` 钩子修复（[crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)）与 **Kiro IDE** 增量解析器（[crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)）。
- **社区诊断与建议：** **[@DiMaSta16](https://github.com/DiMaSta16)**（AntiGravity 2.40+ Remote-SSH `remoteWindowSecurity.js` 根因分析，[Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)）、**[@Soodoqie](https://github.com/Soodoqie)**（[Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)）、**[@kuko21061-prog](https://github.com/kuko21061-prog)**（[Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)）与 **Nilesh Sharma**（`maxChars`）。
- **本地聊天书签（`🔖`）：** 在光标旁即可为任意消息添加行内标签，一键跳回关键结论（严格按单对话隔离，界面清爽无干扰）。
- **日常体验打磨：** 聊天宽度预设（`Std / 960px / 1200px / Full`）、一键导出 Markdown `.md`、**7 步交互式 UI 引导** + 12 种语言本地 `/guide`、**AntiGravity Wrapped 2026**（13 页本地年度回顾卡片 + 隐私安全 PNG 分享图）、多显示器窗口位置记忆、Windows 托盘恢复，以及 macOS `codesign` 与 `mac_updater.cjs`。

<details>
<summary>✨ 图集：「新特性」Spotlight、12 语言界面预览与 YouTube 演示</summary>

![「新特性」Spotlight v5.4](../assets/preview-spotlight-v54.png)

![多语言本地化预览 RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![多语言本地化预览 KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![在 YouTube 观看功能演示（12 种语言）](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🤖 模型中心与 4 套开箱即用引擎预设

打开 **`(i) → 模型`** 即可自由混搭引擎（所有 API 密钥均以 `0600` 权限保存在本地；Gemini/Gemma 采用 `:streamGenerateContent?alt=sse` 实时心跳流，并支持 `408/503` 自动冷却）：

![模型中心与 CLI 订阅](../assets/previews/zh-CN/models-cli.webp)
*模型中心：免费 Gemini API 密钥池、100% 离线 Ollama、实时订阅制 CLI 自动发现与双引擎任务路由。*

| 预设方案 | 需要连接什么 | IDE 配额消耗 | 你将获得 |
| :--- | :--- | :---: | :--- |
| **1. 零密钥纯离线** *（默认）* | 无需任何配置 | `0%` | 12 语言界面、`5h/1w` 配额条、`<50 ms` FTS5 + 图谱搜索、ONNX 向量（可选）、Context X-Ray、书签、Wrapped 2026。 |
| **2. 免费云端（`0%` IDE 配额）** | 免费 Google Gemini API 密钥 | **`0%`** | 以上全部 + 编年史项目记忆、智能 `/compact`、`~0.3 s` Decision 重排、SSE 实时心跳与多密钥轮换池。 |
| **3. 100% 隐私本机运行** | 本地 `Ollama` / `LM Studio` | `0%` | 完整 AI 记忆、GPU 语义向量（`bge-m3`/`qwen3-embedding`）、离线重排与智能 `/compact` —— **0 字节离开你的电脑**。 |
| **4. 组合双引擎 *（推荐）*** | 免费 `Gemini Decision` + 订阅 CLI 或 API | 极低 | 免费 `0.4 s` 雷达负责筛选与重排；你最强的 CLI/API 模型只在重要轮次触发。 |

---

## 🔄 无缝更新（Hot Backend Handoff）与 Stable / Beta 通道

- **Hot Backend Handoff（免重启热切换）：** 后端（`index.js`）与内置 CrossMem 更新通过本地 HTTP 守护进程平滑热交接（`~0.7 s`，无僵尸进程，MCP stdio 不断连）—— 后端升级**无需重启 IDE**。
- **Stable 与 Beta 双通道：** 所有用户默认位于 **Stable**（`main`）。开启 **`信息 → Beta 更新（抢先体验）`** 即可体验 `beta` 预发布版本（在 GitHub Releases 中同样标记为 `Pre-release`）。
- **静默 Spotlight 策略：** **`✨ 新特性`** 随时可从「信息」菜单重新打开，绝不在小修复、Beta 版或安装首日弹窗打扰。

---

## 🔒 隐私、安全与架构

- **100% 本地、零遥测、零代理：** 无云端数据库、不拦截 OAuth/账号、不使用 `eval`/`new Function`，仅监听 `127.0.0.1` 并具备 Origin/CSRF 校验与自动密钥脱敏。
- **对 AntiGravity 对话数据库严格只读：** 绝不修改 AntiGravity 的二进制 `.db` 或 Protobuf 对话文件。私密漏洞披露流程请参阅 [`SECURITY.md`](../SECURITY.md)。

<details>
<summary>🗂️ 仓库结构一览</summary>

| 文件 / 目录 | 用途 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | 零依赖模块化 UI 构建器（与 `version.json` 同步版本），组装生成 `localization_injected.js`。 |
| [`locales/`](../locales/) | 11 套按需懒加载语言包（每套 `9,270+` 条词条）。 |
| [`index.js`](../index.js) | 本地 MCP 服务、Hot Backend Handoff 守护进程、Stable/Beta 自动更新器、Context X-Ray、搜索与 CrossMem API（`127.0.0.1:39228`）。 |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | 内置 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) 桥接层（原生项目、分支合并、编年史、智能 `/compact`、CLI 池、统一 Core Daemon）。 |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | 关系图谱、可选 ONNX 向量引擎，以及 BYOK `gemini-decision-1` 多模态客户端。 |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | 经 V8 校验的安全 `app.asar` 修补器、零 WMI 托盘退出替换器，以及带 Google 签名验证的 macOS 更新器。 |

</details>

---

## 💜 支持与赞助

如果 **AntiGravity Features (Toolkit)** 每天都能帮你节省时间，欢迎点一颗 ⭐ **GitHub Star** 或赞助支持开发：

[![通过 Tribute Web 赞助](https://img.shields.io/badge/💳_银行卡_(全球与独联体)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![通过 Telegram 赞助](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_与银行卡-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 银行卡（Web）：** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram（银行卡与 Telegram Stars）：** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 加密货币（Ethereum `ETH` / `ERC-20` `USDT`、`USDC`）：** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 作者与贡献者

由 **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** 创建 — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — macOS 适配、`codesign` 重签名、[`mac_updater.cjs`](../mac_updater.cjs)（[PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)、[#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)）、Wrapped 2026 灵感与 CDN 缓存修复。
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — 基于 `agy usage --json` 的常驻 `5h / 1w` **模型配额指示器**（[Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9)、[PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)）以及 Windows 零 WMI `exit_patcher.cjs` CPU 占用修复（[Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)）。

基于 [MIT License](../LICENSE) 开源许可。
