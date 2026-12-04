---
name: antigravity-decisions
description: >-
  Zero-output-token structured classification, rubric scoring, visual QA, and candidate reranking
  via the user's BYOK Google AI Studio key (gemini-decision-1) through the antigravity-features-v2
  MCP server (`gemini_decide`, `gemini_decision_status`). Use whenever you need fast calibrated
  Yes/No, multiple-choice, or rubric scoring over text, logs, code diffs, screenshots, or PDFs
  without spending main LLM generation tokens.
---

# AntiGravity BYOK Decisions Protocol (`gemini-decision-1`)

Use **`gemini_decide`** and **`gemini_decision_status`** from the `antigravity-features-v2` MCP server whenever you need fast, calibrated, non-generative evaluation (binary assertions, classification, rubric scoring, visual screenshot checks, or candidate reranking).

- Runs on the user's own Google AI Studio key (**BYOK**, free tier: **10,000 RPD / 200 RPM / 50,000 TPM**, resets daily at **00:00 America/Los_Angeles PT**).
- Consumes **0 output tokens** and **0 AntiGravity main-model generation tokens**.
- Supports up to **256K input tokens** (text, images, PDFs, audio, video) and **up to 1,000 parallel questions in ONE single request (`1 RPD`)**.

## 1. Golden Rule: Batch Questions to Save Daily Quota (RPD)

Every call to `gemini_decide` counts as **1 RPD** regardless of whether you ask 1 question or 500 questions about the same input.

- **DO** bundle all checks about one document, diff, screenshot, or list of candidates into **1 single `gemini_decide` call** with multiple keys in `questions`.
- **DO NOT** call `gemini_decide` inside a loop asking 1 question per call on the same input.
- Before launching a large multi-call workflow (e.g. >20 calls), call **`gemini_decision_status`** first to verify remaining RPD, RPM, and TPM across the user's key pool.

## 2. Question Types Reference

Pass `questions` as an object mapping short unique IDs to one of three typed schemas:

1. **`noul` (Calibrated Yes/No, returns `0.01..0.99`):**
   ```json
   "has_sql_injection": {
     "type": "noul",
     "instructions": "Does this code snippet contain an unparameterized SQL query vulnerable to injection?"
   }
   ```
2. **`choice` (Single-select across 2–255 options, returns winning key + probabilities):**
   ```json
   "severity": {
     "type": "choice",
     "instructions": "Classify the severity of this bug report.",
     "criteria": {
       "critical": "Data loss, security breach, or crash on startup",
       "major": "Core workflow broken with no easy workaround",
       "minor": "Cosmetic glitch or low-impact edge case"
     }
   }
   ```
3. **`score` (Ordered rubric across 2–255 levels, returns probability-weighted expected score):**
   ```json
   "clarity": {
     "type": "score",
     "instructions": "Rate how clearly the PR description explains root cause and verification.",
     "criteria": [
       "Missing or empty explanation",
       "Vague summary without verification",
       "Clear root cause and test plan",
       "Comprehensive root cause, trade-offs, and concrete evidence"
     ]
   }
   ```

## 3. Multimodal Inputs (Screenshots, PDFs, Code Files)

Never paste raw base64 into the prompt! Pass `input` as an array with `{ "type": "file", "path": "/abs/path/to/file.png" }` (supports `.png`, `.jpg`, `.webp`, `.gif`, `.pdf`, `.mp3`, `.wav`, `.mp4`, or text/code files up to 15 MB) — the local MCP server reads and encodes files automatically:

```json
{
  "input": [
    { "type": "text", "text": "Evaluate this UI screenshot against our visual QA checklist." },
    { "type": "file", "path": "C:/path/to/screenshot.png" }
  ],
  "questions": {
    "no_overlap": { "type": "noul", "instructions": "Are all buttons and labels cleanly separated with zero overlapping text?" },
    "contrast_ok": { "type": "noul", "instructions": "Is the primary text easily legible against the background?" }
  }
}
```

## 4. Respect the Quota Footer & Failover State

Every `gemini_decide` reply ends with a live quota summary:
- `Quota: 42/9500 RPD · 2/180 RPM · 1.4k/45k TPM (key "Primary", resets in 11h 15m)`

- If `gemini_decide` returns `NO_API_KEY`, tell the user to add their free Google AI Studio key in **AntiGravity Features `(i)` → Gemini Decisions (BYOK)**.
- If a key hits `429` or reaches the configured soft cap, the MCP server automatically fails over to the next healthy key in the user's pool (or reports the exact PT midnight reset countdown if all keys are exhausted).
