# 🚀 AntiGravity Features (Toolkit) — Google AntiGravity 2.0 多语言与 UX 增强套件

![AntiGravity Features (Toolkit) v3.0](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v3.9.1-blue.svg)](../version.json)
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

> **轻量、纯净、100% 本地运行的 Google AntiGravity 2.0 UI 与 UX 增强工具包（支持 Windows 与 macOS）：**
> **支持 12 种界面语言与系统语言自动检测（每套语言含 9,270+ 条词条）**、**本地实时聊天上下文窗口监控器**（顶部栏迷你进度条 + 压缩前可自定义阈值自动提醒）、**聊天栏宽度调节**、**对话消息书签**、**一键导出对话为 Markdown**、**多显示器与系统托盘修复**，以及 **零 CDP 实时热更新**。

---

## 🎬 v3.9 完整功能实机演示（支持12种语言配音与字幕）

[![在 YouTube 观看 AntiGravity Features Toolkit 演示视频（12种语言）](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

*点击前往 YouTube 观看 — 已内置简体中文及其他11种语言配音和字幕。*

---
## 🖼️ 界面实机预览

### 工具包控制面板、本地上下文监控器与 12 语言菜单
![AntiGravity Features (Toolkit) v3.0 控制面板](../assets/preview-toolkit.png)

### 实时多语言本地化效果（`RU`、`简体中文`、`日本語`、`Español`）
![多语言本地化 RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

<details>
<summary>🌍 查看更多语言（<code>한국어</code>、<code>Deutsch</code>、<code>Français</code>、<code>Português (BR)</code>、<code>繁體中文</code>、<code>Українська</code>、<code>Türkçe</code>）</summary>

![多语言本地化 KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

</details>

---

## ✨ `v3.3.0` 新增功能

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

基于 [MIT License](../LICENSE) 开源协议发布。
