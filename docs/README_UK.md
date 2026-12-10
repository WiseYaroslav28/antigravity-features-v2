# 🚀 AntiGravity Features (Toolkit) v5.6 — 12 мов, крос-IDE пам'ять і ШІ-інструменти для Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.6.0-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.8.0-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-швидке-встановлення-в-1-рядок)
[![Languages](https://img.shields.io/badge/мови-12%20(автовизначення%20ОС)-8b5cf6.svg)](#-12-мов-7-кроковий-тур-квоти-та-wrapped-2026)
[![Hot Backend Handoff](https://img.shields.io/badge/Оновлення-Hot%20Backend%20Handoff%20(без%20перезапуску)-10b981.svg)](#-безшовні-оновлення-hot-backend-handoff-і-канали-stable--beta)
[![Donate Tribute](https://img.shields.io/badge/💜_Підтримати-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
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

> **Легкий, 100% локальний модульний набір UI, крос-IDE пам'яті та ШІ-інструментів для Google AntiGravity 2.0 (Windows, macOS та Linux).**
> Працює одразу після встановлення з **0 API-ключів** (12 мов інтерфейсу, крос-IDE пошук `<50 мс`, подвійні шкали квот `5h/1w`, Рентген контексту, закладки, Wrapped 2026) — а після підключення безкоштовного Google Gemini API, підписного CLI або локальної Ollama відкриває **Пам'ять проєкту «Хроніка»**, **гілки чатів зі злиттям конфліктів**, **Розумне стиснення `/compact`** і **тандем моделей / підписних CLI**.

---

## 🧭 Зміст
1. [Швидке встановлення в 1 рядок](#-швидке-встановлення-в-1-рядок)
2. [Що працює одразу (0 ключів), а що опціонально (ШІ)](#-що-працює-одразу-0-ключів-а-що-опціонально-ші)
3. [Свіжі скріншоти інтерфейсу (v5.6 + CrossMem v1.8)](#-свіжі-скріншоти-інтерфейсу-v56--crossmem-v18)
4. [Пам'ять проєкту «Хроніка», нативні проєкти та гілки чатів](#-память-проєкту-хроніка-нативні-проєкти-та-гілки-чатів)
5. [Єдиний інтерфейс 1-в-1 у Codex та Claude (CrossMem v1.8)](#-єдиний-інтерфейс-1-в-1-у-codex-та-claude-crossmem-v18)
6. [Центр моделей, живі підписки CLI та SSE Heartbeat](#-центр-моделей-живі-підписки-cli-та-sse-heartbeat)
7. [Розумне стиснення `/compact` і Рентген контексту](#-розумне-стиснення-compact-і-рентген-контексту)
8. [4-рівневий гібридний пошук по чатах (`Ctrl+Shift+F`)](#-4-рівневий-гібридний-пошук-по-чатах-ctrlshiftf--f)
9. [12 мов, 7-кроковий тур, квоти та Wrapped 2026](#-12-мов-7-кроковий-тур-квоти-та-wrapped-2026)
10. [Безшовні оновлення (Hot Backend Handoff) і канали Stable / Beta](#-безшовні-оновлення-hot-backend-handoff-і-канали-stable--beta)
11. [Приватність, безпека та архітектура](#-приватність-безпека-та-архітектура)
12. [Підтримка, автори та ліцензія](#-підтримати-проєкт)

---

## ⚡ Швидке встановлення в 1 рядок

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS та Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 Без термінала: вставте 1 повідомлення прямо в чат AntiGravity</summary>

- **Windows:** `Встанови AntiGravity Features (Toolkit) із https://github.com/WiseYaroslav28/antigravity-features-v2, виконавши в PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Встанови AntiGravity Features (Toolkit) із https://github.com/WiseYaroslav28/antigravity-features-v2, виконавши в bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

</details>

<details>
<summary>🗑️ Чисте видалення в 1 клік</summary>

Відкрийте меню **`(i)` → Інфо → Видалити AntiGravity Features…**, або виконайте:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 Плагін зник після офіційного оновлення AntiGravity (наприклад, `44.9.1`)?**  
> Ваші налаштування, закладки, API-ключі та база `~/.crossmem/memory.db` **ніколи не стираються**. Відкрийте AntiGravity, зачекайте ~30 секунд (фоновий MCP-сервіс автоматично підготує `app.asar.patched`), а потім **повністю закрийте AntiGravity із системного трею** (правий клік по іконці в треї → **Вихід**) і відкрийте знову — усе відновиться автоматично.

---

## 🚦 Що працює одразу (0 ключів), а що опціонально (ШІ)

| Модуль / Функція | За замовчуванням | Потрібен ключ / ШІ? | Node.js |
| :--- | :---: | :---: | :---: |
| **Локалізація інтерфейсу на 12 мов** (`9 270+` термінів, автовизначення ОС) | ✅ **Увімк.** | Ні (`0` ключів) | `20+` |
| **Подвійні шкали квот `5h / 1w`** через `agy usage --json` (від [@BasimovIF-AI](https://github.com/BasimovIF-AI)) | ✅ **Увімк.** | Ні (`0` токенів) | `20+` |
| **Гнучкий крос-IDE пошук** (`Ctrl+Shift+F`: `Усі / Проєкт / Поточний чат` + мультивибір `AGY · Codex · Claude` + `FTS5` + граф зв'язків) | ✅ **Увімк.** | Ні (`0` ключів) | `20+` *(крос-IDE `22.5+`)* |
| **Рентген контексту**, **Закладки**, **Ширина чату**, **Експорт у `.md` в 1 клік** | ✅ **Увімк.** | Ні (`0` ключів) | `20+` |
| **7-кроковий інтерактивний тур** + **Локальний `/guide`** + **Wrapped 2026** | ✅ **Увімк.** | Ні (`0` ключів) | `20+` |
| **Hot Backend Handoff** + перемикач каналів **Stable / Beta** | ✅ **Увімк.** | Ні (`0` ключів) | `20+` |
| **Пам'ять проєкту «Хроніка» (BETA)** — нативні проєкти, гілки чатів, злиття конфліктів, дельта-хук | ⚪ **Опціонально** | 🤖 Безкоштовний Gemini API (`0%` квоти IDE), CLI або Ollama | `>= 22.5.0` |
| **Розумне стиснення `/compact` (BETA)** — відбір тез ШІ, медіа-зведення `L0` і безвтратний Handoff | ⚪ **Опціонально** | 🤖 Безкоштовний Gemini API, CLI, Ollama, OpenAI або Claude | `>= 22.5.0` |
| **Семантичні вектори та Rerank** (`ONNX CPU` / `Ollama GPU` / `Gemini API` + `Decision / Ollama / API LLM` Rerank, профілі per-IDE) | ⚪ **Опціонально** | Ні для ONNX/Ollama (`0 МБ` до ввімкнення) | `20+` |

---

## 🖼️ Свіжі скріншоти інтерфейсу (v5.6 + CrossMem v1.8)

*(Усі скріншоти знято наживо на чистих синтетичних демо-проєктах — жодних особистих даних.)*

### Пам'ять проєкту «Хроніка» + розширені підказки `?` біля кожного параметра
![Пам'ять проєкту «Хроніка» та підказки](../assets/previews/uk/chronicle.webp)

### Гнучкий 4-шаровий пошук (`Ctrl+Shift+F`: `Усі / Проєкт / Поточний чат` + `AGY · Codex · Claude`)
![AntiGravity Features v5.6 Search (uk)](../assets/previews/uk/search.webp)

### Етап 2: злиття гілки чату та покрокове вирішення конфліктів
![Злиття гілки чату та вирішення конфліктів](../assets/previews/uk/branch-merge.webp)

### Центр моделей, живі підписки CLI та тандемна маршрутизація завдань
<table><tr><td width="50%"><img src="../assets/previews/uk/search-settings.webp" alt="AntiGravity Features v5.6 Search Settings (uk)" /></td><td width="50%"><img src="../assets/previews/uk/models-cli.webp" alt="Моделі та підписки CLI" /></td></tr></table>

### Єдиний інтерфейс CrossMem v1.8 1-в-1 усередині Codex і Claude (липка верхня панель)
![CrossMem 1-в-1 єдиний інтерфейс](../assets/previews/uk/crossmem-unified.webp)

<details>
<summary>✨ Spotlight «Що нового у v5.4 + CrossMem v1.7», мультимовний інтерфейс і відеоогляд (12 мов)</summary>

![Що нового Spotlight v5.4](../assets/preview-spotlight-v54.png)

![Мультимовний інтерфейс RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Мультимовний інтерфейс KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Дивитися відеоогляд на YouTube (12 мов)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🧠 Пам'ять проєкту «Хроніка», нативні проєкти та гілки чатів

Працює на базі вбудованого ядра [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) (`~/.crossmem/memory.db`, SQLite WAL) — підтримує довготривалу структуровану пам'ять між сесіями без роздування контекстного вікна:

- **Нативний реєстр проєктів IDE (за Project ID):** зчитує нативні сутності проєктів безпосередньо з AntiGravity (`agy:<uuid>` через `~/.gemini/config/projects/*.json` + `conversation_summaries.db`) і Codex (`codex:<uuid>` через `.codex-global-state.json`). Підтримує **проєкти з 0 папок**, **багатопапкові проєкти** та **різні проєкти в одній папці** (ніколи не об'єднує два окремі проєкти в межах однієї IDE). Тимчасові службові каталоги Codex (`new-chat-*`, голі UUID) приховуються автоматично.
- **Крос-IDE автозв'язування та ручні зв'язки:** автоматично пов'язує відповідні проєкти строго **між різними IDE** (`AntiGravity ↔ Codex ↔ Claude`) за спільними шляхами або Git remote — плюс кнопки ручного зв'язування/відв'язування прямо в панелі проєкту.
- **Сувора ізоляція автономних чатів (`🔒 Автономний чат`):** чати без проєкту (`global-unassigned` / `outside-of-project`) за замовчуванням жорстко ізольовані кожен сам у собі — нуль витоків між чатами та нуль фантомних бейджів чужих IDE. Будь-який автономний чат можна прив'язати до наявного або нового проєкту з 0 папок (`manual_project_lock = 1`), або перенести кнопкою **«🚀 Перенести в чат проєкту»** (через офіційний `ConversationService/CreateConversation` або копіювання безвтратного Handoff-зведення — **без жодних змін у бінарних `.db`/Protobuf-файлах AntiGravity**).
- **Гілки чатів і «↗ Злити гілку (N)»:** у будь-якому реальному проєкті можна ізолювати експериментальну роботу в **Гілку чату** (`Chat branch`). Коли все готово, натисніть **«↗ Злити гілку (N)»**, щоб переглянути перетини/конфлікти й вибрати дію для кожної картки окремо (`Замінити картку проєкту`, `Зберегти обидві`, `Залишити проєктну`, або `Пропустити`) із повною історією ревізій і зв'язками `supersedes`.
- **3-рівнева безвтратна пам'ять і дельта-подача:** `У фокусі` (повні факти канону L3, мета, файли) · `У фоні` (зведення на 1–2 рядки) · `Відкладені` (лише заголовок, `~0` токенів) · `Архів` (`0` токенів, автоматично відновлюється при згадці). На незмінних ходах передається **0 зайвих токенів**; `Stop`-хук оновлює картки майже в реальному часі; автоматичні кристалізатори **ніколи не закріплюють картки самостійно**.
- **Розширені hover/focus-підказки `?`:** кожен параметр у панелі Хроніки (`Записувати + передавати агенту`, `На кожному ході`, `На старті сесії`, `Чекати до 3с`, `Лише запис`, `Побудувати з усієї історії`, `Пауза`, `Гілка чату`, `Злити гілку`) має зрозумілу локалізовану підказку `?` із поясненням, що вона робить, скільки коштує і що для неї потрібно.

---

## 🔗 Єдиний інтерфейс 1-в-1 у Codex та Claude (CrossMem v1.8)

Працюйте одночасно в AntiGravity, Codex Desktop та Claude Desktop/Code без перемикання контексту:
- **Ідентичний інтерфейс 1-в-1 із липкою верхньою панеллю:** MCP App (SEP-1865), Sidecar і WebUI у CrossMem використовують єдиний рушій із липкою верхньою панеллю, що повторює топбар AntiGravity Features (`🔍 Пошук · 📝 Пам'ять · ✂️ /compact · 🖼️ Медіа · ⚙️ Меню · ✨ · 12 мов`).
- **Сувора прив'язка до активного чату:** під час відкриття у Codex або Claude CrossMem прив'язується виключно до активної розмови й проєкту цієї IDE — **жодних витоків активної сесії AntiGravity у Codex**.
- **Запуск в 1 клік:** картка скілу `$crossmem` або `/prompts:crossmem` у Codex, `/crossmem` у Claude.

---

## 🤖 Центр моделей, живі підписки CLI та SSE Heartbeat

Відкрийте **`(i) → Моделі`**, щоб підключити будь-яку комбінацію рушіїв (API-ключі зберігаються виключно локально з правами `0600`):

| Рушій | Витрата квоти IDE | Переваги | Для кого найкраще |
| :--- | :---: | :--- | :--- |
| **Офлайн-режим** *(за замовч.)* | `0%` | Пошук `<50 мс`, граф зв'язків, 12 мов, шкали квот | Усім одразу після встановлення |
| **Безкоштовний Google Gemini API (BYOK)** | **`0%` квоти IDE** | Пул ключів, трекер `RPD / RPM` за Pacific Time, автокаскад (`3.5 Flash Lite → 3.1 Flash Lite → Gemma 4`) + `gemini-decision-1` (`0` вихідних токенів) | Найкраще безкоштовне рішення для Хроніки та `/compact` |
| **OpenAI-сум. / Локальний ПК / Anthropic** | `0%` квоти IDE | Ollama, LM Studio, OpenRouter, NVIDIA NIM, DeepSeek, Claude API | Локальна приватність або власні хмарні API |
| **Підписний CLI (`agy`, `codex`, `claude`, `gemini`)** | Використовує локальну квоту `5h/1w` | Живе автовиявлення моделей (без застарілих захардкоджених ID) + прогрітий пул брокерів | Максимальна якість міркувань без API-ключів |
| **Комбо-тандем *(Рекомендується)*** | Мінімальна | Безкоштовний `gemini-decision-1` веде радар/фільтрацію (`0.4 с`, `0%` квоти IDE), а потужний CLI/API запускається лише на змістовних ходах | Оптимальний баланс швидкості, точності та квот |

- **SSE-стримінг із живим Heartbeat (`:streamGenerateContent?alt=sse`):** довгі відповіді Gemini/Gemma залишаються активними, поки надходять чанки, а справді завислі запити швидко перериваються й миттєво переключаються на резерв.
- **Автоматичний cooldown на `408 / 503`:** перевантажені моделі автоматично стають на паузу, а каскад чисто перемикається на наступну здорову модель.

---

## ✂️ Розумне стиснення `/compact` і Рентген контексту

- **Локальний Рентген контексту (`<4 мс`):** опціональна міні-шкала в топбарі (`[ ▓▓▓░░ 24% ]`) + розбивка (`База / Чат / Інструменти / Медіа`), активна модель, відсоток влучань у кеш і налаштовуване автосповіщення (`50%–95%`).
- **Розумне стиснення `/compact` (BETA):** аналізує діалог за допомогою підключеного ШІ-рушія, виділяє атомарні тези + ліниві описи медіа `L0` із посиланнями, дозволяє обрати `Залишити повністю / 1 рядок / Прибрати` для кожної теми й чисто запускає нативний `/compact` в AntiGravity — або копіює безвтратний промпт **Handoff** для нового чату.

---

## 🔍 4-рівневий гібридний пошук по чатах (`Ctrl+Shift+F` / `⌘⇧F`)

- **Гнучкі фільтри області та кількох IDE прямо всередині `Ctrl+Shift+F`:** миттєво перемикайтеся між **`Усі чати | Проєкт | Поточний чат`**, поєднуйте будь-який набір IDE (**`AGY · Codex · Claude`**), фільтруйте за **`Усі | Ви | ШІ`** + **`☑ Субагенти`**, а також переглядайте й копіюйте контекст зовнішніх реплік Codex/Claude прямо у вікні пошуку.
- **Профілі пошуку per-IDE + спільний векторний індекс на ПК:** налаштовуйте `BM25+`, `Граф`, `AI-вектори` та `Rerank` окремо для кожної IDE із кнопкою **`Застосувати до всіх IDE`**, спираючись на єдиний спільний векторний індекс на всьому ПК та стратегію **Narrow-First** у `SKILL.md` для агентів.
1. **Рівень 1 — SQLite `FTS5 BM25+` (~15–50 мс):** завжди активний, стемінг RU/EN, крос-IDE пошук (`AntiGravity + Codex + Claude`).
2. **Рівень 2 — Локальний граф зв'язків (~3 мс):** пов'язує сесії за зміненими файлами, символами коду та посиланнями `conversation://`.
3. **Рівень 3 — Опціональні семантичні вектори (`ONNX CPU` / `Ollama GPU` / `Gemini API`):** `0 МБ` до активації; підтримує локальні `e5-small` / `EmbeddingGemma 300M`, GPU Ollama (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`) або `gemini-embedding-001` (`768d`).
4. **Рівень 4 — Опціональний точний Rerank (`Decision` / `Ollama офлайн` / `API LLM`):** пересортування топ-12 кандидатів через `gemini-decision-1` (`~0.3 с`, `0` вихідних токенів), 100% офлайн локальну Ollama або швидкий API LLM (ніколи не витрачає CLI-квоти `5h/1w`).

---

## 🌍 12 мов, 7-кроковий тур, квоти та Wrapped 2026

- **12 мов з автовизначенням ОС:** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`9 270+` термінів інтерфейсу й плагіна на кожну локаль, ліниве завантаження в IndexedDB).
- **7-кроковий інтерактивний тур по інтерфейсу** + локальний довідник **`/guide`** усіма 12 мовами.
- **Подвійні шкали квот `5h / 1w`** (від [@BasimovIF-AI](https://github.com/BasimovIF-AI)): завжди видимі смарагдова (`5h`) та індиго (`1w`) шкали біля селектора моделей із миттєвою синхронізацією при перемиканні моделі.
- **Продуктивність у чаті:** пресети ширини (`Std / 960px / 1200px / Full`), закладки при наведенні на будь-яку репліку, експорт у Markdown `.md` в 1 клік, збереження геометрії вікон на кількох моніторах, відновлення з трею Windows, `codesign` і `mac_updater.cjs` на macOS.
- **AntiGravity Wrapped 2026:** 13 інтерактивних 100% локальних сторіс-слайдів підсумків року + приватна картка `1080×1920 PNG` для публікації.

---

## 🔄 Безшовні оновлення (Hot Backend Handoff) і канали Stable / Beta

- **Hot Backend Handoff:** починаючи з `v5.4`, оновлення бекенду (`index.js`) та вбудованого CrossMem підхоплюються на льоту через внутрішній HTTP-демон (~0.7 с, жодних зомбі-процесів, MCP stdio лишається підключеним) — **перезапускати IDE для оновлень бекенду не потрібно**!
- **Канали Stable і Beta:** за замовчуванням усі залишаються на каналі **Stable** (`main`). Увімкніть **`Інфо → Бета-оновлення (ранній доступ)`**, щоб отримувати ранні збірки `beta` (вони також публікуються на GitHub Releases із позначкою **`Pre-release`**, тому стабільний **`Latest`** не зачіпається).
- **Тиха політика Spotlight:** огляд ключових оновлень (`✨ Що нового`) завжди можна відкрити повторно з меню «Інфо» — він ніколи не відволікає спливаючими вікнами на дрібних фіксах, бетах або в перший день після встановлення.

---

## 🔒 Приватність, безпека та архітектура

- **100% локально, без телеметрії та проксі:** жодних хмарних БД, жодного перехоплення акаунтів/OAuth, без `eval`/`new Function`, локальні сервери виключно на `127.0.0.1` із перевірками `Origin`/CSRF і редагуванням секретів.
- **Лише читання баз чатів AntiGravity:** плагін ніколи не змінює бінарні файли `.db` або Protobuf-блоки розмов AntiGravity.

<details>
<summary>🗂️ Карта репозиторію</summary>

| Файл / Папка | Призначення |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Модульний збирач UI без залежностей (синхронізований із `version.json`), що формує `localization_injected.js`. |
| [`locales/`](../locales/) | 11 ліниво завантажуваних мовних пакетів (`9 270+` термінів у кожному). |
| [`index.js`](../index.js) | Локальний MCP-сервер, демон Hot Backend Handoff, автооновлювач GitHub Stable/Beta, Рентген контексту, Пошук та API CrossMem на `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Міст до вбудованого [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) (нативні проєкти, злиття гілок, Хроніка, Розумний `/compact`, пул CLI, єдиний Core Daemon). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | Граф зв'язків, опціональні ONNX-вектори та мультимодальний клієнт BYOK `gemini-decision-1`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | Безпечний патчер `app.asar` із V8-валідацією, атомарний swapper при виході з трею та оновлювач macOS із перевіркою підпису Google. |

</details>

---

## 💜 Підтримати проєкт

Якщо **AntiGravity Features (Toolkit)** щодня заощаджує ваш час, поставте ⭐ **зірку на GitHub** або підтримайте розробку:

[![Підтримати через Tribute Web](https://img.shields.io/badge/💳_Банківські_картки_(Світ_та_СНД)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Підтримати через Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Зірки_та_картки-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Банківські картки (Web):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (картки та Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Крипто (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Автор і контриб'ютори

Створив **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Арсеній ([@MrRay57](https://github.com/MrRay57))** — підтримка macOS, перепідпис `codesign`, [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), ідея Wrapped 2026 та виправлення кешу CDN.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — завжди видимий індикатор квот моделей `5h / 1w` через `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) та zero-WMI фікс навантаження CPU в `exit_patcher.cjs` для Windows ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

Ліцензія: [MIT License](../LICENSE).
