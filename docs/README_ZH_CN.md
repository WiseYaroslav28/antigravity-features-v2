# 🚀 AntiGravity Features (Toolkit) v5.0.1 — Google AntiGravity 2.0 多语言、记忆与 AI 增强套件

![AntiGravity Features (Toolkit) v5.0.1](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.0.1-blue.svg)](../version.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Target](https://img.shields.io/badge/Google%20AntiGravity-2.0%2B-orange.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#-1-12-种语言支持系统语言自动检测与按需懒加载)
[![Zero CDP](https://img.shields.io/badge/Hot--Reload-Zero%20CDP%20Required-10b981.svg)](../index.js)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 README 语言：</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <strong>简体中文</strong> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_TR.md">Türkçe</a>
</p>

> **轻量、纯净、100% 本地运行的 Google AntiGravity 2.0 模块化 UI、跨 IDE 记忆与 AI 工具包（支持 Windows、macOS 与 Linux）：**
> **内置 [CrossMem v1.0.1](https://github.com/WiseYaroslav28/crossmem)**（**项目记忆 / 编年史**，支持双层无损渐进式披露、仅增量 `PreInvocation`、**整个项目 / 仅当前对话**隔离、Codex/Claude 跨端数据源及含媒体识别的**智能 `/compact` 压缩**）、**4 层混合聊天搜索**（`Ctrl+Shift+F`）、**统一三标准模型中心**（Google Gemini API 含 `RPD|RPM`、OpenAI 兼容 / 本地 Ollama / NVIDIA NIM、Anthropic Claude）、**双层 `5h/1w` 模型配额条**（由 [@BasimovIF-AI](https://github.com/BasimovIF-AI) 贡献）、**12 种界面语言与系统语言自动检测（每套 9,270+ 词条）**、**AntiGravity Wrapped 2026**、本地 **`/guide` 手册**、**Context X-Ray**、**消息书签**、**一键导出 Markdown** 以及**零 CDP 实时热更新**。

---

## 🎬 v3.9 完整功能实机演示（支持12种语言配音与字幕）

[![在 YouTube 观看 AntiGravity Features Toolkit 演示视频（12种语言）](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

*点击前往 YouTube 观看 — 已内置简体中文及其他11种语言配音和字幕。*

---
## 🖼️ 界面实机预览

### 工具包控制面板、本地上下文监控器与 12 语言菜单
![AntiGravity Features (Toolkit) 控制面板](../assets/preview-toolkit.png)

### 实时多语言本地化效果（`RU`、`简体中文`、`日本語`、`Español`）
![多语言本地化 RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

<details>
<summary>🌍 查看更多语言（<code>한국어</code>、<code>Deutsch</code>、<code>Français</code>、<code>Português (BR)</code>、<code>繁體中文</code>、<code>Українська</code>、<code>Türkçe</code>）</summary>

![多语言本地化 KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

</details>

---

## ✨ `v5.0` 新增功能（为何从 `v3.11` 直接跃升至 `v5.0`）

`v5.0` 是一次**重大架构升级**：工具包现基于清晰的模块化注册表（[`modules.json`](../modules.json)）运行，并将完整的跨 IDE 记忆引擎 [**CrossMem v1.0.1**](https://github.com/WiseYaroslav28/crossmem) 直接内置于 `crossmem-bundle/`，无需任何额外安装。

### 🚦 默认开启 vs 可选功能

| 模块 / 功能 | 默认状态 | 需要 API 密钥？ | Node.js |
| :--- | :---: | :---: | :---: |
| **12 种界面语言本地化**（系统语言自动检测） | ✅ **开启** | 否（`0` 密钥） | `20+` |
| **Context X-Ray、书签、聊天宽度、MD 导出** | ✅ **开启** | 否（`0` 密钥） | `20+` |
| **AntiGravity Wrapped 2026** + **本地 `/guide`（12 语）** | ✅ **开启** | 否（`0` 密钥） | `20+` |
| **智能聊天搜索**（`Ctrl+Shift+F`，SQLite `FTS5` + 关联图谱） | ✅ **开启** | 否（`0` 密钥） | `20+` *（跨 IDE 需 `22.5+`）* |
| **模型配额指示器（`5h / 1w`）**（`@BasimovIF-AI`，PR #10） | ✅ **开启** | 否（`0` Token） | `20+` |
| **智能聊天压缩（`/compact`）**（压缩前要点筛选 + 媒体 L0） | ✅ **开启** *（按钮就绪）* | 🤖 是 *（需 AI 模型生成要点）* | `>= 22.5.0` |
| **项目记忆 / 编年史（CrossMem）** — 自动卡片与 Hook 注入 | ⚪ **关闭** *（手动开启）* | 🤖 是 *（免费 Gemini / Ollama / OpenAI / Claude）* | `>= 22.5.0` |
| **离线 ONNX 语义向量**（`e5-small` / `EmbeddingGemma`） | ⚪ **关闭** *（手动开启）* | 否（本地 ONNX） | `20+` |

*（在 Node 20 下，所有核心 UI、本地化、配额条与 Context X-Ray 功能均可正常运行；打开 CrossMem 时会明确提示升级至 Node `>= 22.5.0` 以使用内置 `node:sqlite`。）*

### `v5.0.0 – v5.0.1` 核心亮点
- **🧠 项目记忆 / 编年史（内置 [CrossMem v1.0.1](https://github.com/WiseYaroslav28/crossmem)）：** 三平面主题记忆（`Focus · Background · Later · Archive`），本地存储于 `~/.crossmem/memory.db`，在 **AntiGravity、Codex Desktop 与 Claude Desktop/Code** 间共享（亦提供独立仓库 [`WiseYaroslav28/crossmem`](https://github.com/WiseYaroslav28/crossmem) 及本地 Web UI `127.0.0.1:39229`）。支持双层无损渐进式披露、**仅增量 `PreInvocation` Hook**（未变更轮次 `0` 额外 Token）、一键 **整个项目 / 仅当前对话（Full Project / This Chat）** 隔离栏 + `Codex` / `Claude` 外部 IDE 标签、实时 **👁 Agent 上下文检查器**、写入防劫持保护（`coherence_gate`、`lockIdentity`、`wrong_target`）、`[PLAN]` 与已实现防幻觉规则，以及纯净的**空白欢迎页隔离**（未打开对话时不显示无关的 `No workspace` 卡片或误报沙漏）。
- **✂️ 智能聊天压缩（`/compact`）：** 在执行 `/compact` 前分析当前对话，提取原子级要点与懒加载媒体摘要（`L0 + 链接`），让你自主勾选保留、精简或丢弃的内容。
- **🤖 统一三标准模型中心（`(i) → AI`）：** 一站式管理 **Google Gemini API**（多密钥池 + 双列 `RPD | RPM` `<progress>` 追踪，按太平洋时间重置）、**OpenAI 兼容 / 本地部署**（OpenRouter、NVIDIA NIM / Nemotron、DeepSeek、Ollama、LM Studio）及 **Anthropic Claude**。
- **📊 双层堆叠 `5h / 1w` 模型配额条（由 [@BasimovIF-AI](https://github.com/BasimovIF-AI) 贡献）：** 在模型选择器旁清晰展示翠绿（`5h`）+ 靛蓝（`1w`）双色堆叠进度条，基于官方 `agy usage --json`，切换模型时即时刷新（`MutationObserver`）。
- **🛡️ Windows AntiGravity `44.9.1` 补丁存活修复 + 12 语言系统通知：** 修复了 `exit_patcher.cjs` 中 `taskkill /T` 误杀自身的缺陷，引入原子化 `app.asar.patched` 暂存与 4× SHA-256 校验，并在 AntiGravity 更新后等待从托盘彻底退出时发送一次温和的本地语言原生系统通知。

---

## 🛟 故障排查：AntiGravity 更新后插件消失了怎么办？

当官方 Google AntiGravity 自动更新（例如 `44.9.1`）时，会用全新的未修补版本替换 `app.asar` —— **你的 `mcp_config.json`、设置、书签和记忆数据库（`~/.crossmem/memory.db`）均不会被删除**，因此**通常无需重新安装**：

1. **自动恢复（推荐）：** 打开 AntiGravity，等待 **约 30 秒**让后台 MCP 服务器（`index.js`）自动下载 `v5.0` 并生成 `app.asar.patched`，随后**从系统托盘彻底退出 AntiGravity**（右键托盘图标 → **Quit / 退出**；直接点右上角 `×` 只是最小化到托盘！），再重新启动即可自动生效。
2. **一行命令回退方案**（若已关闭 `autoUpdate` 或重启后仍未恢复）：运行下方安装命令（所有设置、API 密钥与 `~/.crossmem/memory.db` 均完好保留）：
   - **Windows：** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
   - **macOS & Linux：** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

---

## ✨ 核心功能（`v3.x` → `v5.0`）

### 1. 🌍 12 种语言支持、系统语言自动检测与按需懒加载
Google AntiGravity 2.0 原生仅提供英文界面。**AntiGravity Features (Toolkit)** 会在首次启动时自动检测你的操作系统语言（`navigator.languages` / `Intl`），无需任何手动配置：
- **日语系统** → 直接以日语界面启动（`[ EN | JA ▾ ]`）
- **俄语系统** → 直接以旗舰级 100% 精校俄语界面启动（`[ EN | RU ▾ ]`）
- **英文系统** → 保留原版英文界面（`[ 🌐 EN ▾ ]`），同时激活全部 UX 工具包功能，绝不强制翻译
- **秒级切换且零冗余开销：** 非英文语言包（每套含 `9,270+` 条 UI 与插件词条）均按需懒加载并缓存在 `IndexedDB` 中，内存中仅保留**当前激活的 1 种语言**。

| 语言代码 | 语言 | README | 覆盖范围 |
| :--- | :--- | :--- | :--- |
| `en` | **English** | [README.md](../README.md) | 原生英文原版 + 完整 Toolkit UI |
| `ru` | **Русский** | [docs/README_RU.md](README_RU.md) | 旗舰级 100% 人工精校 UI + 116 个 Marketplace 插件 + 动态步骤引擎 |
| `zh-CN` | **简体中文** | [docs/README_ZH_CN.md](README_ZH_CN.md) | 完整 UI 与插件词库（9,270+ 词条）+ 动态模板 + Toolkit UI |
| `zh-TW` | **繁體中文** | [docs/README_ZH_TW.md](README_ZH_TW.md) | 完整 UI 与插件词库（9,270+ 词条）+ 动态模板 + Toolkit UI |
| `es` | **Español** | [docs/README_ES.md](README_ES.md) | 完整 UI 与插件词库（9,270+ 词条）+ 动态模板 + Toolkit UI |
| `pt-BR` | **Português (BR)** | [docs/README_PT_BR.md](README_PT_BR.md) | 完整 UI 与插件词库（9,270+ 词条）+ 动态模板 + Toolkit UI |
| `ja` | **日本語** | [docs/README_JA.md](README_JA.md) | 完整 UI 与插件词库（9,270+ 词条）+ 动态模板 + Toolkit UI |
| `ko` | **한국어** | [docs/README_KO.md](README_KO.md) | 完整 UI 与插件词库（9,270+ 词条）+ 动态模板 + Toolkit UI |
| `de` | **Deutsch** | [docs/README_DE.md](README_DE.md) | 完整 UI 与插件词库（9,270+ 词条）+ 动态模板 + Toolkit UI |
| `fr` | **Français** | [docs/README_FR.md](README_FR.md) | 完整 UI 与插件词库（9,270+ 词条）+ 动态模板 + Toolkit UI |
| `uk` | **Українська** | [docs/README_UK.md](README_UK.md) | 完整 UI 与插件词库（9,270+ 词条）+ 动态模板 + Toolkit UI |
| `tr` | **Türkçe** | [docs/README_TR.md](README_TR.md) | 完整 UI 与插件词库（9,270+ 词条）+ 动态模板 + Toolkit UI |

---

### 2. 🧠 本地上下文窗口监控器（零延迟、全可配）
再也不用在任务做到一半时被突如其来的自动压缩（auto-compaction）打个措手不及。工具会在 **< 4 ms** 内直接从磁盘读取当前活跃对话本地 `transcript.jsonl` 文件的末尾数据（零服务端轮询、零卡顿）：
- **随时开启/关闭：** 可在 Toolkit 面板中随时切换状态。
- **内联迷你进度条**（可选复选框）：优雅地置于顶部栏语言切换器左侧（`[ ▓▓▓░░ 42% ]`），切换对话时带有平滑加载微光动效，支持分级色彩指示（翠绿 → 琥珀 → 珊瑚红），点击即可在进度条下方展开详尽用量明细（精确展示 `已用 / 上限` Token 数、当前模型、缓存命中率、上一条回复 Token 数，以及一键 `复制 /compact`）。
- **可自定义阈值自动提醒**（`50%` – `95%`，默认 `80%`）：当迷你进度条处于隐藏状态时，随着当前对话接近你设定的阈值，顶部栏下方会在每个填充周期内自动温和滑出一次提醒。

---

### 3. 📐 聊天布局与效率工具（补全原生外观设置没有的功能）
AntiGravity 原生已经内置了配色主题和字体大小调节，因此 **Toolkit** 不做重复功能，只补齐真正欠缺的实用体验：
- **聊天栏宽度：** 支持在 `Std`（标准）、`960px`、`1200px` 以及适合超宽屏显示器的 `Full (94%)` 之间自由切换。
- **对话消息书签：** 将鼠标悬停在你的消息或 AI 回复上并点击右侧书签图标即可收藏（支持可选自定义备注），随时从顶部栏书签按钮一键跳转回重要讨论，可在 Toolkit 设置中自由开关。
- **一键导出对话为 Markdown（`.md`）：** 直接从磁盘完整读取当前对话（包含已滚出可视区域的历史轮次），干净导出为结构化 Markdown 文件。
- **界面与系统修复：** 加宽模型选择面板（避免模型名称和徽章被截断）、多显示器窗口几何位置持久化、Windows 系统托盘左键单击恢复窗口，以及完善的 macOS `codesign` 与 `mac_updater.cjs` 支持。

---

### 4. 🛡️ 纯净、安全、100% 本地运行
- **无代理、无网络流量拦截、无 OAuth 或账号篡改、零遥测上报。**
- **无需 CDP 端口：** 通过 `127.0.0.1:39228` 实现热更新，且每个更新文件在应用前都会经过 V8 语法校验（`node --check`）。
- **一键纯净卸载：** 可直接从顶部栏 Toolkit 面板中卸载（或运行一行终端命令），完整恢复原厂 `app.asar`。

---

## ⚡ 一行命令安装（Windows 与 macOS）

### 方式一 — 终端安装（无需提前安装 Git）

**Windows（PowerShell）：**
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

**macOS（Apple Silicon 与 Intel — 包含自动 `codesign` 重签名）：**
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

### 方式二 — 让 AntiGravity 自己安装（自安装提示词）
将以下内容粘贴到任意 AntiGravity 对话中即可：
- **Windows：**
  > `请通过在 PowerShell 中运行以下命令，从 https://github.com/WiseYaroslav28/antigravity-features-v2 安装 AntiGravity Features (Toolkit)：irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS：**
  > `请通过在 bash 中运行以下命令，从 https://github.com/WiseYaroslav28/antigravity-features-v2 安装 macOS 版 AntiGravity Features (Toolkit)：curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

### 🗑️ 纯净卸载
打开 **`i`** Toolkit 面板 → **Updates**（更新）选项卡 → **Uninstall toolkit…**（卸载工具包…），或运行以下命令：
- **Windows：** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS：** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

---

## 🗂️ 项目架构

| 文件 / 目录 | 用途 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | 模块化源码（`i18n-core.js`、`helpers.js`、`dict-ui.js`、`dict-plugins.js`、`step-engine.js`、`regex-rules.js`、`dom-engine.js`、`toolkit-features.js`、`topbar-ui.js`、`terminal-boot.js`），零依赖打包构建（`npm run build`）。 |
| [`locales/`](../locales/) | 面向 `zh-CN`、`zh-TW`、`es`、`pt-BR`、`ja`、`ko`、`de`、`fr`、`uk`、`tr` 的按需懒加载 JSON 词典（每套 9,270+ 条词条，本地缓存于 IndexedDB）。 |
| [`index.js`](../index.js) | 本地 MCP 服务器，运行于 `127.0.0.1:39228`，提供 GitHub 自动更新、HTTP 热更新（`/localization.js`）、按需语言包服务（`/locales/:lang.json`）、本地上下文监控（`/context-usage`）与 Markdown 导出（`/export-chat`）。 |
| [`auto_patcher.cjs`](../auto_patcher.cjs) & [`exit_patcher.cjs`](../exit_patcher.cjs) | 安全的 `app.asar` 修补器，具备 V8 语法校验与静默后台更新替换能力。 |
| [`mac_updater.cjs`](../mac_updater.cjs) | 安全的 macOS 版 AntiGravity 更新器，支持 SHA-512 + Google LLC `EQHXZ8M8AV` 签名验证与原子回滚。 |
| [`backup_manager.js`](../backup_manager.js) | 多显示器窗口位置与几何尺寸持久化管理。 |

---

## 💜 支持与赞助

如果 **AntiGravity Features (Toolkit)** 每天都能帮你节省宝贵时间，欢迎在世界各地支持项目持续开发：

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 银行卡赞助（网页端）：** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram（银行卡与 Telegram Stars）：** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 加密货币（Ethereum `ETH` / `ERC-20` `USDT`、`USDC`）：** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨💻 作者与贡献者

由 **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** 创建 — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Hashnode (简中 · 8种语言)](https://wiseyaroslav.hashnode.dev) · [Dev.to (EN)](https://dev.to/yaroslav_wise_48c47c08c84) · [Qiita (JA)](https://qiita.com/WiseYaroslav28) · [Velog (KO)](https://velog.io/@wiseyaroslav28/posts) · [TabNews (PT-BR)](https://www.tabnews.com.br/Yaroslav) · [Habr (RU)](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru (RU)](https://vc.ru/id6168328)

特别感谢 **[@MrRay57](https://github.com/MrRay57)** 贡献 macOS 适配、`codesign` 重签名、自适应顶部栏样式以及 [`mac_updater.cjs`](../mac_updater.cjs)（[PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)）。

特别感谢 **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** 提出并实现基于官方 `agy usage --json` 的常驻 5 小时与每周 **模型配额指示器（`5h / 1w`）**（[Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9)、[PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)）。

基于 [MIT License](../LICENSE) 开源协议发布。
