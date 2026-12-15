# 🚀 AntiGravity Features (Toolkit) v5.6 — 12 Sprachen, Cross-IDE-Speicher & KI-Suite für Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.8.6-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.12.15-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-plattform--und-ide-unterstützung-ehrlicher-status)
[![Languages](https://img.shields.io/badge/Sprachen-12%20(OS--Auto--Erkennung)-8b5cf6.svg)](#-4-12-sprachen-5h1w-kontingente-chat-lesezeichen--alltags-ux)
[![Hot Backend Handoff](https://img.shields.io/badge/Updates-Hot%20Backend%20Handoff%20(0%20Neustarts)-10b981.svg)](#-nahtlose-updates-hot-backend-handoff--stable--beta-kanäle)
[![Donate Tribute](https://img.shields.io/badge/💜_Unterstützen-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Sprachen)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 README-Sprachen (12):</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_UK.md">Українська</a> ·
  <strong>Deutsch</strong> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_TR.md">Türkçe</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a>
</p>

> **Ein zu 100 % lokales modulares Toolkit für Google AntiGravity 2.0 (Windows, macOS & Linux) mit integriertem CrossMem v1.8.**
> Erhalte sofort (`0` API-Keys) eine `<50 ms` Cross-IDE-Suche, 12-Sprachen-UI-Übersetzung, duale `5h/1w`-Modellkontingentbalken, Kontext-Röntgen und lokale Lesezeichen — und schalte den **KI-Projektspeicher «Chronicle»**, **Chat-Branches & Merge** sowie **interaktives Smart `/compact`** frei, wann immer du einen kostenlosen Gemini-API-Key, lokales Ollama oder eine Abo-CLI verbindest.

---

## 🧭 AntiGravity Features vs. CrossMem — Was solltest du installieren?

- **Nutzt du Google AntiGravity 2.0?** Installiere direkt hier **AntiGravity Features v5.6** — [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) ist **bereits integriert**, und du kannst die CrossMem-Einrichtung für Codex / Claude direkt aus dem `(i)`-Menü starten.
- **Nutzt du nur OpenAI Codex Desktop / CLI, Claude Code / Desktop oder Cursor** (ohne AntiGravity)? Installiere stattdessen das eigenständige [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) — dieselbe `~/.crossmem/memory.db`-Datenbank, dieselbe 1-zu-1-Oberfläche, ganz ohne AntiGravity-Abhängigkeit.

## 🖥️ Plattform- und IDE-Unterstützung (ehrlicher Status)

| Ziel | Status | Details |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **Verifiziert** | Täglich im Live-Einsatz getestet: vollständige AntiGravity-UI, Hot Backend Handoff, Tray-Wiederherstellung, Zero-WMI `exit_patcher` sowie Codex Zero-Patch-Topbar. |
| **macOS** | ✅ **Verifiziert** | Live-verifiziert auf 60+ aktiven Macs (`codesign`-Neusignierung & `mac_updater.cjs` von [@MrRay57](https://github.com/MrRay57)). *(Die CrossMem-Codex-Topbar startet über die CLI `crossmem launch codex`.)* |
| **Linux** | 🧪 **CI-getestet** | Installationsskript & CrossMem-Kern auf `ubuntu-latest` verifiziert *(die Codex-Desktop-App gibt es nur für Win/macOS)*. |
| **Google AntiGravity 2.0** | ✅ **Verifiziert** | Primäre Host-IDE — vollständige native Integration. |
| **OpenAI Codex Desktop & CLI** | ✅ **Verifiziert** | Das integrierte CrossMem v1.8 bietet eine identische 1-zu-1-UI, Zero-Patch-Topbar & gemeinsamen Projektspeicher. |
| **Claude Desktop / Claude Code** | 🧪 **Beta — Community-Tester willkommen!** | JSONL-Parser, MCP & `/crossmem`-Skill sind implementiert und mit Unit-Tests abgedeckt, **aber noch nicht live mit einem kostenpflichtigen Claude-Abo getestet**. Claude-Nutzer: teilt euer Feedback bitte in den [Issues](https://github.com/WiseYaroslav28/antigravity-features-v2/issues)! |

---

## ⚡ Schnellinstallation (1-Zeiler)

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS & Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 Ohne Terminal (1 Chat-Prompt) · 🗑️ Saubere 1-Klick-Deinstallation</summary>

**1-Prompt-Installation direkt im AntiGravity-Chat:**
- **Windows:** `Installiere AntiGravity Features (Toolkit) von https://github.com/WiseYaroslav28/antigravity-features-v2 durch Ausführen in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Installiere AntiGravity Features (Toolkit) von https://github.com/WiseYaroslav28/antigravity-features-v2 durch Ausführen in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**Saubere 1-Klick-Deinstallation:** Öffne **`(i)`-Menü → Info → AntiGravity Features deinstallieren…** oder führe aus:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 Nach einem offiziellen AntiGravity-Update verschwunden?**  
> Deine Einstellungen, Lesezeichen, API-Keys und `~/.crossmem/memory.db` werden **niemals gelöscht**. Öffne AntiGravity, warte ~30 Sekunden, bis der MCP-Dienst `app.asar.patched` bereitgestellt hat, **beende AntiGravity vollständig über das System-Tray** (Rechtsklick auf das Tray-Symbol → **Beenden**) und öffne es erneut — es repariert sich automatisch selbst.

---

## 🔍 1. Flexible 4-Stufen-Cross-IDE-Suche (`Ctrl+Shift+F` / `⌘⇧F`)

**Warum sie besser ist als die Standardsuche:** Statt im Chatverlauf zu scrollen oder zuzusehen, wie dein Agent wertvolle Abo-Turns beim Durchsuchen roher Logs verbraucht, drücke `Ctrl+Shift+F` (`⌘⇧F`), um **jede Konversation in AntiGravity, Codex und Claude in `<50 ms`** zu durchsuchen. Das integrierte **Narrow-First-`SKILL.md`** leitet Agenten außerdem an, gezielt **aktueller Chat → aktuelles Projekt → ausgewählte externe IDEs** zu durchsuchen und so unnötiges Rauschen zu minimieren.

![AntiGravity Features v5.6 Search (de)](../assets/previews/de/search.webp)
*Sofortige `<50 ms`-Suche direkt in AntiGravity mit den Bereichen `Alle / Projekt / Aktueller Chat`, Mehrfachauswahl `AGY · Codex · Claude`, Sprecherfilter (`Du / KI`) und Subagenten-Schalter.*

### Suchstufen gezielt erweitern & kombinieren
- **Standard (`0` Keys, `100%` offline):** **Stufe 1 (`SQLite FTS5 BM25+`)** mit morphologischem Stemming + **Stufe 2 (`Beziehungsgraph`, ~3 ms)**, der Chats verknüpft, die dieselben Dateien, Symbole oder `conversation://`-Links berührt haben.
- **+ Stufe 3 — Semantische KI-Vektoren (`0 MB` bis zur Aktivierung):** Finde Ideen nach Bedeutung & Synonymen über **einen gemeinsamen PC-Index** für alle IDEs:
  - **100 % offline CPU:** `ONNX` (`EmbeddingGemma 2` `180 MB` / `BGE-M3 1024d` `545 MB`)
  - **100 % offline GPU:** `Ollama` (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`, `mxbai-embed-large`)
  - **Cloud-API:** `Gemini API` (`gemini-embedding-001`, 768d)
- **+ Stufe 4 — Präzisions-Rerank:** Sortiere die Top-12-Treffer neu mit **kostenlosem `Gemini Decision` (`~0.3 s`, `0` Ausgabe-Tokens)**, **100 % offline laufendem `Ollama`** oder schnellem **`API LLM`** (verbraucht niemals `5h/1w`-CLI-Kontingente).
- **Steuerung pro IDE & strikte Privatsphäre:** Schalte jede Stufe pro IDE unabhängig ein oder aus (`Auf alle IDEs anwenden` mit 1 Klick) oder deaktiviere externe IDEs jederzeit für klare Einzel-App-Grenzen.

![AntiGravity Features v5.6 Search Settings (de)](../assets/previews/de/search-settings.webp)
*Suchprofile pro IDE, steckbarer Vektorindex (`ONNX CPU / Ollama GPU / Gemini API`), `Decision / Ollama / API`-Reranking und Cross-IDE-Bereichssteuerung.*

---

## 🧠 2. Projektspeicher «Chronicle», native Projekte & Chat-Branches

**Warum das besser ist als jede Sitzung bei Null zu beginnen:** Jeder neue Chat vergisst Architekturregeln, und lange Threads begraben Entscheidungen unter Tool-Logs. Angetrieben vom integrierten [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) pflegt **Chronicle** lebendige Projektkarten auf **3 token-effizienten Ebenen** (`Fokus` vollständige L3-Fakten · `Hintergrund` 1–2 Zeilen · `Später` nur Titel `~0` Tokens · `Archiv` `0` Tokens, automatisch reaktiviert, sobald du ein älteres Thema wieder aufgreifst). Ein Delta-Hook injiziert bei unveränderten Turns **0 zusätzliche Tokens** und aktualisiert Karten nach jeder finalen Antwort, ohne temporäre Aufgaben jemals selbst anzupinnen.

![Chronicle-Speicher & ausführliche Tooltips](../assets/previews/de/chronicle.webp)
*Projektspeicher-Drawer direkt in AntiGravity — native Projektauswahl, Fokus-/Hintergrund-/Später-Ebenen, isolierte Chat-Branches und verständliche `?`-Tooltips für jede Einstellung.*

### Gemacht für Multi-Ordner-Projekte, private Experimente & Cross-IDE-Workflows
- **Native IDE-Projekt-Entitäten (nach Project ID):** Liest echte AntiGravity- (`agy:<uuid>`) und Codex-Projekte (`codex:<uuid>`) — unterstützt **0-Ordner-**, **Multi-Ordner-** und **mehrere getrennte Projekte im selben Ordner** ohne Kollisionen.
- **Strikte Isolation eigenständiger Chats (`🔒 Eigenständiger Chat`):** Projektlose Chats bleiben pro Chat isoliert — ohne Datenlecks. Binde jeden eigenständigen Chat an ein Projekt (`manual_project_lock = 1`) oder klicke auf **«🚀 In Projekt-Chat migrieren»** (nutzt das offizielle `CreateConversation` / verlustfreies Handoff — verändert niemals AntiGravitys binäre `.db`/Protobuf-Dateien).
- **Chat-Branches & «↗ Branch mergen (N)»:** Teste riskante Hypothesen in einem privaten **Chat-Branch**, ohne den gemeinsamen Projektspeicher anzutasten. Wenn du bereit bist, klicke auf **«↗ Branch mergen»**, um Überschneidungen zu prüfen und jede Karte einzeln aufzulösen (`Projektkarte ersetzen`, `Beide behalten`, `Projektkarte behalten`, `Überspringen`) inklusive vollständiger Revisionshistorie.

![Branch-Merge & Konfliktlösung](../assets/previews/de/branch-merge.webp)
*Konfliktprüfung für Chat-Branches — vergleiche jede geänderte Karte Seite an Seite und wähle vor dem Merge zwischen Ersetzen, Beide behalten, Projekt behalten oder Überspringen.*

- **Identische 1-zu-1-UI in Codex & Claude:** Öffne exakt dieselbe Oberfläche für Projektspeicher, Suche und `/compact` in Codex Desktop oder Claude Code — strikt an den aktiven Chat der jeweiligen IDE gebunden (keine Cross-IDE-Lecks).

![Einheitliche CrossMem 1-zu-1-UI](../assets/previews/de/crossmem-unified.webp)
*Identische 1-zu-1 CrossMem v1.8-Oberfläche mit fixierter Topbar nativ in OpenAI Codex Desktop.*

### So betreibst du Chronicle (wähle dein Modell)
- **Kostenlos & `0%` IDE-Kontingent:** Kostenloser Google-Gemini-API-Key-Pool (`gemini-decision-1`-Radar + SSE-Live-Heartbeat-Streaming + `408/503`-Cooldown).
- **100 % Offline-Privatsphäre:** Lokales **`Ollama` / `LM Studio`** — kein einziges Byte verlässt deinen Rechner.
- **Null API-Keys:** **Abo-CLI (`agy`, `codex`, `claude`, `gemini`)** mit automatischer Live-Modellerkennung.
- **Kombo-Tandem *(Empfohlen)*:** Kostenloses `gemini-decision-1` filtert Rauschen in `~0.4 s` (`0%` IDE-Kontingent), während dein stärkstes CLI-/API-Modell nur bei wichtigen Architektur-Turns einspringt.

---

## ✂️ 3. Smart `/compact` & Kontext-Röntgen (`<4 ms`)

**Warum es das Standard-`/compact` schlägt:** Das eingebaute Auto-Compact fasst deinen Dialog stillschweigend im Hintergrund zusammen — und verliert dabei oft genau die Vorgabe oder das Bug-Detail, das du noch brauchst.
- **Live-Kontext-Röntgen (`<4 ms`):** Kompakte Anzeige in der Topbar (`[ ▓▓▓░░ 24% ]`) + Aufschlüsselung (`Basis / Chat / Tools / Medien`), aktives Modell, Cache-Trefferquote und anpassbare Warnschwelle (`50%–95%`).
- **Interaktives Smart `/compact`:** Extrahiert atomare Thesen **+ Lazy-Medienbeschreibungen `L0`** (Screenshots, PDFs, Audio), sodass du pro Thema **`Voll behalten / 1 Zeile / Verwerfen`** mit Live-Ersparnisvorschau (`75–89%`) wählst, und löst anschließend sauber AntiGravitys natives `/compact` aus — oder kopiert ein verlustfreies **Handoff**-Briefing für einen neuen Chat.
- **Steckbares KI-Backend:** Läuft über deinen kostenlosen Gemini-API-Key (`0%` IDE-Kontingent), 100 % offline mit Ollama, OpenAI-/Anthropic-API oder Abo-CLI.

---

## 🌍 4. 12 Sprachen, `5h/1w`-Kontingente, Chat-Lesezeichen & Alltags-UX

- **Native IDE-Übersetzung in 12 Sprachen (`0` Keys):** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`9.270+` UI- & Plugin-Begriffe pro Sprache, OS-Auto-Erkennung, Lazy-Loading in IndexedDB).
- **Stets sichtbare `5h / 1w`-Modellkontingentbalken** (von [@BasimovIF-AI](https://github.com/BasimovIF-AI)): Smaragdgrüne (`5h`) + indigofarbene (`1w`) Live-Balken via `agy usage --json` direkt neben der Modellauswahl — sofortige Synchronisierung beim Modellwechsel.
- **[@Vldmrkh](https://github.com/Vldmrkh)** — Claude-Code-`Stop`-Hook-Fix ([crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)) & inkrementeller **Kiro-IDE**-Parser ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)).
- **Community-Diagnosen & Ideen:** **[@DiMaSta16](https://github.com/DiMaSta16)** (Remote-SSH `remoteWindowSecurity.js`-Analyse, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)), **[@Soodoqie](https://github.com/Soodoqie)** ([Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)), **[@kuko21061-prog](https://github.com/kuko21061-prog)** ([Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)) & **Nilesh Sharma** (`maxChars`).
- **Lokale Chat-Lesezeichen (`🔖`):** Pinne jede Nachricht mit einer Inline-Beschriftung direkt neben deinem Cursor an, um mit 1 Klick zu wichtigen Entscheidungen zurückzuspringen (strikt pro Chat, ohne Ballast).
- **Komfort für den Alltag:** Chatbreite-Presets (`Std / 960px / 1200px / Full`), 1-Klick-Markdown-`.md`-Export, **interaktive 7-Schritte-UI-Tour** + lokales `/guide` in 12 Sprachen, **AntiGravity Wrapped 2026** (13 lokale Story-Slides + datenschutzfreundliche PNG-Karte), Multi-Monitor-Fenstergeometrie, Windows-Tray-Wiederherstellung sowie macOS-`codesign` & `mac_updater.cjs`.

<details>
<summary>✨ Galerie: «Neuigkeiten»-Spotlight, 12-Sprachen-Vorschauen & YouTube-Walkthrough</summary>

![Neuigkeiten Spotlight v5.4](../assets/preview-spotlight-v54.png)

![Mehrsprachige Lokalisierung RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Mehrsprachige Lokalisierung KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Walkthrough auf YouTube ansehen (12 Sprachen)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🤖 Modelle-Hub & 4 sofort nutzbare Engine-Presets

Öffne **`(i) → Modelle`**, um Engines frei zu kombinieren (alle API-Keys bleiben lokal mit `0600`-Rechten; Gemini/Gemma nutzen `:streamGenerateContent?alt=sse` Live-Heartbeat-Streaming mit automatischem `408/503`-Cooldown):

![Modelle & CLI-Abos](../assets/previews/de/models-cli.webp)
*Modelle-Hub mit kostenlosem Gemini-API-Pool, 100 % offline laufendem Ollama, automatischer Live-Erkennung von CLI-Abos und Tandem-Aufgabenrouting.*

| Preset | Was du verbindest | Genutztes IDE-Kontingent | Was du erhältst |
| :--- | :--- | :---: | :--- |
| **1. Zero-Key Offline** *(Standard)* | Nichts | `0%` | 12-Sprachen-UI, `5h/1w`-Kontingentbalken, `<50 ms` FTS5- + Graph-Suche, ONNX-Vektoren (Opt-in), Kontext-Röntgen, Lesezeichen, Wrapped 2026. |
| **2. Kostenlose Cloud (`0%` IDE-Kontingent)** | Kostenlose(r) Google-Gemini-API-Key(s) | **`0%`** | Alles oben + Chronicle-Projektspeicher, Smart `/compact`, `~0.3 s` Decision-Rerank, SSE-Live-Heartbeat & Multi-Key-Pool. |
| **3. 100 % privater lokaler PC** | Lokales `Ollama` / `LM Studio` | `0%` | Voller KI-Speicher, semantische GPU-Vektoren (`bge-m3`/`qwen3-embedding`), Offline-Rerank & Smart `/compact` — **0 Bytes verlassen deinen Rechner**. |
| **4. Kombo-Tandem *(Empfohlen)*** | Kostenloses `Gemini Decision` + Abo-CLI oder API | Minimal | Kostenloses `0.4 s`-Radar übernimmt Filterung & Reranking; dein stärkstes CLI-/API-Modell läuft nur bei wichtigen Turns. |

---

## 🔄 Nahtlose Updates (Hot Backend Handoff) & Stable / Beta-Kanäle

- **Hot Backend Handoff (kein Neustart):** Updates für das Backend (`index.js`) und das integrierte CrossMem werden live über den lokalen HTTP-Daemon übergeben (`~0.7 s`, keine Zombie-Prozesse, MCP stdio bleibt verbunden) — **für Backend-Updates ist kein IDE-Neustart nötig**.
- **Stable- vs. Beta-Kanäle:** Standardmäßig bleiben alle auf **Stable** (`main`). Aktiviere **`Info → Beta-Updates (Vorabzugang)`**, um `beta`-Vorabversionen zu erhalten (auf GitHub Releases ebenfalls als `Pre-release` markiert).
- **Ruhige Spotlight-Richtlinie:** **`✨ Neuigkeiten`** lässt sich jederzeit erneut über das Info-Menü öffnen und stört niemals bei Bugfixes, Betas oder am Tag der Erstinstallation.

---

## 🔒 Datenschutz, Sicherheit & Architektur

- **100 % lokal, keine Telemetrie, keine Proxys:** Keine Cloud-Datenbank, kein Abfangen von OAuth/Konten, kein `eval`/`new Function`, reine Localhost-Server auf `127.0.0.1` mit Origin-/CSRF-Prüfungen und automatischer Geheimnis-Schwärzung.
- **Nur Lesezugriff auf AntiGravity-Chatdatenbanken:** Verändert niemals AntiGravitys binäre `.db`- oder Protobuf-Konversationsdateien. Siehe [`SECURITY.md`](../SECURITY.md) für die vertrauliche Meldung von Sicherheitslücken.

<details>
<summary>🗂️ Repository-Übersicht</summary>

| Datei / Ordner | Zweck |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Abhängigkeitsfreier modularer UI-Builder (`version.json`-synchronisiert), der `localization_injected.js` erstellt. |
| [`locales/`](../locales/) | 11 per Lazy-Loading nachgeladene Sprachpakete (`9.270+` Begriffe je Paket). |
| [`index.js`](../index.js) | Lokaler MCP-Server, Hot-Backend-Handoff-Daemon, Stable/Beta-Auto-Updater, Kontext-Röntgen, Suche & CrossMem-APIs auf `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Bridge zum integrierten [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) (native Projekte, Branch-Merge, Chronicle, Smart `/compact`, CLI-Pool, einheitlicher Core Daemon). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | Beziehungsgraph, optionale ONNX-Vektoren und multimodaler BYOK-Client `gemini-decision-1`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | Sicherer V8-validierter `app.asar`-Patcher, Zero-WMI-Swapper beim Tray-Beenden und macOS-Updater mit Google-Signaturprüfung. |

</details>

---

## 💜 Unterstützen & Spenden

Wenn dir **AntiGravity Features (Toolkit)** jeden Tag Zeit spart, hinterlasse gerne einen ⭐ **GitHub Star** oder unterstütze die Weiterentwicklung:

[![Über Tribute Web spenden](https://img.shields.io/badge/💳_Bankkarten_(Global_%26_GUS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Über Telegram spenden](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Karten-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 Bankkarten (Web):** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram (Karten & Telegram Stars):** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 Krypto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Autor & Mitwirkende

Erstellt von **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — macOS-Unterstützung, `codesign`-Neusignierung, [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), Idee zu Wrapped 2026 & CDN-Cache-Fix.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — Stets sichtbarer `5h / 1w`-**Modellkontingent-Indikator** via `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) & Windows-Zero-WMI-CPU-Fix für `exit_patcher.cjs` ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

Lizenziert unter der [MIT License](../LICENSE).
