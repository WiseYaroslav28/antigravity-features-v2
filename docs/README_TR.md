# 🚀 AntiGravity Features (Toolkit) v5.6 — Google AntiGravity 2.0 için Çoklu Dil, IDE'ler Arası Bellek ve Yapay Zeka Paketi

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Sürüm](https://img.shields.io/badge/version-v5.8.6-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.12.15-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![Lisans: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-platform-ve-ide-desteği-gerçekçi-durum)
[![Diller](https://img.shields.io/badge/diller-12%20(OS%20Otomatik%20Algılama)-8b5cf6.svg)](#-4-12-dil-5h1w-kotaları-sohbet-yer-imleri-ve-günlük-deneyim)
[![Hot Backend Handoff](https://img.shields.io/badge/Güncellemeler-Hot%20Backend%20Handoff%20(Yeniden%20Başlatmasız)-10b981.svg)](#-kesintisiz-güncellemeler-hot-backend-handoff-ve-stable--beta-kanalları)
[![Tribute ile Destekle](https://img.shields.io/badge/💜_Destekle-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Tanıtım%20(12%20Dil)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 README Dilleri (12):</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <strong>Türkçe</strong> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a>
</p>

> **Dahili CrossMem v1.8 ile Google AntiGravity 2.0 (Windows, macOS ve Linux) için %100 yerel modüler araç seti.**
> Kurulumdan hemen sonra (`0` API anahtarıyla) `<50 ms` IDE'ler arası arama, 12 dilde arayüz çevirisi, çift `5h/1w` model kota çubuğu, Context X-Ray ve yerel Yer İmleri elde edin — ücretsiz bir Gemini API anahtarı, yerel Ollama veya Abonelik CLI bağladığınız anda ise **Yapay Zeka Proje Belleği («Chronicle»)**, **Sohbet Dalları ve Birleştirme** ile **etkileşimli Akıllı `/compact`** özelliklerini ekleyin.

---

## 🧭 AntiGravity Features mı, CrossMem mi — Hangisini Kurmalısınız?

- **Google AntiGravity 2.0 mı kullanıyorsunuz?** Doğrudan buradan **AntiGravity Features v5.6** kurun — [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) **zaten içinde dahili olarak gelir** ve Codex / Claude için CrossMem kurulumunu doğrudan `(i)` menüsünden başlatabilirsiniz.
- **Yalnızca OpenAI Codex Desktop / CLI, Claude Code / Desktop veya Cursor mı kullanıyorsunuz** (AntiGravity olmadan)? Bunun yerine bağımsız [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) kurun — aynı `~/.crossmem/memory.db` belleği, aynı 1'e 1 arayüz, sıfır AntiGravity bağımlılığı.

## 🖥️ Platform ve IDE desteği (gerçekçi durum)

| Hedef | Durum | Detaylar |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **Doğrulandı** | Her gün canlı olarak test ediliyor: tam AntiGravity arayüzü, Hot Backend Handoff, sistem tepsisinden geri yükleme, sıfır-WMI `exit_patcher` ve Codex Zero-Patch üst çubuğu. |
| **macOS** | ✅ **Doğrulandı** | 60+ aktif Mac üzerinde canlı doğrulandı ([@MrRay57](https://github.com/MrRay57) tarafından `codesign` yeniden imzalama ve `mac_updater.cjs`). *(CrossMem Codex üst çubuğu `crossmem launch codex` CLI komutuyla açılır.)* |
| **Linux** | 🧪 **CI ile Test Edildi** | Kurulum betiği ve CrossMem çekirdeği `ubuntu-latest` üzerinde doğrulandı *(Codex Desktop uygulaması yalnızca Win/macOS içindir)*. |
| **Google AntiGravity 2.0** | ✅ **Doğrulandı** | Ana hedef IDE — tam yerel entegrasyon. |
| **OpenAI Codex Desktop ve CLI** | ✅ **Doğrulandı** | Dahili CrossMem v1.8 birebir 1'e 1 arayüz, Zero-Patch üst çubuk ve ortak proje belleği sunar. |
| **Claude Desktop / Claude Code** | 🧪 **Beta — Topluluk Testçileri Bekleniyor!** | JSONL ayrıştırıcı, MCP ve `/crossmem` yeteneği geliştirildi ve birim testlerinden geçti, **ancak ücretli bir Claude aboneliğinde henüz canlı test edilmedi**. Claude kullanıcıları: geri bildirimlerinizi lütfen [Issues](https://github.com/WiseYaroslav28/antigravity-features-v2/issues) sayfasında paylaşın! |

---

## ⚡ Hızlı Kurulum (Tek Satır)

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS ve Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 Terminalsiz (1 sohbet istemi) · 🗑️ Tek Tıkla Temiz Kaldırma</summary>

**AntiGravity sohbeti içinden 1 istemle kurulum:**
- **Windows:** `PowerShell'de şunu çalıştırarak https://github.com/WiseYaroslav28/antigravity-features-v2 adresinden AntiGravity Features (Toolkit) kur: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Bash'te şunu çalıştırarak https://github.com/WiseYaroslav28/antigravity-features-v2 adresinden AntiGravity Features (Toolkit) kur: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**Tek Tıkla Temiz Kaldırma:** **`(i)` Menü → Bilgi → AntiGravity Features'ı Kaldır…** yolunu açın veya şunu çalıştırın:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 Resmi bir AntiGravity güncellemesinden sonra kayıp mı oldu?**  
> Ayarlarınız, yer imleriniz, API anahtarlarınız ve `~/.crossmem/memory.db` veritabanınız **asla silinmez**. AntiGravity'yi açın, MCP servisinin `app.asar.patched` dosyasını hazırlaması için ~30 saniye bekleyin, ardından **AntiGravity'den sistem tepsisinden tamamen çıkın** (tepsi simgesine sağ tık → **Çıkış**) ve yeniden açın — kendisini otomatik olarak onarır.

---

## 🔍 1. Esnek 4 Katmanlı IDE'ler Arası Arama (`Ctrl+Shift+F` / `⌘⇧F`)

**Varsayılan aramadan neden üstün:** Geçmişte yukarı kaydırarak aramak veya ajanınızın ham günlüklerde grep çalıştırarak abonelik turlarınızı harcamasını izlemek yerine `Ctrl+Shift+F` (`⌘⇧F`) tuşlarına basarak **AntiGravity, Codex ve Claude'daki tüm konuşmalarda `<50 ms` içinde arama yapın**. Dahili **Narrow-First `SKILL.md`** ayrıca ajanları önce **mevcut sohbet → mevcut proje → seçili harici IDE'ler** sırasıyla aramaya yönlendirerek alakasız gürültüyü azaltır.

![AntiGravity Features v5.6 Search (tr)](../assets/previews/tr/search.webp)
*`Tümü / Proje / Bu sohbet` kapsamı, çoklu `AGY · Codex · Claude` seçimi, konuşmacı filtresi (`Sen / YZ`) ve alt ajan anahtarıyla AntiGravity içinde anlık `<50 ms` arama.*

### Arama Katmanlarını Güçlendirme ve Birleştirme
- **Varsayılan (`0` anahtar, `%100` çevrimdışı):** Morfolojik kök bulmalı **Katman 1 (`SQLite FTS5 BM25+`)** + aynı dosyalara, sembollere veya `conversation://` bağlantılarına dokunan sohbetleri eşleştiren **Katman 2 (`İlişki Grafiği`, ~3 ms)**.
- **+ Katman 3 — Anlamsal YZ Vektörleri (etkinleştirilene kadar `0 MB`):** Tüm IDE'ler arasında **ortak tek bir PC indeksi** kullanarak fikirleri anlam ve eşanlamlılarla bulun:
  - **%100 çevrimdışı CPU:** `ONNX` (`EmbeddingGemma 2` `180 MB` / `BGE-M3 1024d` `545 MB`)
  - **%100 çevrimdışı GPU:** `Ollama` (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`, `mxbai-embed-large`)
  - **Bulut API:** `Gemini API` (`gemini-embedding-001`, 768d)
- **+ Katman 4 — Hassas Rerank:** İlk 12 sonucu **ücretsiz `Gemini Decision` (`~0.3 sn`, `0` çıktı tokenı)**, **%100 çevrimdışı `Ollama`** veya hızlı **`API LLM`** ile yeniden sıralayın (`5h/1w` CLI kotalarını asla harcamaz).
- **IDE bazlı denetim ve sıkı gizlilik:** Her katmanı IDE başına bağımsız olarak açıp kapatın (tek tıkla `Tüm IDE'lere uygula`) veya tek uygulama sınırlarını korumak istediğinizde harici IDE'leri devre dışı bırakın.

![AntiGravity Features v5.6 Search Settings (tr)](../assets/previews/tr/search-settings.webp)
*IDE bazlı arama profilleri, tak-çıkar `ONNX CPU / Ollama GPU / Gemini API` vektör indeksi, `Decision / Ollama / API` yeniden sıralama ve IDE'ler arası kapsam denetimleri.*

---

## 🧠 2. Proje Belleği «Chronicle», Yerel Projeler ve Sohbet Dalları

**Her oturumda sıfırdan başlamaktan neden daha iyi:** Her yeni sohbet mimari kuralları unutur, uzun konuşmalar ise kritik kararları araç günlüklerinin altına gömer. Dahili [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) ile çalışan **Chronicle**, canlı proje kartlarını **token tasarruflu 3 düzlemde** tutar (`Odak` tam L3 gerçekleri · `Arka Plan` 1–2 satır · `Sonra` yalnızca başlık `~0` token · `Arşiv` `0` token, eski bir konuyu yeniden gündeme getirdiğiniz anda otomatik canlanır). Delta kancası değişmeyen turlarda **0 ekstra token** enjekte eder ve her nihai yanıttan sonra kartları günceller; geçici görevleri asla kendi başına sabitlemez.

![Chronicle Belleği ve Zengin İpuçları](../assets/previews/tr/chronicle.webp)
*AntiGravity içindeki Proje Belleği çekmecesi — yerel proje seçici, Odak/Arka Plan/Sonra düzlemleri, yalıtılmış Sohbet Dalları ve her ayarda sade dilli `?` ipuçları.*

### Çok Klasörlü Projeler, Özel Deneyler ve IDE'ler Arası Akış İçin Tasarlandı
- **Proje Kimliğine Göre Yerel IDE Proje Varlıkları:** Gerçek AntiGravity (`agy:<uuid>`) ve Codex (`codex:<uuid>`) projelerini doğrudan okur — **0 klasörlü**, **çok klasörlü** ve **aynı klasörü paylaşan birden fazla ayrı projeyi** çakışma olmadan destekler.
- **Sıkı Bağımsız Sohbet Yalıtımı (`🔒 Bağımsız sohbet`):** Projesiz sohbetler sıfır sızıntıyla sohbet bazında yalıtılmış kalır. İstediğiniz bağımsız sohbeti bir projeye bağlayın (`manual_project_lock = 1`) veya **«🚀 Proje sohbetine taşı»** düğmesine tıklayın (resmi `CreateConversation` / kayıpsız Handoff kullanır — AntiGravity'nin ikili `.db`/Protobuf dosyalarını asla değiştirmez).
- **Sohbet Dalları ve «↗ Dalı birleştir (N)»:** Riskli varsayımları ortak proje belleğine dokunmadan özel bir **Sohbet dalı** içinde test edin. Hazır olduğunuzda **«↗ Dalı birleştir»** seçeneğine tıklayarak çakışmaları inceleyin ve her kartı tam revizyon geçmişiyle tek tek çözümleyin (`Proje kartını değiştir`, `İkisini de koru`, `Proje kartını koru`, `Atla`).

![Dal Birleştirme ve Çakışma Çözümleme](../assets/previews/tr/branch-merge.webp)
*Sohbet Dalı çakışma incelemesi — değişen her kartı yan yana görün ve birleştirmeden önce Değiştir, İkisini de koru, Proje kartını koru veya Atla seçimini yapın.*

- **Codex ve Claude'da Birebir 1'e 1 Arayüz:** Birebir aynı Proje Belleği, Arama ve `/compact` arayüzünü Codex Desktop veya Claude Code içinde açın — yalnızca o IDE'nin etkin sohbetine bağlı kalır (IDE'ler arası sıfır sızıntı).

![CrossMem 1'e 1 Birleşik Arayüz](../assets/previews/tr/crossmem-unified.webp)
*OpenAI Codex Desktop içinde yerel olarak çalışan yapışkan üst çubuklu birebir 1'e 1 CrossMem v1.8 arayüzü.*

### Chronicle'ı Nasıl Güçlendirebilirsiniz (Tercihinizi Seçin)
- **Ücretsiz ve `%0` IDE Kotası:** Ücretsiz Google Gemini API anahtar havuzu (`gemini-decision-1` radarı + SSE canlı heartbeat akışı + `408/503` bekleme süresi).
- **%100 Çevrimdışı Gizlilik:** Yerel **`Ollama` / `LM Studio`** — makinenizden dışarı tek bir bayt bile çıkmaz.
- **Sıfır API Anahtarı:** Canlı model otomatik algılamalı **Abonelik CLI (`agy`, `codex`, `claude`, `gemini`)**.
- **Kombo Tandem *(Önerilen)*:** Ücretsiz `gemini-decision-1` gürültüyü `~0.4 sn` içinde eler (`%0` IDE kotası); en güçlü CLI/API modeliniz ise yalnızca kritik mimari turlarda devreye girer.

---

## ✂️ 3. Akıllı `/compact` ve Context X-Ray (`<4 ms`)

**Varsayılan `/compact` komutundan neden üstün:** Dahili otomatik sıkıştırma, diyaloğunuzu kapalı kapılar ardında sessizce özetler — çoğu zaman hâlâ ihtiyaç duyduğunuz tam kısıtlamayı veya hata detayını silerek.
- **Canlı Context X-Ray (`<4 ms`):** Kompakt üst çubuk göstergesi (`[ ▓▓▓░░ 24% ]`) + dağılım (`Temel / Sohbet / Araçlar / Medya`), etkin model, önbellek isabet oranı ve özelleştirilebilir uyarı eşiği (`%50–%95`).
- **Etkileşimli Akıllı `/compact`:** Atomik tezleri **+ tembel medya `L0` açıklamalarını** (ekran görüntüleri, PDF'ler, ses) çıkarır; böylece canlı tasarruf önizlemesiyle (`%75–%89`) her konu için **`Tam tut / 1 satır / Çıkar`** seçimi yapabilir, ardından AntiGravity'nin yerel `/compact` komutunu temizce tetikleyebilir — ya da yeni bir sohbet için kayıpsız bir **Handoff** özeti kopyalayabilirsiniz.
- **Tak-çıkar yapay zeka arka ucu:** Ücretsiz Gemini API anahtarınızla (`%0` IDE kotası), %100 çevrimdışı Ollama ile, OpenAI/Anthropic API veya Abonelik CLI ile çalışır.

---

## 🌍 4. 12 dil, `5h/1w` kotaları, sohbet yer imleri ve günlük deneyim

- **12 Dilde Yerel IDE Çevirisi (`0` anahtar):** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (dil başına `9.270+` arayüz ve eklenti terimi, işletim sistemi otomatik algılama, IndexedDB'ye tembel yükleme).
- **Her Zaman Görünür `5h / 1w` Model Kota Çubukları** ([@BasimovIF-AI](https://github.com/BasimovIF-AI) katkısıyla): Model seçicinin hemen yanında `agy usage --json` üzerinden canlı zümrüt yeşili (`5h`) + çivit mavisi (`1w`) kota çubukları — model değiştirildiğinde anında senkronizasyon.
- **[@Vldmrkh](https://github.com/Vldmrkh)** — Claude Code `Stop` kancası düzeltmesi ([crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)) ve artımlı **Kiro IDE** ayrıştırıcısı ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)).
- **Topluluk teşhisleri ve fikirleri:** **[@DiMaSta16](https://github.com/DiMaSta16)** (Remote-SSH `remoteWindowSecurity.js` analizi, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)), **[@Soodoqie](https://github.com/Soodoqie)** ([Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)), **[@kuko21061-prog](https://github.com/kuko21061-prog)** ([Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)) ve **Nilesh Sharma** (`maxChars`).
- **Yerel Sohbet Yer İmleri (`🔖`):** Önemli kararlara tek tıkla geri dönmek için imlecinizin hemen yanında satır içi bir etiketle istediğiniz mesajı sabitleyin (tamamen sohbet bazlı, sıfır karmaşa).
- **Günlük Kullanım İncelikleri:** Sohbet genişliği ön ayarları (`Std / 960px / 1200px / Full`), tek tıkla Markdown `.md` dışa aktarımı, **7 Adımlı Etkileşimli Arayüz Turu** + 12 dilde yerel `/guide`, **AntiGravity Wrapped 2026** (13 yerel hikâye slaytı + gizlilik dostu PNG kartı), çoklu monitör pencere geometrisi kalıcılığı, Windows sistem tepsisinden geri yükleme ve macOS `codesign` ile `mac_updater.cjs`.

<details>
<summary>✨ Galeri: «Yenilikler» Spotlight, 12 Dil Önizlemeleri ve YouTube İncelemesi</summary>

![v5.4 Yenilikler Spotlight](../assets/preview-spotlight-v54.png)

![Çoklu Dil Yerelleştirmesi RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Çoklu Dil Yerelleştirmesi KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![YouTube'da Tanıtım Videosunu İzle (12 Dil)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🤖 Model Merkezi ve 4 Kullanıma Hazır Motor Ön Ayarı

Motorları özgürce karıştırıp eşleştirmek için **`(i) → Modeller`** menüsünü açın (tüm API anahtarları `0600` izinleriyle yalnızca yerelde kalır; Gemini/Gemma otomatik `408/503` bekleme süresiyle `:streamGenerateContent?alt=sse` canlı heartbeat akışı kullanır):

![Modeller ve CLI Abonelikleri](../assets/previews/tr/models-cli.webp)
*Ücretsiz Gemini API havuzu, %100 çevrimdışı Ollama, canlı Abonelik CLI keşfi ve tandem görev yönlendirmeli Model Merkezi.*

| Ön Ayar | Ne Bağlarsınız | Kullanılan IDE Kotası | Ne Elde Edersiniz |
| :--- | :--- | :---: | :--- |
| **1. Anahtarsız Çevrimdışı** *(Varsayılan)* | Hiçbir şey | `0%` | 12 dil arayüzü, `5h/1w` kota çubukları, `<50 ms` FTS5 + Grafik araması, ONNX vektörleri (isteğe bağlı), Context X-Ray, Yer İmleri, Wrapped 2026. |
| **2. Ücretsiz Bulut (`0%` IDE Kotası)** | Ücretsiz Google Gemini API anahtarı / anahtarları | **`0%`** | Yukarıdakilerin hepsi + Chronicle Proje Belleği, Akıllı `/compact`, `~0.3 sn` Decision Rerank, canlı SSE heartbeat ve çoklu anahtar havuzu. |
| **3. %100 Özel Yerel PC** | Yerel `Ollama` / `LM Studio` | `0%` | Tam yapay zeka belleği, GPU anlamsal vektörleri (`bge-m3`/`qwen3-embedding`), çevrimdışı Rerank ve Akıllı `/compact` — **makinenizden 0 bayt çıkar**. |
| **4. Kombo Tandem *(Önerilen)*** | Ücretsiz `Gemini Decision` + Abonelik CLI veya API | Minimal | Ücretsiz `0.4 sn` radarı filtreleme ve yeniden sıralamayı üstlenir; en güçlü CLI/API modeliniz yalnızca önemli turlarda çalışır. |

---

## 🔄 Kesintisiz güncellemeler (Hot Backend Handoff) ve Stable / Beta kanalları

- **Hot Backend Handoff (Yeniden Başlatma Yok):** Arka uç (`index.js`) ve dahili CrossMem güncellemeleri yerel HTTP arka plan servisi üzerinden canlı olarak devredilir (`~0.7 sn`, sıfır zombi işlem, MCP stdio bağlantısı kesilmez) — arka uç güncellemeleri için **IDE'yi yeniden başlatmanız gerekmez**.
- **Stable ve Beta Kanalları:** Varsayılan olarak herkes **Stable** (`main`) kanalında kalır. `beta` ön sürümlerine katılmak için **`Bilgi → Beta güncellemeleri (erken erişim)`** seçeneğini açabilirsiniz (GitHub Releases üzerinde de `Pre-release` olarak işaretlenir).
- **Sessiz Spotlight Politikası:** **`✨ Yenilikler`** Bilgi menüsünden her zaman yeniden açılabilir; hata düzeltmelerinde, betalarda veya ilk gün kurulumlarında asla rahatsız etmez.

---

## 🔒 Gizlilik, Güvenlik ve Mimari

- **%100 Yerel, Sıfır Telemetri, Sıfır Proxy:** Bulut veritabanı yok, OAuth/hesap yakalama yok, `eval`/`new Function` yok; Origin/CSRF doğrulamalı ve otomatik gizli anahtar sansürlemeli yalnızca `127.0.0.1` localhost sunucuları.
- **AntiGravity Sohbet Veritabanlarında Salt Okunur:** AntiGravity'nin ikili `.db` veya Protobuf sohbet dosyalarını asla değiştirmez. Gizli güvenlik açığı bildirimi için [`SECURITY.md`](../SECURITY.md) dosyasına bakın.

<details>
<summary>🗂️ Depo Haritası</summary>

| Dosya / Klasör | Amaç |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | `localization_injected.js` dosyasını birleştiren sıfır bağımlılıklı modüler arayüz derleyicisi (`version.json` ile senkronize). |
| [`locales/`](../locales/) | 11 tembel yüklenen dil paketi (her biri `9.270+` terim). |
| [`index.js`](../index.js) | `127.0.0.1:39228` üzerinde yerel MCP sunucusu, Hot Backend Handoff arka plan servisi, Stable/Beta otomatik güncelleyici, Context X-Ray, Arama ve CrossMem API'leri. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Gömülü [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) köprüsü (yerel projeler, dal birleştirme, Chronicle, Akıllı `/compact`, CLI havuzu, birleşik Core Daemon). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | İlişki Grafiği, isteğe bağlı ONNX Vektörleri ve BYOK `gemini-decision-1` çok modlu istemcisi. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | V8 doğrulamalı güvenli `app.asar` yamayıcısı, sistem tepsisinden çıkışta sıfır-WMI değiştirici ve macOS Google imza doğrulamalı güncelleyici. |

</details>

---

## 💜 Destek ve Bağış

**AntiGravity Features (Toolkit)** size her gün zaman kazandırıyorsa, lütfen bir ⭐ **GitHub Yıldızı** bırakın veya geliştirmeyi destekleyin:

[![Tribute Web ile Bağış Yap](https://img.shields.io/badge/💳_Banka_Kartları_(Global_%26_BDT)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Telegram ile Bağış Yap](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Kartlar-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 Banka Kartları (Web):** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram (Kartlar ve Telegram Stars):** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 Kripto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Yazar ve Katkıda Bulunanlar

**Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** tarafından oluşturuldu — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — macOS desteği, `codesign` yeniden imzalama, [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), Wrapped 2026 fikri ve CDN önbellek düzeltmesi.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — `agy usage --json` üzerinden her zaman görünür `5h / 1w` **Model Kota Göstergesi** ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) ve Windows sıfır-WMI `exit_patcher.cjs` CPU düzeltmesi ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

[MIT Lisansı](../LICENSE) altında lisanslanmıştır.
