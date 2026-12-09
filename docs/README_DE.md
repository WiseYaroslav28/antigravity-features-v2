# 🚀 AntiGravity Features (Toolkit) v5.0.1 — Mehrsprachige UI-, Speicher- & KI-Suite für Google AntiGravity 2.0

![AntiGravity Features (Toolkit) v5.0.1](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.0.1-blue.svg)](../version.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Target](https://img.shields.io/badge/Google%20AntiGravity-2.0%2B-orange.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#1--12-sprachen-mit-automatischer-os-erkennung--lazy-loading)
[![Zero CDP](https://img.shields.io/badge/Hot--Reload-Zero%20CDP%20Required-10b981.svg)](../index.js)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 README-Sprachen:</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a> ·
  <strong>Deutsch</strong> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_TR.md">Türkçe</a>
</p>

> **Ein schlankes, leichtgewichtiges, zu 100 % lokales modulares UI-, Cross-IDE-Speicher- & KI-Toolkit für Google AntiGravity 2.0 (Windows, macOS & Linux):**
> **Modulare Architektur + integriertes [CrossMem v1.0.1](https://github.com/WiseYaroslav28/crossmem)** (**Projektgedächtnis / Chronik** mit Modi **Gesamtes Projekt / Dieser Chat** & Codex/Claude-Quellen + **Smart `/compact`** mit Medienerkennung), **4-stufige hybride Chat-Suche** (`Ctrl+Shift+F`), **einheitlicher 3-Standard-Model-Hub** (Google Gemini mit `RPD|RPM`, OpenAI-kompatibel / Ollama / NVIDIA NIM, Anthropic Claude), **duale `5h/1w`-Kontingentbalken** (von [@BasimovIF-AI](https://github.com/BasimovIF-AI)), **12 Oberflächensprachen mit automatischer OS-Erkennung (9.270+ Begriffe pro Locale)**, **Wrapped 2026**, lokales **`/guide`-Handbuch**, **Context X-Ray**, **Chat-Lesezeichen**, **1-Klick-Markdown-Export** sowie **Live-Auto-Updates ohne CDP**.

---

## 🎬 Vollständige v3.9-Tour (Audio & Untertitel in 12 Sprachen)

[![AntiGravity Features Toolkit Demo auf YouTube ansehen (12 Sprachen)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

*Klicken zum Ansehen auf YouTube — native Sprachausgabe und Untertitel in allen 12 Sprachen.*

---
## 🖼️ Live-Vorschau der Oberfläche

### Toolkit-Steuerung, lokaler Kontext-Monitor & 12-Sprachen-Menü
![AntiGravity Features (Toolkit) Steuerung](../assets/preview-toolkit.png)

### Live-Lokalisierung in mehreren Sprachen (`RU`, `简体中文`, `日本語`, `Español`)
![Mehrsprachige Lokalisierung RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

<details>
<summary>🌍 Weitere Sprachen anzeigen (<code>한국어</code>, <code>Deutsch</code>, <code>Français</code>, <code>Português (BR)</code>, <code>繁體中文</code>, <code>Українська</code>, <code>Türkçe</code>)</summary>

![Mehrsprachige Lokalisierung KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

</details>

---

## ✨ Neu in `v5.0` (Warum der Sprung von `v3.11` → `v5.0`?)

`v5.0` ist ein **großer Architektursprung**: Das Toolkit läuft jetzt über eine saubere modulare Registry ([`modules.json`](../modules.json)) und bündelt die vollständige Cross-IDE-Speicher-Engine [**CrossMem v1.0.1**](https://github.com/WiseYaroslav28/crossmem) direkt im Paket (`crossmem-bundle/`) — ohne separate Installation. *(Du brauchst nur CrossMem für Codex / Claude ohne AntiGravity? Nutze das eigenständige Repo [`WiseYaroslav28/crossmem`](https://github.com/WiseYaroslav28/crossmem) mit eigener lokaler Web-UI.)*

### 🚦 Standardmäßig aktiviert vs. optional

| Modul / Funktion | Standard | API-Key nötig? | Node.js |
| :--- | :---: | :---: | :---: |
| **12-Sprachen-UI-Lokalisierung** (OS-Auto-Erkennung) | ✅ **An** | Nein (`0` Keys) | `20+` |
| **Context X-Ray, Lesezeichen, Wrapped 2026 & `/guide`** | ✅ **An** | Nein (`0` Keys) | `20+` |
| **Smarte Chat-Suche** (`Ctrl+Shift+F`, SQLite `FTS5` + Beziehungsgraph) | ✅ **An** | Nein (`0` Keys) | `20+` *(Cross-IDE `22.5+`)* |
| **Modell-Kontingentbalken (`5h / 1w`)** von [@BasimovIF-AI](https://github.com/BasimovIF-AI) (PR #10) | ✅ **An** | Nein (`0` Tokens) | `20+` |
| **Smartes Chat-Compact** (Thesen-Auswahl vor `/compact` + Medien-L0) | ✅ **An** *(bereit)* | 🤖 Ja (KI-Modell) | `>= 22.5.0` |
| **Projektgedächtnis / Chronik (CrossMem)** — Auto-Karten & Hook | ⚪ **Aus** *(Opt-in)* | 🤖 Ja *(KI-Modell: Gemini / Ollama / OpenAI / Claude)* | `>= 22.5.0` |
| **Offline-ONNX-Vektoren** (`e5-small` / `EmbeddingGemma`) | ⚪ **Aus** *(Opt-in)* | Nein (lokales ONNX) | `20+` |

*(Unter Node 20 funktionieren alle Kernfunktionen für UI, Übersetzung, Kontingente, X-Ray, Lesezeichen und Wrapped normal weiter; CrossMem weist klar auf das Upgrade auf Node `>= 22.5.0` für das integrierte `node:sqlite` hin.)*

### Highlights von `v5.0.0 – v5.0.1`
- **🧠 Projektgedächtnis / Chronik (integriertes CrossMem v1.0.1):** 3-Ebenen-Speicher (`Fokus · Hintergrund · Später · Archiv`) lokal in `~/.crossmem/memory.db` (gemeinsam für **AntiGravity, Codex Desktop & Claude Desktop/Code**) mit 1-Klick-Isolierung **Gesamtes Projekt / Dieser Chat**, externen IDE-Chips (`Codex`, `Claude`), sauberem **leeren Startbildschirm** (keine fremden `No workspace`-Karten oder Sanduhr ohne offenen Chat) und **Delta-only `PreInvocation`-Hook** (`0` zusätzliche Tokens bei unveränderten Turns).
- **✂️ Smart `/compact`:** Analysiert den aktiven Chat vor `/compact`, extrahiert atomare Thesen sowie kompakte Medien-Zusammenfassungen (`L0 + Link`) und lässt dich wählen, was behalten, gekürzt oder verworfen wird.
- **🤖 Einheitlicher 3-Standard-Model-Hub (`(i) → AI`):** Ein zentraler Ort für **Google Gemini API** (Multi-Key-Pool + zweispaltige `RPD | RPM`-Anzeige mit Reset nach Pacific Time), **OpenAI-kompatibel / lokaler PC** (OpenRouter, NVIDIA NIM, DeepSeek, Ollama, LM Studio) und **Anthropic Claude**.
- **📊 Duale `5h / 1w`-Modell-Kontingentbalken (von [@BasimovIF-AI](https://github.com/BasimovIF-AI)):** Gestapelte Smaragd- (`5h`) und Indigo-Balken (`1w`) direkt neben der Modellauswahl mit sofortiger Aktualisierung beim Modellwechsel (`MutationObserver`).
- **🛡️ Windows-AntiGravity-`44.9.1`-Patch-Survival-Fix + 12-Sprachen-OS-Benachrichtigung:** Behebt den `taskkill /T`-Selbstabbruch in `exit_patcher.cjs`, nutzt atomares `app.asar.patched`-Staging mit 4× SHA-256-Prüfung und zeigt nach einem AntiGravity-Update eine dezente native Systembenachrichtigung in deiner Sprache an, wenn ein vollständiges Beenden über das Tray erforderlich ist.

---

## 🛟 Fehlerbehebung: Plugin nach einem AntiGravity-Update verschwunden?

Wenn sich das offizielle Google AntiGravity aktualisiert (z. B. auf `44.9.1`), ersetzt es `app.asar` durch eine ungepatchte Version — **deine `mcp_config.json`, Einstellungen, Lesezeichen und Speicher-DB (`~/.crossmem/memory.db`) bleiben vollständig erhalten**, sodass du **normalerweise NICHT neu installieren musst**:

1. **Automatische Selbstreparatur (empfohlen):** Öffne AntiGravity, warte **~30 Sekunden** (der MCP-Server `index.js` im Hintergrund lädt `v5.0` und erstellt `app.asar.patched` automatisch), **beende AntiGravity dann vollständig über das System-Tray** (Rechtsklick auf das Tray-Symbol → **Quit / Beenden** — ein Klick auf `×` minimiert nur ins Tray!) und starte es neu.
2. **Falls `autoUpdate` deaktiviert war oder der Patch weiterhin fehlt:** Führe den 1-Zeilen-Installer erneut aus (`install.ps1` unter Windows bzw. `install.sh` unter macOS & Linux — siehe unten; alle Einstellungen, API-Keys und `~/.crossmem/memory.db` bleiben intakt).

---

## ✨ Kernfunktionen (`v3.x` → `v5.0`)

### 1. 🌍 12 Sprachen mit automatischer OS-Erkennung & Lazy Loading
Google AntiGravity 2.0 wird standardmäßig nur auf Englisch ausgeliefert. **AntiGravity Features (Toolkit)** erkennt beim ersten Start automatisch deine Betriebssystemsprache (`navigator.languages` / `Intl`) — ganz ohne manuelle Einrichtung:
- **Japanisches OS** → startet direkt auf Japanisch (`[ EN | JA ▾ ]`)
- **Russisches OS** → startet direkt in der zu 100 % von Hand verfeinerten russischen Flaggschiff-Übersetzung (`[ EN | RU ▾ ]`)
- **Englisches OS** → bleibt im englischen Original (`[ 🌐 EN ▾ ]`) mit allen aktiven UX-Toolkit-Funktionen, ohne jemals eine Übersetzung aufzuzwingen
- **Sofortiger Wechsel & null Bloat:** Nicht-englische Sprachpakete (jeweils `7.077` UI- und Plugin-Begriffe) werden bei Bedarf per Lazy Loading nachgeladen und in `IndexedDB` zwischengespeichert — es bleibt immer nur **eine** aktive Sprache im Arbeitsspeicher.

| Code | Sprache | README | Abdeckung |
| :--- | :--- | :--- | :--- |
| `en` | **English** | [README.md](../README.md) | Natives Original + vollständige Toolkit-UI |
| `ru` | **Русский** | [docs/README_RU.md](README_RU.md) | 100 % handverfeinerte Flaggschiff-UI + 116 Marketplace-Plugins + dynamische Step-Engine |
| `zh-CN` | **简体中文** | [docs/README_ZH_CN.md](README_ZH_CN.md) | Vollständiges UI- & Plugin-Wörterbuch (7.077 Begriffe) + dynamische Vorlagen + Toolkit-UI |
| `zh-TW` | **繁體中文** | [docs/README_ZH_TW.md](README_ZH_TW.md) | Vollständiges UI- & Plugin-Wörterbuch (7.077 Begriffe) + dynamische Vorlagen + Toolkit-UI |
| `es` | **Español** | [docs/README_ES.md](README_ES.md) | Vollständiges UI- & Plugin-Wörterbuch (7.077 Begriffe) + dynamische Vorlagen + Toolkit-UI |
| `pt-BR` | **Português (BR)** | [docs/README_PT_BR.md](README_PT_BR.md) | Vollständiges UI- & Plugin-Wörterbuch (7.077 Begriffe) + dynamische Vorlagen + Toolkit-UI |
| `ja` | **日本語** | [docs/README_JA.md](README_JA.md) | Vollständiges UI- & Plugin-Wörterbuch (7.077 Begriffe) + dynamische Vorlagen + Toolkit-UI |
| `ko` | **한국어** | [docs/README_KO.md](README_KO.md) | Vollständiges UI- & Plugin-Wörterbuch (7.077 Begriffe) + dynamische Vorlagen + Toolkit-UI |
| `de` | **Deutsch** | [docs/README_DE.md](README_DE.md) | Vollständiges UI- & Plugin-Wörterbuch (7.077 Begriffe) + dynamische Vorlagen + Toolkit-UI |
| `fr` | **Français** | [docs/README_FR.md](README_FR.md) | Vollständiges UI- & Plugin-Wörterbuch (7.077 Begriffe) + dynamische Vorlagen + Toolkit-UI |
| `uk` | **Українська** | [docs/README_UK.md](README_UK.md) | Vollständiges UI- & Plugin-Wörterbuch (7.077 Begriffe) + dynamische Vorlagen + Toolkit-UI |
| `tr` | **Türkçe** | [docs/README_TR.md](README_TR.md) | Vollständiges UI- & Plugin-Wörterbuch (7.077 Begriffe) + dynamische Vorlagen + Toolkit-UI |

---

### 2. 🧠 Lokaler Kontextfenster-Monitor (ohne Verzögerung, voll konfigurierbar)
Lass dich nie wieder mitten in einer Aufgabe von einer plötzlichen automatischen Komprimierung (Auto-Compaction) überraschen. Liest das Ende der lokalen `transcript.jsonl` deiner aktiven Konversation in **< 4 ms** von der Festplatte (kein Server-Polling, keine Verzögerung):
- **Jederzeit ein-/ausschaltbar** direkt im Toolkit-Panel.
- **Eingebetteter Miniatur-Fortschrittsbalken** (optionale Checkbox): sitzt dezent direkt vor dem Sprachumschalter in der Topbar (`[ ▓▓▓░░ 42% ]`), mit sanftem Lade-Shimmer beim Chat-Wechsel, Farbstufen (Smaragd → Bernstein → Koralle) und Detailaufschlüsselung per Klick direkt unter dem Balken (exakte Tokens `verwendet / Limit`, aktives Modell, Cache-Trefferquote, Tokens der letzten Antwort, 1-Klick `Copy /compact`).
- **Anpassbare automatische Schwellenwert-Warnung** (`50%` – `95%`, Standard `80%`): Wenn der Miniaturbalken ausgeblendet ist, erscheint einmal pro Füllzyklus automatisch ein dezenter Hinweis unterhalb der Topbar, sobald sich dein aktiver Chat dem gewählten Schwellenwert nähert.

---

### 3. 📐 Chat-Layout & Produktivitäts-Tools (Was in den nativen Darstellungseinstellungen fehlt)
Farbdesigns und Schriftgrößen verwaltet AntiGravity bereits nativ — daher vermeidet das **Toolkit** Redundanzen und ergänzt nur das, was wirklich fehlt:
- **Chat-Spaltenbreite:** Wechsel zwischen `Std`, `960px`, `1200px` und `Full (94%)` für Ultrawide-Monitore.
- **Chat-Lesezeichen:** Fahre über eine eigene Nachricht oder KI-Antwort und klicke rechts auf das Lesezeichen-Symbol (optional mit eigener Notiz), um jederzeit über den Lesezeichen-Button in der oberen Leiste direkt dorthin zurückzuspringen. Im Toolkit ein-/ausschaltbar.
- **1-Klick-Chat-Export nach Markdown (`.md`):** Exportiert die vollständige aktive Konversation sauber direkt von der Festplatte (inklusive herausgescrollter Turns) in eine strukturierte Markdown-Datei.
- **UI- & OS-Fixes:** Verbreitertes Modellauswahl-Panel (verhindert abgeschnittene Modellnamen/Badges), Speicherung der Fenstergeometrie über mehrere Monitore hinweg, Wiederherstellung per Linksklick auf das Windows-System-Tray-Symbol sowie sichere Unterstützung für macOS `codesign` und `mac_updater.cjs`.

---

### 4. 🛡️ Sauber, sicher & zu 100 % lokal
- **Keine Proxys, kein Abfangen von Netzwerkverkehr, keine OAuth-/Konto-Manipulation, keinerlei Telemetrie.**
- **Kein CDP-Port erforderlich:** Hot-Reload läuft über `127.0.0.1:39228` und validiert jede aktualisierte Datei vor dem Anwenden per V8-Syntaxprüfung (`node --check`).
- **Saubere 1-Klick-Deinstallation** direkt über das Toolkit-Panel in der Topbar (oder per 1-Zeilen-Terminalbefehl), wodurch die ursprüngliche `app.asar` wiederhergestellt wird.

---

## ⚡ 1-Zeilen-Installation (Windows, macOS & Linux)

### Option 1 — Terminal (funktioniert auch ohne Git)

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

**macOS (Apple Silicon & Intel — inklusive automatischer `codesign`-Neusignierung):**
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

### Option 2 — AntiGravity direkt fragen (Self-Install-Prompt)
Füge dies in einen beliebigen AntiGravity-Chat ein:
- **Windows:**
  > `Installiere AntiGravity Features (Toolkit) von https://github.com/WiseYaroslav28/antigravity-features-v2 durch Ausführen in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS:**
  > `Installiere AntiGravity Features (Toolkit) für macOS von https://github.com/WiseYaroslav28/antigravity-features-v2 durch Ausführen in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

### 🗑️ Saubere Deinstallation
Öffne das **`i`**-Toolkit-Panel → Tab **Updates** → **Uninstall toolkit…**, oder führe folgenden Befehl aus:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS & Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

---

## 🗂️ Architektur

| Datei / Ordner | Zweck |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Modularer Quellcode (`i18n-core.js`, `helpers.js`, `dict-ui.js`, `dict-plugins.js`, `step-engine.js`, `regex-rules.js`, `dom-engine.js`, `toolkit-features.js`, `topbar-ui.js`, `terminal-boot.js`), gebaut ganz ohne Abhängigkeiten (`npm run build`). |
| [`locales/`](../locales/) | Per Lazy Loading geladene JSON-Wörterbücher (jeweils 7.077 Begriffe) für `zh-CN`, `zh-TW`, `es`, `pt-BR`, `ja`, `ko`, `de`, `fr`, `uk`, `tr` (lokal in IndexedDB zwischengespeichert). |
| [`index.js`](../index.js) | Lokaler MCP-Server, GitHub-Auto-Updater, HTTP-Hot-Reload (`/localization.js`), On-Demand-Locale-Server (`/locales/:lang.json`), lokaler Kontext-Monitor (`/context-usage`) und Markdown-Exporter (`/export-chat`) auf `127.0.0.1:39228`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) & [`exit_patcher.cjs`](../exit_patcher.cjs) | Sicherer `app.asar`-Patcher mit V8-Syntaxvalidierung und stillem Austausch von Updates im Hintergrund. |
| [`mac_updater.cjs`](../mac_updater.cjs) | Sicherer macOS-Updater für AntiGravity mit SHA-512- + Google-LLC-`EQHXZ8M8AV`-Signaturprüfung und atomarem Rollback. |
| [`backup_manager.js`](../backup_manager.js) | Persistente Speicherung von Fensterposition und -geometrie über mehrere Monitore hinweg. |

---

## 💜 Support & Spenden

Wenn dir **AntiGravity Features (Toolkit)** jeden Tag Zeit spart, kannst du die Entwicklung weltweit unterstützen:

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Bankkarten (Web):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (Karten & Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Krypto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨💻 Autor & Mitwirkende

Erstellt von **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Hashnode (DE · 8 Spr.)](https://wiseyaroslav.hashnode.dev) · [Dev.to (EN)](https://dev.to/yaroslav_wise_48c47c08c84) · [Habr (RU)](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru (RU)](https://vc.ru/id6168328) · [Qiita (JA)](https://qiita.com/WiseYaroslav28) · [Velog (KO)](https://velog.io/@wiseyaroslav28/posts) · [TabNews (PT-BR)](https://www.tabnews.com.br/Yaroslav)

Besonderer Dank an **[@MrRay57](https://github.com/MrRay57)** für die macOS-Anpassung, die `codesign`-Neusignierung, das adaptive Topbar-Styling und [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)).

Besonderer Dank an **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** für den Vorschlag und die Implementierung des stets sichtbaren 5-Stunden- & Wochen-**Modell-Kontingentindikators (`5h/1w`)** über das offizielle `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)).

Lizenziert unter der [MIT-Lizenz](../LICENSE).
