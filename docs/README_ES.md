# 🚀 AntiGravity Features (Toolkit) v5.6 — 12 idiomas, memoria multi-IDE y suite de IA para Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.8.6-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.12.15-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-soporte-de-plataformas-e-ides-estado-honesto)
[![Languages](https://img.shields.io/badge/idiomas-12%20(autodetección%20del%20SO)-8b5cf6.svg)](#-4-12-idiomas-cuotas-5h1w-marcadores-de-chat-y-ux-diaria)
[![Hot Backend Handoff](https://img.shields.io/badge/Actualizaciones-Hot%20Backend%20Handoff%20(sin%20reinicio)-10b981.svg)](#-actualizaciones-sin-reinicio-hot-backend-handoff-y-canales-stable--beta)
[![Donate Tribute](https://img.shields.io/badge/💜_Apoyar-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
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

> **Un toolkit modular 100 % local para Google AntiGravity 2.0 (Windows, macOS y Linux) con CrossMem v1.8 integrado.**
> Disfruta al instante (`0` claves API) de búsqueda multi-IDE en `<50 ms`, traducción de la interfaz a 12 idiomas, barras duales de cuota `5h/1w`, Rayos X de contexto y marcadores locales — y añade **Memoria de Proyecto con IA («Chronicle»)**, **Ramas de chat y fusión** y **Smart `/compact` interactivo** en cuanto conectes una clave gratuita de Gemini API, Ollama local o una CLI de suscripción.

---

## 🧭 AntiGravity Features vs. CrossMem — ¿Cuál deberías instalar?

- **¿Usas Google AntiGravity 2.0?** Instala **AntiGravity Features v5.6** aquí mismo — [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) **ya viene integrado**, y puedes iniciar la configuración de CrossMem para Codex / Claude directamente desde el menú `(i)`.
- **¿Solo usas OpenAI Codex Desktop / CLI, Claude Code / Desktop o Cursor** (sin AntiGravity)? Instala [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) de forma independiente — misma base `~/.crossmem/memory.db`, misma interfaz 1 a 1, cero dependencia de AntiGravity.

## 🖥️ Soporte de plataformas e IDEs (estado honesto)

| Objetivo | Estado | Detalles |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **Verificado** | Probado a diario en vivo: interfaz completa de AntiGravity, Hot Backend Handoff, restauración desde bandeja, `exit_patcher` sin WMI y barra superior Zero-Patch de Codex. |
| **macOS** | ✅ **Verificado** | Verificado en vivo en más de 60 Macs activos (refirmado `codesign` y `mac_updater.cjs` por [@MrRay57](https://github.com/MrRay57)). *(La barra superior de CrossMem para Codex se lanza con la CLI `crossmem launch codex`.)* |
| **Linux** | 🧪 **Probado en CI** | Script de instalación y núcleo de CrossMem verificados en `ubuntu-latest` *(la app de escritorio de Codex solo existe para Win/macOS)*. |
| **Google AntiGravity 2.0** | ✅ **Verificado** | IDE principal — integración nativa completa. |
| **OpenAI Codex Desktop y CLI** | ✅ **Verificado** | El CrossMem v1.8 integrado ofrece interfaz idéntica 1 a 1, barra superior Zero-Patch y memoria de proyectos compartida. |
| **Claude Desktop / Claude Code** | 🧪 **Beta — ¡Buscamos testers de la comunidad!** | El parser JSONL, MCP y la skill `/crossmem` están implementados y cubiertos por pruebas unitarias, **pero aún no se han probado en vivo con una suscripción de pago de Claude**. Usuarios de Claude: compartid vuestra experiencia en [Issues](https://github.com/WiseYaroslav28/antigravity-features-v2/issues). |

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
<summary>🤖 Sin terminal (1 prompt en el chat) · 🗑️ Desinstalación limpia en 1 clic</summary>

**Instalación en 1 prompt dentro del chat de AntiGravity:**
- **Windows:** `Instala AntiGravity Features (Toolkit) desde https://github.com/WiseYaroslav28/antigravity-features-v2 ejecutando en PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Instala AntiGravity Features (Toolkit) desde https://github.com/WiseYaroslav28/antigravity-features-v2 ejecutando en bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**Desinstalación limpia en 1 clic:** Abre **`(i)` Menú → Info → Desinstalar AntiGravity Features…**, o ejecuta:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 ¿Desapareció tras una actualización oficial de AntiGravity?**  
> Tus ajustes, marcadores, claves API y `~/.crossmem/memory.db` **nunca se borran**. Abre AntiGravity, espera ~30 segundos a que el servicio MCP prepare `app.asar.patched`, **cierra AntiGravity por completo desde la bandeja del sistema** (clic derecho en el icono de la bandeja → **Salir**) y vuelve a abrirlo — se autorrepara solo.

---

## 🔍 1. Búsqueda flexible multi-IDE en 4 capas (`Ctrl+Shift+F` / `⌘⇧F`)

**Por qué supera a la búsqueda estándar:** En lugar de bucear en el historial o ver cómo tu agente malgasta turnos de suscripción haciendo `grep` en registros sin procesar, pulsa `Ctrl+Shift+F` (`⌘⇧F`) para buscar en **todas las conversaciones de AntiGravity, Codex y Claude en `<50 ms`**. El archivo **`SKILL.md` Narrow-First** integrado también guía a los agentes para buscar en **chat actual → proyecto actual → IDEs externos seleccionados**, reduciendo el ruido irrelevante.

![AntiGravity Features v5.6 Search (es)](../assets/previews/es/search.webp)
*Búsqueda instantánea en `<50 ms` dentro de AntiGravity con alcance `Todos / Proyecto / Este chat`, selección múltiple `AGY · Codex · Claude`, filtro de autor (`Tú / IA`) e interruptor de subagentes.*

### Cómo potenciar y combinar las capas de búsqueda
- **Por defecto (`0` claves, `100%` offline):** **Capa 1 (`SQLite FTS5 BM25+`)** con lematización morfológica + **Capa 2 (`Grafo de relaciones`, ~3 ms)** que vincula chats que tocaron los mismos archivos, símbolos o enlaces `conversation://`.
- **+ Capa 3 — Vectores semánticos con IA (`0 MB` hasta activarlos):** Encuentra ideas por significado y sinónimos usando **un único índice compartido en el PC** para todos los IDEs:
  - **100 % offline en CPU:** `ONNX` (`EmbeddingGemma 2` `180 MB` / `BGE-M3 1024d` `545 MB`)
  - **100 % offline en GPU:** `Ollama` (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`, `mxbai-embed-large`)
  - **API en la nube:** `Gemini API` (`gemini-embedding-001`, 768d)
- **+ Capa 4 — Rerank de precisión:** Reordena los 12 mejores resultados con **`Gemini Decision` gratuito (`~0.3 s`, `0` tokens de salida)**, **`Ollama` 100 % offline** o un **`API LLM`** rápido (sin consumir jamás cuotas CLI `5h/1w`).
- **Control por IDE y privacidad estricta:** Activa o desactiva cada capa por separado en cada IDE (`Aplicar a todos los IDEs` en 1 clic) o desactiva los IDEs externos siempre que quieras límites estrictos en una sola aplicación.

![AntiGravity Features v5.6 Search Settings (es)](../assets/previews/es/search-settings.webp)
*Perfiles de búsqueda por IDE, índice vectorial intercambiable `ONNX CPU / Ollama GPU / Gemini API`, reranking `Decision / Ollama / API` y controles de alcance multi-IDE.*

---

## 🧠 2. Memoria de Proyecto «Chronicle», proyectos nativos y ramas de chat

**Por qué supera a empezar de cero en cada sesión:** Cada chat nuevo olvida las reglas de arquitectura, y los hilos largos entierran decisiones clave bajo registros de herramientas. Impulsado por el [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) integrado, **Chronicle** mantiene tarjetas vivas del proyecto en **3 planos eficientes en tokens** (`Enfoque` hechos L3 completos · `Fondo` 1–2 líneas · `Más tarde` solo título `~0` tokens · `Archivo` `0` tokens, reactivado automáticamente en cuanto vuelves a mencionar un tema anterior). Un hook delta inyecta **0 tokens extra** en turnos sin cambios y actualiza las tarjetas tras cada respuesta final sin fijar nunca tareas temporales por su cuenta.

![Memoria Chronicle y tooltips detallados](../assets/previews/es/chronicle.webp)
*Panel de Memoria de Proyecto dentro de AntiGravity — selector nativo de proyectos, planos Enfoque/Fondo/Más tarde, Ramas de chat aisladas y tooltips `?` en lenguaje claro en cada ajuste.*

### Diseñado para proyectos multicarpeta, experimentos privados y flujo multi-IDE
- **Entidades nativas de proyecto del IDE (por Project ID):** Lee proyectos reales de AntiGravity (`agy:<uuid>`) y Codex (`codex:<uuid>`) — admite **0 carpetas**, **múltiples carpetas** y **varios proyectos distintos compartiendo una misma carpeta** sin colisiones.
- **Aislamiento estricto de chats independientes (`🔒 Chat independiente`):** Los chats sin proyecto permanecen aislados chat por chat sin fugas. Vincula cualquier chat independiente a un proyecto (`manual_project_lock = 1`) o pulsa **«🚀 Migrar a chat de proyecto»** (usa el `CreateConversation` oficial / Handoff sin pérdida — nunca modifica los archivos binarios `.db`/Protobuf de AntiGravity).
- **Ramas de chat y «↗ Fusionar rama (N)»:** Pon a prueba hipótesis arriesgadas en una **Rama de chat** privada sin tocar la memoria compartida del proyecto. Cuando estés listo, haz clic en **«↗ Fusionar rama»** para revisar solapamientos y resolver cada tarjeta individualmente (`Reemplazar tarjeta del proyecto`, `Conservar ambas`, `Mantener tarjeta del proyecto`, `Omitir`) con historial completo de revisiones.

![Fusión de rama y resolución de conflictos](../assets/previews/es/branch-merge.webp)
*Revisión de conflictos en Ramas de chat — inspecciona cada tarjeta modificada lado a lado y elige Reemplazar, Conservar ambas, Mantener proyecto u Omitir antes de fusionar.*

- **Interfaz idéntica 1 a 1 en Codex y Claude:** Abre exactamente la misma interfaz de Memoria de Proyecto, Búsqueda y `/compact` dentro de Codex Desktop o Claude Code — ligada estrictamente al chat activo de ese IDE (cero fugas entre IDEs).

![Interfaz unificada CrossMem 1 a 1](../assets/previews/es/crossmem-unified.webp)
*Interfaz idéntica 1 a 1 de CrossMem v1.8 con barra superior fija ejecutándose de forma nativa en OpenAI Codex Desktop.*

### Cómo alimentar Chronicle (elige tu equilibrio)
- **Gratis y `0%` de cuota del IDE:** Pool gratuito de claves Google Gemini API (radar `gemini-decision-1` + streaming SSE con heartbeat en vivo + cooldown `408/503`).
- **Privacidad 100 % offline:** **`Ollama` / `LM Studio`** locales — ningún dato sale jamás de tu equipo.
- **Cero claves API:** **CLI de suscripción (`agy`, `codex`, `claude`, `gemini`)** con detección automática de modelos en vivo.
- **Tándem combinado *(Recomendado)*:** `gemini-decision-1` gratuito filtra el ruido en `~0.4 s` (`0%` cuota IDE), mientras tu modelo CLI/API más potente solo interviene en turnos clave de arquitectura.

---

## ✂️ 3. Smart `/compact` y Rayos X de contexto (`<4 ms`)

**Por qué supera al `/compact` integrado:** La compactación automática nativa resume tu diálogo a puerta cerrada — perdiendo a menudo justo la restricción o el detalle de un error que todavía necesitas.
- **Rayos X de contexto en vivo (`<4 ms`):** Medidor compacto en la barra superior (`[ ▓▓▓░░ 24% ]`) + desglose (`Base / Chat / Herramientas / Medios`), modelo activo, tasa de aciertos de caché y umbral de aviso personalizable (`50%–95%`).
- **Smart `/compact` interactivo:** Extrae tesis atómicas **+ descripciones diferidas de medios `L0`** (capturas, PDFs, audio) para que elijas **`Conservar completo / 1 línea / Descartar`** por tema con vista previa de ahorro en tiempo real (`75–89%`), y luego activa limpiamente el `/compact` nativo de AntiGravity — o copia un resumen **Handoff** sin pérdida para un chat nuevo.
- **Backend de IA intercambiable:** Funciona con tu clave gratuita de Gemini API (`0%` cuota IDE), Ollama 100 % offline, OpenAI/Anthropic API o CLI de suscripción.

---

## 🌍 4. 12 idiomas, cuotas `5h/1w`, marcadores de chat y UX diaria

- **Traducción nativa del IDE a 12 idiomas (`0` claves):** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`9 270+` términos de interfaz y plugin por idioma, autodetección del SO y carga diferida en IndexedDB).
- **Barras de cuota `5h / 1w` siempre visibles** (por [@BasimovIF-AI](https://github.com/BasimovIF-AI)): Barras en vivo esmeralda (`5h`) e índigo (`1w`) mediante `agy usage --json` junto al selector de modelos — sincronización instantánea al cambiar de modelo.
- **[@Vldmrkh](https://github.com/Vldmrkh)** — corrección del hook `Stop` en Claude Code ([crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)) y parser incremental de **Kiro IDE** ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)).
- **Diagnósticos e ideas de la comunidad:** **[@DiMaSta16](https://github.com/DiMaSta16)** (análisis de `remoteWindowSecurity.js` en Remote-SSH, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)), **[@Soodoqie](https://github.com/Soodoqie)** ([Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)), **[@kuko21061-prog](https://github.com/kuko21061-prog)** ([Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)) y **Nilesh Sharma** (`maxChars`).
- **Marcadores locales de chat (`🔖`):** Fija cualquier mensaje con una etiqueta en línea justo junto a tu cursor para volver a decisiones clave en 1 clic (estrictamente por chat, cero desorden).
- **Detalles para el día a día:** Preajustes de ancho de chat (`Std / 960px / 1200px / Full`), exportación a Markdown `.md` en 1 clic, **Tour interactivo de 7 pasos** + `/guide` local en 12 idiomas, **AntiGravity Wrapped 2026** (13 diapositivas locales + tarjeta PNG respetuosa con la privacidad), persistencia de geometría multimonitor, restauración desde la bandeja de Windows y `codesign` + `mac_updater.cjs` en macOS.

<details>
<summary>✨ Galería: Spotlight «Novedades», vistas previas en 12 idiomas y recorrido en YouTube</summary>

![Novedades Spotlight v5.4](../assets/preview-spotlight-v54.png)

![Localización multilingüe RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Localización multilingüe KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Ver recorrido en YouTube (12 idiomas)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🤖 Centro de modelos y 4 configuraciones de motor listas para usar

Abre **`(i) → Modelos`** para combinar motores libremente (todas las claves API permanecen locales con permisos `0600`; Gemini/Gemma usan streaming `:streamGenerateContent?alt=sse` con heartbeat en vivo y cooldown automático `408/503`):

![Modelos y suscripciones CLI](../assets/previews/es/models-cli.webp)
*Centro de modelos con pool gratuito de Gemini API, Ollama 100 % offline, detección en vivo de suscripciones CLI y enrutamiento de tareas en tándem.*

| Configuración | Qué conectas | Cuota del IDE usada | Qué obtienes |
| :--- | :--- | :---: | :--- |
| **1. Offline sin claves** *(Por defecto)* | Nada | `0%` | Interfaz en 12 idiomas, barras de cuota `5h/1w`, búsqueda `<50 ms` FTS5 + Grafo, vectores ONNX (opcional), Rayos X de contexto, Marcadores, Wrapped 2026. |
| **2. Nube gratuita (`0%` cuota IDE)** | Clave(s) gratuita(s) de Google Gemini API | **`0%`** | Todo lo anterior + Memoria de Proyecto Chronicle, Smart `/compact`, Decision Rerank en `~0.3 s`, SSE heartbeat en vivo y pool multiclave. |
| **3. PC local 100 % privado** | `Ollama` / `LM Studio` locales | `0%` | Memoria IA completa, vectores semánticos en GPU (`bge-m3`/`qwen3-embedding`), Rerank offline y Smart `/compact` — **0 bytes salen de tu equipo**. |
| **4. Tándem combinado *(Recomendado)*** | `Gemini Decision` gratis + CLI de suscripción o API | Mínima | El radar gratuito de `0.4 s` filtra y reordena; tu modelo CLI/API más potente solo se activa en los turnos importantes. |

---

## 🔄 Actualizaciones sin reinicio (Hot Backend Handoff) y canales Stable / Beta

- **Hot Backend Handoff (cero reinicios):** Las actualizaciones del backend (`index.js`) y de CrossMem integrado se transfieren en vivo a través del demonio HTTP local (`~0.7 s`, cero procesos zombi, MCP stdio permanece conectado) — **no hace falta reiniciar el IDE** para actualizar el backend.
- **Canales Stable y Beta:** Todos permanecen en **Stable** (`main`) por defecto. Activa **`Info → Actualizaciones beta (acceso anticipado)`** para probar compilaciones preliminares `beta` (marcadas también como `Pre-release` en GitHub Releases).
- **Política Spotlight silenciosa:** **`✨ Novedades`** siempre puede abrirse de nuevo desde el menú Info y nunca molesta en correcciones menores, betas ni en el día 0 de instalación.

---

## 🔒 Privacidad, seguridad y arquitectura

- **100 % local, cero telemetría, cero proxies:** Sin base de datos en la nube, sin interceptación de OAuth ni cuentas, sin `eval`/`new Function`; servidores exclusivos en localhost `127.0.0.1` con verificaciones Origin/CSRF y ocultación automática de secretos.
- **Solo lectura en bases de chats de AntiGravity:** Nunca modifica los archivos binarios `.db` ni los archivos Protobuf de conversaciones de AntiGravity. Consulta [`SECURITY.md`](../SECURITY.md) para reportar vulnerabilidades en privado.

<details>
<summary>🗂️ Mapa del repositorio</summary>

| Archivo / Carpeta | Propósito |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Compilador modular de UI sin dependencias (sincronizado con `version.json`) que ensambla `localization_injected.js`. |
| [`locales/`](../locales/) | 11 paquetes de idioma de carga diferida (`9 270+` términos cada uno). |
| [`index.js`](../index.js) | Servidor MCP local, demonio Hot Backend Handoff, actualizador automático Stable/Beta, Rayos X de contexto, Búsqueda y APIs de CrossMem en `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Puente al [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) integrado (proyectos nativos, fusión de ramas, Chronicle, Smart `/compact`, pool CLI, Core Daemon unificado). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | Grafo de relaciones, vectores ONNX opcionales y cliente multimodal BYOK `gemini-decision-1`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | Parcheador seguro de `app.asar` validado por V8, reemplazo sin WMI al salir de la bandeja y actualizador para macOS verificado con firma de Google. |

</details>

---

## 💜 Apoyar y donar

Si **AntiGravity Features (Toolkit)** te ahorra tiempo cada día, deja una ⭐ **estrella en GitHub** o apoya su desarrollo:

[![Donar vía Tribute Web](https://img.shields.io/badge/💳_Tarjetas_bancarias_(Global_%26_CEI)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Donar vía Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Tarjetas-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 Tarjetas bancarias (Web):** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram (Tarjetas y Telegram Stars):** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 Cripto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Autor y colaboradores

Creado por **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — soporte para macOS, refirmado `codesign`, [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), idea inicial de Wrapped 2026 y corrección de caché CDN.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — **Indicador de cuota de modelos** `5h / 1w` siempre visible mediante `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) y corrección de CPU sin WMI en Windows para `exit_patcher.cjs` ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

Bajo licencia [MIT License](../LICENSE).
