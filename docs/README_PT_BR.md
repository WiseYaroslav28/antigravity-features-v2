# 🚀 AntiGravity Features (Toolkit) v5.6 — 12 idiomas, memória cross-IDE e suíte de IA para Google AntiGravity 2.0

![AntiGravity Features (Toolkit)](../assets/hero-banner-v3.jpg)

[![Version](https://img.shields.io/badge/version-v5.8.6-blue.svg)](../version.json)
[![CrossMem](https://img.shields.io/badge/CrossMem-v1.12.15-10b981.svg)](https://github.com/WiseYaroslav28/crossmem)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](#-suporte-a-plataformas-e-ides-status-honesto)
[![Languages](https://img.shields.io/badge/idiomas-12%20(detecção%20automática%20do%20SO)-8b5cf6.svg)](#-4-12-idiomas-cotas-5h1w-favoritos-de-chat-e-ux-do-dia-a-dia)
[![Hot Backend Handoff](https://img.shields.io/badge/Atualizações-Hot%20Backend%20Handoff%20(sem%20reiniciar)-10b981.svg)](#-atualizações-sem-reinício-hot-backend-handoff-e-canais-stable--beta)
[![Donate Tribute](https://img.shields.io/badge/💜_Apoiar-Tribute-a855f7.svg)](https://web.tribute.tg/d/Wiv)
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

> **Um toolkit modular 100% local para o Google AntiGravity 2.0 (Windows, macOS e Linux) com CrossMem v1.8 integrado.**
> Tenha na hora (`0` chaves de API) busca cross-IDE em `<50 ms`, tradução da interface em 12 idiomas, barras duplas de cota `5h/1w`, Raio-X do contexto e Favoritos locais — e adicione **Memória de Projeto com IA («Chronicle»)**, **Branches de chat com merge** e **Smart `/compact` interativo** sempre que conectar uma chave gratuita da Gemini API, Ollama local ou uma CLI por assinatura.

---

## 🧭 AntiGravity Features vs. CrossMem — Qual você deve instalar?

- **Usa o Google AntiGravity 2.0?** Instale o **AntiGravity Features v5.6** aqui mesmo — o [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) **já vem integrado**, e você pode iniciar a configuração do CrossMem para Codex / Claude direto pelo menu `(i)`.
- **Usa apenas OpenAI Codex Desktop / CLI, Claude Code / Desktop ou Cursor** (sem AntiGravity)? Instale o [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) avulso — mesmo banco `~/.crossmem/memory.db`, mesma interface 1 para 1, zero dependência do AntiGravity.

## 🖥️ Suporte a plataformas e IDEs (status honesto)

| Alvo | Status | Detalhes |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **Verificado** | Testado ao vivo todos os dias: interface completa do AntiGravity, Hot Backend Handoff, restauração da bandeja, `exit_patcher` sem WMI e barra superior Zero-Patch no Codex. |
| **macOS** | ✅ **Verificado** | Verificado ao vivo em 60+ Macs ativos (nova assinatura `codesign` e `mac_updater.cjs` por [@MrRay57](https://github.com/MrRay57)). *(A barra superior do CrossMem para Codex inicia pela CLI `crossmem launch codex`.)* |
| **Linux** | 🧪 **Testado em CI** | Script de instalação e núcleo do CrossMem verificados no `ubuntu-latest` *(o app Codex Desktop existe apenas para Win/macOS)*. |
| **Google AntiGravity 2.0** | ✅ **Verificado** | IDE principal — integração nativa completa. |
| **OpenAI Codex Desktop e CLI** | ✅ **Verificado** | O CrossMem v1.8 integrado entrega interface 1 para 1 idêntica, barra superior Zero-Patch e memória de projeto compartilhada. |
| **Claude Desktop / Claude Code** | 🧪 **Beta — Testadores da comunidade são bem-vindos!** | O parser JSONL, o MCP e a skill `/crossmem` estão implementados e cobertos por testes unitários, **mas ainda não foram testados ao vivo em uma assinatura paga do Claude**. Usuários de Claude: compartilhem seu feedback em [Issues](https://github.com/WiseYaroslav28/antigravity-features-v2/issues)! |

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
<summary>🤖 Sem terminal (1 prompt no chat) · 🗑️ Desinstalação limpa em 1 clique</summary>

**Instalação em 1 prompt dentro do chat do AntiGravity:**
- **Windows:** `Instale o AntiGravity Features (Toolkit) de https://github.com/WiseYaroslav28/antigravity-features-v2 executando no PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS / Linux:** `Instale o AntiGravity Features (Toolkit) de https://github.com/WiseYaroslav28/antigravity-features-v2 executando no bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

**Desinstalação limpa em 1 clique:** Abra **`(i)` Menu → Info → Desinstalar AntiGravity Features…**, ou execute:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

</details>

> **🛟 Sumiu após uma atualização oficial do AntiGravity?**  
> Suas configurações, favoritos, chaves de API e `~/.crossmem/memory.db` **nunca são apagados**. Abra o AntiGravity, aguarde ~30 segundos para o serviço MCP preparar `app.asar.patched`, depois **feche o AntiGravity completamente pela bandeja do sistema** (botão direito no ícone da bandeja → **Sair**) e abra novamente — ele se autorrepara sozinho.

---

## 🔍 1. Busca flexível cross-IDE em 4 camadas (`Ctrl+Shift+F` / `⌘⇧F`)

**Por que supera a busca padrão:** Em vez de garimpar o histórico rolando a tela ou ver seu agente queimar turnos da assinatura fazendo `grep` em logs brutos, pressione `Ctrl+Shift+F` (`⌘⇧F`) para pesquisar **todas as conversas no AntiGravity, Codex e Claude em `<50 ms`**. O **`SKILL.md` Narrow-First** integrado também instrui os agentes a buscarem em **chat atual → projeto atual → IDEs externas selecionadas**, eliminando ruído irrelevante.

![AntiGravity Features v5.6 Search (pt-BR)](../assets/previews/pt-BR/search.webp)
*Busca instantânea em `<50 ms` dentro do AntiGravity com escopo `Todos / Projeto / Este chat`, seleção múltipla `AGY · Codex · Claude`, filtro de autor (`Você / IA`) e alternância de subagentes.*

### Como aprimorar e combinar as camadas de busca
- **Padrão (`0` chaves, `100%` offline):** **Camada 1 (`SQLite FTS5 BM25+`)** com stemming morfológico + **Camada 2 (`Grafo de relações`, ~3 ms)** ligando chats que mexeram nos mesmos arquivos, símbolos ou links `conversation://`.
- **+ Camada 3 — Vetores semânticos de IA (`0 MB` até ativar):** Encontre ideias por sentido e sinônimos usando **um único índice compartilhado no PC** entre todas as IDEs:
  - **100% offline na CPU:** `ONNX` (`EmbeddingGemma 2` `180 MB` / `BGE-M3 1024d` `545 MB`)
  - **100% offline na GPU:** `Ollama` (`bge-m3`, `qwen3-embedding`, `nomic-embed-text`, `mxbai-embed-large`)
  - **API na nuvem:** `Gemini API` (`gemini-embedding-001`, 768d)
- **+ Camada 4 — Rerank de precisão:** Reordene os 12 melhores resultados com **`Gemini Decision` gratuito (`~0.3 s`, `0` tokens de saída)**, **`Ollama` 100% offline** ou **`API LLM`** rápido (nunca consumindo cotas CLI `5h/1w`).
- **Controle por IDE e privacidade rigorosa:** Ative ou desative cada camada separadamente por IDE (`Aplicar a todas as IDEs` em 1 clique) ou desative IDEs externas sempre que quiser manter fronteiras rígidas em um único app.

![AntiGravity Features v5.6 Search Settings (pt-BR)](../assets/previews/pt-BR/search-settings.webp)
*Perfis de busca por IDE, índice vetorial plugável `ONNX CPU / Ollama GPU / Gemini API`, reranking `Decision / Ollama / API` e controles de escopo cross-IDE.*

---

## 🧠 2. Memória de Projeto «Chronicle», projetos nativos e branches de chat

**Por que é melhor do que começar do zero a cada sessão:** Todo chat novo esquece as regras de arquitetura, e threads longas soterram decisões importantes sob logs de ferramentas. Movido pelo [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) integrado, o **Chronicle** mantém cartões vivos do projeto em **3 planos econômicos em tokens** (`Foco` fatos L3 completos · `Segundo plano` 1–2 linhas · `Depois` apenas título `~0` tokens · `Arquivo` `0` tokens, reativado automaticamente assim que você volta a mencionar um assunto antigo). Um hook delta injeta **0 tokens extras** em turnos sem mudança e atualiza os cartões após cada resposta final sem nunca fixar tarefas temporárias por conta própria.

![Memória Chronicle e tooltips detalhados](../assets/previews/pt-BR/chronicle.webp)
*Gaveta de Memória de Projeto dentro do AntiGravity — seletor nativo de projetos, planos Foco/Segundo plano/Depois, Branches de chat isoladas e tooltips `?` em linguagem clara em cada ajuste.*

### Feito para projetos multipasta, experimentos privados e fluxo cross-IDE
- **Entidades nativas de projeto da IDE (por Project ID):** Lê projetos reais do AntiGravity (`agy:<uuid>`) e do Codex (`codex:<uuid>`) — suporta **0 pastas**, **múltiplas pastas** e **vários projetos distintos compartilhando a mesma pasta** sem colisões.
- **Isolamento rigoroso de chats avulsos (`🔒 Chat avulso`):** Chats fora de projetos ficam isolados um a um sem vazamentos. Vincule qualquer chat avulso a um projeto (`manual_project_lock = 1`) ou clique em **«🚀 Migrar para chat de projeto»** (usa o `CreateConversation` oficial / Handoff sem perdas — nunca altera os arquivos binários `.db`/Protobuf do AntiGravity).
- **Branches de chat e «↗ Mesclar branch (N)»:** Teste hipóteses arriscadas em uma **Branch de chat** privada sem mexer na memória compartilhada do projeto. Quando estiver pronto, clique em **«↗ Mesclar branch»** para revisar sobreposições e resolver cada cartão individualmente (`Substituir cartão do projeto`, `Manter ambos`, `Manter cartão do projeto`, `Ignorar`) com histórico completo de revisões.

![Merge de branch e resolução de conflitos](../assets/previews/pt-BR/branch-merge.webp)
*Revisão de conflitos em Branches de chat — compare cada cartão alterado lado a lado e escolha Substituir, Manter ambos, Manter do projeto ou Ignorar antes de mesclar.*

- **Interface 1 para 1 idêntica no Codex e no Claude:** Abra exatamente a mesma interface de Memória de Projeto, Busca e `/compact` dentro do Codex Desktop ou Claude Code — vinculada estritamente ao chat ativo daquela IDE (zero vazamento entre IDEs).

![Interface unificada CrossMem 1 para 1](../assets/previews/pt-BR/crossmem-unified.webp)
*Interface 1 para 1 idêntica do CrossMem v1.8 com barra superior fixa rodando nativamente no OpenAI Codex Desktop.*

### Como alimentar o Chronicle (escolha seu equilíbrio)
- **Grátis e `0%` de cota da IDE:** Pool gratuito de chaves da Google Gemini API (radar `gemini-decision-1` + streaming SSE com heartbeat ao vivo + cooldown `408/503`).
- **Privacidade 100% offline:** **`Ollama` / `LM Studio`** locais — nenhum dado sai da sua máquina.
- **Zero chaves de API:** **CLI por assinatura (`agy`, `codex`, `claude`, `gemini`)** com descoberta automática de modelos ao vivo.
- **Tandem combinado *(Recomendado)*:** O `gemini-decision-1` gratuito filtra o ruído em `~0.4 s` (`0%` cota da IDE) enquanto seu modelo CLI/API mais forte entra em ação apenas nos turnos decisivos de arquitetura.

---

## ✂️ 3. Smart `/compact` e Raio-X do contexto (`<4 ms`)

**Por que supera o `/compact` padrão:** O auto-compact nativo resume seu diálogo a portas fechadas — muitas vezes descartando justamente a restrição ou o detalhe de bug de que você ainda precisa.
- **Raio-X do contexto ao vivo (`<4 ms`):** Medidor compacto na barra superior (`[ ▓▓▓░░ 24% ]`) + detalhamento (`Base / Chat / Ferramentas / Mídia`), modelo ativo, taxa de acerto de cache e limite de alerta personalizável (`50%–95%`).
- **Smart `/compact` interativo:** Extrai teses atômicas **+ descrições sob demanda de mídia `L0`** (capturas de tela, PDFs, áudio) para você escolher **`Manter completo / 1 linha / Descartar`** por tópico com prévia de economia ao vivo (`75–89%`), e então aciona o `/compact` nativo do AntiGravity com limpeza — ou copia um resumo **Handoff** sem perdas para um novo chat.
- **Backend de IA plugável:** Roda com sua chave gratuita da Gemini API (`0%` cota da IDE), Ollama 100% offline, OpenAI/Anthropic API ou CLI por assinatura.

---

## 🌍 4. 12 idiomas, cotas `5h/1w`, favoritos de chat e UX do dia a dia

- **Tradução nativa da IDE em 12 idiomas (`0` chaves):** `EN`, `RU`, `UK`, `DE`, `ES`, `FR`, `PT-BR`, `TR`, `ZH-CN`, `ZH-TW`, `JA`, `KO` (`9.270+` termos de interface e plugin por idioma, detecção automática do SO, carregamento sob demanda no IndexedDB).
- **Barras de cota `5h / 1w` sempre visíveis** (por [@BasimovIF-AI](https://github.com/BasimovIF-AI)): Barras ao vivo esmeralda (`5h`) + índigo (`1w`) via `agy usage --json` logo ao lado do seletor de modelos — sincronização instantânea ao trocar de modelo.
- **[@Vldmrkh](https://github.com/Vldmrkh)** — correção do hook `Stop` no Claude Code ([crossmem#1](https://github.com/WiseYaroslav28/crossmem/pull/1)) e parser incremental do **Kiro IDE** ([crossmem#2](https://github.com/WiseYaroslav28/crossmem/pull/2)).
- **Diagnósticos e ideias da comunidade:** **[@DiMaSta16](https://github.com/DiMaSta16)** (análise de `remoteWindowSecurity.js` no Remote-SSH, [Issue #20](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/20)), **[@Soodoqie](https://github.com/Soodoqie)** ([Issue #22](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/22)), **[@kuko21061-prog](https://github.com/kuko21061-prog)** ([Issue #7](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/7)) e **Nilesh Sharma** (`maxChars`).
- **Favoritos locais de chat (`🔖`):** Fixe qualquer mensagem com um rótulo inline bem ao lado do cursor para voltar a decisões importantes em 1 clique (estritamente por chat, sem poluição visual).
- **Acabamento para o dia a dia:** Predefinições de largura do chat (`Std / 960px / 1200px / Full`), exportação para Markdown `.md` em 1 clique, **Tour interativo de 7 passos** + `/guide` local em 12 idiomas, **AntiGravity Wrapped 2026** (13 slides locais + cartão PNG que preserva sua privacidade), persistência de geometria em múltiplos monitores, restauração pela bandeja do Windows e `codesign` + `mac_updater.cjs` no macOS.

<details>
<summary>✨ Galeria: Spotlight «Novidades», prévias em 12 idiomas e demonstração no YouTube</summary>

![Novidades Spotlight v5.4](../assets/preview-spotlight-v54.png)

![Localização multilíngue RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

![Localização multilíngue KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

[![Assistir demonstração no YouTube (12 idiomas)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

</details>

---

## 🤖 Central de Modelos e 4 predefinições de motor prontas para usar

Abra **`(i) → Modelos`** para combinar motores à vontade (todas as chaves de API ficam salvas localmente com permissão `0600`; Gemini/Gemma usam streaming `:streamGenerateContent?alt=sse` com heartbeat ao vivo e cooldown automático `408/503`):

![Modelos e assinaturas CLI](../assets/previews/pt-BR/models-cli.webp)
*Central de Modelos com pool gratuito da Gemini API, Ollama 100% offline, descoberta ao vivo de assinaturas CLI e roteamento de tarefas em tandem.*

| Predefinição | O que você conecta | Cota da IDE usada | O que você ganha |
| :--- | :--- | :---: | :--- |
| **1. Offline sem chaves** *(Padrão)* | Nada | `0%` | Interface em 12 idiomas, barras de cota `5h/1w`, busca `<50 ms` FTS5 + Grafo, vetores ONNX (opcional), Raio-X do contexto, Favoritos, Wrapped 2026. |
| **2. Nuvem gratuita (`0%` cota IDE)** | Chave(s) gratuita(s) da Google Gemini API | **`0%`** | Tudo acima + Memória de Projeto Chronicle, Smart `/compact`, Decision Rerank em `~0.3 s`, heartbeat SSE ao vivo e pool multichave. |
| **3. PC local 100% privado** | `Ollama` / `LM Studio` locais | `0%` | Memória de IA completa, vetores semânticos em GPU (`bge-m3`/`qwen3-embedding`), Rerank offline e Smart `/compact` — **0 bytes saem da sua máquina**. |
| **4. Tandem combinado *(Recomendado)*** | `Gemini Decision` grátis + CLI por assinatura ou API | Mínima | Radar gratuito de `0.4 s` cuida da filtragem e reranking; seu modelo CLI/API mais forte só roda nos turnos importantes. |

---

## 🔄 Atualizações sem reinício (Hot Backend Handoff) e canais Stable / Beta

- **Hot Backend Handoff (zero reinício):** Atualizações do backend (`index.js`) e do CrossMem integrado passam o bastão ao vivo pelo daemon HTTP local (`~0.7 s`, zero processos zumbi, MCP stdio permanece conectado) — **não é preciso reiniciar a IDE** para atualizações de backend.
- **Canais Stable e Beta:** Todo mundo fica no canal **Stable** (`main`) por padrão. Ative **`Info → Atualizações Beta (acesso antecipado)`** para testar pré-lançamentos `beta` (marcados também como `Pre-release` no GitHub Releases).
- **Política Spotlight discreta:** **`✨ Novidades`** pode ser reaberto a qualquer momento pelo menu Info e nunca interrompe em correções de bugs, betas ou no primeiro dia de instalação.

---

## 🔒 Privacidade, segurança e arquitetura

- **100% local, zero telemetria, zero proxies:** Sem banco na nuvem, sem interceptação de OAuth/contas, sem `eval`/`new Function`; servidores restritos a localhost `127.0.0.1` com checagens Origin/CSRF e ocultação automática de segredos.
- **Somente leitura nos bancos de chat do AntiGravity:** Nunca modifica os arquivos binários `.db` nem os arquivos Protobuf de conversas do AntiGravity. Veja [`SECURITY.md`](../SECURITY.md) para relato privado de vulnerabilidades.

<details>
<summary>🗂️ Mapa do repositório</summary>

| Arquivo / Pasta | Finalidade |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Compilador modular de UI sem dependências (sincronizado com `version.json`) que gera `localization_injected.js`. |
| [`locales/`](../locales/) | 11 pacotes de idioma carregados sob demanda (`9.270+` termos cada). |
| [`index.js`](../index.js) | Servidor MCP local, daemon Hot Backend Handoff, atualizador automático Stable/Beta, Raio-X do contexto, Busca e APIs do CrossMem em `127.0.0.1:39228`. |
| [`crossmem_bridge.js`](../crossmem_bridge.js) + [`modules.json`](../modules.json) | Ponte para o [**CrossMem v1.8**](https://github.com/WiseYaroslav28/crossmem) integrado (projetos nativos, merge de branches, Chronicle, Smart `/compact`, pool CLI, Core Daemon unificado). |
| [`memory_graph.js`](../memory_graph.js) / [`memory_vectors.js`](../memory_vectors.js) / [`byok_decisions.js`](../byok_decisions.js) | Grafo de relações, vetores ONNX opcionais e cliente multimodal BYOK `gemini-decision-1`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) / [`exit_patcher.cjs`](../exit_patcher.cjs) / [`mac_updater.cjs`](../mac_updater.cjs) | Patcher seguro de `app.asar` validado por V8, troca sem WMI ao sair da bandeja e atualizador macOS com verificação de assinatura Google. |

</details>

---

## 💜 Apoiar e doar

Se o **AntiGravity Features (Toolkit)** economiza seu tempo todos os dias, deixe uma ⭐ **estrela no GitHub** ou apoie o desenvolvimento:

[![Doar via Tribute Web](https://img.shields.io/badge/💳_Cartões_bancários_(Global_%26_CEI)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/Wiv)
[![Doar via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cartões-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dWiv)

- **💳 Cartões bancários (Web):** [https://web.tribute.tg/d/Wiv](https://web.tribute.tg/d/Wiv)
- **✈️ Telegram (Cartões e Telegram Stars):** [https://t.me/tribute/app?startapp=dWiv](https://t.me/tribute/app?startapp=dWiv)
- **💎 Cripto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨‍💻 Autor e colaboradores

Criado por **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [Dev.to](https://dev.to/yaroslav_wise_48c47c08c84) · [Hashnode](https://wiseyaroslav.hashnode.dev) · [Habr](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru](https://vc.ru/id6168328) · [Qiita](https://qiita.com/WiseYaroslav28) · [Velog](https://velog.io/@wiseyaroslav28/posts) · [TabNews](https://www.tabnews.com.br/Yaroslav)

- **Arseniy ([@MrRay57](https://github.com/MrRay57))** — suporte a macOS, nova assinatura `codesign`, [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4), [#8](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/8)), ideia do Wrapped 2026 e correção de cache CDN.
- **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** — **Indicador de cota de modelos** `5h / 1w` sempre visível via `agy usage --json` ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)) e correção de CPU sem WMI no Windows para `exit_patcher.cjs` ([Issue #12](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/12)).

Licenciado sob a [MIT License](../LICENSE).
