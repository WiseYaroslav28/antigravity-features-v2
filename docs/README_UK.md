# 🚀 AntiGravity Features (Toolkit) — 12 мов, нативні теми, спільна пам’ять IDE та ШІ-інструменти для Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Release](https://img.shields.io/github/v/release/WiseYaroslav28/antigravity-features-v2?color=3b82f6&label=release)](https://github.com/WiseYaroslav28/antigravity-features-v2/releases)
[![CrossMem](https://img.shields.io/github/v/release/WiseYaroslav28/crossmem?color=10b981&label=CrossMem)](https://github.com/WiseYaroslav28/crossmem/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-підтримка-платформ-та-ide-чесний-статус)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#-4-12-мов-нативна-тема-ide-квоти-5h1w-і-щоденний-ux)
[![Hot Backend Handoff](https://img.shields.io/badge/Updates-Hot%20Backend%20Handoff%20(0%20Restart)-10b981.svg)](#-безперервні-оновлення-hot-backend-handoff-і-канали-stable--beta)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=ZRVDhSiAtB8)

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

> **На 100% локальний модульний набір інструментів для Google AntiGravity 2.0 (Windows, macOS і Linux) із вбудованим CrossMem.**
> Одразу з коробки (`0` API-ключів): повний 12-мовний інтерфейс AntiGravity `2.41.1`, усі **127 плагінів Marketplace і 71 файл `README.md` плагінів** (`11,196` ключів + 11 ледачих офлайн-пакетів із захистом Anti-Frankenstein), жива адаптація під **Нативну тему середовища / Стандартну CrossMem**, крос-IDE пошук за `<50 мс` по 5 IDE (плюс офлайн-парсинг PDF/DOCX/XLSX/Markdown і CPU-вектори `EmbeddingGemma 2`), подвійні шкали квот `5h/1w`, Рентген контексту, локальні Закладки (основний чат і гілки `/btw`), Wrapped 2026 та Самодіагностика. За 60 секунд із безкоштовним ключем Gemini API, CLI середовища або локальною Ollama активуйте **ШІ Пам’ять проєкту («Хроніка»)**, **Сонну консолідацію («Навести лад»)**, **Проактивний контроль суперечностей** та **інтерактивне Розумне `/compact`**.

> **🇷🇺 Ищете русификатор, память проекта и инструменты для Google AntiGravity 2.0?** 👉 [**Читать полное руководство на русском**](README_RU.md)

---

## 🧭 AntiGravity Features чи CrossMem — що варто встановити саме вам?

- **Користуєтеся Google AntiGravity 2.0?** Встановлюйте **AntiGravity Features** просто тут — [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) **уже вбудовано всередину**, а інсталятор автоматично запускає єдине налаштування та 60-секундний Майстер налаштування одразу для AntiGravity, Codex, Claude, OpenCode і Kiro.
- **Користуєтеся лише OpenAI Codex Desktop / CLI, Claude Code / Desktop, OpenCode, Kiro IDE або Cursor** *(без AntiGravity)*? Встановлюйте окремий [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) — та сама локальна база `~/.crossmem/memory.db`, той самий інтерфейс 1-в-1 і жодної залежності від AntiGravity.

### ✨ Останні ключові оновлення *(повний журнал змін дивіться у [GitHub Releases](https://github.com/WiseYaroslav28/antigravity-features-v2/releases))*
- **Повна 12-мовна локалізація AntiGravity `2.41.1`, 127 плагінів і 71 `README.md` із ледачими офлайн-пакетами:** розширено всі 12 мов до **`11,196` статичних ключів** (`locales/*.json` `rev 11`, охоплює AntiGravity `2.41.1`, термінал, Swarm Board та всі **127 плагінів Marketplace**, включно з `plugin.json`, `suggestedPrompts`, `SKILL.md`, командами й правилами) плюс **11 ледачих офлайн-пакетів локалізації** (`locales/packs/pack-<lang>.json`, по `419–603 КБ`, кешованих у IndexedDB `rev 9`) із **`1,043` динамічними шаблонами з урахуванням множини** та **`1,629` блоками зі збереженням вбудованого форматування** для всіх **71 файлу `README.md` плагінів** і посилань із форматуванням в інтерфейсі (нуль `innerHTML`, клікабельні `<a>`/`<code>`, миттєве перемикання назад на EN за 0 мс); додано захист **Anti-Frankenstein Guard** (незнайомі майбутні README плагінів лишаються чистою англійською замість мішанини фрагментів мов), розпізнавання модальних карток плагінів, виправлення Unicode-трикрапки (`Working…`), локалізацію російського системного трею в `app.asar` та `backendApiVersion 26`.
- **Day-1 `Gemini Decision 2` + подвійна безкоштовна квота 20K/добу та єдиний UI без мерехтіння:** оновлює вбудований Радар CrossMem (`When2Call`), реранкінг пошуку (топ-24), Розумне `/compact` (`choice` + калібрована впевненість `confidence` + підказка пояснення `i`), мультимодальний **Media Gate**, аудит суперечностей у сні та MCP-інструмент `gemini_decide` до **`gemini-decision-2`** (`665 мс` проти `1,175 мс` на 106 картках, у `1.77x` швидше) з автоматичним резервним перемиканням на **`gemini-decision-1`** (до **20 000 безкоштовних запитів/добу на ключ**); об’єднує контролери Пам’яті проєкту (нуль мерехтіння при відкритті), відновлює вікна з трею при повторному кліку на ярлик і додає перемикачі модулів по IDE + 12-мовний пункт **`Вимк.`** (`Off`) для кожного завдання.
- **Нативна палітра тем AntiGravity, живий перемикач і нативні шорткати macOS ([PR #30](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/30) та [crossmem#10](https://github.com/WiseYaroslav28/crossmem/pull/10) від [@MrRay57](https://github.com/MrRay57)):** верхня панель, поповери, Меню CrossMem, логотип, статуси, градієнти та банер профілю тепер автоматично підлаштовуються під кольори активної світлої/темної теми AntiGravity та її акцент (`--primary`); у розділі **Кнопки та віджети** з’явився живий перемикач **«Тема середовища / Стандартна CrossMem»** на всіх 12 мовах; macOS показує нативні підказки `⌘⇧F` / `⌘Q`; а вбудований CrossMem виявляє новіші збірки macOS Codex усередині `ChatGPT.app`.
- **100% єдина 12-мовна локалізація та локальний брокер ONNX-інференсу:** прибрано всі захардкоджені двомовні фолбеки в обох репозиторіях під суворим контролем CI i18n-лінтерів (`11,196` базових ключів UI/плагінів AntiGravity + `11` ледачих офлайн-пакетів та кожен елемент керування CrossMem на 12 мовах), додано спільну FIFO-чергу ONNX у Core Daemon (`127.0.0.1:39229`, із паузою таймерів черги) і потоковий watchdog активності CLI, а Claude Code / Desktop переведено з Beta в основні середовища.
- **Єдиний онбординг за 60 секунд, Remote-SSH MCP-сайдкар і надійні інсталятори:** `install.ps1` / `install.sh` тепер запускають той самий пайплайн налаштування CrossMem (`setup`, офлайн `index`, `daemon start`, Майстер налаштування при свіжому встановленні); додавання безкоштовного ключа Gemini API одразу активує пам’ять `every_turn` і реранкінг `gemini-decision-2`; вікна Remote-SSH (`--agy-backend=ssh`, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)) зберігають офіційний `plugin://` MCP App сайдкар без обходу захисту Electron; а інсталятори Windows/macOS укріплюють `git fetch + reset --hard`, перезапуск через COM `ShellWindows` Провідника поза Job Objects, розпакування довгих шляхів `\\?\` та оновлення `curl` із підтримкою проксі ([Issues #25–#29](https://github.com/WiseYaroslav28/antigravity-features-v2/issues)).

<details>
<summary>📜 Попередні віхи розвитку</summary>

- **Сонна консолідація («Навести лад»), Контроль суперечностей та офлайн-пошук у PDF/DOCX/XLSX:** безпечне очищення пам’яті з прев’ю та **скасуванням в 1 клік**, перевірка порушень закріплених правил через `gemini-decision-2`, офлайн CPU-парсинг PDF/DOCX/XLSX/HTML/CSV, пресет **NVIDIA NIM**, **Wrapped 2026**, 12-мовний банер діагностики у верхній панелі та суворо **добровільні** двічі очищені баг-репорти з анонімними двосторонніми відповідями розробника в Налаштуваннях.
- **EmbeddingGemma 2 (Gemma 4 · 8K), BGE-M3 1024d і живе слеш-меню `/smartcompact`:** базовий CPU-семантичний пошук оновлено до `EmbeddingGemma 2` (`~180 МБ` `q4`, `768d`, `8K`) та `BGE-M3`, додано живе слеш-меню `/smartcompact` із повноконтекстною передачею `KEEP / BRIEF / SILENTLY OMIT`, пошук по картках на GPU через Ollama та розділення вікон на панелі завдань Windows 11 через `AppUserModelID` (`com.google.antigravity`).

</details>

---

## ⚡ Швидке встановлення (в 1 рядок)

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS і Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 Без терміналу (1 запит у чаті) · 🗑️ Чисте видалення в 1 клік · 🍎 Порада для macOS Keychain</summary>

**Встановлення в 1 запит просто в чаті AntiGravity:**
- **Windows:** `Встанови AntiGravity Features (Toolkit) із https://github.com/WiseYaroslav28/antigravity-features-v2, виконавши в PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Встанови AntiGravity Features (Toolkit) із https://github.com/WiseYaroslav28/antigravity-features-v2, виконавши в bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**Чисте видалення в 1 клік:** відкрийте **Меню CrossMem → Про програму → Видалити AntiGravity Features…**, або виконайте:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

**Порада для macOS Keychain ([PR #16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16) від [@MrRay57](https://github.com/MrRay57)):** створіть локальний самопідписаний кореневий сертифікат **Code Signing** із назвою **`Antigravity Local`** у «В’язці ключів» (Довіра → Підпис коду → Завжди довіряти), щоб macOS припинила повторно запитувати дозволи до папок Documents/Desktop/Downloads після оновлень AntiGravity.

</details>

> **🛟 Зник інтерфейс після офіційного оновлення AntiGravity?**  
> Ваші налаштування, закладки, API-ключі та база `~/.crossmem/memory.db` **ніколи не видаляються**. Відкрийте AntiGravity, зачекайте ~30 секунд, доки служба MCP підготує `app.asar.patched`, а потім **повністю закрийте AntiGravity із системного трею** (`⌘Q` на macOS / правий клік по іконці в треї → **Quit** на Windows) і відкрийте знову — усе відновиться автоматично.

---

## 🚦 Алгоритм першого запуску (що працює одразу vs налаштування ШІ за 60 секунд)

| Рівень | Потрібен API-ключ / ШІ? | Що працює |
| :--- | :---: | :--- |
| **З коробки (одразу)** | **Ні (`0` ключів)** | Повний 12-мовний інтерфейс AntiGravity `2.41.1`, усі **127 плагінів і 71 файл `README.md`** (`11,196` ключів + 11 ледачих офлайн-пакетів), жива **Нативна тема середовища / Стандартна CrossMem**, крос-IDE пошук за `<50 мс` (`FTS5` + Граф + CPU `EmbeddingGemma 2`), офлайн-індексація **PDF/DOCX/XLSX/Markdown**, подвійні шкали квот `5h/1w`, Рентген контексту (`%`), закладки основного чату та `/btw`, пресети ширини чату, Wrapped 2026 і Самодіагностика. |
| **ШІ-пам’ять і стиснення (налаштування за 60 с)** | **Так** *(безкоштовний Gemini API, CLI середовища або локальна Ollama)* | **Автоматична Пам’ять проєкту («Хроніка»)** із захопленням і підставленням карток між 5 IDE, **Сонна консолідація («Навести лад»)**, **Проактивний контроль суперечностей**, **Інтерактивне Розумне `/compact`** та **Точний реранкінг пошуку** за `~0.3 с` (`gemini-decision-2` + резерв `gemini-decision-1`). |

### Покроковий перший запуск
1. **Запустіть інсталятор і один раз перезапустіть AntiGravity:** інсталятор автоматично налаштує AntiGravity + CrossMem (`setup`, початковий офлайн `index`, `daemon start`), додасть верхню панель (`[🔍][📝][🔖][██%][i][EN|RU]`) і при свіжому встановленні відкриє **Майстер налаштування**.
2. **Оберіть режим у Майстрі налаштування:**
   - **Автоматична пам’ять *(Рекомендовано)*:** вставте **безкоштовний ключ Google Gemini API** (`0%` квоти AntiGravity, за 30 с відкриває автопам’ять + до `20 000 запитів/добу` безкоштовно через `gemini-decision-2` + резерв `gemini-decision-1` для реранкінгу, радара `When2Call` і контролю суперечностей), АБО оберіть знайдений **CLI за підпискою IDE** (`agy`, `codex`, `claude`, `gemini`), АБО підключіть **локальну Ollama / LM Studio** (`>= 8B`, 100% приватно).
   - **За запитом:** пам’ять завантажується лише за запитом через MCP.
   - **Лише пошук і віджети (`0` ключів):** підтримує локальний CPU-пошук, 12-мовний UI, квоти й закладки без жодних підказок щодо налаштування ШІ.

![Майстер налаштування AntiGravity Features за 60 секунд (uk)](../assets/previews/uk/wizard.webp)
*Єдиний 3-кроковий Майстер налаштування (показано в Нативній темі IDE): оберіть охоплення IDE, мову та режим роботи менш ніж за хвилину.*

3. **Налаштовуйте вигляд і віджети в будь-який момент:** відкрийте **Меню CrossMem** (кнопка `i` на верхній панелі) → **Кнопки та віджети**, щоб приховати чи показати будь-яку кнопку верхньої панелі або перемикатися наживо між **Темою середовища** (успадковує активну тему й акцент AntiGravity) та **Стандартною CrossMem** (класичний смарагдовий).

![Меню AntiGravity Features у нативній темі (uk)](../assets/previews/uk/menu.webp)
*Оновлене Меню CrossMem всередині AntiGravity (Нативна тема IDE): «Автопам’ять активна», Кнопки та віджети, Мова, Моделі та ключі, Діагностика, Оновлення, Wrapped 2026 і Майстер налаштування.*

![Налаштування кнопок і живий перемикач тем AntiGravity Features (uk)](../assets/previews/uk/widgets-theme.webp)
*Налаштування «Кнопки та віджети»: вмикання окремих елементів верхньої панелі, закладок чату й шкал квот, а також живе перемикання між Нативною темою IDE та Класичною темою CrossMem.*

---

## 🔍 1. 4-шаровий крос-IDE пошук (`Ctrl+Shift+F` / `⌘⇧F`) і локальні документи

**Навіщо це потрібно:** натисніть `Ctrl+Shift+F` (`⌘⇧F` на macOS), щоб шукати по **кожному діалогу, картці Пам’яті проєкту та локальному файлу `PDF / DOCX / XLSX / Markdown` у AntiGravity, Codex, Claude, OpenCode і Kiro за `<50 мс`** — не спалюючи ходи підписки на grep сирих логів.
- **Шар 1 (`FTS5 BM25+`) + Шар 2 (Граф зв’язків, `~3 мс`):** миттєвий пошук за ключовими словами та графом файлів/символів (`0` ключів, 100% офлайн).
- **Шар 3 (Спільні семантичні вектори через ONNX Broker):** пошук за змістом і синонімами по чатах та картках пам’яті (`EmbeddingGemma 2` `180 МБ` CPU за замовчуванням, `BGE-M3 1024d` CPU, `Ollama GPU` або `Gemini API`).
- **Шар 4 (Точний реранкінг):** перевпорядковує топ-24 результати через **безкоштовний `gemini-decision-2` (`~0.3 с`, `0` вихідних токенів, автоперемикання на `gemini-decision-1`)**, **офлайн `Ollama`** або швидкий **API LLM** (ніколи не витрачає квоти CLI `5h/1w`).

![4-шаровий крос-IDE пошук AntiGravity Features (uk)](../assets/previews/uk/search.webp)
*Крос-IDE пошук за `<50 мс`, що охоплює картки Пам’яті, повідомлення чатів із різних IDE та проіндексовані файли `PDF / DOCX / Markdown` з повними фільтрами за джерелом і спікером.*

---

## 🧠 2. Пам’ять проєкту «Хроніка», сонна консолідація та гілки чату

**Навіщо це потрібно:** нові чати забувають учорашню архітектуру, а гігантські чати ховають правила під логами інструментів. На базі вбудованого [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) **Хроніка** підтримує живі картки на **3 економних до токенів рівнях** (`Фокус` — повні L3-факти · `Фон` — 1–2 рядки · `Пізніше` — лише заголовок `~0` токенів · `Архів` — `0` токенів, автоматично оживає в ту саму мить, коли ви згадаєте стару тему).
- **Нативні проєкти та ізоляція окремих чатів:** зчитує реальні ID проєктів у всіх 5 IDE (коректно працює з проєктами з `0`, кількома та спільними папками). Чати без проєкту лишаються суворо ізольованими (`🔒 Окремий чат`), доки ви їх не прив’яжете.
- **Сонна консолідація («Навести лад») + Скасування в 1 клік:** безпечно архівує завершені плани, об’єднує дублі, стискає розлогі описи, перевіряє суперечності та застарілі дефекти й позначає відсутні `linked_files` на диску без витрати квот CLI.
- **Проактивний контроль суперечностей:** виявляє конфлікти із закріпленими правилами та повтори невдалих підходів через `gemini-decision-2` (`~98–99%` точність, автоматичний резерв `gemini-decision-1`).
- **Гілки чату та «Злити гілку»:** тестуйте ризиковані гіпотези приватно, а потім розбирайте конфлікти картка за карткою перед перенесенням у спільну пам’ять проєкту.

![Пам’ять проєкту «Хроніка» в AntiGravity Features (uk)](../assets/previews/uk/memory.webp)
*Пам’ять проєкту всередині AntiGravity: «Автопам’ять», «Що бачить ШІ», перемикач `Проєкт / Цей чат`, лічильники рівнів `Фокус / Фон / Пізніше / Архів`, фільтр за 5 IDE, закріплені правила та «Злити гілку».*

---

## ✂️ 3. Інтерактивне Розумне `/compact` і живий Рентген контексту (`<4 мс`)

**Навіщо це потрібно:** вбудоване автостиснення тишком підсумовує за зачиненими дверима й нерідко губить критичні правила.
- **Живий Рентген контексту (`<4 мс`):** компактний індикатор у верхній панелі (`42%`) + розбивка (`База / Чат / Інструменти / Медіа`), активна модель, відсоток влучань у кеш (cache hit rate) і налаштовуваний поріг попередження (`50%–95%`).
- **Інтерактивне Розумне `/compact` і слеш-меню `/smartcompact`:** введіть `/sm` або клацніть по смузі контексту, щоб витягти атомарні тези + ледачі `L0`-описи медіа, переглянути **обґрунтування рекомендації `i`** для кожної теми, обрати **`Залишити / Стисло / Прибрати`** з живим прогнозом економії (`75–89%`) і запустити чисте стиснення або безвтратний Handoff.

![Інтерактивне Розумне Compact у AntiGravity Features (uk)](../assets/previews/uk/compact.webp)
*Інтерактивне Розумне `/compact`: живий лічильник економії `84.2k → 14.2k (≈−83%)`, активна маршрутизована модель, кольорові теги тем і сортування `Залишити / Стисло / Прибрати` для кожної теми.*

---

## 🌍 4. 12 мов, нативна тема IDE, квоти `5h/1w` і щоденний UX

- **Переклад нативної IDE, 127 плагінів і 71 `README.md` на 12 мов (`0` ключів):** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`11,196` базових ключів + `11` ледачих офлайн-пакетів із `1,043` шаблонами з урахуванням множини та `1,629` блоками зі збереженням вбудованого форматування, захист Anti-Frankenstein для нових плагінів, автовизначення ОС, кеш IndexedDB `rev 9`, 100% перевірка в CI).
- **Жива Нативна тема IDE та перемикач:** автоматично адаптується до кожної світлої й темної теми AntiGravity (включно з кастомними акцентними кольорами) з перемиканням в 1 клік назад на класичний смарагдовий CrossMem, коли забажаєте.
- **Завжди видимі шкали квот моделей `5h / 1w`** (від [@BasimovIF-AI](https://github.com/BasimovIF-AI)): живі індикатори використання за `5h` і `1w` просто біля селектора моделей, які миттєво синхронізуються при перемиканні моделей.
- **Локальні закладки чату (`🔖`):** позначайте важливі запити й відповіді як в основному чаті, так і в бічних гілках `/btw` для миттєвого переходу в 1 клік.
- **Щоденний комфорт:** пресети ширини чату (`Std / 960px / 1200px / Full`), експорт у Markdown `.md` в 1 клік, мульти-IDE підсумок **Wrapped 2026**, розділення на панелі завдань Windows 11 через `AppUserModelID`, відновлення з трею, офіційний Remote-SSH `plugin://` MCP-сайдкар, а також `codesign` та `mac_updater.cjs` для macOS.

<details>
<summary>✨ Галерея: 12-мовна локалізація AntiGravity та відеоогляд на YouTube</summary>

![Багатомовна локалізація RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Багатомовна локалізація KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Дивитись відеоогляд на YouTube (12 мов)](https://img.youtube.com/vi/ZRVDhSiAtB8/maxresdefault.jpg)](https://www.youtube.com/watch?v=ZRVDhSiAtB8)

</details>

---

## 🤖 4 готові пресети рушіїв

| Пресет | Що підключаєте | Витрата квоти IDE | Що отримуєте |
| :--- | :--- | :---: | :--- |
| **1. Офлайн без ключів** *(За замовчуванням)* | Нічого | `0%` | 12-мовний UI, Нативна тема, шкали квот `5h/1w`, пошук FTS5 + Граф + CPU `EmbeddingGemma 2` за `<50 мс`, індексація PDF/DOCX/XLSX, Рентген контексту, Закладки, Wrapped 2026. |
| **2. Безкоштовна хмара (`0%` квоти IDE)** | Безкоштовний ключ(і) Google Gemini API | **`0%`** | Усе вищеперелічене + Пам’ять проєкту «Хроніка», «Навести лад», Контроль суперечностей, Розумне `/compact`, реранкінг `gemini-decision-2` за `~0.3 с` (до `20 000 запитів/добу` з резервом `gemini-decision-1`), живий SSE heartbeat і пул із кількох ключів. |
| **3. 100% приватний локальний ПК** | Локальна `Ollama` / `LM Studio` (`>= 8B`) | `0%` | Повноцінна ШІ-пам’ять, семантичні GPU-вектори (`bge-m3` / `qwen3-embedding`), офлайн-реранкінг і Розумне `/compact` — **0 байтів покидає ваш комп’ютер**. |
| **4. Комбо-тандем *(Рекомендовано)*** | Безкоштовний `Gemini Decision` + підписний CLI (`agy`/`codex`/`claude`) або API (`NVIDIA NIM` / OpenAI / Anthropic) | Мінімальна | Безкоштовний радар за `0.4 с` бере на себе фільтрацію та реранкінг; ваша найсильніша модель запускається лише на важливих архітектурних ходах через теплий мультиплексований CLI-пул. |

---

## 🖥️ Підтримка платформ та IDE (чесний статус)

| Платформа / IDE | Статус | Деталі |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **Перевірено** | Щоденне живе тестування: повний UI AntiGravity, Hot Backend Handoff, відновлення з трею, Explorer COM `exit_patcher`, шапка Codex без патчингу та віджет OpenCode. |
| **macOS** | ✅ **Перевірено** | Перевірено наживо на реальних Mac (`codesign`, `mac_updater.cjs`, нативні шорткати `⌘⇧F`/`⌘Q` і підтримка Codex у `ChatGPT.app` від [@MrRay57](https://github.com/MrRay57)). |
| **Linux** | ✅ **Протестовано в CI** | Повне встановлення, збірка та набір E2E-тестів у headless Chromium підтверджені на `ubuntu-latest` *(десктопний застосунок Codex існує лише для Win/macOS)*. |
| **Google AntiGravity 2.0** | ✅ **Основна** | Повна нативна інтеграція, 12-мовний переклад DOM/плагінів, Нативна тема IDE, закладки `/btw`, Remote-SSH `plugin://` MCP-сайдкар і Самодіагностика. |
| **Codex, Claude та OpenCode** | ✅ **Основна** | Вбудований CrossMem використовує спільну `~/.crossmem/memory.db` та ідентичний інтерфейс 1-в-1 у Codex, Claude Code/Desktop та OpenCode. |
| **Kiro IDE / CLI** | 🧪 **Beta** | Інкрементальний парсер `~/.kiro/sessions/`, MCP і хуки через вбудований CrossMem ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2) від [@Vldmrkh](https://github.com/Vldmrkh)). |

---

## 🔄 Безперервні оновлення (Hot Backend Handoff) і канали Stable / Beta

- **Hot Backend Handoff (без перезапуску):** оновлення бекенду (`index.js`) та вбудованого CrossMem передаються наживо через локальний HTTP-демон (`~0.7 с`, нуль зомбі-процесів, MCP stdio лишається підключеним).
- **Канали Stable vs Beta:** за замовчуванням усі залишаються на **Stable** (`main`). Перемкніть у **Меню CrossMem → Оновлення**, щоб завчасно тестувати пререлізи `beta`.
- **100% локально й приватно:** жодних хмарних БД, жодної телеметрії, сервери лише на localhost `127.0.0.1` з перевірками Origin/CSRF, режим read-only для бінарних `.db`/Protobuf-файлів AntiGravity та суворо добровільні двічі очищені діагностичні звіти. Див. [`SECURITY.md`](../SECURITY.md).

<details>
<summary>🗂️ Карта репозиторію</summary>

| Файл / Папка | Призначення |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Модульний збирач UI без зовнішніх залежностей (синхронізований із `version.json`), що збирає `localization_injected.js`. |
| [`locales/`](../locales/) | 10 базових словників локалізації (по `11,196` ключів у кожному) + [`locales/packs/`](../locales/packs/) (11 ледачих офлайн-пакетів із `1,043` шаблонами з урахуванням множини та `1,629` блоками для 71 README плагінів, 100% перевірка в CI). |
| [`index.js`](../index.js) | Локальний MCP-сервер, демон Hot Backend Handoff, автооновлювач Stable/Beta, Рентген контексту, Пошук та API CrossMem на `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Вбудований міст [**CrossMem**](https://github.com/WiseYaroslav28/crossmem) (нативні проєкти, злиття гілок, Хроніка, Розумне `/compact`, ONNX-брокер, єдиний Core Daemon). |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | Безпечний патчер `app.asar` із V8-валідацією, заміна при виході з трею через Explorer та оновлювач macOS із перевіркою підпису Google. |

</details>

---

## 💜 Підтримка та донати

Якщо **AntiGravity Features (Toolkit)** щодня економить вам час, поставте ⭐ **GitHub Star** або підтримайте розробку:

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 Банківські картки (Web):** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram (картки та Telegram Stars):** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 Крипто (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Автор і контриб’ютори

Створив **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — підтримка macOS, постійний `codesign` у Keychain і [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8), [#16](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/16)), жива палітра нативної теми AntiGravity та шорткати macOS ([PR #30](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/30)), виявлення Codex у macOS `ChatGPT.app` ([crossmem#10](https://github.com/WiseYaroslav28/crossmem/pull/10)), іскра ідеї для Wrapped 2026 та фікс кешу CDN.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — завжди видимий **індикатор квот моделей `5h / 1w`** через `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) і фікс навантаження CPU без WMI у `exit_patcher.cjs` для Windows ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).
- **[@Vldmrkh](https://github.com/Vldmrkh)** — виправлення хука `Stop` у CrossMem для Claude Code ([crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)), інкрементальний парсер **Kiro IDE** ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)) та семантичний пошук карток / Ollama GPU Радар ([crossmem#8](https://github.com/WiseYaroslav28/crossmem/issues/8)).
- **Діагностика та ідеї спільноти:** **[@DiMaSta16](https://github.com/DiMaSta16)** (аналіз `remoteWindowSecurity.js` для Remote-SSH, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)), **[@Soodoqie](https://github.com/Soodoqie)** (маршрутизація локального `OpenAI / Ollama` під окремі завдання, [Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)), **[@kuko21061-prog](https://github.com/kuko21061-prog)** (кодування CP1251 для контекстного меню Windows, [Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)) та **Nilesh Sharma** (бюджет читання реплік `maxChars`).

Поширюється за ліцензією [MIT License](../LICENSE).
