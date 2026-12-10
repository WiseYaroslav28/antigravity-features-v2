# 🚀 AntiGravity Features (Toolkit) v5.6 — Google AntiGravity 2.0 向け多言語・クロス IDE メモリ＆AI 生産性スイート

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.6.0-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.8.0-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-クイックインストール1-行コマンド)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#-12-言語7-ステップツアーモデルクォータ-hud--wrapped-2026)
[![Hot Backend Handoff](https://img.shields.io/badge/Updates-Hot%20Backend%20Handoff%20(0%20Restart)-10b981.svg)](#-シームレス更新hot-backend-handoffと-stable--beta-チャンネル)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 README 言語（12 言語）：</strong><br/>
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

> **Google AntiGravity 2.0（Windows / macOS / Linux）向けの軽量・100% ローカル動作モジュラー UI・クロス IDE メモリ＆AI 生産性スイート。**
> **API キー 0 個**でインストール直後からすぐ動作します（12 言語、`<50 ms` クロス IDE 検索、`5h/1w` クォータバー、Context X-Ray、ブックマーク、Wrapped 2026）。さらに無料の Google Gemini API キー、サブスクリプション CLI、またはローカル Ollama を接続するだけで、**AI プロジェクトメモリ「クロニクル (Chronicle)」**、**チャットブランチ＆コンフリクトマージ**、**スマート `/compact`**、**マルチモデル／サブスクリプション CLI タンデム**が即座に解放されます。

---

## 🧭 目次
1. [クイックインストール（1 行コマンド）](#-クイックインストール1-行コマンド)
2. [すぐ使える機能（API キー不要）とオプション AI 機能](#-すぐ使える機能api-キー不要とオプション-ai-機能)
3. [ライブインターフェースプレビュー（v5.6 + CrossMem v1.8）](#-ライブインターフェースプレビューv56--crossmem-v18)
4. [プロジェクトメモリ「クロニクル (Chronicle)」、ネイティブプロジェクト＆チャットブランチ](#-プロジェクトメモリクロニクル-chronicleネイティブプロジェクトチャットブランチ)
5. [Codex・Claude でも 1 対 1 の共通体験（CrossMem v1.8）](#-codexclaude-でも-1-対-1-の共通体験crossmem-v18)
6. [モデルハブ、ライブ CLI サブスクリプション＆SSE ハートビート](#-モデルハブライブ-cli-サブスクリプションsse-ハートビート)
7. [スマート `/compact` ＆ Context X-Ray](#-スマート-compact--context-x-ray)
8. [4 層ハイブリッドチャット検索（`Ctrl+Shift+F`）](#-4-層ハイブリッドチャット検索ctrlshiftf--f)
9. [12 言語、7 ステップツアー、モデルクォータ HUD ＆ Wrapped 2026](#-12-言語7-ステップツアーモデルクォータ-hud--wrapped-2026)
10. [シームレス更新（Hot Backend Handoff）と Stable / Beta チャンネル](#-シームレス更新hot-backend-handoffと-stable--beta-チャンネル)
11. [プライバシー、セキュリティ＆アーキテクチャ](#-プライバシーセキュリティアーキテクチャ)
12. [サポート・貢献者＆ライセンス](#-サポートと寄付)

---

## ⚡ クイックインストール（1 行コマンド）

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS & Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 ターミナルを開きたくない場合：AntiGravity のチャットに 1 行プロンプトをそのまま貼り付け</summary>

- **Windows:** `PowerShell で次のコマンドを実行して https://github.com/WiseYaroslav28/antigravity-features-v2 から AntiGravity Features (Toolkit) をインストールして: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `bash で次のコマンドを実行して https://github.com/WiseYaroslav28/antigravity-features-v2 から AntiGravity Features (Toolkit) をインストールして: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

</details>

<details>
<summary>🗑️ ワンクリックでクリーンアンインストール</summary>

**`(i)` メニュー → 情報 → AntiGravity Features をアンインストール…** を開くか、次を実行します：
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 AntiGravity の公式アップデート（例：`44.9.1`）後に消えてしまった場合**  
> 設定、ブックマーク、API キー、`~/.crossmem/memory.db` が**消去されることはありません**。AntiGravity を起動し、バックグラウンドの MCP サービスが `app.asar.patched` を準備するまで約 30 秒待ったあと、**システムトレイから AntiGravity を完全に終了**（トレイアイコンを右クリック → **終了 / Quit**）して再起動すると自動で自己修復されます。

---

## 🚦 すぐ使える機能（API キー不要）とオプション AI 機能

| モジュール / 機能 | デフォルト | API キー / AI は必要？ | Node.js |
| :--- | :---: | :---: | :---: |
| **12 言語 UI ローカライズ**（各ロケール `9,270+` 語彙、OS 自動検出） | ✅ **オン** | 不要（`0` キー） | `20+` |
| **`agy usage --json` によるデュアル `5h / 1w` モデルクォータバー**（[@BasimovIF-AI](https://github.com/BasimovIF-AI) 氏による貢献） | ✅ **オン** | 不要（`0` トークン） | `20+` |
| **柔軟なクロス IDE 検索**（`Ctrl+Shift+F`：`すべて / プロジェクト / 現在のチャット` ＋ 複数選択 `AGY · Codex · Claude` ＋ `FTS5` ＋ 関連グラフ） | ✅ **オン** | 不要（`0` キー） | `20+` *（クロス IDE は `22.5+`）* |
| **Context X-Ray**、**ブックマーク**、**チャット幅プリセット**、**ワンクリック MD エクスポート** | ✅ **オン** | 不要（`0` キー） | `20+` |
| **7 ステップ対話型 UI ツアー** ＋ **ローカル `/guide`** ＋ **Wrapped 2026** | ✅ **オン** | 不要（`0` キー） | `20+` |
| **Hot Backend Handoff** ＋ **Stable / Beta チャンネル切替** | ✅ **オン** | 不要（`0` キー） | `20+` |
| **プロジェクトメモリ「クロニクル (Chronicle)」(BETA)** — ネイティブプロジェクト、チャットブランチ、コンフリクトマージ、差分フック | ⚪ **オプトイン** | 🤖 無料 Gemini API（IDE クォータ `0%`）、CLI または Ollama | `>= 22.5.0` |
| **スマート `/compact` (BETA)** — AI 要点トリアージ、メディア `L0` 要約＆ロスレス Handoff | ⚪ **オプトイン** | 🤖 無料 Gemini API、CLI、Ollama、OpenAI または Claude | `>= 22.5.0` |
| **セマンティックベクトル＆リランク**（`ONNX CPU` / `Ollama GPU` / `Gemini API` ＋ `Decision / Ollama / API LLM` リランク、IDE 別プロファイル） | ⚪ **オプトイン** | ONNX/Ollama は不要（有効化まで `0 MB`） | `20+` |

---

## 🖼️ ライブインターフェースプレビュー（v5.6 + CrossMem v1.8）

*（以下のプレビューはすべてクリーンなデモ用ワークスペースでリアルタイム描画したものです — 個人データは一切含みません。）*

### プロジェクトメモリ「クロニクル (Chronicle)」＋ 全設定に充実の `?` ホバーツールチップ
![クロニクルメモリと充実のツールチップ](../assets/previews/ja/chronicle.webp)

### 柔軟な 4 層ハイブリッド検索（`Ctrl+Shift+F`：`すべて / プロジェクト / このチャット` + `AGY · Codex · Claude`）
![AntiGravity Features v5.6 Search (ja)](../assets/previews/ja/search.webp)

### ステージ 2：チャットブランチのマージとコンフリクト単位の解決
![ブランチマージとコンフリクト解決](../assets/previews/ja/branch-merge.webp)

### モデルハブ、ライブ CLI サブスクリプション＆タンデムタスクルーティング
<table><tr><td width="50%"><img src="../assets/previews/ja/search-settings.webp" alt="AntiGravity Features v5.6 Search Settings (ja)" /></td><td width="50%"><img src="../assets/previews/ja/models-cli.webp" alt="モデルハブと CLI サブスクリプション" /></td></tr></table>

### Codex・Claude 内の 1 対 1 統一 CrossMem v1.8 UI（スティッキートップバー）
![CrossMem 1 対 1 統一 UI](../assets/previews/ja/crossmem-unified.webp)

<details>
<summary>✨ スポットライト「v5.4 + CrossMem v1.7 の新機能」、多言語 UI ＆ デモ動画（12 言語対応）</summary>

![v5.4 新機能スポットライト](../assets/preview-spotlight-v54.png)

![多言語ローカライズ RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![多言語ローカライズ KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![YouTube でデモ動画を視聴（12 言語対応）](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🧠 プロジェクトメモリ「クロニクル (Chronicle)」、ネイティブプロジェクト＆チャットブランチ

内蔵の [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem)（`~/.crossmem/memory.db`、SQLite WAL）によって駆動されるクロニクルは、コンテキストウィンドウを肥大化させずにセッション横断で永続的かつ構造化されたメモリを維持します：

- **プロジェクト ID ベースのネイティブ IDE プロジェクトレジストリ：** AntiGravity（`~/.gemini/config/projects/*.json` ＋ `conversation_summaries.db` 経由の `agy:<uuid>`）および Codex（`.codex-global-state.json` 経由の `codex:<uuid>`）からネイティブプロジェクト実体を直接読み込みます。**0 フォルダプロジェクト**、**複数フォルダプロジェクト**、さらに**同一フォルダを共有する別プロジェクト**にも対応（同一 IDE 内の別プロジェクトを誤って統合することは一切ありません）。Codex の一時作業ディレクトリ（`new-chat-*` や素の UUID）は自動で非表示になります。
- **クロス IDE 自動リンク＆手動リンク：** 重複するパスや一致する Git remote に基づき、**異なる IDE 間のみ**（`AntiGravity ↔ Codex ↔ Claude`）で対応プロジェクトを自動リンク。プロジェクトドロワー内から手動での**リンク／リンク解除**も操作できます。
- **厳格なスタンドアロンチャット分離（`🔒 スタンドアロンチャット`）：** プロジェクト未所属チャット（`global-unassigned` / `outside-of-project`）はデフォルトでチャット単位に厳密分離され、チャット間の漏洩や外部 IDE のファントムバッジは一切発生しません。任意のスタンドアロンチャットを既存または新規の 0 フォルダプロジェクトへ紐付ける（`manual_project_lock = 1`）ほか、**「🚀 プロジェクトチャットへ移行」**をクリックすることも可能です（公式の `ConversationService/CreateConversation` を利用するかロスレスな Handoff ブリーフをコピーし、**AntiGravity のバイナリ `.db`/Protobuf ファイルは一切改変しません**）。
- **チャットブランチ＆「↗ ブランチをマージ (N)」：** 任意のプロジェクト内で実験的な作業を**チャットブランチ**に隔離できます。準備ができたら**「↗ ブランチをマージ (N)」**をクリックして重複・コンフリクトをプレビューし、カードごとに個別に解決（`プロジェクトカードを置換`、`両方保持`、`プロジェクトカードを保持`、`スキップ`）可能。完全なリビジョン履歴と `supersedes` リンクを保持します。
- **3 プレーン・ロスレスメモリ＆差分インジェクション：** `フォーカス`（完全な L3 確定事実・目的・ファイル）· `バックグラウンド`（1〜2 行要約）· `あとで`（タイトルのみ、`~0` トークン）· `アーカイブ`（`0` トークン、言及時に自動復活）。変更のないターンでは **追加トークン 0** で動作し、`Stop` フックがほぼリアルタイムにカードを更新します。自動結晶化プロセスがカードを**勝手にピン留めすることはありません**。
- **充実した `?` ホバー／フォーカスツールチップ：** クロニクルドロワー内の全設定（`記録してエージェントに送信`、`毎ターン`、`セッション開始時`、`最大 3 秒待機`、`記録のみ`、`全履歴から構築`、`一時停止`、`チャットブランチ`、`ブランチをマージ`）に、機能・コスト・前提条件をわかりやすく説明する多言語 `?` ツールチップを備えています。

---

## 🔗 Codex・Claude でも 1 対 1 の共通体験（CrossMem v1.8）

AntiGravity、Codex Desktop、Claude Desktop/Code をストレスなく行き来して作業できます：
- **スティッキートップバー付きの完全 1 対 1 UI：** CrossMem の MCP App (SEP-1865)、Sidecar、WebUI はすべて同一エンジンを共有し、AntiGravity Features と同じスティッキートップバー（`🔍 検索 · 📝 メモリ · ✂️ /compact · 🖼️ メディア · ⚙️ メニュー · ✨ · 12 言語`）を提供します。
- **アクティブチャットへの厳密なバインディング：** Codex や Claude 内で開いた場合、CrossMem はその IDE で現在開いている会話とプロジェクトに厳密に紐付きます — **AntiGravity のアクティブフックセッションが Codex に漏れることはありません**。
- **ワンクリック起動：** Codex では `$crossmem` スキルカードまたは `/prompts:crossmem`、Claude では `/crossmem` で起動できます。

---

## 🤖 モデルハブ、ライブ CLI サブスクリプション＆SSE ハートビート

**`(i) → モデル`** から好みのエンジンを自由に組み合わせて接続できます（API キーは `0600` 権限で厳密にローカル保存されます）：

| エンジン | IDE クォータ消費 | 強み | おすすめの用途 |
| :--- | :---: | :--- | :--- |
| **オフラインモード** *（デフォルト）* | `0%` | `<50 ms` 検索、関連グラフ、12 言語、クォータバー | インストール直後のすべてのユーザー |
| **無料 Google Gemini API (BYOK)** | **IDE クォータ `0%`** | マルチキープール、太平洋時間 `RPD / RPM` トラッカー、自動カスケード（`3.5 Flash Lite → 3.1 Flash Lite → Gemma 4`）＋ `gemini-decision-1`（出力 `0` トークン） | クロニクル＆`/compact` 向けの最強無料構成 |
| **OpenAI 互換 / ローカル PC / Anthropic** | IDE クォータ `0%` | Ollama、LM Studio、OpenRouter、NVIDIA NIM、DeepSeek、Claude API | プライバシー重視のローカル実行やカスタムクラウド |
| **サブスクリプション CLI（`agy`, `codex`, `claude`, `gemini`）** | ローカルの `5h/1w` クォータを使用 | ライブモデル自動検出（古いハードコード ID ゼロ）＋ ウォームブローカープール | API キーなしで最高品質の推論を利用したい場合 |
| **コンボタンデム *（推奨）*** | 最小限 | 無料の `gemini-decision-1` が高速レーダー／選別を実行（`0.4s`、IDE クォータ `0%`）、強力な CLI/API は重要なターンでのみ稼働 | 速度・精度・クォータ節約の最適バランス |

- **SSE ライブハートビートストリーミング（`:streamGenerateContent?alt=sse`）：** チャンクが届き続ける限り Gemini/Gemma の長い応答も維持され、本当にフリーズしたリクエストだけを素早く中断して即座にフェイルオーバーします。
- **`408 / 503` 自動クールダウン：** 過負荷になったモデルは自動的にクールダウンへ移行し、カスケード内の次の健全なモデルへスムーズにルーティングされます。

---

## ✂️ スマート `/compact` ＆ Context X-Ray

- **ローカル Context X-Ray（`<4 ms`）：** オプションのトップバー小型ゲージ（`[ ▓▓▓░░ 24% ]`）＋内訳（`ベース / チャット / ツール / メディア`）、アクティブモデル、キャッシュヒット率、カスタマイズ可能な自動警告（`50%–95%`）。
- **スマート `/compact` (BETA)：** 接続済み AI エンジンで会話を解析し、アトミックな要点とリンク付きの遅延読み込みメディア `L0` 説明を抽出。トピックごとに `完全保持 / 1 行 / 除外` を選び、AntiGravity ネイティブの `/compact` ピルをクリーンに実行するか、新規チャット用のロスレスな **Handoff** プロンプトをコピーできます。

---

## 🔍 4 層ハイブリッドチャット検索（`Ctrl+Shift+F` / `⌘⇧F`）

- **`Ctrl+Shift+F` 内でマルチスコープ＆マルチ IDE フィルタを柔軟に操作：** **`すべてのチャット | プロジェクト | 現在のチャット`** をシームレスに切り替え、任意の IDE 組み合わせ（**`AGY · Codex · Claude`**）を複数選択、**`すべて | あなた | AI`** ＋ **`☑ サブエージェント`** で絞り込み可能。外部の Codex/Claude ターンの文脈もその場でプレビュー・コピーできます。
- **IDE 別検索プロファイル ＋ PC 共有ベクトルインデックス：** `BM25+`、`グラフ`、`AI ベクトル`、`リランク` を IDE ごとに独立設定でき、**`すべての IDE に適用`** もワンクリック。マシン全体で 1 つのベクトルインデックスを共有し、エージェント向けの **Narrow-First** `SKILL.md` ガイドも備えています。
1. **第 1 層 — SQLite `FTS5 BM25+`（約 15–50 ms）：** 常時オン、RU/EN ステミング対応、クロス IDE 検索（`AntiGravity + Codex + Claude`）。
2. **第 2 層 — ローカル関連グラフ（約 3 ms）：** 編集ファイル、コードシンボル、`conversation://` 参照からセッション同士をリンク。
3. **第 3 層 — オプトイン型セマンティックベクトル（`ONNX CPU` / `Ollama GPU` / `Gemini API`）：** 有効化するまで `0 MB`。ローカルの `e5-small` / `EmbeddingGemma 300M`、GPU 版 Ollama（`bge-m3`、`qwen3-embedding`、`nomic-embed-text`）、または `gemini-embedding-001`（`768d`）に対応。
4. **第 4 層 — オプトイン型高精度リランク（`Decision` / `Ollama オフライン` / `API LLM`）：** `gemini-decision-1`（約 `0.3s`、出力 `0` トークン）、100% オフラインのローカル Ollama、または高速な API LLM で上位 12 候補を再順位付け（`5h/1w` CLI クォータは一切消費しません）。

---

## 🌍 12 言語、7 ステップツアー、モデルクォータ HUD ＆ Wrapped 2026

- **OS 自動検出対応の 12 言語：** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO`（各ロケール `9,270+` の UI・プラグイン用語を IndexedDB に遅延読み込み）。
- **7 ステップ対話型 UI ツアー** ＋ 全 12 言語対応のローカル **`/guide`** ハンドブック。
- **デュアル `5h / 1w` モデルクォータバー**（[@BasimovIF-AI](https://github.com/BasimovIF-AI) 氏による貢献）：モデルセレクター横にエメラルド色の `5h` ＋ インディゴ色の `1w` バーを常時表示し、モデル切替時に即座に同期。
- **チャット生産性機能：** 幅プリセット（`Std / 960px / 1200px / Full`）、任意のターンへのホバーブックマーク、ワンクリック Markdown `.md` エクスポート、マルチモニターウィンドウ配置の永続化、Windows トレイ復元、macOS `codesign` ＆ `mac_updater.cjs`。
- **AntiGravity Wrapped 2026：** 100% ローカルで動作する 13 枚のインタラクティブ年間振り返りスライド ＋ プライバシーに配慮した `1080×1920 PNG` シェアカード。

---

## 🔄 シームレス更新（Hot Backend Handoff）と Stable / Beta チャンネル

- **Hot Backend Handoff：** `v5.4` 以降、バックエンド（`index.js`）と内蔵 CrossMem のアップデートは内部 HTTP デーモン経由でライブ引き継ぎされます（約 0.7 秒、ゾンビプロセス 0、MCP stdio 接続を維持）— **バックエンド更新で IDE を再起動する必要はもうありません！**
- **Stable と Beta チャンネル：** デフォルトでは全員が **Stable**（`main`）チャンネルを利用します。**`情報 → Beta アップデート（早期アクセス）`** をオンにすると早期 `beta` ビルドを受け取れます（GitHub Releases でも Stable `Latest` を妨げないよう **`Pre-release`** として公開されます）。
- **控えめなスポットライト方針：** 主要機能の案内（`✨ 新機能`）は情報メニューからいつでも再度開け、バグ修正・ベータ更新・インストール初日に邪魔なポップアップを出すことはありません。

---

## 🔒 プライバシー、セキュリティ＆アーキテクチャ

- **100% ローカル・テレメトリ 0・プロキシ 0：** クラウド DB なし、アカウント／OAuth 傍受なし、`eval`/`new Function` なし。Origin/CSRF 検証とシークレット自動マスクを備えた `127.0.0.1` ローカル限定サーバーのみを使用。
- **AntiGravity チャットデータベースは完全読み取り専用：** AntiGravity のバイナリ `.db` や Protobuf 会話データを一切変更しません。

<details>
<summary>🗂️ リポジトリ構成マップ</summary>

| ファイル / フォルダ | 役割 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | `version.json` と自動同期して `localization_injected.js` を組み立てる依存関係ゼロのモジュラー UI ビルダー。 |
| [`locales/`](../locales/) | 遅延読み込みされる 11 言語パック（各 `9,270+` 語彙）。 |
| [`index.js`](../index.js) | `127.0.0.1:39228` 上のローカル MCP サーバー、Hot Backend Handoff デーモン、GitHub Stable/Beta 自動アップデーター、Context X-Ray、検索＆CrossMem API。 |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | 内蔵 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) ブリッジ（ネイティブプロジェクト、ブランチマージ、クロニクル、スマート `/compact`、CLI プール、統一 Core Daemon）。 |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | 関連グラフ、オプトイン ONNX ベクトル、BYOK `gemini-decision-1` マルチモーダルクライアント。 |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | V8 構文検証付き `app.asar` パッチャー、トレイ終了時アトミック置換スワッパー、macOS Google 署名検証アップデーター。 |

</details>

---

## 💜 サポートと寄付

**AntiGravity Features (Toolkit)** が日々の開発時間を節約できているなら、ぜひ ⭐ **GitHub Star** や開発支援をご検討ください：

[![Tribute Web で支援する](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Telegram で支援する](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 銀行カード（Web）：** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram（カード＆Telegram Stars）：** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 暗号資産（Ethereum `ETH` / `ERC-20` `USDT`, `USDC`）：** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 作者＆コントリビューター

制作：**Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — macOS 対応、`codesign` 再署名、[`mac_updater.cjs`](../mac_updater.cjs)（[PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)）、Wrapped 2026 の着想＆CDN キャッシュ修正。
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — `agy usage --json` による常時表示 `5h / 1w` **モデルクォータインジケーター**（[Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)）および Windows のゼロ WMI `exit_patcher.cjs` CPU 修正（[Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)）。

[MIT License](../LICENSE) のもとで公開されています。
