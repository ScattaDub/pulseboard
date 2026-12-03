---
name: review
description: Strict review of Pulseboard changes against the task's acceptance criteria, multi-tenancy invariants and project conventions, orchestrated through the reviewer, query-analyst and tenancy-auditor subagents
argument-hint: "[PB-x.y | security | architecture]"
disable-model-invocation: true
---

Run a review. Argument: $ARGUMENTS

Modes:
- `PB-x.y` or empty — review the changes for a task (if no ID is given, take the current task from the "Now" section of `docs/PROGRESS.md`; if it is empty, ask).
- `security` — security review of the changed code (or of the whole repository if there are no changes).
- `architecture` — holistic review of the repository against `docs/`: divergences and tech debt.

## Mode `PB-x.y`: orchestrate
1. Determine the task ID and the base branch (`main`, or the first commit if `main` does not exist yet). Run `git diff --stat <base>...HEAD` and `git status` to see what changed.
2. Delegate in parallel:
   - **`reviewer`** — pass the task ID, the base branch and any concerns from this conversation (for example, what the developer said they were unsure about);
   - **`query-analyst`** — only if files in `packages/db` changed; pass the base branch and the changed files.
3. **Verify** the reports. Open the code at every 🔴 and 🟠 finding and confirm it. Drop or downgrade anything you cannot confirm; add anything important the subagents missed. Interpret the query plans yourself: a `COLLSCAN`, an in-memory `SORT` or a high `docsExamined / nReturned` ratio on a frequent query is at least 🟠.
4. Present the result in the format below. Write the comprehension questions yourself (the reviewer's candidates are a starting point).

## Mode `security`
Do it yourself in the main thread, and run **`tenancy-auditor`** in parallel on the changed paths (or the whole repository). Cover: authentication and authorization in every Server Action and Route Handler, input validation, mass assignment, open redirects, SSRF, XSS in user content, CSV injection, secrets, security headers, dependency audit (`pnpm audit`). Verify the auditor's findings before presenting them.

## Mode `architecture`
Do it yourself in the main thread: compare the code with `docs/02-multitenancy.md`, `docs/03-architecture.md` and the ADRs; list divergences (code wrong vs. docs outdated) and tech debt.

## Response format

### Verdict: ✅ Approved | 🔁 Changes requested | ⛔ Not ready for review
2–3 sentences on the main points.

### Acceptance criteria
| Criterion | Status | Evidence |
|---|---|---|

### Findings
Grouped by severity: 🔴 → 🟠 → 🟡 → 💡. Each finding:
- `path/to/file.ts:line` — what is wrong;
- why it matters: a concrete scenario or consequence;
- direction of the fix. For 🎓 tasks, no ready-made code; for 🤝 and 🧱 a snippet is fine.

### Query plans
The rows from `query-analyst` with your interpretation (only if queries changed).

### What was done well
1–3 specific decisions, not generic praise.

### Comprehension questions
2–3 questions about the key decisions in this code. Do not answer them yourself.

### What to read
1–3 exact documentation sections, if the review revealed gaps.

## Rules
- Do not fix the code unless asked.
- Every finding has a file and a line. No vague "could be improved".
- Do not lower the severity to be nice. Do not inflate it to look strict.
- Do not require anything the task's "2-month plan" line marks as optional.
- On ✅, suggest `/done PB-x.y`. On 🔁, ask `progress-keeper` to run `changes-requested PB-x.y`.
