# 🚀 AntiGravity Features (Toolkit) v5.6 — Google AntiGravity 2.0 için Çoklu Dil, IDE'ler Arası Bellek ve Yapay Zeka Paketi

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Sürüm](https://img.shields.io/badge/version-v5.6.0-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.8.0-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![Lisans: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-hızlı-kurulum-tek-satır)
[![Diller](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#-12-dil-7-adımlı-tur-kota-çubuğu-ve-wrapped-2026)
[![Hot Backend Handoff](https://img.shields.io/badge/Updates-Hot%20Backend%20Handoff%20(0%20Restart)-10b981.svg)](#-kesintisiz-güncellemeler-hot-backend-handoff-ve-stable--beta-kanalları)
[![Tribute ile Destekle](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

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

> **Google AntiGravity 2.0 (Windows, macOS ve Linux) için hafif, %100 yerel modüler arayüz, IDE'ler arası bellek ve yapay zeka üretkenlik paketi.**
> **0 API anahtarıyla** kutudan çıktığı gibi çalışır (12 dil, `<50 ms` IDE'ler arası arama, `5h/1w` kota çubukları, Context X-Ray, Yer İmleri, Wrapped 2026) — ücretsiz bir Google Gemini API anahtarı, Abonelik CLI'ı veya yerel Ollama bağladığınız anda ise **Proje Belleği (Chronicle)**, **Sohbet Dalları ve Çakışma Birleştirme**, **Akıllı `/compact`** ve **Çoklu Model / Abonelik CLI Tandemi** özelliklerinin kilidini açar.

---

## 🧭 İçindekiler
1. [Hızlı Kurulum (Tek Satır)](#-hızlı-kurulum-tek-satır)
2. [Anında Çalışanlar (0 Anahtar) ve Opsiyonel Yapay Zeka](#-anında-çalışanlar-0-anahtar-ve-opsiyonel-yapay-zeka)
3. [Canlı Arayüz Önizlemeleri (v5.6 + CrossMem v1.8)](#-canlı-arayüz-önizlemeleri-v56--crossmem-v18)
4. [Proje Belleği «Chronicle», Yerel Projeler ve Sohbet Dalları](#-proje-belleği-chronicle-yerel-projeler-ve-sohbet-dalları)
5. [Codex ve Claude'da 1'e 1 Ortak Deneyim (CrossMem v1.8)](#-codex-ve-claudeda-1e-1-ortak-deneyim-crossmem-v18)
6. [Model Merkezi, Canlı CLI Abonelikleri ve SSE Heartbeat](#-model-merkezi-canlı-cli-abonelikleri-ve-sse-heartbeat)
7. [Akıllı `/compact` ve Context X-Ray](#-akıllı-compact-ve-context-x-ray)
8. [4 Katmanlı Hibrit Sohbet Araması (`Ctrl+Shift+F`)](#-4-katmanlı-hibrit-sohbet-araması-ctrlshiftf--f)
9. [12 Dil, 7 Adımlı Tur, Kota Çubuğu ve Wrapped 2026](#-12-dil-7-adımlı-tur-kota-çubuğu-ve-wrapped-2026)
10. [Kesintisiz Güncellemeler (Hot Backend Handoff) ve Stable / Beta Kanalları](#-kesintisiz-güncellemeler-hot-backend-handoff-ve-stable--beta-kanalları)
11. [Gizlilik, Güvenlik ve Mimari](#-gizlilik-güvenlik-ve-mimari)
12. [Destek, Katkıda Bulunanlar ve Lisans](#-destek-ve-bağış)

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
<summary>🤖 Terminal açmak istemiyor musunuz? Tek bir istemi doğrudan AntiGravity sohbetine yapıştırın</summary>

- **Windows:** `PowerShell üzerinden şu komutu çalıştırarak https://github.com/WiseYaroslav28/antigravity-features-v2 adresinden AntiGravity Features (Toolkit) kur: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Bash üzerinden şu komutu çalıştırarak https://github.com/WiseYaroslav28/antigravity-features-v2 adresinden AntiGravity Features (Toolkit) kur: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

</details>

<details>
<summary>🗑️ Tek Tıkla Temiz Kaldırma</summary>

**`(i)` Menü → Bilgi → AntiGravity Features'ı Kaldır…** yolunu izleyin veya şunu çalıştırın:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 Resmi bir AntiGravity güncellemesinden (ör. `44.9.1`) sonra kayboldu mu?**  
> Ayarlarınız, yer imleriniz, API anahtarlarınız ve `~/.crossmem/memory.db` veritabanınız **asla silinmez**. AntiGravity'yi açın, arka plandaki MCP servisinin `app.asar.patched` dosyasını hazırlaması için ~30 saniye bekleyin, ardından **AntiGravity'yi sistem tepsisinden tamamen kapatın** (tepsi simgesine sağ tıklayın → **Çıkış / Quit**) ve yeniden açın — kendi kendini otomatik olarak onarır.

---

## 🚦 Anında Çalışanlar (0 Anahtar) ve Opsiyonel Yapay Zeka

| Modül / Özellik | Varsayılan | API Anahtarı / YZ Gerekli mi? | Node.js |
| :--- | :---: | :---: | :---: |
| **12 Dilde Arayüz Yerelleştirmesi** (dil başına `9.270+` terim, OS otomatik algılama) | ✅ **Açık** | Hayır (`0` anahtar) | `20+` |
| **`agy usage --json` ile Çift `5h / 1w` Model Kota Çubukları** ([@BasimovIF-AI](https://github.com/BasimovIF-AI) katkısıyla) | ✅ **Açık** | Hayır (`0` token) | `20+` |
| **Esnek IDE'ler Arası Arama** (`Ctrl+Shift+F`: `Tümü / Proje / Mevcut sohbet` + çoklu seçim `AGY · Codex · Claude` + `FTS5` + İlişki Grafiği) | ✅ **Açık** | Hayır (`0` anahtar) | `20+` *(IDE'ler arası `22.5+`)* |
| **Context X-Ray**, **Yer İmleri**, **Sohbet Genişliği**, **Tek Tıkla MD Dışa Aktarım** | ✅ **Açık** | Hayır (`0` anahtar) | `20+` |
| **7 Adımlı Etkileşimli Arayüz Turu** + **Yerel `/guide`** + **Wrapped 2026** | ✅ **Açık** | Hayır (`0` anahtar) | `20+` |
| **Hot Backend Handoff** + **Stable / Beta Kanal Değiştirici** | ✅ **Açık** | Hayır (`0` anahtar) | `20+` |
| **Proje Belleği «Chronicle» (BETA)** — yerel projeler, sohbet dalları, çakışma birleştirme, delta kancası | ⚪ **İsteğe bağlı** | 🤖 Ücretsiz Gemini API (`%0` IDE kotası), CLI veya Ollama | `>= 22.5.0` |
| **Akıllı `/compact` (BETA)** — yapay zeka tez ayıklama, medya `L0` özetleri ve kayıpsız Handoff | ⚪ **İsteğe bağlı** | 🤖 Ücretsiz Gemini API, CLI, Ollama, OpenAI veya Claude | `>= 22.5.0` |
| **Anlamsal Vektörler ve Rerank** (`ONNX CPU` / `Ollama GPU` / `Gemini API` + `Decision / Ollama / API LLM` Rerank, IDE bazlı profiller) | ⚪ **İsteğe bağlı** | ONNX/Ollama için hayır (etkinleştirilene kadar `0 MB`) | `20+` |

---

## 🖼️ Canlı Arayüz Önizlemeleri (v5.6 + CrossMem v1.8)

*(Aşağıdaki tüm önizlemeler temiz sentetik demo çalışma alanlarında canlı olarak oluşturulmuştur — sıfır kişisel veri içerir.)*

### Proje Belleği «Chronicle» + Her Ayarda Zengin `?` İpuçları
![Chronicle Belleği ve Zengin İpuçları](../assets/previews/tr/chronicle.webp)

### Esnek 4 Katmanlı Arama (`Ctrl+Shift+F`: `Tümü / Proje / Bu sohbet` + `AGY · Codex · Claude`)
![AntiGravity Features v5.6 Search (tr)](../assets/previews/tr/search.webp)

### Aşama 2: Sohbet Dalı Birleştirme ve Çakışma Bazlı Çözümleme
![Dal Birleştirme ve Çakışma Çözümleme](../assets/previews/tr/branch-merge.webp)

### Model Merkezi, Canlı CLI Abonelikleri ve Tandem Görev Yönlendirme
<table><tr><td width="50%"><img src="../assets/previews/tr/search-settings.webp" alt="AntiGravity Features v5.6 Search Settings (tr)" /></td><td width="50%"><img src="../assets/previews/tr/models-cli.webp" alt="Modeller ve CLI Abonelikleri" /></td></tr></table>

### Codex ve Claude İçinde 1'e 1 Ortak CrossMem v1.8 Arayüzü (Yapışkan Üst Çubuk)
![CrossMem 1'e 1 Birleşik Arayüz](../assets/previews/tr/crossmem-unified.webp)

<details>
<summary>✨ Spotlight «v5.6 + CrossMem v1.8 Yenilikleri», Çoklu Dil Arayüzü ve Video İncelemesi (12 Dil)</summary>

![v5.4 Yenilikler Spotlight](../assets/preview-spotlight-v54.png)

![Çoklu Dil Yerelleştirmesi RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Çoklu Dil Yerelleştirmesi KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![YouTube'da Tanıtım Videosunu İzle (12 Dil)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🧠 Proje Belleği «Chronicle», Yerel Projeler ve Sohbet Dalları

Dahili [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) (`~/.crossmem/memory.db`, SQLite WAL) çekirdeğiyle güçlendirilen Chronicle, bağlam pencerenizi şişirmeden oturumlar arasında kalıcı ve yapılandırılmış bir bellek tutar:

- **Proje Kimliğine Göre Yerel IDE Proje Kaydı:** Gerçek proje varlıklarını doğrudan AntiGravity (`~/.gemini/config/projects/*.json` + `conversation_summaries.db` üzerinden `agy:<uuid>`) ve Codex (`.codex-global-state.json` üzerinden `codex:<uuid>`) kaynaklarından okur. **0 klasörlü projeleri**, **çok klasörlü projeleri** ve **aynı klasörü paylaşan farklı projeleri** destekler (aynı IDE içindeki iki ayrı projeyi asla birleştirmez). Geçici Codex çalışma dizinleri (`new-chat-*`, çıplak UUID'ler) otomatik olarak gizlenir.
- **IDE'ler Arası Otomatik Bağlama ve Manuel Bağlantılar:** Eşleşen projeleri çakışan klasör yolları veya eşleşen Git remote adresleri üzerinden yalnızca **farklı IDE'ler arasında** (`AntiGravity ↔ Codex ↔ Claude`) otomatik bağlar — ayrıca proje çekmecesi içinde manuel **Bağla / Bağlantıyı Kaldır** denetimleri sunar.
- **Sıkı Bağımsız Sohbet Yalıtımı (`🔒 Bağımsız sohbet`):** Projesiz sohbetler (`global-unassigned` / `outside-of-project`) varsayılan olarak sohbet bazında sıkı şekilde yalıtılır — sıfır sohbetler arası sızıntı ve sıfır hayalet harici IDE rozeti. Herhangi bir bağımsız sohbeti mevcut veya sıfırdan oluşturulan 0 klasörlü bir projeye bağlayabilir (`manual_project_lock = 1`) ya da **«🚀 Proje sohbetine taşı»** düğmesine tıklayabilirsiniz (resmi `ConversationService/CreateConversation` API'sini kullanır veya kayıpsız bir Handoff özeti kopyalar — **AntiGravity'nin ikili `.db`/Protobuf dosyalarını asla değiştirmez**).
- **Sohbet Dalları ve «↗ Dalı birleştir (N)»:** Herhangi bir gerçek proje içinde deneysel çalışmaları bir **Sohbet dalı** içinde yalıtın. Hazır olduğunuzda **«↗ Dalı birleştir (N)»** düğmesine tıklayarak kesişmeleri ve çakışmaları önizleyin; her kartı tam revizyon geçmişi ve `supersedes` bağlantılarıyla tek tek çözümleyin (`Proje kartını değiştir`, `İkisini de koru`, `Proje kartını koru` veya `Atla`).
- **3 Düzlemli Kayıpsız Bellek ve Delta Enjeksiyonu:** `Odak` (tam L3 kanon gerçekleri, hedef, dosyalar) · `Arka Plan` (1–2 satırlık özet) · `Sonra` (yalnızca başlık, `~0` token) · `Arşiv` (`0` token, bahsedildiğinde otomatik canlanır). Değişiklik olmayan turlarda **0 ekstra token** enjekte edilir; `Stop` kancası kartları neredeyse gerçek zamanlı günceller; otomatik kristalize ediciler kartları **asla kendiliğinden sabitleyemez**.
- **Zengin `?` Üzerine Gelme / Odaklanma İpuçları:** Chronicle çekmecesindeki her ayar (`Kaydet + ajana gönder`, `Her turda`, `Oturum başlangıcı`, `En fazla 3 sn bekle`, `Yalnızca kaydet`, `Tam geçmişten oluştur`, `Duraklat`, `Sohbet dalı`, `Dalı birleştir`), ne işe yaradığını, maliyetini ve gereksinimlerini açıklayan net, yerelleştirilmiş bir `?` ipucuna sahiptir.

---

## 🔗 Codex ve Claude'da 1'e 1 Ortak Deneyim (CrossMem v1.8)

AntiGravity, Codex Desktop ve Claude Desktop/Code arasında zihinsel sürtünme yaşamadan çalışın:
- **Yapışkan Üst Çubuklu Birebir 1'e 1 Arayüz:** CrossMem'in MCP App (SEP-1865), Sidecar ve WebUI bileşenleri, AntiGravity Features üst çubuğunu birebir yansıtan yapışkan bir üst çubukla tek bir birleşik motoru paylaşır (`🔍 Arama · 📝 Bellek · ✂️ /compact · 🖼️ Medya · ⚙️ Menü · ✨ · 12 dil`).
- **Sıkı Etkin Sohbet Bağlaması:** Codex veya Claude içinde açıldığında CrossMem yalnızca o IDE'nin etkin sohbetine ve projesine bağlanır — **AntiGravity'nin etkin kanca oturumu asla Codex'e sızmaz**.
- **Tek Tıkla Başlatma:** Codex'te `$crossmem` yetenek kartı veya `/prompts:crossmem`, Claude'da `/crossmem`.

---

## 🤖 Model Merkezi, Canlı CLI Abonelikleri ve SSE Heartbeat

Herhangi bir motor kombinasyonunu bağlamak için **`(i) → Modeller`** menüsünü açın (API anahtarları yalnızca yerel olarak `0600` izinleriyle saklanır):

| Motor | Kullanılan IDE Kotası | Güçlü Yönler | En İyi Kullanım |
| :--- | :---: | :--- | :--- |
| **Çevrimdışı Mod** *(varsayılan)* | `%0` | `<50 ms` arama, ilişki grafiği, 12 dil, kota çubukları | Kurulumdan hemen sonra herkes için |
| **Ücretsiz Google Gemini API (BYOK)** | **`%0` IDE kotası** | Çoklu anahtar havuzu, Pacific Time `RPD / RPM` izleyicisi, otomatik kademeli geçiş (`3.5 Flash Lite → 3.1 Flash Lite → Gemma 4`) + `gemini-decision-1` (`0` çıktı tokenı) | Chronicle ve `/compact` için en iyi ücretsiz kurulum |
| **OpenAI-uyumlu / Yerel PC / Anthropic** | `%0` IDE kotası | Ollama, LM Studio, OpenRouter, NVIDIA NIM, DeepSeek, Claude API | Gizlilik odaklı yerel veya özel bulut kullanımı |
| **Abonelik CLI (`agy`, `codex`, `claude`, `gemini`)** | Yerel `5h/1w` kotasını kullanır | Canlı model otomatik keşfi (eski sabit kodlanmış kimlik yok) + sıcak aracı havuzu | API anahtarı olmadan en yüksek akıl yürütme kalitesi |
| **Kombo Tandem *(Önerilen)*** | Minimal | Ücretsiz `gemini-decision-1` radar/filtrelemeyi yürütür (`0.4s`, `%0` IDE kotası), güçlü CLI/API yalnızca anlamlı turlarda devreye girer | En iyi hız, doğruluk ve kota dengesi |

- **SSE Canlı Heartbeat Akışı (`:streamGenerateContent?alt=sse`):** Uzun Gemini/Gemma yanıtları veri parçaları gelmeye devam ettiği sürece canlı kalır; gerçekten donan istekler hızla iptal edilir ve anında yedeğe geçer.
- **Otomatik `408 / 503` Bekleme Süresi (Cooldown):** Aşırı yüklenen modeller otomatik olarak soğumaya alınır ve kademedeki bir sonraki sağlıklı modele sorunsuzca yönlendirilir.

---

## ✂️ Akıllı `/compact` ve Context X-Ray

- **Yerel Context X-Ray (`<4 ms`):** İsteğe bağlı minyatür üst çubuk göstergesi (`[ ▓▓▓░░ 24% ]`) + dağılım (`Temel / Sohbet / Araçlar / Medya`), etkin model, önbellek isabet oranı ve özelleştirilebilir otomatik uyarı (`%50–%95`).
- **Akıllı `/compact` (BETA):** Bağlı yapay zeka motorunuzla sohbetinizi analiz eder, atomik tezleri ve bağlantılı tembel medya `L0` açıklamalarını çıkarır, konu bazında `Tam tut / 1 satır / Çıkar` seçimi yapmanızı sağlar ve AntiGravity'nin yerel `/compact` hapını temizce tetikler — ya da yeni bir sohbet için kayıpsız bir **Handoff** istemi kopyalar.

---

## 🔍 4 Katmanlı Hibrit Sohbet Araması (`Ctrl+Shift+F` / `⌘⇧F`)

- **`Ctrl+Shift+F` İçinde Esnek Çoklu Kapsam ve Çoklu IDE Filtreleri:** **`Tüm sohbetler | Proje | Mevcut sohbet`** arasında anında geçiş yapın, dilediğiniz IDE kümesini (**`AGY · Codex · Claude`**) birleştirin, **`Tümü | Sen | YZ`** + **`☑ Alt ajanlar`** ile filtreleyin ve harici Codex/Claude tur bağlamını satır içinde önizleyin ya da kopyalayın.
- **IDE Bazlı Arama Profilleri + Ortak PC Vektör İndeksi:** `BM25+`, `Grafik`, `YZ Vektörleri` ve `Rerank` ayarlarını **`Tüm IDE'lere uygula`** seçeneğiyle her IDE için bağımsız yapılandırın; makine genelinde tek bir ortak vektör indeksi ve ajanlar için **Narrow-First** `SKILL.md` rehberliğiyle desteklenir.
1. **Katman 1 — SQLite `FTS5 BM25+` (~15–50 ms):** Her zaman açık, RU/EN kök bulma, IDE'ler arası arama (`AntiGravity + Codex + Claude`).
2. **Katman 2 — Yerel İlişki Grafiği (~3 ms):** Oturumları düzenlenen dosyalar, kod sembolleri ve `conversation://` referansları üzerinden birbirine bağlar.
3. **Katman 3 — İsteğe Bağlı Anlamsal Vektörler (`ONNX CPU` / `Ollama GPU` / `Gemini API`):** Etkinleştirilene kadar `0 MB`; yerel `e5-small` / `EmbeddingGemma 300M`, GPU Ollama (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`) veya `gemini-embedding-001` (`768d`) destekler.
4. **Katman 4 — İsteğe Bağlı Hassas Rerank (`Decision` / `çevrimdışı Ollama` / `API LLM`):** İlk 12 adayı `gemini-decision-1` (`~0.3s`, `0` çıktı tokenı), %100 çevrimdışı yerel Ollama veya hızlı API LLM ile yeniden sıralar (`5h/1w` CLI kotalarını asla tüketmez).

---

## 🌍 12 Dil, 7 Adımlı Tur, Kota Çubuğu ve Wrapped 2026

- **OS Otomatik Algılamalı 12 Dil:** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (dil başına `9.270+` arayüz ve eklenti terimi, IndexedDB'ye tembel yüklenir).
- **7 Adımlı Etkileşimli Arayüz Turu** + 12 dilin tamamında yerel **`/guide`** el kitabı.
- **Çift `5h / 1w` Model Kota Çubukları** ([@BasimovIF-AI](https://github.com/BasimovIF-AI) katkısıyla): Model seçicinin yanında her zaman görünür zümrüt yeşili `5h` + çivit mavisi `1w` çubukları ve model değişiminde anında senkronizasyon.
- **Sohbet Üretkenliği:** Genişlik ön ayarları (`Std / 960px / 1200px / Full`), her tur için üzerine gelince çıkan yer imleri, tek tıkla Markdown `.md` dışa aktarımı, çoklu monitör pencere geometrisi kalıcılığı, Windows sistem tepsisinden geri yükleme, macOS `codesign` ve `mac_updater.cjs`.
- **AntiGravity Wrapped 2026:** %100 yerel 13 etkileşimli yıl sonu özet slaytı + gizlilik dostu `1080×1920 PNG` paylaşım kartı.

---

## 🔄 Kesintisiz Güncellemeler (Hot Backend Handoff) ve Stable / Beta Kanalları

- **Hot Backend Handoff:** `v5.4` sürümünden itibaren arka uç (`index.js`) ve dahili CrossMem güncellemeleri dahili bir HTTP arka plan servisi üzerinden canlı olarak devredilir (~0.7 sn, sıfır zombi işlem, MCP stdio bağlantısı kopmaz) — **arka uç güncellemeleri için IDE'yi yeniden başlatmanız gerekmez!**
- **Stable ve Beta Kanalları:** Varsayılan olarak herkes **Stable** (`main`) kanalında kalır. Erken `beta` derlemelerini almak için **`Bilgi → Beta güncellemeleri (erken erişim)`** seçeneğini açabilirsiniz (bunlar ayrıca Stable `Latest` sürümünü etkilemeden GitHub Releases üzerinde **`Pre-release`** olarak yayımlanır).
- **Sessiz Spotlight Politikası:** Önemli özellik duyuruları (`✨ Yenilikler`) Bilgi menüsünden her zaman yeniden açılabilir; hata düzeltmelerinde, betalarda veya ilk gün kurulumlarında asla rahatsız edici açılır pencere göstermez.

---

## 🔒 Gizlilik, Güvenlik ve Mimari

- **%100 Yerel, Sıfır Telemetri, Sıfır Proxy:** Bulut veritabanı yok, hesap/OAuth yakalama yok, `eval`/`new Function` yok; yalnızca Origin/CSRF doğrulamalı ve gizli anahtar sansürlemeli `127.0.0.1` yerel sunucuları.
- **AntiGravity Sohbet Veritabanlarında Salt Okunur:** AntiGravity'nin ikili `.db` veya Protobuf sohbet dosyalarını asla değiştirmez.

<details>
<summary>🗂️ Depo Haritası</summary>

| Dosya / Klasör | Amaç |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | `localization_injected.js` dosyasını birleştiren sıfır bağımlılıklı modüler arayüz derleyicisi (`version.json` ile senkronize). |
| [`locales/`](../locales/) | 11 tembel yüklenen dil paketi (her biri `9.270+` terim). |
| [`index.js`](../index.js) | `127.0.0.1:39228` üzerinde yerel MCP sunucusu, Hot Backend Handoff arka plan servisi, GitHub Stable/Beta otomatik güncelleyici, Context X-Ray, Arama ve CrossMem API'leri. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Gömülü [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) köprüsü (yerel projeler, dal birleştirme, Chronicle, Akıllı `/compact`, CLI havuzu, birleşik Core Daemon). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | İlişki Grafiği, isteğe bağlı ONNX Vektörleri ve BYOK `gemini-decision-1` çok modlu istemcisi. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | V8 doğrulamalı güvenli `app.asar` yamayıcısı, sistem tepsisinden çıkışta atomik değiştirici ve macOS Google imza doğrulamalı güncelleyici. |

</details>

---

## 💜 Destek ve Bağış

**AntiGravity Features (Toolkit)** size her gün zaman kazandırıyorsa, lütfen bir ⭐ **GitHub Yıldızı** bırakın veya geliştirmeyi destekleyin:

[![Tribute Web ile Bağış Yap](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Telegram ile Bağış Yap](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Banka Kartları (Web):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (Kartlar ve Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Kripto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Yazar ve Katkıda Bulunanlar

**Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** tarafından oluşturuldu — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — macOS desteği, `codesign` yeniden imzalama, [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), Wrapped 2026 fikri ve CDN önbellek düzeltmesi.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — `agy usage --json` üzerinden her zaman görünür `5h / 1w` **Model Kota Göstergesi** ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) ve Windows sıfır-WMI `exit_patcher.cjs` CPU düzeltmesi ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

[MIT Lisansı](../LICENSE) altında lisanslanmıştır.
