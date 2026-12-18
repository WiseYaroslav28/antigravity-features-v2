# 🚀 AntiGravity Features (Toolkit) — 面向 Google AntiGravity 2.0 的多语言、原生主题、跨 IDE 记忆与 AI 套件

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Release](https://img.shields.io/github/v/release/WiseYaroslav28/antigravity-features-v2?color=3b82f6&label=release)](https://github.com/WiseYaroslav28/antigravity-features-v2/releases)
[![CrossMem](https://img.shields.io/github/v/release/WiseYaroslav28/crossmem?color=10b981&label=CrossMem)](https://github.com/WiseYaroslav28/crossmem/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-平台与-ide-支持真实状态)
[![Languages](https://img.shields.io/badge/语言-12%20种%20(自动检测系统)-8b5cf6.svg)](#-4-12-种语言原生-ide-主题5h1w-额度与日常体验)
[![Hot Backend Handoff](https://img.shields.io/badge/更新-Hot%20Backend%20Handoff%20(免重启)-10b981.svg)](#-无缝更新hot-backend-handoff与-stable--beta-通道)
[![Donate Tribute](https://img.shields.io/badge/💜_支持项目-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-演示视频%20(12%20种语言)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=ZRVDhSiAtB8)

<p align="center">
  <strong>🌐 README 语言 (12):</strong><br/>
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

> **100% 本地运行的 Google AntiGravity 2.0（Windows、macOS 与 Linux）模块化工具套件，内置 CrossMem。**
> 开箱即用（`0` API 密钥）：完整 12 语言 AntiGravity `2.41.1` 界面、全部 **127 款 Marketplace 插件与 71 份插件 `README.md` 文件**（`11,196` 条词条 + 11 个带 Anti-Frankenstein 防护的离线懒加载语言包）、实时 **原生 IDE 主题 / CrossMem 默认**配色适配、横跨 5 款 IDE 的 `<50 ms` 跨 IDE 搜索（外加离线 PDF/DOCX/XLSX/Markdown 解析与 CPU `EmbeddingGemma 2` 向量）、双 `5h/1w` 额度条、Context X-Ray、本地书签（主对话与 `/btw` 分支）、Wrapped 2026 以及自检诊断。只要连接免费的 Gemini API 密钥、IDE CLI 或本地 Ollama，即可在 60 秒内开启 **AI 项目记忆（「Chronicle」）**、**睡眠整合（「Tidy Memory」）**、**主动矛盾守卫**以及**交互式智能 `/compact`**。

---

## 🧭 AntiGravity Features 还是 CrossMem —— 应该安装哪一个？

- **正在使用 Google AntiGravity 2.0？** 直接在这里安装 **AntiGravity Features** —— 内部**已经内置 [**CrossMem**](https://github.com/WiseYaroslav28/crossmem)**，安装脚本会自动为 AntiGravity、Codex、Claude、OpenCode 和 Kiro 运行 CrossMem 的统一配置与 60 秒设置向导。
- **仅使用 OpenAI Codex Desktop / CLI、Claude Code / Desktop、OpenCode、Kiro IDE 或 Cursor** *(不使用 AntiGravity)*？请改用独立版 [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) —— 同样的 `~/.crossmem/memory.db` 大脑、同样的 1-in-1 界面，且完全不依赖 AntiGravity。

### ✨ 最新亮点 *(完整更新日志见 [GitHub Releases](https://github.com/WiseYaroslav28/antigravity-features-v2/releases))*
- **完整 12 语言 AntiGravity `2.41.1`、127 款插件与 71 份 `README.md` 离线懒加载语言包：** 将全部 12 种语言扩展至 **`11,196` 条静态词条**（`locales/*.json` `rev 11`，覆盖 AntiGravity `2.41.1`、终端、Swarm Board 以及全部 **127 款 Marketplace 插件**的 `plugin.json`、`suggestedPrompts`、`SKILL.md`、命令与规则），外加 **11 个离线懒加载语言包**（`locales/packs/pack-<lang>.json`，每个 `419–603 KB`，缓存于 IndexedDB `rev 9`），内置 **`1,043` 个复数感知动态模板**与 **`1,629` 个保留行内格式文本块**，覆盖全部 **71 份插件 `README.md` 文件**及富文本 UI 链接（零 `innerHTML`、可点击 `<a>`/`<code>`、0 ms 热切回 EN）；新增 **Anti-Frankenstein 防护**（未收录的未来插件 README 将保持纯正英文，避免出现混杂语言碎片）、模态框插件卡片检测、Unicode 省略号（`Working…`）修复、`app.asar` 中的俄语系统托盘本地化以及 `backendApiVersion 26`。
- **Day-1 首发支持 `Gemini Decision 2` + 双模型 20K 免费每日限额与零闪烁统一界面：** 将内置 CrossMem 的 `When2Call` 雷达、搜索重排（Top-24）、智能 `/compact`（`choice` + 校准后的 `confidence` + `i` 推荐理由提示）、多模态 **Media Gate**、睡眠整合矛盾审计以及 `gemini_decide` MCP 工具全部升级至 **`gemini-decision-2`**（实测 106 张卡片耗时 `665 ms` 对比 `1,175 ms`，提速 `1.77x`），并支持自动回退至 **`gemini-decision-1`**（每把密钥每日最高 **20,000 次免费请求**）；统一「项目记忆」控制器以实现零闪烁开启，再次点击快捷方式可从托盘恢复窗口，并新增按 IDE 独立的模块开关与支持 12 种语言的按任务 **`关闭（Off）`** 选项（[crossmem#12](https://github.com/WiseYaroslav28/crossmem/issues/12)）。
- **原生 AntiGravity 主题配色、实时切换器与原生 macOS 快捷键（[@MrRay57](https://github.com/MrRay57) 提交的 [PR #30](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/30) 与 [crossmem#10](https://github.com/WiseYaroslav28/crossmem/pull/10)）：** 顶栏、弹出面板、CrossMem 菜单、图标、状态标签、渐变与个人资料横幅现已自动适配 AntiGravity 当前亮色/暗色主题色彩与强调色（`--primary`），并在 **按钮与小组件** 中提供支持 12 语言的实时 **「IDE 主题 / CrossMem 默认」**切换开关；macOS 显示原生 `⌘⇧F` / `⌘Q` 快捷键提示；内置 CrossMem 现可检测打包在 `ChatGPT.app` 中的新版 macOS Codex。
- **100% 统一 12 语言本地化与本地 ONNX 推理代理：** 在严格 CI 国际化校验下消除两大仓库中所有硬编码双语回退（覆盖 12 种语言的 `11,196` 条基础 AntiGravity UI/插件词条 + `11` 个离线懒加载语言包与每一个 CrossMem 控件），在 Core Daemon（`127.0.0.1:39229`，排队时暂停计时器）中新增共享 FIFO ONNX 队列和流式 CLI 活动看门狗，并将 Claude Code/Desktop 从 Beta 晋升为主力支持。
- **统一 60 秒引导、Remote-SSH MCP 侧边栏与高可靠安装器：** `install.ps1` / `install.sh` 现已执行与 CrossMem 完全一致的配置流水线（`setup`、离线 `index`、`daemon start`、全新安装设置向导）；添加免费 Gemini API 密钥会立即启用 `every_turn` 记忆与 `gemini-decision-2` 重排；Remote-SSH 窗口（`--agy-backend=ssh`，[Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)）在不绕过 Electron 安全机制的前提下保留官方 `plugin://` MCP App 侧边栏；Windows/macOS 安装器加固了 `git fetch + reset --hard`、脱离 Job Object 的 Explorer COM `ShellWindows` 重启、`\\?\` 长路径解压以及感知代理的 `curl` 更新（[Issues #25–#29](https://github.com/WiseYaroslav28/antigravity-features-v2/issues)）。

<details>
<summary>📜 早期里程碑</summary>

- **睡眠整合（「Tidy Memory」）、矛盾守卫与离线 PDF/DOCX/XLSX 搜索：** 支持预览确认后执行的安全记忆清理与**一键撤销**、通过 `gemini-decision-2` 校验置顶规则矛盾、离线 CPU 解析 PDF/DOCX/XLSX/HTML/CSV、**NVIDIA NIM** 预设、**Wrapped 2026**、12 语言诊断顶栏横幅，以及严格**自愿开启**的双重脱敏错误报告（支持双向匿名开发者回复）。
- **EmbeddingGemma 2 (Gemma 4 · 8K)、BGE-M3 1024d 与实时 `/smartcompact` 菜单：** 默认 CPU 语义搜索升级为 `EmbeddingGemma 2`（`~180 MB` `q4`，`768d`，`8K`）和 `BGE-M3`，新增完整上下文交付 `KEEP / BRIEF / SILENTLY OMIT` 的实时 `/smartcompact` 斜杠菜单、Ollama GPU 卡片搜索，以及 Windows 11 任务栏 `AppUserModelID`（`com.google.antigravity`）图标分离。

</details>

---

## ⚡ 快速安装（一行命令）

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS & Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 零终端（对话中发送 1 条指令） · 🗑️ 一键彻底卸载 · 🍎 macOS Keychain 签名提示</summary>

**在 AntiGravity 对话中发送 1 条消息即可安装：**
- **Windows：** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux：** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**一键干净卸载：** 打开 **CrossMem 菜单 → 关于 → 卸载 AntiGravity Features…**，或运行：
- **Windows：** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux：** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

**macOS 钥匙串提示（[@MrRay57](https://github.com/MrRay57) 提交的 [PR #16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16)）：** 在「钥匙串访问」中创建一个名为 **`Antigravity Local`** 的本地自签名根**代码签名**证书（信任 → 代码签名 → 始终信任），这样 macOS 在 AntiGravity 更新后就不会反复弹出「文稿/桌面/下载」文件夹权限提示。

</details>

> **🛟 官方 AntiGravity 更新后插件消失了？**  
> 你的设置、书签、API 密钥和 `~/.crossmem/memory.db` **永远不会被删除**。打开 AntiGravity，等待约 30 秒让 MCP 服务准备好 `app.asar.patched`，然后**从系统托盘彻底退出 AntiGravity**（macOS 按 `⌘Q` / Windows 右键托盘图标 → **Quit**）并重新打开 —— 它会自动恢复。

---

## 🚦 首次运行机制（开箱即用 vs 60 秒 AI 配置）

| 层级 | 是否需要 API 密钥 / AI？ | 立即可用能力 |
| :--- | :---: | :--- |
| **开箱即用（立即生效）** | **否（`0` 密钥）** | 完整 12 语言 AntiGravity `2.41.1` 界面、全部 **127 款插件与 71 份 `README.md` 文件**（`11,196` 条词条 + 11 个离线懒加载语言包）、实时**原生 IDE 主题 / CrossMem 默认**配色适配、`<50 ms` 跨 IDE 搜索（`FTS5` + 图谱 + CPU `EmbeddingGemma 2`）、离线 **PDF/DOCX/XLSX/Markdown** 索引、双 `5h/1w` 额度条、Context X-Ray（`%`）、主对话 + `/btw` 书签、对话宽度预设、Wrapped 2026 以及自检诊断。 |
| **AI 记忆与压缩（60 秒配置）** | **是** *（免费 Gemini API、IDE CLI 或本地 Ollama）* | 横跨 5 款 IDE 的**自动项目记忆（「Chronicle」）**卡片捕获与注入、**睡眠整合（「Tidy Memory」）**、**主动矛盾守卫**、**交互式智能 `/compact`**，以及约 `0.3 s` **精准搜索重排**（`gemini-decision-2` + `gemini-decision-1` 备用）。 |

### 首次启动步骤
1. **运行安装脚本并重启一次 AntiGravity：** 安装脚本会自动配置 AntiGravity + CrossMem（`setup`、初始离线 `index`、`daemon start`）、添加顶栏（`[🔍][📝][🔖][██%][i][EN|RU]`），并在全新安装时打开 **Setup Wizard（设置向导）**。
2. **在设置向导中选择你的模式：**
   - **自动记忆 *（推荐）*：** 粘贴一个**免费的 Google Gemini API 密钥**（消耗 `0%` AntiGravity 额度，30 秒内通过 `gemini-decision-2` + `gemini-decision-1` 备用解锁自动记忆与每日最高 `20,000 req/day` 免费重排、`When2Call` 雷达与矛盾守卫），或选择检测到的 **IDE CLI 订阅**（`agy`、`codex`、`claude`、`gemini`），或连接**本地 Ollama / LM Studio**（`>= 8B`，100% 私有）。
   - **按需加载：** 仅在通过 MCP 请求时才加载记忆。
   - **仅搜索与小组件（`0` 密钥）：** 保持本地 CPU 搜索、12 语言界面、额度条与书签干净运行，绝不弹出 AI 配置提醒。

![AntiGravity Features 60 秒设置向导 (zh-CN)](../assets/previews/zh-CN/wizard.webp)
*统一 3 步设置向导（以原生 IDE 主题显示）：不到一分钟即可选定 IDE 范围、语言与工作模式。*

3. **随时自定义外观与小组件：** 打开 **CrossMem 菜单**（顶栏的 `i` 按钮）→ **按钮与小组件**，即可隐藏/显示任意顶栏按钮，或随时在 **IDE 主题**（继承当前 AntiGravity 主题与强调色）和 **CrossMem 默认**（经典祖母绿）之间实时切换。

![AntiGravity Features 原生主题下的菜单 (zh-CN)](../assets/previews/zh-CN/menu.webp)
*AntiGravity 内全新设计的 CrossMem 菜单（原生 IDE 主题）：「自动记忆已激活」、按钮与小组件、语言、模型与密钥、诊断、更新、Wrapped 2026 与设置向导。*

![AntiGravity Features 按钮与实时主题切换器 (zh-CN)](../assets/previews/zh-CN/widgets-theme.webp)
*按钮与小组件设置：独立开关顶栏控件、对话书签与额度条，并在原生 IDE 主题与经典 CrossMem 默认配色之间实时切换。*

---

## 🔍 1. 4 层跨 IDE 搜索（`Ctrl+Shift+F` / `⌘⇧F`）与本地文档

**为什么需要它：** 按下 `Ctrl+Shift+F`（macOS 为 `⌘⇧F`）即可在 **`<50 ms`** 内搜索**横跨 AntiGravity、Codex、Claude、OpenCode 与 Kiro 的每一段对话、项目记忆卡片以及本地 `PDF / DOCX / XLSX / Markdown` 文件** —— 再也不用为了 grep 原始日志而消耗订阅对话轮次。
- **第 1 层（`FTS5 BM25+`）+ 第 2 层（`关系图谱`，`~3 ms`）：** 瞬时关键词 + 文件/符号图谱搜索（`0` 密钥，100% 离线）。
- **第 3 层（通过 ONNX Broker 共享语义向量）：** 跨对话与记忆卡片按语义及同义词搜索（默认 `EmbeddingGemma 2` `180 MB` CPU、`BGE-M3 1024d` CPU、`Ollama GPU` 或 `Gemini API`）。
- **第 4 层（精准重排）：** 使用**免费的 `gemini-decision-2`（`~0.3 s`，`0` 输出 token，自动回退至 `gemini-decision-1`）**、**离线 `Ollama`** 或高速 **API LLM** 对前 24 条结果重排（绝不消耗 `5h/1w` CLI 额度）。

![AntiGravity Features 4 层跨 IDE 搜索 (zh-CN)](../assets/previews/zh-CN/search.webp)
*`<50 ms` 跨 IDE 搜索覆盖记忆卡片、多 IDE 对话消息与已索引的 `PDF / DOCX / Markdown` 文件，提供完整的来源与发言人筛选。*

---

## 🧠 2. 项目记忆「Chronicle」、睡眠整合与对话分支

**为什么需要它：** 新对话会遗忘昨天的架构设计，超长对话又会把规则淹没在工具日志里。依托内置的 [**CrossMem**](https://github.com/WiseYaroslav28/crossmem)，**Chronicle** 在 **3 个省 Token 的平面**中维护活知识卡片（`Focus` 完整 L3 事实 · `Background` 1–2 行 · `Later` 仅标题 `~0` tokens · `Archive` `0` tokens，一旦再次提及旧话题即自动唤醒）。
- **原生项目与独立隔离：** 读取全部 5 款 IDE 的真实项目 ID（安全兼容 0 文件夹、多文件夹及共享文件夹项目）。无归属项目的对话保持严格隔离（`🔒 独立对话`），直到手动绑定为止。
- **睡眠整合（「Tidy Memory」）+ 一键撤销：** 安全归档已完成计划、合并重复卡片、精简冗长摘要、审计矛盾与过期缺陷并标记磁盘上缺失的 `linked_files`，完全不消耗 CLI 额度。
- **主动矛盾守卫：** 借助 `gemini-decision-2`（精准率约 `98–99%`，自动使用 `gemini-decision-1` 备用）捕获与置顶规则冲突或重蹈先前失败方案的情况。
- **对话分支与「合并分支」：** 在私有分支中放心验证高风险想法，在合入共享项目记忆前逐张卡片解决冲突。

![AntiGravity Features 项目记忆 Chronicle (zh-CN)](../assets/previews/zh-CN/memory.webp)
*AntiGravity 内的项目记忆：「自动记忆」、「AI 视角所见」、`项目 / 当前对话` 切换开关、`Focus / Background / Later / Archive` 平面计数、5 IDE 筛选、置顶规则与「合并分支」。*

---

## ✂️ 3. 交互式智能 `/compact` 与实时 Context X-Ray（`<4 ms`）

**为什么需要它：** 内置自动压缩在黑箱中静默总结，经常把关键规则丢掉。
- **实时 Context X-Ray（`<4 ms`）：** 紧凑的顶栏指示器（`42%`）+ 占用明细（`Base / Chat / Tools / Media`）、当前模型、缓存命中率以及可自定义的预警阈值（`50%–95%`）。
- **交互式智能 `/compact` 与 `/smartcompact` 斜杠菜单：** 输入 `/sm` 或点击上下文进度条，即可提取原子化论点与惰性媒体 `L0` 描述，查看每个主题的 **`i` 推荐理由**，选择 **`保留 / 简述 / 丢弃`** 并实时预览压缩收益（`75–89%`），随后触发干净压缩或无损交接。

![AntiGravity Features 交互式智能压缩 (zh-CN)](../assets/previews/zh-CN/compact.webp)
*交互式智能 `/compact`：实时 `84.2k → 14.2k (≈−83%)` 收益表、当前路由模型、彩色主题标签以及逐主题 `保留 / 简述 / 丢弃` 分拣。*

---

## 🌍 4. 12 种语言、原生 IDE 主题、`5h/1w` 额度与日常体验

- **12 种语言原生 IDE、127 款插件与 71 份 `README.md` 翻译（`0` 密钥）：** `EN`、`RU`、`UK`、`DE`、`ES`、`FR`、`PT-BR`、`TR`、`ZH-CN`、`ZH-TW`、`JA`、`KO`（`11,196` 条基础词条 + `11` 个包含 `1,043` 个复数感知模板与 `1,629` 个保留行内格式文本块的离线懒加载语言包，面向未收录插件的 Anti-Frankenstein 防护、自动检测系统语言、IndexedDB `rev 9` 缓存，100% CI 校验）。
- **实时原生 IDE 主题与切换器：** 自动适配每一种亮色与暗色 AntiGravity 主题（含自定义强调色），并支持随时一键切回经典 CrossMem 祖母绿配色。
- **常驻可见的 `5h / 1w` 模型额度条**（由 [@BasimovIF-AI](https://github.com/BasimovIF-AI) 贡献）：模型选择器旁实时显示 `5h` 与 `1w` 用量条，切换模型时即时同步。
- **本地对话书签（`🔖`）：** 在主对话与 `/btw` 侧边分支中标记关键提问和回答，一键跳转定位。
- **日常打磨细节：** 对话宽度预设（`Std / 960px / 1200px / Full`）、一键导出 Markdown `.md`、**Wrapped 2026** 多 IDE 年度回顾、Windows 11 任务栏 `AppUserModelID` 图标分离、托盘恢复、Remote-SSH 官方 `plugin://` MCP 侧边栏，以及 macOS `codesign` 与 `mac_updater.cjs`。

<details>
<summary>✨ 画廊：12 语言 AntiGravity 本地化与 YouTube 视频演示</summary>

![多语言本地化 RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![多语言本地化 KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![在 YouTube 观看演示视频（12 种语言）](https://img.youtube.com/vi/ZRVDhSiAtB8/maxresdefault.jpg)](https://www.youtube.com/watch?v=ZRVDhSiAtB8)

</details>

---

## 🤖 4 套开箱即用引擎预设

| 预设 | 需要连接 | IDE 额度消耗 | 获得能力 |
| :--- | :--- | :---: | :--- |
| **1. 零密钥离线** *（默认）* | 无需任何配置 | `0%` | 12 语言界面、原生主题、`5h/1w` 额度条、`<50 ms` FTS5 + 图谱 + CPU `EmbeddingGemma 2` 搜索、PDF/DOCX/XLSX 索引、Context X-Ray、书签、Wrapped 2026。 |
| **2. 免费云端（`0%` IDE 额度）** | 免费 Google Gemini API 密钥 | **`0%`** | 包含以上全部 + Chronicle 项目记忆、Tidy Memory、矛盾守卫、智能 `/compact`、约 `0.3 s` `gemini-decision-2` 重排（含 `gemini-decision-1` 备用，最高 `20,000 req/day`）、SSE 实时心跳与多密钥池。 |
| **3. 100% 私有本地 PC** | 本地 `Ollama` / `LM Studio`（`>= 8B`） | `0%` | 完整 AI 记忆、GPU 语义向量（`bge-m3` / `qwen3-embedding`）、离线重排与智能 `/compact` —— **0 字节离开本机**。 |
| **4. 组合搭档 *（推荐）*** | 免费 `Gemini Decision` + 订阅制 CLI（`agy`/`codex`/`claude`）或 API（`NVIDIA NIM` / OpenAI / Anthropic） | 极少 | 免费 `0.4 s` 雷达负责筛选与重排；仅在重要架构轮次才通过常驻复用的 CLI 连接池调用你的最强模型。 |

---

## 🖥️ 平台与 IDE 支持（真实状态）

| 目标平台 / IDE | 状态 | 详情 |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **已验证** | 每日实机测试：完整 AntiGravity UI、Hot Backend Handoff、托盘恢复、Explorer COM `exit_patcher`、Codex 零补丁顶栏与 OpenCode 小组件。 |
| **macOS** | ✅ **已验证** | 真机实测通过（[@MrRay57](https://github.com/MrRay57) 贡献的 `codesign`、`mac_updater.cjs`、原生 `⌘⇧F`/`⌘Q` 快捷键与 `ChatGPT.app` Codex 支持）。 |
| **Linux** | ✅ **通过 CI 测试** | 在 `ubuntu-latest` 上通过完整安装、构建与无头 Chromium E2E 测试套件 *（Codex 桌面端仅提供 Win/macOS 版）*。 |
| **Google AntiGravity 2.0** | ✅ **主力支持** | 完整原生集成、12 语言 DOM/插件翻译、原生 IDE 主题、`/btw` 书签、Remote-SSH `plugin://` MCP 侧边栏与自检诊断。 |
| **Codex、Claude 与 OpenCode** | ✅ **主力支持** | 内置 CrossMem 在 Codex、Claude Code/Desktop 与 OpenCode 之间共享 `~/.crossmem/memory.db` 与完全一致的 1-in-1 界面。 |
| **Kiro IDE / CLI** | 🧪 **Beta 测试** | 通过内置 CrossMem 提供 `~/.kiro/sessions/` 增量解析器、MCP 与钩子支持（[@Vldmrkh](https://github.com/Vldmrkh) 提交的 [crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)）。 |

---

## 🔄 无缝更新（Hot Backend Handoff）与 Stable / Beta 通道

- **Hot Backend Handoff（免重启）：** 后端（`index.js`）与内置 CrossMem 更新通过本地 HTTP 守护进程实时热交接（`~0.7 s`，零僵尸进程，MCP stdio 保持不断线）。
- **Stable vs Beta 通道：** 默认所有人都在 **Stable**（`main`）通道。可在 **CrossMem 菜单 → 更新** 中切换，抢先体验 `beta` 预发布版本。
- **100% 本地与私密：** 无云端数据库、无遥测、仅限本机 `127.0.0.1` 的服务器（带 Origin/CSRF 校验）、只读访问 AntiGravity 的二进制 `.db`/Protobuf 文件，以及严格自愿开启的双重脱敏诊断报告。详见 [`SECURITY.md`](../SECURITY.md)。

<details>
<summary>🗂️ 仓库结构导览</summary>

| 文件 / 目录 | 用途 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | 零依赖模块化 UI 构建器（与 `version.json` 同步），用于组装 `localization_injected.js`。 |
| [`locales/`](../locales/) | 10 份基础语言词典（每份 `11,196` 条词条）+ [`locales/packs/`](../locales/packs/)（11 个离线懒加载语言包，含 `1,043` 个复数感知模板与 `1,629` 个文本块，覆盖 71 份插件 README，100% CI 校验）。 |
| [`index.js`](../index.js) | 运行在 `127.0.0.1:39228` 的本地 MCP 服务器、Hot Backend Handoff 守护进程、Stable/Beta 自动更新器、Context X-Ray、搜索与 CrossMem API。 |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | 内嵌的 [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) 桥接层（原生项目、分支合并、Chronicle、智能 `/compact`、ONNX 代理、统一 Core Daemon）。 |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | 经 V8 校验的安全 `app.asar` 修补器、由 Explorer 拉起的托盘退出替换器，以及验证 Google 签名的 macOS 更新器。 |

</details>

---

## 💜 支持与赞助

如果 **AntiGravity Features (Toolkit)** 每天都在为你节省时间，欢迎点亮一颗 ⭐ **GitHub Star** 或支持项目开发：

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 银行卡（Web）：** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram（银行卡 & Telegram Stars）：** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 加密货币（Ethereum `ETH` / `ERC-20` `USDT`, `USDC`）：** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 作者与贡献者

由 **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** 创建 — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** —— macOS 支持、持久化钥匙串 `codesign` 与 [`mac_updater.cjs`](../mac_updater.cjs)（[PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)、[#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)、[#16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16)）、实时原生 AntiGravity 主题配色与 macOS 快捷键（[PR #30](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/30)）、macOS `ChatGPT.app` Codex 检测（[crossmem#10](https://github.com/WiseYaroslav28/crossmem/pull/10)）、Wrapped 2026 灵感与 CDN 缓存修复。
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** —— 基于 `agy usage --json` 的常驻 **`5h / 1w` 模型额度指示器**（[Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9)、[PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)）以及 Windows 零 WMI 的 `exit_patcher.cjs` CPU 优化修复（[Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)）。
- **[@Vldmrkh](https://github.com/Vldmrkh)** —— CrossMem Claude Code `Stop` 钩子修复（[crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)）、增量 **Kiro IDE** 解析器（[crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)）以及语义卡片搜索 / Ollama GPU Radar（[crossmem#8](https://github.com/WiseYaroslav28/crossmem/issues/8)）。
- **社区诊断与建议：** **[@DiMaSta16](https://github.com/DiMaSta16)**（Remote-SSH `remoteWindowSecurity.js` 分析，[Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)）、**[@Soodoqie](https://github.com/Soodoqie)**（按任务指定本地 `OpenAI / Ollama` 路由，[Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)）、**[@kuko21061-prog](https://github.com/kuko21061-prog)**（Windows CP1251 右键菜单编码，[Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)）以及 **Nilesh Sharma**（`maxChars` 对话轮次读取预算）。

基于 [MIT License](../LICENSE) 开源。
