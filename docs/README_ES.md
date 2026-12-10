# 🚀 AntiGravity Features (Toolkit) v5.6 — 12 idiomas, memoria multi-IDE y suite de IA para Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.6.0-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.8.0-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-instalación-rápida-1-línea)
[![Languages](https://img.shields.io/badge/idiomas-12%20(autodetección%20del%20SO)-8b5cf6.svg)](#-12-idiomas-tour-de-7-pasos-barras-de-cuota-y-wrapped-2026)
[![Hot Backend Handoff](https://img.shields.io/badge/Actualizaciones-Hot%20Backend%20Handoff%20(sin%20reinicio)-10b981.svg)](#-actualizaciones-sin-reinicio-hot-backend-handoff-y-canales-stable--beta)
[![Donate Tribute](https://img.shields.io/badge/💜_Apoyar-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20idiomas)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 Idiomas del README (12):</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <strong>Español</strong> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_TR.md">Türkçe</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a>
</p>

> **Una suite modular ligera y 100 % local de interfaz, memoria multi-IDE y productividad con IA para Google AntiGravity 2.0 (Windows, macOS y Linux).**
> Funciona al instante con **0 claves API** (12 idiomas, búsqueda multi-IDE en `<50 ms`, barras de cuota `5h/1w`, Rayos X de contexto, marcadores, Wrapped 2026) — y desbloquea la **Memoria de Proyecto «Chronicle»**, **ramas de chat con fusión de conflictos**, **Smart `/compact`** y un **tándem multimodelo / CLI de suscripción** en cuanto conectas una clave gratuita de Google Gemini API, un CLI de suscripción o Ollama local.

---

## 🧭 Índice
1. [Instalación rápida (1 línea)](#-instalación-rápida-1-línea)
2. [Qué funciona al instante (0 claves) vs. IA opcional](#-qué-funciona-al-instante-0-claves-vs-ia-opcional)
3. [Vistas previas de la interfaz (v5.6 + CrossMem v1.8)](#-vistas-previas-de-la-interfaz-v56--crossmem-v18)
4. [Memoria de Proyecto «Chronicle», proyectos nativos y ramas de chat](#-memoria-de-proyecto-chronicle-proyectos-nativos-y-ramas-de-chat)
5. [Experiencia compartida 1 a 1 en Codex y Claude (CrossMem v1.8)](#-experiencia-compartida-1-a-1-en-codex-y-claude-crossmem-v18)
6. [Centro de modelos, suscripciones CLI en vivo y SSE Heartbeat](#-centro-de-modelos-suscripciones-cli-en-vivo-y-sse-heartbeat)
7. [Smart `/compact` y Rayos X de contexto (Context X-Ray)](#-smart-compact-y-rayos-x-de-contexto-context-x-ray)
8. [Búsqueda híbrida de chats en 4 capas (`Ctrl+Shift+F`)](#-búsqueda-híbrida-de-chats-en-4-capas-ctrlshiftf--f)
9. [12 idiomas, tour de 7 pasos, barras de cuota y Wrapped 2026](#-12-idiomas-tour-de-7-pasos-barras-de-cuota-y-wrapped-2026)
10. [Actualizaciones sin reinicio (Hot Backend Handoff) y canales Stable / Beta](#-actualizaciones-sin-reinicio-hot-backend-handoff-y-canales-stable--beta)
11. [Privacidad, seguridad y arquitectura](#-privacidad-seguridad-y-arquitectura)
12. [Apoyo, colaboradores y licencia](#-apoyar-el-proyecto-y-donar)

---

## ⚡ Instalación rápida (1 línea)

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS y Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 ¿Prefieres evitar la terminal? Pega 1 solo mensaje directamente en el chat de AntiGravity</summary>

- **Windows:** `Instala AntiGravity Features (Toolkit) desde https://github.com/WiseYaroslav28/antigravity-features-v2 ejecutando en PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Instala AntiGravity Features (Toolkit) desde https://github.com/WiseYaroslav28/antigravity-features-v2 ejecutando en bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

</details>

<details>
<summary>🗑️ Desinstalación limpia en 1 clic</summary>

Abre el menú **`(i)` → Info → Desinstalar AntiGravity Features…**, o ejecuta:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 ¿Desapareció tras una actualización oficial de AntiGravity (p. ej. `44.9.1`)?**  
> Tus ajustes, marcadores, claves API y `~/.crossmem/memory.db` **nunca se borran**. Abre AntiGravity, espera ~30 segundos mientras el servicio MCP en segundo plano prepara `app.asar.patched`, luego **cierra AntiGravity por completo desde la bandeja del sistema** (clic derecho en el icono de la bandeja → **Salir**) y vuelve a abrirlo — se repara automáticamente.

---

## 🚦 Qué funciona al instante (0 claves) vs. IA opcional

| Módulo / Función | Por defecto | ¿Requiere clave / IA? | Node.js |
| :--- | :---: | :---: | :---: |
| **Localización de la UI a 12 idiomas** (`9 270+` términos/idioma, autodetección del SO) | ✅ **Activado** | No (`0` claves) | `20+` |
| **Barras duales de cuota `5h / 1w`** mediante `agy usage --json` (por [@BasimovIF-AI](https://github.com/BasimovIF-AI)) | ✅ **Activado** | No (`0` tokens) | `20+` |
| **Búsqueda flexible multi-IDE** (`Ctrl+Shift+F`: `Todos / Proyecto / Chat actual` + multiselección `AGY · Codex · Claude` + `FTS5` + grafo de relaciones) | ✅ **Activado** | No (`0` claves) | `20+` *(multi-IDE `22.5+`)* |
| **Rayos X de contexto**, **Marcadores**, **Ancho de chat**, **Exportación `.md` en 1 clic** | ✅ **Activado** | No (`0` claves) | `20+` |
| **Tour interactivo de 7 pasos** + **`/guide` local** + **Wrapped 2026** | ✅ **Activado** | No (`0` claves) | `20+` |
| **Hot Backend Handoff** + selector de canales **Stable / Beta** | ✅ **Activado** | No (`0` claves) | `20+` |
| **Memoria de Proyecto «Chronicle» (BETA)** — proyectos nativos, ramas de chat, fusión de conflictos, hook delta | ⚪ **Opcional** | 🤖 Gemini API gratuita (`0%` cuota del IDE), CLI u Ollama | `>= 22.5.0` |
| **Smart `/compact` (BETA)** — triaje de tesis con IA, resúmenes multimedia `L0` y Handoff sin pérdida | ⚪ **Opcional** | 🤖 Gemini API gratuita, CLI, Ollama, OpenAI o Claude | `>= 22.5.0` |
| **Vectores semánticos y Rerank** (`ONNX CPU` / `Ollama GPU` / `Gemini API` + Rerank `Decision / Ollama / API LLM`, perfiles por IDE) | ⚪ **Opcional** | No para ONNX/Ollama (`0 MB` hasta activarlo) | `20+` |

---

## 🖼️ Vistas previas de la interfaz (v5.6 + CrossMem v1.8)

*(Todas las capturas se generaron en vivo sobre espacios de trabajo de demostración sintéticos — cero datos personales.)*

### Memoria de Proyecto «Chronicle» + tooltips `?` detallados en cada ajuste
![Memoria Chronicle y tooltips detallados](../assets/previews/es/chronicle.webp)

### Búsqueda híbrida flexible (`Ctrl+Shift+F`: `Todos / Proyecto / Este chat` + `AGY · Codex · Claude`)
![AntiGravity Features v5.6 Search (es)](../assets/previews/es/search.webp)

### Etapa 2: fusión de rama de chat y resolución por conflicto
![Fusión de rama y resolución de conflictos](../assets/previews/es/branch-merge.webp)

### Centro de modelos, suscripciones CLI en vivo y enrutamiento en tándem
<table><tr><td width="50%"><img src="../assets/previews/es/search-settings.webp" alt="AntiGravity Features v5.6 Search Settings (es)" /></td><td width="50%"><img src="../assets/previews/es/models-cli.webp" alt="Modelos y suscripciones CLI" /></td></tr></table>

### Interfaz unificada CrossMem v1.8 1 a 1 dentro de Codex y Claude (barra superior fija)
![Interfaz unificada CrossMem 1 a 1](../assets/previews/es/crossmem-unified.webp)

<details>
<summary>✨ Spotlight «Novedades en v5.6 + CrossMem v1.8», interfaz multilingüe y video recorrido (12 idiomas)</summary>

![Novedades Spotlight v5.4](../assets/preview-spotlight-v54.png)

![Localización multilingüe RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Localización multilingüe KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Ver recorrido en YouTube (12 idiomas)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🧠 Memoria de Proyecto «Chronicle», proyectos nativos y ramas de chat

Impulsado por el motor integrado [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) (`~/.crossmem/memory.db`, SQLite WAL), Chronicle conserva memoria estructurada y persistente entre sesiones sin inflar tu ventana de contexto:

- **Registro nativo de proyectos del IDE (por Project ID):** lee las entidades de proyecto nativas directamente desde AntiGravity (`agy:<uuid>` vía `~/.gemini/config/projects/*.json` + `conversation_summaries.db`) y Codex (`codex:<uuid>` vía `.codex-global-state.json`). Admite **proyectos sin carpetas (0 carpetas)**, **proyectos multicarpeta** y **proyectos distintos que comparten la misma carpeta** (nunca fusiona dos proyectos separados dentro del mismo IDE). Los directorios temporales de Codex (`new-chat-*`, UUID sueltos) se ocultan automáticamente.
- **Vinculación automática multi-IDE y enlaces manuales:** conecta proyectos equivalentes estrictamente **entre IDEs diferentes** (`AntiGravity ↔ Codex ↔ Claude`) por rutas compartidas o remotes de Git coincidentes — además de controles manuales de **Vincular / Desvincular** directamente en el panel del proyecto.
- **Aislamiento estricto de chats independientes (`🔒 Chat independiente`):** los chats sin proyecto (`global-unassigned` / `outside-of-project`) permanecen estrictamente aislados uno por uno de forma predeterminada — cero fugas entre chats y cero insignias fantasma de otros IDEs. Puedes vincular cualquier chat independiente a un proyecto existente o a uno nuevo de 0 carpetas (`manual_project_lock = 1`), o pulsar **«🚀 Migrar a chat de proyecto»** (usa el servicio oficial `ConversationService/CreateConversation` o copia un resumen Handoff sin pérdida — **sin modificar nunca los archivos binarios `.db`/Protobuf de AntiGravity**).
- **Ramas de chat y «↗ Fusionar rama (N)»:** dentro de cualquier proyecto real, aísla trabajo experimental en una **Rama de chat**. Cuando estés listo, haz clic en **«↗ Fusionar rama (N)»** para previsualizar solapamientos o conflictos y resolver cada tarjeta por separado (`Reemplazar tarjeta del proyecto`, `Conservar ambas`, `Mantener tarjeta del proyecto` u `Omitir`) con historial completo de revisiones y enlaces `supersedes`.
- **Memoria en 3 planos sin pérdida e inyección delta:** `Enfoque` (hechos canónicos L3 completos, objetivo, archivos) · `Fondo` (resumen de 1–2 líneas) · `Más tarde` (solo título, `~0` tokens) · `Archivo` (`0` tokens, reactivado al mencionarse). Los turnos sin cambios inyectan **0 tokens extra**; el hook `Stop` actualiza las tarjetas casi en tiempo real; los cristalizadores automáticos **nunca fijan tarjetas por sí solos**.
- **Tooltips `?` detallados al pasar el cursor o enfocar:** cada ajuste del panel de Chronicle (`Registrar + enviar al agente`, `Cada turno`, `Inicio de sesión`, `Esperar hasta 3s`, `Solo registrar`, `Construir desde todo el historial`, `Pausar`, `Rama de chat`, `Fusionar rama`) incluye un tooltip `?` claro y localizado que explica qué hace, cuánto cuesta y qué necesita.

---

## 🔗 Experiencia compartida 1 a 1 en Codex y Claude (CrossMem v1.8)

Trabaja entre AntiGravity, Codex Desktop y Claude Desktop/Code sin fricción mental:
- **Interfaz idéntica 1 a 1 con barra superior fija:** la MCP App (SEP-1865), el Sidecar y la WebUI de CrossMem comparten un único motor con una barra fija que replica la barra de AntiGravity Features (`🔍 Buscar · 📝 Memoria · ✂️ /compact · 🖼️ Medios · ⚙️ Menú · ✨ · 12 idiomas`).
- **Vinculación estricta al chat activo:** al abrirse en Codex o Claude, CrossMem se enlaza estrictamente a la conversación y al proyecto activos de ese IDE — **nunca filtra la sesión activa de AntiGravity hacia Codex**.
- **Lanzamiento en 1 clic:** tarjeta de skill `$crossmem` o `/prompts:crossmem` en Codex, `/crossmem` en Claude.

---

## 🤖 Centro de modelos, suscripciones CLI en vivo y SSE Heartbeat

Abre **`(i) → Modelos`** para conectar cualquier combinación de motores (las claves API se guardan estrictamente en local con permisos `0600`):

| Motor | Cuota del IDE usada | Ventajas | Ideal para |
| :--- | :---: | :--- | :--- |
| **Modo sin conexión** *(por defecto)* | `0%` | Búsqueda en `<50 ms`, grafo de relaciones, 12 idiomas, barras de cuota | Todo el mundo nada más instalar |
| **Google Gemini API gratuita (BYOK)** | **`0%` cuota del IDE** | Pool multiclave, contador `RPD / RPM` en hora del Pacífico, autocascada (`3.5 Flash Lite → 3.1 Flash Lite → Gemma 4`) + `gemini-decision-1` (`0` tokens de salida) | La mejor opción gratuita para Chronicle y `/compact` |
| **OpenAI-compat. / PC local / Anthropic** | `0%` cuota del IDE | Ollama, LM Studio, OpenRouter, NVIDIA NIM, DeepSeek, Claude API | Privacidad local o APIs en la nube propias |
| **CLI de suscripción (`agy`, `codex`, `claude`, `gemini`)** | Usa cuota local `5h/1w` | Autodescubrimiento en vivo de modelos (cero IDs obsoletos fijos) + pool de brokers precalentado | Máxima calidad de razonamiento sin claves API |
| **Tándem combinado *(Recomendado)*** | Mínima | `gemini-decision-1` gratuito hace radar/filtrado (`0.4s`, `0%` cuota del IDE); el CLI/API potente solo actúa en turnos relevantes | El mejor equilibrio entre velocidad, precisión y cuota |

- **Streaming SSE con Heartbeat en vivo (`:streamGenerateContent?alt=sse`):** las respuestas largas de Gemini/Gemma permanecen activas mientras sigan llegando fragmentos, mientras que las peticiones realmente colgadas se cancelan rápido y conmutan al instante.
- **Cooldown automático ante `408 / 503`:** los modelos sobrecargados entran en reposo automáticamente y enrutan de forma limpia al siguiente modelo sano de la cascada.

---

## ✂️ Smart `/compact` y Rayos X de contexto (Context X-Ray)

- **Rayos X de contexto local (`<4 ms`):** barra miniaturizada opcional en la barra superior (`[ ▓▓▓░░ 24% ]`) + desglose (`Base / Chat / Herramientas / Medios`), modelo activo, tasa de aciertos de caché y alerta automática configurable (`50%–95%`).
- **Smart `/compact` (BETA):** analiza tu conversación con tu motor de IA conectado, extrae tesis atómicas + descripciones diferidas de medios `L0` con enlaces, te deja elegir `Conservar completo / 1 línea / Descartar` por tema y activa limpiamente el `/compact` nativo de AntiGravity — o copia un prompt **Handoff** sin pérdida para un chat nuevo.

---

## 🔍 Búsqueda híbrida de chats en 4 capas (`Ctrl+Shift+F` / `⌘⇧F`)

- **Filtros flexibles multialcance y multi-IDE directamente dentro de `Ctrl+Shift+F`:** alterna al instante entre **`Todos los chats | Proyecto | Chat actual`**, combina cualquier conjunto de IDEs (**`AGY · Codex · Claude`**), filtra por **`Todos | Tú | IA`** + **`☑ Subagentes`** y previsualiza o copia en línea el contexto de turnos externos de Codex/Claude.
- **Perfiles de búsqueda por IDE + índice vectorial compartido en el PC:** configura `BM25+`, `Grafo`, `Vectores IA` y `Rerank` de forma independiente por IDE con **`Aplicar a todos los IDEs`**, respaldado por un único índice vectorial compartido en todo el equipo y guía **Narrow-First** en `SKILL.md` para agentes.
1. **Capa 1 — SQLite `FTS5 BM25+` (~15–50 ms):** siempre activa, lematización RU/EN, multi-IDE (`AntiGravity + Codex + Claude`).
2. **Capa 2 — Grafo de relaciones local (~3 ms):** vincula sesiones por archivos editados, símbolos de código y citas `conversation://`.
3. **Capa 3 — Vectores semánticos opcionales (`ONNX CPU` / `Ollama GPU` / `Gemini API`):** `0 MB` hasta activarlos; soporta `e5-small` / `EmbeddingGemma 300M` en local, Ollama en GPU (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`) o `gemini-embedding-001` (`768d`).
4. **Capa 4 — Rerank de precisión opcional (`Decision` / `Ollama offline` / `API LLM`):** reordena los 12 mejores candidatos mediante `gemini-decision-1` (`~0.3s`, `0` tokens de salida), Ollama local 100 % offline o un API LLM rápido (sin consumir nunca cuotas CLI `5h/1w`).

---

## 🌍 12 idiomas, tour de 7 pasos, barras de cuota y Wrapped 2026

- **12 idiomas con autodetección del SO:** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`9 270+` términos de interfaz y plugin por idioma, carga diferida en IndexedDB).
- **Tour interactivo de 7 pasos** + manual local **`/guide`** en los 12 idiomas.
- **Barras duales de cuota `5h / 1w`** (por [@BasimovIF-AI](https://github.com/BasimovIF-AI)): barras siempre visibles esmeralda (`5h`) e índigo (`1w`) junto al selector de modelos, con sincronización instantánea al cambiar de modelo.
- **Productividad en el chat:** preajustes de ancho (`Std / 960px / 1200px / Full`), marcadores al pasar el cursor sobre cualquier turno, exportación a Markdown `.md` en 1 clic, persistencia de geometría multimonitor, restauración desde la bandeja de Windows, `codesign` y `mac_updater.cjs` en macOS.
- **AntiGravity Wrapped 2026:** 13 diapositivas interactivas de resumen anual 100 % locales + tarjeta lista para compartir `1080×1920 PNG` respetando tu privacidad.

---

## 🔄 Actualizaciones sin reinicio (Hot Backend Handoff) y canales Stable / Beta

- **Hot Backend Handoff:** a partir de `v5.4`, las actualizaciones del backend (`index.js`) y del CrossMem integrado se transfieren en caliente mediante un demonio HTTP interno (~0.7s, cero procesos zombi, MCP stdio permanece conectado) — **ya no hace falta reiniciar el IDE para actualizar el backend**.
- **Canales Stable y Beta:** por defecto todos permanecen en **Stable** (`main`). Activa **`Info → Actualizaciones beta (acceso anticipado)`** para recibir compilaciones tempranas `beta` (también publicadas en GitHub Releases como **`Pre-release`** para no alterar la versión estable **`Latest`**).
- **Política Spotlight silenciosa:** las novedades destacadas (`✨ Novedades`) siempre pueden volver a abrirse desde el menú Info y nunca molestan en correcciones menores, betas ni el día de la primera instalación.

---

## 🔒 Privacidad, seguridad y arquitectura

- **100 % local, cero telemetría, cero proxies:** sin bases de datos en la nube, sin interceptación de cuentas/OAuth, sin `eval`/`new Function`, servidores estrictamente locales en `127.0.0.1` con verificación de Origin/CSRF y ocultación automática de secretos.
- **Solo lectura en bases de chats de AntiGravity:** nunca modifica los archivos binarios `.db` ni los bloques Protobuf de conversaciones de AntiGravity.

<details>
<summary>🗂️ Mapa del repositorio</summary>

| Archivo / Carpeta | Propósito |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Compilador modular de UI sin dependencias (sincronizado con `version.json`) que ensambla `localization_injected.js`. |
| [`locales/`](../locales/) | 11 paquetes de idioma de carga diferida (`9 270+` términos cada uno). |
| [`index.js`](../index.js) | Servidor MCP local, demonio Hot Backend Handoff, actualizador automático Stable/Beta desde GitHub, Rayos X de contexto, Búsqueda y APIs de CrossMem en `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Puente al [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) integrado (proyectos nativos, fusión de ramas, Chronicle, Smart `/compact`, pool CLI, Core Daemon unificado). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | Grafo de relaciones, vectores ONNX opcionales y cliente multimodal BYOK `gemini-decision-1`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | Parcheador seguro de `app.asar` validado por V8, reemplazo atómico al salir de la bandeja y actualizador para macOS verificado con firma de Google. |

</details>

---

## 💜 Apoyar el proyecto y donar

Si **AntiGravity Features (Toolkit)** te ahorra tiempo cada día, deja una ⭐ **estrella en GitHub** o apoya su desarrollo:

[![Donar vía Tribute Web](https://img.shields.io/badge/💳_Tarjetas_bancarias_(Global_%26_CEI)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Donar vía Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Tarjetas-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Tarjetas bancarias (Web):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (Tarjetas y Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Cripto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Autor y colaboradores

Creado por **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — soporte para macOS, refirmado `codesign`, [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), idea inicial de Wrapped 2026 y corrección de caché CDN.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — **Indicador de cuota de modelos** `5h / 1w` siempre visible mediante `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) y corrección de uso de CPU en Windows sin WMI para `exit_patcher.cjs` ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

Bajo licencia [MIT License](../LICENSE).
