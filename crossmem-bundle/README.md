# 🧠 `crossmem` *(v1.0.0 · MIT)*

> **One local brain for all your AI coding apps.**  
> Sub-50ms offline-first cross-IDE memory search (**AntiGravity 2.0 Desktop**, **OpenAI Codex Desktop**, **Claude Desktop / Code**) + optional **3-plane smart Chronicle** (topics, decisions, rejected options, archive revival, and cross-IDE handoffs).

- **100% local & read-only on your IDE logs** — zero binary patching, zero cloud sync, zero telemetry.
- **Zero native C++ addons** — built on Node.js (`>= 22.5`) `node:sqlite` (`WAL` + `busy_timeout=5000`), only 2 dependencies (`@modelcontextprotocol/sdk`, `zod`).
- **Two honest levels:**
  1. **Fast Librarian (`< 50 ms`, 0 API keys):** incremental `byte_offset` log indexing, SQLite `FTS5 BM25+` (RU/EN stemming + `AND → OR`), cross-IDE IDF Relation Graph, built-in secret & `base64` redactor, and SHA-256 lazy media/document memory (`L0/L1/L2`).
  2. **Smart Chronicle (opt-in LLM — zero fake regex cards!):** 3-layer topic cards with `Plane 1 / 2 / 3` attention shelves, zero loss of open topics, non-mutating archive resurrection via Pre-Turn Radar, epistemic trust tags (`user_canon`, `verified`, `unverified`, `disputed`, `refuted`), versioned revisions + `undo`, and `pinned` lock against automated overwrites.
- **Pluggable Chronicle engines:** `off` (default) · `byok-gemini` (key pool + PT quota guard) · `openai-compat` · `anthropic` · `ollama` (4B–9B+ local) · `native-light`.

## 8 Explicit MCP Tools

| Tool | Purpose |
| :--- | :--- |
| `memory_search` | Cross-IDE `< 50 ms` search (`sources`, `excludeSources`, `scope: project\|linked\|all`, `since`, `minScore`) |
| `memory_read_turns` | Read exact dialogue turns from any indexed session (`agy:*`, `codex:*`, `claude:*`) |
| `memory_related` | Cross-IDE IDF Relation Graph (shared files/symbols/citations) + parallel active chats |
| `memory_showcase` | 3-plane Chronicle showcase (`compact \| balanced \| deep`) or single-card L3 `focusItemId` |
| `memory_save` | Create, enrich, change state, `supersedesTopicId`, `pin`, or `undo` a 3-layer Chronicle card |
| `memory_media` | Dedicated lazy multimodal index (`search`, `get_l1`, `register`) for images, PDFs, audio, docs |
| `memory_pipeline` | Strictly declarative JSON batch (`search → related → read_turns → filter → project_fields`, **0 `eval`**) |
| `memory_status` | Index stats per IDE, detected Desktop apps, provider status (zero secrets), and `reindex` |

## Quick Commands (Local Testing)

```bash
npm test
node bin/crossmem.js index
node bin/crossmem.js status
node bin/crossmem.js search "your query" --scope all
node bin/crossmem.js setup --dry-run
```

## License

MIT — Yaroslav Wise ([@WiseYaroslav28](https://github.com/WiseYaroslav28))
