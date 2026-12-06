# 🚀 AntiGravity Features (Toolkit) — Suite multilingue et UX pour Google AntiGravity 2.0

![AntiGravity Features (Toolkit) v3.0](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v3.9.1-blue.svg)](../version.json)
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

> **Une boîte à outils UI & UX propre, légère et 100 % locale pour Google AntiGravity 2.0 (Windows et macOS) :**
> **12 langues d'interface avec détection automatique de la langue du système (9 270+ termes par langue)**, un **moniteur local de fenêtre de contexte en temps réel** (barre de progression miniature dans la barre supérieure + alerte automatique configurable avant la compaction), **largeur du chat**, **signets de messages**, **exportation du chat en Markdown en 1 clic**, **correctifs multi-écrans et barre d'état système (tray)**, ainsi que **mises à jour automatiques à chaud sans CDP (Zero-CDP)**.

---

## 🎬 Présentation complète v3.9 (audio et sous-titres en 12 langues)

[![Regarder la démo d AntiGravity Features Toolkit sur YouTube (12 langues)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

*Cliquez pour regarder sur YouTube — doublage natif et sous-titres disponibles dans les 12 langues.*

---
## 🖼️ Aperçus de l'interface

### Contrôles du Toolkit, moniteur de contexte local et menu en 12 langues
![Contrôles AntiGravity Features (Toolkit) v3.0](../assets/preview-toolkit.png)

### Localisation multilingue en direct (`RU`, `简体中文`, `日本語`, `Español`)
![Localisation multilingue RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

<details>
<summary>🌍 Voir d'autres langues (<code>한국어</code>, <code>Deutsch</code>, <code>Français</code>, <code>Português (BR)</code>, <code>繁體中文</code>, <code>Українська</code>, <code>Türkçe</code>)</summary>

![Localisation multilingue KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

</details>

---

## ✨ Nouveautés de la version `v3.3.0`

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

Sous [Licence MIT](../LICENSE).
