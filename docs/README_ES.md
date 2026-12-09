# 🚀 AntiGravity Features (Toolkit) v5.0.1 — Suite multilingüe, de memoria e IA para Google AntiGravity 2.0

![AntiGravity Features (Toolkit) v5.0.1](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.0.1-blue.svg)](../version.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Target](https://img.shields.io/badge/Google%20AntiGravity-2.0%2B-orange.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#1--12-idiomas-con-autodetección-del-so-y-carga-diferida)
[![Zero CDP](https://img.shields.io/badge/Hot--Reload-Zero%20CDP%20Required-10b981.svg)](../index.js)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 Idiomas del README:</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <strong>Español</strong> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_TR.md">Türkçe</a>
</p>

> **Un toolkit modular de UI, memoria entre IDEs e IA, limpio, ligero y 100 % local para Google AntiGravity 2.0 (Windows, macOS y Linux):**
> **Arquitectura modular + [CrossMem v1.0.1](https://github.com/WiseYaroslav28/crossmem) integrado** (**Memoria de Proyecto / Crónica** con modos **Todo el proyecto / Este chat** y fuentes de Codex/Claude + **`/compact` inteligente** con reconocimiento multimedia), **búsqueda híbrida de chats en 4 capas** (`Ctrl+Shift+F`), **Model Hub unificado de 3 estándares** (Google Gemini con `RPD|RPM`, OpenAI-compatible / Ollama / NVIDIA NIM, Anthropic Claude), **barras duales de cuota `5h/1w`** (por [@BasimovIF-AI](https://github.com/BasimovIF-AI)), **12 idiomas de interfaz con autodetección del SO (9,270+ términos por idioma)**, **Wrapped 2026**, guía local **`/guide`**, **Context X-Ray**, **marcadores**, **exportación a Markdown en 1 clic** y **actualizaciones automáticas en vivo sin CDP**.

---

## 🎬 Recorrido completo v3.9 (audio y subtítulos en 12 idiomas)

[![Ver demo de AntiGravity Features Toolkit en YouTube (12 idiomas)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

*Haz clic para ver en YouTube — narración nativa y subtítulos disponibles en los 12 idiomas.*

---
## 🖼️ Vistas previas de la interfaz en vivo

### Controles del Toolkit, Monitor local de contexto y Menú de 12 idiomas
![Controles de AntiGravity Features (Toolkit)](../assets/preview-toolkit.png)

### Localización multilingüe en vivo (`RU`, `简体中文`, `日本語`, `Español`)
![Localización multilingüe RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

<details>
<summary>🌍 Ver más idiomas (<code>한국어</code>, <code>Deutsch</code>, <code>Français</code>, <code>Português (BR)</code>, <code>繁體中文</code>, <code>Українська</code>, <code>Türkçe</code>)</summary>

![Localización multilingüe KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

</details>

---

## ✨ Novedades en `v5.0` (¿Por qué saltamos de `v3.11` → `v5.0`?)

`v5.0` es un **gran salto arquitectónico**: el toolkit ahora funciona sobre un registro modular limpio ([`modules.json`](../modules.json)) e incluye integrado el motor completo de memoria entre IDEs [**CrossMem v1.0.1**](https://github.com/WiseYaroslav28/crossmem) (`crossmem-bundle/`), sin necesidad de instalación externa. *(¿Solo necesitas CrossMem para Codex / Claude sin AntiGravity? Usa el repositorio independiente [`WiseYaroslav28/crossmem`](https://github.com/WiseYaroslav28/crossmem) con su propia interfaz web local.)*

### 🚦 Activado por defecto vs. opcional

| Módulo / Función | Por defecto | ¿Requiere clave API? | Node.js |
| :--- | :---: | :---: | :---: |
| **Localización de UI en 12 idiomas** (autodetección del SO) | ✅ **Activo** | No (`0` claves) | `20+` |
| **Context X-Ray, Marcadores, Wrapped 2026 y `/guide`** | ✅ **Activo** | No (`0` claves) | `20+` |
| **Búsqueda inteligente de chats** (`Ctrl+Shift+F`, SQLite `FTS5` + grafo) | ✅ **Activo** | No (`0` claves) | `20+` *(entre IDEs `22.5+`)* |
| **Barra de cuota de modelos (`5h / 1w`)** por [@BasimovIF-AI](https://github.com/BasimovIF-AI) (PR #10) | ✅ **Activo** | No (`0` tokens) | `20+` |
| **Compactación inteligente (`/compact`)** (selector de tesis + media L0) | ✅ **Activo** *(listo)* | 🤖 Sí (modelo IA) | `>= 22.5.0` |
| **Memoria de Proyecto / Crónica (CrossMem)** — tarjetas auto y hook | ⚪ **Inactivo** *(opcional)* | 🤖 Sí *(modelo IA: Gemini / Ollama / OpenAI / Claude)* | `>= 22.5.0` |
| **Vectores semánticos ONNX sin conexión** (`e5-small` / `EmbeddingGemma`) | ⚪ **Inactivo** *(opcional)* | No (ONNX local) | `20+` |

*(En Node 20 todas las funciones principales de UI, idioma, cuotas, X-Ray, marcadores y Wrapped siguen funcionando con normalidad; CrossMem muestra un aviso claro para actualizar a Node `>= 22.5.0` y usar `node:sqlite` integrado.)*

### Lo más destacado de `v5.0.0 – v5.0.1`
- **🧠 Memoria de Proyecto / Crónica (CrossMem v1.0.1 integrado):** memoria temática en 3 planos (`Foco · Contexto · Después · Archivo`) guardada localmente en `~/.crossmem/memory.db` (compartida entre **AntiGravity, Codex Desktop y Claude Desktop/Code**), con aislamiento en 1 clic **Todo el proyecto / Este chat**, chips de IDEs externos (`Codex`, `Claude`), **pantalla de bienvenida vacía limpia** (sin tarjetas ajenas de `No workspace` ni reloj de arena cuando no hay ningún chat abierto) y **hook `PreInvocation` solo-delta** (`0` tokens extra si no hubo cambios).
- **✂️ `/compact` inteligente:** revisa tu conversación activa antes de `/compact`, extrae tesis atómicas y resúmenes multimedia diferidos (`L0 + enlace`), y te deja elegir qué conservar, acortar o descartar.
- **🤖 Model Hub unificado de 3 estándares (`(i) → AI`):** un solo lugar para **Google Gemini API** (pool multiclave + barras `RPD | RPM` en 2 columnas con reinicio en hora del Pacífico), **OpenAI-compatible / PC local** (OpenRouter, NVIDIA NIM, DeepSeek, Ollama, LM Studio) y **Anthropic Claude**.
- **📊 Barras duales apiladas de cuota `5h / 1w` (por [@BasimovIF-AI](https://github.com/BasimovIF-AI)):** barras nítidas esmeralda (`5h`) + índigo (`1w`) junto al selector de modelos con actualización instantánea al cambiar de modelo (`MutationObserver`).
- **🛡️ Corrección de persistencia del parche en Windows `44.9.1` + notificación del SO en 12 idiomas:** corrige el error de autocierre `taskkill /T` en `exit_patcher.cjs`, añade preparación atómica de `app.asar.patched` con verificación 4× SHA-256 y muestra una notificación nativa discreta en tu idioma tras actualizar AntiGravity para recordarte cerrar por completo desde la bandeja del sistema.

---

## 🛟 Solución de problemas: ¿desapareció el plugin tras actualizar AntiGravity?

Cuando el cliente oficial Google AntiGravity se actualiza (p. ej. a `44.9.1`), reemplaza `app.asar` por una copia nueva sin parchear — **tu `mcp_config.json`, ajustes, marcadores y base de memoria (`~/.crossmem/memory.db`) NO se borran**, por lo que **normalmente NO necesitas reinstalar**:

1. **Recuperación automática (recomendado):** abre AntiGravity, espera **~30 segundos** para que el servidor MCP en segundo plano (`index.js`) descargue `v5.0` y genere `app.asar.patched`, luego **cierra AntiGravity por completo desde la bandeja del sistema** (clic derecho en el icono de la bandeja → **Quit / Salir**; ¡hacer clic en `×` solo minimiza a la bandeja!) y vuelve a abrirlo.
2. **Si `autoUpdate` estaba desactivado o sigue sin parchear:** ejecuta el instalador de 1 línea de abajo (`install.ps1` en Windows o `install.sh` en macOS y Linux); todos tus ajustes, claves API y `~/.crossmem/memory.db` permanecen intactos.

---

## ✨ Funciones principales (`v3.x` → `v5.0`)

### 1. 🌍 12 idiomas con autodetección del SO y carga diferida
Google AntiGravity 2.0 viene únicamente en inglés. **AntiGravity Features (Toolkit)** detecta automáticamente el idioma de tu sistema operativo al primer inicio (`navigator.languages` / `Intl`), sin configuración manual:
- **SO en japonés** → se abre directamente en japonés (`[ EN | JA ▾ ]`)
- **SO en ruso** → se abre directamente en ruso insignia pulido al 100 % (`[ EN | RU ▾ ]`)
- **SO en inglés** → permanece en el inglés original (`[ 🌐 EN ▾ ]`) con todas las funciones del UX Toolkit activas, sin forzar traducciones
- **Cambio instantáneo y cero sobrecarga:** los paquetes de idiomas distintos del inglés (`9,270+` términos de UI y plugins cada uno) se cargan bajo demanda y se almacenan en caché en `IndexedDB` — solo **un** idioma activo permanece en memoria.

| Código | Idioma | README | Cobertura |
| :--- | :--- | :--- | :--- |
| `en` | **English** | [README.md](../README.md) | Original nativo + UI completa del Toolkit |
| `ru` | **Русский** | [README_RU.md](README_RU.md) | UI insignia pulida al 100 % a mano + 116 plugins del Marketplace + motor dinámico de pasos |
| `zh-CN` | **简体中文** | [README_ZH_CN.md](README_ZH_CN.md) | Diccionario completo de UI y plugins (9,270+ términos) + plantillas dinámicas + UI del Toolkit |
| `zh-TW` | **繁體中文** | [README_ZH_TW.md](README_ZH_TW.md) | Diccionario completo de UI y plugins (9,270+ términos) + plantillas dinámicas + UI del Toolkit |
| `es` | **Español** | [README_ES.md](README_ES.md) | Diccionario completo de UI y plugins (9,270+ términos) + plantillas dinámicas + UI del Toolkit |
| `pt-BR` | **Português (BR)** | [README_PT_BR.md](README_PT_BR.md) | Diccionario completo de UI y plugins (9,270+ términos) + plantillas dinámicas + UI del Toolkit |
| `ja` | **日本語** | [README_JA.md](README_JA.md) | Diccionario completo de UI y plugins (9,270+ términos) + plantillas dinámicas + UI del Toolkit |
| `ko` | **한국어** | [README_KO.md](README_KO.md) | Diccionario completo de UI y plugins (9,270+ términos) + plantillas dinámicas + UI del Toolkit |
| `de` | **Deutsch** | [README_DE.md](README_DE.md) | Diccionario completo de UI y plugins (9,270+ términos) + plantillas dinámicas + UI del Toolkit |
| `fr` | **Français** | [README_FR.md](README_FR.md) | Diccionario completo de UI y plugins (9,270+ términos) + plantillas dinámicas + UI del Toolkit |
| `uk` | **Українська** | [README_UK.md](README_UK.md) | Diccionario completo de UI y plugins (9,270+ términos) + plantillas dinámicas + UI del Toolkit |
| `tr` | **Türkçe** | [README_TR.md](README_TR.md) | Diccionario completo de UI y plugins (9,270+ términos) + plantillas dinámicas + UI del Toolkit |

---

### 2. 🧠 Monitor local de ventana de contexto (cero latencia, totalmente configurable)
No vuelvas a verte sorprendido por una compactación automática repentina a mitad de una tarea. Lee el final del archivo local `transcript.jsonl` de tu conversación activa directamente desde disco en **< 4 ms** (sin sondeo al servidor, cero retrasos):
- **Activable/Desactivable** en cualquier momento desde el panel del Toolkit.
- **Barra de progreso en miniatura integrada** (casilla opcional): se ubica de forma discreta justo antes del selector de idioma en la barra superior (`[ ▓▓▓░░ 42% ]`), con animación suave al cambiar de chat, niveles de color (esmeralda → ámbar → coral) y desglose al hacer clic anclado limpiamente debajo de la barra (tokens exactos `usados / límite`, modelo activo, tasa de aciertos en caché, tokens de la última respuesta y botón de 1 clic `Copiar /compact`).
- **Alerta automática con umbral personalizable** (`50%` – `95%`, por defecto `80%`): cuando la barra en miniatura está oculta, se despliega automáticamente de forma discreta bajo la barra superior una vez por ciclo de llenado cuando tu chat activo se acerca al umbral elegido.

---

### 3. 📐 Diseño del chat y herramientas de productividad (lo que falta en los ajustes nativos de apariencia)
AntiGravity ya gestiona de forma nativa los temas de color y el tamaño de fuente, por lo que **Toolkit** evita duplicidades y añade solo lo que realmente falta:
- **Ancho de la columna del chat:** alterna entre `Std`, `960px`, `1200px` y `Full (94%)` para monitores ultrapanorámicos.
- **Marcadores de mensajes:** pasa el cursor sobre cualquier mensaje tuyo o respuesta de la IA y pulsa el marcador a la derecha para guardarlo (con etiqueta opcional), y vuelve directo a cualquier tema desde el botón de marcadores en la barra superior. Activación opcional en Toolkit.
- **Exportación del chat a Markdown (`.md`) en 1 clic:** exporta limpiamente desde disco toda la conversación activa (incluidos los turnos fuera de pantalla) en un archivo Markdown estructurado.
- **Correcciones de UI y SO:** panel de selector de modelos ampliado (evita nombres e insignias truncadas), persistencia de geometría de ventana en múltiples monitores, restauración con clic izquierdo en la bandeja del sistema de Windows y soporte seguro para `codesign` y `mac_updater.cjs` en macOS.

---

### 4. 🛡️ Limpio, seguro y 100 % local
- **Sin proxies, sin interceptación de red, sin manipulación de OAuth ni cuentas, cero telemetría.**
- **Sin necesidad de puerto CDP:** recarga en caliente a través de `127.0.0.1:39228` y valida cada archivo actualizado mediante comprobación de sintaxis V8 (`node --check`) antes de aplicarlo.
- **Desinstalación limpia en 1 clic** directamente desde el panel del Toolkit en la barra superior (o con un comando de 1 línea en terminal), restaurando el archivo `app.asar` original de fábrica.

---

## ⚡ Instalación en 1 línea (Windows y macOS)

### Opción 1 — Terminal (funciona incluso sin Git)

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

**macOS (Apple Silicon e Intel — incluye refirmado automático con `codesign`):**
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

### Opción 2 — Pedírselo al propio AntiGravity (prompt de autoinstalación)
Pega esto en cualquier chat de AntiGravity:
- **Windows:**
  > `Instala AntiGravity Features (Toolkit) desde https://github.com/WiseYaroslav28/antigravity-features-v2 ejecutando en PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS:**
  > `Instala AntiGravity Features (Toolkit) para macOS desde https://github.com/WiseYaroslav28/antigravity-features-v2 ejecutando en bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

### 🗑️ Desinstalación limpia
Abre el panel **`i`** del Toolkit → pestaña **Actualizaciones** → **Desinstalar toolkit…**, o ejecuta:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS & Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

---

## 🗂️ Arquitectura

| Archivo / Carpeta | Propósito |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Código fuente modular (`i18n-core.js`, `helpers.js`, `dict-ui.js`, `dict-plugins.js`, `step-engine.js`, `regex-rules.js`, `dom-engine.js`, `toolkit-features.js`, `topbar-ui.js`, `terminal-boot.js`) compilado sin dependencias (`npm run build`). |
| [`locales/`](../locales/) | Diccionarios JSON de carga diferida (9,270+ términos cada uno) para `zh-CN`, `zh-TW`, `es`, `pt-BR`, `ja`, `ko`, `de`, `fr`, `uk`, `tr` (en caché local en IndexedDB). |
| [`index.js`](../index.js) | Servidor MCP local, actualizador automático desde GitHub, recarga en caliente por HTTP (`/localization.js`), servidor de idiomas bajo demanda (`/locales/:lang.json`), monitor local de contexto (`/context-usage`) y exportador a Markdown (`/export-chat`) en `127.0.0.1:39228`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) y [`exit_patcher.cjs`](../exit_patcher.cjs) | Parcheador seguro de `app.asar` con validación de sintaxis V8 y reemplazo silencioso de actualizaciones en segundo plano. |
| [`mac_updater.cjs`](../mac_updater.cjs) | Actualizador seguro de AntiGravity para macOS con verificación de firma SHA-512 + Google LLC `EQHXZ8M8AV` y reversión atómica. |
| [`backup_manager.js`](../backup_manager.js) | Persistencia de posición y geometría de ventana para múltiples monitores. |

---

## 💜 Apoyar y donar

Si **AntiGravity Features (Toolkit)** te ahorra tiempo cada día, puedes apoyar su desarrollo desde cualquier parte del mundo:

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Tarjetas bancarias (Web):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (tarjetas y Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Cripto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨💻 Autor y colaboradores

Creado por **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Hashnode (ES · 8 idiomas)](https://wiseyaroslav.hashnode.dev) · [Dev.to (EN)](https://dev.to/yaroslav_wise_48c47c08c84) · [Habr (RU)](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru (RU)](https://vc.ru/id6168328) · [Qiita (JA)](https://qiita.com/WiseYaroslav28) · [Velog (KO)](https://velog.io/@wiseyaroslav28/posts) · [TabNews (PT-BR)](https://www.tabnews.com.br/Yaroslav)

Agradecimiento especial a **[@MrRay57](https://github.com/MrRay57)** por la adaptación a macOS, el refirmado con `codesign`, el estilo adaptativo de la barra superior y [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)).

Agradecimiento especial a **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** por proponer e implementar el **indicador de cuota de modelos `5h/1w`** siempre visible (5 horas y semanal) mediante el comando oficial `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)).

Publicado bajo la [Licencia MIT](../LICENSE).
