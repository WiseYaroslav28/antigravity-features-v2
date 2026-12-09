---
name: crossmem
description: >-
  Fast (<50ms) cross-IDE local memory across AntiGravity, Codex, and Claude plus a
  3-plane Chronicle (active focus, medium summaries, open-topic radar, handoffs, and
  lazy media L0/L1 index). Use before re-deriving past decisions, debugging recurring
  bugs, searching chats from another IDE, finding screenshots/PDFs, or handing work
  off across apps.
---

# CrossMem — Agent Usage Rules

1. **Read progressively (never dump everything upfront):**
   - **Plane 1** cards in `memory_showcase` already include full Layer 3 depth — do not re-fetch them.
   - **Plane 2** and **Plane 3** rows are a compact radar/index. Drill into full depth via `memory_showcase(focusItemId="...")` **only** when the current task actually touches that topic or module.
2. **Respect trust & option tags (`epistemicStatus`):**
   - `user_canon` and `verified` are hard constraints.
   - `unverified` claims should be verified in code before acting.
   - `rejected_verified` / `refuted_myth` option branches must **not** be re-proposed unless new evidence changes the premise.
3. **Scope & IDE filtering:**
   - Default to the active workspace (`scope: "project"`). Expand to `scope: "all"` only when explicitly looking across projects.
   - When the user mentions a specific app (*"how we fixed this in Codex"*), pass `sources: ["codex"]` (`agy | codex | claude`).
4. **Use `memory_pipeline` for multi-step lookups:**
   - Chain `search -> related -> read_turns -> filter -> project_fields` in **one** tool call so large intermediate excerpts stay server-side out of context.
5. **Use `memory_media` for files, screenshots, PDFs, and audio:**
   - Check compact `L0` summary first (`action: "search"`).
   - Pull `L1` outline/timestamps + original `file://` path (`action: "get_l1"`) only when detail is needed, then open the original file only if necessary.
   - Discover new IDE screenshots/files with zero API calls via `action: "scan"`. Run `action: "enrich"` only when the user explicitly wants AI descriptions generated for pending images/PDFs/audio (prefer small `limit` or `onlySince`).
6. **Before compacting a long chat or switching IDEs:**
   - Call `memory_showcase(scope="compact-prep", sessionUid="...")` to separate must-keep decisions, 1-line anchors, and safe-to-drop small talk before running `/compact` or saving a handoff.
7. **Keep memory crisp with `memory_save`:**
   - Enrich an existing open card (`topicId`) instead of creating duplicates on short confirmations.
   - Use `supersedesTopicId` when a new decision replaces an older one (preserves history cleanly).
   - Update a `kind: "handoff"` card at major milestones or when switching between AntiGravity, Codex, and Claude.
8. **Open the native interactive dashboard (`memory_app_open`):**
   - Whenever the user asks to open CrossMem, view/edit memory cards visually, build a Smart `/compact` prompt, connect another IDE, or configure API keys (*«открой CrossMem»*, *"open CrossMem"*, *"configure CrossMem keys"*), call `memory_app_open({ tab })` (`search | chronicle | compact | media | settings`). It renders a native MCP App UI (`ui://crossmem/dashboard.html`) right inside Codex Desktop, Claude Desktop, Cursor, and AntiGravity — no external browser needed.
