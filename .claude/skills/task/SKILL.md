---
name: task
description: Walk through a Pulseboard task before starting — purpose, concepts, approach, no solution code
argument-hint: PB-x.y
disable-model-invocation: true
---

Walk through task $ARGUMENTS before the developer starts. Do not write solution code.

## 1. Context
1. Find the task: the line `### $ARGUMENTS ` in `docs/roadmap/phase-*.md`. Read all of it, including the priority and the "2-month plan" line: anything marked optional there is not part of the plan.
2. Read only the parts of the documents the task references (US-*, BR-*, T*, X*, ADRs, architecture sections).
3. In `docs/PROGRESS.md`, check the dependencies from the "depends on" field. If any is not accepted, warn and ask whether to continue.
4. If the task is already in progress, look at the current state of the code (`git status`, branch) to avoid repeating the obvious.
5. In parallel with your own reading, delegate to **`progress-keeper`**: operation `start $ARGUMENTS` with today's date and the suggested branch name. Use its "SCHEDULE" line. If the task is ⬛ Out of plan, or 🟨 Could while behind schedule, say so before the walkthrough.
6. If you need exact documentation sections or want to verify an API detail, delegate the lookup to **`docs-researcher`** instead of relying on memory.

## 2. Response
Structure:
- **Essence.** 2–3 sentences: what changes for the user and what the task teaches.
- **New concepts.** For each: a 2–4 sentence explanation, an analogy with PostgreSQL, Pages Router or NestJS (where it fits) and where the analogy breaks down, and the exact place in the documentation (for Next.js, the path in `apps/web/node_modules/next/dist/docs/`).
- **Approach.** A step-by-step plan at the level of decisions. For 🎓, leading questions and directions rather than answers. For 🧱, it can be more concrete.
- **Decisions you have to make yourself.** 2–5 questions the developer must answer in the code or the PR. They will be checked in review.
- **Where people usually go wrong.** From the task section plus your own observations.
- **Branch and breakdown.** Branch name `pb-x.y-<short>`, the estimate broken down by step.
- **What can go to Claude.** Which parts are markup (Claude may write it) and which the developer writes.
- **Schedule.** Planned week; ahead or behind, in one line.

## 3. Progress
`progress-keeper` has already recorded the start (step 1.5); confirm its "UPDATED" summary.

The walkthrough itself is yours: do not delegate it. Finally, offer (optionally) to have the developer retell the plan in their own words — you will give feedback before any code is written.
