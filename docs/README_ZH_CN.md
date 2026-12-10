# 🚀 AntiGravity Features (Toolkit) v5.6 — Google AntiGravity 2.0 多语言、跨 IDE 记忆与 AI 效率套件

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.6.0-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.8.0-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-快速安装一行命令)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#-12-种语言7-步引导配额条与-wrapped-2026)
[![Hot Backend Handoff](https://img.shields.io/badge/Updates-Hot%20Backend%20Handoff%20(0%20Restart)-10b981.svg)](#-无缝热更新hot-backend-handoff与-stable--beta-通道)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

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

> **专为 Google AntiGravity 2.0（Windows、macOS 与 Linux）打造的轻量级、100% 本地化模块化 UI、跨 IDE 记忆与 AI 效率套件。**
> **无需任何 API 密钥即可开箱即用**（12 种语言、`<50 ms` 跨 IDE 搜索、`5h/1w` 配额条、Context X-Ray、书签、Wrapped 2026）—— 一旦连接免费的 Google Gemini API 密钥、订阅制 CLI 或本地 Ollama，即可立刻解锁**项目记忆「编年史 (Chronicle)」**、**聊天分支与冲突合并**、**智能 `/compact`** 以及**多模型 / 订阅 CLI 协同调度**。

---

## 🧭 目录
1. [快速安装（一行命令）](#-快速安装一行命令)
2. [开箱即用（0 密钥）与可选 AI 功能](#-开箱即用0-密钥与可选-ai-功能)
3. [实时界面预览（v5.6 + CrossMem v1.8）](#-实时界面预览v56--crossmem-v18)
4. [项目记忆「编年史 (Chronicle)」、原生项目与聊天分支](#-项目记忆编年史-chronicle原生项目与聊天分支)
5. [Codex 与 Claude 中的 1:1 统一体验（CrossMem v1.8）](#-codex-与-claude-中的-11-统一体验crossmem-v18)
6. [模型中心、实时订阅 CLI 与 SSE 心跳流](#-模型中心实时订阅-cli-与-sse-心跳流)
7. [智能 `/compact` 压缩与 Context X-Ray](#-智能-compact-压缩与-context-x-ray)
8. [4 层混合聊天搜索（`Ctrl+Shift+F`）](#-4-层混合聊天搜索ctrlshiftf--f)
9. [12 种语言、7 步引导、配额条与 Wrapped 2026](#-12-种语言7-步引导配额条与-wrapped-2026)
10. [无缝热更新（Hot Backend Handoff）与 Stable / Beta 通道](#-无缝热更新hot-backend-handoff与-stable--beta-通道)
11. [隐私、安全与架构](#-隐私安全与架构)
12. [支持、贡献者与开源协议](#-支持与赞助)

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
<summary>🤖 不想打开终端？直接向 AntiGravity 聊天框粘贴 1 条指令即可安装</summary>

- **Windows：** `请在 PowerShell 中运行以下命令，从 https://github.com/WiseYaroslav28/antigravity-features-v2 安装 AntiGravity Features (Toolkit)：irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux：** `请在 bash 中运行以下命令，从 https://github.com/WiseYaroslav28/antigravity-features-v2 安装 AntiGravity Features (Toolkit)：curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

</details>

<details>
<summary>🗑️ 一键彻底卸载</summary>

打开 **`(i)` 菜单 → 信息 → 卸载 AntiGravity Features…**，或运行以下命令：
- **Windows：** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux：** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 官方 AntiGravity 更新（例如 `44.9.1`）后插件不见了？**  
> 你的设置、书签、API 密钥以及 `~/.crossmem/memory.db` **永远不会被清除**。打开 AntiGravity，等待约 30 秒让后台 MCP 服务自动准备 `app.asar.patched`，然后**从系统托盘彻底退出 AntiGravity**（右键托盘图标 → **退出 / Quit**）再重新打开即可自动恢复。

---

## 🚦 开箱即用（0 密钥）与可选 AI 功能

| 模块 / 功能 | 默认状态 | 需要 API 密钥 / AI？ | Node.js |
| :--- | :---: | :---: | :---: |
| **12 种界面语言本地化**（每套 `9,270+` 词条，自动检测系统语言） | ✅ **开启** | 否（`0` 密钥） | `20+` |
| **基于 `agy usage --json` 的双层 `5h / 1w` 模型配额条**（由 [@BasimovIF-AI](https://github.com/BasimovIF-AI) 贡献） | ✅ **开启** | 否（`0` token） | `20+` |
| **灵活跨 IDE 搜索**（`Ctrl+Shift+F`：`全部 / 项目 / 当前对话` + 多选 `AGY · Codex · Claude` + `FTS5` + 关系图谱） | ✅ **开启** | 否（`0` 密钥） | `20+` *（跨 IDE 需 `22.5+`）* |
| **Context X-Ray**、**消息书签**、**聊天宽度预设**、**一键导出 MD** | ✅ **开启** | 否（`0` 密钥） | `20+` |
| **7 步交互式界面引导** + **本地 `/guide` 手册** + **Wrapped 2026** | ✅ **开启** | 否（`0` 密钥） | `20+` |
| **Hot Backend Handoff 热交接** + **Stable / Beta 通道切换** | ✅ **开启** | 否（`0` 密钥） | `20+` |
| **项目记忆「编年史 (Chronicle)」(BETA)** — 原生项目、聊天分支、冲突合并、增量钩子 | ⚪ **按需开启** | 🤖 免费 Gemini API（`0%` IDE 配额）、CLI 或 Ollama | `>= 22.5.0` |
| **智能 `/compact` (BETA)** — AI 论点提炼、媒体 `L0` 摘要与无损 Handoff | ⚪ **按需开启** | 🤖 免费 Gemini API、CLI、Ollama、OpenAI 或 Claude | `>= 22.5.0` |
| **语义向量与重排（Rerank）**（`ONNX CPU` / `Ollama GPU` / `Gemini API` + `Decision / Ollama / API LLM` 重排，支持按 IDE 独立配置） | ⚪ **按需开启** | ONNX/Ollama 无需密钥（启用前占用 `0 MB`） | `20+` |

---

## 🖼️ 实时界面预览（v5.6 + CrossMem v1.8）

*（以下所有截图均在纯净的合成演示工作区中实时渲染——不含任何个人数据。）*

### 项目记忆「编年史 (Chronicle)」+ 每项设置均配备详尽 `?` 悬停提示
![编年史记忆与详尽提示](../assets/previews/zh-CN/chronicle.webp)

### 灵活 4 层混合搜索（`Ctrl+Shift+F`：`全部 / 当前项目 / 当前对话` + `AGY · Codex · Claude`）
![AntiGravity Features v5.6 Search (zh-CN)](../assets/previews/zh-CN/search.webp)

### 第 2 阶段：聊天分支合并与逐条冲突解决
![分支合并与冲突解决](../assets/previews/zh-CN/branch-merge.webp)

### 模型中心、实时订阅 CLI 与双引擎协同任务路由
<table><tr><td width="50%"><img src="../assets/previews/zh-CN/search-settings.webp" alt="AntiGravity Features v5.6 Search Settings (zh-CN)" /></td><td width="50%"><img src="../assets/previews/zh-CN/models-cli.webp" alt="模型中心与订阅 CLI" /></td></tr></table>

### Codex 与 Claude 内的 1:1 统一 CrossMem v1.8 界面（吸顶工具栏）
![CrossMem 1:1 统一界面](../assets/previews/zh-CN/crossmem-unified.webp)

<details>
<summary>✨ 焦点介绍「v5.4 + CrossMem v1.7 新特性」、多语言界面与实机视频演示（12 种语言）</summary>

![v5.4 新特性焦点介绍](../assets/preview-spotlight-v54.png)

![多语言本地化 RU、ZH-CN、JA、ES](../assets/preview-multilang.png)

![多语言本地化 KO、DE、FR、PT-BR](../assets/preview-multilang-more.png)

[![在 YouTube 观看完整演示（12 种语言）](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🧠 项目记忆「编年史 (Chronicle)」、原生项目与聊天分支

由内置 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem)（`~/.crossmem/memory.db`，SQLite WAL）驱动，编年史可在不膨胀上下文窗口的前提下跨会话维护持久化、结构化的项目记忆：

- **基于项目 ID 的原生 IDE 项目注册表：** 直接从 AntiGravity（通过 `~/.gemini/config/projects/*.json` + `conversation_summaries.db` 读取 `agy:<uuid>`）和 Codex（通过 `.codex-global-state.json` 读取 `codex:<uuid>`）获取原生项目实体。全面支持**零文件夹项目**、**多文件夹项目**以及**共享同一文件夹的不同项目**（绝不会把同一 IDE 内的两个独立项目混为一谈）。临时 Codex 草稿目录（`new-chat-*`、纯 UUID）会自动隐藏。
- **跨 IDE 自动关联与手动绑定：** 基于重叠路径或匹配的 Git remote，仅严格在**不同 IDE 之间**（`AntiGravity ↔ Codex ↔ Claude`）自动关联同名/同源项目，同时在项目抽屉内提供手动**关联 / 解除关联**按钮。
- **严格的独立聊天隔离（`🔒 独立聊天`）：** 未归属项目的聊天（`global-unassigned` / `outside-of-project`）默认按单个对话严格隔离——零跨对话串味、零外部 IDE 幽灵徽章。你可将任意独立聊天绑定到现有项目或新建的零文件夹项目（`manual_project_lock = 1`），也可点击**「🚀 迁移到项目聊天」**（调用官方 `ConversationService/CreateConversation` 或复制无损 Handoff 简报——**绝不修改 AntiGravity 的二进制 `.db`/Protobuf 文件**）。
- **聊天分支与「↗ 合并分支 (N)」：** 在任意真实项目内，可将实验性工作隔离到**聊天分支**中。准备就绪后点击**「↗ 合并分支 (N)」**预览重叠项与冲突，逐张卡片自由裁决（`替换项目卡片`、`两者都保留`、`保留项目卡片` 或 `跳过`），并完整保留修订历史与 `supersedes` 关联链。
- **三平面无损记忆与增量注入：** `焦点`（完整 L3 核心事实、目标与文件）· `背景`（1–2 行摘要）· `稍后`（仅标题，`~0` token）· `归档`（`0` token，被提及时自动唤醒）。无变化的轮次注入 **0 额外 token**；`Stop` 钩子近实时更新记忆卡片；自动化提炼流程**永远不会擅自置顶**卡片。
- **详尽的 `?` 悬停 / 聚焦提示：** 编年史抽屉中的每一项设置（`记录并发送给代理`、`每轮更新`、`会话开始时`、`最多等待 3 秒`、`仅记录`、`从完整历史构建`、`暂停`、`聊天分支`、`合并分支`）均配有清晰的本地化 `?` 提示，直观说明其作用、消耗与前置条件。

---

## 🔗 Codex 与 Claude 中的 1:1 统一体验（CrossMem v1.8）

在 AntiGravity、Codex Desktop 与 Claude Desktop/Code 之间无缝切换，零认知负担：
- **带吸顶工具栏的 1:1 一致界面：** CrossMem 的 MCP App (SEP-1865)、Sidecar 与 WebUI 共享同一套渲染引擎与吸顶顶部栏，完整复刻 AntiGravity Features 交互布局（`🔍 搜索 · 📝 记忆 · ✂️ /compact · 🖼️ 媒体 · ⚙️ 菜单 · ✨ · 12 语言`）。
- **严格绑定当前活跃聊天：** 在 Codex 或 Claude 中打开时，CrossMem 严格锁定当前 IDE 正在打开的对话与项目——**绝不会把 AntiGravity 的活跃钩子会话泄漏进 Codex**。
- **一键启动：** 在 Codex 中使用 `$crossmem` 技能卡片或 `/prompts:crossmem`，在 Claude 中使用 `/crossmem`。

---

## 🤖 模型中心、实时订阅 CLI 与 SSE 心跳流

打开 **`(i) → 模型`** 即可自由组合任意推理引擎（所有 API 密钥均以 `0600` 权限严格存储在本地）：

| 引擎 | 消耗 IDE 配额 | 核心优势 | 适用场景 |
| :--- | :---: | :--- | :--- |
| **离线模式** *（默认）* | `0%` | `<50 ms` 搜索、关系图谱、12 种语言、配额条 | 所有用户开箱即用 |
| **免费 Google Gemini API (BYOK)** | **`0%` IDE 配额** | 多密钥轮询池、太平洋时间 `RPD / RPM` 追踪、自动级联回退（`3.5 Flash Lite → 3.1 Flash Lite → Gemma 4`）+ `gemini-decision-1`（`0` 输出 token） | 编年史与 `/compact` 的最佳免费方案 |
| **OpenAI 兼容 / 本地 PC / Anthropic** | `0%` IDE 配额 | Ollama、LM Studio、OpenRouter、NVIDIA NIM、DeepSeek、Claude API | 隐私优先的本地部署或自定义云端 API |
| **订阅 CLI（`agy`、`codex`、`claude`、`gemini`）** | 使用本地 `5h/1w` 配额 | 实时模型自动发现（告别过期硬编码 ID）+ 常驻热代理池 | 无需 API 密钥即可获得最高推理质量 |
| **组合双引擎 *（推荐）*** | 极低 | 免费 `gemini-decision-1` 负责雷达检测与过滤（`0.4s`，`0%` IDE 配额），强力 CLI/API 仅在关键轮次介入 | 速度、准确率与配额消耗的最佳平衡 |

- **SSE 实时心跳流（`:streamGenerateContent?alt=sse`）：** 只要分块数据持续到达，Gemini/Gemma 的长响应就不会被硬超时截断；真正卡死的请求则会快速中止并立即故障转移。
- **自动 `408 / 503` 冷却机制：** 过载模型会自动进入冷却状态，请求无缝路由至级联列表中的下一个健康模型。

---

## ✂️ 智能 `/compact` 压缩与 Context X-Ray

- **本地 Context X-Ray（`<4 ms`）：** 可选顶部栏迷你进度条（`[ ▓▓▓░░ 24% ]`）+ 分类明细（`基础 / 对话 / 工具 / 媒体`）、当前模型、缓存命中率与可自定义自动预警阈值（`50%–95%`）。
- **智能 `/compact` (BETA)：** 利用已连接的 AI 引擎深度剖析对话，提炼原子化论点与带链接的懒加载媒体 `L0` 描述，支持按主题选择 `完整保留 / 1 行摘要 / 丢弃`，干净触发 AntiGravity 原生 `/compact` 胶囊——或一键复制无损 **Handoff** 交接提示开启新对话。

---

## 🔍 4 层混合聊天搜索（`Ctrl+Shift+F` / `⌘⇧F`）

- **直接在 `Ctrl+Shift+F` 中进行多范围与多 IDE 灵活筛选：** 无缝切换 **`全部对话 | 项目 | 当前对话`**，自由组合任意 IDE（**`AGY · Codex · Claude`**），按 **`全部 | 你 | AI`** + **`☑ 子代理`** 过滤，并可内联预览或复制外部 Codex/Claude 对话轮次上下文。
- **按 IDE 独立搜索配置 + 本机共享向量索引：** 为每个 IDE 独立配置 `BM25+`、`图谱`、`AI 向量` 与 `Rerank`，支持一键 **`应用到所有 IDE`**；底层共用整机唯一一份向量索引，并结合面向代理的 **Narrow-First** `SKILL.md` 检索策略。
1. **第 1 层 — SQLite `FTS5 BM25+`（~15–50 ms）：** 始终开启，支持词干提取与跨 IDE 全文检索（`AntiGravity + Codex + Claude`）。
2. **第 2 层 — 本地关系图谱（~3 ms）：** 按编辑过的文件、代码符号及 `conversation://` 引用串联相关会话。
3. **第 3 层 — 可选语义向量（`ONNX CPU` / `Ollama GPU` / `Gemini API`）：** 未启用前占用 `0 MB`；支持本地 `e5-small` / `EmbeddingGemma 300M`、GPU 版 Ollama（`bge-m3`、`qwen3-embedding`、`nomic-embed-text`）或 `gemini-embedding-001`（`768d`）。
4. **第 4 层 — 可选精准重排（`Decision` / `Ollama 离线` / `API LLM`）：** 通过 `gemini-decision-1`（`~0.3s`，`0` 输出 token）、100% 离线本地 Ollama 或高速 API LLM 对前 12 条候选精准重排（绝不消耗 `5h/1w` CLI 配额）。

---

## 🌍 12 种语言、7 步引导、配额条与 Wrapped 2026

- **自动检测系统语言的 12 种语言：** `EN`、`RU`、`UK`、`DE`、`ES`、`FR`、`PT-BR`、`TR`、`ZH-CN`、`ZH-TW`、`JA`、`KO`（每套包含 `9,270+` 界面与插件词条，按需懒加载至 IndexedDB）。
- **7 步交互式界面引导** + 全 12 种语言的本地 **`/guide`** 手册。
- **双层 `5h / 1w` 模型配额条**（由 [@BasimovIF-AI](https://github.com/BasimovIF-AI) 贡献）：常驻于模型选择器旁的翠绿 `5h` + 靛蓝 `1w` 进度条，切换模型即时同步。
- **聊天效率增强：** 宽度预设（`Std / 960px / 1200px / Full`）、任意轮次悬停书签、一键导出 Markdown `.md`、多显示器窗口几何记忆、Windows 托盘恢复、macOS `codesign` 与 `mac_updater.cjs`。
- **AntiGravity Wrapped 2026：** 13 页 100% 本地运行的年度交互式回顾幻灯片 + 隐私安全的 `1080×1920 PNG` 分享卡片。

---

## 🔄 无缝热更新（Hot Backend Handoff）与 Stable / Beta 通道

- **Hot Backend Handoff 后端热交接：** 自 `v5.4` 起，后端（`index.js`）与内置 CrossMem 更新均通过内部 HTTP 守护进程实时无感交接（约 0.7 秒，零僵尸进程，MCP stdio 连接不断开）—— **后端更新无需重启 IDE！**
- **Stable 与 Beta 通道：** 默认所有用户保持在 **Stable**（`main`）稳定通道。开启 **`信息 → Beta 更新（抢先体验）`** 即可接收早期 `beta` 构建（同时在 GitHub Releases 上标记为 **`Pre-release`**，绝不干扰 Stable `Latest` 版本）。
- **静默 Spotlight 策略：** 重大版本亮点卡片（`✨ 新增功能`）随时可在信息菜单中重新打开，绝不会在修复补丁、测试版或首日安装时弹窗打扰。

---

## 🔒 隐私、安全与架构

- **100% 本地运行、零遥测、零代理：** 无云端数据库、无账号/OAuth 拦截、无 `eval`/`new Function`；仅监听 `127.0.0.1` 本地回环，具备 Origin/CSRF 校验与敏感密钥自动脱敏。
- **对 AntiGravity 聊天数据库严格只读：** 绝不修改 AntiGravity 的二进制 `.db` 或 Protobuf 对话数据。

<details>
<summary>🗂️ 仓库结构一览</summary>

| 文件 / 目录 | 用途 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | 零依赖模块化 UI 构建器（自动同步 `version.json` 版本号），编译生成 `localization_injected.js`。 |
| [`locales/`](../locales/) | 11 套按需懒加载语言包（每套 `9,270+` 词条）。 |
| [`index.js`](../index.js) | 运行于 `127.0.0.1:39228` 的本地 MCP 服务器、Hot Backend Handoff 守护进程、GitHub Stable/Beta 自动更新器、Context X-Ray、搜索与 CrossMem API。 |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | 内置 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) 桥接层（原生项目、分支合并、编年史、智能 `/compact`、CLI 代理池、统一 Core Daemon）。 |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | 关系图谱、可选 ONNX 向量引擎与 BYOK `gemini-decision-1` 多模态客户端。 |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | 经 V8 语法校验的安全 `app.asar` 修补器、托盘退出原子替换器与 macOS Google 签名验证更新器。 |

</details>

---

## 💜 支持与赞助

如果 **AntiGravity Features (Toolkit)** 每天都为你节省宝贵时间，欢迎点亮一颗 ⭐ **GitHub Star** 或赞助项目持续开发：

[![通过 Tribute Web 赞助](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![通过 Telegram 赞助](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 银行卡（网页端）：** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram（银行卡与 Telegram Stars）：** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 加密货币（Ethereum `ETH` / `ERC-20` `USDT`、`USDC`）：** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 作者与贡献者

由 **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** 创建 — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — macOS 适配支持、`codesign` 重签名、[`mac_updater.cjs`](../mac_updater.cjs)（[PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)、[#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)）、Wrapped 2026 创意灵感与 CDN 缓存修复。
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — 基于 `agy usage --json` 实现常驻显示的 `5h / 1w` **模型配额指示器**（[Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9)、[PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)）以及 Windows 下无 WMI 的 `exit_patcher.cjs` CPU 占用修复（[Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)）。

基于 [MIT License](../LICENSE) 开源协议发布。
