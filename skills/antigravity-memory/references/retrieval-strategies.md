# Retrieval Strategies & Graph Traversal (`antigravity-memory`)

Read this reference when crafting complex recall queries, troubleshooting zero-hit searches, or combining AntiGravity ONNX vector search with CrossMem.

## 1. Reading the `Capabilities:` Header
Every `search_conversations` response begins with a live capabilities summary:
- `Capabilities: fts5=ON (BM25+stemming+AND->OR), vector=OFF, graph=ON (2049 chats)`
- `Capabilities: fts5=ON (BM25+stemming+AND->OR), vector=ON (gemma-2, 1936 chunks), graph=ON (2049 chats)`

## 2. Mode-Specific Query Tactics
### When `vector=OFF` (or `vector=PENDING`) — Lexical FTS5 BM25+
- The SQLite FTS5 engine removes RU/EN stopwords, stems tokens, and falls back from strict `AND` to soft `OR` with BM25 + recency/workspace boost.
- **Synonym gap fix:** When the user asks conceptually (*"how did we avoid double tax in Bishkek?"*) while the old chat used technical terms (*"Kyrgyzstan VAT EAEU royalty"*), issue **2–3 short parallel `search_conversations` calls** (2–4 distinct high-signal roots each) instead of one long sentence.
- Use exact identifiers (filename, error code, function name, commit SHA) when available — FTS5 ranks exact symbol hits highest.

### When `vector=ON` — Hybrid ONNX (`gemma-2` / `bge-m3`) + FTS5 RRF
- Send **1 concise natural-language query** (1–2 sentences, any language). Cross-lingual RU↔EN matching works natively.
- Trust result badges:
  - `hybrid`: matched **both** exact keywords and semantic meaning (highest precision).
  - `semantic`: matched by concept even with zero overlapping words.
  - `fts5`: exact lexical match.

### When `graph=ON` — Conversation Relation Graph (~3 ms)
- Inspect `↳ Related:` lines on top hits or call `get_related_conversations({ conversationId })`.
- Graph edges connect chats via shared edited file paths, code symbols, explicit `conversation://` links, and adjacent same-project sessions — ideal when a bug fix was split across 2–3 follow-up threads.

## 3. Pairing with CrossMem (`v5.x` / `CrossMem v1.12+`)
- Found an old AntiGravity chat via ONNX semantic search (`vector=ON`) that contains an enduring architectural rule? Record or surgically update (`factOperations`) the canonical rule in CrossMem via `memory_save` so Codex, Claude, OpenCode, and Kiro sessions in the same project also see it.
- Need to search **Codex**, **Claude**, **OpenCode**, **Kiro**, or local **Markdown/Obsidian (`knowledge`)** docs, batch-expand **3-plane Chronicle pointers** (`focusItemIds`), or locate indexed **screenshots/PDFs**? Switch to the `crossmem` skill (`memory_pipeline` / `memory_showcase` / `memory_media`).
