# 🚀 AntiGravity Features (Toolkit) — Багатомовний набір та UX-інструменти для Google AntiGravity 2.0

![AntiGravity Features (Toolkit) v3.0](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v3.9.1-blue.svg)](../version.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Target](https://img.shields.io/badge/Google%20AntiGravity-2.0%2B-orange.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#1--12-мов-з-автовизначенням-ос-та-відкладеним-завантаженням)
[![Zero CDP](https://img.shields.io/badge/Hot--Reload-Zero%20CDP%20Required-10b981.svg)](../index.js)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 Мови README:</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_FR.md">Français</a> ·
  <strong>Українська</strong> ·
  <a href="README_TR.md">Türkçe</a>
</p>

> **Чистий, легкий і на 100% локальний UI/UX-інструментарій для Google AntiGravity 2.0 (Windows і macOS):**
> **12 мов інтерфейсу з автоматичним визначенням мови ОС (9 270+ термінів у локалі)**, **локальний монітор контекстного вікна чату в реальному часі** (мініатюрний індикатор прогресу у верхній панелі + налаштовуване автосповіщення про поріг перед стисненням), **керування шириною чату**, **закладки повідомлень у чаті**, **експорт чату в Markdown в 1 клік**, **виправлення для роботи з кількома моніторами й треєм** та **живі автооновлення без CDP (Zero-CDP)**.

---

## 🎬 Повний огляд v3.9 (озвучено й із субтитрами 12 мовами)

[![Дивитись демо AntiGravity Features Toolkit на YouTube (12 мов)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

*Натисніть, щоб переглянути на YouTube — доступні нативна озвучка та субтитри всіма 12 мовами.*

---
## 🖼️ Живий попередній перегляд інтерфейсу

### Панель керування Toolkit, локальний монітор контексту та меню з 12 мовами
![AntiGravity Features (Toolkit) v3.0 Controls](../assets/preview-toolkit.png)

### Жива багатомовна локалізація (`RU`, `简体中文`, `日本語`, `Español`)
![Multi-Language Localization RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

<details>
<summary>🌍 Переглянути інші мови (<code>한국어</code>, <code>Deutsch</code>, <code>Français</code>, <code>Português (BR)</code>, <code>繁體中文</code>, <code>Українська</code>, <code>Türkçe</code>)</summary>

![Multi-Language Localization KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

</details>

---

## ✨ Що нового у `v3.3.0`

### 1. 🌍 12 мов з автовизначенням ОС та відкладеним завантаженням
Google AntiGravity 2.0 постачається лише англійською мовою. **AntiGravity Features (Toolkit)** автоматично визначає мову вашої ОС під час першого запуску (`navigator.languages` / `Intl`) — без жодних ручних налаштувань:
- **Японська ОС** → одразу відкривається японською (`[ EN | JA ▾ ]`)
- **Російська ОС** → одразу відкривається флагманською, на 100% вивіреною російською (`[ EN | RU ▾ ]`)
- **Англійська ОС** → залишається в оригінальній англійській (`[ 🌐 EN ▾ ]`) з усіма активними UX-функціями Toolkit, без нав'язування перекладу
- **Миттєве перемикання без зайвого навантаження:** неангломовні мовні пакети (по `9,270+` термінів інтерфейсу та плагінів у кожному) завантажуються відкладено за вимогою й кешуються в `IndexedDB` — у пам'яті залишається лише **одна** активна мова.

| Код | Мова | README | Покриття |
| :--- | :--- | :--- | :--- |
| `en` | **English** | [README.md](../README.md) | Оригінальна мова + повний інтерфейс Toolkit |
| `ru` | **Русский** | [docs/README_RU.md](README_RU.md) | Флагманський інтерфейс, на 100% вивірений вручну + 116 плагінів Marketplace + рушій динамічних кроків |
| `zh-CN` | **简体中文** | [docs/README_ZH_CN.md](README_ZH_CN.md) | Повний словник інтерфейсу й плагінів (9 270+ термінів) + динамічні шаблони + інтерфейс Toolkit |
| `zh-TW` | **繁體中文** | [docs/README_ZH_TW.md](README_ZH_TW.md) | Повний словник інтерфейсу й плагінів (9 270+ термінів) + динамічні шаблони + інтерфейс Toolkit |
| `es` | **Español** | [docs/README_ES.md](README_ES.md) | Повний словник інтерфейсу й плагінів (9 270+ термінів) + динамічні шаблони + інтерфейс Toolkit |
| `pt-BR` | **Português (BR)** | [docs/README_PT_BR.md](README_PT_BR.md) | Повний словник інтерфейсу й плагінів (9 270+ термінів) + динамічні шаблони + інтерфейс Toolkit |
| `ja` | **日本語** | [docs/README_JA.md](README_JA.md) | Повний словник інтерфейсу й плагінів (9 270+ термінів) + динамічні шаблони + інтерфейс Toolkit |
| `ko` | **한국어** | [docs/README_KO.md](README_KO.md) | Повний словник інтерфейсу й плагінів (9 270+ термінів) + динамічні шаблони + інтерфейс Toolkit |
| `de` | **Deutsch** | [docs/README_DE.md](README_DE.md) | Повний словник інтерфейсу й плагінів (9 270+ термінів) + динамічні шаблони + інтерфейс Toolkit |
| `fr` | **Français** | [docs/README_FR.md](README_FR.md) | Повний словник інтерфейсу й плагінів (9 270+ термінів) + динамічні шаблони + інтерфейс Toolkit |
| `uk` | **Українська** | [docs/README_UK.md](README_UK.md) | Повний словник інтерфейсу й плагінів (9 270+ термінів) + динамічні шаблони + інтерфейс Toolkit |
| `tr` | **Türkçe** | [docs/README_TR.md](README_TR.md) | Повний словник інтерфейсу й плагінів (9 270+ термінів) + динамічні шаблони + інтерфейс Toolkit |

---

### 2. 🧠 Локальний монітор контекстного вікна (без затримок, повністю налаштовуваний)
Раптове автостиснення посеред завдання більше не застане вас зненацька. Монітор зчитує кінець локального файлу `transcript.jsonl` активної розмови з диска за **< 4 мс** (жодних запитів до сервера, нуль затримок):
- **Можна вмикати й вимикати** будь-коли в панелі Toolkit.
- **Вбудований мінііндикатор прогресу** (опціональний прапорець): акуратно розташований перед перемикачем мов у верхній панелі (`[ ▓▓▓░░ 42% ]`), із плавною анімацією під час перемикання чатів, кольоровими станами (смарагдовий → бурштиновий → кораловий) та деталізацією по кліку безпосередньо під панеллю (точна кількість токенів `використано / ліміт`, активна модель, частка влучань у кеш, токени останньої відповіді, копіювання `/compact` в 1 клік).
- **Налаштовуване автосповіщення про поріг** (`50%` – `95%`, за замовчуванням `80%`): коли мінііндикатор приховано, сповіщення автоматично й ненав'язливо з'являється під верхньою панеллю один раз за цикл заповнення, щойно активний чат наближається до вибраного порогу.

---

### 3. 📐 Інструменти макета чату та продуктивності (чого немає у стандартних налаштуваннях вигляду)
AntiGravity вже має вбудовані кольорові теми та налаштування розміру шрифту — тому **Toolkit** не дублює їх, а додає лише те, чого справді бракує:
- **Ширина колонки чату:** перемикайтеся між `Std`, `960px`, `1200px` і `Full (94%)` для ультрашироких моніторів.
- **Закладки повідомлень у чаті:** наведіть на будь-який ваш запит або відповідь ШІ й натисніть прапорець праворуч — закладка зберігається одразу з можливістю додати власний підпис, а всі закладки доступні в 1 клік із кнопки у верхній панелі (вимикається в Toolkit).
- **Експорт чату в Markdown (`.md`) в 1 клік:** чисто експортує всю активну розмову з диска (разом із прокрученими повідомленнями) у структурований файл Markdown.
- **Виправлення інтерфейсу та ОС:** розширена панель вибору моделі (запобігає обрізанню назв моделей і бейджів), збереження геометрії вікна на кількох моніторах, відновлення вікна лівим кліком по іконці в системному треї Windows, а також безпечна підтримка `codesign` і `mac_updater.cjs` для macOS.

---

### 4. 🛡️ Чисто, безпечно та на 100% локально
- **Жодних проксі, перехоплення мережевого трафіку, маніпуляцій з OAuth чи акаунтами та нуль телеметрії.**
- **Порт CDP не потрібен:** гаряче перезавантаження працює через `127.0.0.1:39228` і перед застосуванням перевіряє кожен оновлений файл через синтаксичну перевірку V8 (`node --check`).
- **Чисте видалення в 1 клік** безпосередньо з панелі Toolkit у верхній панелі (або однією командою в терміналі) з відновленням оригінального `app.asar`.

---

## ⚡ Встановлення в 1 рядок (Windows і macOS)

### Варіант 1 — Термінал (працює навіть без Git)

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

**macOS (Apple Silicon та Intel — включно з автоматичним перепідписом `codesign`):**
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

### Варіант 2 — Попросіть сам AntiGravity (промпт для автовстановлення)
Вставте це в будь-який чат AntiGravity:
- **Windows:**
  > `Встанови AntiGravity Features (Toolkit) з https://github.com/WiseYaroslav28/antigravity-features-v2, виконавши в PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS:**
  > `Встанови AntiGravity Features (Toolkit) для macOS з https://github.com/WiseYaroslav28/antigravity-features-v2, виконавши в bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

### 🗑️ Чисте видалення
Відкрийте панель Toolkit **`i`** → вкладка **Updates** → **Uninstall toolkit…**, або виконайте:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS & Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

---

## 🗂️ Архітектура

| Файл / Папка | Призначення |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Модульний вихідний код (`i18n-core.js`, `helpers.js`, `dict-ui.js`, `dict-plugins.js`, `step-engine.js`, `regex-rules.js`, `dom-engine.js`, `toolkit-features.js`, `topbar-ui.js`, `terminal-boot.js`), який збирається без зовнішніх залежностей (`npm run build`). |
| [`locales/`](../locales/) | JSON-словники з відкладеним завантаженням (по 9 270+ термінів у кожному) для `zh-CN`, `zh-TW`, `es`, `pt-BR`, `ja`, `ko`, `de`, `fr`, `uk`, `tr` (локально кешуються в IndexedDB). |
| [`index.js`](../index.js) | Локальний MCP-сервер, автооновлення з GitHub, гаряче перезавантаження через HTTP (`/localization.js`), сервер локалей за запитом (`/locales/:lang.json`), локальний монітор контексту (`/context-usage`) та експортер у Markdown (`/export-chat`) на `127.0.0.1:39228`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) & [`exit_patcher.cjs`](../exit_patcher.cjs) | Безпечний патчер `app.asar` із синтаксичною перевіркою V8 та тихою заміною оновлень у фоні. |
| [`mac_updater.cjs`](../mac_updater.cjs) | Безпечний оновлювач AntiGravity для macOS із перевіркою SHA-512 + підпису Google LLC `EQHXZ8M8AV` та атомарним відкатом. |
| [`backup_manager.js`](../backup_manager.js) | Збереження позиції та геометрії вікна для конфігурацій із кількома моніторами. |

---

## 💜 Підтримка та донати

Якщо **AntiGravity Features (Toolkit)** щодня заощаджує ваш час, ви можете підтримати розвиток проєкту з будь-якої точки світу:

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Банківські картки (Веб):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (картки та Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Крипто (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨💻 Автор і контриб'ютори

Створив **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Hashnode (UK · 8 мов)](https://wiseyaroslav.hashnode.dev) · [Dev.to (EN)](https://dev.to/yaroslav_wise_48c47c08c84) · [Habr (RU)](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru (RU)](https://vc.ru/id6168328) · [Qiita (JA)](https://qiita.com/WiseYaroslav28) · [Velog (KO)](https://velog.io/@wiseyaroslav28/posts) · [TabNews (PT-BR)](https://www.tabnews.com.br/Yaroslav)

Особлива подяка **[@MrRay57](https://github.com/MrRay57)** за адаптацію під macOS, перепідпис `codesign`, адаптивне оформлення верхньої панелі та [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)).

Ліцензовано за [MIT License](../LICENSE).
