# 🚀 AntiGravity Features (Toolkit) v5.0.1 — Google AntiGravity 2.0 için Çoklu Dil, Bellek ve Yapay Zeka Paketi

![AntiGravity Features (Toolkit) v5.0.1](../assets/hero-banner-v3.jpg)

[![Sürüm](https://img.shields.io/badge/version-v5.0.1-blue.svg)](../version.json)
[![Lisans: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Hedef](https://img.shields.io/badge/Google%20AntiGravity-2.0%2B-orange.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Diller](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#1--12-dil-os-otomatik-algılama-ve-lazy-loading)
[![Zero CDP](https://img.shields.io/badge/Hot--Reload-Zero%20CDP%20Required-10b981.svg)](../index.js)
[![Tribute ile Destekle](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)

<p align="center">
  <strong>🌐 README Dilleri:</strong><br/>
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
  <a href="README_UK.md">Українська</a> ·
  <strong>Türkçe</strong>
</p>

> **Google AntiGravity 2.0 (Windows, macOS ve Linux) için sade, hafif ve %100 yerel modüler arayüz, IDE'ler arası bellek ve yapay zeka araç seti:**
> **Modüler mimari + dahili [CrossMem v1.0.1](https://github.com/WiseYaroslav28/crossmem)** (**Tüm Proje / Bu Sohbet** modları ve Codex/Claude kaynaklarıyla **Proje Belleği / Günlük** + medya tanımalı **Akıllı `/compact`**), **4 katmanlı hibrit sohbet araması** (`Ctrl+Shift+F`), **3 standartlı birleşik Model Merkezi** (`RPD|RPM` destekli Google Gemini, OpenAI uyumlu / Ollama / NVIDIA NIM, Anthropic Claude), **çift `5h/1w` kota çubuğu** ([@BasimovIF-AI](https://github.com/BasimovIF-AI) katkısıyla), **işletim sistemi dilini otomatik algılayan 12 arayüz dili (dil başına 9.270+ terim)**, **Wrapped 2026**, yerel **`/guide` rehberi**, **Context X-Ray**, **yer imleri**, **tek tıkla Markdown dışa aktarım** ve **CDP gerektirmeyen canlı otomatik güncellemeler**.

---

## 🎬 v3.9 Tam Özellik Turu (12 Dilde Seslendirme ve Altyazı)

[![YouTube üzerinde AntiGravity Features Toolkit demosunu izle (12 dil)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

*YouTube üzerinden izlemek için tıklayın — 12 dilin tamamında yerel seslendirme ve altyazı mevcuttur.*

---
## 🖼️ Canlı Arayüz Önizlemeleri

### Toolkit Kontrolleri, Yerel Bağlam İzleyicisi ve 12 Dilli Menü
![AntiGravity Features (Toolkit) Kontrolleri](../assets/preview-toolkit.png)

### Canlı Çoklu Dil Yerelleştirmesi (`RU`, `简体中文`, `日本語`, `Español`)
![Çoklu Dil Yerelleştirmesi RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

<details>
<summary>🌍 Diğer dilleri görüntüle (<code>한국어</code>, <code>Deutsch</code>, <code>Français</code>, <code>Português (BR)</code>, <code>繁體中文</code>, <code>Українська</code>, <code>Türkçe</code>)</summary>

![Çoklu Dil Yerelleştirmesi KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

</details>

---

## ✨ `v5.0` Sürümündeki Yenilikler (Neden `v3.11` → `v5.0` Atlaması?)

`v5.0`, **büyük bir mimari sıçramadır**: araç seti artık temiz ve modüler bir kayıt sistemiyle ([`modules.json`](../modules.json)) çalışır ve IDE'ler arası tam bellek motoru [**CrossMem v1.0.1**](https://github.com/WiseYaroslav28/crossmem) paket içine dahili olarak (`crossmem-bundle/`) gelir — harici kurulum gerekmez. *(AntiGravity olmadan yalnızca Codex / Claude için CrossMem mi arıyorsunuz? Kendi yerel web arayüzüne sahip bağımsız [`WiseYaroslav28/crossmem`](https://github.com/WiseYaroslav28/crossmem) deposunu kullanabilirsiniz.)*

### 🚦 Varsayılan Olarak Açık vs. İsteğe Bağlı

| Modül / Özellik | Varsayılan | API Anahtarı Gerekli mi? | Node.js |
| :--- | :---: | :---: | :---: |
| **12 Dilli Arayüz Yerelleştirmesi** (OS otomatik algılama) | ✅ **Açık** | Hayır (`0` anahtar) | `20+` |
| **Context X-Ray, Yer İmleri, Wrapped 2026 ve `/guide`** | ✅ **Açık** | Hayır (`0` anahtar) | `20+` |
| **Akıllı Sohbet Araması** (`Ctrl+Shift+F`, SQLite `FTS5` + ilişki grafiği) | ✅ **Açık** | Hayır (`0` anahtar) | `20+` *(IDE'ler arası `22.5+`)* |
| **Model Kota Çubuğu (`5h / 1w`)** — [@BasimovIF-AI](https://github.com/BasimovIF-AI) (PR #10) | ✅ **Açık** | Hayır (`0` token) | `20+` |
| **Akıllı Sohbet Sıkıştırma (`/compact`)** (tez seçici + medya L0) | ✅ **Açık** *(hazır)* | 🤖 Evet (YZ modeli) | `>= 22.5.0` |
| **Proje Belleği / Günlük (CrossMem)** — otomatik kartlar ve hook | ⚪ **Kapalı** *(isteğe bağlı)* | 🤖 Evet *(YZ modeli: Gemini / Ollama / OpenAI / Claude)* | `>= 22.5.0` |
| **Çevrimdışı ONNX Vektörleri** (`e5-small` / `EmbeddingGemma`) | ⚪ **Kapalı** *(isteğe bağlı)* | Hayır (yerel ONNX) | `20+` |

*(Node 20 üzerinde tüm temel arayüz, çeviri, kota, X-Ray, yer imi ve Wrapped özellikleri sorunsuz çalışmaya devam eder; CrossMem yerleşik `node:sqlite` için Node `>= 22.5.0` sürümüne yükseltme uyarısı gösterir.)*

### `v5.0.0 – v5.0.1` Öne Çıkanlar
- **🧠 Proje Belleği / Günlük (Dahili CrossMem v1.0.1):** `~/.crossmem/memory.db` içinde yerel olarak saklanan ve **AntiGravity, Codex Desktop ile Claude Desktop/Code** arasında paylaşılan 3 katmanlı konu belleği (`Odak · Arka Plan · Sonra · Arşiv`). Tek tıkla **Tüm Proje / Bu Sohbet** yalıtımı, harici IDE etiketleri (`Codex`, `Claude`), temiz **boş karşılama ekranı yalıtımı** (açık sohbet yokken ilgisiz `No workspace` kartları veya kum saati görünmez) ve **yalnızca fark gönderen (delta-only) `PreInvocation` hook'u** (değişiklik olmayan turlarda `0` ek token) sunar.
- **✂️ Akıllı `/compact`:** `/compact` öncesinde aktif konuşmayı analiz eder, atomik tezler ile isteğe bağlı medya özetleri (`L0 + bağlantı`) çıkarır ve hangilerinin tutulacağına, kısaltılacağına veya çıkarılacağına karar vermenizi sağlar.
- **🤖 3 Standartlı Birleşik Model Merkezi (`(i) → AI`):** **Google Gemini API** (çoklu anahtar havuzu + Pasifik Saati sıfırlamalı 2 sütunlu `RPD | RPM` takibi), **OpenAI uyumlu / yerel PC** (OpenRouter, NVIDIA NIM, DeepSeek, Ollama, LM Studio) ve **Anthropic Claude** tek yerde.
- **📊 Çift Yığınlı `5h / 1w` Model Kota Çubukları ([@BasimovIF-AI](https://github.com/BasimovIF-AI) katkısıyla):** Model seçicinin yanında yer alan zümrüt (`5h`) + çivit (`1w`) çubukları, model değiştirildiğinde anında güncellenir (`MutationObserver`).
- **🛡️ Windows AntiGravity `44.9.1` Yama Koruma Düzeltmesi + 12 Dilde Sistem Bildirimi:** `exit_patcher.cjs` içindeki `taskkill /T` kendini sonlandırma hatası giderildi, 4× SHA-256 doğrulamalı atomik `app.asar.patched` hazırlığı eklendi ve AntiGravity güncellendikten sonra sistem tepsisinden tam çıkış gerektiğinde dilinizde sade bir yerel işletim sistemi bildirimi gösterilir.

---

## 🛟 Sorun Giderme: AntiGravity Güncellemesinden Sonra Eklenti Kayboldu mu?

Resmi Google AntiGravity kendini güncellediğinde (ör. `44.9.1`), `app.asar` dosyasını yamasız yeni bir kopyayla değiştirir — **`mcp_config.json` dosyanız, ayarlarınız, yer imleriniz ve bellek veritabanınız (`~/.crossmem/memory.db`) SİLİNMEZ**; bu nedenle **genellikle yeniden kurulum GEREKMEZ**:

1. **Otomatik kurtarma (önerilen):** AntiGravity'yi açın, arka plandaki MCP sunucusunun (`index.js`) `v5.0` sürümünü indirip `app.asar.patched` dosyasını oluşturması için **~30 saniye** bekleyin, ardından **AntiGravity'yi sistem tepsisinden tamamen kapatın** (tepsi simgesine sağ tıklayın → **Quit / Çıkış**; `×` düğmesi yalnızca tepsiye küçültür!) ve tekrar açın.
2. **`autoUpdate` kapalıysa veya yama hâlâ görünmüyorsa:** Aşağıdaki tek satırlık kurulum komutunu çalıştırın (Windows için `install.ps1`, macOS ve Linux için `install.sh`) — tüm ayarlarınız, API anahtarlarınız ve `~/.crossmem/memory.db` veritabanınız korunur.

---

## ✨ Temel Özellikler (`v3.x` → `v5.0`)

### 1. 🌍 12 Dil: OS Otomatik Algılama ve Lazy Loading
Google AntiGravity 2.0 varsayılan olarak yalnızca İngilizce gelir. **AntiGravity Features (Toolkit)**, ilk açılışta işletim sisteminizin dilini (`navigator.languages` / `Intl`) hiçbir manuel ayar gerektirmeden otomatik olarak algılar:
- **Japonca OS** → doğrudan Japonca açılır (`[ EN | JA ▾ ]`)
- **Rusça OS** → doğrudan özenle hazırlanmış %100 Rusça açılır (`[ EN | RU ▾ ]`)
- **İngilizce OS** → tüm UX Toolkit özellikleri aktif şekilde orijinal İngilizce olarak kalır (`[ 🌐 EN ▾ ]`), kesinlikle çeviriye zorlamaz
- **Anında geçiş ve sıfır şişkinlik:** İngilizce dışındaki dil paketleri (her biri `7.077` arayüz ve eklenti terimi içerir) yalnızca ihtiyaç duyulduğunda yüklenir (lazy loading) ve `IndexedDB` üzerinde önbelleğe alınır — bellekte yalnızca **tek bir** aktif dil tutulur.

| Kod | Dil | README | Kapsam |
| :--- | :--- | :--- | :--- |
| `en` | **English** | [README.md](../README.md) | Doğal orijinal + tam Toolkit arayüzü |
| `ru` | **Русский** | [docs/README_RU.md](README_RU.md) | Amiral gemisi %100 el işçiliği arayüz + 116 Marketplace eklentisi + dinamik adım motoru |
| `zh-CN` | **简体中文** | [docs/README_ZH_CN.md](README_ZH_CN.md) | Tam arayüz ve eklenti sözlüğü (7.077 terim) + dinamik şablonlar + Toolkit arayüzü |
| `zh-TW` | **繁體中文** | [docs/README_ZH_TW.md](README_ZH_TW.md) | Tam arayüz ve eklenti sözlüğü (7.077 terim) + dinamik şablonlar + Toolkit arayüzü |
| `es` | **Español** | [docs/README_ES.md](README_ES.md) | Tam arayüz ve eklenti sözlüğü (7.077 terim) + dinamik şablonlar + Toolkit arayüzü |
| `pt-BR` | **Português (BR)** | [docs/README_PT_BR.md](README_PT_BR.md) | Tam arayüz ve eklenti sözlüğü (7.077 terim) + dinamik şablonlar + Toolkit arayüzü |
| `ja` | **日本語** | [docs/README_JA.md](README_JA.md) | Tam arayüz ve eklenti sözlüğü (7.077 terim) + dinamik şablonlar + Toolkit arayüzü |
| `ko` | **한국어** | [docs/README_KO.md](README_KO.md) | Tam arayüz ve eklenti sözlüğü (7.077 terim) + dinamik şablonlar + Toolkit arayüzü |
| `de` | **Deutsch** | [docs/README_DE.md](README_DE.md) | Tam arayüz ve eklenti sözlüğü (7.077 terim) + dinamik şablonlar + Toolkit arayüzü |
| `fr` | **Français** | [docs/README_FR.md](README_FR.md) | Tam arayüz ve eklenti sözlüğü (7.077 terim) + dinamik şablonlar + Toolkit arayüzü |
| `uk` | **Українська** | [docs/README_UK.md](README_UK.md) | Tam arayüz ve eklenti sözlüğü (7.077 terim) + dinamik şablonlar + Toolkit arayüzü |
| `tr` | **Türkçe** | [docs/README_TR.md](README_TR.md) | Tam arayüz ve eklenti sözlüğü (7.077 terim) + dinamik şablonlar + Toolkit arayüzü |

---

### 2. 🧠 Yerel Bağlam Penceresi (Context Window) İzleyicisi (Gecikmesiz, Tamamen Yapılandırılabilir)
Bir görevin tam ortasında beklenmedik otomatik sıkıştırmalara (auto-compaction) yakalanmaya son. Diskteki aktif konuşmanızın yerel `transcript.jsonl` sonunu **< 4 ms** içinde okur (sunucu sorgusu yok, gecikme yok):
- Toolkit panelinden istediğiniz zaman **Açılıp Kapatılabilir**.
- **Satır İçi Mini İlerleme Çubuğu** (isteğe bağlı onay kutusu): Üst çubukta dil değiştiricinin hemen yanında şık bir şekilde durur (`[ ▓▓▓░░ 42% ]`). Sohbet geçişlerinde akıcı yükleme efekti, renk aşamaları (zümrüt → kehribar → mercan) ve tıklandığında çubuğun hemen altında açılan detaylı döküm sunar (tam token `kullanılan / limit`, aktif model, önbellek isabet oranı, son yanıt token sayısı ve tek tıkla `Copy /compact`).
- **Özelleştirilebilir Eşik Otomatik Uyarısı** (`%50` – `%95`, varsayılan `%80`): Mini çubuk gizliyken, aktif sohbetiniz belirlediğiniz eşiğe yaklaştığında her dolum döngüsünde bir kez üst çubuğun altında sakin bir uyarı açılır.

---

### 3. 📐 Sohbet Düzeni ve Üretkenlik Araçları (Yerleşik Görünüm Ayarlarında Olmayanlar)
AntiGravity renk temalarını ve yazı tipi boyutunu zaten yerleşik olarak yönetir; bu nedenle **Toolkit** tekrara düşmez ve yalnızca gerçekten eksik olanları ekler:
- **Sohbet Sütunu Genişliği:** Ultra geniş monitörler için `Std`, `960px`, `1200px` ve `Full (94%)` seçenekleri arasında geçiş yapın.
- **Sohbet Mesajı Yer İmleri:** Herhangi bir mesajınızın veya yapay zeka yanıtının üzerine gelip sağdaki yer imi simgesine tıklayarak kaydedin (isteğe bağlı özel etiketle) ve üst çubuktaki yer imi düğmesinden tek tıkla o konuya geri dönün. Toolkit içinden açılıp kapatılabilir.
- **Tek Tıkla Markdown (`.md`) Sohbet Dışa Aktarımı:** Aktif konuşmanın tamamını (yukarıda kalan/kaydırılmış mesajlar dahil) doğrudan diskten okuyarak düzenli bir Markdown dosyasına aktarır.
- **Arayüz ve OS İyileştirmeleri:** Genişletilmiş Model Seçici paneli (model adlarının ve rozetlerinin kesilmesini önler), çoklu monitör pencere geometrisi kalıcılığı, Windows sistem tepsisi sol tıkla geri yükleme ve güvenli macOS `codesign` & `mac_updater.cjs` desteği.

---

### 4. 🛡️ Temiz, Güvenli ve %100 Yerel
- **Proxy yok, ağ trafiği dinleme yok, OAuth/hesap müdahalesi yok, sıfır telemetri.**
- **CDP portu gerekmez:** `127.0.0.1:39228` üzerinden hot-reload yapar ve güncellenen her dosyayı uygulamadan önce V8 sözdizimi denetiminden (`node --check`) geçirir.
- Üst çubuktaki Toolkit panelinden (veya tek satırlık terminal komutuyla) fabrika çıkışı `app.asar` dosyasını geri yükleyerek **tek tıkla temiz kaldırma**.

---

## ⚡ Tek Satırlık Kurulum (Windows ve macOS)

### Seçenek 1 — Terminal (Git olmadan da çalışır)

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

**macOS (Apple Silicon ve Intel — otomatik `codesign` yeniden imzalama dahildir):**
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

### Seçenek 2 — Doğrudan AntiGravity'ye Kurdurun (Kendi Kendine Kurulum İstemi)
Bunu herhangi bir AntiGravity sohbetine yapıştırın:
- **Windows:**
  > `PowerShell'de şu komutu çalıştırarak https://github.com/WiseYaroslav28/antigravity-features-v2 adresinden AntiGravity Features (Toolkit)'i kur: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS:**
  > `bash'te şu komutu çalıştırarak https://github.com/WiseYaroslav28/antigravity-features-v2 adresinden macOS için AntiGravity Features (Toolkit)'i kur: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

### 🗑️ Temiz Kaldırma
**`i`** Toolkit panelini açın → **Updates** sekmesi → **Uninstall toolkit…** seçeneğine tıklayın veya şu komutu çalıştırın:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS & Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

---

## 🗂️ Mimari

| Dosya / Klasör | Amaç |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Sıfır bağımlılıkla (`npm run build`) birleştirilen modüler kaynak kodu (`i18n-core.js`, `helpers.js`, `dict-ui.js`, `dict-plugins.js`, `step-engine.js`, `regex-rules.js`, `dom-engine.js`, `toolkit-features.js`, `topbar-ui.js`, `terminal-boot.js`). |
| [`locales/`](../locales/) | `zh-CN`, `zh-TW`, `es`, `pt-BR`, `ja`, `ko`, `de`, `fr`, `uk`, `tr` dilleri için isteğe bağlı yüklenen (lazy-loaded) JSON sözlükleri (her biri 7.077 terim; yerel olarak IndexedDB'de önbelleklenir). |
| [`index.js`](../index.js) | `127.0.0.1:39228` üzerinde çalışan yerel MCP sunucusu, GitHub otomatik güncelleyici, HTTP hot-reload (`/localization.js`), isteğe bağlı dil sunucusu (`/locales/:lang.json`), yerel bağlam izleyicisi (`/context-usage`) ve Markdown dışa aktarıcı (`/export-chat`). |
| [`auto_patcher.cjs`](../auto_patcher.cjs) & [`exit_patcher.cjs`](../exit_patcher.cjs) | V8 sözdizimi doğrulamalı ve arka planda sessiz güncelleme değiştirmeli güvenli `app.asar` yamayıcısı. |
| [`mac_updater.cjs`](../mac_updater.cjs) | SHA-512 + Google LLC `EQHXZ8M8AV` imza doğrulamalı ve atomik geri alma (rollback) özellikli güvenli macOS AntiGravity güncelleyicisi. |
| [`backup_manager.js`](../backup_manager.js) | Çoklu monitör pencere konumu ve geometrisi kalıcılığı. |

---

## 💜 Destek ve Bağış

**AntiGravity Features (Toolkit)** size her gün zaman kazandırıyorsa, geliştirmeyi dünyanın her yerinden destekleyebilirsiniz:

[![Tribute Web ile Bağış Yap](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Telegram ile Bağış Yap](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Banka Kartları (Web):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (Kartlar ve Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Kripto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨💻 Yazar ve Katkıda Bulunanlar

**Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** tarafından oluşturuldu — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Hashnode (TR · 8 dil)](https://wiseyaroslav.hashnode.dev) · [Dev.to (EN)](https://dev.to/yaroslav_wise_48c47c08c84) · [Habr (RU)](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru (RU)](https://vc.ru/id6168328) · [Qiita (JA)](https://qiita.com/WiseYaroslav28) · [Velog (KO)](https://velog.io/@wiseyaroslav28/posts) · [TabNews (PT-BR)](https://www.tabnews.com.br/Yaroslav)

macOS uyarlaması, `codesign` yeniden imzalama, uyarlanabilir üst çubuk (topbar) stilleri ve [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)) için **[@MrRay57](https://github.com/MrRay57)**'ye özel teşekkürler.

Resmi `agy usage --json` üzerinden her zaman görünür 5 saatlik ve haftalık **Model Kota Göstergesi (`5h/1w`)** özelliğini önerdiği ve geliştirdiği için **[@BasimovIF-AI](https://github.com/BasimovIF-AI)**'ye özel teşekkürler ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)).

[MIT Lisansı](../LICENSE) altında lisanslanmıştır.
