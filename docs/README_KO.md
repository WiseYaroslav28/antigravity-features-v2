# 🚀 AntiGravity Features (Toolkit) v5.0.1 — Google AntiGravity 2.0용 다국어·메모리 및 AI 스위트

![AntiGravity Features (Toolkit) v5.0.1](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.0.1-blue.svg)](../version.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Target](https://img.shields.io/badge/Google%20AntiGravity-2.0%2B-orange.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#1--os-자동-감지-및-지연-로딩을-지원하는-12개-언어)
[![Zero CDP](https://img.shields.io/badge/Hot--Reload-Zero%20CDP%20Required-10b981.svg)](../index.js)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 README 언어:</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_JA.md">日本語</a> ·
  <strong>한국어</strong> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_TR.md">Türkçe</a>
</p>

> **Google AntiGravity 2.0(Windows, macOS & Linux)을 위한 깔끔하고 가벼운 100% 로컬 모듈형 UI, 크로스 IDE 메모리 및 AI 툴킷:**
> **내장 [CrossMem v1.0.1](https://github.com/WiseYaroslav28/crossmem)**(2단계 무손실 점진적 공개, 델타 전용 `PreInvocation`, **전체 프로젝트 / 현재 채팅** 격리, Codex/Claude 연동의 **AI 프로젝트 메모리 / 크로니클** + 미디어 인식 기반 **스마트 `/compact` 압축**), **4계층 하이브리드 채팅 검색**(`Ctrl+Shift+F`), **통합 3표준 모델 허브**(`RPD|RPM` 지원 Google Gemini API, OpenAI 호환 / 로컬 Ollama / NVIDIA NIM, Anthropic Claude), **듀얼 `5h/1w` 모델 할당량 바**([@BasimovIF-AI](https://github.com/BasimovIF-AI) 기여), **OS 자동 감지 12개 인터페이스 언어(로케일당 9,270+개 용어)**, **AntiGravity Wrapped 2026**, 로컬 **`/guide` 안내서**, **Context X-Ray**, **북마크**, **원클릭 Markdown 내보내기**, **Zero-CDP 실시간 자동 업데이트**를 제공합니다.

---

## 🎬 v3.9 전체 기능 가이드 영상 (한국어 포함 12개 언어 더빙·자막 지원)

[![YouTube에서 AntiGravity Features Toolkit 데모 영상 보기 (12개 언어)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

*클릭하여 YouTube에서 시청 — 한국어를 포함한 12개 언어 네이티브 음성 및 자막을 지원합니다.*

---
## 🖼️ 실시간 인터페이스 미리보기

### 툴킷 컨트롤, 로컬 컨텍스트 모니터 및 12개 언어 메뉴
![AntiGravity Features (Toolkit) 컨트롤](../assets/preview-toolkit.png)

### 실시간 다국어 로컬라이제이션 (`RU`, `简体中文`, `日本語`, `Español`)
![다국어 로컬라이제이션 RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

<details>
<summary>🌍 더 많은 언어 보기 (<code>한국어</code>, <code>Deutsch</code>, <code>Français</code>, <code>Português (BR)</code>, <code>繁體中文</code>, <code>Українська</code>, <code>Türkçe</code>)</summary>

![다국어 로컬라이제이션 KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

</details>

---

## ✨ `v5.0`의 새로운 기능 (`v3.11` → `v5.0`으로 도약한 이유)

`v5.0`은 **대규모 아키텍처 전환**입니다. 이제 툴킷이 깔끔한 모듈형 레지스트리([`modules.json`](../modules.json)) 위에서 동작하며, 크로스 IDE 메모리 엔진 [**CrossMem v1.0.1**](https://github.com/WiseYaroslav28/crossmem) 전체가 내부(`crossmem-bundle/`)에 기본 번들되어 별도 설치가 필요 없습니다.

### 🚦 기본 활성화 vs 선택 기능

| 모듈 / 기능 | 기본값 | API 키 필요 여부 | Node.js |
| :--- | :---: | :---: | :---: |
| **12개 언어 UI 로컬라이제이션** (OS 자동 감지) | ✅ **켜짐** | 아니요 (`0` 키) | `20+` |
| **Context X-Ray, 북마크, 채팅 너비, MD 내보내기** | ✅ **켜짐** | 아니요 (`0` 키) | `20+` |
| **AntiGravity Wrapped 2026** + **로컬 `/guide` (12개 언어)** | ✅ **켜짐** | 아니요 (`0` 키) | `20+` |
| **스마트 채팅 검색** (`Ctrl+Shift+F`, SQLite `FTS5` + 관계 그래프) | ✅ **켜짐** | 아니요 (`0` 키) | `20+` *(크로스 IDE `22.5+`)* |
| **모델 할당량 표시기 (`5h / 1w`)** (`@BasimovIF-AI`, PR #10) | ✅ **켜짐** | 아니요 (`0` 토큰) | `20+` |
| **스마트 채팅 압축 (`/compact`)** (압축 전 핵심 논지 선택 + 미디어 L0) | ✅ **켜짐** *(버튼 준비)* | 🤖 예 *(AI 모델 필요)* | `>= 22.5.0` |
| **프로젝트 메모리 / 크로니클 (CrossMem)** — 자동 카드 & 훅 주입 | ⚪ **꺼짐** *(옵트인)* | 🤖 예 *(무료 Gemini / Ollama / OpenAI / Claude)* | `>= 22.5.0` |
| **오프라인 ONNX 시맨틱 벡터** (`e5-small` / `EmbeddingGemma`) | ⚪ **꺼짐** *(옵트인)* | 아니요 (로컬 ONNX) | `20+` |

*(Node 20에서도 핵심 UI, 번역, 할당량 바, Context X-Ray 기능은 정상 작동하며, CrossMem 실행 시 내장 `node:sqlite` 사용을 위해 Node `>= 22.5.0` 업그레이드 안내가 표시됩니다.)*

### `v5.0.0 – v5.0.1` 주요 변경 사항
- **🧠 프로젝트 메모리 / 크로니클 (내장 [CrossMem v1.0.1](https://github.com/WiseYaroslav28/crossmem)):** 로컬 `~/.crossmem/memory.db`에 저장되는 3-플레인 토픽 메모리(`Focus · Background · Later · Archive`)를 **AntiGravity, Codex Desktop, Claude Desktop/Code** 간에 공유합니다(별도 독립 저장소 [`WiseYaroslav28/crossmem`](https://github.com/WiseYaroslav28/crossmem) 및 로컬 Web UI `127.0.0.1:39229`도 제공). 2단계 무손실 점진적 공개, **델타 전용 `PreInvocation` 훅**(변경 없는 턴 추가 토큰 `0`), 원클릭 **전체 프로젝트 / 현재 채팅(Full Project / This Chat)** 격리 툴바 + `Codex`/`Claude` 칩, 실시간 **👁 에이전트 컨텍스트 인스펙터**, 쓰기 하이재킹 방지 가드(`coherence_gate`, `lockIdentity`, `wrong_target`), `[PLAN]` vs 구현 완료 환각 방지 규칙, 깔끔한 **빈 시작 화면 격리**(열린 채팅이 없을 때 무관한 `No workspace` 카드나 모래시계 미표시)를 포함합니다.
- **✂️ 스마트 채팅 압축 (`/compact`):** `/compact` 실행 전 현재 대화를 검토해 원자적 핵심 논지와 지연 미디어 요약(`L0 + 링크`)을 추출하고, 유지·축약·제외할 항목을 직접 선택할 수 있습니다.
- **🤖 통합 3표준 모델 허브 (`(i) → AI`):** **Google Gemini API**(다중 키 풀 + 태평양 표준시 기준 리셋되는 2열 `RPD | RPM` `<progress>` 추적), **OpenAI 호환 / 로컬 PC**(OpenRouter, NVIDIA NIM / Nemotron, DeepSeek, Ollama, LM Studio), **Anthropic Claude**를 한곳에서 관리합니다.
- **📊 듀얼 스택 `5h / 1w` 모델 할당량 바 ([@BasimovIF-AI](https://github.com/BasimovIF-AI) 기여):** 공식 `agy usage --json`을 통해 모델 선택기 옆에 선명한 에메랄드(`5h`) + 인디고(`1w`) 2단 막대를 표시하며, 모델 전환 시 즉시 갱신됩니다(`MutationObserver`).
- **🛡️ Windows AntiGravity `44.9.1` 패치 유지 수정 + 12개 언어 OS 알림:** `exit_patcher.cjs`의 `taskkill /T` 자체 종료 버그를 수정하고 원자적 `app.asar.patched` 스테이징과 4× SHA-256 검증을 추가했습니다. AntiGravity가 업데이트되어 트레이 완전 종료를 기다릴 때 사용자 언어로 1회성 네이티브 OS 알림을 띄웁니다.

---

## 🛟 문제 해결: AntiGravity 업데이트 후 플러그인이 사라졌나요?

공식 Google AntiGravity가 자체 업데이트(예: `44.9.1`)되면 `app.asar`가 패치되지 않은 새 파일로 교체됩니다. 이때 **`mcp_config.json`, 설정, 북마크, 메모리 DB(`~/.crossmem/memory.db`)는 삭제되지 않으므로 보통 재설치할 필요가 없습니다**:

1. **자동 복구(권장):** AntiGravity를 열고 **약 30초** 기다려 백그라운드 MCP 서버(`index.js`)가 `v5.0`을 자동 다운로드하고 `app.asar.patched`를 생성하도록 한 뒤, **시스템 트레이에서 AntiGravity를 완전히 종료**(트레이 아이콘 우클릭 → **Quit / 종료** — 창 우측 상단 `×`는 트레이 최소화일 뿐입니다!)하고 다시 실행하세요.
2. **한 줄 설치 폴백**(`autoUpdate`를 꺼 두었거나 여전히 미패치 상태인 경우): 아래 명령어를 실행하면 모든 설정, API 키, `~/.crossmem/memory.db`를 그대로 유지한 채 복구됩니다:
   - **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
   - **macOS & Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

---

## ✨ 핵심 기능 (`v3.x` → `v5.0`)

### 1. 🌍 OS 자동 감지 및 지연 로딩을 지원하는 12개 언어
Google AntiGravity 2.0은 기본적으로 영어만 지원합니다. **AntiGravity Features (Toolkit)**는 별도의 수동 설정 없이 첫 실행 시 OS 언어(`navigator.languages` / `Intl`)를 자동으로 감지합니다:
- **일본어 OS** → 일본어로 바로 실행 (`[ EN | JA ▾ ]`)
- **러시아어 OS** → 100% 수작업으로 다듬어진 대표 러시아어 버전으로 바로 실행 (`[ EN | RU ▾ ]`)
- **영어 OS** → 번역을 강제하지 않고 원본 영어 상태를 유지하며(`[ 🌐 EN ▾ ]`) 모든 UX Toolkit 기능만 활성화
- **즉각적인 전환 & 경량화:** 영어가 아닌 언어 팩(각 `9,270+`개의 UI 및 플러그인 용어 포함)은 필요할 때 지연 로딩(Lazy Loading)되어 `IndexedDB`에 캐싱되며, 메모리에는 현재 활성화된 **단 하나의** 언어만 유지됩니다.

| 코드 | 언어 | README | 지원 범위 |
| :--- | :--- | :--- | :--- |
| `en` | **English** | [README.md](../README.md) | 네이티브 원본 + 전체 Toolkit UI |
| `ru` | **Русский** | [docs/README_RU.md](README_RU.md) | 100% 수작업 다듬어진 대표 UI + 116개 Marketplace 플러그인 + 동적 스텝 엔진 |
| `zh-CN` | **简体中文** | [docs/README_ZH_CN.md](README_ZH_CN.md) | 전체 UI 및 플러그인 사전(9,270+개 용어) + 동적 템플릿 + Toolkit UI |
| `zh-TW` | **繁體中文** | [docs/README_ZH_TW.md](README_ZH_TW.md) | 전체 UI 및 플러그인 사전(9,270+개 용어) + 동적 템플릿 + Toolkit UI |
| `es` | **Español** | [docs/README_ES.md](README_ES.md) | 전체 UI 및 플러그인 사전(9,270+개 용어) + 동적 템플릿 + Toolkit UI |
| `pt-BR` | **Português (BR)** | [docs/README_PT_BR.md](README_PT_BR.md) | 전체 UI 및 플러그인 사전(9,270+개 용어) + 동적 템플릿 + Toolkit UI |
| `ja` | **日本語** | [docs/README_JA.md](README_JA.md) | 전체 UI 및 플러그인 사전(9,270+개 용어) + 동적 템플릿 + Toolkit UI |
| `ko` | **한국어** | [docs/README_KO.md](README_KO.md) | 전체 UI 및 플러그인 사전(9,270+개 용어) + 동적 템플릿 + Toolkit UI |
| `de` | **Deutsch** | [docs/README_DE.md](README_DE.md) | 전체 UI 및 플러그인 사전(9,270+개 용어) + 동적 템플릿 + Toolkit UI |
| `fr` | **Français** | [docs/README_FR.md](README_FR.md) | 전체 UI 및 플러그인 사전(9,270+개 용어) + 동적 템플릿 + Toolkit UI |
| `uk` | **Українська** | [docs/README_UK.md](README_UK.md) | 전체 UI 및 플러그인 사전(9,270+개 용어) + 동적 템플릿 + Toolkit UI |
| `tr` | **Türkçe** | [docs/README_TR.md](README_TR.md) | 전체 UI 및 플러그인 사전(9,270+개 용어) + 동적 템플릿 + Toolkit UI |

---

### 2. 🧠 로컬 컨텍스트 윈도우 모니터 (지연 없음, 자유로운 설정)
작업 도중에 갑작스러운 자동 컴팩션(auto-compaction)을 겪을 필요가 없습니다. 디스크에 있는 현재 대화의 로컬 `transcript.jsonl` 끝부분을 **4 ms 미만**으로 읽어옵니다(서버 폴링 없음, 지연 없음):
- Toolkit 패널에서 언제든 **On/Off 전환 가능**.
- **인라인 미니 진행률 표시줄**(선택형 체크박스): 상단 바의 언어 전환기 바로 앞에 깔끔하게 자리하며(`[ ▓▓▓░░ 42% ]`), 채팅 전환 시 부드러운 로딩 쉬머 효과, 상태별 색상 단계(에메랄드 → 앰버 → 코랄)를 제공합니다. 클릭하면 막대 아래에 상세 내역 팝오버가 열려 정확한 토큰 수(`used / limit`), 활성 모델, 캐시 적중률, 마지막 응답 토큰, 원클릭 `Copy /compact` 버튼을 확인할 수 있습니다.
- **사용자 지정 임계치 자동 알림**(`50%` – `95%`, 기본값 `80%`): 미니 진행률 표시줄이 숨겨진 상태에서도 현재 채팅이 설정한 임계치에 도달하면 채우기 주기당 한 번 상단 바 아래로 알림이 부드럽게 표시됩니다.

---

### 3. 📐 채팅 레이아웃 및 생산성 도구 (기본 외관 설정에 없는 기능)
AntiGravity가 이미 색상 테마와 글꼴 크기를 기본 제공하고 있으므로, **Toolkit**은 중복 기능을 피하고 실제로 부족한 기능만 추가했습니다:
- **채팅 칼럼 너비:** 울트라와이드 모니터에 맞춰 `Std`, `960px`, `1200px`, `Full (94%)` 중 선택할 수 있습니다.
- **채팅 메시지 북마크:** 내 질문이나 AI 답변에 마우스를 올리고 오른쪽 북마크 아이콘을 눌러 저장(선택 메모 추가 가능)하고, 상단 바 북마크 버튼에서 언제든 원하는 주제로 1클릭 이동할 수 있습니다. Toolkit에서 켜고 끌 수 있습니다.
- **원클릭 Markdown(`.md`) 채팅 내보내기:** 화면 위로 스크롤되어 가려진 턴까지 포함해 디스크에서 현재 대화 전체를 깔끔한 Markdown 파일로 내보냅니다.
- **UI 및 OS 수정 사항:** 모델 선택 패널 확장(모델명/배지 잘림 방지), 멀티 모니터 창 위치·크기 유지, Windows 시스템 트레이 좌클릭 복원, 안전한 macOS `codesign` 및 `mac_updater.cjs` 지원.

---

### 4. 🛡️ 깔끔하고 안전하며 100% 로컬로 동작
- **프록시, 네트워크 가로채기, OAuth/계정 조작, 텔레메트리 수집이 전혀 없습니다.**
- **CDP 포트 불필요:** `127.0.0.1:39228`을 통해 핫 리로드되며, 적용 전 모든 업데이트 파일을 V8 구문 검사(`node --check`)로 검증합니다.
- **원클릭 깔끔한 제거:** 상단 바의 Toolkit 패널(또는 터미널 한 줄 명령어)에서 바로 제거하여 순정 `app.asar` 상태로 복원할 수 있습니다.

---

## ⚡ 한 줄 설치 (Windows, macOS & Linux)

### 방법 1 — 터미널 (Git 없이도 동작)

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

**macOS (Apple Silicon & Intel — 자동 `codesign` 재서명 포함):**
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

### 방법 2 — AntiGravity에 직접 요청 (셀프 설치 프롬프트)
아래 문장을 아무 AntiGravity 채팅에 붙여넣기만 하면 됩니다:
- **Windows:**
  > `PowerShell에서 다음 명령어를 실행하여 https://github.com/WiseYaroslav28/antigravity-features-v2 의 AntiGravity Features (Toolkit)를 설치해 주세요: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS:**
  > `bash에서 다음 명령어를 실행하여 https://github.com/WiseYaroslav28/antigravity-features-v2 의 macOS용 AntiGravity Features (Toolkit)를 설치해 주세요: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

### 🗑️ 깔끔한 제거
**`i`** Toolkit 패널 → **Updates** 탭 → **Uninstall toolkit…** 을 클릭하거나 아래 명령어를 실행하세요:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS & Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

---

## 🗂️ 아키텍처

| 파일 / 폴더 | 역할 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | 외부 의존성 없이(`npm run build`) 조립되는 모듈형 소스 코드 (`i18n-core.js`, `helpers.js`, `dict-ui.js`, `dict-plugins.js`, `step-engine.js`, `regex-rules.js`, `dom-engine.js`, `toolkit-features.js`, `topbar-ui.js`, `terminal-boot.js`). |
| [`locales/`](../locales/) | `zh-CN`, `zh-TW`, `es`, `pt-BR`, `ja`, `ko`, `de`, `fr`, `uk`, `tr`용 지연 로딩 JSON 사전(각 9,270+개 용어, 로컬 IndexedDB 캐싱). |
| [`index.js`](../index.js) | `127.0.0.1:39228`에서 동작하는 로컬 MCP 서버, GitHub 자동 업데이터, HTTP 핫 리로드(`/localization.js`), 온디맨드 로케일 서버(`/locales/:lang.json`), 로컬 컨텍스트 모니터(`/context-usage`), Markdown 내보내기(`/export-chat`). |
| [`auto_patcher.cjs`](../auto_patcher.cjs) & [`exit_patcher.cjs`](../exit_patcher.cjs) | V8 구문 검증과 백그라운드 무중단 업데이트 교체를 지원하는 안전한 `app.asar` 패처. |
| [`mac_updater.cjs`](../mac_updater.cjs) | SHA-512 + Google LLC `EQHXZ8M8AV` 서명 검증 및 원자적 롤백을 지원하는 안전한 macOS AntiGravity 업데이터. |
| [`backup_manager.js`](../backup_manager.js) | 멀티 모니터 환경의 창 위치 및 크기 유지 관리. |

---

## 💜 후원 및 지원

**AntiGravity Features (Toolkit)**가 매일 여러분의 시간을 아껴주고 있다면, 전 세계 어디서든 개발을 후원하실 수 있습니다:

[![Donate via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Donate via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 신용/체크카드 (웹):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ 텔레그램 (카드 & Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 암호화폐 (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨💻 제작자 및 기여자

제작: **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Velog (KO)](https://velog.io/@wiseyaroslav28/posts) · [Dev.to (EN)](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode (8개 언어)](https://wiseyaroslav.hashnode.dev) · [Qiita (JA)](https://qiita.com/WiseYaroslav28) · [TabNews (PT-BR)](https://www.tabnews.com.br/Yaroslav) · [Habr (RU)](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru (RU)](https://vc.ru/id6168328)

macOS 지원, `codesign` 재서명, 적응형 상단 바 스타일링, [`mac_updater.cjs`](../mac_updater.cjs) 구현에 기여해 주신 **[@MrRay57](https://github.com/MrRay57)** 님께 특별한 감사를 전합니다 ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)).

공식 `agy usage --json` 기반의 상시 표시 5시간·주간 **모델 할당량 표시기(`5h / 1w`)**를 제안하고 구현해 주신 **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** 님께도 특별한 감사를 전합니다 ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)).

[MIT License](../LICENSE)에 따라 라이선스가 부여됩니다.
