# 🚀 AntiGravity Features (Toolkit) — Multilingue, thèmes natifs, mémoire multi-IDE et suite IA pour Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Release](https://img.shields.io/github/v/release/WiseYaroslav28/antigravity-features-v2?color=3b82f6&label=release)](https://github.com/WiseYaroslav28/antigravity-features-v2/releases)
[![CrossMem](https://img.shields.io/github/v/release/WiseYaroslav28/crossmem?color=10b981&label=CrossMem)](https://github.com/WiseYaroslav28/crossmem/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-compatibilité-des-plateformes-et-ide-état-réel)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#-4-12-langues-thème-natif-de-lide-quotas-5h1w-et-confort-quotidien)
[![Hot Backend Handoff](https://img.shields.io/badge/Updates-Hot%20Backend%20Handoff%20(0%20Restart)-10b981.svg)](#-mises-à-jour-fluides-hot-backend-handoff-et-canaux-stable--bêta)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=ZRVDhSiAtB8)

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

> **Une boîte à outils modulaire 100 % locale pour Google AntiGravity 2.0 (Windows, macOS et Linux) intégrant CrossMem.**
> Prêt à l'emploi (`0` clé API) : interface complète AntiGravity `2.41.1` en 12 langues, l'ensemble des **127 plugins du Marketplace et 71 fichiers `README.md` de plugins** (`11 196` clés + 11 packs hors ligne à chargement paresseux avec garde-fou Anti-Frankenstein), synchronisation en direct de la palette **Thème natif de l'IDE / CrossMem par défaut**, recherche multi-IDE en `<50 ms` sur 5 IDE (plus analyse hors ligne PDF/DOCX/XLSX/Markdown et vecteurs CPU `EmbeddingGemma 2`), doubles barres de quota `5h/1w`, Context X-Ray, Signets locaux (chat principal et branches `/btw`), Wrapped 2026 et Autodiagnostic. En 60 secondes avec une clé Gemini API gratuite, un CLI IDE ou Ollama local : activez la **Mémoire de Projet IA (« Chronicle »)**, la **Consolidation au repos (« Tidy Memory »)**, le **Garde-fou proactif anti-contradictions** et **Smart `/compact` interactif**.

---

## 🧭 AntiGravity Features vs CrossMem — Lequel installer ?

- **Vous utilisez Google AntiGravity 2.0 ?** Installez **AntiGravity Features** ici même : [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) **est déjà intégré**, et l'installateur lance automatiquement la configuration unifiée de CrossMem ainsi que l'Assistant 60 secondes pour AntiGravity, Codex, Claude, OpenCode et Kiro.
- **Vous utilisez uniquement OpenAI Codex Desktop / CLI, Claude Code / Desktop, OpenCode, Kiro IDE ou Cursor** *(sans AntiGravity)* ? Installez plutôt [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) en version autonome : même cerveau `~/.crossmem/memory.db`, même interface 1-en-1, zéro dépendance à AntiGravity.

### ✨ Dernières nouveautés *(voir le journal complet dans [GitHub Releases](https://github.com/WiseYaroslav28/antigravity-features-v2/releases))*
- **AntiGravity `2.41.1` complet en 12 langues, 127 plugins et packs hors ligne paresseux pour 71 `README.md` :** Extension des 12 langues à **`11 196` clés statiques** (`locales/*.json` `rev 11`, couvrant AntiGravity `2.41.1`, le terminal, le Swarm Board et l'ensemble des **127 plugins du Marketplace**, y compris `plugin.json`, `suggestedPrompts`, `SKILL.md`, commandes et règles) plus **11 packs de langue hors ligne à chargement paresseux** (`locales/packs/pack-<lang>.json`, `419–603 Ko` chacun, mis en cache dans IndexedDB `rev 9`) avec **`1 043` modèles dynamiques sensibles au pluriel** et **`1 629` blocs préservant le formatage en ligne** pour tous les **71 fichiers `README.md` de plugins** et les liens texte enrichi de l'interface (zéro `innerHTML`, `<a>`/`<code>` cliquables, bascule à chaud en 0 ms vers l'anglais) ; ajout d'un **garde-fou Anti-Frankenstein** (les futurs README de plugins inconnus restent en anglais propre au lieu d'afficher des fragments mixtes), détection des cartes de plugins modales, correction des points de suspension Unicode (`Working…`), localisation russe de la zone de notification dans `app.asar` et `backendApiVersion 26`.
- **Day-1 `Gemini Decision 2` + double quota gratuit de 20K req/jour et UI unifiée sans scintillement :** Met à niveau Radar (`When2Call`), le reclassement de recherche (top-24), Smart `/compact` (`choice` + `confidence` calibrée + infobulle de justification `i`), le **Media Gate** multimodal, les audits de contradictions au repos et l'outil MCP `gemini_decide` de CrossMem intégré vers **`gemini-decision-2`** (`665 ms` contre `1 175 ms` sur 106 fiches, `1,77x` plus rapide) avec repli automatique vers **`gemini-decision-1`** (jusqu'à **20 000 req/jour gratuites par clé**) ; unifie les contrôleurs de Mémoire de Projet (zéro scintillement à l'ouverture), restaure les fenêtres depuis la barre système au second clic sur le raccourci et ajoute des interrupteurs de modules par IDE + l'option **`Off`** par tâche en 12 langues.
- **Palette de thème native AntiGravity, sélecteur en direct et raccourcis natifs macOS ([PR #30](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/30) et [crossmem#10](https://github.com/WiseYaroslav28/crossmem/pull/10) par [@MrRay57](https://github.com/MrRay57)) :** La barre supérieure, les fenêtres surgissantes, le Menu CrossMem, le logo, les libellés de statut, les dégradés et la bannière de profil s'adaptent désormais automatiquement aux couleurs et à l'accent (`--primary`) du thème clair/sombre actif d'AntiGravity, avec un sélecteur en direct en 12 langues **« Thème de l'IDE / CrossMem par défaut »** dans **Boutons et widgets** ; macOS affiche les raccourcis natifs `⌘⇧F` / `⌘Q` ; et CrossMem intégré détecte les versions récentes de Codex sur macOS dans `ChatGPT.app`.
- **Localisation unifiée à 100 % en 12 langues et courtier local d'inférence ONNX :** Suppression de tous les textes bilingues codés en dur dans les deux dépôts sous contrôle CI i18n strict (`11 196` clés de base UI/plugins d'AntiGravity + `11` packs hors ligne paresseux + chaque contrôle CrossMem en 12 langues), ajout d'une file FIFO ONNX partagée dans le Core Daemon (`127.0.0.1:39229`, minuteurs mis en pause en file) et d'un watchdog d'activité CLI en streaming, et promotion de Claude Code/Desktop de Bêta à Principal.
- **Prise en main unifiée en 60 secondes, sidecar MCP Remote-SSH et installateurs blindés :** `install.ps1` / `install.sh` exécutent désormais exactement le même pipeline de configuration CrossMem (`setup`, `index` hors ligne, `daemon start`, Assistant de configuration à la première installation) ; l'ajout d'une clé Gemini API gratuite active aussitôt la mémoire `every_turn` et le reclassement `gemini-decision-2` ; les fenêtres Remote-SSH (`--agy-backend=ssh`, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)) conservent le sidecar officiel `plugin://` MCP App sans contourner la sécurité Electron ; et les installateurs Windows/macOS durcissent `git fetch + reset --hard`, le redémarrage via Explorer COM `ShellWindows` hors des Job Objects, l'extraction de chemins longs `\\?\` et les mises à jour `curl` compatibles proxy ([Issues #25–#29](https://github.com/WiseYaroslav28/antigravity-features-v2/issues)).

<details>
<summary>📜 Étapes précédentes</summary>

- **Consolidation au repos (« Tidy Memory »), Garde-fou anti-contradictions et recherche hors ligne PDF/DOCX/XLSX :** Aperçu et nettoyage sécurisé de la mémoire avec **Annulation en 1 clic**, vérification des contradictions avec les règles épinglées via `gemini-decision-2`, analyse CPU hors ligne des PDF/DOCX/XLSX/HTML/CSV, préréglage **NVIDIA NIM**, **Wrapped 2026**, bannière de diagnostic en 12 langues dans la barre supérieure et rapports de bugs strictement **facultatifs** et doublement expurgés avec réponses anonymes bidirectionnelles du développeur.
- **EmbeddingGemma 2 (Gemma 4 · 8K), BGE-M3 1024d et menu `/smartcompact` en direct :** Recherche sémantique CPU par défaut mise à niveau vers `EmbeddingGemma 2` (`~180 Mo` `q4`, `768d`, `8K`) et `BGE-M3`, ajout du menu slash `/smartcompact` en direct avec transmission intégrale `KEEP / BRIEF / SILENTLY OMIT`, recherche de fiches GPU Ollama et séparation de la barre des tâches Windows 11 via `AppUserModelID` (`com.google.antigravity`).

</details>

---

## ⚡ Installation rapide (1 ligne)

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS et Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 Sans terminal (1 prompt dans le chat) · 🗑️ Désinstallation propre en 1 clic · 🍎 Astuce de signature Trousseau macOS</summary>

**Installation en 1 prompt dans le chat AntiGravity :**
- **Windows :** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux :** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**Désinstallation propre en 1 clic :** Ouvrez **Menu CrossMem → À propos → Désinstaller AntiGravity Features…**, ou exécutez :
- **Windows :** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux :** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

**Astuce Trousseau macOS ([PR #16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16) par [@MrRay57](https://github.com/MrRay57)) :** Créez un certificat racine local auto-signé de **Signature de code** nommé **`Antigravity Local`** dans Trousseau d'accès (Se fier → Signature de code → Toujours approuver) afin que macOS cesse de redemander l'accès aux dossiers Documents/Bureau/Téléchargements après les mises à jour d'AntiGravity.

</details>

> **🛟 Disparu après une mise à jour officielle d'AntiGravity ?**  
> Vos paramètres, signets, clés API et `~/.crossmem/memory.db` ne sont **jamais effacés**. Ouvrez AntiGravity, attendez ~30 secondes que le service MCP prépare `app.asar.patched`, puis **quittez complètement AntiGravity depuis la zone de notification** (`⌘Q` sur macOS / clic droit sur l'icône système → **Quit** sur Windows) et rouvrez-le : il s'auto-répare automatiquement.

---

## 🚦 Algorithme de premier lancement (ce qui marche immédiatement vs configuration IA en 60s)

| Couche | Clé API / IA requise ? | Ce qui fonctionne |
| :--- | :---: | :--- |
| **Prêt à l'emploi (immédiat)** | **Non (`0` clé)** | Interface complète AntiGravity `2.41.1` en 12 langues, l'ensemble des **127 plugins et 71 fichiers `README.md`** (`11 196` clés + 11 packs hors ligne paresseux), adaptation en direct **Thème natif de l'IDE / CrossMem par défaut**, recherche multi-IDE en `<50 ms` (`FTS5` + Graphe + CPU `EmbeddingGemma 2`), indexation hors ligne **PDF/DOCX/XLSX/Markdown**, doubles barres de quota `5h/1w`, Context X-Ray (`%`), Signets chat principal + `/btw`, préréglages de largeur de chat, Wrapped 2026 et Autodiagnostic. |
| **Mémoire IA et compactage (configuration 60s)** | **Oui** *(Gemini API gratuite, CLI IDE ou Ollama local)* | **Mémoire de Projet automatique (« Chronicle »)** capturant et injectant les fiches projet sur 5 IDE, **Consolidation au repos (« Tidy Memory »)**, **Garde-fou proactif anti-contradictions**, **Smart `/compact` interactif** et **Reclassement de précision** en `~0,3 s` (`gemini-decision-2` + repli `gemini-decision-1`). |

### Premier démarrage étape par étape
1. **Lancez l'installateur et redémarrez AntiGravity une fois :** L'installateur configure automatiquement AntiGravity + CrossMem (`setup`, `index` hors ligne initial, `daemon start`), ajoute la barre supérieure (`[🔍][📝][🔖][██%][i][EN|RU]`) et ouvre l'**Assistant de configuration** lors d'une première installation.
2. **Choisissez votre mode dans l'Assistant de configuration :**
   - **Mémoire automatique *(Recommandé)* :** Collez une **clé Google Gemini API gratuite** (`0 %` de quota AntiGravity, débloque la mémoire automatique + jusqu'à `20 000 req/jour` gratuites via `gemini-decision-2` + repli `gemini-decision-1` pour le reclassement, le Radar `When2Call` et le garde-fou anti-contradictions en 30s), OU sélectionnez un **abonnement CLI IDE** détecté (`agy`, `codex`, `claude`, `gemini`), OU connectez **Ollama / LM Studio local** (`>= 8B`, 100 % privé).
   - **À la demande :** La mémoire n'est chargée que sur demande via MCP.
   - **Recherche et widgets uniquement (`0` clé) :** Maintient la recherche CPU locale, l'interface en 12 langues, les quotas et les signets en marche sans aucune invite de configuration IA.

![Assistant de configuration 60 secondes AntiGravity Features (fr)](../assets/previews/fr/wizard.webp)
*Assistant unifié en 3 étapes (affiché avec le Thème natif de l'IDE) : choisissez la portée de votre IDE, la langue et le mode de fonctionnement en moins d'une minute.*

3. **Personnalisez l'apparence et les widgets à tout moment :** Ouvrez le **Menu CrossMem** (bouton `i` dans la barre supérieure) → **Boutons et widgets** pour masquer ou afficher n'importe quel bouton de la barre supérieure ou basculer en direct entre **Thème de l'IDE** (hérite du thème et de la couleur d'accent actifs d'AntiGravity) et **CrossMem par défaut** (émeraude classique).

![Menu AntiGravity Features en thème natif (fr)](../assets/previews/fr/menu.webp)
*Le Menu CrossMem repensé dans AntiGravity (Thème natif de l'IDE) : « Mémoire automatique active », Boutons et widgets, Langue, Modèles et clés, Diagnostics, Mises à jour, Wrapped 2026 et Assistant de configuration.*

![Boutons et sélecteur de thème en direct AntiGravity Features (fr)](../assets/previews/fr/widgets-theme.webp)
*Paramètres Boutons et widgets : activez/désactivez chaque contrôle de la barre supérieure, les signets de chat et les barres de quota, et basculez en direct entre Thème natif de l'IDE et CrossMem par défaut.*

---

## 🔍 1. Recherche multi-IDE en 4 couches (`Ctrl+Shift+F` / `⌘⇧F`) et documents locaux

**Pourquoi c'est indispensable :** Appuyez sur `Ctrl+Shift+F` (`⌘⇧F` sur macOS) pour chercher **dans chaque conversation, fiche de Mémoire de Projet et fichier local `PDF / DOCX / XLSX / Markdown` sur AntiGravity, Codex, Claude, OpenCode et Kiro en `<50 ms`** — sans brûler vos tours d'abonnement à fouiller des journaux bruts.
- **Couche 1 (`FTS5 BM25+`) + Couche 2 (`Graphe de relations`, `~3 ms`) :** Recherche instantanée par mots-clés et graphe de fichiers/symboles (`0` clé, 100 % hors ligne).
- **Couche 3 (Vecteurs sémantiques partagés via courtier ONNX) :** Recherche par sens et synonymes dans les discussions et fiches mémoire (`EmbeddingGemma 2` `180 Mo` CPU par défaut, `BGE-M3 1024d` CPU, `Ollama GPU` ou `Gemini API`).
- **Couche 4 (Reclassement de précision) :** Réordonne le top 24 des résultats avec **`gemini-decision-2` gratuit (`~0,3 s`, `0` token de sortie, repli automatique vers `gemini-decision-1`)**, **`Ollama` hors ligne** ou un **LLM par API** rapide (ne consomme jamais les quotas CLI `5h/1w`).

![Recherche multi-IDE en 4 couches AntiGravity Features (fr)](../assets/previews/fr/search.webp)
*Recherche multi-IDE en `<50 ms` couvrant les fiches mémoire, les messages de discussion multi-IDE et les fichiers indexés `PDF / DOCX / Markdown` avec filtres complets de source et d'interlocuteur.*

---

## 🧠 2. Mémoire de Projet « Chronicle », consolidation au repos et branches de chat

**Pourquoi c'est indispensable :** Les nouveaux chats oublient l'architecture de la veille, et les discussions géantes enterrent les règles sous des journaux d'outils. Propulsé par [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) intégré, **Chronicle** maintient des fiches vivantes sur **3 plans économes en tokens** (`Focus` faits complets L3 · `Background` 1–2 lignes · `Later` titre seul `~0` token · `Archive` `0` token, réveillé automatiquement dès que vous réévoquez un ancien sujet).
- **Projets natifs et isolation autonome :** Lit les vrais identifiants de projet sur les 5 IDE (sûr pour 0 dossier, multi-dossiers et dossiers partagés). Les chats sans projet restent strictement isolés (`🔒 Chat autonome`) tant qu'ils ne sont pas liés.
- **Consolidation au repos (« Tidy Memory ») + Annulation en 1 clic :** Archive sans risque les plans terminés, fusionne les doublons, resserre les résumés verbeux, audite les contradictions/défauts obsolètes et signale les `linked_files` absents du disque sans entamer les quotas CLI.
- **Garde-fou proactif anti-contradictions :** Repère les conflits avec les règles épinglées et les pistes ayant déjà échoué via `gemini-decision-2` (`~98–99 %` de précision, repli automatique vers `gemini-decision-1`).
- **Branches de chat et « Fusionner la branche » :** Testez des hypothèses risquées en privé, puis arbitrez les conflits fiche par fiche avant d'intégrer le résultat dans la mémoire partagée du projet.

![Mémoire de Projet Chronicle AntiGravity Features (fr)](../assets/previews/fr/memory.webp)
*Mémoire de Projet dans AntiGravity : « Mémoire automatique », « Ce que voit l'IA », bascule `Projet / Ce chat`, compteurs de plans `Focus / Background / Later / Archive`, filtre 5 IDE, règles épinglées et « Fusionner la branche ».*

---

## ✂️ 3. Smart `/compact` interactif et Context X-Ray en direct (`<4 ms`)

**Pourquoi c'est indispensable :** L'auto-compactage intégré résume silencieusement en arrière-plan et supprime souvent des règles essentielles.
- **Context X-Ray en direct (`<4 ms`) :** Jauge compacte dans la barre supérieure (`42 %`) + répartition (`Base / Chat / Outils / Médias`), modèle actif, taux de succès du cache et seuil d'alerte personnalisable (`50 %–95 %`).
- **Smart `/compact` interactif et menu slash `/smartcompact` :** Tapez `/sm` ou cliquez sur la barre de contexte pour extraire des thèses atomiques + des descriptions média `L0` paresseuses, consultez la **justification `i` de la recommandation** par sujet, choisissez **`Keep / Brief / Drop`** avec aperçu des économies en direct (`75–89 %`) et déclenchez un compactage propre ou un transfert sans perte.

![Smart Compact interactif AntiGravity Features (fr)](../assets/previews/fr/compact.webp)
*Smart `/compact` interactif : jauge d'économies en direct `84.2k → 14.2k (≈−83 %)`, modèle actif routé, étiquettes de sujet en couleur et tri `Keep / Brief / Drop` par sujet.*

---

## 🌍 4. 12 langues, thème natif de l'IDE, quotas `5h/1w` et confort quotidien

- **Traduction native de l'IDE, de 127 plugins et de 71 `README.md` en 12 langues (`0` clé) :** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`11 196` clés de base + `11` packs hors ligne paresseux avec `1 043` modèles dynamiques sensibles au pluriel et `1 629` blocs préservant le formatage en ligne, garde-fou Anti-Frankenstein pour les plugins inconnus, détection auto de l'OS, cache IndexedDB `rev 9`, 100 % vérifié en CI).
- **Thème natif de l'IDE en direct et sélecteur :** S'adapte automatiquement à chaque thème clair et sombre d'AntiGravity (y compris les couleurs d'accent personnalisées), avec bascule en 1 clic vers l'émeraude classique de CrossMem quand vous le souhaitez.
- **Barres de quota modèle `5h / 1w` toujours visibles** (par [@BasimovIF-AI](https://github.com/BasimovIF-AI)) : Barres en direct d'utilisation `5h` et `1w` juste à côté du sélecteur de modèle, synchronisées instantanément lors d'un changement de modèle.
- **Signets locaux de discussion (`🔖`) :** Marquez les prompts et réponses clés à la fois dans le chat principal et dans les branches latérales `/btw` pour y sauter en 1 clic.
- **Finitions au quotidien :** Préréglages de largeur de chat (`Std / 960px / 1200px / Complet`), export Markdown `.md` en 1 clic, résumé multi-IDE **Wrapped 2026**, séparation dans la barre des tâches Windows 11 via `AppUserModelID`, restauration depuis la zone de notification, sidecar MCP officiel `plugin://` sous Remote-SSH et `codesign` + `mac_updater.cjs` pour macOS.

<details>
<summary>✨ Galerie : Localisation d'AntiGravity en 12 langues et visite guidée YouTube</summary>

![Localisation multilingue RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Localisation multilingue KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Voir la présentation sur YouTube (12 langues)](https://img.youtube.com/vi/ZRVDhSiAtB8/maxresdefault.jpg)](https://www.youtube.com/watch?v=ZRVDhSiAtB8)

</details>

---

## 🤖 4 préréglages moteur prêts à l'emploi

| Préréglage | Ce que vous connectez | Quota IDE utilisé | Ce que vous obtenez |
| :--- | :--- | :---: | :--- |
| **1. Hors ligne sans clé** *(Par défaut)* | Rien | `0 %` | Interface 12 langues, Thème natif, barres de quota `5h/1w`, recherche `<50 ms` FTS5 + Graphe + CPU `EmbeddingGemma 2`, indexation PDF/DOCX/XLSX, Context X-Ray, Signets, Wrapped 2026. |
| **2. Cloud gratuit (`0 %` quota IDE)** | Clé(s) gratuite(s) Google Gemini API | **`0 %`** | Tout ce qui précède + Mémoire de Projet Chronicle, Tidy Memory, Garde-fou anti-contradictions, Smart `/compact`, reclassement `gemini-decision-2` en `~0,3 s` (jusqu'à `20 000 req/jour` avec repli `gemini-decision-1`), battement SSE en direct et pool multi-clés. |
| **3. PC local 100 % privé** | `Ollama` / `LM Studio` local (`>= 8B`) | `0 %` | Mémoire IA complète, vecteurs sémantiques GPU (`bge-m3` / `qwen3-embedding`), reclassement hors ligne et Smart `/compact` — **0 octet ne quitte votre machine**. |
| **4. Tandem combiné *(Recommandé)*** | `Gemini Decision` gratuit + CLI d'abonnement (`agy`/`codex`/`claude`) ou API (`NVIDIA NIM` / OpenAI / Anthropic) | Minimal | Le radar gratuit de `0,4 s` gère le filtrage et le reclassement ; votre modèle le plus puissant n'intervient que sur les tours d'architecture importants via le pool CLI multiplexé à chaud. |

---

## 🖥️ Compatibilité des plateformes et IDE (état réel)

| Cible | Statut | Détails |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **Vérifié** | Testé au quotidien : interface complète d'AntiGravity, Hot Backend Handoff, restauration depuis la barre système, `exit_patcher` via Explorer COM, barre supérieure sans patch Codex et widget OpenCode. |
| **macOS** | ✅ **Vérifié** | Vérifié en direct sur de vrais Mac (`codesign`, `mac_updater.cjs`, raccourcis natifs `⌘⇧F`/`⌘Q` et prise en charge Codex dans `ChatGPT.app` par [@MrRay57](https://github.com/MrRay57)). |
| **Linux** | ✅ **Testé en CI** | Installation complète, build et suite E2E Playwright sous Chromium headless vérifiés sur `ubuntu-latest` *(l'application Codex Desktop est réservée à Win/macOS)*. |
| **Google AntiGravity 2.0** | ✅ **Principal** | Intégration native complète, traduction DOM/plugins en 12 langues, Thème natif de l'IDE, signets `/btw`, sidecar MCP `plugin://` sous Remote-SSH et Autodiagnostic. |
| **Codex, Claude et OpenCode** | ✅ **Principal** | CrossMem intégré partage `~/.crossmem/memory.db` et exactement la même interface 1-en-1 sur Codex, Claude Code/Desktop et OpenCode. |
| **Kiro IDE / CLI** | 🧪 **Bêta** | Parseur incrémental `~/.kiro/sessions/`, MCP et hooks via CrossMem intégré ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2) par [@Vldmrkh](https://github.com/Vldmrkh)). |

---

## 🔄 Mises à jour fluides (Hot Backend Handoff) et canaux Stable / Bêta

- **Hot Backend Handoff (zéro redémarrage) :** Le backend (`index.js`) et les mises à jour de CrossMem intégré basculent à chaud via le daemon HTTP local (`~0,7 s`, zéro processus zombie, le stdio MCP reste connecté).
- **Canaux Stable vs Bêta :** Tout le monde reste sur **Stable** (`main`) par défaut. Basculez dans **Menu CrossMem → Mises à jour** pour tester les préversions `beta` en avance.
- **100 % local et privé :** Aucune base cloud, aucune télémétrie, serveurs exclusivement sur localhost `127.0.0.1` avec contrôles Origin/CSRF, lecture seule sur les fichiers binaires `.db`/Protobuf d'AntiGravity et rapports de diagnostic doublement expurgés strictement facultatifs. Voir [`SECURITY.md`](../SECURITY.md).

<details>
<summary>🗂️ Carte du dépôt</summary>

| Fichier / Dossier | Rôle |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Constructeur d'UI modulaire sans dépendance (synchronisé sur `version.json`) assemblant `localization_injected.js`. |
| [`locales/`](../locales/) | 10 dictionnaires de base (`11 196` clés chacun) + [`locales/packs/`](../locales/packs/) (11 packs hors ligne paresseux avec `1 043` modèles sensibles au pluriel et `1 629` blocs pour 71 README de plugins, vérifiés à 100 % en CI). |
| [`index.js`](../index.js) | Serveur MCP local, daemon Hot Backend Handoff, mise à jour auto Stable/Bêta, Context X-Ray, Recherche et API CrossMem sur `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Passerelle intégrée [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) (projets natifs, fusion de branches, Chronicle, Smart `/compact`, courtier ONNX, Core Daemon unifié). |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | Patcheur `app.asar` sûr validé par V8, échangeur à la fermeture depuis la barre système lancé par Explorer et outil de mise à jour macOS vérifié par signature Google. |

</details>

---

## 💜 Soutenir et faire un don

Si **AntiGravity Features (Toolkit)** vous fait gagner du temps chaque jour, laissez une ⭐ **GitHub Star** ou soutenez le développement :

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 Cartes bancaires (Web) :** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram (Cartes et Telegram Stars) :** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 Crypto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`) :** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Auteur et contributeurs

Créé par **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — prise en charge macOS, `codesign` persistant dans le Trousseau et [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8), [#16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16)), palette de thème native AntiGravity en direct et raccourcis macOS ([PR #30](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/30)), détection Codex dans `ChatGPT.app` sur macOS ([crossmem#10](https://github.com/WiseYaroslav28/crossmem/pull/10)), idée Wrapped 2026 et correctif de cache CDN.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — **Indicateur de quota modèle** `5h / 1w` toujours visible via `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) et correctif CPU sans WMI sous Windows pour `exit_patcher.cjs` ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).
- **[@Vldmrkh](https://github.com/Vldmrkh)** — correctif du hook `Stop` de Claude Code dans CrossMem ([crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)), parseur incrémental **Kiro IDE** ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)) et recherche sémantique de fiches / Radar GPU Ollama ([crossmem#8](https://github.com/WiseYaroslav28/crossmem/issues/8)).
- **Diagnostics de la communauté et idées :** **[@DiMaSta16](https://github.com/DiMaSta16)** (analyse de `remoteWindowSecurity.js` sous Remote-SSH, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)), **[@Soodoqie](https://github.com/Soodoqie)** (routage local `OpenAI / Ollama` par tâche, [Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)), **[@kuko21061-prog](https://github.com/kuko21061-prog)** (encodage CP1251 du menu contextuel Windows, [Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)) et **Nilesh Sharma** (budget `maxChars` de lecture des tours).

Sous [Licence MIT](../LICENSE).
