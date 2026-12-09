# 🚀 AntiGravity Features (Toolkit) v5.0.1 — Suite multilingue, mémoire et IA pour Google AntiGravity 2.0

![AntiGravity Features (Toolkit) v5.0.1](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.0.1-blue.svg)](../version.json)
[![Licence : MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Plateforme](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Cible](https://img.shields.io/badge/Google%20AntiGravity-2.0%2B-orange.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Langues](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#1--12-langues-avec-détection-automatique-du-système-et-chargement-différé)
[![Zero CDP](https://img.shields.io/badge/Hot--Reload-Zero%20CDP%20Required-10b981.svg)](../index.js)
[![Soutenir via Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)

<p align="center">
  <strong>🌐 Langues du README :</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <strong>Français</strong> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_TR.md">Türkçe</a>
</p>

> **Une boîte à outils modulaire d'interface, de mémoire inter-IDE et d'IA, propre, légère et 100 % locale pour Google AntiGravity 2.0 (Windows, macOS et Linux) :**
> **Architecture modulaire + [CrossMem v1.0.1](https://github.com/WiseYaroslav28/crossmem) intégré** (**Mémoire de projet / Chronique** avec modes **Tout le projet / Ce chat** et sources Codex/Claude + **`/compact` intelligent** avec analyse multimédia), **recherche hybride à 4 couches** (`Ctrl+Shift+F`), **hub de modèles unifié à 3 standards** (Google Gemini avec `RPD|RPM`, OpenAI-compatible / Ollama / NVIDIA NIM, Anthropic Claude), **doubles barres de quota `5h/1w`** (par [@BasimovIF-AI](https://github.com/BasimovIF-AI)), **12 langues d'interface avec détection automatique de l'OS (9 270+ termes par langue)**, **Wrapped 2026**, guide local **`/guide`**, **Context X-Ray**, **signets**, **export Markdown en 1 clic** et **mises à jour automatiques à chaud sans CDP**.

---

## 🎬 Présentation complète v3.9 (audio et sous-titres en 12 langues)

[![Regarder la démo d AntiGravity Features Toolkit sur YouTube (12 langues)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

*Cliquez pour regarder sur YouTube — doublage natif et sous-titres disponibles dans les 12 langues.*

---
## 🖼️ Aperçus de l'interface

### Contrôles du Toolkit, moniteur de contexte local et menu en 12 langues
![Contrôles AntiGravity Features (Toolkit)](../assets/preview-toolkit.png)

### Localisation multilingue en direct (`RU`, `简体中文`, `日本語`, `Español`)
![Localisation multilingue RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

<details>
<summary>🌍 Voir d'autres langues (<code>한국어</code>, <code>Deutsch</code>, <code>Français</code>, <code>Português (BR)</code>, <code>繁體中文</code>, <code>Українська</code>, <code>Türkçe</code>)</summary>

![Localisation multilingue KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

</details>

---

## ✨ Nouveautés de la version `v5.0` (pourquoi passer de `v3.11` → `v5.0` ?)

La `v5.0` marque un **saut architectural majeur** : le Toolkit repose désormais sur un registre modulaire propre ([`modules.json`](../modules.json)) et embarque directement le moteur complet de mémoire inter-IDE [**CrossMem v1.0.1**](https://github.com/WiseYaroslav28/crossmem) (`crossmem-bundle/`), sans aucune installation externe. *(Besoin uniquement de CrossMem pour Codex / Claude sans AntiGravity ? Utilisez le dépôt autonome [`WiseYaroslav28/crossmem`](https://github.com/WiseYaroslav28/crossmem) doté de sa propre interface Web locale.)*

### 🚦 Activé par défaut vs optionnel

| Module / Fonctionnalité | Par défaut | Clé API requise ? | Node.js |
| :--- | :---: | :---: | :---: |
| **Interface en 12 langues** (détection auto de l'OS) | ✅ **Activé** | Non (`0` clé) | `20+` |
| **Context X-Ray, Signets, Wrapped 2026 & `/guide`** | ✅ **Activé** | Non (`0` clé) | `20+` |
| **Recherche intelligente de chats** (`Ctrl+Shift+F`, SQLite `FTS5` + graphe) | ✅ **Activé** | Non (`0` clé) | `20+` *(inter-IDE `22.5+`)* |
| **Barre de quota `5h / 1w`** par [@BasimovIF-AI](https://github.com/BasimovIF-AI) (PR #10) | ✅ **Activé** | Non (`0` jeton) | `20+` |
| **Compaction intelligente (`/compact`)** (sélection de thèses + média L0) | ✅ **Activé** *(prêt)* | 🤖 Oui (modèle IA) | `>= 22.5.0` |
| **Mémoire de projet / Chronique (CrossMem)** — fiches auto & hook | ⚪ **Désactivé** *(opt-in)* | 🤖 Oui *(modèle IA : Gemini / Ollama / OpenAI / Claude)* | `>= 22.5.0` |
| **Vecteurs sémantiques ONNX hors ligne** (`e5-small` / `EmbeddingGemma`) | ⚪ **Désactivé** *(opt-in)* | Non (ONNX local) | `20+` |

*(Sous Node 20, toutes les fonctions essentielles d'interface, de langue, de quota, X-Ray, signets et Wrapped continuent de fonctionner normalement ; CrossMem affiche une invite claire pour passer à Node `>= 22.5.0` afin de profiter de `node:sqlite` intégré.)*

### Points forts de `v5.0.0 – v5.0.1`
- **🧠 Mémoire de projet / Chronique (CrossMem v1.0.1 intégré) :** mémoire thématique à 3 plans (`Focus · Contexte · Plus tard · Archive`) stockée localement dans `~/.crossmem/memory.db` (partagée entre **AntiGravity, Codex Desktop et Claude Desktop/Code**), avec isolation en 1 clic **Tout le projet / Ce chat**, puces IDE externes (`Codex`, `Claude`), **écran d'accueil vierge isolé** (aucune fiche `No workspace` parasite ni sablier lorsqu'aucun chat n'est ouvert) et **hook `PreInvocation` delta-only** (`0` jeton supplémentaire sur les tours inchangés).
- **✂️ `/compact` intelligent :** analyse la conversation active avant `/compact`, extrait des thèses atomiques ainsi que des résumés multimédias à la demande (`L0 + lien`), et vous laisse choisir ce qu'il faut garder, raccourcir ou retirer.
- **🤖 Hub de modèles unifié à 3 standards (`(i) → AI`) :** un espace unique pour **Google Gemini API** (pool multi-clés + suivi `RPD | RPM` sur 2 colonnes avec réinitialisation à l'heure du Pacifique), **OpenAI-compatible / PC local** (OpenRouter, NVIDIA NIM, DeepSeek, Ollama, LM Studio) et **Anthropic Claude**.
- **📊 Doubles barres de quota `5h / 1w` (par [@BasimovIF-AI](https://github.com/BasimovIF-AI)) :** barres empilées émeraude (`5h`) + indigo (`1w`) à côté du sélecteur de modèle avec mise à jour instantanée au changement de modèle (`MutationObserver`).
- **🛡️ Correctif de survie du patch sous Windows `44.9.1` + notification OS en 12 langues :** corrige le bug d'auto-arrêt `taskkill /T` dans `exit_patcher.cjs`, ajoute la préparation atomique `app.asar.patched` avec vérification 4× SHA-256 et affiche une notification système discrète dans votre langue lorsqu'AntiGravity s'est mis à jour et attend une fermeture complète depuis la zone de notification.

---

## 🛟 Dépannage : le plugin a disparu après une mise à jour d'AntiGravity ?

Lorsque Google AntiGravity se met à jour (par ex. `44.9.1`), il remplace `app.asar` par une copie vierge non patchée — **votre `mcp_config.json`, vos réglages, vos signets et votre base mémoire (`~/.crossmem/memory.db`) ne sont PAS supprimés**, vous n'avez donc **généralement PAS besoin de réinstaller** :

1. **Auto-récupération (recommandé) :** ouvrez AntiGravity, patientez **~30 secondes** pour que le serveur MCP en arrière-plan (`index.js`) télécharge `v5.0` et prépare `app.asar.patched`, puis **quittez complètement AntiGravity depuis la zone de notification (tray)** (clic droit sur l'icône → **Quit / Quitter** ; cliquer sur `×` réduit seulement dans le tray !) et relancez-le.
2. **Si `autoUpdate` était désactivé ou si le plugin n'apparaît toujours pas :** relancez la commande d'installation en 1 ligne ci-dessous (`install.ps1` sur Windows ou `install.sh` sur macOS et Linux) — tous vos paramètres, clés API et `~/.crossmem/memory.db` restent intacts.

---

## ✨ Fonctionnalités principales (`v3.x` → `v5.0`)

### 1. 🌍 12 langues avec détection automatique du système et chargement différé
Google AntiGravity 2.0 n'est proposé qu'en anglais par défaut. **AntiGravity Features (Toolkit)** détecte automatiquement la langue de votre OS dès le premier lancement (`navigator.languages` / `Intl`) — sans aucune configuration manuelle :
- **OS en japonais** → s'ouvre directement en japonais (`[ EN | JA ▾ ]`)
- **OS en russe** → s'ouvre directement dans la version russe phare soignée à 100 % (`[ EN | RU ▾ ]`)
- **OS en anglais** → conserve l'anglais d'origine (`[ 🌐 EN ▾ ]`) avec toutes les fonctionnalités UX du Toolkit actives, sans jamais forcer la traduction
- **Changement instantané sans surcharge :** les packs linguistiques non anglophones (`9 270+` termes d'interface et de plugins chacun) sont chargés à la demande (lazy loading) et mis en cache dans `IndexedDB` — **une seule** langue active reste en mémoire.

| Code | Langue | README | Couverture |
| :--- | :--- | :--- | :--- |
| `en` | **English** | [README.md](../README.md) | Version originale native + interface complète du Toolkit |
| `ru` | **Русский** | [docs/README_RU.md](README_RU.md) | Interface phare soignée à 100 % à la main + 116 plugins du Marketplace + moteur d'étapes dynamique |
| `zh-CN` | **简体中文** | [docs/README_ZH_CN.md](README_ZH_CN.md) | Dictionnaire complet UI et plugins (9 270+ termes) + modèles dynamiques + interface du Toolkit |
| `zh-TW` | **繁體中文** | [docs/README_ZH_TW.md](README_ZH_TW.md) | Dictionnaire complet UI et plugins (9 270+ termes) + modèles dynamiques + interface du Toolkit |
| `es` | **Español** | [docs/README_ES.md](README_ES.md) | Dictionnaire complet UI et plugins (9 270+ termes) + modèles dynamiques + interface du Toolkit |
| `pt-BR` | **Português (BR)** | [docs/README_PT_BR.md](README_PT_BR.md) | Dictionnaire complet UI et plugins (9 270+ termes) + modèles dynamiques + interface du Toolkit |
| `ja` | **日本語** | [docs/README_JA.md](README_JA.md) | Dictionnaire complet UI et plugins (9 270+ termes) + modèles dynamiques + interface du Toolkit |
| `ko` | **한국어** | [docs/README_KO.md](README_KO.md) | Dictionnaire complet UI et plugins (9 270+ termes) + modèles dynamiques + interface du Toolkit |
| `de` | **Deutsch** | [docs/README_DE.md](README_DE.md) | Dictionnaire complet UI et plugins (9 270+ termes) + modèles dynamiques + interface du Toolkit |
| `fr` | **Français** | [docs/README_FR.md](README_FR.md) | Dictionnaire complet UI et plugins (9 270+ termes) + modèles dynamiques + interface du Toolkit |
| `uk` | **Українська** | [docs/README_UK.md](README_UK.md) | Dictionnaire complet UI et plugins (9 270+ termes) + modèles dynamiques + interface du Toolkit |
| `tr` | **Türkçe** | [docs/README_TR.md](README_TR.md) | Dictionnaire complet UI et plugins (9 270+ termes) + modèles dynamiques + interface du Toolkit |

---

### 2. 🧠 Moniteur local de fenêtre de contexte (sans latence, entièrement configurable)
Ne soyez plus jamais pris au dépourvu par une compaction automatique en pleine tâche. Lit la fin du fichier local `transcript.jsonl` de votre conversation active sur le disque en **< 4 ms** (aucun polling serveur, aucune latence) :
- **Activé / désactivé à tout moment** depuis le panneau du Toolkit.
- **Barre de progression miniature intégrée** (case à cocher optionnelle) : s'intègre discrètement juste avant le sélecteur de langue dans la barre supérieure (`[ ▓▓▓░░ 42% ]`), avec un effet de chargement fluide lors du changement de chat, des paliers de couleur (émeraude → ambre → corail) et un détail détaillé au clic ancré sous la barre (tokens exacts `used / limit`, modèle actif, taux de succès du cache, tokens de la dernière réponse, et bouton `Copy /compact` en 1 clic).
- **Alerte automatique sur seuil personnalisable** (`50%` – `95%`, `80%` par défaut) : lorsque la barre miniature est masquée, s'affiche discrètement sous la barre supérieure une fois par cycle de remplissage dès que votre conversation active approche du seuil choisi.

---

### 3. 📐 Mise en page du chat et outils de productivité (absents des paramètres natifs)
AntiGravity gère déjà nativement les thèmes de couleurs et la taille de police — **Toolkit** évite donc tout doublon et ajoute uniquement ce qui manque réellement :
- **Largeur de colonne du chat :** basculez entre `Std`, `960px`, `1200px` et `Full (94%)` pour les écrans ultra-larges.
- **Signets de messages :** survolez n'importe quel message ou réponse de l'IA et cliquez sur le marque-page à droite pour l'enregistrer (avec libellé facultatif), puis revenez-y en un clic depuis le bouton signets de la barre supérieure. Activables/désactivables dans Toolkit.
- **Exportation du chat en Markdown (`.md`) en 1 clic :** exporte proprement l'intégralité de la conversation active depuis le disque (y compris les échanges hors écran) dans un fichier Markdown structuré.
- **Correctifs UI et OS :** panneau du sélecteur de modèle élargi (évite la troncature des noms et badges de modèles), persistance de la géométrie de fenêtre multi-écrans, restauration par clic gauche depuis la zone de notification Windows, et prise en charge sécurisée de `codesign` et `mac_updater.cjs` sur macOS.

---

### 4. 🛡️ Propre, sûr et 100 % local
- **Aucun proxy, aucune interception réseau, aucune manipulation OAuth ou de compte, zéro télémétrie.**
- **Aucun port CDP requis :** rechargement à chaud via `127.0.0.1:39228` avec vérification syntaxique V8 (`node --check`) de chaque fichier mis à jour avant application.
- **Désinstallation propre en 1 clic** directement depuis le panneau Toolkit de la barre supérieure (ou via une commande terminal en 1 ligne) restaurant le fichier `app.asar` d'origine.

---

## ⚡ Installation en 1 ligne (Windows, macOS & Linux)

### Option 1 — Terminal (fonctionne même sans Git)

**Windows (PowerShell) :**
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

**macOS (Apple Silicon & Intel — inclut la re-signature `codesign` automatique) :**
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

### Option 2 — Demander directement à AntiGravity (Prompt d'auto-installation)
Collez ceci dans n'importe quelle discussion AntiGravity :
- **Windows :**
  > `Installe AntiGravity Features (Toolkit) depuis https://github.com/WiseYaroslav28/antigravity-features-v2 en exécutant dans PowerShell : irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS :**
  > `Installe AntiGravity Features (Toolkit) pour macOS depuis https://github.com/WiseYaroslav28/antigravity-features-v2 en exécutant dans bash : curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

### 🗑️ Désinstallation propre
Ouvrez le panneau **`i`** du Toolkit → onglet **Updates** → **Uninstall toolkit…**, ou exécutez :
- **Windows :** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS :** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

---

## 🗂️ Architecture

| Fichier / Dossier | Rôle |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Sources modulaires (`i18n-core.js`, `helpers.js`, `dict-ui.js`, `dict-plugins.js`, `step-engine.js`, `regex-rules.js`, `dom-engine.js`, `toolkit-features.js`, `topbar-ui.js`, `terminal-boot.js`) assemblées sans aucune dépendance (`npm run build`). |
| [`locales/`](../locales/) | Dictionnaires JSON chargés à la demande (9 270+ termes chacun) pour `zh-CN`, `zh-TW`, `es`, `pt-BR`, `ja`, `ko`, `de`, `fr`, `uk`, `tr` (mis en cache localement dans IndexedDB). |
| [`index.js`](../index.js) | Serveur MCP local, mise à jour automatique via GitHub, hot-reload HTTP (`/localization.js`), serveur de langues à la demande (`/locales/:lang.json`), moniteur de contexte local (`/context-usage`) et exportateur Markdown (`/export-chat`) sur `127.0.0.1:39228`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) & [`exit_patcher.cjs`](../exit_patcher.cjs) | Patcheur `app.asar` sécurisé avec validation syntaxique V8 et remplacement silencieux des mises à jour en arrière-plan. |
| [`mac_updater.cjs`](../mac_updater.cjs) | Programme de mise à jour sécurisé pour AntiGravity sur macOS avec vérification SHA-512 + signature Google LLC `EQHXZ8M8AV` et restauration atomique (rollback). |
| [`backup_manager.js`](../backup_manager.js) | Persistance de la position et de la géométrie des fenêtres sur plusieurs écrans. |

---

## 💜 Soutien & Dons

Si **AntiGravity Features (Toolkit)** vous fait gagner du temps au quotidien, vous pouvez soutenir son développement depuis n'importe où dans le monde :

[![Faire un don via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Faire un don via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Cartes bancaires (Web) :** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (Cartes et Telegram Stars) :** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Crypto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`) :** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨💻 Auteur & Contributeurs

Créé par **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Hashnode (FR · 8 langues)](https://wiseyaroslav.hashnode.dev) · [Dev.to (EN)](https://dev.to/yaroslav_wise_48c47c08c84) · [Habr (RU)](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru (RU)](https://vc.ru/id6168328) · [Qiita (JA)](https://qiita.com/WiseYaroslav28) · [Velog (KO)](https://velog.io/@wiseyaroslav28/posts) · [TabNews (PT-BR)](https://www.tabnews.com.br/Yaroslav)

Remerciements particuliers à **[@MrRay57](https://github.com/MrRay57)** pour l'adaptation macOS, la re-signature `codesign`, le style adaptatif de la barre supérieure et [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)).

Remerciements particuliers à **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** pour avoir proposé et implémenté l'**indicateur de quota de modèles `5h/1w`** toujours visible (5 heures et hebdomadaire) via la commande officielle `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)).

Sous [Licence MIT](../LICENSE).
