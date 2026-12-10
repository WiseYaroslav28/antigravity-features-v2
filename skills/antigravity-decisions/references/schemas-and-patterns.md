# `gemini_decide` JSON Schemas & Evaluation Patterns

Read this reference when constructing `questions` payloads, multimodal file checks, or candidate rerankers for `gemini_decide`.

## 1. Question Type Schemas
Pass `questions` as an object mapping short unique IDs to one of three typed schemas:

### `noul` — Calibrated Yes/No (`0.01..0.99`)
```json
{
  "has_sql_injection": {
    "type": "noul",
    "instructions": "Does this code snippet contain an unparameterized SQL query vulnerable to injection?"
  }
}
```

### `choice` — Single-Select (2–255 options)
```json
{
  "severity": {
    "type": "choice",
    "instructions": "Classify the severity of this bug report.",
    "criteria": {
      "critical": "Data loss, security breach, or crash on startup",
      "major": "Core workflow broken with no easy workaround",
      "minor": "Cosmetic glitch or low-impact edge case"
    }
  }
}
```

### `score` — Ordered Rubric (2–255 levels)
```json
{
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
}
```

## 2. Multimodal Visual QA & PDF Check (1 RPD for Entire Checklist)
Never paste raw base64 — pass `{ "type": "file", "path": "..." }` (`.png`, `.jpg`, `.webp`, `.gif`, `.pdf`, `.mp3`, `.wav`, `.mp4`, or code/text <= 15 MB):

```json
{
  "input": [
    { "type": "text", "text": "Evaluate this UI screenshot against our visual QA checklist." },
    { "type": "file", "path": "C:/path/to/screenshot.png" }
  ],
  "questions": {
    "no_overlap": { "type": "noul", "instructions": "Are all buttons and labels cleanly separated with zero overlapping text?" },
    "contrast_ok": { "type": "noul", "instructions": "Is the primary text easily legible against the background?" },
    "layout_grade": {
      "type": "score",
      "instructions": "Grade visual hierarchy and spacing polish.",
      "criteria": ["Broken layout", "Usable but cramped", "Clean alignment", "Production-grade polish"]
    }
  }
}
```

## 3. Shared Pool, Quota Footer & Failover
Every reply ends with a live quota summary:
`Quota: 42/9500 RPD · 2/180 RPM · 1.4k/45k TPM (key "Primary", resets in 11h 15m)`

- **Shared key pool:** Keys added in **AntiGravity Features `(i) → Модели`** sync to `0600 ~/.crossmem/providers.json` and power both `gemini_decide` and CrossMem's `memory_pipeline(filter.question)` / Chronicle Pre-Turn Radar.
- **Automatic failover:** When one key hits `429` or its soft cap, requests fail over to the next healthy key automatically without interrupting the agent.
- **Missing key (`NO_API_KEY`):** Tell the user to add a free Google AI Studio key in **AntiGravity Features `(i) → Модели`** (multiple keys from separate Google AI Studio projects sum their daily free RPD limits).
