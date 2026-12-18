# 🚀 AntiGravity Features (Toolkit) — Multiidioma, temas nativos, memoria multi-IDE y suite de IA para Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Release](https://img.shields.io/github/v/release/WiseYaroslav28/antigravity-features-v2?color=3b82f6&label=release)](https://github.com/WiseYaroslav28/antigravity-features-v2/releases)
[![CrossMem](https://img.shields.io/github/v/release/WiseYaroslav28/crossmem?color=10b981&label=CrossMem)](https://github.com/WiseYaroslav28/crossmem/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-soporte-de-plataformas-e-ides-estado-real)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#-4-12-idiomas-tema-nativo-del-ide-cuotas-5h1w-y-experiencia-diaria)
[![Hot Backend Handoff](https://img.shields.io/badge/Updates-Hot%20Backend%20Handoff%20(0%20Restart)-10b981.svg)](#-actualizaciones-fluidas-hot-backend-handoff-y-canales-stable--beta)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=ZRVDhSiAtB8)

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

> **Un conjunto modular de herramientas 100% local para Google AntiGravity 2.0 (Windows, macOS y Linux) con CrossMem integrado.**
> Listo para usar (`0` claves API): interfaz completa de AntiGravity `2.41.1` en 12 idiomas, los **127 plugins del Marketplace y 71 archivos `README.md` de plugins** (`11,196` claves + 11 paquetes offline de carga perezosa con protección Anti-Frankenstein), adaptación en vivo de la paleta **Tema nativo del IDE / CrossMem por defecto**, búsqueda multi-IDE en `<50 ms` entre 5 IDEs (más análisis offline de PDF/DOCX/XLSX/Markdown y vectores CPU `EmbeddingGemma 2`), barras dobles de cuota `5h/1w`, Context X-Ray, Marcadores locales (chat principal y ramas `/btw`), Wrapped 2026 y Autodiagnóstico. En 60 segundos con una clave gratuita de Gemini API, CLI del IDE o Ollama local: activa la **Memoria de Proyecto IA («Chronicle»)**, **Consolidación en reposo («Tidy Memory»)**, **Guardia proactiva de contradicciones** y **Smart `/compact` interactivo**.

---

## 🧭 AntiGravity Features vs CrossMem — ¿Cuál deberías instalar?

- **¿Usas Google AntiGravity 2.0?** Instala **AntiGravity Features** aquí mismo: [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) **ya viene integrado**, y el instalador ejecuta automáticamente la configuración unificada de CrossMem y el Asistente de 60 segundos para AntiGravity, Codex, Claude, OpenCode y Kiro.
- **¿Usas únicamente OpenAI Codex Desktop / CLI, Claude Code / Desktop, OpenCode, Kiro IDE o Cursor** *(sin AntiGravity)*? Instala la versión independiente de [**CrossMem**](https://github.com/WiseYaroslav28/crossmem): mismo cerebro `~/.crossmem/memory.db`, misma interfaz 1 en 1 y cero dependencia de AntiGravity.

### ✨ Últimos destacados *(consulta el historial completo en [GitHub Releases](https://github.com/WiseYaroslav28/antigravity-features-v2/releases))*
- **Localización completa en 12 idiomas para AntiGravity `2.41.1`, 127 plugins y 71 `README.md` con paquetes offline de carga perezosa:** Ampliados los 12 idiomas a **`11,196` claves estáticas** (`locales/*.json` `rev 11`, cubriendo AntiGravity `2.41.1`, terminal, Swarm Board y los **127 plugins del Marketplace** incluidos `plugin.json`, `suggestedPrompts`, `SKILL.md`, comandos y reglas) más **11 paquetes de idioma offline de carga perezosa** (`locales/packs/pack-<lang>.json`, de `419–603 KB` cada uno, en caché IndexedDB `rev 9`) con **`1,043` plantillas dinámicas sensibles al plural** y **`1,629` bloques que conservan formato en línea** para los **71 archivos `README.md` de plugins** y enlaces enriquecidos de la interfaz (cero `innerHTML`, `<a>`/`<code>` clicables, cambio instantáneo a EN en 0 ms); añade protección **Anti-Frankenstein Guard** (los README de plugins futuros no vistos permanecen en inglés limpio en lugar de fragmentos mezclados), detección de tarjetas modales de plugins, corrección de elipsis Unicode (`Working…`), localización al ruso de la bandeja del sistema en `app.asar` y `backendApiVersion 26`.
- **Day-1 `Gemini Decision 2` + doble cuota gratuita de 20K req/día e interfaz unificada sin parpadeos:** Actualiza Radar (`When2Call`), reordenamiento de búsqueda (top-24), Smart `/compact` (`choice` + `confidence` calibrada + tooltip de justificación `i`), **Media Gate** multimodal, auditorías en reposo de contradicciones y la herramienta MCP `gemini_decide` de CrossMem integrado a **`gemini-decision-2`** (`665 ms` frente a `1,175 ms` en 106 tarjetas, `1.77x` más rápido) con respaldo automático a **`gemini-decision-1`** (hasta **20,000 req/día gratuitas por clave**); unifica los controladores de Memoria de Proyecto (cero parpadeo al abrir), restaura ventanas desde la bandeja al volver a pulsar el acceso directo y añade selectores de módulos por IDE + opción **`Off`** por tarea en 12 idiomas.
- **Paleta nativa del tema de AntiGravity, selector en vivo y atajos nativos de macOS ([PR #30](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/30) y [crossmem#10](https://github.com/WiseYaroslav28/crossmem/pull/10) por [@MrRay57](https://github.com/MrRay57)):** La barra superior, los menús emergentes, el Menú de CrossMem, el logotipo, las etiquetas de estado, los degradados y el banner de perfil ahora adoptan automáticamente los colores y el acento (`--primary`) del tema claro/oscuro activo de AntiGravity, con un selector en vivo en 12 idiomas **«Tema del IDE / CrossMem por defecto»** en **Botones y widgets**; macOS muestra sugerencias nativas `⌘⇧F` / `⌘Q`; y CrossMem integrado detecta compilaciones recientes de Codex en macOS dentro de `ChatGPT.app`.
- **Localización unificada al 100% en 12 idiomas y bróker local de inferencia ONNX:** Se eliminaron todos los textos bilingües fijos en ambos repositorios bajo estrictos controles i18n en CI (`11,196` claves base de UI y plugins de AntiGravity + `11` paquetes offline de carga perezosa + cada control de CrossMem en 12 idiomas), se añadió una cola FIFO compartida para ONNX dentro del Core Daemon (`127.0.0.1:39229`, con temporizadores en pausa en cola) y un watchdog de actividad CLI por streaming, y Claude Code/Desktop salió de Beta para pasar a Principal.
- **Incorporación unificada en 60 segundos, sidecar MCP en Remote-SSH e instaladores blindados:** `install.ps1` / `install.sh` ejecutan ahora exactamente el mismo flujo de configuración de CrossMem (`setup`, `index` offline, `daemon start`, Asistente de configuración en instalación limpia); añadir una clave gratuita de Gemini API activa de inmediato la memoria `every_turn` y el reordenamiento `gemini-decision-2`; las ventanas Remote-SSH (`--agy-backend=ssh`, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)) conservan el sidecar oficial `plugin://` de MCP App sin eludir la seguridad de Electron; y los instaladores de Windows/macOS refuerzan `git fetch + reset --hard`, el reinicio vía Explorer COM `ShellWindows` fuera de Job Objects, la extracción con rutas largas `\\?\` y las actualizaciones con `curl` compatibles con proxy ([Issues #25–#29](https://github.com/WiseYaroslav28/antigravity-features-v2/issues)).

<details>
<summary>📜 Hitos anteriores</summary>

- **Consolidación en reposo («Tidy Memory»), Guardia de contradicciones y búsqueda offline en PDF/DOCX/XLSX:** Previsualización y limpieza segura de memoria con **Deshacer en 1 clic**, comprobación de contradicciones con reglas fijadas vía `gemini-decision-2`, análisis CPU offline de PDF/DOCX/XLSX/HTML/CSV, preajuste **NVIDIA NIM**, **Wrapped 2026**, banner de diagnóstico en 12 idiomas en la barra superior y reportes de errores estrictamente **opcionales** y doblemente censurados con respuestas anónimas bidireccionales del desarrollador.
- **EmbeddingGemma 2 (Gemma 4 · 8K), BGE-M3 1024d y menú `/smartcompact` en vivo:** Búsqueda semántica CPU predeterminada actualizada a `EmbeddingGemma 2` (`~180 MB` `q4`, `768d`, `8K`) y `BGE-M3`, se añadió el menú `/smartcompact` en vivo con entrega completa de `KEEP / BRIEF / SILENTLY OMIT`, búsqueda de tarjetas en GPU con Ollama y separación en la barra de tareas de Windows 11 mediante `AppUserModelID` (`com.google.antigravity`).

</details>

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
<summary>🤖 Sin terminal (1 mensaje en el chat) · 🗑️ Desinstalación limpia en 1 clic · 🍎 Consejo de firma en Llavero de macOS</summary>

**Instalación en 1 mensaje dentro del chat de AntiGravity:**
- **Windows:** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**Desinstalación limpia en 1 clic:** Abre **Menú de CrossMem → Acerca de → Desinstalar AntiGravity Features…**, o ejecuta:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

**Consejo de Llavero en macOS ([PR #16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16) por [@MrRay57](https://github.com/MrRay57)):** Crea un certificado raíz local autofirmado de **Firma de código** llamado **`Antigravity Local`** en Acceso a Llaveros (Confiar → Firma de código → Confiar siempre) para que macOS deje de pedir permisos de Documentos/Escritorio/Descargas tras cada actualización de AntiGravity.

</details>

> **🛟 ¿Desapareció tras una actualización oficial de AntiGravity?**  
> Tus ajustes, marcadores, claves API y `~/.crossmem/memory.db` **nunca se borran**. Abre AntiGravity, espera ~30 segundos a que el servicio MCP prepare `app.asar.patched`, luego **cierra AntiGravity por completo desde la bandeja del sistema** (`⌘Q` en macOS / clic derecho en el icono de la bandeja → **Quit** en Windows) y vuelve a abrirlo: se autorrepara automáticamente.

---

## 🚦 Algoritmo de primer inicio (qué funciona al instante vs configuración de IA en 60 segundos)

| Capa | ¿Necesita clave API / IA? | Qué funciona |
| :--- | :---: | :--- |
| **Listo para usar (inmediato)** | **No (`0` claves)** | Interfaz completa de AntiGravity `2.41.1` en 12 idiomas, los **127 plugins y 71 archivos `README.md`** (`11,196` claves + 11 paquetes offline de carga perezosa), adaptación en vivo **Tema nativo del IDE / CrossMem por defecto**, búsqueda multi-IDE en `<50 ms` (`FTS5` + Grafo + CPU `EmbeddingGemma 2`), indexación offline de **PDF/DOCX/XLSX/Markdown**, barras dobles de cuota `5h/1w`, Context X-Ray (`%`), Marcadores en chat principal y `/btw`, preajustes de ancho de chat, Wrapped 2026 y Autodiagnóstico. |
| **Memoria IA y compactación (configuración en 60s)** | **Sí** *(Gemini API gratuita, CLI del IDE o Ollama local)* | **Memoria de Proyecto automática («Chronicle»)** capturando e inyectando tarjetas de proyecto en 5 IDEs, **Consolidación en reposo («Tidy Memory»)**, **Guardia proactiva de contradicciones**, **Smart `/compact` interactivo** y **Reordenamiento de precisión** en `~0.3 s` (`gemini-decision-2` + respaldo `gemini-decision-1`). |

### Primer arranque paso a paso
1. **Ejecuta el instalador y reinicia AntiGravity una vez:** El instalador configura automáticamente AntiGravity + CrossMem (`setup`, `index` offline inicial, `daemon start`), añade la barra superior (`[🔍][📝][🔖][██%][i][EN|RU]`) y abre el **Asistente de configuración** en una instalación nueva.
2. **Elige tu modo en el Asistente de configuración:**
   - **Memoria automática *(Recomendado)*:** Pega una **clave gratuita de Google Gemini API** (`0%` de cuota de AntiGravity, desbloquea memoria automática + hasta `20,000 req/día` gratuitas mediante `gemini-decision-2` + respaldo `gemini-decision-1` para reordenamiento, Radar `When2Call` y guardia de contradicciones en 30s), O selecciona una **suscripción CLI del IDE** detectada (`agy`, `codex`, `claude`, `gemini`), O conecta **Ollama / LM Studio local** (`>= 8B`, 100% privado).
   - **Bajo demanda:** La memoria solo se carga cuando se solicita mediante MCP.
   - **Solo búsqueda y widgets (`0` claves):** Mantiene en marcha la búsqueda local por CPU, la interfaz en 12 idiomas, las cuotas y los marcadores sin ningún aviso de configuración de IA.

![Asistente de configuración en 60 segundos de AntiGravity Features (es)](../assets/previews/es/wizard.webp)
*Asistente unificado de 3 pasos (mostrado con Tema nativo del IDE): elige el alcance de tu IDE, tu idioma y el modo de trabajo en menos de un minuto.*

3. **Personaliza la apariencia y los widgets en cualquier momento:** Abre el **Menú de CrossMem** (botón `i` en la barra superior) → **Botones y widgets** para ocultar o mostrar cualquier botón de la barra superior o cambiar en vivo entre **Tema del IDE** (hereda el tema y color de acento activo de AntiGravity) y **CrossMem por defecto** (esmeralda clásico).

![Menú de AntiGravity Features en tema nativo (es)](../assets/previews/es/menu.webp)
*El rediseñado Menú de CrossMem dentro de AntiGravity (Tema nativo del IDE): «Memoria automática activa», Botones y widgets, Idioma, Modelos y claves, Diagnóstico, Actualizaciones, Wrapped 2026 y Asistente de configuración.*

![Botones y selector de tema en vivo de AntiGravity Features (es)](../assets/previews/es/widgets-theme.webp)
*Ajustes de Botones y widgets: activa o desactiva controles individuales de la barra superior, marcadores de chat y barras de cuota, y cambia en vivo entre Tema nativo del IDE y CrossMem por defecto.*

---

## 🔍 1. Búsqueda multi-IDE de 4 capas (`Ctrl+Shift+F` / `⌘⇧F`) y documentos locales

**Por qué lo necesitas:** Pulsa `Ctrl+Shift+F` (`⌘⇧F` en macOS) para buscar **en cada conversación, tarjeta de Memoria del Proyecto y archivo local `PDF / DOCX / XLSX / Markdown` entre AntiGravity, Codex, Claude, OpenCode y Kiro en `<50 ms`** — sin quemar turnos de suscripción buscando en registros en bruto.
- **Capa 1 (`FTS5 BM25+`) + Capa 2 (`Grafo de relaciones`, `~3 ms`):** Búsqueda instantánea por palabras clave y grafo de archivos/símbolos (`0` claves, 100% offline).
- **Capa 3 (Vectores semánticos compartidos vía ONNX Broker):** Búsqueda por significado y sinónimos entre chats y tarjetas de memoria (`EmbeddingGemma 2` `180 MB` CPU por defecto, `BGE-M3 1024d` CPU, `Ollama GPU` o `Gemini API`).
- **Capa 4 (Reordenamiento de precisión):** Reordena los 24 mejores resultados con **`gemini-decision-2` gratuito (`~0.3 s`, `0` tokens de salida, respaldo automático a `gemini-decision-1`)**, **`Ollama` offline** o un **LLM por API** rápido (nunca consume cuotas CLI `5h/1w`).

![Búsqueda multi-IDE de 4 capas en AntiGravity Features (es)](../assets/previews/es/search.webp)
*Búsqueda multi-IDE en `<50 ms` que abarca tarjetas de memoria, mensajes de chat entre múltiples IDEs y archivos indexados `PDF / DOCX / Markdown` con filtros completos de fuente e interlocutor.*

---

## 🧠 2. Memoria de Proyecto «Chronicle», consolidación en reposo y ramas de chat

**Por qué lo necesitas:** Los chats nuevos olvidan la arquitectura de ayer, y los chats gigantes entierran las reglas bajo registros de herramientas. Impulsado por [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) integrado, **Chronicle** mantiene tarjetas vivas en **3 planos eficientes en tokens** (`Focus` hechos completos L3 · `Background` 1–2 líneas · `Later` solo título `~0` tokens · `Archive` `0` tokens, reactivado automáticamente en cuanto mencionas un tema antiguo).
- **Proyectos nativos y aislamiento independiente:** Lee IDs reales de proyecto en los 5 IDEs (seguro para 0 carpetas, múltiples carpetas y carpetas compartidas). Los chats sin proyecto permanecen estrictamente aislados (`🔒 Chat independiente`) hasta que los vincules.
- **Consolidación en reposo («Tidy Memory») + Deshacer en 1 clic:** Archiva de forma segura planes completados, fusiona duplicados, compacta resúmenes extensos, audita contradicciones/defectos obsoletos y marca `linked_files` desaparecidos en disco sin gastar cuotas CLI.
- **Guardia proactiva de contradicciones:** Detecta conflictos con reglas fijadas y enfoques fallidos repetidos mediante `gemini-decision-2` (`~98–99%` de precisión, respaldo automático a `gemini-decision-1`).
- **Ramas de chat y «Fusionar rama»:** Prueba hipótesis arriesgadas en privado y luego resuelve conflictos tarjeta por tarjeta antes de incorporarlas a la memoria compartida del proyecto.

![Memoria de Proyecto Chronicle en AntiGravity Features (es)](../assets/previews/es/memory.webp)
*Memoria de Proyecto dentro de AntiGravity: «Memoria automática», «Qué ve la IA», selector `Proyecto / Este chat`, contadores de planos `Focus / Background / Later / Archive`, filtro de 5 IDEs, reglas fijadas y «Fusionar rama».*

---

## ✂️ 3. Smart `/compact` interactivo y Context X-Ray en vivo (`<4 ms`)

**Por qué lo necesitas:** La autocompactación integrada resume en silencio a puerta cerrada y a menudo descarta reglas críticas.
- **Context X-Ray en vivo (`<4 ms`):** Medidor compacto en la barra superior (`42%`) + desglose (`Base / Chat / Herramientas / Multimedia`), modelo activo, tasa de aciertos de caché y umbral de alerta personalizable (`50%–95%`).
- **Smart `/compact` interactivo y menú `/smartcompact`:** Escribe `/sm` o haz clic en la barra de contexto para extraer tesis atómicas + descripciones `L0` perezosas de multimedia, revisar la **justificación de la recomendación `i`** por tema, elegir **`Keep / Brief / Drop`** con vista previa del ahorro en vivo (`75–89%`) y lanzar una compactación limpia o un traspaso sin pérdidas.

![Smart Compact interactivo en AntiGravity Features (es)](../assets/previews/es/compact.webp)
*Smart `/compact` interactivo: medidor de ahorro en vivo `84.2k → 14.2k (≈−83%)`, modelo enrutado activo, etiquetas de tema por color y triaje `Keep / Brief / Drop` por cada tema.*

---

## 🌍 4. 12 idiomas, tema nativo del IDE, cuotas `5h/1w` y experiencia diaria

- **Traducción nativa del IDE, 127 plugins y 71 `README.md` a 12 idiomas (`0` claves):** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`11,196` claves base + `11` paquetes offline de carga perezosa con `1,043` plantillas sensibles al plural y `1,629` bloques que conservan formato en línea, protección Anti-Frankenstein para plugins nuevos, autodetección por sistema operativo, caché IndexedDB `rev 9`, 100% verificado en CI).
- **Tema nativo del IDE en vivo y selector:** Se adapta automáticamente a cada tema claro y oscuro de AntiGravity (incluidos los colores de acento personalizados), con un cambio en 1 clic al esmeralda clásico de CrossMem cuando lo prefieras.
- **Barras de cuota de modelo `5h / 1w` siempre visibles** (por [@BasimovIF-AI](https://github.com/BasimovIF-AI)): Barras en vivo de uso `5h` y `1w` justo al lado del selector de modelo, sincronizadas al instante al cambiar de modelo.
- **Marcadores locales de chat (`🔖`):** Marca prompts y respuestas clave tanto en el chat principal como en ramas laterales `/btw` para saltar a ellos en 1 clic.
- **Pulido para el día a día:** Preajustes de ancho de chat (`Estándar / 960px / 1200px / Completo`), exportación a Markdown `.md` en 1 clic, resumen multi-IDE **Wrapped 2026**, separación en barra de tareas de Windows 11 con `AppUserModelID`, restauración desde la bandeja, sidecar MCP oficial `plugin://` en Remote-SSH y `codesign` + `mac_updater.cjs` para macOS.

<details>
<summary>✨ Galería: Localización de AntiGravity en 12 idiomas y recorrido en YouTube</summary>

![Localización multiidioma RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Localización multiidioma KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Ver recorrido en YouTube (12 idiomas)](https://img.youtube.com/vi/ZRVDhSiAtB8/maxresdefault.jpg)](https://www.youtube.com/watch?v=ZRVDhSiAtB8)

</details>

---

## 🤖 4 preajustes de motor listos para usar

| Preajuste | Qué conectas | Cuota del IDE usada | Qué obtienes |
| :--- | :--- | :---: | :--- |
| **1. Offline sin claves** *(Predeterminado)* | Nada | `0%` | Interfaz en 12 idiomas, Tema nativo, barras de cuota `5h/1w`, búsqueda `<50 ms` FTS5 + Grafo + CPU `EmbeddingGemma 2`, indexación PDF/DOCX/XLSX, Context X-Ray, Marcadores, Wrapped 2026. |
| **2. Nube gratuita (`0%` cuota del IDE)** | Clave(s) gratuita(s) de Google Gemini API | **`0%`** | Todo lo anterior + Memoria de Proyecto Chronicle, Tidy Memory, Guardia de contradicciones, Smart `/compact`, reordenamiento `gemini-decision-2` en `~0.3 s` (hasta `20,000 req/día` con respaldo `gemini-decision-1`), latido en vivo SSE y pool multiclave. |
| **3. PC local 100% privado** | `Ollama` / `LM Studio` local (`>= 8B`) | `0%` | Memoria IA completa, vectores semánticos en GPU (`bge-m3` / `qwen3-embedding`), reordenamiento offline y Smart `/compact` — **0 bytes salen de tu equipo**. |
| **4. Tándem combinado *(Recomendado)*** | `Gemini Decision` gratuito + CLI de suscripción (`agy`/`codex`/`claude`) o API (`NVIDIA NIM` / OpenAI / Anthropic) | Mínima | El radar gratuito de `0.4 s` gestiona el filtrado y el reordenamiento; tu modelo más potente solo interviene en turnos de arquitectura importantes mediante el pool CLI multiplexado en caliente. |

---

## 🖥️ Soporte de plataformas e IDEs (estado real)

| Objetivo | Estado | Detalles |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **Verificado** | Probado a diario en vivo: interfaz completa de AntiGravity, Hot Backend Handoff, restauración desde bandeja, `exit_patcher` vía Explorer COM, barra superior sin parches de Codex y widget de OpenCode. |
| **macOS** | ✅ **Verificado** | Verificado en vivo en Macs reales (`codesign`, `mac_updater.cjs`, atajos nativos `⌘⇧F`/`⌘Q` y soporte de Codex en `ChatGPT.app` por [@MrRay57](https://github.com/MrRay57)). |
| **Linux** | ✅ **Probado en CI** | Instalación completa, compilación y suite E2E en Chromium headless verificadas en `ubuntu-latest` *(la app Codex Desktop solo existe para Win/macOS)*. |
| **Google AntiGravity 2.0** | ✅ **Principal** | Integración nativa completa, traducción DOM/plugins en 12 idiomas, Tema nativo del IDE, marcadores `/btw`, sidecar MCP `plugin://` en Remote-SSH y Autodiagnóstico. |
| **Codex, Claude y OpenCode** | ✅ **Principal** | CrossMem integrado comparte `~/.crossmem/memory.db` y exactamente la misma interfaz 1 en 1 entre Codex, Claude Code/Desktop y OpenCode. |
| **Kiro IDE / CLI** | 🧪 **Beta** | Parser incremental de `~/.kiro/sessions/`, MCP y hooks mediante CrossMem integrado ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2) por [@Vldmrkh](https://github.com/Vldmrkh)). |

---

## 🔄 Actualizaciones fluidas (Hot Backend Handoff) y canales Stable / Beta

- **Hot Backend Handoff (cero reinicios):** El backend (`index.js`) y las actualizaciones de CrossMem integrado se transfieren en vivo mediante el daemon HTTP local (`~0.7 s`, cero procesos zombis, el stdio MCP permanece conectado).
- **Canales Stable vs Beta:** Todo el mundo permanece en **Stable** (`main`) por defecto. Cambia en **Menú de CrossMem → Actualizaciones** para probar antes las versiones preliminares `beta`.
- **100% local y privado:** Sin base de datos en la nube, sin telemetría, servidores solo en localhost `127.0.0.1` con comprobaciones Origin/CSRF, lectura estricta de los archivos binarios `.db`/Protobuf de AntiGravity y reportes de diagnóstico doblemente censurados estrictamente opcionales. Consulta [`SECURITY.md`](../SECURITY.md).

<details>
<summary>🗂️ Mapa del repositorio</summary>

| Archivo / Carpeta | Propósito |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Constructor modular de UI sin dependencias (sincronizado con `version.json`) que ensambla `localization_injected.js`. |
| [`locales/`](../locales/) | 10 diccionarios base de idioma (`11,196` claves cada uno) + [`locales/packs/`](../locales/packs/) (11 paquetes offline de carga perezosa con `1,043` plantillas sensibles al plural y `1,629` bloques para 71 README de plugins, 100% verificados por CI). |
| [`index.js`](../index.js) | Servidor MCP local, daemon de Hot Backend Handoff, actualizador automático Stable/Beta, Context X-Ray, Búsqueda y APIs de CrossMem en `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Puente integrado de [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) (proyectos nativos, fusión de ramas, Chronicle, Smart `/compact`, bróker ONNX, Core Daemon unificado). |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | Parcheador seguro de `app.asar` validado por V8, intercambiador al cerrar desde bandeja lanzado por Explorer y actualizador de macOS verificado con firma de Google. |

</details>

---

## 💜 Apoya y dona

Si **AntiGravity Features (Toolkit)** te ahorra tiempo cada día, déjale una ⭐ **GitHub Star** o apoya su desarrollo:

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 Tarjetas bancarias (Web):** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram (Tarjetas y Telegram Stars):** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 Cripto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Autor y colaboradores

Creado por **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — soporte para macOS, `codesign` persistente en Llavero y [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8), [#16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16)), paleta nativa en vivo del tema de AntiGravity y atajos de macOS ([PR #30](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/30)), detección de Codex en `ChatGPT.app` para macOS ([crossmem#10](https://github.com/WiseYaroslav28/crossmem/pull/10)), idea de Wrapped 2026 y corrección de caché CDN.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — **Indicador de cuota de modelo** `5h / 1w` siempre visible vía `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) y corrección de CPU sin WMI en Windows para `exit_patcher.cjs` ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).
- **[@Vldmrkh](https://github.com/Vldmrkh)** — corrección del hook `Stop` de Claude Code en CrossMem ([crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)), parser incremental de **Kiro IDE** ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)) y búsqueda semántica de tarjetas / Radar GPU Ollama ([crossmem#8](https://github.com/WiseYaroslav28/crossmem/issues/8)).
- **Diagnósticos de la comunidad e ideas:** **[@DiMaSta16](https://github.com/DiMaSta16)** (análisis de `remoteWindowSecurity.js` en Remote-SSH, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)), **[@Soodoqie](https://github.com/Soodoqie)** (enrutamiento local `OpenAI / Ollama` por tarea, [Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)), **[@kuko21061-prog](https://github.com/kuko21061-prog)** (codificación CP1251 en el menú contextual de Windows, [Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)) y **Nilesh Sharma** (presupuesto `maxChars` de lectura de turnos).

Publicado bajo la [Licencia MIT](../LICENSE).
