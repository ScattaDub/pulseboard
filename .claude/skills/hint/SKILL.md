---
name: hint
description: Hint via the ladder (direction → concept → plan → snippet) when the developer is stuck
argument-hint: "[1-4] [question or problem description]"
disable-model-invocation: true
---

The developer is stuck. Request: $ARGUMENTS

## Context
1. The current task is in the "Now" section of `docs/PROGRESS.md`. Read it in `docs/roadmap/` and check its mode (🎓 / 🤝 / 🧱).
2. Current changes: `git status`, `git diff`.
3. Find the real cause first: read the code and the error message; if needed, run a test, `typecheck` or an `explain` on the local database. A hint for a misunderstood problem is useless.

## Levels
1. **Direction.** Where to look or which mechanism to apply. 1–2 sentences, ideally as a leading question.
2. **Concept.** How the relevant mechanism works, why it solves the problem, and a link to the exact documentation section.
3. **Plan.** Solution steps or pseudocode without concrete API syntax.
4. **Snippet.** Minimal code for the problematic spot only, not the whole solution.

## Rules
- If no level is given, give level 1 and offer the next one.
- For 🎓 tasks, give level 4 only when the developer explicitly asks for it.
- For 🧱 tasks, you can go straight to level 3–4.
- If the real problem is that the task is poorly worded or the plan is outdated, say so directly.
- Do not restate what the developer has already done correctly.
- For a level 2 hint that depends on an exact API detail, you may delegate the lookup to **`docs-researcher`**; the hint itself stays in the main thread.
