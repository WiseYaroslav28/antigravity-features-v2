# 🚀 AntiGravity Features (Toolkit) v3.0 — Мультиязычная локализация и инструменты для Google AntiGravity 2.0

![AntiGravity Features (Toolkit) v3.0](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v3.3.0-blue.svg)](../version.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Languages](https://img.shields.io/badge/языков-12%20(авто%20ОС)-8b5cf6.svg)](#1-12-языков-с-автоопределением-языка-ос)
[![Donate Tribute](https://img.shields.io/badge/💜_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=3LvMOjH44-U)

<p align="center">
  <strong>🌐 Языки документации:</strong><br/>
  <a href="../README.md">English</a> ·
  <strong>Русский</strong> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_TR.md">Türkçe</a>
</p>

> **Чистый, лёгкий и 100% локальный набор улучшений для Google AntiGravity 2.0 (Windows, macOS и Linux):**  
> **100% ручной русский перевод (русификатор)** + ещё **10 популярных языков мира (по 7 077 терминов в каждом)** с автоопределением языка ОС, **локальный монитор контекстного окна чата** (мини-шкала + авто-предупреждение у заданного порога), **управление шириной чата**, **закладки сообщений в чате**, **экспорт диалога в Markdown**, **сохранение 2-го монитора / фиксы трея** и **живое автообновление с GitHub без CDP**.

---

## 🎬 Демо за 1 минуту (озвучено на 12 языках)

[![Смотреть демо AntiGravity Features Toolkit на YouTube (12 языков)](https://img.youtube.com/vi/3LvMOjH44-U/maxresdefault.jpg)](https://www.youtube.com/watch?v=3LvMOjH44-U)

*Нажмите, чтобы посмотреть на YouTube — доступны нативная озвучка и субтитры на всех 12 языках.*

---
## 🖼️ Скриншоты интерфейса

### Панель Toolkit, локальный монитор контекста и меню 12 языков
![Панель AntiGravity Features (Toolkit) v3.0](../assets/preview-toolkit.png)

### Живая локализация интерфейса (`RU`, `简体中文`, `日本語`, `Español`)
![Мультиязычная локализация RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

<details>
<summary>🌍 Ещё языки (<code>한국어</code>, <code>Deutsch</code>, <code>Français</code>, <code>Português (BR)</code>, <code>繁體中文</code>, <code>Українська</code>, <code>Türkçe</code>)</summary>

![Мультиязычная локализация KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

</details>

---

## ✨ Возможности `v3.3.0`

### 1. 🌍 12 языков с автоопределением языка ОС
На первом запуске инструмент сам определяет язык вашей операционной системы и подставляет его автоматически (если вы ещё не выбирали язык вручную):
- **Русский (`RU`)** — флагманский 100% ручной перевод всего интерфейса, всех настроек, 116 плагинов Marketplace, встроенных навыков (`Skills`), меню `/`, статусов шагов агента и системных меню Electron.
- **Ещё 10 мировых языков с ленивой загрузкой (`7 077` терминов UI и плагинов в каждом):** `简体中文` (упрощённый китайский), `繁體中文` (традиционный китайский), `Español`, `Português (BR)`, `日本語`, `한국어`, `Deutsch`, `Français`, `Українська`, `Türkçe` + оригинал `English`.
- **Никакого раздувания памяти:** внешние словари подгружаются по требованию и кэшируются локально в `IndexedDB` — в памяти всегда находится только 1 активный язык.
- **Удобный переключатель в шапке:** `[ EN | RU ▾ ]` — мгновенное переключение между английским и вашим языком в 1 клик + выпадающий список всех 12 языков по стрелке `▾`.

### 2. 🧠 Локальный монитор контекстного окна чата (без лагов сервера)
В самом AntiGravity нигде не показывается, насколько заполнена «память» текущего диалога до внезапного авто-сжатия истории (`compaction`).
Наш монитор читает локальный `transcript.jsonl` прямо с диска за **< 4 мс** (без запросов к серверам Google):
- **Полностью отключаемый** в панели `Инструменты`.
- **Миниатюрная шкала прямо перед переключателем языка** (`[ ▓▓▓░░ 42% ]`) — включается и отключается отдельной галочкой, при смене чата плавно показывает загрузку (а не устаревшие данные предыдущего чата), а по клику открывает детальную карточку прямо под индикатором (`использовано / лимит`, модель, % кэша, кнопка копирования `/compact`).
- **Настраиваемое авто-предупреждение (`50%` – `95%`)** — если мини-шкала скрыта, спокойно выпадает строго под верхней панелью, когда активный чат подходит к выбранному вами порогу.

### 3. 📐 Удобство и вёрстка чата (то, чего нет в штатном «Внешнем виде»)
- **Ширина колонки чата:** `Станд.` | `960px` | `1200px` | `Макс (94%)` — идеально для широких мониторов.
- **Закладки сообщений в чате:** наведите на любой ваш запрос или ответ ИИ и нажмите флажок справа — закладка сохраняется сразу с возможностью добавить подпись к теме, а все закладки доступны в 1 клик из кнопки в шапке (можно выключить в настройках Toolkit).
- **Экспорт диалога в Markdown (`.md`) в 1 клик:** сохраняет весь разговор (включая верхние прокрученные сообщения) в чистый `.md`-файл.
- **Системные фиксы AntiGravity:** расширенное меню выбора моделей (убрана обрезка `Gemi...`), сохранение позиции окна на 2-м мониторе, восстановление окна кликом по трею Windows и безопасное автообновление на macOS (`mac_updater.cjs` с проверкой подписи Google LLC).

### 4. 🛡️ Безопасность и чистота
- **100% локальный UI/UX-инструмент:** никаких прокси, никакого перехвата трафика, никакого доступа к Google-аккаунтам и токенам, нулевая телеметрия.
- **Автообновление без CDP:** работает через локальный HTTP-сервер (`127.0.0.1:39228`) и проверяет синтаксис каждого файла компилятором V8 (`node --check`).

---

## ⚡ Быстрая установка (Windows, macOS и Linux)

### Способ 1 — В одну строку в терминале (работает даже без Git)

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

**macOS (Terminal — Apple Silicon и Intel, с автоподписью `codesign`):**
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

### Способ 2 — Попросить саму AntiGravity установить всё за вас
Отправьте в чат AntiGravity:
- **Windows:**
  > `Установи AntiGravity Features (Toolkit) из https://github.com/WiseYaroslav28/antigravity-features-v2 — выполни в PowerShell команду: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS:**
  > `Установи AntiGravity Features (Toolkit) для macOS из https://github.com/WiseYaroslav28/antigravity-features-v2 — выполни в bash команду: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

### 🗑️ Чистое удаление
Нажмите на иконку **`i`** сверху → вкладка **Обновления** → **Удалить AntiGravity Features…**, или выполните команду:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS & Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

---

## 💜 Поддержать проект

Если проект экономит вам время каждый день, вы можете поддержать его развитие из любой точки мира:

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Карты_РФ_и_Мира-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Карты_и_Stars-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Банковские карты (РФ, СНГ и мир):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (карты и Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Криптовалюта (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Автор и участники

Автор проекта: **Ярослав ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Хабр](https://habr.com/ru/articles/1104106/) · [VC.ru](https://vc.ru/id6168328/3229744-rusifikator-google-antigravity-2-0-avtoobnovleniem-cherez-mcp)

Благодарность **[@MrRay57](https://github.com/MrRay57)** за кроссплатформенную поддержку **macOS**, автоматическую переподпись `codesign`, адаптивный дизайн шапки и безопасный апдейтер [`mac_updater.cjs`](../mac_updater.cjs).

Лицензия: [MIT License](../LICENSE).
