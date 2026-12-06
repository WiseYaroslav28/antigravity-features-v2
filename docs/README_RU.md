# 🚀 AntiGravity Features (Toolkit) v3.10 — Русификатор, 4-слойный поиск, память агентов, BYOK AI и Wrapped 2026 для Google AntiGravity 2.0

![AntiGravity Features (Toolkit) v3.8](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v3.11.0-blue.svg)](../version.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Languages](https://img.shields.io/badge/языков-12%20(авто%20ОС)-8b5cf6.svg)](#3-12-языков-с-автоопределением-языка-ос)
[![Donate Tribute](https://img.shields.io/badge/💜_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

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
> **4-слойный гибридный поиск по всем чатам и память для AI-агентов** (`Ctrl+Shift+F` + SQLite `FTS5 BM25+` + Граф связей чатов + опциональные офлайн AI-векторы ONNX + опциональный `gemini-decision-1` Rerank + авто-скиллы MCP), **BYOK Gemini Decisions (`gemini-decision-1` — до 10 000 бесплатных проверок/сут без траты квоты AntiGravity)**, **100% ручной русский перевод + ещё 10 языков мира (9 270+ терминов)**, **локальный Context X-Ray**, **ширина чата**, **закладки сообщений**, **экспорт в Markdown** и **компактное 4-вкладочное меню `(i)` (`Чат · Поиск · AI · Инфо`)**.

---

## 🎬 Полный обзор v3.9 (озвучено и с субтитрами на 12 языках)

[![Смотреть демо AntiGravity Features Toolkit на YouTube (12 языков)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

*Нажмите, чтобы посмотреть на YouTube — доступны нативная озвучка и субтитры на всех 12 языках.*

---
## 🖼️ Скриншоты интерфейса

### Панель Toolkit, локальный монитор контекста и меню 12 языков
![Панель AntiGravity Features (Toolkit)](../assets/preview-toolkit.png)

### Живая локализация интерфейса (`RU`, `简体中文`, `日本語`, `Español`)
![Мультиязычная локализация RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

<details>
<summary>🌍 Ещё языки (<code>한국어</code>, <code>Deutsch</code>, <code>Français</code>, <code>Português (BR)</code>, <code>繁體中文</code>, <code>Українська</code>, <code>Türkçe</code>)</summary>

![Мультиязычная локализация KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

</details>

---

## ✨ Возможности `v3.10.0`

### 0. 🎄 AntiGravity Wrapped 2026 — 100% локальные итоги года (`1080×1920 PNG`)
Нажмите **✨ Итоги 2026 (Wrapped)** во вкладке **`(i) → Инфо`** (открывает `http://127.0.0.1:39228/wrapped` в браузере; **0 нагрузки на IDE** — [`wrapped_stats.js`](../wrapped_stats.js) подгружается лениво только по клику):
- **13 интерактивных вертикальных слайдов** в духе Spotify Wrapped на **всех 12 языках**: часы работы и квиз-угадайка, самый первый промпт года, heatmap-календарь на 12 месяцев и лучший стрик, 24-часовые биоритмы и **город-близнец на планете**, свайпаемая **колода топ-5 проектов**, **модель года**, объём токенов + **процент попадания в кэш** + пережитые автосжатия, **чек окупаемости по API**, арсенал инструментов и субагенты, главные языки и файлы из графа памяти, ироничный **«Возраст по промптам»** и архетип разработчика.
- **Privacy-режим и экспорт `1080×1920 PNG` для сторис** в **4 цветовых темах** (*Prism Dark, Acid Lime, Solar Sunset, Ultraviolet*) — по умолчанию скрывает названия проектов и тексты промптов для безопасной публикации в Telegram / X / Reddit / Threads.
- **Быстро и приватно:** данные никогда не покидают ваш ПК, строки похожие на API-ключи автоматически маскируются, а инкрементальный кэш `backups/wrapped-cache-v1.json` делает повторное открытие почти мгновенным (~150 мс).

---

### 1. 🔍 4-слойный гибридный поиск по чатам и память агентов (`Ctrl+Shift+F` / `⌘⇧F` + MCP)
Мгновенно находите любые прошлые обсуждения среди **тысяч диалогов AntiGravity** — а сами AI-агенты автоматически вспоминают прошлые решения через MCP вместо медленного грепа логов:
- **Слой 1 — Умный SQLite `FTS5 BM25+` (всегда активен, ~15–55 мс):** учитывает русские и английские падежи/окончания, убирает стоп-слова, умеет мягкий `AND → OR`, бустит свежие чаты и текущий проект, ищет даже в начале гигантских чатов (>32 МБ).
- **Слой 2 — Локальный Граф связей чатов ([`memory_graph.js`](../memory_graph.js)):** строится за **~0.5 сек** на 2 000+ чатов (поиск за ~3 мс, БД ~1.2 МБ) — связывает диалоги по общим файлам кода, техническим символам, ссылкам `conversation://` и соседним сессиям. Показывает блок *«Связанные с этим чатом»* в `Ctrl+Shift+F` и доступен агентам через MCP `get_related_conversations`.
- **Слой 3 — Опциональный офлайн AI-поиск по смыслу ([`memory_vectors.js`](../memory_vectors.js)):** **0 МБ в базовой установке** (докачивается в изолированную папку `backups/vector-runtime/` только по клику пользователя, удаляется в 1 клик). На выбор 2 публичные ONNX-модели без токенов: **Быстрая (`multilingual-e5-small`, ~130 МБ)** и **Точная (`EmbeddingGemma 300M`, ~210 МБ)** — ищут по синонимам и кросс-языку `RU↔EN` через гибридное слияние **RRF**.
- **Слой 4 — Опциональный точный Rerank (`gemini-decision-1`):** перепроверяет топ-12 кандидатов одним запросом (`1` запрос за поиск) и поднимает самый точный чат на 1-е место.
- **Авто-скилл для агентов ([`antigravity-memory`](../skills/antigravity-memory/SKILL.md)):** автоматически синхронизируется в `~/.gemini/config/skills/` и учит всех агентов AntiGravity пользоваться `search_conversations`, `get_related_conversations` и `read_conversation_turns`.

---

### 2. ⚡ BYOK Gemini Decisions (`gemini-decision-1` — до 10 000 проверок/сут бесплатно)
Вставьте бесплатный ключ Google AI Studio во вкладке **AI** меню `(i)` ([`byok_decisions.js`](../byok_decisions.js)):
- **До 1 000 параллельных вопросов за 1 запрос (`1 RPD`, `0` выходных токенов):** `noul` (вероятность Да/Нет `0.01..0.99`), `choice` (выбор из 2–255 классов), `score` (оценка по рубрике 2–255 уровней) по контексту до **256K токенов** (текст, логи, диффы кода, локальные скриншоты PNG/JPG/WebP, PDF, аудио/видео).
- **MCP-инструменты и авто-скилл ([`antigravity-decisions`](../skills/antigravity-decisions/SKILL.md)):** агенты получают `gemini_decide` и `gemini_decision_status`, экономя основную квоту AntiGravity на рутинных проверках, классификации и визуальном QA.
- **Счётчик квот и пул ключей:** отдельный учёт RPD с точным сбросом в **00:00 по Тихоокеанскому времени США (PT)**, 60-секундные окна `RPM`/`TPM`, настраиваемый дневной потолок (`5k / 9.5k / 25k / 100k`) и поддержка 2+ ключей в режимах **Резерв (Failover)** или **По очереди (Round-robin)** с авто-кулдауном при `429`.
- **Локальная безопасность:** ключи хранятся только на вашем ПК в `backups/byok-secrets.json` (`0600`), не пишутся в `localStorage`/cookies и никогда не отдаются в открытом виде ни в UI, ни агентам.
- **Не только для поиска — готовые промпты в 1 клик прямо во вкладке `(i) → AI`:** любой агент в любом чате понимает обычные просьбы:
  - *«Почитай скилл `antigravity-decisions`, проверь квоту через `gemini_decision_status` и предложи, какие рутинные проверки в этом проекте перевести на `gemini_decide`».*
  - *«Прогони мой текущий `git diff` через `gemini_decide` одним запросом: утечка ключей, SQL-инъекции, забытые логи, ломающие изменения API и оценка от 1 до 5».*
  - *«Проверь `screen.png` прямо с диска через `gemini_decide` (без base64): наложение текста, контраст и видимость главной кнопки CTA».*
  - *«Отдай `contract.pdf` в `gemini_decide` одним запросом по чеклисту: автопродление, штрафы, передача прав, скрытые платежи, риск от 1 до 5».*

---

### 3. 🌍 12 языков с автоопределением языка ОС
На первом запуске инструмент сам определяет язык вашей операционной системы и подставляет его автоматически:
- **Русский (`RU`)** — флагманский 100% ручной перевод всего интерфейса, настроек, 116 плагинов Marketplace, встроенных навыков (`Skills`), меню `/` (имена слэш-команд `/plan`, `/goal`, `/compact` защищены от искажения), статусов шагов агента и системных меню Electron.
- **Ещё 10 мировых языков с ленивой загрузкой (`9 270+` терминов в каждом):** `简体中文`, `繁體中文`, `Español`, `Português (BR)`, `日本語`, `한국어`, `Deutsch`, `Français`, `Українська`, `Türkçe` + оригинал `English`.
- **Переключатель в шапке:** `[ EN | RU ▾ ]` — переключение в 1 клик + список всех 12 языков по стрелке `▾`.

---

### 4. 🧠 Локальный монитор контекстного окна (Context X-Ray, без лагов)
Читает локальный `transcript.jsonl` прямо с диска за **< 4 мс** без запросов к серверам:
- Миниатюрная шкала в топбаре (`[ ▓▓▓░░ 42% ]`) с цветовыми стадиями и подробным разбором **Context X-Ray** (`База / Чат / Инструменты / Медиа`, токены, % кэша, кнопка `/compact`).
- Настраиваемое авто-предупреждение (`50%` – `95%`), когда мини-шкала скрыта.

---

### 5. 📐 Компактное 4-вкладочное меню `(i)` и удобство чата
Все настройки аккуратно разложены по **4 компактным вкладкам (`Чат · Поиск · AI · Инфо`)** (~450 px высоты — влезает на 13" ноутбуки без прокрутки):
- **Ширина колонки чата:** `Станд.` | `960px` | `1200px` | `Макс (94%)`.
- **Закладки сообщений в чате:** флажок с подписью на любом сообщении + быстрый переход из кнопки в шапке.
- **Экспорт диалога в Markdown (`.md`) в 1 клик.**
- **Системные фиксы:** расширенное меню выбора моделей, сохранение позиции на 2-м мониторе, клик по трею Windows и безопасное автообновление на macOS (`mac_updater.cjs` с проверкой подписи Google LLC).

---

### 6. 🛡️ Безопасность и чистота
- **100% локальный инструмент:** никаких прокси, перехвата трафика, доступа к Google-аккаунтам и нулевая телеметрия.
- **Автообновление без CDP:** работает через `127.0.0.1:39228` с проверкой синтаксиса V8 (`node --check`).

---

## ⚡ Быстрая установка (Windows, macOS и Linux)

### Способ 1 — В одну строку в терминале (работает даже без Git)

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

**macOS и Linux (автоопределение `app.asar`, автоподпись `codesign` на macOS и `sudo` на Linux):**
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

### Способ 2 — Попросить саму AntiGravity установить всё за вас
Отправьте в чат AntiGravity:
- **Windows:**
  > `Установи AntiGravity Features (Toolkit) из https://github.com/WiseYaroslav28/antigravity-features-v2 — выполни в PowerShell команду: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:**
  > `Установи AntiGravity Features (Toolkit) из https://github.com/WiseYaroslav28/antigravity-features-v2 — выполни в bash команду: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

### 🗑️ Чистое удаление
Нажмите на иконку **`i`** сверху → вкладка **Инфо** → **Удалить AntiGravity Features…**, или выполните команду:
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

Автор проекта: **Ярослав ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Хабр (RU)](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru (RU)](https://vc.ru/id6168328) · [Dev.to (EN)](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode (8 яз.)](https://wiseyaroslav.hashnode.dev) · [Qiita (JA)](https://qiita.com/WiseYaroslav28) · [Velog (KO)](https://velog.io/@wiseyaroslav28/posts) · [TabNews (PT-BR)](https://www.tabnews.com.br/Yaroslav)

Благодарность подписчику **Арсению ([@MrRay57](https://github.com/MrRay57))** за кроссплатформенную поддержку **macOS**, автоматическую переподпись `codesign`, адаптивный дизайн шапки, безопасный апдейтер [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)), улучшение скрытия баннера Upgrade ([PR #8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), **идею AntiGravity Wrapped 2026** (`v3.10.0`) и помощь в поимке гонки CDN-кэша (`v3.10.1`).

> 💡 **Есть идея новой функции?** Откройте [GitHub Issue](https://github.com/WiseYaroslav28/antigravity-features-v2/issues) или напишите комментарий на [YouTube](https://www.youtube.com/@Yaroslav_Wise) — лучшие предложения подписчиков попадают в релизы с упоминанием автора!

Лицензия: [MIT License](../LICENSE).
