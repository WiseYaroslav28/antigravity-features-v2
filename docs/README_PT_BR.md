# 🚀 AntiGravity Features (Toolkit) v5.6 — 12 idiomas, memória cross-IDE e suíte de IA para Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.6.0-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.8.0-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-instalação-rápida-1-linha)
[![Languages](https://img.shields.io/badge/idiomas-12%20(detecção%20automática%20do%20SO)-8b5cf6.svg)](#-12-idiomas-tour-de-7-passos-barras-de-cota-e-wrapped-2026)
[![Hot Backend Handoff](https://img.shields.io/badge/Atualizações-Hot%20Backend%20Handoff%20(sem%20reiniciar)-10b981.svg)](#-atualizações-sem-reinício-hot-backend-handoff-e-canais-stable--beta)
[![Donate Tribute](https://img.shields.io/badge/💜_Apoiar-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)
[![YouTube Demo](https://img.shields.io/badge/YouTube-Demo%20(12%20idiomas)-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

<p align="center">
  <strong>🌐 Idiomas do README (12):</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_ES.md">Español</a> ·
  <a href="README_FR.md">Français</a> ·
  <strong>Português (BR)</strong> ·
  <a href="README_TR.md">Türkçe</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a>
</p>

> **Uma suíte modular leve e 100% local de interface, memória cross-IDE e produtividade com IA para o Google AntiGravity 2.0 (Windows, macOS e Linux).**
> Funciona na hora com **0 chaves de API** (12 idiomas, busca cross-IDE em `<50 ms`, barras de cota `5h/1w`, Raio-X do contexto, favoritos, Wrapped 2026) — e libera a **Memória de Projeto «Chronicle»**, **branches de chat com resolução de conflitos**, **Smart `/compact`** e um **tandem multimodelo / CLI por assinatura** assim que você conecta uma chave gratuita da Google Gemini API, uma CLI por assinatura ou o Ollama local.

---

## 🧭 Sumário
1. [Instalação rápida (1 linha)](#-instalação-rápida-1-linha)
2. [O que funciona na hora (0 chaves) vs. IA opcional](#-o-que-funciona-na-hora-0-chaves-vs-ia-opcional)
3. [Prévias reais da interface (v5.6 + CrossMem v1.8)](#-prévias-reais-da-interface-v56--crossmem-v18)
4. [Memória de Projeto «Chronicle», projetos nativos e branches de chat](#-memória-de-projeto-chronicle-projetos-nativos-e-branches-de-chat)
5. [Experiência compartilhada 1 para 1 no Codex e no Claude (CrossMem v1.8)](#-experiência-compartilhada-1-para-1-no-codex-e-no-claude-crossmem-v18)
6. [Central de Modelos, assinaturas CLI ao vivo e SSE Heartbeat](#-central-de-modelos-assinaturas-cli-ao-vivo-e-sse-heartbeat)
7. [Smart `/compact` e Raio-X do contexto (Context X-Ray)](#-smart-compact-e-raio-x-do-contexto-context-x-ray)
8. [Busca híbrida em 4 camadas nos chats (`Ctrl+Shift+F`)](#-busca-híbrida-em-4-camadas-nos-chats-ctrlshiftf--f)
9. [12 idiomas, tour de 7 passos, barras de cota e Wrapped 2026](#-12-idiomas-tour-de-7-passos-barras-de-cota-e-wrapped-2026)
10. [Atualizações sem reinício (Hot Backend Handoff) e canais Stable / Beta](#-atualizações-sem-reinício-hot-backend-handoff-e-canais-stable--beta)
11. [Privacidade, segurança e arquitetura](#-privacidade-segurança-e-arquitetura)
12. [Apoio, colaboradores e licença](#-apoiar-e-doar)

---

## ⚡ Instalação rápida (1 linha)

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

### macOS e Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

<details>
<summary>🤖 Prefere sem terminal? Cole 1 único prompt diretamente no chat do AntiGravity</summary>

- **Windows:** `Instale o AntiGravity Features (Toolkit) de https://github.com/WiseYaroslav28/antigravity-features-v2 executando no PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Instale o AntiGravity Features (Toolkit) de https://github.com/WiseYaroslav28/antigravity-features-v2 executando no bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

</details>

<details>
<summary>🗑️ Desinstalação limpa em 1 clique</summary>

Abra o menu **`(i)` → Info → Desinstalar AntiGravity Features…**, ou execute:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 Sumiu após uma atualização oficial do AntiGravity (ex.: `44.9.1`)?**  
> Suas configurações, favoritos, chaves de API e o banco `~/.crossmem/memory.db` **nunca são apagados**. Abra o AntiGravity, aguarde ~30 segundos para que o serviço MCP em segundo plano prepare o `app.asar.patched`, depois **feche o AntiGravity completamente pela bandeja do sistema** (clique direito no ícone da bandeja → **Sair**) e abra novamente — a recuperação acontece automaticamente.

---

## 🚦 O que funciona na hora (0 chaves) vs. IA opcional

| Módulo / Recurso | Padrão | Precisa de chave / IA? | Node.js |
| :--- | :---: | :---: | :---: |
| **Localização da interface em 12 idiomas** (`9.270+` termos/idioma, detecção automática do SO) | ✅ **Ativo** | Não (`0` chaves) | `20+` |
| **Barras duplas de cota `5h / 1w`** via `agy usage --json` (por [@BasimovIF-AI](https://github.com/BasimovIF-AI)) | ✅ **Ativo** | Não (`0` tokens) | `20+` |
| **Busca flexível cross-IDE** (`Ctrl+Shift+F`: `Todos / Projeto / Chat atual` + multisseleção `AGY · Codex · Claude` + `FTS5` + grafo de relações) | ✅ **Ativo** | Não (`0` chaves) | `20+` *(cross-IDE `22.5+`)* |
| **Raio-X do contexto**, **Favoritos**, **Largura do chat**, **Exportação `.md` em 1 clique** | ✅ **Ativo** | Não (`0` chaves) | `20+` |
| **Tour interativo de 7 passos** + **`/guide` local** + **Wrapped 2026** | ✅ **Ativo** | Não (`0` chaves) | `20+` |
| **Hot Backend Handoff** + seletor de canais **Stable / Beta** | ✅ **Ativo** | Não (`0` chaves) | `20+` |
| **Memória de Projeto «Chronicle» (BETA)** — projetos nativos, branches de chat, merge de conflitos, hook delta | ⚪ **Opcional** | 🤖 Gemini API gratuita (`0%` da cota da IDE), CLI ou Ollama | `>= 22.5.0` |
| **Smart `/compact` (BETA)** — triagem de teses com IA, resumos de mídia `L0` e Handoff sem perdas | ⚪ **Opcional** | 🤖 Gemini API gratuita, CLI, Ollama, OpenAI ou Claude | `>= 22.5.0` |
| **Vetores semânticos e Rerank** (`ONNX CPU` / `Ollama GPU` / `Gemini API` + Rerank `Decision / Ollama / API LLM`, perfis por IDE) | ⚪ **Opcional** | Não para ONNX/Ollama (`0 MB` até ativar) | `20+` |

---

## 🖼️ Prévias reais da interface (v5.6 + CrossMem v1.8)

*(Todas as prévias abaixo foram capturadas ao vivo em workspaces sintéticos de demonstração — zero dados pessoais.)*

### Memória de Projeto «Chronicle» + tooltips `?` detalhados em cada configuração
![Memória Chronicle e tooltips detalhados](../assets/previews/pt-BR/chronicle.webp)

### Busca híbrida flexível (`Ctrl+Shift+F`: `Todos / Projeto / Este chat` + `AGY · Codex · Claude`)
![AntiGravity Features v5.6 Search (pt-BR)](../assets/previews/pt-BR/search.webp)

### Etapa 2: merge de branch de chat e resolução por conflito
![Merge de branch e resolução de conflitos](../assets/previews/pt-BR/branch-merge.webp)

### Central de Modelos, assinaturas CLI ao vivo e roteamento em tandem
<table><tr><td width="50%"><img src="../assets/previews/pt-BR/search-settings.webp" alt="AntiGravity Features v5.6 Search Settings (pt-BR)" /></td><td width="50%"><img src="../assets/previews/pt-BR/models-cli.webp" alt="Modelos e assinaturas CLI" /></td></tr></table>

### Interface unificada CrossMem v1.8 1 para 1 dentro do Codex e do Claude (barra superior fixa)
![Interface unificada CrossMem 1 para 1](../assets/previews/pt-BR/crossmem-unified.webp)

<details>
<summary>✨ Spotlight «Novidades na v5.6 + CrossMem v1.8», interface multilíngue e vídeo demonstrativo (12 idiomas)</summary>

![Novidades Spotlight v5.4](../assets/preview-spotlight-v54.png)

![Localização multilíngue RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Localização multilíngue KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Assistir demonstração no YouTube (12 idiomas)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🧠 Memória de Projeto «Chronicle», projetos nativos e branches de chat

Movido pelo [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) integrado (`~/.crossmem/memory.db`, SQLite WAL), o Chronicle mantém memória durável e estruturada entre sessões sem inflar sua janela de contexto:

- **Registro nativo de projetos da IDE (por Project ID):** lê entidades de projeto nativas diretamente do AntiGravity (`agy:<uuid>` via `~/.gemini/config/projects/*.json` + `conversation_summaries.db`) e do Codex (`codex:<uuid>` via `.codex-global-state.json`). Suporta **projetos com 0 pastas**, **projetos multipasta** e **projetos distintos compartilhando a mesma pasta** (nunca mescla dois projetos separados dentro da mesma IDE). Diretórios temporários do Codex (`new-chat-*`, UUIDs avulsos) são ocultados automaticamente.
- **Vínculo automático cross-IDE e conexões manuais:** conecta projetos equivalentes estritamente **entre IDEs diferentes** (`AntiGravity ↔ Codex ↔ Claude`) por caminhos em comum ou remotes Git idênticos — além de botões manuais de **Vincular / Desvincular** diretamente na gaveta do projeto.
- **Isolamento rigoroso de chats avulsos (`🔒 Chat avulso`):** chats fora de projetos (`global-unassigned` / `outside-of-project`) ficam estritamente isolados um a um por padrão — zero vazamento entre conversas e zero selos fantasma de outras IDEs. Você pode vincular qualquer chat avulso a um projeto existente ou a um novo projeto com 0 pastas (`manual_project_lock = 1`), ou clicar em **«🚀 Migrar para chat de projeto»** (usa o `ConversationService/CreateConversation` oficial ou copia um briefing Handoff sem perdas — **nunca modifica os arquivos binários `.db`/Protobuf do AntiGravity**).
- **Branches de chat e «↗ Mesclar branch (N)»:** dentro de qualquer projeto real, isole testes e experimentos em uma **Branch de chat**. Quando tudo estiver pronto, clique em **«↗ Mesclar branch (N)»** para revisar sobreposições/conflitos e decidir cartão por cartão (`Substituir cartão do projeto`, `Manter ambos`, `Manter cartão do projeto` ou `Ignorar`) com histórico completo de revisões e vínculos `supersedes`.
- **Memória sem perdas em 3 planos e injeção delta:** `Foco` (fatos canônicos L3 completos, objetivo, arquivos) · `Segundo plano` (resumo de 1–2 linhas) · `Depois` (apenas título, `~0` tokens) · `Arquivo` (`0` tokens, reativado automaticamente ao ser mencionado). Turnos sem alterações injetam **0 tokens extras**; o hook `Stop` atualiza os cartões quase em tempo real; cristalizadores automáticos **nunca fixam cartões por conta própria**.
- **Tooltips `?` detalhados ao passar o mouse ou focar:** cada ajuste na gaveta do Chronicle (`Gravar + enviar ao agente`, `A cada turno`, `Início da sessão`, `Aguardar até 3s`, `Apenas gravar`, `Construir de todo o histórico`, `Pausar`, `Branch de chat`, `Mesclar branch`) traz um tooltip `?` claro e localizado explicando o que faz, quanto custa e o que exige.

---

## 🔗 Experiência compartilhada 1 para 1 no Codex e no Claude (CrossMem v1.8)

Alterne entre AntiGravity, Codex Desktop e Claude Desktop/Code sem atrito mental:
- **Interface idêntica 1 para 1 com barra superior fixa:** o MCP App (SEP-1865), o Sidecar e a WebUI do CrossMem compartilham um único motor com uma barra superior fixa no estilo do AntiGravity Features (`🔍 Buscar · 📝 Memória · ✂️ /compact · 🖼️ Mídia · ⚙️ Menu · ✨ · 12 idiomas`).
- **Vínculo rigoroso ao chat ativo:** ao abrir no Codex ou no Claude, o CrossMem vincula-se estritamente à conversa e ao projeto ativos daquela IDE — **nunca vazando a sessão ativa do AntiGravity para o Codex**.
- **Abertura em 1 clique:** cartão da skill `$crossmem` ou `/prompts:crossmem` no Codex, `/crossmem` no Claude.

---

## 🤖 Central de Modelos, assinaturas CLI ao vivo e SSE Heartbeat

Abra **`(i) → Modelos`** para conectar qualquer combinação de motores (chaves de API ficam salvas estritamente no disco local com permissão `0600`):

| Motor | Cota da IDE usada | Pontos fortes | Ideal para |
| :--- | :---: | :--- | :--- |
| **Modo Offline** *(padrão)* | `0%` | Busca em `<50 ms`, grafo de relações, 12 idiomas, barras de cota | Todos, logo após a instalação |
| **Google Gemini API gratuita (BYOK)** | **`0%` cota da IDE** | Pool com múltiplas chaves, contador `RPD / RPM` no horário do Pacífico, autocascata (`3.5 Flash Lite → 3.1 Flash Lite → Gemma 4`) + `gemini-decision-1` (`0` tokens de saída) | Melhor configuração gratuita para Chronicle e `/compact` |
| **Compat. OpenAI / PC local / Anthropic** | `0%` cota da IDE | Ollama, LM Studio, OpenRouter, NVIDIA NIM, DeepSeek, Claude API | Privacidade local ou APIs de nuvem próprias |
| **CLI por assinatura (`agy`, `codex`, `claude`, `gemini`)** | Usa a cota local `5h/1w` | Descoberta automática de modelos ao vivo (zero IDs fixos obsoletos) + pool de brokers aquecido | Máxima qualidade de raciocínio sem chaves de API |
| **Combo Tandem *(Recomendado)*** | Mínima | `gemini-decision-1` gratuito faz o radar/triagem (`0.4s`, `0%` cota da IDE); a CLI/API forte entra só nos turnos relevantes | Melhor equilíbrio entre velocidade, precisão e cota |

- **Streaming SSE com Heartbeat ao vivo (`:streamGenerateContent?alt=sse`):** respostas longas do Gemini/Gemma permanecem ativas enquanto chegam pacotes, enquanto requisições realmente travadas são abortadas rapidamente e fazem failover na hora.
- **Cooldown automático em `408 / 503`:** modelos sobrecarregados entram em resfriamento automático e redirecionam de forma limpa para o próximo modelo saudável da cascata.

---

## ✂️ Smart `/compact` e Raio-X do contexto (Context X-Ray)

- **Raio-X do contexto local (`<4 ms`):** barra compacta opcional no topo (`[ ▓▓▓░░ 24% ]`) + detalhamento (`Base / Chat / Ferramentas / Mídia`), modelo ativo, taxa de acerto de cache e alerta automático personalizável (`50%–95%`).
- **Smart `/compact` (BETA):** analisa sua conversa com o motor de IA conectado, extrai teses atômicas + descrições sob demanda de mídia `L0` com links, permite escolher `Manter completo / 1 linha / Descartar` por tópico e dispara o `/compact` nativo do AntiGravity de forma limpa — ou copia um prompt **Handoff** sem perdas para um chat novo.

---

## 🔍 Busca híbrida em 4 camadas nos chats (`Ctrl+Shift+F` / `⌘⇧F`)

- **Filtros flexíveis de múltiplos escopos e múltiplas IDEs direto no `Ctrl+Shift+F`:** alterne sem atrito entre **`Todos os chats | Projeto | Chat atual`**, combine qualquer conjunto de IDEs (**`AGY · Codex · Claude`**), filtre por **`Todos | Você | IA`** + **`☑ Subagentes`** e visualize ou copie na hora o contexto de turnos externos do Codex/Claude.
- **Perfis de busca por IDE + índice vetorial compartilhado no PC:** configure `BM25+`, `Grafo`, `Vetores IA` e `Rerank` de forma independente por IDE com **`Aplicar a todas as IDEs`**, apoiado por um único índice vetorial compartilhado na máquina e orientação **Narrow-First** no `SKILL.md` para agentes.
1. **Camada 1 — SQLite `FTS5 BM25+` (~15–50 ms):** sempre ligada, stemming RU/EN, cross-IDE (`AntiGravity + Codex + Claude`).
2. **Camada 2 — Grafo de relações local (~3 ms):** conecta sessões por arquivos editados, símbolos de código e referências `conversation://`.
3. **Camada 3 — Vetores semânticos opcionais (`ONNX CPU` / `Ollama GPU` / `Gemini API`):** `0 MB` até serem ativados; suporta `e5-small` / `EmbeddingGemma 300M` local, Ollama em GPU (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`) ou `gemini-embedding-001` (`768d`).
4. **Camada 4 — Rerank de precisão opcional (`Decision` / `Ollama offline` / `API LLM`):** reordena os 12 melhores candidatos via `gemini-decision-1` (`~0.3s`, `0` tokens de saída), Ollama local 100% offline ou API LLM rápido (sem nunca consumir cotas CLI `5h/1w`).

---

## 🌍 12 idiomas, tour de 7 passos, barras de cota e Wrapped 2026

- **12 idiomas com detecção automática do SO:** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`9.270+` termos de UI e plugin por idioma, carregados sob demanda no IndexedDB).
- **Tour interativo de 7 passos** + guia local **`/guide`** em todos os 12 idiomas.
- **Barras duplas de cota `5h / 1w`** (por [@BasimovIF-AI](https://github.com/BasimovIF-AI)): barras esmeralda (`5h`) e índigo (`1w`) sempre visíveis ao lado do seletor de modelos, com sincronização instantânea ao trocar de modelo.
- **Produtividade no chat:** predefinições de largura (`Std / 960px / 1200px / Full`), favoritos ao passar o mouse em qualquer mensagem, exportação para Markdown `.md` em 1 clique, persistência de geometria em múltiplos monitores, restauração pela bandeja do Windows, `codesign` e `mac_updater.cjs` no macOS.
- **AntiGravity Wrapped 2026:** 13 slides interativos 100% locais de retrospectiva do ano + cartão compartilhável `1080×1920 PNG` com foco em privacidade.

---

## 🔄 Atualizações sem reinício (Hot Backend Handoff) e canais Stable / Beta

- **Hot Backend Handoff:** a partir da `v5.4`, atualizações do backend (`index.js`) e do CrossMem integrado passam o bastão ao vivo por um daemon HTTP interno (~0.7s, zero processos zumbi, MCP stdio permanece conectado) — **não é preciso reiniciar a IDE para atualizar o backend**!
- **Canais Stable e Beta:** por padrão, todo mundo fica no canal **Stable** (`main`). Ative **`Info → Atualizações Beta (acesso antecipado)`** para receber compilações antecipadas `beta` (também publicadas no GitHub Releases como **`Pre-release`**, mantendo a versão estável **`Latest`** intacta).
- **Política Spotlight discreta:** o destaque de novidades (`✨ Novidades`) pode ser reaberto a qualquer momento pelo menu Info e nunca incomoda em correções de bugs, betas ou no primeiro dia de instalação.

---

## 🔒 Privacidade, segurança e arquitetura

- **100% local, zero telemetria, zero proxies:** nenhum banco na nuvem, nenhuma interceptação de conta/OAuth, nada de `eval`/`new Function`, servidores exclusivamente em `127.0.0.1` com verificações Origin/CSRF e ocultação automática de segredos.
- **Somente leitura nos bancos de chat do AntiGravity:** nunca modifica os arquivos binários `.db` nem os blobs Protobuf de conversas do AntiGravity.

<details>
<summary>🗂️ Mapa do repositório</summary>

| Arquivo / Pasta | Finalidade |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Compilador modular de UI sem dependências (sincronizado com `version.json`) que gera `localization_injected.js`. |
| [`locales/`](../locales/) | 11 pacotes de idioma carregados sob demanda (`9.270+` termos cada). |
| [`index.js`](../index.js) | Servidor MCP local, daemon Hot Backend Handoff, atualizador automático GitHub Stable/Beta, Raio-X do contexto, Busca e APIs do CrossMem em `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Ponte para o [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) integrado (projetos nativos, merge de branches, Chronicle, Smart `/compact`, pool CLI, Core Daemon unificado). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | Grafo de relações, vetores ONNX opcionais e cliente multimodal BYOK `gemini-decision-1`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | Patcher seguro de `app.asar` validado por V8, substituição atômica ao sair da bandeja e atualizador macOS com verificação de assinatura Google. |

</details>

---

## 💜 Apoiar e doar

Se o **AntiGravity Features (Toolkit)** economiza seu tempo todos os dias, deixe uma ⭐ **estrela no GitHub** ou apoie o desenvolvimento:

[![Doar via Tribute Web](https://img.shields.io/badge/💳_Cartões_bancários_(Global_%26_CEI)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Doar via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cartões-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Cartões bancários (Web):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (Cartões e Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Cripto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Autor e colaboradores

Criado por **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — suporte a macOS, nova assinatura `codesign`, [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), ideia do Wrapped 2026 e correção de cache CDN.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — **Indicador de cota de modelos** `5h / 1w` sempre visível via `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) e correção de uso de CPU no Windows sem WMI para `exit_patcher.cjs` ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

Licenciado sob a [MIT License](../LICENSE).
