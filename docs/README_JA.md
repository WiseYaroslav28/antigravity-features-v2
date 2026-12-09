# 🚀 AntiGravity Features (Toolkit) v5.0.1 — Google AntiGravity 2.0 向け多言語・メモリ＆AI スイート

![AntiGravity Features (Toolkit) v5.0.1](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.0.1-blue.svg)](../version.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Target](https://img.shields.io/badge/Google%20AntiGravity-2.0%2B-orange.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#1--os自動検出遅延読み込み対応の12言語)
[![Zero CDP](https://img.shields.io/badge/Hot--Reload-Zero%20CDP%20Required-10b981.svg)](../index.js)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 README 言語:</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <strong>日本語</strong> ·
  <a href="README_KO.md">한국어</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_TR.md">Türkçe</a>
</p>

> **Google AntiGravity 2.0（Windows / macOS / Linux）向けのクリーン・軽量・100% ローカル動作のモジュラー UI・クロス IDE メモリ＆AI ツールキット：**
> **内蔵 [CrossMem v1.0.1](https://github.com/WiseYaroslav28/crossmem)**（2 段階ロスレス段階開示・差分のみの `PreInvocation`・**Full Project / This Chat** 分離・Codex/Claude 連携を備えた **AI プロジェクトメモリ / クロニクル** ＋ メディア認識対応の**スマート `/compact` 圧縮**）、**4 層ハイブリッドチャット検索**（`Ctrl+Shift+F`）、**統合 3 標準モデルハブ**（`RPD|RPM` 対応 Google Gemini API・OpenAI 互換 / ローカル Ollama / NVIDIA NIM・Anthropic Claude）、**デュアル `5h/1w` モデルクォータバー**（[@BasimovIF-AI](https://github.com/BasimovIF-AI) 氏による貢献）、**OS 自動検出対応の 12 言語 UI（各ロケール 9,270+ 語彙）**、**AntiGravity Wrapped 2026**、ローカル **`/guide` ハンドブック**、**Context X-Ray**、**ブックマーク**、**ワンクリック Markdown エクスポート**、**Zero-CDP ライブ自動アップデート**を搭載しています。

---

## 🎬 v3.9 フル解説デモ動画（日本語を含む12言語音声・字幕対応）

[![YouTube で AntiGravity Features Toolkit のデモ動画を視聴（12言語対応）](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

*クリックして YouTube で視聴 — 日本語を含む全12言語の音声と字幕に対応しています。*

---
## 🖼️ ライブインターフェースプレビュー

### Toolkit コントロール、ローカルコンテキストモニター、12言語メニュー
![AntiGravity Features (Toolkit) コントロール](../assets/preview-toolkit.png)

### リアルタイム多言語ローカライズ（`RU`, `简体中文`, `日本語`, `Español`）
![多言語ローカライズ RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

<details>
<summary>🌍 その他の言語を見る（<code>한국어</code>, <code>Deutsch</code>, <code>Français</code>, <code>Português (BR)</code>, <code>繁體中文</code>, <code>Українська</code>, <code>Türkçe</code>）</summary>

![多言語ローカライズ KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

</details>

---

## ✨ `v5.0` の新機能（`v3.11` → `v5.0` へジャンプした理由）

`v5.0` は**抜本的なアーキテクチャ刷新**です。ツールキットはクリーンなモジュールレジストリ（[`modules.json`](../modules.json)）上で動作するようになり、クロス IDE メモリエンジン [**CrossMem v1.0.1**](https://github.com/WiseYaroslav28/crossmem) をそのまま内蔵（`crossmem-bundle/`）しているため、外部ツールの追加インストールは一切不要です。

### 🚦 デフォルト有効 vs オプション機能

| モジュール / 機能 | デフォルト | API キー要否 | Node.js |
| :--- | :---: | :---: | :---: |
| **12 言語 UI ローカライズ**（OS 自動検出） | ✅ **オン** | 不要（`0` キー） | `20+` |
| **Context X-Ray・ブックマーク・チャット幅・MD 出力** | ✅ **オン** | 不要（`0` キー） | `20+` |
| **AntiGravity Wrapped 2026** ＋ **ローカル `/guide`（12 言語）** | ✅ **オン** | 不要（`0` キー） | `20+` |
| **スマートチャット検索**（`Ctrl+Shift+F`、SQLite `FTS5` ＋関連グラフ） | ✅ **オン** | 不要（`0` キー） | `20+` *（クロス IDE は `22.5+`）* |
| **モデルクォータインジケーター（`5h / 1w`）**（`@BasimovIF-AI`、PR #10） | ✅ **オン** | 不要（`0` トークン） | `20+` |
| **スマートチャット圧縮（`/compact`）**（要点選択＋メディア L0） | ✅ **オン** *（ボタン準備済）* | 🤖 必要 *（AI 要点抽出用）* | `>= 22.5.0` |
| **プロジェクトメモリ / クロニクル（CrossMem）** — 自動カード＆フック注入 | ⚪ **オフ** *（オプトイン）* | 🤖 必要 *（無料 Gemini / Ollama / OpenAI / Claude）* | `>= 22.5.0` |
| **オフライン ONNX セマンティックベクトル**（`e5-small` / `EmbeddingGemma`） | ⚪ **オフ** *（オプトイン）* | 不要（ローカル ONNX） | `20+` |

*（Node 20 でも UI・翻訳・クォータ・Context X-Ray などのコア機能は通常どおり動作します。CrossMem を開くと、組み込み `node:sqlite` のため Node `>= 22.5.0` への更新案内が表示されます。）*

### `v5.0.0 – v5.0.1` の主なハイライト
- **🧠 プロジェクトメモリ / クロニクル（内蔵 [CrossMem v1.0.1](https://github.com/WiseYaroslav28/crossmem)）：** ローカルの `~/.crossmem/memory.db` に保存される 3 プレーン構成のトピックメモリ（`Focus · Background · Later · Archive`）を **AntiGravity・Codex Desktop・Claude Desktop/Code** で共有可能（スタンドアロン版 [`WiseYaroslav28/crossmem`](https://github.com/WiseYaroslav28/crossmem) とローカル Web UI `127.0.0.1:39229` も提供）。2 段階ロスレス段階開示、**差分のみの `PreInvocation` フック**（変更なしターンは追加トークン `0`）、ワンクリックの **Full Project / This Chat** 分離ツールバー＋`Codex` / `Claude` チップ、ライブ **👁 Agent Context Inspector**、書き込み保護ガード（`coherence_gate` / `lockIdentity` / `wrong_target`）、`[PLAN]` と実装済みを区別するハルシネーション対策ルール、そしてクリーンな**空のウェルカム画面分離**（チャット未選択時に無関係な `No workspace` カードや不要な砂時計を表示しない）を備えています。
- **✂️ スマートチャット圧縮（`/compact`）：** `/compact` 実行前に現在の会話をレビューし、粒度の細かい要点と遅延読み込みメディア要約（`L0 + リンク`）を抽出。残す・短縮する・除外する項目を自分で選べます。
- **🤖 統合 3 標準モデルハブ（`(i) → AI`）：** **Google Gemini API**（マルチキープール＋太平洋時間リセット対応の 2 列 `RPD | RPM` `<progress>` 追跡）、**OpenAI 互換 / ローカル PC**（OpenRouter、NVIDIA NIM / Nemotron、DeepSeek、Ollama、LM Studio）、**Anthropic Claude** を 1 か所で管理できます。
- **📊 デュアル 2 段 `5h / 1w` モデルクォータバー（[@BasimovIF-AI](https://github.com/BasimovIF-AI) 氏）：** モデルセレクター横に視認性の高いエメラルド（`5h`）＋インディゴ（`1w`）の 2 段バーを表示。公式 `agy usage --json` を使用し、モデル切替時に即時更新されます（`MutationObserver`）。
- **🛡️ Windows AntiGravity `44.9.1` パッチ維持修正 ＋ 12 言語 OS 通知：** `exit_patcher.cjs` の `taskkill /T` による自己終了バグを修正し、アトミックな `app.asar.patched` ステージングと 4× SHA-256 検証を追加。AntiGravity 更新後にトレイからの完全終了待ちになると、使用言語で控えめな OS ネイティブ通知を 1 回表示します。

---

## 🛟 トラブルシューティング：AntiGravity の更新後にプラグインが消えた場合

公式の Google AntiGravity が自動更新される（例：`44.9.1`）と、`app.asar` が未パッチの新しいファイルに置き換わります。**`mcp_config.json`・設定・ブックマーク・メモリ DB（`~/.crossmem/memory.db`）は削除されない**ため、**通常は再インストール不要**です：

1. **自動復旧（推奨）：** AntiGravity を開いて **約 30 秒**待ち（バックグラウンドの MCP サーバー `index.js` が `v5.0` を自動取得し `app.asar.patched` を生成します）、その後**システムトレイから AntiGravity を完全に終了**（トレイアイコンを右クリック → **Quit / 終了**。ウィンドウの `×` はトレイへの最小化のみです！）してから再度起動してください。
2. **1 行コマンドでの復旧**（`autoUpdate` を無効にしていた場合や未パッチのままの場合）：以下のインストーラーを実行してください（設定・API キー・`~/.crossmem/memory.db` はすべて保持されます）：
   - **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
   - **macOS & Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

---

## ✨ コア機能（`v3.x` → `v5.0`）

### 1. 🌍 OS自動検出＆遅延読み込み対応の12言語
Google AntiGravity 2.0 は本来英語のみに対応しています。**AntiGravity Features (Toolkit)** は初回起動時に OS の言語設定（`navigator.languages` / `Intl`）を自動検出し、手動設定なしで即座に適用します：
- **日本語 OS** → 起動時から日本語表示（`[ EN | JA ▾ ]`）
- **ロシア語 OS** → 完成度 100% のフラッグシップ版ロシア語表示（`[ EN | RU ▾ ]`）
- **英語 OS** → 元の英語（`[ 🌐 EN ▾ ]`）のまま維持しつつすべての UX Toolkit 機能を有効化（不要な翻訳は強制されません）
- **高速切り替え＆省メモリ：** 英語以外のロケールパック（各 `9,270+` 件の UI・プラグイン用語を収録）はオンデマンドで遅延読み込みされ、`IndexedDB` にキャッシュされます。メモリ上に保持されるのは現在有効な **1 言語のみ** です。

| コード | 言語 | README | 対応範囲 |
| :--- | :--- | :--- | :--- |
| `en` | **English** | [README.md](../README.md) | オリジナル英語＋フル Toolkit UI |
| `ru` | **Русский** | [docs/README_RU.md](README_RU.md) | 100% 手動ブラッシュアップ済み UI ＋ 116 Marketplace プラグイン＋動的ステップエンジン |
| `zh-CN` | **简体中文** | [docs/README_ZH_CN.md](README_ZH_CN.md) | UI ＆ プラグイン全辞書（9,270+ 語彙）＋動的テンプレート＋ Toolkit UI |
| `zh-TW` | **繁體中文** | [docs/README_ZH_TW.md](README_ZH_TW.md) | UI ＆ プラグイン全辞書（9,270+ 語彙）＋動的テンプレート＋ Toolkit UI |
| `es` | **Español** | [docs/README_ES.md](README_ES.md) | UI ＆ プラグイン全辞書（9,270+ 語彙）＋動的テンプレート＋ Toolkit UI |
| `pt-BR` | **Português (BR)** | [docs/README_PT_BR.md](README_PT_BR.md) | UI ＆ プラグイン全辞書（9,270+ 語彙）＋動的テンプレート＋ Toolkit UI |
| `ja` | **日本語** | [docs/README_JA.md](README_JA.md) | UI ＆ プラグイン全辞書（9,270+ 語彙）＋動的テンプレート＋ Toolkit UI |
| `ko` | **한국어** | [docs/README_KO.md](README_KO.md) | UI ＆ プラグイン全辞書（9,270+ 語彙）＋動的テンプレート＋ Toolkit UI |
| `de` | **Deutsch** | [docs/README_DE.md](README_DE.md) | UI ＆ プラグイン全辞書（9,270+ 語彙）＋動的テンプレート＋ Toolkit UI |
| `fr` | **Français** | [docs/README_FR.md](README_FR.md) | UI ＆ プラグイン全辞書（9,270+ 語彙）＋動的テンプレート＋ Toolkit UI |
| `uk` | **Українська** | [docs/README_UK.md](README_UK.md) | UI ＆ プラグイン全辞書（9,270+ 語彙）＋動的テンプレート＋ Toolkit UI |
| `tr` | **Türkçe** | [docs/README_TR.md](README_TR.md) | UI ＆ プラグイン全辞書（9,270+ 語彙）＋動的テンプレート＋ Toolkit UI |

---

### 2. 🧠 ローカルコンテキストウィンドウモニター（遅延ゼロ・フルカスタマイズ対応）
作業の途中で突然自動コンパクション（要約圧縮）が走って驚くことはもうありません。アクティブな会話のローカル `transcript.jsonl` の末尾をディスクから **4 ms 未満** で直接読み取ります（サーバーポーリング不要・ラグなし）：
- **いつでもオン／オフ切り替え可能**（Toolkit パネルから設定）。
- **インライン・ミニプログレスバー**（任意でチェックボックスから有効化）：トップバーの言語スイッチャーのすぐ左にスマートに表示され（`[ ▓▓▓░░ 42% ]`）、チャット切り替え時の滑らかなシマーアニメーション、使用量に応じたカラー変化（エメラルド → アンバー → コーラル）、さらにクリックでバー直下に詳細内訳を表示します（正確なトークン数 `使用量 / 上限`、使用中モデル、キャッシュヒット率、直近の応答トークン数、ワンクリック `Copy /compact`）。
- **しきい値カスタマイズ可能な自動アラート**（`50%` 〜 `95%`、デフォルト `80%`）：ミニプログレスバーを非表示にしている場合、アクティブなチャットが指定したしきい値に近づくと、1 回の充填サイクルにつき 1 度だけトップバーの下に控えめな通知をドロップダウン表示します。

---

### 3. 📐 チャットレイアウト＆生産性向上ツール（標準の外観設定にない機能）
カラーテーマやフォントサイズは AntiGravity 標準機能で調整できるため、**Toolkit** は機能の重複を避け、本当に不足している機能だけを追加しています：
- **チャットカラム幅：** `Std`、`960px`、`1200px`、ウルトラワイドモニター向けの `Full (94%)` から切り替え可能。
- **チャットメッセージのブックマーク：** 自分の送信内容や AI の回答にカーソルを合わせて右側のしおりアイコンをクリックすると即保存（任意のメモ付き可）。トップバーのブックマークボタンからいつでも重要箇所へ1クリックで移動できます（Toolkitでオン/オフ可能）。
- **ワンクリック Markdown（`.md`）チャットエクスポート：** スクロールアウトされたターンも含め、アクティブな会話全体をディスクから取得し、整理された Markdown ファイルとして出力。
- **UI ＆ OS の不具合修正：** モデルセレクターパネルの幅拡張（モデル名やバッジの見切れを防止）、マルチモニター環境でのウィンドウ位置・サイズ復元、Windows システムトレイの左クリック復元、さらに macOS の安全な `codesign` ＆ `mac_updater.cjs` サポートを搭載。

---

### 4. 🛡️ クリーン・安全・100% ローカル動作
- **プロキシ不使用、ネットワーク傍受なし、OAuth やアカウントへの干渉なし、テレメトリ一切なし。**
- **CDP ポート不要：** `127.0.0.1:39228` 経由でホットリロードを行い、更新されたすべてのファイルを適用前に V8 構文チェック（`node --check`）で検証します。
- **ワンクリックでクリーンアンインストール：** トップバーの Toolkit パネル（またはターミナルの 1 行コマンド）から工場出荷状態の `app.asar` にいつでも復元できます。

---

## ⚡ 1行インストール（Windows & macOS）

### 方法 1 — ターミナルからインストール（Git 不要）

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

**macOS（Apple Silicon ＆ Intel 対応 — `codesign` 自動再署名を含む）:**
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

### 方法 2 — AntiGravity 自身にインストールさせる（セルフインストールプロンプト）
以下の指示を任意の AntiGravity チャットにそのまま貼り付けてください：
- **Windows:**
  > `PowerShell で次のコマンドを実行して、https://github.com/WiseYaroslav28/antigravity-features-v2 から AntiGravity Features (Toolkit) をインストールしてください: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS:**
  > `bash で次のコマンドを実行して、https://github.com/WiseYaroslav28/antigravity-features-v2 から macOS 版 AntiGravity Features (Toolkit) をインストールしてください: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

### 🗑️ クリーンアンインストール
**`i`** Toolkit パネル → **Updates** タブ → **Uninstall toolkit…** をクリックするか、以下のコマンドを実行してください：
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS & Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

---

## 🗂️ アーキテクチャ

| ファイル / フォルダ | 役割 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | 依存関係ゼロ（`npm run build`）でビルドされるモジュール化ソース群（`i18n-core.js`, `helpers.js`, `dict-ui.js`, `dict-plugins.js`, `step-engine.js`, `regex-rules.js`, `dom-engine.js`, `toolkit-features.js`, `topbar-ui.js`, `terminal-boot.js`）。 |
| [`locales/`](../locales/) | `zh-CN`, `zh-TW`, `es`, `pt-BR`, `ja`, `ko`, `de`, `fr`, `uk`, `tr` 向けの遅延読み込み用 JSON 辞書（各 9,270+ 語彙・ローカルの IndexedDB にキャッシュ）。 |
| [`index.js`](../index.js) | ローカル MCP サーバー、GitHub 自動アップデータ、`127.0.0.1:39228` 上の HTTP ホットリロード（`/localization.js`）、オンデマンドロケール配信（`/locales/:lang.json`）、ローカルコンテキストモニター（`/context-usage`）、Markdown エクスポーター（`/export-chat`）。 |
| [`auto_patcher.cjs`](../auto_patcher.cjs) & [`exit_patcher.cjs`](../exit_patcher.cjs) | V8 構文検証とバックグラウンドでのサイレント更新スワップを備えた安全な `app.asar` パッチャー。 |
| [`mac_updater.cjs`](../mac_updater.cjs) | SHA-512 ハッシュ検証・Google LLC `EQHXZ8M8AV` 署名検証およびアトミックロールバックを備えた安全な macOS 版 AntiGravity アップデータ。 |
| [`backup_manager.js`](../backup_manager.js) | マルチモニター環境でのウィンドウ位置およびジオメトリの永続化。 |

---

## 💜 サポート＆寄付

**AntiGravity Features (Toolkit)** が日々の開発作業の時短に役立っている場合、世界中どこからでも開発を支援していただけます：

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 銀行カード（Web）:** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram（カード ＆ Telegram Stars）:** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 暗号資産（Ethereum `ETH` / `ERC-20` `USDT`, `USDC`）:** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨💻 作者＆コントリビューター

制作: **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Qiita (JA)](https://qiita.com/WiseYaroslav28) · [Dev.to (EN)](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode (8言語)](https://wiseyaroslav.hashnode.dev) · [Velog (KO)](https://velog.io/@wiseyaroslav28/posts) · [TabNews (PT-BR)](https://www.tabnews.com.br/Yaroslav) · [Habr (RU)](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru (RU)](https://vc.ru/id6168328)

Special thanks: **[@MrRay57](https://github.com/MrRay57)**（macOS 対応、`codesign` 再署名、適応型トップバースタイリング、および [`mac_updater.cjs`](../mac_updater.cjs) の実装: [PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)）。

Special thanks: **[@BasimovIF-AI](https://github.com/BasimovIF-AI)**（公式 `agy usage --json` を用いた常時表示の 5 時間・週間 **モデルクォータインジケーター（`5h / 1w`）** の提案と実装: [Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)）。

ライセンス: [MIT License](../LICENSE)
