# 🚀 AntiGravity Features (Toolkit) v5.0.1 — Suíte Multilíngue, Memória e IA para o Google AntiGravity 2.0

![AntiGravity Features (Toolkit) v5.0.1](../assets/hero-banner-v3.jpg)

[![Versão](https://img.shields.io/badge/version-v5.0.1-blue.svg)](../version.json)
[![Licença: MIT](https://img.shields.io/badge/License-MIT-green.svg)](../LICENSE)
[![Plataforma](https://img.shields.io/badge/platform-Windows%2010%2F11%20%7C%20macOS%20%7C%20Linux-0078D6.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Alvo](https://img.shields.io/badge/Google%20AntiGravity-2.0%2B-orange.svg)](https://github.com/WiseYaroslav28/antigravity-features-v2)
[![Idiomas](https://img.shields.io/badge/languages-12%20(OS%20Auto--Detect)-8b5cf6.svg)](#1--12-idiomas-com-detecção-automática-do-so-e-lazy-loading)
[![Zero CDP](https://img.shields.io/badge/Hot--Reload-Zero%20CDP%20Required-10b981.svg)](../index.js)
[![Apoiar via Tribute](https://img.shields.io/badge/💜_Support_/_Поддержать-Tribute-a855f7.svg)](https://web.tribute.tg/d/SGR)

<p align="center">
  <strong>🌐 Idiomas do README:</strong><br/>
  <a href="../README.md">English</a> ·
  <a href="README_RU.md">Русский</a> ·
  <a href="README_ZH_CN.md">简体中文</a> ·
  <a href="README_ZH_TW.md">繁體中文</a> ·
  <a href="README_ES.md">Español</a> ·
  <strong>Português (BR)</strong> ·
  <a href="README_JA.md">日本語</a> ·
  <a href="README_KO.md">한국어</a> ·
  <a href="README_DE.md">Deutsch</a> ·
  <a href="README_FR.md">Français</a> ·
  <a href="README_UK.md">Українська</a> ·
  <a href="README_TR.md">Türkçe</a>
</p>

> **Um Toolkit modular de UI, memória entre IDEs e IA, limpo, leve e 100% local para o Google AntiGravity 2.0 (Windows, macOS e Linux):**
> **Arquitetura modular + [CrossMem v1.0.1](https://github.com/WiseYaroslav28/crossmem) embutido** (**Memória de Projeto / Crônica** com modos **Projeto inteiro / Este chat** e fontes Codex/Claude + **`/compact` inteligente** com reconhecimento de mídia), **busca híbrida de chats em 4 camadas** (`Ctrl+Shift+F`), **Model Hub unificado de 3 padrões** (Google Gemini com `RPD|RPM`, OpenAI-compatível / Ollama / NVIDIA NIM, Anthropic Claude), **barras duplas de cota `5h/1w`** (por [@BasimovIF-AI](https://github.com/BasimovIF-AI)), **12 idiomas de interface com detecção automática do SO (9.270+ termos por idioma)**, **Wrapped 2026**, guia local **`/guide`**, **Context X-Ray**, **favoritos**, **exportação para Markdown em 1 clique** e **atualizações automáticas em tempo real sem CDP**.

---

## 🎬 Tour completo v3.9 (áudio e legendas em 12 idiomas)

[![Assistir demo do AntiGravity Features Toolkit no YouTube (12 idiomas)](https://img.youtube.com/vi/pFqSHtb3S3g/maxresdefault.jpg)](https://www.youtube.com/watch?v=pFqSHtb3S3g)

*Clique para assistir no YouTube — narração nativa e legendas disponíveis nos 12 idiomas.*

---
## 🖼️ Prévias da Interface

### Controles do Toolkit, Monitor Local de Contexto e Menu de 12 Idiomas
![Controles do AntiGravity Features (Toolkit)](../assets/preview-toolkit.png)

### Localização Multilíngue em Tempo Real (`RU`, `简体中文`, `日本語`, `Español`)
![Localização Multilíngue RU, ZH-CN, JA, ES](../assets/preview-multilang.png)

<details>
<summary>🌍 Ver mais idiomas (<code>한국어</code>, <code>Deutsch</code>, <code>Français</code>, <code>Português (BR)</code>, <code>繁體中文</code>, <code>Українська</code>, <code>Türkçe</code>)</summary>

![Localização Multilíngue KO, DE, FR, PT-BR](../assets/preview-multilang-more.png)

</details>

---

## ✨ Novidades da `v5.0` (Por que pulamos da `v3.11` → `v5.0`?)

A `v5.0` é um **grande salto de arquitetura**: o Toolkit agora roda sobre um registro modular limpo ([`modules.json`](../modules.json)) com o motor completo de memória entre IDEs [**CrossMem v1.0.1**](https://github.com/WiseYaroslav28/crossmem) já embutido (`crossmem-bundle/`), sem precisar instalar nada por fora. *(Quer só o CrossMem para Codex / Claude sem o AntiGravity? Use o repositório independente [`WiseYaroslav28/crossmem`](https://github.com/WiseYaroslav28/crossmem) com interface Web local própria.)*

### 🚦 Ativado por padrão vs. opcional

| Módulo / Recurso | Padrão | Precisa de chave API? | Node.js |
| :--- | :---: | :---: | :---: |
| **Interface em 12 idiomas** (detecção automática do SO) | ✅ **Ativo** | Não (`0` chaves) | `20+` |
| **Context X-Ray, Favoritos, Wrapped 2026 e `/guide`** | ✅ **Ativo** | Não (`0` chaves) | `20+` |
| **Busca inteligente de chats** (`Ctrl+Shift+F`, SQLite `FTS5` + grafo) | ✅ **Ativo** | Não (`0` chaves) | `20+` *(entre IDEs `22.5+`)* |
| **Barra de cota `5h / 1w`** por [@BasimovIF-AI](https://github.com/BasimovIF-AI) (PR #10) | ✅ **Ativo** | Não (`0` tokens) | `20+` |
| **Compactação inteligente (`/compact`)** (seletor de teses + mídia L0) | ✅ **Ativo** *(pronto)* | 🤖 Sim (modelo de IA) | `>= 22.5.0` |
| **Memória de Projeto / Crônica (CrossMem)** — cartões auto e hook | ⚪ **Desativado** *(opt-in)* | 🤖 Sim *(modelo de IA: Gemini / Ollama / OpenAI / Claude)* | `>= 22.5.0` |
| **Vetores semânticos ONNX offline** (`e5-small` / `EmbeddingGemma`) | ⚪ **Desativado** *(opt-in)* | Não (ONNX local) | `20+` |

*(No Node 20, todos os recursos essenciais de UI, tradução, cotas, X-Ray, favoritos e Wrapped continuam funcionando normalmente; o CrossMem exibe um aviso claro para atualizar para o Node `>= 22.5.0` por causa do `node:sqlite` nativo.)*

### Destaques da `v5.0.0 – v5.0.1`
- **🧠 Memória de Projeto / Crônica (CrossMem v1.0.1 embutido):** memória temática em 3 planos (`Foco · Contexto · Depois · Arquivo`) salva localmente em `~/.crossmem/memory.db` (compartilhada entre **AntiGravity, Codex Desktop e Claude Desktop/Code**), com isolamento em 1 clique **Projeto inteiro / Este chat**, chips de IDEs externos (`Codex`, `Claude`), **tela inicial em branco limpa** (sem cartões alheios de `No workspace` nem ampulheta quando não há chat aberto) e **hook `PreInvocation` somente delta** (`0` tokens extras em turnos sem alterações).
- **✂️ `/compact` inteligente:** analisa a conversa ativa antes do `/compact`, extrai teses atômicas e resumos de mídia sob demanda (`L0 + link`), e deixa você escolher o que manter, resumir ou descartar.
- **🤖 Model Hub unificado de 3 padrões (`(i) → AI`):** um único lugar para **Google Gemini API** (pool de múltiplas chaves + barras `RPD | RPM` em 2 colunas com reset no horário do Pacífico), **OpenAI-compatível / PC local** (OpenRouter, NVIDIA NIM, DeepSeek, Ollama, LM Studio) e **Anthropic Claude**.
- **📊 Barras duplas de cota `5h / 1w` (por [@BasimovIF-AI](https://github.com/BasimovIF-AI)):** barras empilhadas esmeralda (`5h`) + índigo (`1w`) ao lado do seletor de modelos com atualização instantânea ao trocar de modelo (`MutationObserver`).
- **🛡️ Correção de sobrevivência do patch no Windows `44.9.1` + notificação do SO em 12 idiomas:** corrige o bug de autoencerramento `taskkill /T` em `exit_patcher.cjs`, adiciona staging atômico `app.asar.patched` com verificação 4× SHA-256 e exibe uma notificação nativa discreta no seu idioma quando o AntiGravity atualiza e aguarda encerramento completo pela bandeja do sistema.

---

## 🛟 Solução de problemas: o plugin sumiu após uma atualização do AntiGravity?

Quando o Google AntiGravity oficial se atualiza (por ex., para `44.9.1`), ele substitui o `app.asar` por uma cópia nova sem patch — **seu `mcp_config.json`, configurações, favoritos e banco de memória (`~/.crossmem/memory.db`) NÃO são apagados**, então **normalmente você NÃO precisa reinstalar**:

1. **Autorrecuperação (recomendado):** abra o AntiGravity, aguarde **~30 segundos** para que o servidor MCP em segundo plano (`index.js`) baixe a `v5.0` e gere o `app.asar.patched`, depois **encerre totalmente o AntiGravity pela bandeja do sistema (Tray)** (botão direito no ícone da bandeja → **Quit / Sair** — clicar em `×` apenas minimiza!) e abra novamente.
2. **Se o `autoUpdate` estava desativado ou continuar sem patch:** execute novamente o instalador de 1 linha abaixo (`install.ps1` no Windows ou `install.sh` no macOS e Linux) — todas as configurações, chaves API e `~/.crossmem/memory.db` permanecem intactos.

---

## ✨ Recursos principais (`v3.x` → `v5.0`)

### 1. 🌍 12 Idiomas com Detecção Automática do SO e Lazy Loading
O Google AntiGravity 2.0 vem apenas em inglês por padrão. O **AntiGravity Features (Toolkit)** detecta automaticamente o idioma do seu sistema operacional na primeira inicialização (`navigator.languages` / `Intl`) — sem precisar configurar nada manualmente:
- **SO em japonês** → abre diretamente em japonês (`[ EN | JA ▾ ]`)
- **SO em russo** → abre diretamente no russo completo e revisado (`[ EN | RU ▾ ]`)
- **SO em inglês** → permanece no inglês original (`[ 🌐 EN ▾ ]`) com todos os recursos de UX do Toolkit ativos, sem forçar tradução
- **Troca instantânea e sem peso extra:** os pacotes de idiomas fora do inglês (`7.077` termos de UI e plugins cada) são carregados sob demanda (*lazy loading*) e armazenados em cache no `IndexedDB` — apenas **um** idioma ativo permanece na memória.

| Código | Idioma | README | Cobertura |
| :--- | :--- | :--- | :--- |
| `en` | **English** | [README.md](../README.md) | Original nativo + UI completa do Toolkit |
| `ru` | **Русский** | [docs/README_RU.md](README_RU.md) | UI principal 100% revisada manualmente + 116 plugins do Marketplace + motor de etapas dinâmicas |
| `zh-CN` | **简体中文** | [docs/README_ZH_CN.md](README_ZH_CN.md) | Dicionário completo de UI e plugins (7.077 termos) + templates dinâmicos + UI do Toolkit |
| `zh-TW` | **繁體中文** | [docs/README_ZH_TW.md](README_ZH_TW.md) | Dicionário completo de UI e plugins (7.077 termos) + templates dinâmicos + UI do Toolkit |
| `es` | **Español** | [docs/README_ES.md](README_ES.md) | Dicionário completo de UI e plugins (7.077 termos) + templates dinâmicos + UI do Toolkit |
| `pt-BR` | **Português (BR)** | [docs/README_PT_BR.md](README_PT_BR.md) | Dicionário completo de UI e plugins (7.077 termos) + templates dinâmicos + UI do Toolkit |
| `ja` | **日本語** | [docs/README_JA.md](README_JA.md) | Dicionário completo de UI e plugins (7.077 termos) + templates dinâmicos + UI do Toolkit |
| `ko` | **한국어** | [docs/README_KO.md](README_KO.md) | Dicionário completo de UI e plugins (7.077 termos) + templates dinâmicos + UI do Toolkit |
| `de` | **Deutsch** | [docs/README_DE.md](README_DE.md) | Dicionário completo de UI e plugins (7.077 termos) + templates dinâmicos + UI do Toolkit |
| `fr` | **Français** | [docs/README_FR.md](README_FR.md) | Dicionário completo de UI e plugins (7.077 termos) + templates dinâmicos + UI do Toolkit |
| `uk` | **Українська** | [docs/README_UK.md](README_UK.md) | Dicionário completo de UI e plugins (7.077 termos) + templates dinâmicos + UI do Toolkit |
| `tr` | **Türkçe** | [docs/README_TR.md](README_TR.md) | Dicionário completo de UI e plugins (7.077 termos) + templates dinâmicos + UI do Toolkit |

---

### 2. 🧠 Monitor Local da Janela de Contexto (Zero Lag, Totalmente Configurável)
Nunca mais seja pego de surpresa por uma compactação automática no meio de uma tarefa. Lê o final do arquivo local `transcript.jsonl` da sua conversa ativa direto do disco em **< 4 ms** (sem polling no servidor, sem travamentos):
- **Ativação/Desativação rápida** a qualquer momento no painel do Toolkit.
- **Barra de Progresso em Miniatura Inline** (caixa de seleção opcional): fica posicionada discretamente logo antes do seletor de idioma na barra superior (`[ ▓▓▓░░ 42% ]`), com efeito shimmer suave ao trocar de chat, faixas de cores por nível (esmeralda → âmbar → coral) e detalhamento ao clicar ancorado logo abaixo da barra (tokens exatos `usados / limite`, modelo ativo, taxa de acerto de cache, tokens da última resposta e botão de 1 clique `Copy /compact`).
- **Alerta Automático com Limite Personalizável** (`50%` – `95%`, padrão `80%`): quando a barra em miniatura estiver oculta, exibe discretamente um aviso abaixo da barra superior uma vez por ciclo de preenchimento conforme o chat ativo se aproxima do limite escolhido.

---

### 3. 📐 Layout do Chat e Ferramentas de Produtividade (O Que Não Existe nas Configurações Nativas de Aparência)
O AntiGravity já cuida de temas de cores e tamanho de fonte nativamente — por isso, o **Toolkit** evita duplicações e adiciona apenas o que realmente faz falta:
- **Largura da Coluna do Chat:** alterne entre `Std`, `960px`, `1200px` e `Full (94%)` para monitores ultrawide.
- **Favoritos de Mensagens:** passe o mouse sobre qualquer mensagem sua ou resposta da IA e clique no marcador à direita para salvar (com rótulo opcional), voltando direto a qualquer tópico pelo botão de favoritos na barra superior. Pode ser ativado/desativado no Toolkit.
- **Exportação de Chat para Markdown (`.md`) em 1 Clique:** exporta toda a conversa ativa diretamente do disco (incluindo turnos que saíram da área visível) para um arquivo Markdown estruturado.
- **Correções de UI e SO:** painel de Seleção de Modelos mais largo (evita nomes e selos de modelos truncados), persistência de geometria de janela em múltiplos monitores, restauração com clique esquerdo na bandeja do sistema (Tray) do Windows e suporte seguro a `codesign` e `mac_updater.cjs` no macOS.

---

### 4. 🛡️ Limpo, Seguro e 100% Local
- **Sem proxies, sem interceptação de rede, sem manipulação de OAuth/conta e zero telemetria.**
- **Sem necessidade de porta CDP:** aplica hot-reload via `127.0.0.1:39228` e valida cada arquivo atualizado com verificação de sintaxe V8 (`node --check`) antes de aplicar.
- **Desinstalação limpa em 1 clique** diretamente pelo painel do Toolkit na barra superior (ou com um comando de 1 linha no terminal), restaurando o `app.asar` original de fábrica.

---

## ⚡ Instalação em 1 Linha (Windows e macOS)

### Opção 1 — Terminal (Funciona mesmo sem Git)

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex
```

**macOS (Apple Silicon e Intel — inclui reassinatura automática via `codesign`):**
```bash
curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash
```

### Opção 2 — Peça ao Próprio AntiGravity (Prompt de Autoinstalação)
Cole isto em qualquer chat do AntiGravity:
- **Windows:**
  > `Instale o AntiGravity Features (Toolkit) de https://github.com/WiseYaroslav28/antigravity-features-v2 executando no PowerShell: irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.ps1 | iex`
- **macOS:**
  > `Instale o AntiGravity Features (Toolkit) para macOS de https://github.com/WiseYaroslav28/antigravity-features-v2 executando no bash: curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash`

### 🗑️ Desinstalação Limpa
Abra o painel **`i`** do Toolkit → aba **Atualizações** → **Desinstalar toolkit…**, ou execute:
- **Windows:** `irm https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.ps1 | iex`
- **macOS & Linux:** `curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/uninstall.sh | bash`

---

## 🗂️ Arquitetura

| Arquivo / Pasta | Finalidade |
| :--- | :--- |
| [`src/`](../src/) + [`build.cjs`](../build.cjs) | Código-fonte modular (`i18n-core.js`, `helpers.js`, `dict-ui.js`, `dict-plugins.js`, `step-engine.js`, `regex-rules.js`, `dom-engine.js`, `toolkit-features.js`, `topbar-ui.js`, `terminal-boot.js`) compilado com zero dependências (`npm run build`). |
| [`locales/`](../locales/) | Dicionários JSON carregados sob demanda (7.077 termos cada) para `zh-CN`, `zh-TW`, `es`, `pt-BR`, `ja`, `ko`, `de`, `fr`, `uk`, `tr` (armazenados localmente em cache no IndexedDB). |
| [`index.js`](../index.js) | Servidor MCP local, atualizador automático via GitHub, hot-reload HTTP (`/localization.js`), servidor de idiomas sob demanda (`/locales/:lang.json`), monitor local de contexto (`/context-usage`) e exportador Markdown (`/export-chat`) em `127.0.0.1:39228`. |
| [`auto_patcher.cjs`](../auto_patcher.cjs) & [`exit_patcher.cjs`](../exit_patcher.cjs) | Patcher seguro de `app.asar` com validação de sintaxe V8 e troca silenciosa de atualizações em segundo plano. |
| [`mac_updater.cjs`](../mac_updater.cjs) | Atualizador seguro do AntiGravity para macOS com verificação de assinatura SHA-512 + Google LLC `EQHXZ8M8AV` e rollback atômico. |
| [`backup_manager.js`](../backup_manager.js) | Persistência de posição e geometria de janelas em múltiplos monitores. |

---

## 💜 Apoie o Projeto

Se o **AntiGravity Features (Toolkit)** economiza seu tempo todos os dias, você pode apoiar o desenvolvimento de qualquer lugar do mundo:

[![Doar via Tribute Web](https://img.shields.io/badge/💳_Bank_Cards_(Global_%26_CIS)-Tribute_Web-a855f7?style=for-the-badge)](https://web.tribute.tg/d/SGR)
[![Doar via Telegram](https://img.shields.io/badge/✈️_Telegram_Tribute-Stars_%26_Cards-2CA5E0?style=for-the-badge)](https://t.me/tribute/app?startapp=dSGR)

- **💳 Cartões Bancários (Web):** [https://web.tribute.tg/d/SGR](https://web.tribute.tg/d/SGR)
- **✈️ Telegram (Cartões e Telegram Stars):** [https://t.me/tribute/app?startapp=dSGR](https://t.me/tribute/app?startapp=dSGR)
- **💎 Cripto (Ethereum `ETH` / `ERC-20` `USDT`, `USDC`):** `0x729D819802EF2B8Eaab8eE7F0431fE1d288E6688`

---

## 👨💻 Autor e Contribuidores

Criado por **Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))** — [YouTube](https://www.youtube.com/@Yaroslav_Wise) · [TabNews (PT-BR)](https://www.tabnews.com.br/Yaroslav) · [Hashnode (PT-BR · 8 idiomas)](https://wiseyaroslav.hashnode.dev) · [Dev.to (EN)](https://dev.to/yaroslav_wise_48c47c08c84) · [Habr (RU)](https://habr.com/ru/users/Wise_Yaroslav/articles/) · [VC.ru (RU)](https://vc.ru/id6168328) · [Qiita (JA)](https://qiita.com/WiseYaroslav28) · [Velog (KO)](https://velog.io/@wiseyaroslav28/posts)

Agradecimento especial a **[@MrRay57](https://github.com/MrRay57)** pela adaptação para macOS, reassinatura via `codesign`, estilização adaptativa da barra superior e pelo [`mac_updater.cjs`](../mac_updater.cjs) ([PR #1](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/1)–[#4](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/4)).

Agradecimento especial a **[@BasimovIF-AI](https://github.com/BasimovIF-AI)** por propor e implementar o **Indicador de Cota de Modelos `5h/1w`** sempre visível (5 horas e semanal) via `agy usage --json` oficial ([Issue #9](https://github.com/WiseYaroslav28/antigravity-features-v2/issues/9), [PR #10](https://github.com/WiseYaroslav28/antigravity-features-v2/pull/10)).

Licenciado sob a [Licença MIT](../LICENSE).
