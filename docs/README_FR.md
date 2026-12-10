# 🚀 AntiGravity Features (Toolkit) v5.6 — 12 langues, mémoire inter-IDE et suite IA pour Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.6.0-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.8.0-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-installation-rapide-en-1-ligne)
[![Languages](https://img.shields.io/badge/langues-12%20(détection%20auto%20OS)-8b5cf6.svg)](#-12-langues-visite-guidée-en-7-étapes-jauges-de-quota-et-wrapped-2026)
[![Hot Backend Handoff](https://img.shields.io/badge/Mises%20à%20jour-Hot%20Backend%20Handoff%20(sans%20redémarrage)-10b981.svg)](#-mises-à-jour-fluides-hot-backend-handoff-et-canaux-stable--beta)
[![Donate Tribute](https://img.shields.io/badge/💜_Soutenir-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Démo%20(12%20langues)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 Langues du README (12) :</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_ES.md">Español</a> ·
  <strong>Français</strong> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_TR.md">Türkçe</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a>
</p>

> **Une suite modulaire légère et 100 % locale d'interface, de mémoire inter-IDE et de productivité IA pour Google AntiGravity 2.0 (Windows, macOS & Linux).**
> Fonctionne immédiatement avec **0 clé API** (12 langues, recherche inter-IDE `<50 ms`, barres de quota `5h/1w`, Radiographie du contexte, signets, Wrapped 2026) — et débloque la **Mémoire de projet « Chronicle »**, les **branches de chat avec résolution de conflits**, **Smart `/compact`** et un **tandem multi-modèles / CLI par abonnement** dès que vous connectez une clé Google Gemini API gratuite, un CLI par abonnement ou Ollama en local.

---

## 🧭 Sommaire
1. [Installation rapide (en 1 ligne)](#-installation-rapide-en-1-ligne)
2. [Ce qui fonctionne immédiatement (0 clé) vs IA optionnelle](#-ce-qui-fonctionne-immédiatement-0-clé-vs-ia-optionnelle)
3. [Aperçus de l'interface (v5.6 + CrossMem v1.8)](#-aperçus-de-linterface-v56--crossmem-v18)
4. [Mémoire de projet « Chronicle », projets natifs et branches de chat](#-mémoire-de-projet--chronicle--projets-natifs-et-branches-de-chat)
5. [Expérience partagée 1-pour-1 dans Codex et Claude (CrossMem v1.8)](#-expérience-partagée-1-pour-1-dans-codex-et-claude-crossmem-v18)
6. [Hub de modèles, abonnements CLI en direct et SSE Heartbeat](#-hub-de-modèles-abonnements-cli-en-direct-et-sse-heartbeat)
7. [Smart `/compact` et Radiographie du contexte (Context X-Ray)](#-smart-compact-et-radiographie-du-contexte-context-x-ray)
8. [Recherche hybride dans les chats en 4 couches (`Ctrl+Shift+F`)](#-recherche-hybride-dans-les-chats-en-4-couches-ctrlshiftf--f)
9. [12 langues, visite guidée en 7 étapes, jauges de quota et Wrapped 2026](#-12-langues-visite-guidée-en-7-étapes-jauges-de-quota-et-wrapped-2026)
10. [Mises à jour fluides (Hot Backend Handoff) et canaux Stable / Beta](#-mises-à-jour-fluides-hot-backend-handoff-et-canaux-stable--beta)
11. [Confidentialité, sécurité et architecture](#-confidentialité-sécurité-et-architecture)
12. [Soutien, contributeurs et licence](#-soutenir-le-projet)

---

## ⚡ Installation rapide (en 1 ligne)

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS et Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 Vous préférez éviter le terminal ? Copiez-collez 1 seul prompt directement dans le chat AntiGravity</summary>

- **Windows :** `Installe AntiGravity Features (Toolkit) depuis https://github.com/WiseYaroslav28/antigravity-features-v2 en exécutant dans PowerShell : irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux :** `Installe AntiGravity Features (Toolkit) depuis https://github.com/WiseYaroslav28/antigravity-features-v2 en exécutant dans bash : curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

</details>

<details>
<summary>🗑️ Désinstallation propre en 1 clic</summary>

Ouvrez le menu **`(i)` → Info → Désinstaller AntiGravity Features…**, ou exécutez :
- **Windows :** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux :** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 Disparu après une mise à jour officielle d'AntiGravity (ex. `44.9.1`) ?**  
> Vos réglages, signets, clés API et `~/.crossmem/memory.db` ne sont **jamais effacés**. Ouvrez AntiGravity, patientez ~30 secondes le temps que le service MCP en arrière-plan prépare `app.asar.patched`, puis **quittez complètement AntiGravity depuis la zone de notification** (clic droit sur l'icône → **Quitter**) et rouvrez-le — la réparation s'effectue automatiquement.

---

## 🚦 Ce qui fonctionne immédiatement (0 clé) vs IA optionnelle

| Module / Fonctionnalité | Par défaut | Clé API / IA requise ? | Node.js |
| :--- | :---: | :---: | :---: |
| **Localisation de l'interface en 12 langues** (`9 270+` termes/langue, détection auto OS) | ✅ **Actif** | Non (`0` clé) | `20+` |
| **Doubles barres de quota `5h / 1w`** via `agy usage --json` (par [@BasimovIF-AI](https://github.com/BasimovIF-AI)) | ✅ **Actif** | Non (`0` token) | `20+` |
| **Recherche inter-IDE flexible** (`Ctrl+Shift+F` : `Tous / Projet / Chat actuel` + multi-sélection `AGY · Codex · Claude` + `FTS5` + graphe de relations) | ✅ **Actif** | Non (`0` clé) | `20+` *(inter-IDE `22.5+`)* |
| **Radiographie du contexte**, **Signets**, **Largeur du chat**, **Export `.md` en 1 clic** | ✅ **Actif** | Non (`0` clé) | `20+` |
| **Visite guidée interactive en 7 étapes** + **`/guide` local** + **Wrapped 2026** | ✅ **Actif** | Non (`0` clé) | `20+` |
| **Hot Backend Handoff** + sélecteur de canaux **Stable / Beta** | ✅ **Actif** | Non (`0` clé) | `20+` |
| **Mémoire de projet « Chronicle » (BETA)** — projets natifs, branches de chat, fusion de conflits, hook delta | ⚪ **Optionnel** | 🤖 Gemini API gratuite (`0%` quota IDE), CLI ou Ollama | `>= 22.5.0` |
| **Smart `/compact` (BETA)** — tri de thèses par IA, résumés médias `L0` et Handoff sans perte | ⚪ **Optionnel** | 🤖 Gemini API gratuite, CLI, Ollama, OpenAI ou Claude | `>= 22.5.0` |
| **Vecteurs sémantiques & Rerank** (`ONNX CPU` / `Ollama GPU` / `Gemini API` + Rerank `Decision / Ollama / API LLM`, profils par IDE) | ⚪ **Optionnel** | Non pour ONNX/Ollama (`0 Mo` avant activation) | `20+` |

---

## 🖼️ Aperçus de l'interface (v5.6 + CrossMem v1.8)

*(Tous les aperçus ci-dessous ont été capturés en direct sur des espaces de démonstration synthétiques — aucune donnée personnelle.)*

### Mémoire de projet « Chronicle » + infobulles `?` détaillées sur chaque réglage
![Mémoire Chronicle et infobulles détaillées](../assets/previews/fr/chronicle.webp)

### Recherche hybride flexible (`Ctrl+Shift+F` : `Tous / Projet / Ce chat` + `AGY · Codex · Claude`)
![AntiGravity Features v5.6 Search (fr)](../assets/previews/fr/search.webp)

### Étape 2 : fusion de branche de chat et résolution par conflit
![Fusion de branche et résolution de conflits](../assets/previews/fr/branch-merge.webp)

### Hub de modèles, abonnements CLI en direct et routage en tandem
<table><tr><td width="50%"><img src="../assets/previews/fr/search-settings.webp" alt="AntiGravity Features v5.6 Search Settings (fr)" /></td><td width="50%"><img src="../assets/previews/fr/models-cli.webp" alt="Modèles et abonnements CLI" /></td></tr></table>

### Interface unifiée CrossMem v1.8 1-pour-1 dans Codex et Claude (barre supérieure fixe)
![Interface unifiée CrossMem 1-pour-1](../assets/previews/fr/crossmem-unified.webp)

<details>
<summary>✨ Spotlight « Nouveautés v5.6 + CrossMem v1.8 », interface multilingue et présentation vidéo (12 langues)</summary>

![Nouveautés Spotlight v5.4](../assets/preview-spotlight-v54.png)

![Localisation multilingue RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Localisation multilingue KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Regarder la démonstration sur YouTube (12 langues)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🧠 Mémoire de projet « Chronicle », projets natifs et branches de chat

Propulsé par [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) intégré (`~/.crossmem/memory.db`, SQLite WAL), Chronicle maintient une mémoire structurée et durable entre sessions sans saturer votre fenêtre de contexte :

- **Registre natif des projets IDE (par Project ID) :** lit directement les entités de projet natives depuis AntiGravity (`agy:<uuid>` via `~/.gemini/config/projects/*.json` + `conversation_summaries.db`) et Codex (`codex:<uuid>` via `.codex-global-state.json`). Prend en charge les **projets à 0 dossier**, les **projets multi-dossiers** et les **projets distincts partageant un même dossier** (ne fusionne jamais deux projets distincts d'un même IDE). Les répertoires temporaires de Codex (`new-chat-*`, UUID nus) sont masqués automatiquement.
- **Liaison automatique inter-IDE et liens manuels :** associe automatiquement les projets correspondants strictement **entre différents IDE** (`AntiGravity ↔ Codex ↔ Claude`) via des chemins communs ou des remotes Git identiques — avec des boutons manuels **Lier / Délier** directement dans le panneau du projet.
- **Isolation stricte des chats autonomes (`🔒 Chat autonome`) :** les chats hors projet (`global-unassigned` / `outside-of-project`) sont strictement isolés un par un par défaut — zéro fuite entre discussions et zéro badge fantôme d'autres IDE. Vous pouvez rattacher n'importe quel chat autonome à un projet existant ou à un nouveau projet sans dossier (`manual_project_lock = 1`), ou cliquer sur **« 🚀 Migrer vers un chat de projet »** (via le service officiel `ConversationService/CreateConversation` ou copie d'un briefing Handoff sans perte — **sans jamais altérer les fichiers binaires `.db`/Protobuf d'AntiGravity**).
- **Branches de chat et « ↗ Fusionner la branche (N) » :** dans tout vrai projet, isolez un travail expérimental dans une **Branche de chat**. Une fois prêt, cliquez sur **« ↗ Fusionner la branche (N) »** pour prévisualiser les chevauchements/conflits et trancher carte par carte (`Remplacer la carte du projet`, `Garder les deux`, `Conserver la carte du projet` ou `Ignorer`) avec historique complet des révisions et liens `supersedes`.
- **Mémoire sans perte sur 3 plans et injection delta :** `Focus` (faits canoniques L3 complets, objectif, fichiers) · `Arrière-plan` (résumé sur 1–2 lignes) · `Plus tard` (titre seul, `~0` token) · `Archive` (`0` token, réactivée automatiquement si mentionnée). Les tours inchangés n'injectent **0 token supplémentaire** ; le hook `Stop` met à jour les cartes quasi en temps réel ; les cristalliseurs automatiques **n'épinglent jamais de cartes d'eux-mêmes**.
- **Infobulles `?` détaillées au survol / focus :** chaque option du panneau Chronicle (`Enregistrer + envoyer à l'agent`, `À chaque tour`, `Début de session`, `Attendre jusqu'à 3s`, `Enregistrer uniquement`, `Construire depuis tout l'historique`, `Pause`, `Branche de chat`, `Fusionner la branche`) dispose d'une infobulle `?` claire et traduite détaillant son rôle, son coût et ses prérequis.

---

## 🔗 Expérience partagée 1-pour-1 dans Codex et Claude (CrossMem v1.8)

Travaillez simultanément sur AntiGravity, Codex Desktop et Claude Desktop/Code sans friction mentale :
- **Interface identique 1-pour-1 avec barre supérieure fixe :** l'application MCP (SEP-1865), le Sidecar et la WebUI de CrossMem partagent un même moteur doté d'une barre fixe calquée sur celle d'AntiGravity Features (`🔍 Recherche · 📝 Mémoire · ✂️ /compact · 🖼️ Médias · ⚙️ Menu · ✨ · 12 langues`).
- **Liaison stricte au chat actif :** lorsqu'il est ouvert dans Codex ou Claude, CrossMem se lie strictement à la conversation et au projet actifs de cet IDE — **aucune fuite de la session active d'AntiGravity vers Codex**.
- **Lancement en 1 clic :** carte de skill `$crossmem` ou `/prompts:crossmem` dans Codex, `/crossmem` dans Claude.

---

## 🤖 Hub de modèles, abonnements CLI en direct et SSE Heartbeat

Ouvrez **`(i) → Modèles`** pour connecter la combinaison de moteurs de votre choix (les clés API restent strictement locales avec les permissions `0600`) :

| Moteur | Quota IDE consommé | Atouts | Idéal pour |
| :--- | :---: | :--- | :--- |
| **Mode hors ligne** *(par défaut)* | `0%` | Recherche `<50 ms`, graphe de relations, 12 langues, jauges de quota | Tout le monde dès l'installation |
| **Google Gemini API gratuite (BYOK)** | **`0%` quota IDE** | Pool multi-clés, suivi `RPD / RPM` (heure du Pacifique), cascade auto (`3.5 Flash Lite → 3.1 Flash Lite → Gemma 4`) + `gemini-decision-1` (`0` token en sortie) | La meilleure configuration gratuite pour Chronicle et `/compact` |
| **Compat. OpenAI / PC local / Anthropic** | `0%` quota IDE | Ollama, LM Studio, OpenRouter, NVIDIA NIM, DeepSeek, Claude API | Confidentialité locale ou API cloud personnalisées |
| **CLI par abonnement (`agy`, `codex`, `claude`, `gemini`)** | Utilise le quota local `5h/1w` | Découverte automatique des modèles en direct (zéro ID obsolète en dur) + pool de brokers préchauffé | Qualité de raisonnement maximale sans clé API |
| **Tandem combiné *(Recommandé)*** | Minimal | `gemini-decision-1` gratuit assure le radar/filtrage (`0.4s`, `0%` quota IDE) ; le CLI/API puissant n'intervient que sur les tours importants | Meilleur équilibre vitesse, précision et quota |

- **Streaming SSE avec Heartbeat en direct (`:streamGenerateContent?alt=sse`) :** les longues réponses Gemini/Gemma restent actives tant que les fragments arrivent, tandis que les requêtes réellement figées sont coupées vite et basculent immédiatement sur le secours.
- **Cooldown automatique sur `408 / 503` :** les modèles surchargés sont mis en pause temporaire et la cascade redirige proprement vers le modèle opérationnel suivant.

---

## ✂️ Smart `/compact` et Radiographie du contexte (Context X-Ray)

- **Radiographie du contexte locale (`<4 ms`) :** barre miniature optionnelle dans la barre supérieure (`[ ▓▓▓░░ 24% ]`) + répartition (`Base / Chat / Outils / Médias`), modèle actif, taux de succès du cache et alerte automatique réglable (`50%–95%`).
- **Smart `/compact` (BETA) :** analyse la conversation avec votre moteur IA connecté, extrait des thèses atomiques + descriptions médias `L0` différées avec liens, vous laisse choisir `Garder tout / 1 ligne / Ignorer` pour chaque sujet, puis déclenche proprement la pastille `/compact` native d'AntiGravity — ou copie un prompt **Handoff** sans perte pour repartir sur un chat neuf.

---

## 🔍 Recherche hybride dans les chats en 4 couches (`Ctrl+Shift+F` / `⌘⇧F`)

- **Filtres flexibles multi-portées et multi-IDE directement dans `Ctrl+Shift+F` :** basculez instantanément entre **`Tous les chats | Projet | Chat actuel`**, combinez n'importe quel ensemble d'IDE (**`AGY · Codex · Claude`**), filtrez par **`Tous | Vous | IA`** + **`☑ Sous-agents`**, et prévisualisez ou copiez en ligne le contexte des tours externes Codex/Claude.
- **Profils de recherche par IDE + index vectoriel partagé sur le PC :** configurez `BM25+`, `Graphe`, `Vecteurs IA` et `Rerank` indépendamment par IDE avec **`Appliquer à tous les IDE`**, adossé à un index vectoriel partagé unique sur toute la machine et au guidage **Narrow-First** `SKILL.md` pour les agents.
1. **Couche 1 — SQLite `FTS5 BM25+` (~15–50 ms) :** toujours active, racinisation RU/EN, inter-IDE (`AntiGravity + Codex + Claude`).
2. **Couche 2 — Graphe de relations local (~3 ms) :** relie les sessions via les fichiers modifiés, les symboles de code et les citations `conversation://`.
3. **Couche 3 — Vecteurs sémantiques en option (`ONNX CPU` / `Ollama GPU` / `Gemini API`) :** `0 Mo` avant activation ; prend en charge `e5-small` / `EmbeddingGemma 300M` en local, Ollama sur GPU (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`) ou `gemini-embedding-001` (`768d`).
4. **Couche 4 — Rerank de précision en option (`Decision` / `Ollama hors ligne` / `API LLM`) :** réordonne les 12 meilleurs candidats via `gemini-decision-1` (`~0.3s`, `0` token en sortie), Ollama local 100 % hors ligne ou un API LLM rapide (sans jamais consommer les quotas CLI `5h/1w`).

---

## 🌍 12 langues, visite guidée en 7 étapes, jauges de quota et Wrapped 2026

- **12 langues avec détection auto de l'OS :** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`9 270+` termes d'interface et de plugin par langue, chargement différé dans IndexedDB).
- **Visite guidée interactive en 7 étapes** + manuel local **`/guide`** dans les 12 langues.
- **Doubles barres de quota `5h / 1w`** (par [@BasimovIF-AI](https://github.com/BasimovIF-AI)) : barres émeraude (`5h`) et indigo (`1w`) toujours visibles à côté du sélecteur de modèle, synchronisées instantanément lors d'un changement de modèle.
- **Productivité dans le chat :** préréglages de largeur (`Std / 960px / 1200px / Full`), signets au survol sur chaque tour, export Markdown `.md` en 1 clic, mémorisation de la géométrie multi-écrans, restauration depuis la barre système Windows, `codesign` et `mac_updater.cjs` sous macOS.
- **AntiGravity Wrapped 2026 :** 13 diapositives interactives 100 % locales de rétrospective annuelle + carte de partage `1080×1920 PNG` respectueuse de votre vie privée.

---

## 🔄 Mises à jour fluides (Hot Backend Handoff) et canaux Stable / Beta

- **Hot Backend Handoff :** à partir de la `v5.4`, les mises à jour du backend (`index.js`) et de CrossMem intégré sont relayées à chaud via un démon HTTP interne (~0.7s, zéro processus zombie, MCP stdio reste connecté) — **aucun redémarrage de l'IDE n'est requis pour les mises à jour backend** !
- **Canaux Stable et Beta :** par défaut, tout le monde reste sur **Stable** (`main`). Activez **`Info → Mises à jour bêta (accès anticipé)`** pour recevoir les versions `beta` en avant-première (également publiées sur GitHub Releases en **`Pre-release`** afin de ne jamais perturber la version stable **`Latest`**).
- **Politique Spotlight discrète :** l'écran des nouveautés majeures (`✨ Nouveautés`) peut toujours être rouvert depuis le menu Info et n'interrompt jamais votre travail lors des correctifs, des bêtas ou le jour de l'installation.

---

## 🔒 Confidentialité, sécurité et architecture

- **100 % local, zéro télémétrie, zéro proxy :** aucune base cloud, aucune interception de compte/OAuth, aucun `eval`/`new Function`, serveurs strictement sur `127.0.0.1` avec contrôles Origin/CSRF et masquage automatique des secrets.
- **Lecture seule sur les bases de chats AntiGravity :** ne modifie jamais les fichiers binaires `.db` ni les blobs Protobuf des conversations AntiGravity.

<details>
<summary>🗂️ Plan du dépôt</summary>

| Fichier / Dossier | Rôle |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Constructeur UI modulaire sans dépendance (synchronisé avec `version.json`) générant `localization_injected.js`. |
| [`locales/`](../locales/) | 11 packs de langues à chargement différé (`9 270+` termes chacun). |
| [`index.js`](../index.js) | Serveur MCP local, démon Hot Backend Handoff, mise à jour auto GitHub Stable/Beta, Radiographie du contexte, Recherche et API CrossMem sur `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Passerelle vers [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) intégré (projets natifs, fusion de branches, Chronicle, Smart `/compact`, pool CLI, Core Daemon unifié). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | Graphe de relations, vecteurs ONNX optionnels et client multimodal BYOK `gemini-decision-1`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | Patcheur `app.asar` sûr validé par V8, remplacement atomique à la fermeture depuis la barre système et utilitaire macOS vérifié par signature Google. |

</details>

---

## 💜 Soutenir le projet

Si **AntiGravity Features (Toolkit)** vous fait gagner du temps au quotidien, laissez une ⭐ **étoile sur GitHub** ou soutenez son développement :

[![Faire un don via Tribute Web](https://img.shields.io/badge/💳_Cartes_bancaires_(Monde_%26_CEI)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Faire un don via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cartes-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Cartes bancaires (Web) :** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (Cartes & Telegram Stars) :** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Crypto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`) :** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Auteur et contributeurs

Créé par **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — prise en charge macOS, re-signature `codesign`, [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), idée de Wrapped 2026 et correctif de cache CDN.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — **Indicateur de quota de modèles** `5h / 1w` toujours visible via `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) et correctif CPU Windows sans WMI pour `exit_patcher.cjs` ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

Distribué sous licence [MIT License](../LICENSE).
