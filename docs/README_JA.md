# 🚀 AntiGravity Features (Toolkit) v5.6 — Google AntiGravity 2.0 向け多言語・クロス IDE メモリ＆AI スイート

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.8.6-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.12.15-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-プラットフォームと-ide-のサポート正直な対応状況)
[![Languages](https://img.shields.io/badge/言語-12%20言語%20(OS%20自動検出)-8b5cf6.svg)](#-4-12-言語5h1w-クォータチャットブックマーク日常-ux)
[![Hot Backend Handoff](https://img.shields.io/badge/更新-Hot%20Backend%20Handoff%20(再起動不要)-10b981.svg)](#-シームレス更新hot-backend-handoffと-stable--beta-チャンネル)
[![Donate Tribute](https://img.shields.io/badge/💜_支援する-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-デモ動画%20(12%20言語)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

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

> **CrossMem v1.8 を同梱した、Google AntiGravity 2.0（Windows / macOS / Linux）向けの 100% ローカル動作モジュラーツールキット。**
> API キー `0` 個のままインストール直後から `<50 ms` のクロス IDE 検索、12 言語 UI 翻訳、デュアル `5h/1w` モデルクォータバー、Context X-Ray、ローカルブックマークがすべて使えます。さらに無料の Gemini API キー、ローカル Ollama、またはサブスクリプション CLI を接続すれば、**AI プロジェクトメモリ「クロニクル (Chronicle)」**、**チャットブランチ＆マージ**、**対話型スマート `/compact`** をいつでも追加できます。

---

## 🧭 AntiGravity Features と CrossMem — どちらを入れるべき？

- **Google AntiGravity 2.0 を使っていますか？** こちらの **AntiGravity Features v5.6** をインストールしてください — [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) は**すでに同梱**されており、`(i)` メニューから直接 Codex / Claude 向けの CrossMem セットアップも起動できます。
- **OpenAI Codex Desktop / CLI、Claude Code / Desktop、または Cursor のみを使用**（AntiGravity なし）していますか？ スタンドアロン版の [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) をインストールしてください — 同じ `~/.crossmem/memory.db` 頭脳と 1 対 1 の共通 UI を AntiGravity 非依存で利用できます。

## 🖥️ プラットフォームと IDE のサポート（正直な対応状況）

| 対象 | ステータス | 詳細 |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **実機検証済み** | 毎日実環境で検証：AntiGravity フル UI、Hot Backend Handoff、トレイ復元、ゼロ WMI `exit_patcher`、Codex Zero-Patch トップバーに対応。 |
| **macOS** | ✅ **実機検証済み** | 60 台以上のアクティブな Mac で実機検証済み（`codesign` 再署名と `mac_updater.cjs` は [@MrRay57](https://github.com/MrRay57) 氏による提供）。*（Codex 用 CrossMem トップバーは `crossmem launch codex` CLI から起動します。）* |
| **Linux** | 🧪 **CI テスト済み** | インストールスクリプトと CrossMem コアを `ubuntu-latest` で検証済み*（Codex デスクトップアプリは Win/macOS のみ）*。 |
| **Google AntiGravity 2.0** | ✅ **実機検証済み** | メインのホスト IDE — 完全ネイティブ統合。 |
| **OpenAI Codex Desktop & CLI** | ✅ **実機検証済み** | 同梱の CrossMem v1.8 により、1 対 1 の同一 UI、Zero-Patch トップバー、共有プロジェクトメモリを提供。 |
| **Claude Desktop / Claude Code** | 🧪 **ベータ — テスター募集中！** | JSONL パーサー、MCP、`/crossmem` スキルは実装およびユニットテスト済みですが、**有料の Claude サブスクリプションでの実機検証はまだ行われていません**。Claude ユーザーの方はぜひ [Issues](https://github.com/WiseYaroslav28/antigravity-features-v2/issues) でフィードバックをお寄せください！ |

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
<summary>🤖 ターミナル不要（チャット 1 プロンプト） · 🗑️ 1 クリックでクリーンアンインストール</summary>

**AntiGravity チャット内で 1 プロンプト実行してインストール：**
- **Windows:** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**1 クリックでクリーンアンインストール：** **`(i)` メニュー → 情報 → AntiGravity Features をアンインストール…** を開くか、以下を実行します：
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 AntiGravity の公式アップデート後に表示されなくなりましたか？**  
> 設定、ブックマーク、API キー、`~/.crossmem/memory.db` が**消去されることは一切ありません**。AntiGravity を開き、MCP サービスが `app.asar.patched` を準備するまで約 30 秒待ってから、**システムトレイから AntiGravity を完全に終了**（トレイアイコンを右クリック → **Quit**）して再起動すると、自動的に自己修復されます。

---

## 🔍 1. 柔軟な 4 層クロス IDE 検索（`Ctrl+Shift+F` / `⌘⇧F`）

**標準検索より優れている理由：** 履歴を延々と遡ったり、エージェントが生ログを `grep` してサブスクリプション枠を浪費するのを待つ必要はありません。`Ctrl+Shift+F`（`⌘⇧F`）を押すだけで、**AntiGravity・Codex・Claude を横断した全会話を `<50 ms` で検索**できます。同梱の **Narrow-First `SKILL.md`** により、エージェントも **現在のチャット → 現在のプロジェクト → 選択した外部 IDE** の順に絞り込んで検索するよう訓練され、ノイズを大幅に削減します。

![AntiGravity Features v5.6 検索 (ja)](../assets/previews/ja/search.webp)
*AntiGravity 内で動作する `<50 ms` 高速検索 — `すべて / プロジェクト / このチャット` の範囲指定、`AGY · Codex · Claude` 複数選択、発言者フィルター（`自分 / AI`）、サブエージェント切替に対応。*

### 検索レイヤーの強化と組み合わせ方
- **デフォルト（キー `0` 個、`100%` オフライン）：** 形態素ステミングを備えた **第 1 層（`SQLite FTS5 BM25+`）** ＋ 同じファイル・シンボル・`conversation://` リンクに触れたチャット同士を結びつける **第 2 層（`リレーショングラフ`、約 3 ms）**。
- **+ 第 3 層 — セマンティック AI ベクトル（有効化するまで `0 MB`）：** すべての IDE で**1 つの共通 PC インデックス**を使い、意味や類義語からアイデアを発見：
  - **100% オフライン CPU：** `ONNX`（`EmbeddingGemma 2` `180 MB` / `BGE-M3 1024d` `545 MB`）
  - **100% オフライン GPU：** `Ollama`（`bge-m3`、`qwen3-embedding`、`nomic-embed-text`、`mxbai-embed-large`）
  - **クラウド API：** `Gemini API`（`gemini-embedding-001`、768 次元）
- **+ 第 4 層 — 高精度リランク（Precision Rerank）：** 上位 12 件を**無料の `Gemini Decision`（`~0.3 秒`、出力トークン `0`）**、**100% オフライン `Ollama`**、または高速な **`API LLM`** で再ランク付け（`5h/1w` CLI クォータは一切消費しません）。
- **IDE ごとの制御と厳格なプライバシー：** IDE ごとに各層を個別にオン/オフ（1 クリックで `全 IDE に適用` も可能）。厳密に単一アプリ内だけに限定したいときは外部 IDE をいつでも無効化できます。

![AntiGravity Features v5.6 検索設定 (ja)](../assets/previews/ja/search-settings.webp)
*IDE 別検索プロファイル、切替可能な `ONNX CPU / Ollama GPU / Gemini API` ベクトルインデックス、`Decision / Ollama / API` リランク、クロス IDE 範囲制御。*

---

## 🧠 2. プロジェクトメモリ「クロニクル (Chronicle)」、ネイティブプロジェクト＆チャットブランチ

**毎回ゼロから始めるより優れている理由：** 新しいチャットを開くたびにアーキテクチャ方針は忘れ去られ、長いスレッドではツールログの下に重要な決定が埋もれてしまいます。同梱の [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) を基盤とする **クロニクル (Chronicle)** は、**トークン効率の高い 3 層構造**で生きたプロジェクトカードを管理します（`フォーカス` 完全な L3 ファクト · `バックグラウンド` 1〜2 行要約 · `あとで` タイトルのみ `~0` トークン · `アーカイブ` `0` トークン、過去の話題に再び触れた瞬間に自動復活）。デルタフックは変更のないターンでは **追加トークン 0** に抑え、各最終応答の後にカードを更新します。一時的な作業を勝手に常駐固定することもありません。

![クロニクルメモリと詳しいツールチップ](../assets/previews/ja/chronicle.webp)
*AntiGravity 内のプロジェクトメモリドロワー — ネイティブプロジェクト選択、フォーカス／バックグラウンド／あとで層、独立したチャットブランチ、すべての設定に分かりやすい `?` ツールチップを搭載。*

### マルチフォルダプロジェクト、プライベート実験、クロス IDE フローのために設計
- **ネイティブ IDE プロジェクトエンティティ（Project ID 基準）：** AntiGravity（`agy:<uuid>`）および Codex（`codex:<uuid>`）の実際のプロジェクトを直接認識 — **0 フォルダ**、**複数フォルダ**、さらに**同じフォルダを共有する複数の独立プロジェクト**を衝突なくサポートします。
- **厳格なスタンドアロン隔離（`🔒 スタンドアロンチャット`）：** プロジェクト未所属のチャットは完全にチャット単位で隔離され、情報漏れゼロ。任意のスタンドアロンチャットをプロジェクトへ紐付け（`manual_project_lock = 1`）、あるいは **「🚀 プロジェクトチャットへ移行」** をクリックできます（公式 `CreateConversation` / ロスレス Handoff を使用し、AntiGravity のバイナリ `.db`/Protobuf ファイルは一切改変しません）。
- **チャットブランチ＆「↗ ブランチをマージ (N)」：** 共有プロジェクトメモリを汚さずに、プライベートな **チャットブランチ** でリスクのある仮説を検証できます。準備ができたら **「↗ ブランチをマージ」** を押し、重複箇所を確認しながらカードごとに個別解決（`プロジェクトカードを置換`、`両方保持`、`プロジェクトカードを保持`、`スキップ`）でき、変更履歴も完全に残ります。

![ブランチマージとコンフリクト解決](../assets/previews/ja/branch-merge.webp)
*チャットブランチのコンフリクト確認 — 変更されたカードを 1 枚ずつ並べて比較し、マージ前に置換・両方保持・プロジェクト版保持・スキップを選択可能。*

- **Codex・Claude でも 1 対 1 の同一 UI：** Codex Desktop や Claude Code 内でもまったく同じプロジェクトメモリ、検索、`/compact` インターフェースを開けます — 各 IDE のアクティブチャットに厳密に紐付くため、IDE 間の誤混入はありません。

![CrossMem 1 対 1 統一 UI](../assets/previews/ja/crossmem-unified.webp)
*OpenAI Codex Desktop 内でネイティブ動作する、固定トップバーの 1 対 1 CrossMem v1.8 UI。*

### クロニクルの駆動方式（好みに合わせて選択）
- **無料＆IDE クォータ `0%`：** 無料の Google Gemini API キープール（`gemini-decision-1` レーダー ＋ SSE ライブハートビートストリーミング ＋ `408/503` 自動クールダウン）。
- **100% オフラインプライバシー：** ローカル **`Ollama` / `LM Studio`** — データは 1 バイトも外部に出ません。
- **API キー不要：** **サブスクリプション CLI（`agy`、`codex`、`claude`、`gemini`）**（利用可能なモデルをリアルタイム自動検出）。
- **コンボタンデム *(おすすめ)*：** 無料の `gemini-decision-1` が `~0.4 秒` でノイズを除外し（IDE クォータ `0%`）、最強の CLI/API モデルは重要な設計判断のターンだけで稼働します。

---

## ✂️ 3. スマート `/compact` ＆ Context X-Ray（`<4 ms`）

**標準 `/compact` より優れている理由：** 組み込みの自動圧縮はブラックボックスのまま会話を要約してしまい、本当に残したかった制約条件やバグの詳細まで削ってしまうことがあります。
- **ライブ Context X-Ray（`<4 ms`）：** コンパクトなトップバーゲージ（`[ ▓▓▓░░ 24% ]`）＋ 内訳（`ベース / チャット / ツール / メディア`）、使用中モデル、キャッシュヒット率、カスタマイズ可能な警告しきい値（`50%–95%`）。
- **対話型スマート `/compact`：** 最小単位の論点 **＋ 遅延読み込みメディアの `L0` 説明**（スクリーンショット、PDF、音声）を抽出し、トピックごとに **`全文保持 / 1 行要約 / 除外`** をリアルタイムの削減率プレビュー（`75–89%`）付きで選択。そのまま AntiGravity 標準の `/compact` をクリーンに実行するか、新しいチャット向けにロスレス **Handoff** ブリーフをコピーできます。
- **差し替え可能な AI バックエンド：** 無料 Gemini API キー（IDE クォータ `0%`）、100% オフライン Ollama、OpenAI/Anthropic API、サブスクリプション CLI のいずれでも動作します。

---

## 🌍 4. 12 言語、`5h/1w` クォータ、チャットブックマーク＆日常 UX

- **12 言語ネイティブ IDE 翻訳（キー `0` 個）：** `EN`、`RU`、`UK`、`DE`、`ES`、`FR`、`PT-BR`、`TR`、`ZH-CN`、`ZH-TW`、`JA`、`KO`（各言語 `9,270+` の UI＆プラグイン用語、OS 自動検出、IndexedDB への遅延読み込み）。
- **常時表示の `5h / 1w` モデルクォータバー**（[@BasimovIF-AI](https://github.com/BasimovIF-AI) 氏による提供）：`agy usage --json` によるライブのエメラルド（`5h`）＋ インディゴ（`1w`）クォータバーをモデル選択のすぐ横に常時表示し、モデル切替時に即座に同期。
- **[@Vldmrkh](https://github.com/Vldmrkh)** — Claude Code `Stop` フック修正（[crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)）および **Kiro IDE** パーサー（[crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)）。
- **コミュニティの診断とアイデア：** **[@DiMaSta16](https://github.com/DiMaSta16)**（Remote-SSH `remoteWindowSecurity.js` 解析、[Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)）、**[@Soodoqie](https://github.com/Soodoqie)**（[Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)）、**[@kuko21061-prog](https://github.com/kuko21061-prog)**（[Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)）、**Nilesh Sharma**（`maxChars`）。
- **ローカルチャットブックマーク（`🔖`）：** カーソル横から任意のメッセージにインラインラベル付きでピン留めし、重要な意思決定へ 1 クリックでジャンプ（チャット単位で完全独立、画面を散らかしません）。
- **日常の使い勝手：** チャット幅プリセット（`Std / 960px / 1200px / Full`）、1 クリック Markdown `.md` エクスポート、**7 ステップ対話型 UI ツアー** ＋ 12 言語ローカル `/guide`、**AntiGravity Wrapped 2026**（13 枚のローカルストーリースライド ＋ プライバシー配慮 PNG カード）、マルチモニターのウィンドウ配置記憶、Windows トレイ復元、macOS `codesign` ＆ `mac_updater.cjs`。

<details>
<summary>✨ ギャラリー：「新機能」Spotlight、12 言語プレビュー＆YouTube ウォークスルー</summary>

![「新機能」Spotlight v5.4](../assets/preview-spotlight-v54.png)

![多言語ローカライズ RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![多言語ローカライズ KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![YouTube でウォークスルーを見る（12 言語）](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🤖 モデルハブ＆すぐ使える 4 つのエンジンプリセット

**`(i) → モデル`** を開いてエンジンを自由に組み合わせられます（すべての API キーは `0600` パーミッションでローカル保管；Gemini/Gemma は `:streamGenerateContent?alt=sse` によるライブハートビートストリーミングと `408/503` 自動クールダウンに対応）：

![モデルハブと CLI サブスクリプション](../assets/previews/ja/models-cli.webp)
*無料 Gemini API プール、100% オフライン Ollama、ライブサブスクリプション CLI 検出、タンデムタスクルーティングを備えたモデルハブ。*

| プリセット | 接続するもの | IDE クォータ消費 | 使える機能 |
| :--- | :--- | :---: | :--- |
| **1. ゼロキー・オフライン** *（デフォルト）* | なし | `0%` | 12 言語 UI、`5h/1w` クォータバー、`<50 ms` FTS5 ＋ グラフ検索、ONNX ベクトル（任意）、Context X-Ray、ブックマーク、Wrapped 2026。 |
| **2. 無料クラウド（IDE クォータ `0%`）** | 無料 Google Gemini API キー | **`0%`** | 上記すべて ＋ クロニクルプロジェクトメモリ、スマート `/compact`、`~0.3 秒` Decision リランク、SSE ライブハートビート＆複数キープール。 |
| **3. 100% プライベート・ローカル PC** | ローカル `Ollama` / `LM Studio` | `0%` | フル AI メモリ、GPU セマンティックベクトル（`bge-m3`/`qwen3-embedding`）、オフラインリランク＆スマート `/compact` — **外部送信 0 バイト**。 |
| **4. コンボタンデム *（おすすめ）*** | 無料 `Gemini Decision` ＋ サブスクリプション CLI または API | 最小限 | 無料の `0.4 秒` レーダーがフィルタとリランクを担当し、最強の CLI/API モデルは重要なターンだけで起動。 |

---

## 🔄 シームレス更新（Hot Backend Handoff）と Stable / Beta チャンネル

- **Hot Backend Handoff（再起動不要）：** バックエンド（`index.js`）および同梱 CrossMem の更新はローカル HTTP デーモン経由でライブ引き継ぎ（`~0.7 秒`、ゾンビプロセスなし、MCP stdio 接続を維持）— バックエンド更新に **IDE の再起動は不要** です。
- **Stable と Beta チャンネル：** デフォルトでは全員が **Stable**（`main`）を使用します。**`情報 → Beta アップデート（早期アクセス）`** をオンにすると、`beta` プレリリース（GitHub Releases でも `Pre-release` マーク付き）を受け取れます。
- **控えめな Spotlight ポリシー：** **`✨ 新機能`** はいつでも「情報」メニューから開き直せますが、バグ修正・ベータ版・導入初日にはポップアップで邪魔をしません。

---

## 🔒 プライバシー、セキュリティ＆アーキテクチャ

- **100% ローカル、テレメトリなし、プロキシなし：** クラウド DB なし、OAuth・アカウントの傍受なし、`eval`/`new Function` なし。Origin/CSRF チェックとシークレット自動マスクを備えた `127.0.0.1` ローカル専用サーバーのみを使用します。
- **AntiGravity チャットデータベースは読み取り専用：** AntiGravity のバイナリ `.db` や Protobuf 会話ファイルは一切変更しません。非公開の脆弱性報告手順は [`SECURITY.md`](../SECURITY.md) をご覧ください。

<details>
<summary>🗂️ リポジトリ構成マップ</summary>

| ファイル / フォルダ | 役割 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | `localization_injected.js` を組み立てる依存ゼロのモジュラー UI ビルダー（`version.json` 同期）。 |
| [`locales/`](../locales/) | 11 言語の遅延読み込みロケールパック（各 `9,270+` 用語）。 |
| [`index.js`](../index.js) | ローカル MCP サーバー、Hot Backend Handoff デーモン、Stable/Beta 自動アップデーター、Context X-Ray、検索＆CrossMem API（`127.0.0.1:39228`）。 |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | 同梱 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) ブリッジ（ネイティブプロジェクト、ブランチマージ、クロニクル、スマート `/compact`、CLI プール、統一 Core Daemon）。 |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | リレーショングラフ、任意 ONNX ベクトル、BYOK `gemini-decision-1` マルチモーダルクライアント。 |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | V8 検証済みの安全な `app.asar` パッチャー、ゼロ WMI トレイ終了スワッパー、Google 署名検証付き macOS アップデーター。 |

</details>

---

## 💜 サポート＆寄付

**AntiGravity Features (Toolkit)** が日々の開発時間を節約できているなら、ぜひ ⭐ **GitHub Star** や開発支援をお願いします：

[![Tribute Web で支援](https://img.shields.io/badge/💳_クレジットカード_(グローバル対応)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Telegram で支援](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_カード-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 銀行カード（Web）：** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram（カード＆Telegram Stars）：** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 暗号資産（Ethereum `ETH` / `ERC-20` `USDT`, `USDC`）：** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 作者＆コントリビューター

制作：**Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — macOS 対応、`codesign` 再署名、[`mac_updater.cjs`](../mac_updater.cjs)（[PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)）、Wrapped 2026 の着想＆CDN キャッシュ修正。
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — `agy usage --json` を用いた常時表示 `5h / 1w` **モデルクォータインジケーター**（[Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)）および Windows ゼロ WMI `exit_patcher.cjs` CPU 修正（[Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)）。

[MIT License](../LICENSE) のもとで公開されています。
