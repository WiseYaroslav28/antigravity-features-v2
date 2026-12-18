# 🚀 AntiGravity Features (Toolkit): 12 языков, нативные темы, общая память IDE и ИИ-инструменты для Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Release](https://img.shields.io/github/v/release/WiseYaroslav28/antigravity-features-v2?color=3b82f6&label=release)](https://github.com/WiseYaroslav28/antigravity-features-v2/releases)
[![CrossMem](https://img.shields.io/github/v/release/WiseYaroslav28/crossmem?color=10b981&label=CrossMem)](https://github.com/WiseYaroslav28/crossmem/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-поддержка-платформ-и-ide-честный-статус)
[![Languages](https://img.shields.io/badge/языки-12%20(автоопределение%20ОС)-8b5cf6.svg)](#-4-12-языков-нативная-тема-среды-квоты-5h1w-и-комфорт-чата)
[![Hot Backend Handoff](https://img.shields.io/badge/Обновления-Hot%20Backend%20Handoff%20(без%20рестарта)-10b981.svg)](#-бесшовные-обновления-hot-backend-handoff-и-каналы-stable--beta)
[![Donate Tribute](https://img.shields.io/badge/💜_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Обзор%20(12%20языков)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=ZRVDhSiAtB8)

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

> **100% локальный модульный набор для Google AntiGravity 2.0 (Windows, macOS и Linux) со встроенным CrossMem.**
> Сразу из коробки (`0` API-ключей): полный перевод интерфейса Google AntiGravity `2.41.1`, всех **127 плагинов Маркетплейса и 71 `README.md`** на 12 языков (`11 196` ключей + 11 ленивых офлайн-пакетов с защитой от частичного перевода), живая адаптация под **нативную тему среды** (с переключателем на стандартную палитру CrossMem), поиск за `<50 мс` по 5 IDE (включая офлайн-индексацию PDF/DOCX/XLSX/Markdown и CPU-векторы `EmbeddingGemma 2`), двойные шкалы квот `5h/1w`, Рентген контекста, локальные Закладки (основной чат и ветки `/btw`), Wrapped 2026 и Самодиагностика. А за 60 секунд с бесплатным ключом Gemini API, подписочным CLI или локальной Ollama открываются **Память проекта «Летописец»**, **уборка памяти «Навести порядок»**, **Контроль противоречий** и **интерактивное Умное сжатие `/compact`**.

---

## 🧭 AntiGravity Features или CrossMem: что ставить именно вам?

- **Работаете в Google AntiGravity 2.0?** Ставьте **AntiGravity Features** прямо здесь: [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) **уже встроен внутри**, а установщик сам запускает единую настройку и Мастер первого запуска сразу для AntiGravity, Codex, Claude, OpenCode и Kiro.
- **Пользуетесь только OpenAI Codex Desktop / CLI, Claude Code / Desktop, OpenCode, Kiro IDE или Cursor** *(без AntiGravity)*? Ставьте отдельный [**CrossMem**](https://github.com/WiseYaroslav28/crossmem): та же база `~/.crossmem/memory.db` и интерфейс 1-в-1 без привязки к AntiGravity.

### ✨ Главные новинки *(полная история версий в [GitHub Releases](https://github.com/WiseYaroslav28/antigravity-features-v2/releases))*
- **Полный 12-язычный перевод AntiGravity `2.41.1`, 127 плагинов и 71 `README.md` через ленивые офлайн-пакеты:** все 12 языков расширены до **`11 196` статических ключей** (`locales/*.json` `rev 11`: AntiGravity `2.41.1`, терминал, Swarm Board и все **127 плагинов Маркетплейса**, включая `plugin.json`, `suggestedPrompts`, `SKILL.md`, команды и правила) плюс **11 ленивых офлайн-пакетов** (`locales/packs/pack-<lang>.json`, по `419..603 КБ`, кэш IndexedDB `rev 9`) с **`1 043` динамическими шаблонами** (родная плюрализация 3/2/1 формы) и **`1 629` блоками** для всех **71 `README.md` плагинов** и rich-text сообщений UI (без `innerHTML`, с сохранением кликабельных `<a>` и `<code>` и мгновенным возвратом на английский); добавлена **защита от «франкенштейна»** (незнакомые будущие плагины остаются на чистом английском вместо русско-английской каши), детектор модальных карточек плагинов, исправление строк с многоточием (`Working…`), русский перевод системного трея в `app.asar` и `backendApiVersion 26`.
- **`Gemini Decision 2` с первого дня + до 20 000 бесплатных запросов/сутки и единый интерфейс без мерцания:** встроенный CrossMem (Радар `When2Call`, rerank топ-24, Умное сжатие `choice` + `confidence` + подсказка `i` с обоснованием, мультимодальный **Media Gate**, ночной аудит противоречий) и MCP-инструмент `gemini_decide` переведены на **`gemini-decision-2`** (`665 мс` против `1175 мс` на 106 карточках, в 1.77x быстрее) с авторезервом **`gemini-decision-1`** (до **20 000 бесплатных RPD на ключ**); контроллеры Памяти проекта унифицированы без мерцания при открытии, добавлены возврат окон из трея по ярлыку и тумблеры модулей + вариант **`Off`** для каждой задачи на 12 языках.
- **Адаптация под нативные темы AntiGravity, живой переключатель и нативные шорткаты macOS ([PR #30](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/30) и [crossmem#10](https://github.com/WiseYaroslav28/crossmem/pull/10) от [@MrRay57](https://github.com/MrRay57)):** верхняя панель, поповеры, Меню CrossMem, логотип, статусы, градиенты и баннер профилей автоматически подстраиваются под светлую или тёмную тему AntiGravity и её акцент (`--primary`); в разделе **«Кнопки и виджеты»** добавлен живой переключатель **«Тема среды / Стандартная CrossMem»** на всех 12 языках; на macOS показываются нативные подсказки `⌘⇧F` и `⌘Q`; а встроенный CrossMem находит новые сборки Codex внутри `ChatGPT.app`.
- **100% единая локализация на 12 языков и локальный ONNX-брокер:** убраны все полумеры с двуязычными фолбэками под строгим контролем CI-линтеров (`11 196` базовых ключей UI/плагинов AntiGravity + `11` ленивых офлайн-пакетов + каждый элемент CrossMem на 12 языках), добавлена единая FIFO-очередь ONNX в Core Daemon (`127.0.0.1:39229`, пауза таймеров в очереди) и потоковый watchdog для CLI, а Claude Code / Desktop выведен из Beta в основные среды.
- **Единый онбординг за 60 секунд, Remote-SSH MCP-сайдкар и надёжные установщики:** установщики `install.ps1` / `install.sh` запускают единый сценарий CrossMem (`setup`, офлайн-индекс, `daemon start`, Мастер настройки при свежей установке); ввод бесплатного ключа Gemini API сразу активирует автопамять `every_turn` и rerank `gemini-decision-2`; в Remote-SSH окнах (`--agy-backend=ssh`, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)) сохраняется официальный `plugin://` MCP App сайдкар без обхода защиты Electron; а установщики Windows/macOS переведены на чистый `git fetch + reset --hard`, перезапуск через COM `ShellWindows` проводника, безопасную распаковку длинных путей `\\?\` и proxy-aware фолбэк `curl` ([Issues #25..#29](https://github.com/WiseYaroslav28/antigravity-features-v2/issues)).

<details>
<summary>📜 Ключевые ранние обновления</summary>

- **Уборка памяти «Навести порядок», Контроль противоречий и офлайн-поиск по PDF/DOCX/XLSX:** безопасный предпросмотр уборки с **откатом в 1 клик**, проверка нарушений закреплённых правил через `gemini-decision-2`, локальный CPU-парсер PDF/DOCX/XLSX/HTML/CSV, пресет **NVIDIA NIM**, **Wrapped 2026**, баннер диагностики на 12 языках и строго добровольная отправка очищенных баг-репортов с двусторонними ответами разработчика в Настройках.
- **EmbeddingGemma 2 (Gemma 4 · 8K), BGE-M3 1024d и живое слэш-меню `/smartcompact`:** переход на `EmbeddingGemma 2` (`~180 МБ` `q4`, `768d`, `8K`) и `BGE-M3`, живое меню `/smartcompact` с полным конспектом `KEEP / BRIEF / SILENTLY OMIT`, векторный поиск по карточкам в Ollama GPU и разделение окон AntiGravity в панели задач Windows 11 через `AppUserModelID` (`com.google.antigravity`).

</details>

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
<summary>🤖 Без терминала (1 сообщение в чат) · 🗑️ Удаление в 1 клик · 🍎 Совет для macOS Keychain</summary>

**Установка через чат AntiGravity:**
- **Windows:** `Установи AntiGravity Features (Toolkit) с https://github.com/WiseYaroslav28/antigravity-features-v2 выполнив в PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Установи AntiGravity Features (Toolkit) с https://github.com/WiseYaroslav28/antigravity-features-v2 выполнив в bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**Чистое удаление в 1 клик:** откройте **Меню CrossMem → О проекте → Удалить AntiGravity Features…**, или выполните:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

**Совет для macOS ([PR #16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16) от [@MrRay57](https://github.com/MrRay57)):** создайте локальный самоподписанный сертификат **Code Signing** с именем **`Antigravity Local`** в «Связке ключей» (Доверие → Подпись кода → Всегда доверять), чтобы macOS не спрашивала повторно разрешения на папки Documents/Desktop/Downloads после обновлений AntiGravity.

</details>

> **🛟 Интерфейс пропал после официального обновления AntiGravity?**  
> Ваши настройки, закладки, API-ключи и база `~/.crossmem/memory.db` **никогда не удаляются**. Откройте AntiGravity, подождите ~30 секунд, пока MCP-служба подготовит `app.asar.patched`, затем **полностью закройте AntiGravity из системного трея** (`⌘Q` на macOS / правый клик по трею → **Quit** на Windows) и запустите снова: всё восстановится само.

---

## 🚦 Алгоритм первичного запуска: что работает сразу, а что требует 60 секунд настройки

| Уровень | Нужен ключ ИИ? | Что именно работает |
| :--- | :---: | :--- |
| **Из коробки (сразу после установки)** | **Нет (`0` ключей)** | Полный перевод интерфейса AntiGravity `2.41.1`, всех **127 плагинов и 71 `README.md`** на 12 языков (`11 196` ключей + 11 ленивых пакетов), живая **Нативная тема среды** (или стандартная CrossMem), кросс-IDE поиск за `<50 мс` (`FTS5`, Граф и CPU `EmbeddingGemma 2`), офлайн-индексация **PDF/DOCX/XLSX/Markdown**, шкалы квот `5h/1w`, Рентген контекста (`%`), Закладки основного чата и `/btw`, ширина чата, Wrapped 2026 и Самодиагностика. |
| **Умная память и сжатие (настройка за 60 сек)** | **Да** *(бесплатный Gemini API, подписочный CLI или локальная Ollama)* | **Автоматическая Память проекта («Летописец»)** с записью и подмешиванием карточек между 5 IDE, **уборка памяти «Навести порядок»**, **Контроль противоречий**, **интерактивное Умное сжатие `/compact`** и точный rerank поиска `gemini-decision-2` (+ резерв `gemini-decision-1`) за `~0.3 сек`. |

### Пошаговый порядок первого запуска
1. **Запустите установщик и один раз перезапустите AntiGravity:** скрипт сам настроит AntiGravity и встроенный CrossMem (`setup`, первичный офлайн-индекс, `daemon start`), добавит верхнюю панель (`[🔍][📝][🔖][██%][i][EN|RU]`) и при свежей установке откроет **Мастер настройки**.
2. **Выберите режим работы в Мастере настройки:**
   - **Автоматически *(Рекомендуется)*:** вставьте **бесплатный ключ Google Gemini API** (`0%` расхода квоты AntiGravity, за 30 секунд открывает автопамять плюс до `20 000 req/сутки` бесплатно через `gemini-decision-2` и резерв `gemini-decision-1` для точного поиска, Радара `When2Call` и контроля противоречий), либо выберите найденный **подписочный CLI** (`agy`, `codex`, `claude`, `gemini`), либо подключите **локальную Ollama / LM Studio** (от 8B, 100% офлайн).
   - **По запросу:** память загружается только по запросу агента через MCP.
   - **Только поиск и базовые виджеты (`0` ключей):** оставляет локальный CPU-поиск, 12 языков, квоты и закладки без единого напоминания о ключах ИИ.

![Мастер первичной настройки AntiGravity Features (ru)](../assets/previews/ru/wizard.webp)
*Единый 3-шаговый Мастер настройки (в нативной теме среды): выбор среды, языка и режима работы меньше чем за минуту.*

3. **Настройте внешний вид и кнопки в любой момент:** откройте **Меню CrossMem** (кнопка в шапке) → **Кнопки и виджеты**, чтобы оставить только нужные кнопки на панели или в один клик переключить **Оформление виджетов** между **Темой среды** (цвета активной темы AntiGravity) и **Стандартной CrossMem** (классический изумрудный стиль).

![Меню CrossMem в нативной теме AntiGravity (ru)](../assets/previews/ru/menu.webp)
*Обновлённое Меню CrossMem в нативной теме AntiGravity: статус «Автопамять работает», Кнопки и виджеты, Язык, Модели и ключи, Диагностика, Обновления, Wrapped 2026 и Мастер настройки.*

![Кнопки, виджеты и переключатель темы в AntiGravity Features (ru)](../assets/previews/ru/widgets-theme.webp)
*Раздел «Кнопки и виджеты»: управление кнопками верхней панели, флажками, квотами и живой переключатель «Тема среды / Стандартная CrossMem».*

---

## 🔍 1. 4-слойный кросс-IDE поиск (`Ctrl+Shift+F` / `⌘⇧F`) и локальные документы

**Зачем это нужно:** нажмите `Ctrl+Shift+F` (`⌘⇧F` на macOS), чтобы за **`<50 мс`** найти нужный фрагмент **по всем диалогам, карточкам Памяти проекта и локальным файлам `PDF / DOCX / XLSX / Markdown`** сразу в AntiGravity, Codex, Claude, OpenCode и Kiro без сжигания лимитов на греп логов.
- **Слой 1 (`FTS5 BM25+`) + Слой 2 (Граф связей, `~3 мс`):** мгновенный поиск по словам, общим файлам и символам (`0` ключей, 100% офлайн).
- **Слой 3 (Общий векторный индекс через единый ONNX-брокер):** смысловой поиск по синонимам в чатах и карточках памяти (`EmbeddingGemma 2` `180 МБ` на CPU по умолчанию, `BGE-M3 1024d` на CPU, `Ollama GPU` или `Gemini API`).
- **Слой 4 (Точный Rerank):** пересортировка топ-24 результатов через бесплатный **`gemini-decision-2` (`~0.3 сек`, `0` выходных токенов, авторезерв `gemini-decision-1`)**, офлайн-**`Ollama`** или быстрый **API LLM** (квоты подписочных CLI никогда не тратятся).

![4-слойный кросс-IDE поиск в AntiGravity Features (ru)](../assets/previews/ru/search.webp)
*Поиск `<50 мс` одновременно по карточкам памяти, репликам из 5 сред и проиндексированным файлам `PDF / DOCX / Markdown` с полными фильтрами.*

---

## 🧠 2. Память проекта «Летописец», уборка памяти и ветки чата

**Зачем это нужно:** каждый новый чат забывает архитектуру проекта, а в длинных тредах правила теряются среди логов инструментов. Встроенный [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) ведёт живые карточки в **3 экономных плоскостях** («В фокусе» с полными фактами L3, «В фоне» на одну-две строки, «Отложено» только заголовками `~0` токенов и «Архив» `0` токенов, который сам всплывает при упоминании старой темы).
- **Нативные проекты и строгая изоляция:** понимает реальные ID проектов во всех 5 IDE (проекты без папок, с несколькими папками и общие каталоги). Чаты без проекта строго изолированы (`🔒 Отдельный чат`).
- **Уборка памяти «Навести порядок» + откат в 1 клик:** безопасно архивирует закрытые планы, склеивает дубли, сжимает длинные сводки, ищет противоречия/закрытые дефекты и проверяет пропавшие `linked_files` на диске без расхода квот CLI.
- **Проактивный контроль противоречий:** ловит конфликты с закреплёнными правилами и повторы провалившихся подходов через `gemini-decision-2` (точность ~98..99%, авторезерв `gemini-decision-1`).
- **Ветки чата и «Объединить ветку»:** проверяйте гипотезы в приватной ветке, а затем по карточкам переносите подтверждённые решения в общую память.

![Память проекта Летописец в AntiGravity Features (ru)](../assets/previews/ru/memory.webp)
*Память проекта внутри AntiGravity: «Автопамять», «Что видит ИИ», переключатель «Весь проект / Из этого чата», счётчики «В фокусе / В фоне / Отложено / Архив», фильтр по 5 средам, закреплённые правила и «Объединить ветку».*

---

## ✂️ 3. Интерактивное Умное сжатие `/compact` и Рентген контекста (`<4 мс`)

**Зачем это нужно:** штатное автосжатие срабатывает незаметно и часто выкидывает важные ограничения.
- **Живой Рентген контекста (`<4 мс`):** компактная шкала в шапке (`42%`), разбивка (`База / Чат / Инструменты / Медиа`), текущая модель, cache hit rate и настраиваемый порог предупреждения (`50%..95%`).
- **Интерактивный Smart `/compact` и слэш-меню `/smartcompact`:** введите `/sm` или кликните по индикатору контекста, чтобы увидеть тезисы и описания медиа L0, посмотреть **обоснование `i`** по каждой рекомендации, выбрать **`Оставить / Кратко / Убрать`** с расчётом экономии (`75..89%`) и запустить аккуратное сжатие или перенос в новый чат.

![Интерактивное Умное сжатие в AntiGravity Features (ru)](../assets/previews/ru/compact.webp)
*Интерактивное Умное сжатие: шкала экономии `84.2k → 14.2k (≈−83%)`, активная модель, цветные теги тем и ручной отбор «Оставить / Кратко / Убрать».*

---

## 🌍 4. 12 языков, нативная тема среды, квоты `5h/1w` и комфорт чата

- **Перевод интерфейса, 127 плагинов и 71 `README.md` на 12 языков (`0` ключей):** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`11 196` базовых ключей + `11` ленивых офлайн-пакетов с `1 043` шаблонами плюрализации и `1 629` блоками со ссылками/кодом, защита от «франкенштейна» для будущих плагинов, автоопределение ОС, кэш IndexedDB `rev 9`, 100% проверка в CI).
- **Живая нативная тема среды и переключатель:** автоматическая подстройка под любую светлую и тёмную тему AntiGravity (включая её акцентный цвет) плюс мгновенный возврат к классической изумрудной палитре CrossMem.
- **Постоянные шкалы квот `5h / 1w`** (от [@BasimovIF-AI](https://github.com/BasimovIF-AI)): живые полоски 5-часового и недельного лимитов прямо рядом с селектором модели.
- **Локальные закладки (`🔖`):** отмечайте важные промпты и ответы в основном чате и боковых ветках `/btw` для перехода в 1 клик.
- **Повседневные удобства:** ширина чата (`Стандарт / 960px / 1200px / Во всю ширину`), экспорт в Markdown `.md`, **Wrapped 2026**, разделение окон Windows 11 через `AppUserModelID`, возврат из трея, официальный сайдкар `plugin://` в Remote-SSH и подпись macOS `codesign` + `mac_updater.cjs`.

<details>
<summary>✨ Галерея: 12 языков интерфейса AntiGravity и видеообзор на YouTube</summary>

![Мультиязычный перевод RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Мультиязычный перевод KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Смотреть видеообзор на YouTube (12 языков)](https://img.youtube.com/vi/ZRVDhSiAtB8/maxresdefault.jpg)](https://www.youtube.com/watch?v=ZRVDhSiAtB8)

</details>

---

## 🤖 4 готовых пресета движка

| Пресет | Что подключаете | Расход квоты IDE | Что получаете |
| :--- | :--- | :---: | :--- |
| **1. Офлайн без ключей** *(по умолчанию)* | Ничего | `0%` | 12 языков, Нативная тема, шкалы `5h/1w`, поиск `<50 мс` (`FTS5` + Граф + CPU `EmbeddingGemma 2`), индексация PDF/DOCX/XLSX, Рентген контекста, Закладки, Wrapped 2026. |
| **2. Бесплатное облако (`0%` квоты IDE)** | Бесплатный ключ(и) Google Gemini API | **`0%`** | Всё выше + Память проекта «Летописец», «Навести порядок», Контроль противоречий, Smart `/compact`, rerank `gemini-decision-2` (до `20 000 req/сутки` с резервом `gemini-decision-1`), SSE-контроль и пул ключей. |
| **3. 100% приватный локальный ПК** | Локальная `Ollama` / `LM Studio` (от 8B) | `0%` | Полная ИИ-память, GPU-векторы (`bge-m3` / `qwen3-embedding`), офлайн-rerank и Smart `/compact`, **0 байт покидает компьютер**. |
| **4. Комбо-тандем *(Рекомендуется)*** | Бесплатный `Gemini Decision` + подписочный CLI (`agy`/`codex`/`claude`) или API (`NVIDIA NIM` / OpenAI / Anthropic) | Минимальный | Бесплатный радар за `0.4 сек` отсекает шум и пересортировывает поиск; сильная модель включается только на важных архитектурных ходах через горячий мультиплексный пул CLI. |

---

## 🖥️ Поддержка платформ и IDE (честный статус)

| Платформа / IDE | Статус | Подробности |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **Проверено вживую** | Ежедневно проверяется в работе: полный интерфейс AntiGravity, Hot Backend Handoff, трей, Explorer COM `exit_patcher`, шапка Codex и виджет OpenCode. |
| **macOS** | ✅ **Проверено вживую** | Работает на реальных Mac (`codesign`, `mac_updater.cjs`, нативные шорткаты `⌘⇧F`/`⌘Q` и Codex внутри `ChatGPT.app` от [@MrRay57](https://github.com/MrRay57)). |
| **Linux** | ✅ **Проверено в CI** | Установка, сборка и браузерный E2E-тест в реальном Chromium проверены на `ubuntu-latest` *(Codex Desktop есть только под Win/macOS)*. |
| **Google AntiGravity 2.0** | ✅ **Основная** | Полная нативная интеграция, перевод DOM и плагинов на 12 языков, Нативная тема, закладки `/btw`, сайдкар `plugin://` в Remote-SSH и Самодиагностика. |
| **Codex, Claude и OpenCode** | ✅ **Основные** | Встроенный CrossMem делит единую базу `~/.crossmem/memory.db` и интерфейс 1-в-1 между Codex, Claude Code/Desktop и OpenCode. |
| **Kiro IDE / CLI** | 🧪 **Бета** | Инкрементальный парсер `~/.kiro/sessions/`, MCP и хуки через встроенный CrossMem ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2) от [@Vldmrkh](https://github.com/Vldmrkh)). |

---

## 🔄 Бесшовные обновления (Hot Backend Handoff) и каналы Stable / Beta

- **Hot Backend Handoff (без перезапуска):** обновления бэкенда (`index.js`) и встроенного CrossMem подхватываются на лету через локальный HTTP-демон (`~0.7 сек`, без зомби-процессов и разрыва MCP stdio).
- **Каналы Stable и Beta:** по умолчанию все работают на стабильной ветке `main`. В **Меню CrossMem → Обновления** можно переключиться на ранний доступ `beta`.
- **100% локально и приватно:** без облачных БД и телеметрии, серверы строго на `127.0.0.1` с проверкой Origin/CSRF, бинарные `.db`/Protobuf файлы AntiGravity открываются только на чтение, а диагностические отчёты отправляются строго по вашему клику после двойной очистки. Подробности в [`SECURITY.md`](../SECURITY.md).

<details>
<summary>🗂️ Карта репозитория</summary>

| Файл / папка | Назначение |
| :--- | :--- |
| [`src/`](../src/) и [`build.cjs`](../build.cjs) | Модульный сборщик UI без внешних зависимостей (синхронизирован с `version.json`), собирающий `localization_injected.js`. |
| [`locales/`](../locales/) | 10 базовых словарей (`11 196` ключей в каждом) + [`locales/packs/`](../locales/packs/) (11 ленивых офлайн-пакетов с `1 043` шаблонами плюрализации и `1 629` блоками из 71 `README.md` плагинов, 100% проверка в CI). |
| [`index.js`](../index.js) | Локальный MCP-сервер, демон Hot Backend Handoff, автообновление Stable/Beta, Рентген контекста, поиск и API CrossMem на `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) и [`modules.json`](../modules.json) | Мост встроенного [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) (нативные проекты, слияние веток, Летописец, Smart `/compact`, ONNX-брокер, Core Daemon). |
| [`auto_patcher.cjs`](../auto_patcher.cjs), [`exit_patcher.cjs`](../exit_patcher.cjs), [`mac_updater.cjs`](../mac_updater.cjs) | Безопасный патчер `app.asar` с V8-проверкой, установщик при выходе из трея через проводник Windows и апдейтер macOS с проверкой подписи Google. |

</details>

---

## 💜 Поддержать проект

Если **AntiGravity Features (Toolkit)** экономит вам время каждый день, поставьте ⭐ **звезду на GitHub** или поддержите разработку:

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Карты_РФ_и_мира-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Звёзды_и_карты-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 Банковские карты (Web):** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram (карты и Telegram Stars):** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 Крипта (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Автор и контрибьюторы

Автор: **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** · [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Арсений ([@MrRay57](https://github.com/MrRay57)):** поддержка macOS, постоянная подпись Keychain `codesign` и [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)..[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8), [#16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16)), живая адаптация под нативные темы AntiGravity и macOS-шорткаты ([PR #30](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/30)), обнаружение Codex внутри `ChatGPT.app` на macOS ([crossmem#10](https://github.com/WiseYaroslav28/crossmem/pull/10)), идея Wrapped 2026 и исправление кеша CDN.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI):** постоянные шкалы квот **`5h / 1w`** через `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) и исправление нагрузки CPU в `exit_patcher.cjs` на Windows ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).
- **[@Vldmrkh](https://github.com/Vldmrkh):** исправление хука `Stop` Claude Code ([crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)), инкрементальный парсер **Kiro IDE** ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)) и семантический поиск по карточкам / Ollama GPU Radar ([crossmem#8](https://github.com/WiseYaroslav28/crossmem/issues/8)).
- **Диагностика и идеи сообщества:** **[@DiMaSta16](https://github.com/DiMaSta16)** (разбор `remoteWindowSecurity.js` в Remote-SSH, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)), **[@Soodoqie](https://github.com/Soodoqie)** (локальный роутинг `OpenAI / Ollama` по задачам, [Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)), **[@kuko21061-prog](https://github.com/kuko21061-prog)** (кодировка CP1251 контекстного меню Windows, [Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)) и **Nilesh Sharma** (бюджет `maxChars` при чтении реплик).

Лицензия [MIT](../LICENSE).
