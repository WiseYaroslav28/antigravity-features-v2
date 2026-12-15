# 🚀 AntiGravity Features (Toolkit) v5.6 — 12 мов, крос-IDE пам'ять і ШІ-інструменти для Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.8.6-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.12.15-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-підтримка-платформ-та-ide-чесний-статус)
[![Languages](https://img.shields.io/badge/мови-12%20(автовизначення%20ОС)-8b5cf6.svg)](#-4-12-мов-квоти-5h1w-закладки-чату-та-щоденний-комфорт)
[![Hot Backend Handoff](https://img.shields.io/badge/Оновлення-Hot%20Backend%20Handoff%20(без%20перезапуску)-10b981.svg)](#-безшовні-оновлення-hot-backend-handoff-і-канали-stable--beta)
[![Donate Tribute](https://img.shields.io/badge/💜_Підтримати-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Огляд%20(12%20мов)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 Мови README (12):</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <strong>Українська</strong> ·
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

> **100% локальний модульний набір інструментів для Google AntiGravity 2.0 (Windows, macOS та Linux) із вбудованим CrossMem v1.8.**
> Отримайте миттєвий крос-IDE пошук за `<50 мс`, переклад інтерфейсу на 12 мов, подвійні шкали квот моделей `5h/1w`, Рентген контексту та локальні Закладки одразу з коробки (`0` API-ключів) — а підключивши безкоштовний Gemini API-ключ, локальну Ollama або підписний CLI, додайте **ШІ-пам'ять проєкту «Хроніка»**, **гілки чатів зі злиттям** та **інтерактивне Розумне стиснення `/compact`**.

---

## 🧭 AntiGravity Features чи CrossMem — що саме встановлювати?

- **Користуєтеся Google AntiGravity 2.0?** Встановлюйте **AntiGravity Features v5.6** прямо тут — [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) **уже вбудований усередину**, а налаштування CrossMem для Codex / Claude можна запустити безпосередньо з меню `(i)`.
- **Користуєтеся лише OpenAI Codex Desktop / CLI, Claude Code / Desktop або Cursor** (без AntiGravity)? Встановіть окремий [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) — та сама база `~/.crossmem/memory.db`, такий самий інтерфейс 1-в-1, жодної залежності від AntiGravity.

## 🖥️ Підтримка платформ та IDE (чесний статус)

| Платформа / IDE | Статус | Подробиці |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **Перевірено** | Щоденно перевіряється в роботі: повний інтерфейс AntiGravity, Hot Backend Handoff, відновлення з трею, zero-WMI `exit_patcher`, а також Zero-Patch верхня панель Codex. |
| **macOS** | ✅ **Перевірено** | Перевірено вживую на 60+ активних Mac (перепідпис `codesign` та `mac_updater.cjs` від [@MrRay57](https://github.com/MrRay57)). *(Верхня панель CrossMem для Codex запускається через CLI `crossmem launch codex`.)* |
| **Linux** | 🧪 **Перевірено в CI** | Скрипт встановлення та ядро CrossMem перевірені на `ubuntu-latest` *(десктопний застосунок Codex доступний лише для Win/macOS)*. |
| **Google AntiGravity 2.0** | ✅ **Перевірено** | Основна IDE — повна нативна інтеграція. |
| **OpenAI Codex Desktop та CLI** | ✅ **Перевірено** | Вбудований CrossMem v1.8 забезпечує ідентичний інтерфейс 1-в-1, Zero-Patch верхню панель і спільну пам'ять проєктів. |
| **Claude Desktop / Claude Code** | 🧪 **Бета — чекаємо на тестувальників!** | JSONL-парсер, MCP та скіл `/crossmem` реалізовані й покриті юніт-тестами, **але ще не перевірялися вживую на платній підписці Claude**. Користувачі Claude: будь ласка, поділіться відгуками в [Issues](https://github.com/WiseYaroslav28/antigravity-features-v2/issues)! |

---

## ⚡ Швидке встановлення (1 рядок)

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS та Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 Без термінала (1 запит у чаті) · 🗑️ Чисте видалення в 1 клік</summary>

**Встановлення 1 запитом прямо в чаті AntiGravity:**
- **Windows:** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**Чисте видалення в 1 клік:** Відкрийте меню **`(i)` → Інфо → Видалити AntiGravity Features…**, або виконайте:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 Зник після офіційного оновлення AntiGravity?**  
> Ваші налаштування, закладки, ключі та `~/.crossmem/memory.db` **ніколи не стираються**. Відкрийте AntiGravity, зачекайте ~30 секунд, доки MCP-сервіс підготує `app.asar.patched`, потім **повністю закрийте AntiGravity із системного трею** (правий клік по іконці в треї → **Quit**) і відкрийте знову — усе відновиться автоматично.

---

## 🔍 1. Гнучкий 4-рівневий крос-IDE пошук (`Ctrl+Shift+F` / `⌘⇧F`)

**Чому це краще за стандартний пошук:** Замість гортання історії чи марнування підписних ходів агента на `grep` сирих логів, натисніть `Ctrl+Shift+F` (`⌘⇧F`) і шукайте **по всіх діалогах у AntiGravity, Codex і Claude за `<50 мс`**. Вбудований скіл **Narrow-First `SKILL.md`** також навчає агентів шукати в порядку **поточний чат → поточний проєкт → обрані зовнішні IDE**, прибираючи зайвий шум.

![Пошук AntiGravity Features v5.6 (uk)](../assets/previews/uk/search.webp)
*Миттєвий пошук `<50 мс` усередині AntiGravity з областю `Усі / Проєкт / Цей чат`, мультивибором `AGY · Codex · Claude`, фільтром автора (`Ви / ШІ`) та перемикачем субагентів.*

### Як посилити та скомбінувати рівні пошуку
- **За замовчуванням (`0` ключів, `100%` офлайн):** **Рівень 1 (`SQLite FTS5 BM25+`)** із морфологічним стемінгом + **Рівень 2 (`Граф зв'язків`, ~3 мс)**, який пов'язує чати, що торкалися тих самих файлів, символів або посилань `conversation://`.
- **+ Рівень 3 — Семантичні ШІ-вектори (`0 МБ` до ввімкнення):** Знаходьте ідеї за змістом і синонімами через **єдиний спільний індекс на ПК** для всіх IDE:
  - **100% офлайн CPU:** `ONNX` (`EmbeddingGemma 2` `180 MB` / `BGE-M3 1024d` `545 MB`)
  - **100% офлайн GPU:** `Ollama` (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`, `mxbai-embed-large`)
  - **Хмарний API:** `Gemini API` (`gemini-embedding-001`, 768d)
- **+ Рівень 4 — Точний Rerank:** Переранжовуйте топ-12 результатів через **безкоштовний `Gemini Decision` (`~0.3 с`, `0` вихідних токенів)**, **100% офлайн `Ollama`** або швидкий **`API LLM`** (суворо без витрати квот `5h/1w` підписного CLI).
- **Контроль per-IDE та сувора приватність:** Вмикайте кожен рівень окремо для кожної IDE (`Застосувати до всіх IDE` в 1 клік) або вимикайте зовнішні IDE, коли потрібні жорсткі межі одного застосунку.

![Налаштування пошуку AntiGravity Features v5.6 (uk)](../assets/previews/uk/search-settings.webp)
*Профілі пошуку per-IDE, підключуваний векторний індекс `ONNX CPU / Ollama GPU / Gemini API`, переранжування `Decision / Ollama / API` та контроль крос-IDE області.*

---

## 🧠 2. Пам'ять проєкту «Хроніка», нативні проєкти та гілки чатів

**Чому це краще, ніж починати з нуля в кожній сесії:** Кожен новий чат забуває архітектурні правила, а довгі гілки ховають рішення під логами інструментів. Працюючи на базі вбудованого [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem), **«Хроніка»** підтримує живі картки проєкту у **3 економних за токенами шарах** (`Фокус` — повні L3-факти · `Фон` — 1–2 рядки · `Пізніше` — лише заголовок, `~0` токенів · `Архів` — `0` токенів, автоматично відновлюється щойно ви знову згадуєте стару тему). Дельта-хук додає **0 зайвих токенів** на незмінених кроках і оновлює картки після кожної фінальної відповіді, ніколи не закріплюючи тимчасові задачі.

![Пам'ять «Хроніка» та докладні підказки](../assets/previews/uk/chronicle.webp)
*Панель пам'яті проєкту всередині AntiGravity — вибір нативного проєкту, шари Фокус/Фон/Пізніше, ізольовані Гілки чату та зрозумілі `?`-підказки біля кожного налаштування.*

### Створено для багатопапкових проєктів, приватних експериментів і крос-IDE потоку
- **Нативні проєкти IDE (за Project ID):** Читає реальні проєкти AntiGravity (`agy:<uuid>`) і Codex (`codex:<uuid>`) — підтримує проєкти з **0 папок**, **кількома папками** та **кілька окремих проєктів в одній папці** без колізій.
- **Сувора ізоляція автономних чатів (`🔒 Автономний чат`):** Чати без проєкту залишаються ізольованими без жодних витоків. Прив'яжіть будь-який автономний чат до проєкту (`manual_project_lock = 1`) або натисніть **«🚀 Перенести в чат проєкту»** (використовує офіційний `CreateConversation` / безвтратний Handoff — ніколи не змінює бінарні `.db`/Protobuf-файли AntiGravity).
- **Гілки чату та «↗ Злити гілку (N)»:** Перевіряйте ризиковані гіпотези в приватній **Гілці чату**, не чіпаючи спільну пам'ять проєкту. Коли будете готові, натисніть **«↗ Злити гілку»**, щоб переглянути перетини й вирішити долю кожної картки окремо (`Замінити картку проєкту`, `Залишити обидві`, `Залишити картку проєкту`, `Пропустити`) із повною історією ревізій.

![Злиття гілки та вирішення конфліктів](../assets/previews/uk/branch-merge.webp)
*Перегляд конфліктів гілки чату — порівняйте кожну змінену картку поруч і виберіть Замінити, Залишити обидві, Залишити проєктну або Пропустити перед злиттям.*

- **Ідентичний інтерфейс 1-в-1 у Codex та Claude:** Відкривайте ту саму Пам'ять проєкту, Пошук і `/compact` усередині Codex Desktop або Claude Code — із суворою прив'язкою до активного чату цієї IDE (нуль крос-IDE витоків).

![Єдиний інтерфейс 1-в-1 CrossMem](../assets/previews/uk/crossmem-unified.webp)
*Ідентичний інтерфейс CrossMem v1.8 1-в-1 із закріпленою верхньою панеллю, що нативно працює всередині OpenAI Codex Desktop.*

### Чим живити «Хроніку» (оберіть свій баланс)
- **Безкоштовно та `0%` квоти IDE:** Пул безкоштовних ключів Google Gemini API (радар `gemini-decision-1` + SSE live heartbeat-стрімінг + пауза при `408/503`).
- **100% офлайн-приватність:** Локальна **`Ollama` / `LM Studio`** — жоден байт ніколи не залишає ваш комп'ютер.
- **Нуль API-ключів:** **Підписний CLI (`agy`, `codex`, `claude`, `gemini`)** із живим автовиявленням моделей.
- **Комбо-тандем *(Рекомендовано)*:** Безкоштовний `gemini-decision-1` відсіює шум за `~0.4 с` (`0%` квоти IDE), тоді як ваша найсильніша CLI/API-модель прокидається лише на ключових архітектурних кроках.

---

## ✂️ 3. Розумне стиснення `/compact` і Рентген контексту (`<4 мс`)

**Чому це краще за стандартний `/compact`:** Вбудоване автостиснення мовчки переказує діалог за зачиненими дверима — нерідко гублячи саме те обмеження чи деталь бага, які вам досі потрібні.
- **Живий Рентген контексту (`<4 мс`):** Компактний індикатор у верхній панелі (`[ ▓▓▓░░ 24% ]`) + розбивка (`База / Чат / Інструменти / Медіа`), активна модель, відсоток влучань у кеш та налаштовуваний поріг попередження (`50%–95%`).
- **Інтерактивне Розумне `/compact`:** Витягує атомарні тези **+ ліниві описи медіа `L0`** (скріншоти, PDF, аудіо), щоб ви могли обрати **`Зберегти повністю / 1 рядок / Прибрати`** для кожної теми з живим прогнозом економії (`75–89%`), а потім чисто запускає нативний `/compact` AntiGravity — або копіює безвтратний **Handoff**-бриф для нового чату.
- **Змінний ШІ-бекенд:** Працює на безкоштовному Gemini API (`0%` квоти IDE), 100% офлайн Ollama, OpenAI/Anthropic API або підписному CLI.

---

## 🌍 4. 12 мов, квоти `5h/1w`, закладки чату та щоденний комфорт

- **Нативний переклад IDE на 12 мов (`0` ключів):** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`9 270+` термінів UI та плагіна в кожній локалі, автовизначення ОС, ліниве завантаження в IndexedDB).
- **Постійно видимі шкали квот моделей `5h / 1w`** (від [@BasimovIF-AI](https://github.com/BasimovIF-AI)): Живі смарагдова (`5h`) + індигова (`1w`) шкали квот через `agy usage --json` прямо біля вибору моделі — миттєва синхронізація при перемиканні моделей.
- **[@Vldmrkh](https://github.com/Vldmrkh)** — фікс хука `Stop` для Claude Code ([crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)) та інкрементальний парсер **Kiro IDE** ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)).
- **Діагностика та ідеї спільноти:** **[@DiMaSta16](https://github.com/DiMaSta16)** (аналіз `remoteWindowSecurity.js` для Remote-SSH в AntiGravity 2.40+, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)), **[@Soodoqie](https://github.com/Soodoqie)** ([Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)), **[@kuko21061-prog](https://github.com/kuko21061-prog)** ([Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)) та **Nilesh Sharma** (`maxChars`).
- **Локальні закладки чату (`🔖`):** Закріплюйте будь-яке повідомлення з вбудованою міткою прямо біля курсора, щоб повертатися до ключових рішень в 1 клік (суворо per-chat, жодного візуального шуму).
- **Щоденна зручність:** Пресети ширини чату (`Std / 960px / 1200px / Full`), експорт у Markdown `.md` в 1 клік, **7-кроковий інтерактивний UI-тур** + локальний `/guide` 12 мовами, **AntiGravity Wrapped 2026** (13 локальних слайдів-історій + приватна PNG-картка), збереження геометрії на кількох моніторах, відновлення з трею Windows, а також `codesign` і `mac_updater.cjs` для macOS.

<details>
<summary>✨ Галерея: Spotlight «Що нового», прев'ю 12 мов і відеоогляд на YouTube</summary>

![Spotlight «Що нового» v5.4](../assets/preview-spotlight-v54.png)

![Багатомовна локалізація RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Багатомовна локалізація KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Дивитися відеоогляд на YouTube (12 мов)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🤖 Центр моделей і 4 готові пресети двигунів

Відкрийте **`(i) → Моделі`**, щоб вільно комбінувати двигуни (усі API-ключі зберігаються локально з правами `0600`; Gemini/Gemma використовують `:streamGenerateContent?alt=sse` живий heartbeat-стрімінг з автоматичним cooldown при `408/503`):

![Моделі та підписки CLI](../assets/previews/uk/models-cli.webp)
*Центр моделей із пулом безкоштовного Gemini API, 100% офлайн Ollama, живим виявленням підписних CLI та тандемною маршрутизацією задач.*

| Пресет | Що підключаєте | Витрата квоти IDE | Що отримуєте |
| :--- | :--- | :---: | :--- |
| **1. Офлайн без ключів** *(За замовч.)* | Нічого | `0%` | Інтерфейс 12 мовами, шкали квот `5h/1w`, пошук `<50 мс` FTS5 + Граф, ONNX-вектори (опціонально), Рентген контексту, Закладки, Wrapped 2026. |
| **2. Безкоштовна хмара (`0%` квоти IDE)** | Безкоштовні ключі Google Gemini API | **`0%`** | Усе вище + Пам'ять проєкту «Хроніка», Розумне `/compact`, Decision Rerank за `~0.3 с`, SSE live heartbeat і пул із кількох ключів. |
| **3. 100% приватний локальний ПК** | Локальна `Ollama` / `LM Studio` | `0%` | Повна ШІ-пам'ять, GPU семантичні вектори (`bge-m3`/`qwen3-embedding`), офлайн Rerank і Розумне `/compact` — **0 байтів залишають ваш ПК**. |
| **4. Комбо-тандем *(Рекомендовано)*** | Безкоштовний `Gemini Decision` + підписний CLI або API | Мінімальна | Безкоштовний радар за `0.4 с` фільтрує та переранжовує; ваша найсильніша CLI/API-модель вмикається лише на важливих кроках. |

---

## 🔄 Безшовні оновлення (Hot Backend Handoff) і канали Stable / Beta

- **Hot Backend Handoff (без перезапуску):** Оновлення бекенда (`index.js`) та вбудованого CrossMem підхоплюються на льоту через локальний HTTP-демон (`~0.7 с`, без зомбі-процесів, MCP stdio не переривається) — **перезапуск IDE не потрібен** для оновлень бекенда.
- **Канали Stable і Beta:** За замовчуванням усі залишаються на **Stable** (`main`). Увімкніть **`Інфо → Бета-оновлення (ранній доступ)`**, щоб отримувати попередні збірки `beta` (також позначені як `Pre-release` на GitHub Releases).
- **Тихий Spotlight:** Картку **`✨ Що нового`** завжди можна знову відкрити з меню «Інфо» — вона ніколи не набридає на багфіксах, бетах або в перший день встановлення.

---

## 🔒 Приватність, безпека та архітектура

- **100% локально, нуль телеметрії, нуль проксі:** Жодних хмарних БД, перехоплення OAuth/акаунтів чи `eval`/`new Function` — лише локальні сервери `127.0.0.1` із перевіркою Origin/CSRF та автоматичним маскуванням секретів.
- **Тільки читання баз чатів AntiGravity:** Ніколи не змінює бінарні `.db` або Protobuf-файли діалогів AntiGravity. Див. [`SECURITY.md`](../SECURITY.md) щодо конфіденційного повідомлення про вразливості.

<details>
<summary>🗂️ Карта репозиторію</summary>

| Файл / Папка | Призначення |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Модульний збирач UI без залежностей (синхронізований із `version.json`), що збирає `localization_injected.js`. |
| [`locales/`](../locales/) | 11 ліниво завантажуваних мовних пакетів (`9 270+` термінів у кожному). |
| [`index.js`](../index.js) | Локальний MCP-сервер, демон Hot Backend Handoff, автооновлювач Stable/Beta, Рентген контексту, Пошук та API CrossMem на `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Міст до вбудованого [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) (нативні проєкти, злиття гілок, Хроніка, Розумне `/compact`, пул CLI, єдиний Core Daemon). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | Граф зв'язків, опціональні ONNX-вектори та мультимодальний клієнт BYOK `gemini-decision-1`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | Безпечний патчер `app.asar` із перевіркою V8, zero-WMI swapper при виході з трею та оновлювач для macOS із перевіркою підпису Google. |

</details>

---

## 💜 Підтримка та донати

Якщо **AntiGravity Features (Toolkit)** щодня економить ваш час, поставте ⭐ **зірку на GitHub** або підтримайте розробку:

[![Підтримати через Tribute Web](https://img.shields.io/badge/💳_Банківські_картки_(Світ_та_СНД)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Підтримати через Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_та_картки-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 Банківські картки (Web):** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram (картки та Telegram Stars):** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 Крипто (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Автор та контриб'ютори

Створив **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Арсеній ([@MrRay57](https://github.com/MrRay57))** — підтримка macOS, перепідпис `codesign`, [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), ідея Wrapped 2026 і фікс кешу CDN.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — постійно видимий **індикатор квот моделей** `5h / 1w` через `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) та zero-WMI фікс навантаження CPU в `exit_patcher.cjs` на Windows ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

Ліцензія: [MIT License](../LICENSE).
