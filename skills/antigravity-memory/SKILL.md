---
name: antigravity-memory
description: >-
  Fast local memory and full-text search across past AntiGravity conversations via the
  antigravity-features-v2 MCP server (SQLite FTS5 BM25+, optional Graph & Vector layers).
  Use whenever the user asks to recall past discussions, prior decisions, bugs, configs,
  or solutions from earlier chats instead of grepping raw transcript.jsonl files.
---

# AntiGravity Memory & Conversation Search Protocol

Use the `antigravity-features-v2` MCP tools **`search_conversations`** and **`read_conversation_turns`** whenever the user asks to remember, find, or verify something from earlier chats or earlier parts of a long conversation.

> **Never** shell-grep `~/.gemini/antigravity/brain/*/transcript.jsonl` when `search_conversations` is available — `search_conversations` queries the native SQLite FTS5 index in ~15–40 ms and strips tool noise and system prompts automatically.

## 1. Check Active Capabilities First

Every `search_conversations` response starts with a capability header, for example:
- `Capabilities: fts5=ON (BM25+stemming+AND->OR), vector=OFF, graph=ON (2049 chats)`
- `Capabilities: fts5=ON (BM25+stemming+AND->OR), vector=ON (e5-small, 1936 chunks), graph=ON (2049 chats)`

Adapt your query strategy to the active layers:

1. **When `vector=OFF` (or `vector=PENDING`) — Lexical FTS5 BM25+ mode:**
   - The engine strips RU/EN stopwords, applies stem matching, and falls back from `AND` to soft `OR` with BM25 + recency/workspace boosting.
   - If the user describes a topic **abstractly or with synonyms** (e.g., *"how did we avoid double tax in Bishkek?"* when the chat said *"Kyrgyzstan VAT EAEU royalty"*), **translate the concept into 2–3 short parallel keyword/root queries** (2–4 high-signal terms each) and call `search_conversations` in parallel.
2. **When `vector=ON` (Hybrid Semantic ONNX + FTS5 RRF mode):**
   - Pass **1 natural-language semantic query** (1–2 concise sentences, any language — supports RU↔EN cross-lingual matching) directly; the Reciprocal Rank Fusion engine merges exact keyword hits (`fts5`), semantic hits (`semantic`), and consensus hits (`hybrid`) automatically.
   - Results tagged `hybrid` matched BOTH exact terms and meaning; results tagged `semantic` matched purely by concept even with zero shared words.
3. **When `graph=ON` (Conversation Relation Graph active):**
   - Inspect any `↳ Related:` links attached to top search hits, or call **`get_related_conversations`** with a `conversationId` to traverse shared edited files, code symbols, direct `conversation://` citations, and adjacent same-project sessions in ~3 ms.

## 2. Progressive "Matryoshka" Retrieval (Keep Context Clean)

To avoid flooding your context window with irrelevant chat logs:

1. **Step 1 — Narrow Search (`search_conversations`):**
   - Start with `limit: 6` (or up to `10` for broad topics).
   - Pass `workspace` (basename of the active project folder) if the question is project-specific.
   - Pass `conversationId` if searching inside the current chat or a known thread.
   - Keep `includeSubagents: false` (default) unless explicitly searching background subagent logs.
2. **Step 2 — Targeted Read (`read_conversation_turns`):**
   - Pick only the **1–2 most relevant hits** from Step 1.
   - Call `read_conversation_turns` with `aroundStep` from the search hit and `limit: 4`–`6`.
   - Read a wider window (`limit: 10`–`14`) only if the decision spans more turns.
3. **Step 3 — Cite Cleanly:**
   - Always link cited past chats using `[Title](conversation://<conversation-id>)` so the user can jump straight to the source thread.
