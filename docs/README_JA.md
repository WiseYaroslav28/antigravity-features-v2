# 🚀 AntiGravity Features (Toolkit) — Google AntiGravity 2.0 向け多言語・ネイティブテーマ・クロス IDE メモリ＆AI スイート

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Release](https://img.shields.io/github/v/release/WiseYaroslav28/antigravity-features-v2?color=3b82f6&label=release)](https://github.com/WiseYaroslav28/antigravity-features-v2/releases)
[![CrossMem](https://img.shields.io/github/v/release/WiseYaroslav28/crossmem?color=10b981&label=CrossMem)](https://github.com/WiseYaroslav28/crossmem/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-対応プラットフォームと-ide正直なステータス)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#-4-12-言語ネイティブ-ide-テーマ5h1w-クォータ--日常-ux)
[![Hot Backend Handoff](https://img.shields.io/badge/Updates-Hot%20Backend%20Handoff%20(0%20Restart)-10b981.svg)](#-シームレス更新hot-backend-handoff-stable--beta-チャンネル)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=ZRVDhSiAtB8)

<p align="center">
  <strong>🌐 README 言語 (12):</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_TR.md">Türkçe</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <strong>日本語</strong> ·
  <a href="README_KO.md">한국어</a>
</p>

> **CrossMem を同梱した、Google AntiGravity 2.0（Windows / macOS / Linux）向け 100% ローカル動作モジュラーツールキット。**
> 導入直後から（API キー `0` 個で）：完全な 12 言語 AntiGravity `2.41.1` UI、全 **127 個のマーケットプレイスプラグイン＆ 71 個のプラグイン `README.md` ファイル**（`11,196` キー ＋ Anti-Frankenstein ガード付き 11 個の遅延オフラインパック）、リアルタイムの **ネイティブ IDE テーマ / CrossMem デフォルト** 配色同期、5 IDE 横断 `<50 ms` 検索（さらにオフライン PDF/DOCX/XLSX/Markdown 解析＆CPU `EmbeddingGemma 2` ベクトル）、デュアル `5h/1w` クォータバー、Context X-Ray、ローカルブックマーク（メインチャット＆ `/btw` ブランチ対応）、Wrapped 2026、自己診断がすべて動作します。さらに無料の Gemini API キー、IDE CLI、またはローカル Ollama を 60 秒で接続すれば、**AI プロジェクトメモリ（「Chronicle」）**、**睡眠統合（「Tidy Memory」）**、**先回り矛盾ガード**、**対話型スマート `/compact`** を有効化できます。

---

## 🧭 AntiGravity Features vs CrossMem — どちらをインストールすべき？

- **Google AntiGravity 2.0 をお使いですか？** こちらの **AntiGravity Features** をインストールしてください — [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) が**すでに同梱**されており、インストーラーが AntiGravity、Codex、Claude、OpenCode、Kiro 向けの統合セットアップと 60 秒セットアップウィザードを自動実行します。
- **OpenAI Codex Desktop / CLI、Claude Code / Desktop、OpenCode、Kiro IDE、または Cursor のみをお使いですか** *（AntiGravity 未使用）*？ 代わりにスタンドアロン版の [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) をインストールしてください — 同じ `~/.crossmem/memory.db` 頭脳と 1:1 同一 UI を AntiGravity 非依存で利用できます。

### ✨ 最新のハイライト *（全変更履歴は [GitHub Releases](https://github.com/WiseYaroslav28/antigravity-features-v2/releases) を参照）*
- **AntiGravity `2.41.1` 完全 12 言語化、127 プラグイン ＆ 71 `README.md` 遅延オフラインパック：** 全 12 言語を **`11,196` 個の静的キー**（`locales/*.json` `rev 11`：AntiGravity `2.41.1`、ターミナル、Swarm Board、`plugin.json` / `suggestedPrompts` / `SKILL.md` / コマンド / ルールを含む全 **127 個のマーケットプレイスプラグイン**を網羅）へ拡張し、さらに全 **71 個のプラグイン `README.md` ファイル**とリッチテキスト UI リンク向けの **`1,043` 個の複数形対応動的テンプレート**および **`1,629` 個のインライン保持ブロック**を備えた **11 個の遅延オフラインロケールパック**（`locales/packs/pack-<lang>.json`、各 `419–603 KB`、IndexedDB `rev 9` キャッシュ、`innerHTML` 不使用、クリック可能な `<a>`/`<code>`、英語への 0 ms ホットスワップ切替）を追加しました。あわせて、未収録の将来プラグイン README が混成言語にならずきれいな英語のまま維持される **Anti-Frankenstein ガード**、モーダルプラグインカード検出、Unicode 省略記号（`Working…`）修正、`app.asar` 内ロシア語システムトレイ対応、`backendApiVersion 26` を実装しています。
- **Day-1 `Gemini Decision 2` ＋ デュアル 20K 無料枠 ＆ ゼロちらつき統一 UI：** 同梱 CrossMem のレーダー（`When2Call`）、検索リランク（上位 24 件）、スマート `/compact`（`choice` ＋ 較正済み `confidence` ＋ `i` 推奨根拠ツールチップ）、マルチモーダル **Media Gate**、睡眠中の矛盾監査、および `gemini_decide` MCP ツールを **`gemini-decision-2`**（カード 106 件で `665 ms` vs `1,175 ms`、`1.77x` 高速化）へアップグレードし、**`gemini-decision-1`** への自動フォールバック（**キー 1 本あたり最大 20,000 req/日 無料**）に対応。プロジェクトメモリコントローラーの統合（開閉時のちらつきゼロ）、ショートカット再クリックによるトレイからのウィンドウ復元、IDE ごとのモジュール ON/OFF トグル＋タスク別 12 言語 **`Off`** 設定を追加しました。
- **ネイティブ AntiGravity テーマパレット、ライブ切替、macOS ネイティブショートカット（[@MrRay57](https://github.com/MrRay57) 氏による [PR #30](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/30) & [crossmem#10](https://github.com/WiseYaroslav28/crossmem/pull/10)）：** トップバー、ポップオーバー、CrossMem メニュー、ロゴ、ステータスラベル、グラデーション、プロフィールバナーが AntiGravity の現在のライト/ダークテーマ色とアクセント（`--primary`）に自動追従。**ボタン＆ウィジェット**には 12 言語対応の **「IDE テーマ / CrossMem デフォルト」** ライブ切替を追加しました。macOS ではネイティブ `⌘⇧F` / `⌘Q` ショートカットヒントが表示され、同梱 CrossMem は `ChatGPT.app` 内の新しい macOS Codex ビルドも検出します。
- **100% 統一された 12 言語ローカライズ ＆ ローカル ONNX 推論ブローカー：** 厳格な CI i18n ガードのもと両リポジトリからハードコードされた二言語フォールバックを全廃（12 言語で `11,196` のベース AntiGravity UI/プラグインキー＋ `11` 個の遅延オフラインパック＋全 CrossMem コントロールを網羅）。Core Daemon（`127.0.0.1:39229`、キュータイマー一時停止付き）内に共有 FIFO ONNX キューとストリーミング CLI 活動ウォッチドッグを追加し、Claude Code/Desktop をベータから主要サポートへ昇格しました。
- **統合 60 秒オンボーディング、Remote-SSH MCP サイドカー、堅牢なインストーラー：** `install.ps1` / `install.sh` が CrossMem と完全に同じセットアップパイプライン（`setup`、オフライン `index`、`daemon start`、初回セットアップウィザード）を実行。無料の Gemini API キーを追加するだけで即座に `every_turn` メモリ＆ `gemini-decision-2` リランクが有効になります。Remote-SSH ウィンドウ（`--agy-backend=ssh`、[Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)）は Electron セキュリティを迂回せず公式 `plugin://` MCP App サイドカーを保持し、Windows/macOS インストーラーは `git fetch + reset --hard`、Job Object 外での Explorer COM `ShellWindows` 再起動、`\\?\` 長いパス展開、プロキシ対応 `curl` 更新を強化しました（[Issues #25–#29](https://github.com/WiseYaroslav28/antigravity-features-v2/issues)）。

<details>
<summary>📜 これまでの主なマイルストーン</summary>

- **睡眠統合（「Tidy Memory」）、矛盾ガード ＆ オフライン PDF/DOCX/XLSX 検索：** **1 クリック Undo** 付きの安全なメモリ整理プレビュー＆適用、`gemini-decision-2` によるピン留めルール矛盾チェック、PDF/DOCX/XLSX/HTML/CSV のオフライン CPU 解析、**NVIDIA NIM** プリセット、**Wrapped 2026**、12 言語診断トップバーバナー、匿名双方向開発者返信付きの厳格**オプトイン**二重マスクバグ報告を追加。
- **EmbeddingGemma 2（Gemma 4 · 8K）、BGE-M3 1024d ＆ ライブ `/smartcompact` メニュー：** デフォルト CPU セマンティック検索を `EmbeddingGemma 2`（`~180 MB` `q4`、`768d`、`8K`）と `BGE-M3` へ刷新し、フルコンテキストの `KEEP / BRIEF / SILENTLY OMIT` を配信するライブ `/smartcompact` スラッシュメニュー、Ollama GPU カード検索、Windows 11 `AppUserModelID`（`com.google.antigravity`）タスクバー分離を追加。

</details>

---

## ⚡ クイックインストール（1 行）

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS & Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 ターミナル不要（チャット 1 プロンプト） · 🗑️ クリーン 1 クリック削除 · 🍎 macOS キーチェーン署名のヒント</summary>

**AntiGravity チャット内からの 1 プロンプト導入：**
- **Windows:** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**クリーンな 1 クリックアンインストール：** **CrossMem メニュー → このアプリについて → AntiGravity Features をアンインストール…** を開くか、以下を実行します：
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

**macOS キーチェーンのヒント（[@MrRay57](https://github.com/MrRay57) 氏による [PR #16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16)）：** キーチェーンアクセスで **`Antigravity Local`** という名前の自己署名ルート **コード署名（Code Signing）** 証明書を作成（信頼 → コード署名 → 常に信頼）すると、AntiGravity の更新後に macOS が Documents/Desktop/Downloads フォルダへのアクセス許可を毎回再確認しなくなります。

</details>

> **🛟 AntiGravity の公式アップデート後に UI が消えた場合**  
> 設定、ブックマーク、API キー、`~/.crossmem/memory.db` は**絶対に消えません**。AntiGravity を開いて MCP サービスが `app.asar.patched` をステージングするまで約 30 秒待ったあと、**システムトレイから AntiGravity を完全に終了**（macOS は `⌘Q` / Windows はトレイアイコン右クリック → **Quit**）して開き直すだけで自動的に自己修復されます。

---

## 🚦 初回起動の流れ（導入直後に動く機能 vs 60 秒 AI セットアップ）

| レイヤー | API キー / AI は必要？ | 動作する機能 |
| :--- | :---: | :--- |
| **導入直後からすぐ使える（即時）** | **不要（`0` キー）** | 完全な 12 言語 AntiGravity `2.41.1` UI、全 **127 プラグイン＆ 71 `README.md` ファイル**（`11,196` キー ＋ 11 個の遅延オフラインパック）、ライブ **ネイティブ IDE テーマ / CrossMem デフォルト** 配色一致、`<50 ms` クロス IDE 検索（`FTS5` + グラフ + CPU `EmbeddingGemma 2`）、オフライン **PDF/DOCX/XLSX/Markdown** 索引、デュアル `5h/1w` クォータバー、Context X-Ray（`%`）、メイン＆ `/btw` ブックマーク、チャット幅プリセット、Wrapped 2026、自己診断。 |
| **AI メモリ ＆ 圧縮（60 秒セットアップ）** | **必要** *（無料 Gemini API、IDE CLI、またはローカル Ollama）* | 5 IDE 横断でプロジェクトカードを抽出・注入する **自動プロジェクトメモリ（「Chronicle」）**、**睡眠統合（「Tidy Memory」）**、**先回り矛盾ガード**、**対話型スマート `/compact`**、`~0.3 s` **高精度検索リランク**（`gemini-decision-2` ＋ `gemini-decision-1` 予備）。 |

### 初回起動ステップ・バイ・ステップ
1. **インストーラーを実行し、AntiGravity を一度再起動：** インストーラーが AntiGravity + CrossMem を自動構成（`setup`、初回オフライン `index`、`daemon start`）し、トップバー（`[🔍][📝][🔖][██%][i][EN|RU]`）を追加して、新規インストール時には **セットアップウィザード** を開きます。
2. **セットアップウィザードでモードを選択：**
   - **自動メモリ *（推奨）*：** **無料の Google Gemini API キー**を貼り付ける（AntiGravity クォータ消費 `0%`、30 秒で自動メモリ＋`gemini-decision-2` ＋ `gemini-decision-1` 予備により最大 `20,000 req/日` 無料のリランキング、`When2Call` レーダー＆矛盾ガードが解放）、または検出された **IDE CLI サブスクリプション**（`agy`、`codex`、`claude`、`gemini`）を選択、あるいは **ローカル Ollama / LM Studio**（`>= 8B`、100% プライベート）を接続します。
   - **オンデマンド：** MCP 経由で要求されたときだけメモリを読み込みます。
   - **検索＆ウィジェットのみ（`0` キー）：** AI セットアップ通知を一切出さず、ローカル CPU 検索、12 言語 UI、クォータ、ブックマークだけを快適に稼働させます。

![AntiGravity Features 60 秒セットアップウィザード (ja)](../assets/previews/ja/wizard.webp)
*統合 3 ステップ・セットアップウィザード（ネイティブ IDE テーマ表示）：1 分足らずで IDE スコープ、言語、ワークフローモードを選択できます。*

3. **見た目やウィジェットをいつでもカスタマイズ：** **CrossMem メニュー**（トップバーの `i` ボタン）→ **ボタン＆ウィジェット** を開くと、トップバー各ボタンの表示/非表示を切り替えたり、**IDE テーマ**（現在の AntiGravity テーマ＆アクセントを継承）と **CrossMem デフォルト**（クラシックエメラルド）をリアルタイムで切り替えられます。

![ネイティブテーマの AntiGravity Features メニュー (ja)](../assets/previews/ja/menu.webp)
*刷新された AntiGravity 内 CrossMem メニュー（ネイティブ IDE テーマ）：「自動メモリ稼働中」、ボタン＆ウィジェット、言語、モデル＆キー、診断、アップデート、Wrapped 2026、セットアップウィザード。*

![AntiGravity Features ボタン＆ライブテーマ切替 (ja)](../assets/previews/ja/widgets-theme.webp)
*ボタン＆ウィジェット設定：トップバーの個別コントロール、チャットブックマーク、クォータバーの ON/OFF や、ネイティブ IDE テーマとクラシック CrossMem デフォルトのライブ切替。*

---

## 🔍 1. 4 層クロス IDE 検索（`Ctrl+Shift+F` / `⌘⇧F`）＆ ローカル文書

**なぜ必要か：** `Ctrl+Shift+F`（macOS は `⌘⇧F`）を押すだけで、**AntiGravity、Codex、Claude、OpenCode、Kiro の全会話、プロジェクトメモリカード、ローカルの `PDF / DOCX / XLSX / Markdown` ファイルを `<50 ms` で検索**できます — 生ログの grep にサブスクリプション枠を浪費する必要はありません。
- **第 1 層（`FTS5 BM25+`）＋ 第 2 層（リレーショングラフ、`~3 ms`）：** 瞬時のキーワード＋ファイル/シンボル関連検索（キー不要、100% オフライン）。
- **第 3 層（ONNX ブローカー経由の共有セマンティックベクトル）：** チャットとメモリカードの意味・類義語検索（デフォルト `EmbeddingGemma 2` `180 MB` CPU、`BGE-M3 1024d` CPU、`Ollama GPU`、または `Gemini API`）。
- **第 4 層（高精度リランク）：** 上位 24 件を **無料の `gemini-decision-2`（`~0.3 s`、出力トークン `0`、`gemini-decision-1` へ自動フォールバック）**、**オフライン `Ollama`**、または高速な **API LLM** で再順位付け（`5h/1w` CLI クォータは一切消費しません）。

![AntiGravity Features 4 層クロス IDE 検索 (ja)](../assets/previews/ja/search.webp)
*メモリカード、マルチ IDE チャットメッセージ、索引化された `PDF / DOCX / Markdown` ファイルをソース＆話者フィルタ付きで `<50 ms` 横断検索。*

---

## 🧠 2. プロジェクトメモリ「Chronicle」、睡眠統合 ＆ チャットブランチ

**なぜ必要か：** 新しいチャットでは昨日の設計が忘れられ、巨大チャットではツールログの下にルールが埋もれてしまいます。同梱の [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) を基盤とする **Chronicle** は、トークン効率に優れた **3 つのプレーン**（`Focus` 完全な L3 事実 · `Background` 1〜2 行 · `Later` タイトルのみ `~0` トークン · `Archive` `0` トークン、過去の話題が出た瞬間に自動復帰）で生きたカードを維持します。
- **ネイティブプロジェクト ＆ 単独チャット分離：** 全 5 IDE の実プロジェクト ID を読み取ります（`0` フォルダ、複数フォルダ、共有フォルダ安全対応）。プロジェクト未紐づけチャットは紐づけるまで厳密に分離（`🔒 単独チャット`）されます。
- **睡眠統合（「Tidy Memory」）＋ 1 クリック Undo：** CLI クォータを消費せずに、完了計画のアーカイブ、重複統合、冗長な要約の整理、矛盾・陳腐化した不具合の監査、ディスク上の `linked_files` 欠損検出を安全に実行します。
- **先回り矛盾ガード：** `gemini-decision-2`（精度 `~98–99%`、自動 `gemini-decision-1` 予備付き）により、ピン留めルールとの矛盾や過去の失敗手法の繰り返しを検知します。
- **チャットブランチ ＆「ブランチをマージ」：** リスクのある仮説をプライベートに試し、共有プロジェクトメモリへ反映する前にカード単位で競合を解決できます。

![AntiGravity Features プロジェクトメモリ Chronicle (ja)](../assets/previews/ja/memory.webp)
*AntiGravity 内のプロジェクトメモリ：「自動メモリ」、「AI から見える内容」、`プロジェクト / このチャット` 切替、`Focus / Background / Later / Archive` プレーン件数、5 IDE フィルタ、ピン留めルール、「ブランチをマージ」。*

---

## ✂️ 3. 対話型スマート `/compact` ＆ リアルタイム Context X-Ray（`<4 ms`）

**なぜ必要か：** 標準の自動圧縮は裏側で静かに要約するため、重要なルールまで抜け落ちてしまうことがよくあります。
- **リアルタイム Context X-Ray（`<4 ms`）：** コンパクトなトップバーメーター（`42%`）＋内訳（`Base / Chat / Tools / Media`）、アクティブモデル、キャッシュヒット率、カスタマイズ可能な警告しきい値（`50%–95%`）。
- **対話型スマート `/compact` ＆ `/smartcompact` スラッシュメニュー：** `/sm` と入力するかコンテキストバーをクリックして、原子的テーゼ＋遅延メディア `L0` 説明を抽出し、トピックごとに **`i` 推奨根拠** を確認しながらリアルタイム削減率プレビュー（`75–89%`）を見て **`保持 / 要約 / 除外`** を選び、クリーンな圧縮や無損失ハンドオフを実行できます。

![AntiGravity Features 対話型スマート Compact (ja)](../assets/previews/ja/compact.webp)
*対話型スマート `/compact`：リアルタイム削減メーター `84.2k → 14.2k (≈−83%)`、使用中ルーティングモデル、色分けトピックタグ、トピック別 `保持 / 要約 / 除外` 仕分け。*

---

## 🌍 4. 12 言語、ネイティブ IDE テーマ、`5h/1w` クォータ ＆ 日常 UX

- **12 言語ネイティブ IDE、127 プラグイン ＆ 71 `README.md` 翻訳（キー不要）：** `EN`、`RU`、`UK`、`DE`、`ES`、`FR`、`PT-BR`、`TR`、`ZH-CN`、`ZH-TW`、`JA`、`KO`（`11,196` のベースキー ＋ `1,043` の複数形対応テンプレート＆ `1,629` のインライン保持ブロックを含む `11` 個の遅延オフラインパック、未収録プラグイン向けの Anti-Frankenstein ガード、OS 自動検出、IndexedDB `rev 9` キャッシュ、100% CI 保護）。
- **ライブ ネイティブ IDE テーマ ＆ 切替スイッチ：** AntiGravity のあらゆるライト/ダークテーマ（カスタムアクセントカラー含む）に自動適応し、好みに応じていつでも 1 クリックでクラシック CrossMem エメラルドへ戻せます。
- **常時表示の `5h / 1w` モデルクォータバー**（[@BasimovIF-AI](https://github.com/BasimovIF-AI) 氏による）：モデル切替に即座に連動するライブ `5h` および `1w` 使用量バーをモデル選択欄のすぐ隣に表示。
- **ローカルチャットブックマーク（`🔖`）：** メインチャットと `/btw` サイドブランチの両方で重要なプロンプトや回答をマークし、1 クリックでジャンプ移動。
- **日々の使い勝手を磨く機能群：** チャット幅プリセット（`Std / 960px / 1200px / Full`）、1 クリック Markdown `.md` エクスポート、マルチ IDE 年間まとめ **Wrapped 2026**、Windows 11 タスクバー `AppUserModelID` 分離、トレイ復元、Remote-SSH 公式 `plugin://` MCP サイドカー、macOS `codesign` & `mac_updater.cjs`。

<details>
<summary>✨ ギャラリー：12 言語 AntiGravity ローカライズ ＆ YouTube 解説動画</summary>

![多言語ローカライズ RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![多言語ローカライズ KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![YouTube で解説動画を見る（12 言語対応）](https://img.youtube.com/vi/ZRVDhSiAtB8/maxresdefault.jpg)](https://www.youtube.com/watch?v=ZRVDhSiAtB8)

</details>

---

## 🤖 4 つの即戦力エンジンプリセット

| プリセット | 接続するもの | IDE クォータ消費 | 得られる機能 |
| :--- | :--- | :---: | :--- |
| **1. ゼロキー・オフライン** *（デフォルト）* | なし | `0%` | 12 言語 UI、ネイティブテーマ、`5h/1w` クォータバー、`<50 ms` FTS5 + グラフ + CPU `EmbeddingGemma 2` 検索、PDF/DOCX/XLSX 索引、Context X-Ray、ブックマーク、Wrapped 2026。 |
| **2. 無料クラウド（IDE クォータ `0%`）** | 無料の Google Gemini API キー | **`0%`** | 上記すべて ＋ Chronicle プロジェクトメモリ、Tidy Memory、矛盾ガード、スマート `/compact`、`~0.3 s` `gemini-decision-2` リランク（`gemini-decision-1` 予備併用で最大 `20,000 req/日`）、SSE ライブハートビート＆複数キープール。 |
| **3. 100% プライベート ローカル PC** | ローカル `Ollama` / `LM Studio`（`>= 8B`） | `0%` | フル AI メモリ、GPU セマンティックベクトル（`bge-m3` / `qwen3-embedding`）、オフラインリランク＆スマート `/compact` — **外部へ送信されるデータは 0 バイト**。 |
| **4. コンボ・タンデム *（推奨）*** | 無料 `Gemini Decision` + サブスク CLI（`agy`/`codex`/`claude`）または API（`NVIDIA NIM` / OpenAI / Anthropic） | 最小限 | 無料の `0.4 s` レーダーがフィルタリングとリランクを担当し、重要な設計ターンでのみウォーム多重化 CLI プール経由で最強モデルが動作。 |

---

## 🖥️ 対応プラットフォームと IDE（正直なステータス）

| 対象 | ステータス | 詳細 |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **実機検証済み** | 毎日実環境でテスト済み：AntiGravity フル UI、Hot Backend Handoff、トレイ復元、Explorer COM `exit_patcher`、Codex ゼロパッチトップバー、OpenCode ウィジェット。 |
| **macOS** | ✅ **実機検証済み** | 実機 Mac で検証済み（`codesign`、`mac_updater.cjs`、[@MrRay57](https://github.com/MrRay57) 氏によるネイティブ `⌘⇧F`/`⌘Q` ショートカット＆ `ChatGPT.app` 版 Codex 対応）。 |
| **Linux** | ✅ **CI テスト済み** | `ubuntu-latest` 上でインストール、ビルド、ヘッドレス Chromium E2E スイート一式を検証済み*（Codex デスクトップアプリ自体は Win/macOS 専用）*。 |
| **Google AntiGravity 2.0** | ✅ **Primary** | 完全ネイティブ統合、12 言語 DOM/プラグイン翻訳、ネイティブ IDE テーマ、`/btw` ブックマーク、Remote-SSH `plugin://` MCP サイドカー＆自己診断。 |
| **Codex, Claude & OpenCode** | ✅ **Primary** | 同梱の CrossMem が `~/.crossmem/memory.db` と同一の 1:1 UI を Codex、Claude Code/Desktop、OpenCode 間で共有。 |
| **Kiro IDE / CLI** | 🧪 **Beta** | 同梱 CrossMem による `~/.kiro/sessions/` 増分パーサー、MCP＆フック対応（[@Vldmrkh](https://github.com/Vldmrkh) 氏による [crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)）。 |

---

## 🔄 シームレス更新（Hot Backend Handoff）＆ Stable / Beta チャンネル

- **Hot Backend Handoff（再起動不要）：** バックエンド（`index.js`）および同梱 CrossMem のアップデートはローカル HTTP デーモン経由でライブ引き継ぎ（`~0.7 s`、ゾンビプロセスなし、MCP stdio 接続を維持）。
- **Stable vs Beta チャンネル：** デフォルトでは全員 **Stable**（`main`）を使用します。**CrossMem メニュー → アップデート** から切り替えることで `beta` プレリリースをいち早く試せます。
- **100% ローカル＆プライベート：** クラウド DB なし、テレメトリなし、Origin/CSRF チェック付き `127.0.0.1` 限定サーバー、AntiGravity のバイナリ `.db`/Protobuf ファイルは読み取り専用、厳格オプトインの二重マスク診断レポート。詳細は [`SECURITY.md`](../SECURITY.md) をご覧ください。

<details>
<summary>🗂️ リポジトリ構成マップ</summary>

| ファイル / フォルダ | 用途 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | `localization_injected.js` を組み立てる依存関係ゼロのモジュラー UI ビルダー（`version.json` と同期）。 |
| [`locales/`](../locales/) | 10 個のベースロケール辞書（各 `11,196` キー） ＋ [`locales/packs/`](../locales/packs/)（71 個のプラグイン README 用 `1,043` 複数形対応テンプレート＆ `1,629` ブロックを備えた 11 個の遅延オフラインパック、100% CI チェック済み）。 |
| [`index.js`](../index.js) | ローカル MCP サーバー、Hot Backend Handoff デーモン、Stable/Beta 自動アップデーター、Context X-Ray、検索＆ CrossMem API（`127.0.0.1:39228`）。 |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | 組み込み [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) ブリッジ（ネイティブプロジェクト、ブランチマージ、Chronicle、スマート `/compact`、ONNX ブローカー、統合 Core Daemon）。 |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | V8 検証済みの安全な `app.asar` パッチャー、Explorer 経由トレイ終了スワッパー、macOS Google 署名検証済みアップデーター。 |

</details>

---

## 💜 支援する（Support & Donate）

**AntiGravity Features (Toolkit)** が日々の時間節約に役立っているなら、ぜひ ⭐ **GitHub Star** を付けるか、開発をご支援ください：

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 銀行カード（Web）：** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram（カード ＆ Telegram Stars）：** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 暗号資産（Ethereum `ETH` / `ERC-20` `USDT`, `USDC`）：** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 作者 ＆ コントリビューター

制作：**Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — macOS サポート、永続キーチェーン `codesign` & [`mac_updater.cjs`](../mac_updater.cjs)（[PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8), [#16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16)）、ライブ ネイティブ AntiGravity テーマパレット＆ macOS ショートカット（[PR #30](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/30)）、macOS `ChatGPT.app` 版 Codex 検出（[crossmem#10](https://github.com/WiseYaroslav28/crossmem/pull/10)）、Wrapped 2026 の着想＆ CDN キャッシュ修正。
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — `agy usage --json` を用いた常時表示 **`5h / 1w` モデルクォータインジケーター**（[Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)）＆ Windows ゼロ WMI `exit_patcher.cjs` CPU 負荷修正（[Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)）。
- **[@Vldmrkh](https://github.com/Vldmrkh)** — CrossMem Claude Code `Stop` フック修正（[crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)）、増分 **Kiro IDE** パーサー（[crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)）、セマンティックカード検索 / Ollama GPU レーダー（[crossmem#8](https://github.com/WiseYaroslav28/crossmem/issues/8)）。
- **コミュニティの診断・アイデア協力：** **[@DiMaSta16](https://github.com/DiMaSta16)**（Remote-SSH `remoteWindowSecurity.js` 解析、[Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)）、**[@Soodoqie](https://github.com/Soodoqie)**（タスク別ローカル `OpenAI / Ollama` ルーティング、[Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)）、**[@kuko21061-prog](https://github.com/kuko21061-prog)**（Windows CP1251 コンテキストメニュー文字化け修正、[Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)）、**Nilesh Sharma**（`maxChars` ターン読み取り予算）。

[MIT License](../LICENSE) のもとでライセンスされています。
