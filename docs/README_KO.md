# 🚀 AntiGravity Features (Toolkit) v5.6 — Google AntiGravity 2.0을 위한 다국어·크로스 IDE 메모리 및 AI 생산성 스위트

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.6.0-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.8.0-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-빠른-설치-한-줄-명령)
[![Languages](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#-12개-언어-7단계-투어-할당량-hud-및-wrapped-2026)
[![Hot Backend Handoff](https://img.shields.io/badge/Updates-Hot%20Backend%20Handoff%20(0%20Restart)-10b981.svg)](#-무중단-업데이트hot-backend-handoff-및-stable--beta-채널)
[![Donate Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20Languages)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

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

> **Google AntiGravity 2.0(Windows, macOS & Linux)을 위한 가볍고 100% 로컬로 동작하는 모듈형 UI, 크로스 IDE 메모리 및 AI 생산성 스위트.**
> **API 키 없이(0 키)** 설치 즉시 바로 사용할 수 있으며(12개 언어, `<50 ms` 크로스 IDE 검색, `5h/1w` 할당량 바, Context X-Ray, 북마크, Wrapped 2026), 무료 Google Gemini API 키, 구독 CLI 또는 로컬 Ollama를 연결하는 순간 **AI 프로젝트 메모리 「크로니클(Chronicle)」**, **채팅 브랜치 및 충돌 병합**, **스마트 `/compact`**, **멀티 모델 / 구독 CLI 탠덤** 기능까지 즉시 열립니다.

---

## 🧭 목차
1. [빠른 설치 (한 줄 명령)](#-빠른-설치-한-줄-명령)
2. [설치 즉시 사용 가능 (0 키) vs 선택형 AI 기능](#-설치-즉시-사용-가능-0-키-vs-선택형-ai-기능)
3. [실시간 인터페이스 미리보기 (v5.6 + CrossMem v1.8)](#-실시간-인터페이스-미리보기-v56--crossmem-v18)
4. [프로젝트 메모리 「크로니클(Chronicle)」, 네이티브 프로젝트 및 채팅 브랜치](#-프로젝트-메모리-크로니클chronicle-네이티브-프로젝트-및-채팅-브랜치)
5. [Codex 및 Claude에서의 1:1 통합 경험 (CrossMem v1.8)](#-codex-및-claude에서의-11-통합-경험-crossmem-v18)
6. [모델 허브, 실시간 CLI 구독 및 SSE 하트비트](#-모델-허브-실시간-cli-구독-및-sse-하트비트)
7. [스마트 `/compact` 및 Context X-Ray](#-스마트-compact-및-context-x-ray)
8. [4계층 하이브리드 채팅 검색 (`Ctrl+Shift+F`)](#-4계층-하이브리드-채팅-검색-ctrlshiftf--f)
9. [12개 언어, 7단계 투어, 할당량 HUD 및 Wrapped 2026](#-12개-언어-7단계-투어-할당량-hud-및-wrapped-2026)
10. [무중단 업데이트(Hot Backend Handoff) 및 Stable / Beta 채널](#-무중단-업데이트hot-backend-handoff-및-stable--beta-채널)
11. [개인정보 보호, 보안 및 아키텍처](#-개인정보-보호-보안-및-아키텍처)
12. [후원, 기여자 및 라이선스](#-후원-및-지원)

---

## ⚡ 빠른 설치 (한 줄 명령)

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS 및 Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 터미널 없이 설치하고 싶다면? AntiGravity 채팅창에 프롬프트 1줄만 붙여넣으세요</summary>

- **Windows:** `PowerShell에서 다음 명령어를 실행해 https://github.com/WiseYaroslav28/antigravity-features-v2 의 AntiGravity Features (Toolkit)을 설치해 줘: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `bash에서 다음 명령어를 실행해 https://github.com/WiseYaroslav28/antigravity-features-v2 의 AntiGravity Features (Toolkit)을 설치해 줘: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

</details>

<details>
<summary>🗑️ 원클릭 깔끔한 제거</summary>

**`(i)` 메뉴 → 정보 → AntiGravity Features 제거…**를 열거나 다음 명령어를 실행하세요:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 공식 AntiGravity 업데이트(예: `44.9.1`) 후 플러그인이 사라졌나요?**  
> 설정, 북마크, API 키 및 `~/.crossmem/memory.db`는 **절대 삭제되지 않습니다**. AntiGravity를 열고 백그라운드 MCP 서비스가 `app.asar.patched`를 준비할 때까지 약 30초간 기다린 뒤, **시스템 트레이에서 AntiGravity를 완전히 종료**(트레이 아이콘 우클릭 → **종료 / Quit**)하고 다시 실행하면 자동으로 복구됩니다.

---

## 🚦 설치 즉시 사용 가능 (0 키) vs 선택형 AI 기능

| 모듈 / 기능 | 기본값 | API 키 / AI 필요 여부 | Node.js |
| :--- | :---: | :---: | :---: |
| **12개 언어 UI 현지화** (로케일당 `9,270+` 용어, OS 자동 감지) | ✅ **켜짐** | 불필요 (`0` 키) | `20+` |
| **`agy usage --json` 기반 듀얼 `5h / 1w` 모델 할당량 바** ([@BasimovIF-AI](https://github.com/BasimovIF-AI) 기여) | ✅ **켜짐** | 불필요 (`0` 토큰) | `20+` |
| **유연한 크로스 IDE 검색** (`Ctrl+Shift+F`: `전체 / 프로젝트 / 현재 채팅` + 다중 선택 `AGY · Codex · Claude` + `FTS5` + 관계 그래프) | ✅ **켜짐** | 불필요 (`0` 키) | `20+` *(크로스 IDE `22.5+`)* |
| **Context X-Ray**, **북마크**, **채팅 너비**, **원클릭 MD 내보내기** | ✅ **켜짐** | 불필요 (`0` 키) | `20+` |
| **7단계 인터랙티브 UI 투어** + **로컬 `/guide`** + **Wrapped 2026** | ✅ **켜짐** | 불필요 (`0` 키) | `20+` |
| **Hot Backend Handoff** + **Stable / Beta 채널 전환기** | ✅ **켜짐** | 불필요 (`0` 키) | `20+` |
| **프로젝트 메모리 「크로니클(Chronicle)」 (BETA)** — 네이티브 프로젝트, 채팅 브랜치, 충돌 병합, 델타 훅 | ⚪ **선택 활성** | 🤖 무료 Gemini API (IDE 할당량 `0%`), CLI 또는 Ollama | `>= 22.5.0` |
| **스마트 `/compact` (BETA)** — AI 핵심 논점 분류, 미디어 `L0` 요약 및 무손실 Handoff | ⚪ **선택 활성** | 🤖 무료 Gemini API, CLI, Ollama, OpenAI 또는 Claude | `>= 22.5.0` |
| **시맨틱 벡터 및 리랭크** (`ONNX CPU` / `Ollama GPU` / `Gemini API` + `Decision / Ollama / API LLM` 리랭크, IDE별 프로필) | ⚪ **선택 활성** | ONNX/Ollama는 불필요 (활성화 전까지 `0 MB`) | `20+` |

---

## 🖼️ 실시간 인터페이스 미리보기 (v5.6 + CrossMem v1.8)

*(아래의 모든 미리보기는 개인 데이터가 전혀 없는 깨끗한 합성 데모 워크스페이스에서 실시간으로 렌더링되었습니다.)*

### 프로젝트 메모리 「크로니클(Chronicle)」 + 모든 설정의 상세 `?` 호버 툴팁
![크로니클 메모리 및 상세 툴팁](../assets/previews/ko/chronicle.webp)

### 유연한 4계층 하이브리드 검색 (`Ctrl+Shift+F`: `전체 / 프로젝트 / 현재 채팅` + `AGY · Codex · Claude`)
![AntiGravity Features v5.6 Search (ko)](../assets/previews/ko/search.webp)

### 2단계: 채팅 브랜치 병합 및 충돌 항목별 해결
![브랜치 병합 및 충돌 해결](../assets/previews/ko/branch-merge.webp)

### 모델 허브, 실시간 CLI 구독 및 탠덤 작업 라우팅
<table><tr><td width="50%"><img src="../assets/previews/ko/search-settings.webp" alt="AntiGravity Features v5.6 Search Settings (ko)" /></td><td width="50%"><img src="../assets/previews/ko/models-cli.webp" alt="모델 및 CLI 구독" /></td></tr></table>

### Codex 및 Claude 내부의 1:1 통합 CrossMem v1.8 UI (고정 상단바)
![CrossMem 1:1 통합 UI](../assets/previews/ko/crossmem-unified.webp)

<details>
<summary>✨ 스포트라이트 「v5.4 + CrossMem v1.7 새로운 기능」, 다국어 UI 및 데모 영상 (12개 언어)</summary>

![v5.4 새로운 기능 스포트라이트](../assets/preview-spotlight-v54.png)

![다국어 현지화 RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![다국어 현지화 KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![YouTube에서 전체 데모 영상 보기 (12개 언어)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🧠 프로젝트 메모리 「크로니클(Chronicle)」, 네이티브 프로젝트 및 채팅 브랜치

내장된 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem)(`~/.crossmem/memory.db`, SQLite WAL)을 기반으로 동작하는 크로니클은 컨텍스트 창을 부풀리지 않으면서도 세션 간 지속적이고 구조화된 프로젝트 메모리를 유지합니다:

- **프로젝트 ID 기반 네이티브 IDE 프로젝트 레지스트리:** AntiGravity(`~/.gemini/config/projects/*.json` + `conversation_summaries.db`를 통한 `agy:<uuid>`)와 Codex(`.codex-global-state.json`을 통한 `codex:<uuid>`)에서 네이티브 프로젝트 엔티티를 직접 읽어옵니다. **0-폴더 프로젝트**, **다중 폴더 프로젝트**, 그리고 **같은 폴더를 공유하는 서로 다른 프로젝트**를 모두 지원합니다(같은 IDE 내부의 두 개별 프로젝트를 절대 하나로 병합하지 않음). 임시 Codex 스크래치 디렉터리(`new-chat-*`, 순수 UUID)는 자동으로 숨겨집니다.
- **크로스 IDE 자동 연결 및 수동 연결:** 겹치는 경로나 일치하는 Git remote를 기준으로 오직 **서로 다른 IDE 간에만**(`AntiGravity ↔ Codex ↔ Claude`) 일치하는 프로젝트를 자동 연결하며, 프로젝트 서랍 내에서 수동 **연결 / 연결 해제** 제어도 제공합니다.
- **엄격한 독립 채팅 격리 (`🔒 독립 채팅`):** 프로젝트에 속하지 않은 채팅(`global-unassigned` / `outside-of-project`)은 기본적으로 채팅별로 엄격하게 격리되어 채팅 간 누출이나 유령 외부 IDE 배지가 전혀 발생하지 않습니다. 모든 독립 채팅을 기존 또는 새 0-폴더 프로젝트에 연결(`manual_project_lock = 1`)하거나 **「🚀 프로젝트 채팅으로 이동」**을 클릭할 수 있습니다(공식 `ConversationService/CreateConversation`을 사용하거나 무손실 Handoff 브리프를 복사하며, **AntiGravity의 바이너리 `.db`/Protobuf 파일은 절대 수정하지 않습니다**).
- **채팅 브랜치 및 「↗ 브랜치 병합 (N)」:** 모든 실제 프로젝트 내에서 실험적인 작업을 **채팅 브랜치**로 격리할 수 있습니다. 준비되면 **「↗ 브랜치 병합 (N)」**을 클릭해 중복 및 충돌을 미리 보고 각 카드를 개별적으로 해결(`프로젝트 카드 교체`, `둘 다 유지`, `프로젝트 카드 유지` 또는 `건너뛰기`)하며 전체 리비전 이력과 `supersedes` 링크를 보존합니다.
- **3-평면 무손실 메모리 및 델타 주입:** `포커스`(전체 L3 핵심 사실·목표·파일) · `배경`(1–2줄 요약) · `나중에`(제목만, `~0` 토큰) · `아카이브`(`0` 토큰, 언급 시 자동 복원). 변경이 없는 턴에는 **추가 토큰을 0개**만 주입하며, `Stop` 훅이 거의 실시간으로 카드를 갱신합니다. 자동 결정화 로직은 카드를 **절대 임의로 고정하지 않습니다**.
- **풍부한 `?` 호버 / 포커스 툴팁:** 크로니클 서랍의 모든 설정(`기록 + 에이전트에 전송`, `매 턴`, `세션 시작`, `최대 3초 대기`, `기록만`, `전체 기록에서 생성`, `일시 중지`, `채팅 브랜치`, `브랜치 병합`)에는 기능, 비용 및 요구 사항을 명확하게 설명하는 현지화된 `?` 툴팁이 제공됩니다.

---

## 🔗 Codex 및 Claude에서의 1:1 통합 경험 (CrossMem v1.8)

AntiGravity, Codex Desktop, Claude Desktop/Code 사이를 인지적 전환 부담 없이 오가며 작업하세요:
- **고정 상단바를 갖춘 1:1 동일 UI:** CrossMem의 MCP App(SEP-1865), Sidecar 및 WebUI가 하나의 통합 엔진을 공유하며 AntiGravity Features의 상단바(`🔍 검색 · 📝 메모리 · ✂️ /compact · 🖼️ 미디어 · ⚙️ 메뉴 · ✨ · 12개 언어`)를 그대로 재현합니다.
- **엄격한 활성 채팅 바인딩:** Codex나 Claude 안에서 열면 CrossMem이 해당 IDE의 현재 활성 대화와 프로젝트에만 엄격하게 바인딩됩니다 — **AntiGravity의 활성 훅 세션이 Codex로 누출되는 일은 절대 없습니다**.
- **원클릭 실행:** Codex에서는 `$crossmem` 스킬 카드 또는 `/prompts:crossmem`, Claude에서는 `/crossmem`으로 즉시 실행합니다.

---

## 🤖 모델 허브, 실시간 CLI 구독 및 SSE 하트비트

**`(i) → 모델`**을 열어 원하는 엔진 조합을 자유롭게 연결하세요(API 키는 `0600` 권한으로 로컬에만 엄격히 저장됩니다):

| 엔진 | IDE 할당량 사용 | 강점 | 최적 활용 |
| :--- | :---: | :--- | :--- |
| **오프라인 모드** *(기본값)* | `0%` | `<50 ms` 검색, 관계 그래프, 12개 언어, 할당량 바 | 설치 직후 모든 사용자 |
| **무료 Google Gemini API (BYOK)** | **IDE 할당량 `0%`** | 멀티 키 풀, 태평양 표준시 `RPD / RPM` 추적기, 자동 캐스케이드(`3.5 Flash Lite → 3.1 Flash Lite → Gemma 4`) + `gemini-decision-1`(출력 `0` 토큰) | 크로니클 및 `/compact`용 최고의 무료 구성 |
| **OpenAI 호환 / 로컬 PC / Anthropic** | IDE 할당량 `0%` | Ollama, LM Studio, OpenRouter, NVIDIA NIM, DeepSeek, Claude API | 프라이버시 우선 로컬 실행 또는 커스텀 클라우드 |
| **구독 CLI (`agy`, `codex`, `claude`, `gemini`)** | 로컬 `5h/1w` 할당량 사용 | 실시간 모델 자동 탐색(오래된 하드코딩 ID 제거) + 웜 브로커 풀 | API 키 없이 최고 수준의 추론 품질 확보 |
| **콤보 탠덤 *(권장)*** | 최소 | 무료 `gemini-decision-1`이 레이더/필터링 수행(`0.4s`, IDE 할당량 `0%`), 강력한 CLI/API는 의미 있는 턴에만 실행 | 속도, 정확도, 할당량 효율의 최적 균형 |

- **SSE 실시간 하트비트 스트리밍 (`:streamGenerateContent?alt=sse`):** 청크가 계속 수신되는 한 긴 Gemini/Gemma 응답도 끊기지 않고 유지되며, 실제로 멈춘 요청만 빠르게 중단하고 즉시 대체 모델로 전환합니다.
- **자동 `408 / 503` 쿨다운:** 과부하 상태인 모델은 자동으로 쿨다운에 들어가고 캐스케이드 내 다음 정상 모델로 매끄럽게 라우팅됩니다.

---

## ✂️ 스마트 `/compact` 및 Context X-Ray

- **로컬 Context X-Ray (`<4 ms`):** 선택형 상단바 미니 게이지(`[ ▓▓▓░░ 24% ]`) + 항목별 분석(`기본 / 채팅 / 도구 / 미디어`), 활성 모델, 캐시 적중률 및 사용자 지정 자동 알림(`50%–95%`).
- **스마트 `/compact` (BETA):** 연결된 AI 엔진으로 대화를 분석해 원자적 핵심 논점과 링크가 포함된 지연 로딩 미디어 `L0` 설명을 추출하고, 주제별로 `전체 유지 / 1줄 요약 / 제외`를 선택한 뒤 AntiGravity 네이티브 `/compact` 필을 깔끔하게 트리거하거나 새 채팅용 무손실 **Handoff** 프롬프트를 복사합니다.

---

## 🔍 4계층 하이브리드 채팅 검색 (`Ctrl+Shift+F` / `⌘⇧F`)

- **`Ctrl+Shift+F` 안에서 유연한 다중 범위 & 다중 IDE 필터 제공:** **`전체 채팅 | 프로젝트 | 현재 채팅`** 간을 매끄럽게 전환하고 원하는 IDE 조합(**`AGY · Codex · Claude`**)을 다중 선택하며, **`전체 | 나 | AI`** + **`☑ 서브에이전트`** 필터와 외부 Codex/Claude 턴 컨텍스트 인라인 미리보기·복사를 지원합니다.
- **IDE별 검색 프로필 + PC 공유 벡터 인덱스:** `BM25+`, `그래프`, `AI 벡터`, `리랭크`를 IDE별로 독립 구성하고 **`모든 IDE에 적용`**으로 일괄 반영할 수 있으며, 기기 전체의 단일 공유 벡터 인덱스와 에이전트용 **Narrow-First** `SKILL.md` 가이드를 기반으로 동작합니다.
1. **1계층 — SQLite `FTS5 BM25+` (~15–50 ms):** 항상 활성화, RU/EN 어간 추출, 크로스 IDE 통합 검색(`AntiGravity + Codex + Claude`).
2. **2계층 — 로컬 관계 그래프 (~3 ms):** 편집된 파일, 코드 심볼 및 `conversation://` 인용을 기준으로 관련 세션을 연결합니다.
3. **3계층 — 선택형 시맨틱 벡터 (`ONNX CPU` / `Ollama GPU` / `Gemini API`):** 활성화 전까지 `0 MB`; 로컬 `e5-small` / `EmbeddingGemma 300M`, GPU Ollama(`bge-m3`, `qwen3-embedding`, `nomic-embed-text`), 또는 `gemini-embedding-001`(`768d`) 지원.
4. **4계층 — 선택형 정밀 리랭크 (`Decision` / `Ollama 오프라인` / `API LLM`):** `gemini-decision-1`(`~0.3초`, 출력 `0` 토큰), 100% 오프라인 로컬 Ollama, 또는 고속 API LLM으로 상위 12개 후보를 재정렬(`5h/1w` CLI 할당량은 절대 소모하지 않음).

---

## 🌍 12개 언어, 7단계 투어, 할당량 HUD 및 Wrapped 2026

- **OS 자동 감지 12개 언어:** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO`(로케일당 `9,270+` UI 및 플러그인 용어, IndexedDB 지연 로딩).
- **7단계 인터랙티브 UI 투어** + 12개 언어 전체를 지원하는 로컬 **`/guide`** 핸드북.
- **듀얼 `5h / 1w` 모델 할당량 바** ([@BasimovIF-AI](https://github.com/BasimovIF-AI) 기여): 모델 선택기 옆에 상시 표시되는 에메랄드 `5h` + 인디고 `1w` 바, 모델 전환 시 즉시 동기화.
- **채팅 생산성:** 너비 프리셋(`Std / 960px / 1200px / Full`), 모든 턴에 호버 북마크, 원클릭 Markdown `.md` 내보내기, 다중 모니터 창 위치/크기 유지, Windows 트레이 복원, macOS `codesign` 및 `mac_updater.cjs`.
- **AntiGravity Wrapped 2026:** 100% 로컬에서 동작하는 13장의 인터랙티브 연간 회고 스토리 슬라이드 + 개인정보가 보호되는 `1080×1920 PNG` 공유 카드.

---

## 🔄 무중단 업데이트(Hot Backend Handoff) 및 Stable / Beta 채널

- **Hot Backend Handoff:** `v5.4`부터 백엔드(`index.js`)와 내장 CrossMem 업데이트가 내부 HTTP 데몬을 통해 실시간으로 인계됩니다(약 0.7초, 좀비 프로세스 0, MCP stdio 연결 유지) — **백엔드 업데이트를 위해 IDE를 재시작할 필요가 없습니다!**
- **Stable vs Beta 채널:** 기본적으로 모든 사용자는 **Stable**(`main`) 채널을 유지합니다. **`정보 → Beta 업데이트(얼리 액세스)`**를 켜면 조기 `beta` 빌드를 받을 수 있습니다(GitHub Releases에서도 Stable `Latest`를 방해하지 않도록 **`Pre-release`**로 배포됨).
- **조용한 스포트라이트 정책:** 주요 기능 하이라이트(`✨ 새로운 기능`)는 정보 메뉴에서 언제든 다시 열 수 있으며, 버그 수정·베타·설치 첫날에는 방해 팝업을 띄우지 않습니다.

---

## 🔒 개인정보 보호, 보안 및 아키텍처

- **100% 로컬, 텔레메트리 0, 프록시 0:** 클라우드 DB 없음, 계정/OAuth 가로채기 없음, `eval`/`new Function` 없음; Origin/CSRF 검증 및 시크릿 마스킹이 적용된 로컬 전용 `127.0.0.1` 서버만 사용.
- **AntiGravity 채팅 데이터베이스 읽기 전용:** AntiGravity의 바이너리 `.db` 또는 Protobuf 대화 데이터를 절대 수정하지 않습니다.

<details>
<summary>🗂️ 저장소 구조</summary>

| 파일 / 폴더 | 역할 |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | `localization_injected.js`를 조립하는 무의존성 모듈형 UI 빌더(`version.json` 자동 동기화). |
| [`locales/`](../locales/) | 지연 로딩되는 11개 언어 팩(각 `9,270+` 용어). |
| [`index.js`](../index.js) | `127.0.0.1:39228`의 로컬 MCP 서버, Hot Backend Handoff 데몬, GitHub Stable/Beta 자동 업데이터, Context X-Ray, 검색 및 CrossMem API. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | 내장 [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) 브리지(네이티브 프로젝트, 브랜치 병합, 크로니클, 스마트 `/compact`, CLI 풀, 통합 Core Daemon). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | 관계 그래프, 선택형 ONNX 벡터 및 BYOK `gemini-decision-1` 멀티모달 클라이언트. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | V8 검증 기반 안전 `app.asar` 패처, 트레이 종료 원자적 교체기, macOS Google 서명 검증 업데이터. |

</details>

---

## 💜 후원 및 지원

**AntiGravity Features (Toolkit)**가 매일 여러분의 시간을 아껴 주고 있다면 ⭐ **GitHub Star**를 눌러 주시거나 개발을 후원해 주세요:

[![Tribute Web으로 후원하기](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Telegram으로 후원하기](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 은행 카드 (웹):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (카드 및 Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 암호화폐 (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 작성자 및 기여자

제작: **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — macOS 지원, `codesign` 재서명, [`mac_updater.cjs`](../mac_updater.cjs)([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), Wrapped 2026 아이디어 및 CDN 캐시 수정.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — `agy usage --json` 기반 상시 표시 `5h / 1w` **모델 할당량 표시기**([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) 및 Windows 제로 WMI `exit_patcher.cjs` CPU 수정([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

[MIT License](../LICENSE)에 따라 배포됩니다.
