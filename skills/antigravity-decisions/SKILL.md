---
name: antigravity-decisions
description: >-
  Zero-output-token structured classification, rubric scoring, visual QA, and candidate
  reranking via the user's BYOK Google AI Studio key (gemini-decision-1) through the
  antigravity-features-v2 MCP server (`gemini_decide`, `gemini_decision_status`). Use
  for fast calibrated Yes/No, multiple-choice, or rubric scoring over text, logs, code
  diffs, screenshots, or PDFs without spending main LLM generation tokens.
---

# AntiGravity BYOK Decisions Protocol (`gemini-decision-1`)

Use **`gemini_decide`** and **`gemini_decision_status`** from `antigravity-features-v2` whenever you need fast, calibrated, non-generative evaluation (binary assertions, classification, rubric scoring, visual screenshot QA, or candidate reranking).

- Runs on the user's free **Google AI Studio BYOK key** (**10,000 RPD / 200 RPM / 50,000 TPM**, resets daily at **00:00 America/Los_Angeles PT**), shared with **CrossMem** (`~/.crossmem/providers.json`, managed in **AntiGravity Features `(i) → Модели`**).
- Consumes **0 output tokens** and **0 main-model quota**; accepts up to **256K input tokens** (text, images, PDFs, audio, video).

## Core Rules
1. **Golden Rule — Batch into 1 Request (1 RPD = up to 1,000 Questions):**
   - Bundle every check about the same document, diff, screenshot, or candidate list into **1 single `gemini_decide` call** with multiple keys in `questions`. Never loop 1 question per call on the same input.
   - Before launching a batch >20 calls, call **`gemini_decision_status`** first to verify remaining RPD/RPM/TPM across the key pool.
2. **Choose the right schema type:**
   - `noul` — calibrated Yes/No (`0.01..0.99`).
   - `choice` — single-select across 2–255 labeled options (returns winner + probabilities).
   - `score` — ordered rubric across 2–255 levels (returns expected score).
3. **Pass local files by path (never raw base64):**
   - Include `{ "type": "file", "path": "/abs/path/to/file.png" }` in `input` (supports `.png`, `.jpg`, `.webp`, `.gif`, `.pdf`, `.mp3`, `.wav`, `.mp4`, text/code up to 15 MB).
4. **Respect shared quota & errors:**
   - Remember CrossMem's Pre-Turn Radar and `memory_pipeline(filter.question)` share the same `gemini-decision-1` daily pool; inspect the live `Quota:` footer on every response.
   - On `NO_API_KEY`, direct the user to add a free Google AI Studio key in **AntiGravity Features `(i) → Модели`** (or CrossMem **`(i) → Models`**) — never ask them to paste raw keys into chat.
   - On `429` or soft-cap hit, the MCP server fails over automatically across configured keys or reports the exact PT midnight reset timer.

## On-Demand Reference (Load ONLY When Needed)
- [references/schemas-and-patterns.md](references/schemas-and-patterns.md) — Exact JSON payloads for `noul`, `choice`, `score`, multimodal Visual QA / PDF checks, candidate reranking, and failover behavior.
