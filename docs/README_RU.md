# 🚀 AntiGravity Features (Toolkit) v5.8: 12 языков, общая память между IDE и ИИ-инструменты для Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.8.6-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.12.15-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-поддержка-платформ-и-ide-честный-статус)
[![Languages](https://img.shields.io/badge/языки-12%20(автоопределение%20ОС)-8b5cf6.svg)](#-4-12-языков-квоты-5h1w-закладки-и-комфорт-чата)
[![Hot Backend Handoff](https://img.shields.io/badge/Обновления-Hot%20Backend%20Handoff%20(без%20рестарта)-10b981.svg)](#-бесшовные-обновления-hot-backend-handoff-и-каналы-stable--beta)
[![Donate Tribute](https://img.shields.io/badge/💜_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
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

> **100% локальный модульный набор для Google AntiGravity 2.0 (Windows, macOS и Linux) со встроенным CrossMem v1.12.15.**
> Сразу после установки (`0` API-ключей) работают поиск `<50 мс` по 5 IDE (включая офлайн-парсинг PDF/DOCX/XLSX и CPU-векторы EmbeddingGemma 2), перевод интерфейса и плагинов на 12 языков, двойные шкалы квот `5h/1w`, Рентген контекста, локальные Закладки (основной чат и ветки `/btw`), Wrapped 2026 и встроенная Самодиагностика. А за 30 секунд с бесплатным ключом Gemini API, подписочным CLI или локальной Ollama открываются **Память проекта «Летописец»**, **консолидация «Навести порядок»**, **контроль противоречий** и **интерактивное Умное сжатие `/compact`**.

---

## 🧭 AntiGravity Features или CrossMem: что ставить именно вам?

- **Работаете в Google AntiGravity 2.0?** Ставьте **AntiGravity Features v5.8.6** прямо здесь: [**CrossMem v1.12.15**](https://github.com/WiseYaroslav28/crossmem) **уже встроен внутри**, а установщик сам запускает единую настройку и Мастер первого запуска сразу для AntiGravity, Codex, Claude, OpenCode и Kiro.
- **Пользуетесь только OpenAI Codex Desktop / CLI, OpenCode, Claude Code / Desktop, Kiro IDE или Cursor** (без AntiGravity)? Ставьте отдельный [**CrossMem v1.12.15**](https://github.com/WiseYaroslav28/crossmem): та же база `~/.crossmem/memory.db` и интерфейс 1-в-1 без привязки к AntiGravity.

### ✨ Новое в v5.8.0..v5.8.6 + CrossMem v1.12.9..v1.12.15
- **Единый онбординг, активация памяти за 60 секунд и прогрев 5 чатов (`v5.8.6` + `CrossMem v1.12.15`):** установщики AntiGravity Features (`install.ps1` / `install.sh`) теперь запускают тот же финальный сценарий CrossMem (`setup`, офлайн-индекс, `daemon start` и Мастер настройки при свежей установке); ввод ключа Gemini API сразу включает `every_turn` и точный rerank поиска `gemini-decision-1` (сохраняя ручной `on_demand`); пустая вкладка Памяти показывает карточку быстрого старта и кнопку **«Собрать из последних 5 чатов (~20 сек)»**; мост `crossmem_bridge.js` берёт `setupPending` / `welcomeDue` напрямую из ядра CrossMem; добавлен proxy-aware фолбэк `curl` для автообновления и очистка старых ошибок автопатчера ([Issue #28](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/28), [Issue #29](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/29)).
- **Надёжные установщики Windows/macOS, перезапуск через Explorer и защита длинных путей (`v5.8.5`, [Issue #26](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/26), [Issue #27](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/27), [Issue #25](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/25)):** переход с `git pull --ff-only` на `git fetch + reset --hard` с обязательным `npm install`, чистый 7-bit ASCII без UTF-8 BOM в `install.ps1` для PowerShell 5.1, запуск `exit_patcher.cjs` через COM `ShellWindows` проводника Windows вне Job Object AntiGravity, безопасная распаковка `extractAsarSafe()` с длинными путями `\\?\`, тихий фолбэк для старого `agy CLI` и 3 исправления стабильности на macOS.
- **Уборка памяти «Навести порядок», контроль противоречий и офлайн-поиск по PDF/DOCX/XLSX (`v5.8.2`..`v5.8.5`):** безопасный предпросмотр уборки с **откатом в 1 клик**, проверка нарушений закреплённых правил и неудачных решений через `gemini-decision-1`, локальный CPU-парсер PDF/DOCX/XLSX/HTML/CSV, пресет **NVIDIA NIM**, кнопка **Wrapped 2026**, баннер диагностики на 12 языках, строго **opt-in** отправка очищенных отчётов с двусторонними ответами разработчика в настройках и 100% доперевод 12 языков включая пункты трея AntiGravity 2.41.1.

### ✨ Ключевое из v5.7.6..v5.7.8
- **EmbeddingGemma 2 (Gemma 4 · 8K), BGE-M3 1024d, наглядная настройка и единый учёт уведомления о звёздах (`v5.7.8` + `CrossMem v1.12.8`):** локальный CPU-поиск переведён на **EmbeddingGemma 2** (`~180 МБ` `q4` на Gemma 4, `768d`, окно `8192` токена, с тихой фоновой автоподготовкой) и **BGE-M3 568M** (`~545 МБ` `q8`, `1024d`, `8192` токена) с полным удалением устаревшей `e5-small`; добавлены индикатор «Настроить» в шапке, чек-лист готовности из 4 пунктов, подключение бесплатного Gemini API за 30 секунд в Мастере, установка панели AntiGravity в 1 клик из чистого CrossMem и глобальная синхронизация флага звёзд между всеми средами без повторов.
- **Полноценное Умное сжатие, мгновенный перехват `/smartcompact` и единые кнопки 5 сред (`v5.7.7` + `CrossMem v1.12.7`):** Smart `/compact` передаёт полный ИИ-конспект (`KEEP / BRIEF / SILENTLY OMIT`) без скриптовой обрезки, пропускает Pre-Turn Radar на `/compact`, выгружает длинный конспект Codex в `.crossmem/compact-handoff.md` с автоисключением в `.git/info/exclude`, выравнивает порядок и стиль кнопок во всех 5 средах с подписью «Рекомендуется» на 12 языках, удаляет дубли скилла `smartcompact` в AntiGravity и Codex и перехватывает клик по слэш-меню сразу на `pointerdown`.
- **Живое слэш-меню `/smartcompact`, сжатие в один клик и разделение окон Windows 11 (`v5.7.6`):** по вводу `/sm` или `/sma` открывается локальное меню `/smartcompact` и `/smartcompact auto`, кнопка «Сжать этот чат» сохраняет полный конспект в `memory.db` и автоматически отправляет короткий `/compact`, а окна AntiGravity теперь выставляют свой `AppUserModelID` (`com.google.antigravity`) и перезапускаются через проводник Windows без склейки с иконкой ChatGPT в панели задач.
- **Семантический поиск карточек, Ollama GPU в Радаре и очистка старых векторов (`CrossMem v1.12.6`, [crossmem#8](https://github.com/WiseYaroslav28/crossmem/issues/8) от [@Vldmrkh](https://github.com/Vldmrkh)):** встроенный CrossMem ищет по смыслу и синонимам как по чатам, так и по карточкам Летописца, поддерживает **Ollama (GPU)** в локальном Радаре, добавляет правильный префикс запросов `qwen3-embedding` с отсевом короткого шума (`/clear`, `"ddd"`), обновляет подпись движка в настройках и добавляет кнопку очистки старых векторных моделей.
- **Встроенная самодиагностика и баг-репорты в 1 клик:** живая проверка 6 подсистем (демоны, база SQLite, хуки, модели, векторы, очищенные ошибки), автопочинка в 1 клик и отправка дважды очищенного отчёта прямо в GitHub Issues даже без аккаунта на GitHub.
- **Полный доперевод плагинов и UI на 12 языков:** исправлен пропуск одиночных inline-слов в `dom-engine.js` и закрыты пропуски описаний плагинов и навыков по всем 12 языкам (`10 069` ключей, `0` пропусков).
- **Единый паритет 5 сред и проверка хуков Codex:** встроенный CrossMem v1.12.8 объединяет `AntiGravity`, `Codex`, `Claude`, `OpenCode` и `Kiro` (с полными MCP и хуками), добавляет в Мастер живую 4-статусную проверку доверия хуков Codex (`hooks/list`), исправляет плашку активной модели в Умном сжатии и хранит все настройки в `~/.crossmem/memory.db`.

## 🖥️ Поддержка платформ и IDE (честный статус)

| Платформа / IDE | Статус | Подробности |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **Проверено вживую** | Ежедневно проверяется в работе: полный интерфейс AntiGravity, Hot Backend Handoff, трей, zero-WMI `exit_patcher`, шапка Codex и виджет OpenCode (Бета). |
| **macOS** | ✅ **Проверено вживую** | Работает на 60+ реальных Mac (`codesign` и `mac_updater.cjs` от [@MrRay57](https://github.com/MrRay57)). *(Шапка CrossMem для Codex на macOS запускается через `crossmem launch codex`.)* |
| **Linux** | 🧪 **Проверено в CI** | Установщик и ядро CrossMem проверены на `ubuntu-latest` *(приложение Codex Desktop есть только под Win/macOS)*. |
| **Google AntiGravity 2.0** | ✅ **Проверено вживую** | Основная IDE — полная нативная интеграция, перевод DOM и плагинов на 12 языков, закладки в ветках `/btw` и самодиагностика. |
| **OpenAI Codex Desktop и CLI** | ✅ **Проверено вживую** | Встроенный CrossMem v1.12.8 даёт интерфейс 1-в-1, Zero-Patch шапку, закладки в `.turn-action-controls` и живую 4-статусную проверку `hooks/list`. |
| **OpenCode Desktop и CLI** | 🧪 **Бета (проверено вживую)** | Нативный парсер `opencode.db`, MCP и плагин-хук, живой виджет и отсутствие вендор-лока на 75+ провайдерах. |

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
<summary>🤖 Без терминала (1 сообщение в чат) · 🗑️ Чистое удаление в 1 клик</summary>

**Установка через чат AntiGravity:**
- **Windows:** `Установи AntiGravity Features (Toolkit) с https://github.com/WiseYaroslav28/antigravity-features-v2 выполнив в PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Установи AntiGravity Features (Toolkit) с https://github.com/WiseYaroslav28/antigravity-features-v2 выполнив в bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**Удаление в 1 клик:** Откройте **`(i)` → Инфо → Удалить AntiGravity Features…**, или выполните:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

<details>
<summary>🍎 Совет для macOS: чтобы система не переспрашивала доступ к папкам после обновлений (сертификат Keychain)</summary>

Начиная с `v5.6.1` ([PR #16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16) от [@MrRay57](https://github.com/MrRay57)), `auto_patcher.cjs` и `exit_patcher.cjs` автоматически подхватывают локальный сертификат подписи кода (`Antigravity Local`, `Antigravity Patcher`, `Antigravity Code Signing` или `AGY_CODESIGN_IDENTITY`) из Связки ключей, благодаря чему macOS TCC сохраняет доступы к «Документам», «Рабочему столу» и «Загрузкам» между патчами (с безопасным fallback на ad-hoc `-`):

1. Откройте **Связка ключей** (`Keychain Access`) через Spotlight (`Cmd + Space`). *(На macOS 27+, если система предложит «Пароли», нажмите **Открыть Связку ключей**.)*
2. В верхнем меню выберите: **Связка ключей → Ассистент сертификации → Создать сертификат…**
3. Заполните 3 поля: Имя = **`Antigravity Local`**, Тип удостоверения = **Самоподписанный корневой**, Тип сертификата = **Подпись кода** → **Создать → Продолжить → Готово**.
4. В связке **Вход (login)** → вкладка **Мои сертификаты** дважды кликните по **Antigravity Local** → раскройте **Доверие (Trust)** → в строке **Подпись кода** выберите **Всегда доверять**, закройте окно и подтвердите паролем / Touch ID.

</details>

> **🛟 Плагин пропал после официального обновления AntiGravity?**  
> Ваши настройки, закладки, ключи и база `~/.crossmem/memory.db` **не стираются**. Откройте AntiGravity, подождите ~30 секунд (MCP-сервер соберёт `app.asar.patched`), затем **полностью закройте AntiGravity из трея** (правый клик по иконке → **Выход**) и запустите снова — всё восстановится само.

---

## 🔍 1. Гибкий 4-слойный кросс-IDE поиск (`Ctrl+Shift+F` / `⌘⇧F`)

**Чем это лучше штатного поиска:** Вместо того чтобы вручную пролистывать чаты или смотреть, как агент сжигает лимиты подписки на греп логов, нажмите `Ctrl+Shift+F` (`⌘⇧F`) и найдите **нужное решение по всем диалогам AntiGravity, Codex и Claude за `<50 мс`**. Встроенный скилл **Narrow-First (`SKILL.md`)** приучает агентов искать сначала **в текущем чате → в текущем проекте → в выбранных внешних IDE**, отсекая лишний шум.

![AntiGravity Features v5.6 Search (ru)](../assets/previews/ru/search.webp)
*Мгновенный поиск `<50 мс` прямо в AntiGravity: `Все / Проект / Текущий чат`, мульти-выбор `AGY · Codex · Claude`, фильтр `Вы / ИИ` и галочка субагентов.*

### Как усиливать и комбинировать поиск
- **По умолчанию (`0` ключей, `100%` офлайн):** **Слой 1 (`SQLite FTS5 BM25+`)** с морфологией RU/EN + **Слой 2 (`Граф связей`, ~3 мс)**, связывающий чаты по общим файлам, символам кода и ссылкам `conversation://`.
- **+ Слой 3 — AI-векторы по смыслу (`0 МБ` до включения):** Ищет по смыслу и синонимам через **единый индекс ПК** без дублей моделей и скачков RAM:
  - **100% офлайн CPU:** `ONNX` (`EmbeddingGemma 2` `180 МБ` / `BGE-M3 1024d` `545 МБ`)
  - **100% офлайн GPU:** `Ollama` (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`, `mxbai-embed-large`)
  - **Облачный API:** `Gemini API` (`gemini-embedding-001`, 768d)
- **+ Слой 4 — Точный Rerank:** Пересортировка топ-12 через **бесплатный `Gemini Decision` (`~0.3 с`, `0` выходных токенов)**, **100% офлайн `Ollama`** или быстрый **`API LLM`** (никогда не тратит CLI-квоты `5h/1w`).
- **Настройка под каждую IDE и изоляция:** Переключайте слои отдельно для каждой IDE (кнопка **«Применить ко всем IDE»** в 1 клик) или отключите внешние IDE, если нужна строгая работа внутри одной среды.

![AntiGravity Features v5.6 Search Settings (ru)](../assets/previews/ru/search-settings.webp)
*Раздельные профили поиска по IDE, выбор эмбеддингов `ONNX CPU / Ollama GPU / Gemini API`, Rerank и управление изоляцией.*

---

## 🧠 2. Память проекта «Летописец», нативные проекты и ветки чатов

**Зачем это нужно:** Каждый новый диалог начинается с амнезии, а в длинных чатах ключевые правила теряются под логами инструментов. На базе встроенного [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) **Летописец** хранит живые карточки проекта на **3 экономичных плоскостях**: `В фокусе` (полные факты L3 и файлы) · `В фоне` (1–2 строки) · `Отложенные` (только заголовок, `~0` токенов) · `Архив` (`0` токенов, оживляется автоматически, как только вы снова упомянули старую тему). Дельта-хук передаёт **0 лишних токенов** на неизменённых ходах и обновляет память после финального ответа (автоматика никогда не «самозакрепляет» временные задачи).

![Память проекта и подсказки](../assets/previews/ru/chronicle.webp)
*Панель Памяти проекта в AntiGravity: нативный выбор проекта, плоскости В фокусе/В фоне/Отложенные, Ветки чатов и объёмные подсказки `?` на каждой опции.*

### Продумано для реальной разработки и работы в нескольких IDE
- **Нативные проекты по ID:** Читает реальные проекты AntiGravity (`agy:<uuid>`) и Codex (`codex:<uuid>`) — поддерживает **0-папочные**, **мультипапочные** и **несколько разных проектов на одной папке** без случайного склеивания.
- **Строгая изоляция автономных чатов (`🔒 Автономный чат`):** Чаты без проекта изолированы каждый в себе — ноль утечек. Можно привязать чат к проекту (`manual_project_lock = 1`) или нажать **«🚀 В новый чат проекта»** (через официальный `CreateConversation` / Handoff — без правки бинарных `.db`/Protobuf файлов AntiGravity).
- **Ветки чатов и «↗ Влить ветку (N)»:** Проверяйте смелые гипотезы внутри приватной **Ветки чата**, не засоряя общую память проекта. Когда решение готово — нажмите **«↗ Влить ветку»** и выберите судьбу каждого пересечения (`Заменить карточку проекта`, `Добавить рядом`, `Оставить проектную`, `Пропустить`) с историей ревизий.

![Слияние ветки чата](../assets/previews/ru/branch-merge.webp)
*Разбор конфликтов при слиянии ветки чата — сравните карточки и выберите Заменить, Добавить рядом, Оставить или Пропустить.*

- **Единый интерфейс 1-в-1 в Codex и Claude:** Открывайте ту же самую Память проекта, Поиск и `/compact` внутри Codex Desktop или Claude Code со строгой привязкой к открытому чату текущей IDE (ноль утечек).

![CrossMem 1-в-1 в Codex](../assets/previews/ru/crossmem-unified.webp)
*Точно такая же липкая шапка CrossMem v1.8 1-в-1 внутри OpenAI Codex Desktop.*

### Чем запитать Летописца (выбирайте баланс под свои задачи)
- **Бесплатно и `0%` квоты IDE:** Пул бесплатных ключей Google Gemini API (радар `gemini-decision-1` + SSE heartbeat + авто-cooldown на `408/503`).
- **100% приватность без облаков:** Локальная **`Ollama` / `LM Studio`** — ни один байт не уходит наружу.
- **Без API-ключей:** **Подписочный CLI (`agy`, `codex`, `claude`, `gemini`)** с живым автообнаружением актуальных моделей.
- **Комбо-тандем *(рекомендуется)*:** Бесплатный `gemini-decision-1` отсекает шум за `~0.4 с` (`0%` квоты IDE), а сильная CLI или API-модель подключается только на важных архитектурных ходах.

---

## ✂️ 3. Умное сжатие `/compact` и Рентген контекста (`<4 мс`)

**Чем это лучше штатного `/compact`:** Стандартное сжатие в IDE работает вслепую и легко выбрасывает важный баг, путь к файлу или договорённость.
- **Локальный Рентген контекста (`<4 мс`):** Компактная шкала в шапке (`[ ▓▓▓░░ 24% ]`) + раскладка (`База / Чат / Инструменты / Медиа`), активная модель, кэш и настраиваемое предупреждение (`50%–95%`).
- **Интерактивное Умное сжатие `/compact`:** Вытаскивает атомарные тезисы **+ ленивые `L0`-описания медиа** (скрины, PDF, аудио), даёт отметить **`Оставить / 1 строка / Убрать`** по каждой теме с живым расчётом экономии (`75–89%`), запускает нативный `/compact` в AntiGravity — или копирует полный **Handoff** для нового чата.
- **Гибкий движок:** Работает через бесплатный Gemini API (`0%` квоты IDE), 100% офлайн Ollama, OpenAI/Anthropic API или подписочный CLI.

---

## 🌍 4. 12 языков, квоты `5h/1w`, Закладки и комфорт чата

- **Полный перевод IDE на 12 языков (`0` ключей):** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`9 270+` терминов в каждой локали, автоопределение ОС, ленивая загрузка в IndexedDB).
- **Всегда видимые шкалы квот `5h / 1w`** (от [@BasimovIF-AI](https://github.com/BasimovIF-AI)): Зелёная (`5h`) и индиго (`1w`) шкалы через `agy usage --json` прямо рядом с выбором модели с мгновенным обновлением при смене модели.
- **[@Vldmrkh](https://github.com/Vldmrkh)**: фикс хука `Stop` для Claude Code ([crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)) и инкрементальный парсер **Kiro IDE** ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)) в CrossMem.
- **Диагностика и идеи сообщества:** **[@DiMaSta16](https://github.com/DiMaSta16)** (разбор фильтра `remoteWindowSecurity.js` в окнах Remote-SSH AntiGravity 2.40+, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)), **[@Soodoqie](https://github.com/Soodoqie)** (привязка локальных серверов `OpenAI / Ollama` по задачам, [Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)), **[@kuko21061-prog](https://github.com/kuko21061-prog)** (отчёт по кодировке CP1251 в контекстном меню Windows, [Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)) и **Nilesh Sharma** (параметр `maxChars` при чтении шагов).
- **Локальные Закладки в чате (`🔖`):** Ставьте закладки на любые реплики (поле названия всплывает рядом с мышкой) и возвращайтесь к ключевым выводам в 1 клик — строго внутри своего чата.
- **Удобство на каждый день:** Пресеты ширины чата (`Std / 960px / 1200px / Full`), экспорт диалога в `.md` в 1 клик, **7-шаговый тур по интерфейсу** + локальный `/guide` на 12 языках, **AntiGravity Wrapped 2026** (13 локальных сторис + приватная PNG-карточка), сохранение геометрии на нескольких мониторах, сворачивание в трей Windows, `codesign` и `mac_updater.cjs` на macOS.

<details>
<summary>✨ Галерея: «Что нового», 12 языков интерфейса и видеообзор на YouTube</summary>

![Что нового v5.4](../assets/preview-spotlight-v54.png)

![Мультиязычный интерфейс RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Мультиязычный интерфейс KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Видеообзор на YouTube (12 языков)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🤖 Центр моделей и 4 готовые комбинации движков

Откройте **`(i) → Модели`**, чтобы собрать свою схему (ключи хранятся локально с правами `0600`; Gemini/Gemma используют SSE-стриминг с живым heartbeat и авто-cooldown на `408/503`):

![Модели и подписки CLI](../assets/previews/ru/models-cli.webp)
*Центр моделей: бесплатный пул Gemini API, 100% офлайн Ollama, живое автообнаружение моделей CLI и тандем задач.*

| Схема | Что подключаете | Квота IDE | Что получаете |
| :--- | :--- | :---: | :--- |
| **1. Офлайн без ключей** *(по умолчанию)* | Ничего | `0%` | 12 языков IDE, шкалы `5h/1w`, поиск `<50 мс` (FTS5 + Граф), ONNX-векторы по желанию, Рентген контекста, Закладки, Wrapped 2026. |
| **2. Бесплатное облако (`0%` квоты IDE)** | Бесплатный ключ(и) Google Gemini API | **`0%`** | Всё выше + Память проекта «Летописец», Умное сжатие `/compact`, Rerank за `~0.3 с`, SSE heartbeat и пул ключей. |
| **3. 100% приватность (локальный ПК)** | Локальная `Ollama` / `LM Studio` | `0%` | Полная ИИ-память, GPU-векторы (`bge-m3`/`qwen3-embedding`), офлайн-Rerank и `/compact` — **0 байт уходит в сеть**. |
| **4. Комбо-тандем *(рекомендуется)*** | Бесплатный `Gemini Decision` + CLI или API | Минимум | Бесплатный радар за `0.4 с` отсекает шум и ранжирует поиск; сильная CLI/API-модель тратится только на важные ходы. |

---

## 🔄 Бесшовные обновления (Hot Backend Handoff) и каналы Stable / Beta

- **Hot Backend Handoff (без рестарта IDE):** Обновления бэкенда (`index.js`) и встроенного CrossMem подхватываются на лету через локальный HTTP-демон (`~0.7 с`, без зомби-процессов, MCP stdio не рвётся).
- **Каналы Stable и Beta:** По умолчанию включён **Stable** (`main`). Тумблер **`Инфо → Бета-обновления (ранний доступ)`** подключает сборки `beta` (на GitHub Releases помечены `Pre-release`).
- **Тихий Spotlight:** Карточка **`✨ Что нового`** всегда открывается вручную в «Инфо» и не беспокоит на мелких фиксах, бетах и в первые сутки после установки.

---

## 🔒 Приватность, безопасность и архитектура

- **100% локально, без телеметрии и прокси:** Никакой облачной БД, перехвата OAuth/аккаунтов и `eval`/`new Function` — только `127.0.0.1` с проверкой `Origin`/CSRF и маскировкой секретов.
- **Только чтение баз AntiGravity:** Плагин никогда не изменяет бинарные `.db` и Protobuf-файлы диалогов. Канал ответственного раскрытия уязвимостей описан в [`SECURITY.md`](../SECURITY.md).

<details>
<summary>🗂️ Архитектура репозитория</summary>

| Файл / Папка | Назначение |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Модульный сборщик UI без зависимостей (синхронизация версии из `version.json`) → `localization_injected.js`. |
| [`locales/`](../locales/) | 11 лениво подгружаемых словарей (`9 270+` терминов в каждом). |
| [`index.js`](../index.js) | Локальный MCP-сервер, Hot Backend Handoff демон, Stable/Beta автообновлятор, Рентген контекста, поиск и API CrossMem на `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Мост ко встроенному [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) (нативные проекты, слияние веток, Летописец, `/compact`, пул CLI, единый Core Daemon). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | Граф связей, опциональные ONNX-векторы и BYOK `gemini-decision-1`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | Безопасный патчер `app.asar` с V8-проверкой, zero-WMI swapper при закрытии и обновлятор для macOS. |

</details>

---

## 💜 Поддержать проект

Если **AntiGravity Features (Toolkit)** экономит вам время каждый день, поставьте ⭐ **звезду на GitHub** или поддержите разработку:

[![Поддержать через Tribute Web](https://img.shields.io/badge/💳_Банковские_карты_(РФ_и_мир)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Поддержать через Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Звёзды_и_карты-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 Банковские карты (Web):** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram (карты и Telegram Stars):** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 Крипта (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Автор и контрибьюторы

Автор: **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Арсений ([@MrRay57](https://github.com/MrRay57))** — адаптация под macOS, постоянная подпись Keychain `codesign`, [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8), [#16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16)), идея Wrapped 2026 и фикс кэша CDN.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — индикатор 5-часовой и недельной квот моделей `5h / 1w` через `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) и zero-WMI фикс нагрузки CPU `WmiPrvSE.exe` в `exit_patcher.cjs` на Windows ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

Лицензия: [MIT License](../LICENSE).
