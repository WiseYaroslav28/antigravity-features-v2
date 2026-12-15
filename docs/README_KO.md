# 🚀 AntiGravity Features (Toolkit) v5.6 — Google AntiGravity 2.0을 위한 다국어·크로스 IDE 메모리 및 AI 스위트

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.8.6-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.12.15-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-플랫폼-및-ide-지원-솔직한-현황)
[![Languages](https://img.shields.io/badge/언어-12개%20(OS%20자동%20감지)-8b5cf6.svg)](#-4-12개-언어-5h1w-할당량-채팅-북마크-및-데일리-ux)
[![Hot Backend Handoff](https://img.shields.io/badge/업데이트-Hot%20Backend%20Handoff%20(재시작%20없음)-10b981.svg)](#-무중단-업데이트-hot-backend-handoff-및-stable--beta-채널)
[![Donate Tribute](https://img.shields.io/badge/💜_후원하기-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
[![YouTube Demo](https://img.shields.io/badge/YouTube-데모%20영상%20(12개%20언어)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 README 언어 (12):</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_PT_BR.md">Português (BR)</a> ·
  <a href="README_TR.md">Türkçe</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_JA.md">日本語</a> ·
  <strong>한국어</strong>
</p>

> **CrossMem v1.8이 기본 내장된 Google AntiGravity 2.0(Windows, macOS & Linux)용 100% 로컬 모듈형 툴킷.**
> API 키 없이(`0` 키) 설치 즉시 `<50 ms` 크로스 IDE 검색, 12개 언어 UI 번역, `5h/1w` 듀얼 모델 할당량 바, Context X-Ray, 로컬 북마크를 바로 사용할 수 있으며, 무료 Gemini API 키, 로컬 Ollama 또는 구독 CLI를 연결하면 언제든지 **AI 프로젝트 메모리 「크로니클(Chronicle)」**, **채팅 브랜치 및 병합**, **대화형 스마트 `/compact`**까지 확장할 수 있습니다.

---

## 🧭 AntiGravity Features vs CrossMem — 어떤 것을 설치해야 할까요?

- **Google AntiGravity 2.0을 사용 중이신가요?** 여기서 **AntiGravity Features v5.6**을 바로 설치하세요 — [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem)이 **이미 내장**되어 있으며, `(i)` 메뉴에서 Codex / Claude용 CrossMem 설정도 바로 실행할 수 있습니다.
- **OpenAI Codex Desktop / CLI, Claude Code / Desktop 또는 Cursor만 사용**하시나요(AntiGravity 미사용)? 독립형 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem)을 설치하세요 — 동일한 `~/.crossmem/memory.db` 두뇌와 1:1 동일한 UI를 AntiGravity 의존성 없이 사용할 수 있습니다.

## 🖥️ 플랫폼 및 IDE 지원 (솔직한 현황)

| 대상 | 상태 | 세부 정보 |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **실제 검증됨** | 매일 실환경 테스트: 전체 AntiGravity UI, Hot Backend Handoff, 트레이 복원, 제로 WMI `exit_patcher`, Codex Zero-Patch 상단바. |
| **macOS** | ✅ **실제 검증됨** | 60대 이상의 실제 Mac에서 검증됨(`codesign` 재서명 및 `mac_updater.cjs` 제공: [@MrRay57](https://github.com/MrRay57)). *(Codex용 CrossMem 상단바는 `crossmem launch codex` CLI로 실행합니다.)* |
| **Linux** | 🧪 **CI 테스트됨** | 설치 스크립트 및 CrossMem 코어가 `ubuntu-latest`에서 검증됨 *(Codex 데스크톱 앱은 Win/macOS 전용)*. |
| **Google AntiGravity 2.0** | ✅ **실제 검증됨** | 기본 호스트 IDE — 완전한 네이티브 통합. |
| **OpenAI Codex Desktop & CLI** | ✅ **실제 검증됨** | 내장된 CrossMem v1.8이 1:1 동일한 UI, Zero-Patch 상단바 및 공유 프로젝트 메모리를 제공합니다. |
| **Claude Desktop / Claude Code** | 🧪 **베타 — 커뮤니티 테스터 환영!** | JSONL 파서, MCP 및 `/crossmem` 스킬이 구현되어 단위 테스트를 통과했지만, **유료 Claude 구독 환경에서의 실제 라이브 테스트는 아직 진행되지 않았습니다**. Claude 사용자분들은 [Issues](https://github.com/WiseYaroslav28/antigravity-features-v2/issues)에 피드백을 남겨 주세요! |

---

## ⚡ 빠른 설치 (한 줄 명령)

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS & Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 터미널 없이 설치 (채팅 프롬프트 1줄) · 🗑️ 원클릭 깔끔 제거</summary>

**AntiGravity 채팅창에서 프롬프트 1줄로 설치:**
- **Windows:** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Install AntiGravity Features (Toolkit) from https://github.com/WiseYaroslav28/antigravity-features-v2 by running in bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**원클릭 깔끔 제거:** **`(i)` 메뉴 → 정보 → AntiGravity Features 제거…**를 열거나 아래 명령을 실행하세요:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 공식 AntiGravity 업데이트 후 사라졌나요?**  
> 설정, 북마크, API 키 및 `~/.crossmem/memory.db`는 **절대 삭제되지 않습니다**. AntiGravity를 열고 MCP 서비스가 `app.asar.patched`를 준비할 때까지 약 30초 기다린 뒤, **시스템 트레이에서 AntiGravity를 완전히 종료**(트레이 아이콘 우클릭 → **Quit**)하고 다시 열면 자동으로 자가 복구됩니다.

---

## 🔍 1. 유연한 4계층 크로스 IDE 검색 (`Ctrl+Shift+F` / `⌘⇧F`)

**기본 검색보다 뛰어난 이유:** 스크롤백을 헤매거나 에이전트가 원본 로그를 `grep`하며 구독 턴을 낭비하는 것을 지켜볼 필요 없이, `Ctrl+Shift+F`(`⌘⇧F`)만 누르면 **AntiGravity, Codex, Claude의 모든 대화를 `<50 ms` 만에 검색**할 수 있습니다. 내장된 **Narrow-First `SKILL.md`**는 에이전트가 **현재 채팅 → 현재 프로젝트 → 선택한 외부 IDE** 순으로 좁혀서 검색하도록 안내해 불필요한 노이즈를 줄여줍니다.

![AntiGravity Features v5.6 검색 (ko)](../assets/previews/ko/search.webp)
*`전체 / 프로젝트 / 이 채팅` 범위, `AGY · Codex · Claude` 다중 선택, 화자 필터(`나 / AI`), 서브에이전트 토글을 지원하는 AntiGravity 내 `<50 ms` 즉시 검색.*

### 검색 계층 확장 및 조합 방법
- **기본값 (`0` 키, `100%` 오프라인):** 형태소 어간 추출을 지원하는 **1계층 (`SQLite FTS5 BM25+`)** + 같은 파일, 심볼 또는 `conversation://` 링크를 다룬 채팅들을 연결하는 **2계층 (`관계 그래프`, ~3 ms)**.
- **+ 3계층 — 시맨틱 AI 벡터 (활성화 전 `0 MB`):** 모든 IDE가 공유하는 **단일 PC 인덱스**로 의미와 유의어 기반 아이디어 검색:
  - **100% 오프라인 CPU:** `ONNX` (`EmbeddingGemma 2` `180 MB` / `BGE-M3 1024d` `545 MB`)
  - **100% 오프라인 GPU:** `Ollama` (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`, `mxbai-embed-large`)
  - **클라우드 API:** `Gemini API` (`gemini-embedding-001`, 768차원)
- **+ 4계층 — 정밀 리랭크 (Precision Rerank):** 상위 12개 결과를 **무료 `Gemini Decision` (`~0.3초`, 출력 토큰 `0`)**, **100% 오프라인 `Ollama`**, 또는 빠른 **`API LLM`**으로 재정렬(`5h/1w` CLI 할당량은 절대 소모하지 않음).
- **IDE별 제어 및 엄격한 프라이버시:** 각 IDE마다 모든 계층을 개별 토글(`모든 IDE에 적용` 원클릭 지원)하거나, 엄격한 단일 앱 격리가 필요할 때 외부 IDE를 언제든 끌 수 있습니다.

![AntiGravity Features v5.6 검색 설정 (ko)](../assets/previews/ko/search-settings.webp)
*IDE별 검색 프로필, 교체 가능한 `ONNX CPU / Ollama GPU / Gemini API` 벡터 인덱스, `Decision / Ollama / API` 리랭킹 및 크로스 IDE 범위 제어.*

---

## 🧠 2. 프로젝트 메모리 「크로니클(Chronicle)」, 네이티브 프로젝트 및 채팅 브랜치

**매 세션마다 새로 시작하는 것보다 뛰어난 이유:** 새 채팅을 열 때마다 아키텍처 규칙은 잊혀지고, 길어진 스레드에서는 도구 로그 아래로 핵심 결정이 파묻힙니다. 내장된 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) 기반의 **크로니클(Chronicle)**은 **토큰 효율적인 3개 평면**(`포커스` 전체 L3 사실 · `배경` 1–2줄 요약 · `나중에` 제목만 `~0` 토큰 · `보관함` `0` 토큰, 과거 주제를 다시 언급하는 순간 자동 복원)으로 살아 있는 프로젝트 카드를 유지합니다. 델타 훅은 변화가 없는 턴에서 **추가 토큰 0**을 주입하며, 매 최종 응답 후 카드를 업데이트하되 임시 작업을 스스로 고정하지 않습니다.

![크로니클 메모리 및 상세 툴팁](../assets/previews/ko/chronicle.webp)
*AntiGravity 내 프로젝트 메모리 서랍 — 네이티브 프로젝트 선택기, 포커스/배경/나중에 평면, 격리된 채팅 브랜치, 모든 설정에 제공되는 쉬운 `?` 툴팁.*

### 멀티 폴더 프로젝트, 프라이빗 실험 및 크로스 IDE 워크플로에 최적화
- **네이티브 IDE 프로젝트 엔티티 (Project ID 기준):** 실제 AntiGravity(`agy:<uuid>`) 및 Codex(`codex:<uuid>`) 프로젝트를 직접 인식하여 **0개 폴더**, **멀티 폴더**, 그리고 **같은 폴더를 공유하는 여러 개별 프로젝트**를 충돌 없이 지원합니다.
- **엄격한 단독 채팅 격리 (`🔒 단독 채팅`):** 프로젝트가 없는 채팅은 유출 없이 각 채팅별로 완전 격리됩니다. 어떤 단독 채팅이든 프로젝트에 연결(`manual_project_lock = 1`)하거나 **「🚀 프로젝트 채팅으로 이동」**을 클릭할 수 있습니다(공식 `CreateConversation` / 무손실 Handoff 사용 — AntiGravity의 바이너리 `.db`/Protobuf 파일을 절대 변경하지 않음).
- **채팅 브랜치 및 「↗ 브랜치 병합 (N)」:** 공유 프로젝트 메모리를 건드리지 않고 프라이빗 **채팅 브랜치**에서 과감한 가설을 실험하세요. 준비되면 **「↗ 브랜치 병합」**을 눌러 겹치는 항목을 검토하고 카드마다 개별 해결(`프로젝트 카드 교체`, `둘 다 유지`, `프로젝트 카드 유지`, `건너뛰기`)할 수 있으며 전체 리비전 기록이 보존됩니다.

![브랜치 병합 및 충돌 해결](../assets/previews/ko/branch-merge.webp)
*채팅 브랜치 충돌 검토 — 변경된 모든 카드를 나란히 비교하고 병합 전에 교체, 둘 다 유지, 프로젝트 유지 또는 건너뛰기를 선택합니다.*

- **Codex 및 Claude에서 1:1 동일한 UI:** Codex Desktop이나 Claude Code 안에서도 완전히 똑같은 프로젝트 메모리, 검색, `/compact` 인터페이스를 열 수 있습니다 — 해당 IDE의 활성 채팅에만 엄격히 바인딩됩니다(크로스 IDE 유출 0).

![CrossMem 1:1 통합 UI](../assets/previews/ko/crossmem-unified.webp)
*OpenAI Codex Desktop 내부에서 네이티브로 실행되는 1:1 고정 상단바 CrossMem v1.8 UI.*

### 크로니클 구동 방식 (원하는 트레이드오프 선택)
- **무료 & IDE 할당량 `0%`:** 무료 Google Gemini API 키 풀(`gemini-decision-1` 레이더 + SSE 실시간 하트비트 스트리밍 + `408/503` 자동 쿨다운).
- **100% 오프라인 프라이버시:** 로컬 **`Ollama` / `LM Studio`** — 단 1바이트도 PC 밖으로 나가지 않습니다.
- **API 키 불필요:** 실시간 모델 자동 탐색을 지원하는 **구독 CLI (`agy`, `codex`, `claude`, `gemini`)**.
- **콤보 탠덤 *(추천)*:** 무료 `gemini-decision-1`이 `~0.4초` 만에 노이즈를 걸러내고(IDE 할당량 `0%`), 가장 강력한 CLI/API 모델은 핵심 아키텍처 턴에서만 깨어납니다.

---

## ✂️ 3. 스마트 `/compact` 및 Context X-Ray (`<4 ms`)

**기본 `/compact`보다 뛰어난 이유:** 내장 자동 압축은 내부적으로 대화를 조용히 요약하면서 정작 아직 필요한 제약 조건이나 버그 세부 사항을 자주 날려버립니다.
- **실시간 Context X-Ray (`<4 ms`):** 컴팩트 상단바 게이지(`[ ▓▓▓░░ 24% ]`) + 구성 분석(`기본 / 채팅 / 도구 / 미디어`), 활성 모델, 캐시 적중률 및 사용자 지정 경고 임계값(`50%–95%`).
- **대화형 스마트 `/compact`:** 원자적 핵심 논점 **+ 지연 미디어 `L0` 설명**(스크린샷, PDF, 오디오)을 추출해 주제별로 **`전체 유지 / 1줄 요약 / 제외`**를 실시간 절감률 미리보기(`75–89%`)와 함께 선택한 뒤, AntiGravity 기본 `/compact`를 깔끔하게 실행하거나 새 채팅용 무손실 **Handoff** 브리핑을 복사합니다.
- **교체 가능한 AI 백엔드:** 무료 Gemini API 키(IDE 할당량 `0%`), 100% 오프라인 Ollama, OpenAI/Anthropic API 또는 구독 CLI로 실행할 수 있습니다.

---

## 🌍 4. 12개 언어, `5h/1w` 할당량, 채팅 북마크 및 데일리 UX

- **12개 언어 네이티브 IDE 번역 (`0` 키):** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO`(로케일당 `9,270+` UI 및 플러그인 용어, OS 자동 감지, IndexedDB 지연 로딩).
- **항상 보이는 `5h / 1w` 모델 할당량 바** (제공: [@BasimovIF-AI](https://github.com/BasimovIF-AI)): 모델 선택기 바로 옆에 `agy usage --json` 기반 실시간 에메랄드(`5h`) + 인디고(`1w`) 할당량 바를 표시하며, 모델 전환 시 즉시 동기화됩니다.
- **[@Vldmrkh](https://github.com/Vldmrkh)** — Claude Code `Stop` 훅 수정([crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)) 및 **Kiro IDE** 증분 파서([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)).
- **커뮤니티 진단 및 아이디어:** **[@DiMaSta16](https://github.com/DiMaSta16)**(Remote-SSH `remoteWindowSecurity.js` 분석, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)), **[@Soodoqie](https://github.com/Soodoqie)**([Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)), **[@kuko21061-prog](https://github.com/kuko21061-prog)**([Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)), **Nilesh Sharma**(`maxChars`).
- **로컬 채팅 북마크 (`🔖`):** 커서 옆에서 어떤 메시지든 인라인 라벨과 함께 고정해 원클릭으로 핵심 결정으로 점프할 수 있습니다(채팅별 완전 분리, 시각적 잡음 제로).
- **매일 쓰기 좋은 디테일:** 채팅 너비 프리셋(`Std / 960px / 1200px / Full`), 원클릭 Markdown `.md` 내보내기, **7단계 대화형 UI 투어** + 12개 언어 로컬 `/guide`, **AntiGravity Wrapped 2026**(13개 로컬 스토리 슬라이드 + 프라이버시 안전 PNG 카드), 멀티 모니터 창 위치 기억, Windows 트레이 복원, macOS `codesign` 및 `mac_updater.cjs`.

<details>
<summary>✨ 갤러리: 「새 소식」 Spotlight, 12개 언어 미리보기 및 YouTube 둘러보기</summary>

![「새 소식」 Spotlight v5.4](../assets/preview-spotlight-v54.png)

![다국어 현지화 RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![다국어 현지화 KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![YouTube에서 둘러보기 시청 (12개 언어)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🤖 모델 허브 및 바로 쓰는 4가지 엔진 프리셋

**`(i) → 모델`**을 열어 엔진을 자유롭게 조합하세요(모든 API 키는 `0600` 권한으로 로컬 보관되며, Gemini/Gemma는 `:streamGenerateContent?alt=sse` 실시간 하트비트 스트리밍과 `408/503` 자동 쿨다운을 사용합니다):

![모델 허브 및 CLI 구독](../assets/previews/ko/models-cli.webp)
*무료 Gemini API 풀, 100% 오프라인 Ollama, 실시간 구독 CLI 자동 탐색 및 탠덤 작업 라우팅을 지원하는 모델 허브.*

| 프리셋 | 연결 항목 | IDE 할당량 소모 | 제공 기능 |
| :--- | :--- | :---: | :--- |
| **1. 제로키 오프라인** *(기본값)* | 없음 | `0%` | 12개 언어 UI, `5h/1w` 할당량 바, `<50 ms` FTS5 + 그래프 검색, ONNX 벡터(선택), Context X-Ray, 북마크, Wrapped 2026. |
| **2. 무료 클라우드 (`0%` IDE 할당량)** | 무료 Google Gemini API 키 | **`0%`** | 위 모든 기능 + 크로니클 프로젝트 메모리, 스마트 `/compact`, `~0.3초` Decision 리랭크, SSE 실시간 하트비트 및 멀티 키 풀. |
| **3. 100% 프라이빗 로컬 PC** | 로컬 `Ollama` / `LM Studio` | `0%` | 풀 AI 메모리, GPU 시맨틱 벡터(`bge-m3`/`qwen3-embedding`), 오프라인 리랭크 및 스마트 `/compact` — **외부 전송 0바이트**. |
| **4. 콤보 탠덤 *(추천)*** | 무료 `Gemini Decision` + 구독 CLI 또는 API | 최소 | 무료 `0.4초` 레이더가 필터링과 리랭킹을 맡고, 가장 강력한 CLI/API 모델은 중요한 턴에만 동작합니다. |

---

## 🔄 무중단 업데이트 (Hot Backend Handoff) 및 Stable / Beta 채널

- **Hot Backend Handoff (재시작 없음):** 백엔드(`index.js`) 및 내장 CrossMem 업데이트가 로컬 HTTP 데몬을 통해 실시간 인계됩니다(`~0.7초`, 좀비 프로세스 없음, MCP stdio 연결 유지) — 백엔드 업데이트 시 **IDE를 재시작할 필요가 없습니다**.
- **Stable vs Beta 채널:** 기본적으로 모든 사용자는 **Stable**(`main`)에 머뭅니다. **`정보 → Beta 업데이트 (얼리 액세스)`**를 켜면 `beta` 프리릴리스(GitHub Releases에도 `Pre-release` 표시)를 미리 받아볼 수 있습니다.
- **조용한 Spotlight 정책:** **`✨ 새 소식`**은 언제든 정보 메뉴에서 다시 열 수 있으며, 버그 수정·베타·설치 첫날에는 팝업으로 방해하지 않습니다.

---

## 🔒 프라이버시, 보안 및 아키텍처

- **100% 로컬, 텔레메트리 제로, 프록시 제로:** 클라우드 DB 없음, OAuth/계정 가로채기 없음, `eval`/`new Function` 없음 — Origin/CSRF 검사 및 자동 시크릿 마스킹이 적용된 로컬 전용 `127.0.0.1` 서버만 실행됩니다.
- **AntiGravity 채팅 DB 읽기 전용:** AntiGravity의 바이너리 `.db` 또는 Protobuf 대화 파일을 절대 수정하지 않습니다. 비공개 취약점 제보는 [`SECURITY.md`](../SECURITY.md)를 참고하세요.

<details>
<summary>🗂️ 리포지토리 구조 맵</summary>

| 파일 / 폴더 | 역할 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | `localization_injected.js`를 조립하는 무의존성 모듈형 UI 빌더(`version.json` 동기화). |
| [`locales/`](../locales/) | 지연 로딩되는 11개 언어 팩(각 `9,270+` 용어). |
| [`index.js`](../index.js) | 로컬 MCP 서버, Hot Backend Handoff 데몬, Stable/Beta 자동 업데이터, Context X-Ray, 검색 및 CrossMem API(`127.0.0.1:39228`). |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | 내장 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) 브리지(네이티브 프로젝트, 브랜치 병합, 크로니클, 스마트 `/compact`, CLI 풀, 통합 Core Daemon). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | 관계 그래프, 선택형 ONNX 벡터, BYOK `gemini-decision-1` 멀티모달 클라이언트. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | V8 검증을 거친 안전한 `app.asar` 패처, 제로 WMI 트레이 종료 스와퍼, Google 서명 검증 macOS 업데이터. |

</details>

---

## 💜 후원 및 지원

**AntiGravity Features (Toolkit)**가 매일 시간을 아껴주고 있다면 ⭐ **GitHub Star**를 눌러주시거나 개발을 후원해 주세요:

[![Tribute Web으로 후원](https://img.shields.io/badge/💳_은행_카드_(글로벌_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Telegram으로 후원](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_카드-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 은행 카드 (Web):** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram (카드 및 Telegram Stars):** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 암호화폐 (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 제작자 및 기여자

제작: **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — macOS 지원, `codesign` 재서명, [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), Wrapped 2026 아이디어 및 CDN 캐시 수정.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — `agy usage --json` 기반 상시 표시 `5h / 1w` **모델 할당량 표시기** ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) 및 Windows 제로 WMI `exit_patcher.cjs` CPU 수정 ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

[MIT License](../LICENSE) 라이선스로 배포됩니다.
