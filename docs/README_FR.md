# 🚀 AntiGravity Features (Toolkit) v5.6 — 12 langues, mémoire inter-IDE et suite IA pour Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.8.6-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.12.15-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-prise-en-charge-des-plateformes-et-ide-état-honnête)
[![Languages](https://img.shields.io/badge/langues-12%20(détection%20auto%20OS)-8b5cf6.svg)](#-4-12-langues-quotas-5h1w-signets-de-chat-et-confort-quotidien)
[![Hot Backend Handoff](https://img.shields.io/badge/Mises%20à%20jour-Hot%20Backend%20Handoff%20(sans%20redémarrage)-10b981.svg)](#-mises-à-jour-fluides-hot-backend-handoff-et-canaux-stable--beta)
[![Donate Tribute](https://img.shields.io/badge/💜_Soutenir-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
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

> **Une boîte à outils modulaire 100 % locale pour Google AntiGravity 2.0 (Windows, macOS & Linux) avec CrossMem v1.8 intégré.**
> Profitez dès l'installation (`0` clé API) de la recherche inter-IDE en `<50 ms`, de l'interface traduite en 12 langues, des doubles barres de quota `5h/1w`, de la Radiographie du contexte et des Signets locaux — et ajoutez la **Mémoire de projet IA (« Chronicle »)**, les **Branches de chat et leur fusion** ainsi que le **Smart `/compact` interactif** dès que vous connectez une clé gratuite Gemini API, Ollama en local ou une CLI par abonnement.

---

## 🧭 AntiGravity Features ou CrossMem — Lequel installer ?

- **Vous utilisez Google AntiGravity 2.0 ?** Installez **AntiGravity Features v5.6** ici même — [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) est **déjà intégré**, et vous pouvez lancer la configuration CrossMem pour Codex / Claude directement depuis le menu `(i)`.
- **Vous utilisez uniquement OpenAI Codex Desktop / CLI, Claude Code / Desktop ou Cursor** (sans AntiGravity) ? Installez plutôt [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) en version autonome — même base `~/.crossmem/memory.db`, même interface 1-pour-1, zéro dépendance à AntiGravity.

## 🖥️ Prise en charge des plateformes et IDE (état honnête)

| Cible | Statut | Détails |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **Vérifié** | Testé au quotidien en conditions réelles : interface complète AntiGravity, Hot Backend Handoff, restauration depuis la barre système, `exit_patcher` sans WMI et barre supérieure Zero-Patch pour Codex. |
| **macOS** | ✅ **Vérifié** | Vérifié en conditions réelles sur 60+ Mac actifs (re-signature `codesign` et `mac_updater.cjs` par [@MrRay57](https://github.com/MrRay57)). *(La barre supérieure CrossMem pour Codex se lance via la CLI `crossmem launch codex`.)* |
| **Linux** | 🧪 **Testé en CI** | Script d'installation et cœur CrossMem vérifiés sur `ubuntu-latest` *(l'app Codex Desktop n'existe que sous Win/macOS)*. |
| **Google AntiGravity 2.0** | ✅ **Vérifié** | IDE hôte principal — intégration native complète. |
| **OpenAI Codex Desktop & CLI** | ✅ **Vérifié** | CrossMem v1.8 intégré offre une interface 1-pour-1 identique, une barre supérieure Zero-Patch et une mémoire de projet partagée. |
| **Claude Desktop / Claude Code** | 🧪 **Bêta — Testeurs communautaires bienvenus !** | Le parseur JSONL, le serveur MCP et la skill `/crossmem` sont implémentés et couverts par des tests unitaires, **mais n'ont pas encore été testés en direct sur un abonnement Claude payant**. Utilisateurs de Claude : partagez vos retours dans les [Issues](https://github.com/WiseYaroslav28/antigravity-features-v2/issues) ! |

---

## ⚡ Installation rapide (1 ligne)

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS & Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 Sans terminal (1 prompt dans le chat) · 🗑️ Désinstallation propre en 1 clic</summary>

**Installation en 1 prompt directement dans le chat AntiGravity :**
- **Windows :** `Installe AntiGravity Features (Toolkit) depuis https://github.com/WiseYaroslav28/antigravity-features-v2 en exécutant dans PowerShell : irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux :** `Installe AntiGravity Features (Toolkit) depuis https://github.com/WiseYaroslav28/antigravity-features-v2 en exécutant dans bash : curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**Désinstallation propre en 1 clic :** Ouvrez **`(i)` Menu → Info → Désinstaller AntiGravity Features…**, ou exécutez :
- **Windows :** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux :** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 Disparu après une mise à jour officielle d'AntiGravity ?**  
> Vos réglages, signets, clés API et `~/.crossmem/memory.db` ne sont **jamais effacés**. Ouvrez AntiGravity, attendez ~30 secondes que le service MCP prépare `app.asar.patched`, puis **quittez complètement AntiGravity depuis la barre système** (clic droit sur l'icône → **Quitter**) et rouvrez-le — il s'auto-répare automatiquement.

---

## 🔍 1. Recherche flexible inter-IDE en 4 couches (`Ctrl+Shift+F` / `⌘⇧F`)

**Pourquoi elle surpasse la recherche par défaut :** Plutôt que de remonter tout l'historique ou de regarder votre agent gaspiller des tours d'abonnement à lancer `grep` sur des logs bruts, appuyez sur `Ctrl+Shift+F` (`⌘⇧F`) pour rechercher dans **chaque conversation d'AntiGravity, Codex et Claude en `<50 ms`**. Le **`SKILL.md` Narrow-First** intégré apprend aussi aux agents à chercher dans **chat actuel → projet actuel → IDE externes sélectionnés**, éliminant le bruit inutile.

![AntiGravity Features v5.6 Search (fr)](../assets/previews/fr/search.webp)
*Recherche instantanée en `<50 ms` dans AntiGravity avec portée `Tous / Projet / Ce chat`, sélection multiple `AGY · Codex · Claude`, filtre d'interlocuteur (`Vous / IA`) et bascule des sous-agents.*

### Comment enrichir et combiner les couches de recherche
- **Par défaut (`0` clé, `100 %` hors ligne) :** **Couche 1 (`SQLite FTS5 BM25+`)** avec racinisation morphologique + **Couche 2 (`Graphe de relations`, ~3 ms)** reliant les chats ayant touché les mêmes fichiers, symboles ou liens `conversation://`.
- **+ Couche 3 — Vecteurs sémantiques IA (`0 Mo` avant activation) :** Retrouvez des idées par sens et synonymes grâce à **un index PC unique partagé** entre tous vos IDE :
  - **100 % hors ligne sur CPU :** `ONNX` (`EmbeddingGemma 2` `180 MB` / `BGE-M3 1024d` `545 MB`)
  - **100 % hors ligne sur GPU :** `Ollama` (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`, `mxbai-embed-large`)
  - **API Cloud :** `Gemini API` (`gemini-embedding-001`, 768d)
- **+ Couche 4 — Rerank de précision :** Réordonne les 12 meilleurs résultats via **`Gemini Decision` gratuit (`~0.3 s`, `0` token en sortie)**, **`Ollama` 100 % hors ligne** ou un **`API LLM`** rapide (sans jamais entamer vos quotas CLI `5h/1w`).
- **Contrôle par IDE et confidentialité stricte :** Activez ou désactivez chaque couche indépendamment par IDE (`Appliquer à tous les IDE` en 1 clic), ou coupez les IDE externes dès que vous souhaitez cloisonner strictement une application.

![AntiGravity Features v5.6 Search Settings (fr)](../assets/previews/fr/search-settings.webp)
*Profils de recherche par IDE, index vectoriel modulable `ONNX CPU / Ollama GPU / Gemini API`, reranking `Decision / Ollama / API` et contrôles de portée inter-IDE.*

---

## 🧠 2. Mémoire de projet « Chronicle », projets natifs et branches de chat

**Pourquoi c'est mieux que de repartir de zéro à chaque session :** Chaque nouveau chat oublie les règles d'architecture, et les longs fils enfouissent les décisions sous les sorties d'outils. Propulsé par [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) intégré, **Chronicle** tient à jour des fiches projet vivantes sur **3 plans économes en tokens** (`Focus` faits L3 complets · `Arrière-plan` 1–2 lignes · `Plus tard` titre seul `~0` token · `Archive` `0` token, réactivée automatiquement dès que vous réévoquez un ancien sujet). Un hook delta n'injecte **0 token supplémentaire** lors des tours inchangés et met à jour les fiches après chaque réponse finale sans jamais épingler seul des tâches temporaires.

![Mémoire Chronicle et infobulles détaillées](../assets/previews/fr/chronicle.webp)
*Tiroir Mémoire de projet dans AntiGravity — sélecteur natif de projets, plans Focus/Arrière-plan/Plus tard, Branches de chat isolées et infobulles `?` en langage clair sur chaque option.*

### Conçu pour les projets multi-dossiers, les essais privés et le flux inter-IDE
- **Entités de projet natives de l'IDE (par Project ID) :** Lit les vrais projets AntiGravity (`agy:<uuid>`) et Codex (`codex:<uuid>`) — gère les **projets à 0 dossier**, **multi-dossiers** et **plusieurs projets distincts partageant un même dossier** sans collision.
- **Isolation stricte des chats autonomes (`🔒 Chat autonome`) :** Les chats hors projet restent isolés un par un sans aucune fuite. Rattachez n'importe quel chat autonome à un projet (`manual_project_lock = 1`) ou cliquez sur **« 🚀 Migrer vers un chat de projet »** (utilise le `CreateConversation` officiel / Handoff sans perte — sans jamais modifier les fichiers binaires `.db`/Protobuf d'AntiGravity).
- **Branches de chat et « ↗ Fusionner la branche (N) » :** Testez des pistes risquées dans une **Branche de chat** privée sans toucher à la mémoire partagée du projet. Quand c'est prêt, cliquez sur **« ↗ Fusionner la branche »** pour examiner les recoupements et trancher fiche par fiche (`Remplacer la carte du projet`, `Garder les deux`, `Conserver la carte du projet`, `Ignorer`) avec historique complet des révisions.

![Fusion de branche et résolution de conflits](../assets/previews/fr/branch-merge.webp)
*Revue des conflits d'une Branche de chat — comparez chaque fiche modifiée côte à côte et choisissez Remplacer, Garder les deux, Conserver la carte du projet ou Ignorer avant de fusionner.*

- **Interface 1-pour-1 identique dans Codex et Claude :** Ouvrez exactement la même interface de Mémoire de projet, de Recherche et de `/compact` dans Codex Desktop ou Claude Code — strictement liée au chat actif de cet IDE (zéro fuite inter-IDE).

![Interface unifiée CrossMem 1-pour-1](../assets/previews/fr/crossmem-unified.webp)
*Interface CrossMem v1.8 identique 1-pour-1 avec barre supérieure fixe tournant nativement dans OpenAI Codex Desktop.*

### Comment alimenter Chronicle (choisissez votre compromis)
- **Gratuit & `0 %` de quota IDE :** Pool gratuit de clés Google Gemini API (radar `gemini-decision-1` + streaming SSE heartbeat en direct + cooldown `408/503`).
- **Confidentialité 100 % hors ligne :** **`Ollama` / `LM Studio`** en local — aucune donnée ne quitte jamais votre machine.
- **Zéro clé API :** **CLI par abonnement (`agy`, `codex`, `claude`, `gemini`)** avec découverte automatique des modèles en direct.
- **Tandem combiné *(Recommandé)* :** `gemini-decision-1` gratuit filtre le bruit en `~0.4 s` (`0 %` quota IDE), tandis que votre meilleur modèle CLI/API ne s'éveille que sur les tours d'architecture décisifs.

---

## ✂️ 3. Smart `/compact` et Radiographie du contexte (`<4 ms`)

**Pourquoi il bat le `/compact` par défaut :** Le compactage automatique intégré résume votre échange en coulisses — en supprimant souvent la contrainte exacte ou le détail de bug dont vous avez encore besoin.
- **Radiographie du contexte en direct (`<4 ms`) :** Jauge compacte dans la barre supérieure (`[ ▓▓▓░░ 24% ]`) + répartition (`Base / Chat / Outils / Médias`), modèle actif, taux de succès du cache et seuil d'alerte personnalisable (`50%–95%`).
- **Smart `/compact` interactif :** Extrait des thèses atomiques **+ descriptions médias `L0` différées** (captures d'écran, PDF, audio) afin que vous choisissiez **`Garder tout / 1 ligne / Ignorer`** par sujet avec aperçu en direct du gain (`75–89 %`), puis déclenche proprement le `/compact` natif d'AntiGravity — ou copie un briefing **Handoff** sans perte pour repartir sur un nouveau chat.
- **Moteur IA interchangeable :** Fonctionne avec votre clé gratuite Gemini API (`0 %` quota IDE), Ollama 100 % hors ligne, l'API OpenAI/Anthropic ou une CLI par abonnement.

---

## 🌍 4. 12 langues, quotas `5h/1w`, signets de chat et confort quotidien

- **Traduction native de l'IDE en 12 langues (`0` clé) :** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`9 270+` termes d'interface et de plugin par langue, détection auto de l'OS, chargement différé dans IndexedDB).
- **Barres de quota `5h / 1w` toujours visibles** (par [@BasimovIF-AI](https://github.com/BasimovIF-AI)) : Barres en direct émeraude (`5h`) et indigo (`1w`) via `agy usage --json` juste à côté du sélecteur de modèle — synchronisation instantanée au changement de modèle.
- **[@Vldmrkh](https://github.com/Vldmrkh)** — correctif du hook `Stop` Claude Code ([crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)) et parseur incrémental **Kiro IDE** ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)).
- **Diagnostics et idées de la communauté :** **[@DiMaSta16](https://github.com/DiMaSta16)** (analyse Remote-SSH `remoteWindowSecurity.js`, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)), **[@Soodoqie](https://github.com/Soodoqie)** ([Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)), **[@kuko21061-prog](https://github.com/kuko21061-prog)** ([Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)) et **Nilesh Sharma** (`maxChars`).
- **Signets de chat locaux (`🔖`) :** Épinglez n'importe quel message avec un libellé en ligne juste à côté de votre curseur pour revenir aux décisions clés en 1 clic (strictement par chat, zéro encombrement).
- **Finitions du quotidien :** Préréglages de largeur de chat (`Std / 960px / 1200px / Full`), export Markdown `.md` en 1 clic, **Visite guidée interactive en 7 étapes** + `/guide` local en 12 langues, **AntiGravity Wrapped 2026** (13 diapositives locales + carte PNG respectueuse de la vie privée), persistance multi-écrans, restauration depuis la barre système Windows, ainsi que `codesign` et `mac_updater.cjs` sur macOS.

<details>
<summary>✨ Galerie : Spotlight « Nouveautés », aperçus en 12 langues et démonstration YouTube</summary>

![Nouveautés Spotlight v5.4](../assets/preview-spotlight-v54.png)

![Localisation multilingue RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Localisation multilingue KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Regarder la démonstration sur YouTube (12 langues)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🤖 Hub de modèles et 4 préréglages de moteurs prêts à l'emploi

Ouvrez **`(i) → Modèles`** pour combiner librement les moteurs (toutes les clés API restent locales avec les permissions `0600` ; Gemini/Gemma utilisent le streaming heartbeat en direct `:streamGenerateContent?alt=sse` avec cooldown automatique `408/503`) :

![Modèles et abonnements CLI](../assets/previews/fr/models-cli.webp)
*Hub de modèles avec pool gratuit Gemini API, Ollama 100 % hors ligne, découverte en direct des abonnements CLI et routage de tâches en tandem.*

| Préréglage | Ce que vous connectez | Quota IDE utilisé | Ce que vous obtenez |
| :--- | :--- | :---: | :--- |
| **1. Hors ligne sans clé** *(Par défaut)* | Rien | `0%` | Interface 12 langues, barres de quota `5h/1w`, recherche `<50 ms` FTS5 + Graphe, vecteurs ONNX (option), Radiographie du contexte, Signets, Wrapped 2026. |
| **2. Cloud gratuit (`0 %` quota IDE)** | Clé(s) gratuite(s) Google Gemini API | **`0%`** | Tout ce qui précède + Mémoire de projet Chronicle, Smart `/compact`, Decision Rerank en `~0.3 s`, heartbeat SSE en direct et pool multi-clés. |
| **3. PC local 100 % privé** | `Ollama` / `LM Studio` en local | `0%` | Mémoire IA complète, vecteurs sémantiques GPU (`bge-m3`/`qwen3-embedding`), Rerank hors ligne et Smart `/compact` — **0 octet ne quitte votre machine**. |
| **4. Tandem combiné *(Recommandé)*** | `Gemini Decision` gratuit + CLI par abonnement ou API | Minimal | Le radar gratuit en `0.4 s` filtre et réordonne ; votre meilleur modèle CLI/API ne s'active que sur les tours importants. |

---

## 🔄 Mises à jour fluides (Hot Backend Handoff) et canaux Stable / Beta

- **Hot Backend Handoff (zéro redémarrage) :** Les mises à jour du backend (`index.js`) et de CrossMem intégré passent le relais à chaud via le démon HTTP local (`~0.7 s`, zéro processus zombie, MCP stdio reste connecté) — **aucun redémarrage de l'IDE requis** pour les mises à jour backend.
- **Canaux Stable et Beta :** Tout le monde reste sur **Stable** (`main`) par défaut. Activez **`Info → Mises à jour bêta (accès anticipé)`** pour recevoir les préversions `beta` (également marquées `Pre-release` sur GitHub Releases).
- **Politique Spotlight discrète :** **`✨ Nouveautés`** reste toujours rouvrable depuis le menu Info et ne vous dérange jamais lors des correctifs, des bêtas ou le jour de la première installation.

---

## 🔒 Confidentialité, sécurité et architecture

- **100 % local, zéro télémétrie, zéro proxy :** Aucune base cloud, aucune interception OAuth ou de compte, aucun `eval`/`new Function`, serveurs strictement sur `127.0.0.1` avec vérifications Origin/CSRF et masquage automatique des secrets.
- **Lecture seule sur les bases de chats AntiGravity :** Ne modifie jamais les fichiers binaires `.db` ni les fichiers Protobuf de conversations AntiGravity. Consultez [`SECURITY.md`](../SECURITY.md) pour signaler une vulnérabilité en privé.

<details>
<summary>🗂️ Plan du dépôt</summary>

| Fichier / Dossier | Rôle |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Constructeur UI modulaire sans dépendance (synchronisé avec `version.json`) assemblant `localization_injected.js`. |
| [`locales/`](../locales/) | 11 packs de langues à chargement différé (`9 270+` termes chacun). |
| [`index.js`](../index.js) | Serveur MCP local, démon Hot Backend Handoff, mise à jour auto Stable/Beta, Radiographie du contexte, Recherche et API CrossMem sur `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Passerelle vers [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) intégré (projets natifs, fusion de branches, Chronicle, Smart `/compact`, pool CLI, Core Daemon unifié). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | Graphe de relations, vecteurs ONNX optionnels et client multimodal BYOK `gemini-decision-1`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | Patcheur `app.asar` sûr validé par V8, remplacement sans WMI à la fermeture depuis la barre système et utilitaire macOS vérifié par signature Google. |

</details>

---

## 💜 Soutenir le projet

Si **AntiGravity Features (Toolkit)** vous fait gagner du temps chaque jour, laissez une ⭐ **étoile sur GitHub** ou soutenez son développement :

[![Faire un don via Tribute Web](https://img.shields.io/badge/💳_Cartes_bancaires_(Monde_%26_CEI)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Faire un don via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cartes-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 Cartes bancaires (Web) :** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram (Cartes & Telegram Stars) :** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 Crypto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`) :** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Auteur et contributeurs

Créé par **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — prise en charge macOS, re-signature `codesign`, [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), idée de Wrapped 2026 et correctif de cache CDN.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — **Indicateur de quota de modèles** `5h / 1w` toujours visible via `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) et correctif CPU Windows sans WMI pour `exit_patcher.cjs` ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

Distribué sous licence [MIT License](../LICENSE).
