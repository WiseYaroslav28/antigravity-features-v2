---
name: antigravity-memory
description: >-
  Fast local AntiGravity conversation search via the antigravity-features-v2 MCP server
  (SQLite FTS5 BM25+, Conversation Relation Graph, and optional local ONNX semantic
  vector search e5-small). Use to recall prior AntiGravity chats by concept or keyword
  instead of grepping raw transcript.jsonl files, or pair with CrossMem for cross-IDE
  Chronicle memory across AntiGravity, Codex, and Claude.
---

# AntiGravity Memory & Conversation Search Protocol

## 1. Pick the Right Memory Tool First (CrossMem vs AntiGravity Memory)
- **Cross-IDE recall, 3-plane Chronicle, screenshots/PDFs, or Smart `/compact`:** prefer the **`crossmem`** MCP tools (`memory_search`, `memory_showcase`, `memory_pipeline`, `memory_media`) when `crossmem` is connected — they cover **AntiGravity + Codex + Claude** in one index.
- **Local semantic ONNX search (`e5-small`) or AntiGravity-only graph lookup:** use **`search_conversations`**, **`read_conversation_turns`**, and **`get_related_conversations`** from `antigravity-features-v2` (works 100% offline with zero API keys, including RU↔EN concept matching when `vector=ON`).
- **Never** shell-grep `~/.gemini/antigravity/brain/*/transcript.jsonl` when `search_conversations` is available — the SQLite index runs in ~15–40 ms and strips tool noise automatically.

## 2. Narrow-First "Matryoshka" Retrieval (Keep Context Clean)
1. **Start narrow (`search_conversations` / `memory_search`), widen only if needed:**
   - *Current chat only:* pass `conversationId` (or `sessionUid` in `crossmem`) — zero noise from neighbor chats.
   - *Current project:* pass `workspace` (active project folder basename) + `scope: "project"` (and `sources: ["agy"]` / `["codex"]` / `["agy","codex"]` in `crossmem` to target any IDE combination).
   - *All chats / global:* omit `workspace` or use `scope: "all"` only when narrow search misses or the user asks across projects.
   - Start with `limit: 6` (up to `10` for broad topics), use `role: "user" | "agent"` when filtering speaker, and keep `includeSubagents: false` unless inspecting subagent logs.
2. **Adapt to the `Capabilities:` header:**
   - `vector=ON`: send **1 natural-language semantic query** (RU↔EN cross-lingual supported); RRF merges `fts5`, `semantic`, and `hybrid` hits automatically.
   - `vector=OFF`: if the prompt uses abstract phrasing or synonyms, split into **2–3 short parallel keyword/root queries** (2–4 high-signal terms each).
   - `graph=ON`: follow `↳ Related:` links or call `get_related_conversations(conversationId)` to jump across shared edited files, code symbols, and adjacent sessions (~3 ms).
3. **Targeted read (`read_conversation_turns`):** open only the **1–2 best hits** using `aroundStep` with `limit: 4..6` (expand to `10..14` only if the decision spans more turns).
4. **Cite cleanly:** always link past AntiGravity chats as `[Title](conversation://<conversation-id>)`.

## On-Demand Reference (Load ONLY When Needed)
- [references/retrieval-strategies.md](references/retrieval-strategies.md) — Query-splitting tactics for `vector=OFF` vs `vector=ON` hybrid RRF, Conversation Graph traversal patterns, and combining AntiGravity ONNX search with CrossMem Chronicle.
