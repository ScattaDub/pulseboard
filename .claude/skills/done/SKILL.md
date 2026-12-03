---
name: done
description: Accept a Pulseboard task — checks, acceptance criteria, Definition of Done, then PROGRESS.md and schedule status via the progress-keeper subagent
argument-hint: PB-x.y
disable-model-invocation: true
---

Acceptance of task $ARGUMENTS.

## 1. Checks (yourself, in the main thread)
1. Run `pnpm check` (typecheck, lint, test, test:isolation); if the script does not exist yet, run the checks that do exist. If anything fails, stop: the task is not accepted, list the reasons.
2. Go through the task's acceptance criteria (`docs/roadmap/phase-*.md`) and the overall Definition of Done (`docs/roadmap/00-overview.md`). Provide evidence for every item. An unmet item means the task is not accepted. Do not require items that the "2-month plan" line makes optional.
3. If this session had a review with 🔴 or 🟠 findings, make sure they are resolved.

## 2. Ask the developer
Ask in a single message:
- how many hours the task actually took;
- 2–3 things they learned;
- what tech debt remains. Suggest your own items if you see them in the code.

## 3. Update progress (delegate)
Delegate to **`progress-keeper`**: operation `accept $ARGUMENTS`, today's date, the actual hours, what was learned and the tech debt items (it writes everything in English). Check its "UPDATED" summary.

## 4. Wrap-up
- Suggest a commit message and a PR title in Conventional Commits format.
- Suggest the next task (from `progress-keeper`'s "NEXT", checked against dependencies) and note when a new phase starts (mention the phase quiz if there is one).
- **Schedule status:** relay `progress-keeper`'s "SCHEDULE" line. If it lists "DROP CANDIDATES", suggest dropping them in that order and explain the trade-off in one sentence each.
- Do not commit or push unless asked.
