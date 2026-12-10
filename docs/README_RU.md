# 🚀 AntiGravity Features (Toolkit) v5.6 — 12 языков, общая память между IDE и ИИ-инструменты для Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.6.0-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.8.0-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-быстрая-установка-в-1-строку)
[![Languages](https://img.shields.io/badge/языки-12%20(автоопределение%20ОС)-8b5cf6.svg)](#-12-языков-7-шаговый-тур-квоты-и-wrapped-2026)
[![Hot Backend Handoff](https://img.shields.io/badge/Обновления-Hot%20Backend%20Handoff%20(без%20рестарта)-10b981.svg)](#-бесшовные-обновления-hot-backend-handoff-и-каналы-stable--beta)
[![Donate Tribute](https://img.shields.io/badge/💜_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Обзор%20(12%20языков)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 Языки README (12):</strong><br/>
  <a href="../README.md">English</a> ·
  <strong>Русский</strong> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_TR.md">Türkçe</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a>
</p>

> **Лёгкий, 100% локальный модульный набор для Google AntiGravity 2.0 (Windows, macOS и Linux).**
> Работает сразу после установки с **0 API-ключей** (12 языков интерфейса, поиск `<50 мс` по AntiGravity, Codex и Claude, двойные шкалы квот `5h/1w`, Рентген контекста, закладки, Wrapped 2026) — а при подключении бесплатного Google Gemini API, подписочного CLI или локальной Ollama открывает **Память проекта «Летописец»**, **ветки чатов со слиянием конфликтов**, **Умное сжатие `/compact`** и **тандем моделей**.

---

## 🧭 Оглавление
1. [Быстрая установка в 1 строку](#-быстрая-установка-в-1-строку)
2. [Что включено сразу (0 ключей), а что по желанию (ИИ)](#-что-включено-сразу-0-ключей-а-что-по-желанию-ии)
3. [Свежие скриншоты интерфейса (v5.6 + CrossMem v1.8)](#-свежие-скриншоты-интерфейса-v56--crossmem-v18)
4. [Память проекта «Летописец», нативные проекты и ветки чатов](#-память-проекта-летописец-нативные-проекты-и-ветки-чатов)
5. [Единый интерфейс 1-в-1 в Codex и Claude (CrossMem v1.8)](#-единый-интерфейс-1-в-1-в-codex-и-claude-crossmem-v18)
6. [Центр моделей, живые подписки CLI и SSE heartbeat](#-центр-моделей-живые-подписки-cli-и-sse-heartbeat)
7. [Умное сжатие `/compact` и Рентген контекста](#-умное-сжатие-compact-и-рентген-контекста)
8. [4-слойный гибридный поиск по чатам (`Ctrl+Shift+F`)](#-4-слойный-гибридный-поиск-по-чатам-ctrlshiftf)
9. [12 языков, 7-шаговый тур, квоты и Wrapped 2026](#-12-языков-7-шаговый-тур-квоты-и-wrapped-2026)
10. [Бесшовные обновления (Hot Backend Handoff) и каналы Stable / Beta](#-бесшовные-обновления-hot-backend-handoff-и-каналы-stable--beta)
11. [Приватность, безопасность и архитектура](#-приватность-безопасность-и-архитектура)
12. [Поддержка, авторы и лицензия](#-поддержать-проект)

---

## ⚡ Быстрая установка в 1 строку

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS и Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 Без терминала: вставьте 1 сообщение прямо в чат AntiGravity</summary>

- **Windows:** `Установи AntiGravity Features (Toolkit) с https://github.com/WiseYaroslav28/antigravity-features-v2 выполнив в PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Установи AntiGravity Features (Toolkit) с https://github.com/WiseYaroslav28/antigravity-features-v2 выполнив в bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

</details>

<details>
<summary>🗑️ Чистое удаление в 1 клик</summary>

Откройте меню **`(i)` → Инфо → Удалить AntiGravity Features…**, или выполните:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 Плагин пропал после официального обновления AntiGravity (например `44.9.1`)?**  
> Ваши настройки, закладки, ключи и база `~/.crossmem/memory.db` **не стираются**. Откройте AntiGravity, подождите ~30 секунд (фоновый MCP-сервер сам соберёт `app.asar.patched`), затем **полностью закройте AntiGravity из трея** (правой кнопкой по иконке в трее → **Выход**) и запустите снова — всё восстановится автоматически.

---

## 🚦 Что включено сразу (0 ключей), а что по желанию (ИИ)

| Модуль / Функция | По умолчанию | Нужен ключ / ИИ? | Node.js |
| :--- | :---: | :---: | :---: |
| **Локализация на 12 языков** (`9 270+` терминов, автоопределение ОС) | ✅ **Вкл** | Нет (`0` ключей) | `20+` |
| **Двойные шкалы квот `5h / 1w`** через `agy usage --json` (от [@BasimovIF-AI](https://github.com/BasimovIF-AI)) | ✅ **Вкл** | Нет (`0` токенов) | `20+` |
| **Гибкий поиск по всем IDE** (`Ctrl+Shift+F`: `Все / Проект / Текущий чат` + мульти-выбор `AGY · Codex · Claude` + `FTS5` + граф) | ✅ **Вкл** | Нет (`0` ключей) | `20+` *(кросс-IDE `22.5+`)* |
| **Рентген контекста**, **Закладки**, **Ширина чата**, **Экспорт в `.md`** | ✅ **Вкл** | Нет (`0` ключей) | `20+` |
| **7-шаговый тур по интерфейсу** + **Локальный `/guide`** + **Wrapped 2026** | ✅ **Вкл** | Нет (`0` ключей) | `20+` |
| **Hot Backend Handoff** + переключатель каналов **Stable / Beta** | ✅ **Вкл** | Нет (`0` ключей) | `20+` |
| **Память проекта «Летописец» (BETA)** — нативные проекты, ветки чатов, слияние конфликтов | ⚪ **По желанию** | 🤖 Бесплатный Gemini API (`0%` квоты IDE), CLI или Ollama | `>= 22.5.0` |
| **Умное сжатие `/compact` (BETA)** — отбор тезисов ИИ, медиа `L0` и Handoff | ⚪ **По желанию** | 🤖 Бесплатный Gemini API, CLI, Ollama, OpenAI или Claude | `>= 22.5.0` |
| **Векторы и Rerank** (`ONNX CPU` / `Ollama GPU` / `Gemini API` + `Decision / Ollama / API LLM` Rerank, профили per-IDE) | ⚪ **По желанию** | Нет для ONNX/Ollama (`0 МБ` до включения) | `20+` |

---

## 🖼️ Свежие скриншоты интерфейса (v5.6 + CrossMem v1.8)

*(Все скриншоты сняты в реальном Chromium на чистых демонстрационных проектах — без личных данных.)*

### Память проекта «Летописец» + объёмные подсказки `?` на каждой настройке
![Память проекта и подсказки](../assets/previews/ru/chronicle.webp)

### Гибкий 4-слойный поиск (`Ctrl+Shift+F`: `Все / Проект / Текущий чат` + `AGY · Codex · Claude`)
![AntiGravity Features v5.6 Search (ru)](../assets/previews/ru/search.webp)

### Этап 2: слияние ветки чата с разбором конфликтов
![Слияние ветки чата](../assets/previews/ru/branch-merge.webp)

### Центр моделей, живые подписки CLI и тандем задач
<table><tr><td width="50%"><img src="../assets/previews/ru/search-settings.webp" alt="AntiGravity Features v5.6 Search Settings (ru)" /></td><td width="50%"><img src="../assets/previews/ru/models-cli.webp" alt="Модели и подписки CLI" /></td></tr></table>

### Единый интерфейс CrossMem v1.8 1-в-1 внутри Codex и Claude (липкая шапка)
![CrossMem 1-в-1 в Codex](../assets/previews/ru/crossmem-unified.webp)

<details>
<summary>✨ «Что нового в v5.4 + CrossMem v1.7», 12 языков интерфейса и видеообзор</summary>

![Что нового v5.4](../assets/preview-spotlight-v54.png)

![Мультиязычный интерфейс RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Мультиязычный интерфейс KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Видеообзор на YouTube (12 языков)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🧠 Память проекта «Летописец», нативные проекты и ветки чатов

Работает на встроенном ядре [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) (`~/.crossmem/memory.db`, SQLite WAL) — сохраняет живые решения и правила между диалогами без раздувания контекста:

- **Нативный реестр проектов по ID:** читает реальные проекты AntiGravity (`agy:<uuid>` из `~/.gemini/config/projects/*.json` + `conversation_summaries.db`) и Codex (`codex:<uuid>` из `.codex-global-state.json`). Поддерживает проекты с **0 папок**, **несколькими папками** и **разные проекты в одной папке** (никогда не сливает два разных проекта внутри одной IDE). Временные служебные папки Codex (`new-chat-*`, UUID) скрываются автоматически.
- **Кросс-IDE автосвязи и ручная связка:** автоматически связывает проекты строго **между разными IDE** (`AntiGravity ↔ Codex ↔ Claude`) по совпадению путей или Git remote — плюс кнопки ручной привязки/отвязки прямо в панели проекта.
- **Строгая изоляция автономных чатов (`🔒 Автономный чат`):** чаты без проекта (`global-unassigned`) по умолчанию жёстко изолированы каждый в себе — ноль утечек в соседние диалоги и ноль фантомных счётчиков чужих IDE. Любой автономный чат можно привязать к существующему или новому 0-папочному проекту (с замком `manual_project_lock = 1`) или перенести кнопкой **«🚀 В новый чат проекта»** через официальный `ConversationService/CreateConversation` / Handoff-промпт (**без правки бинарных `.db`/Protobuf баз AntiGravity**).
- **Ветки чатов и «↗ Влить ветку (N)»:** внутри любого проекта можно переключить чат в режим **«Ветка чата»** — новые гипотезы останутся приватными до тех пор, пока вы не нажмёте **«↗ Влить ветку (N)»** и не выберете действие для каждого пересечения (`Заменить карточку проекта`, `Добавить рядом`, `Оставить проектную`, `Пропустить`) с сохранением ревизий и связей `supersedes`.
- **3 плоскости памяти и дельта-подача:** `В фокусе` (полные факты L3, цель, файлы) · `В фоне` (1–2 строки) · `Отложенные` (только заголовок, `~0` токенов) · `Архив` (`0` токенов, оживляется при упоминании). На неизменённых ходах передаётся **0 лишних токенов**; `Stop`-хук обновляет память после финального ответа; автоматика **никогда не самозакрепляет** карточки.
- **Объёмные hover/focus-подсказки `?`:** рядом с каждой строчкой настроек Летописца и области памяти есть иконка `?` с понятным описанием: что делает опция, что вы получаете, как влияет на квоты/скорость и что для неё требуется.

---

## 🔗 Единый интерфейс 1-в-1 в Codex и Claude (CrossMem v1.8)

Если вы параллельно работаете в AntiGravity, Codex Desktop и Claude Desktop/Code:
- **Знакомый дизайн 1-в-1 с липкой шапкой:** MCP App (SEP-1865), Sidecar и WebUI в CrossMem используют единый движок с липкой верхней панелью, повторяющей топбар AntiGravity Features (`🔍 Поиск · 📝 Память · ✂️ /compact · 🖼️ Медиа · ⚙️ Меню · ✨ · 12 языков`).
- **Жёсткая привязка к открытому чату текущей IDE:** в Codex и Claude CrossMem автоматически привязывается строго к текущему открытому диалогу и проекту именно этой IDE — **ноль утечек сессий AntiGravity в Codex**.
- **Запуск в 1 клик:** карточка скилла `$crossmem` или `/prompts:crossmem` в Codex, `/crossmem` в Claude.

---

## 🤖 Центр моделей, живые подписки CLI и SSE heartbeat

В меню **`(i) → Модели`** подключается любая удобная схема (ключи хранятся локально с правами `0600`):

| Движок | Расход квоты IDE | Плюсы | Кому подходит |
| :--- | :---: | :--- | :--- |
| **Офлайн** *(по умолчанию)* | `0%` | Поиск `<50 мс`, граф связей, 12 языков, шкалы квот | Всем сразу после установки |
| **Бесплатный Google Gemini API (BYOK)** | **`0%` квоты IDE** | Пул ключей, учёт `RPD / RPM` по Pacific Time, автокаскад (`3.5 Flash Lite → 3.1 Flash Lite → Gemma 4`) + `gemini-decision-1` (`0` выходных токенов) | Лучший бесплатный вариант для Летописца и `/compact` |
| **OpenAI-совм. / Локальный ПК / Anthropic** | `0%` квоты IDE | Ollama, LM Studio, OpenRouter, NVIDIA NIM, DeepSeek, Claude API | Локальная приватность или свои облачные API |
| **Подписочный CLI (`agy`, `codex`, `claude`, `gemini`)** | Тратит 5h/нед. квоту | Живое обнаружение актуальных моделей (без мёртвого хардкода) + горячий брокер | Максимальное качество без API-ключей |
| **Комбо-тандем *(рекомендуется)*** | Минимальный | Бесплатный `gemini-decision-1` делает быстрый радар (`0.4 с`, `0%` квоты IDE), сильный CLI/API включается только на важных ходах | Идеальный баланс точности и расхода квот |

- **SSE-стриминг с живым heartbeat:** долгие ответы Gemini/Gemma не обрываются по жёсткому таймеру, пока приходят чанки, а зависшие запросы мгновенно уходят в резерв.
- **Авто-cooldown на `408 / 503`:** перегруженные модели временно откладываются и каскад сразу переключается на живую модель.

---

## ✂️ Умное сжатие `/compact` и Рентген контекста

- **Локальный Рентген контекста (`<4 мс`):** компактная полоска в топбаре (`[ ▓▓▓░░ 24% ]`), раскладка (`База / Чат / Инструменты / Медиа`), активная модель, процент попаданий в кэш и настраиваемое предупреждение (`50%–95%`).
- **Умное сжатие `/compact` (BETA):** разбирает диалог с помощью подключённого ИИ на атомарные тезисы + ленивые описания медиа (`L0 + ссылка`), даёт выбрать для каждого пункта `Оставить / 1 строка / Убрать`, запускает нативный `/compact` в AntiGravity или копирует полный **Handoff** для нового чата.

---

## 🔍 4-слойный гибридный поиск по чатам (`Ctrl+Shift+F` / `⌘⇧F`)

- **Гибкие фильтры прямо в `Ctrl+Shift+F`:** мгновенное переключение **`Все чаты | Проект | Текущий чат`**, любая комбинация IDE (**`AGY · Codex · Claude`**), фильтр спикера (**`Все | Вы | ИИ`**) + **`☑ Субагенты`**, а для находок из Codex/Claude — просмотр контекста реплик и копирование прямо в окне поиска.
- **Профили поиска per-IDE + общий индекс на ПК:** тумблеры `BM25+`, `Граф`, `AI-векторы` и `Rerank` настраиваются отдельно для каждой IDE с кнопкой **«Применить ко всем IDE»**, единой векторной базой без дублей и стратегией **Narrow-First** в `SKILL.md` для агентов.
1. **Слой 1 — SQLite `FTS5 BM25+` (~15–50 мс):** всегда включён, стемминг RU/EN, поиск по всем IDE (`AntiGravity + Codex + Claude`).
2. **Слой 2 — Локальный граф связей (~3 мс):** связывает диалоги по общим изменённым файлам, символам кода и ссылкам `conversation://`.
3. **Слой 3 — Опциональные векторы (`ONNX CPU` / `Ollama GPU` / `Gemini API`):** `0 МБ` до включения; локальный `e5-small` / `EmbeddingGemma 300M`, GPU Ollama (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`) или `gemini-embedding-001` (`768d`).
4. **Слой 4 — Опциональный точный Rerank (`Decision` / `Ollama офлайн` / `API LLM`):** пересортировка топ-12 через `gemini-decision-1` (`~0.3 с`, `0` выходных токенов), 100% офлайн Ollama или быстрый API LLM (без траты CLI-квот `5h/1w`).

---

## 🌍 12 языков, 7-шаговый тур, квоты и Wrapped 2026

- **12 языков с автоопределением ОС:** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`9 270+` терминов в каждой локали, ленивая подгрузка в IndexedDB).
- **7-шаговый интерактивный тур** + локальный справочник **`/guide`** на 12 языках.
- **Двойные шкалы квот `5h / 1w`** (от [@BasimovIF-AI](https://github.com/BasimovIF-AI)): зелёная (`5h`) и индиго (`1w`) шкалы рядом с выбором модели с мгновенным обновлением при переключении модели.
- **Удобство чата:** пресеты ширины (`Std / 960px / 1200px / Full`), закладки на любые реплики, экспорт чата в `.md` в 1 клик, сохранение геометрии окон на нескольких мониторах, сворачивание/разворачивание из трея Windows, `codesign` и `mac_updater.cjs` на macOS.
- **AntiGravity Wrapped 2026:** 13 интерактивных сторис-слайдов (100% локально) + приватная карточка `1080×1920 PNG` без названий проектов.

---

## 🔄 Бесшовные обновления (Hot Backend Handoff) и каналы Stable / Beta

- **Hot Backend Handoff:** начиная с `v5.4` обновления серверной части (`index.js`) и встроенного CrossMem подхватываются на лету через локальный HTTP-демон (~0.7 с, без зомби-процессов, MCP stdio не рвётся) — **перезапускать IDE для бэкенд-обновлений больше не нужно**.
- **Каналы Stable и Beta:** по умолчанию все получают только стабильные релизы (`main`). Тумблер **`Инфо → Бета-обновления (ранний доступ)`** включает ранние сборки из ветки `beta` (они также видны на GitHub Releases с плашкой **`Pre-release`**).
- **Тихий Spotlight:** карточка **`✨ Что нового`** всегда открывается вручную из вкладки «Инфо» и не мешает всплывашками на мелких фиксах, бетах и в первые 24 часа после установки.

---

## 🔒 Приватность, безопасность и архитектура

- **100% локально, без телеметрии и прокси:** никакой облачной БД, никакого перехвата OAuth/аккаунтов, никакого `eval`/`new Function`, только `127.0.0.1` с проверкой `Origin`/CSRF и автоматической маскировкой секретов.
- **Только чтение баз AntiGravity:** плагин никогда не модифицирует бинарные `.db` и Protobuf-файлы диалогов AntiGravity.

<details>
<summary>🗂️ Архитектура репозитория</summary>

| Файл / Папка | Назначение |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Модульный сборщик UI без зависимостей (авто-синхронизация версии из `version.json`) → `localization_injected.js`. |
| [`locales/`](../locales/) | 11 лениво подгружаемых словарей (`9 270+` терминов в каждом). |
| [`index.js`](../index.js) | Локальный MCP-сервер, Hot Backend Handoff демон, Stable/Beta автообновлятор, Рентген контекста, поиск и API CrossMem на `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Мост ко встроенному [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) (нативные проекты, слияние веток, Летописец, `/compact`, пул CLI, единый Core Daemon). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | Граф связей, опциональные ONNX-векторы и BYOK `gemini-decision-1`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | Безопасный патчер `app.asar` с V8-проверкой синтаксиса, фоновый swapper при закрытии и обновлятор для macOS. |

</details>

---

## 💜 Поддержать проект

Если **AntiGravity Features (Toolkit)** экономит вам время каждый день, поставьте ⭐ **звезду на GitHub** или поддержите разработку:

[![Поддержать через Tribute Web](https://img.shields.io/badge/💳_Банковские_карты_(РФ_и_мир)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Поддержать через Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Звёзды_и_карты-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Банковские карты (Web):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (карты и Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Крипта (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Автор и контрибьюторы

Автор: **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Арсений ([@MrRay57](https://github.com/MrRay57))** — адаптация под macOS, переподпись `codesign`, [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), идея Wrapped 2026 и фикс кэша CDN.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — индикатор 5-часовой и недельной квот моделей `5h / 1w` через `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) и zero-WMI фикс нагрузки CPU `WmiPrvSE.exe` в `exit_patcher.cjs` на Windows ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

Лицензия: [MIT License](../LICENSE).
