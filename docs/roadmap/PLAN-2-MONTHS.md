# 2-month plan: December 2, 2026 – February 1, 2027

> This file overrides the timelines in `00-overview.md`. Tasks and their content stay in the phase files; this file defines priorities, pace and the schedule. Every task heading shows a priority, and if a task's scope is trimmed, there is a "2-month plan" line right under the heading.

## Summary

- The full plan was about **240 hours**. The 2-month version is **162.5 hours** of required and desirable work (Must + Should), plus 7.5 hours of "if ahead" work (Could). About 30% less.
- The core of the learning goal is untouched: MongoDB from scratch, multi-tenant isolation with tests, the single-tenant data migration lab, transactions, cursor pagination, tenant-keyed caching, change streams and queues, aggregations.
- **Recommended pace: about 3–3.5 hours a day** (roughly 22 hours a week), for example 2 hours on weekdays and 6 hours on each weekend day.
- The full original plan in 2 months would need 4.5–5 hours **every** day. That is not sustainable for a side project, hence the trimmed plan.

## How much time it takes

The numbers include a 20% buffer for debugging and the unexpected. Two months are 62 days, or about 8.9 weeks.

| Option | Scope (net) | With 20% buffer | Per day, every day | Per week | Example split |
|---|--:|--:|--:|--:|---|
| **Minimum:** 🟥 Must only | 121 h | ~145 h | ~2.3 h | ~16.5 h | 1.5 h on weekdays + 4.5 h on weekend days |
| **Recommended:** 🟥 Must + 🟧 Should | 162.5 h | ~195 h | ~3.2 h | ~22 h | 2 h on weekdays + 6 h on weekend days |
| Everything, including 🟨 Could | 170 h | ~204 h | ~3.3 h | ~23 h | 2 h on weekdays + 6.5 h on weekend days |
| Original plan, untrimmed | 240.5 h | ~290 h | ~4.7 h | ~33 h | 3.5 h on weekdays + 7.5 h on weekend days |

The holidays at the end of December and the start of January are a natural buffer. Extra hours on those days close a gap or free up time for 🟨 Could tasks.

## Priorities

| Label | Meaning | What to do with it |
|---|---|---|
| 🟥 **Must** | Core of the learning goal | Never dropped. If Must work is more than a week behind, rebuild the plan with Claude |
| 🟧 **Should** | Important but not core | Done on schedule. When behind, dropped first, in the order below |
| 🟨 **Could** | Nice to have | Only when ahead of schedule |
| ⬛ **Out of plan** | Postponed | Stays in the documents; can be picked up after February 1 |

## Where the time was saved

1. **Claude does the markup.** Markup is not a learning goal of this project. The rule applies to every task, including 🎓: Claude may write JSX, styles, Tailwind and shadcn components. Server code, MongoDB queries, schemas, Server Actions, authorization and tests are written by the developer.
2. **Merged tasks:** PB-0.8 into PB-0.4, PB-4.9 into PB-3.11, PB-6.4 into PB-6.5.
3. **Out of plan** (the reason is in each task): GitHub Actions CI (PB-1.11, replaced by a local `pnpm check`), the audit log collection (PB-4.8), SEO, sitemap and OG images (PB-5.5), realtime via SSE (PB-8.8), the platform admin area (PB-9.6), slug changes, the whole bonus phase 11.
4. **Trims inside tasks.** Optional exercises, "optional" parts and secondary variants. See the "2-month plan" line under each task heading.

**Not trimmed at all:** PB-3.6 (tenant-scoped repositories), PB-3.7 (isolation tests), PB-3.12 (migration lab), PB-4.3 (cursor pagination), PB-5.1 (transactional voting), PB-5.4 (tenant-keyed caching), PB-10.5 (restoring a single tenant).

## By phase

| Phase | Before, h | 🟥 Must | 🟧 Should | 🟨 Could | Now (M+S), h | Out of plan |
|---|--:|--:|--:|--:|--:|---|
| 0. Learning: MongoDB and App Router | 27.5 | 18.5 | 0 | 0 | 18.5 | PB-0.8 |
| 1. Setup | 21 | 13.5 | 0 | 0 | 13.5 | PB-1.11 |
| 2. App Router and authentication | 16 | 11.5 | 0 | 0 | 11.5 | — |
| 3. Multi-tenant core | 33.5 | 27 | 2.5 | 0 | 29.5 | — |
| 4. Boards and ideas | 24 | 15 | 1 | 0 | 16 | PB-4.8, PB-4.9 |
| 5. Votes, roadmap, caching | 18.5 | 14.5 | 0 | 0 | 14.5 | PB-5.5 |
| 6. Custom fields and search | 18 | 0 | 10 | 2 | 10 | PB-6.4 |
| 7. Analytics | 15 | 5 | 3 | 3.5 | 8 | — |
| 8. Worker | 27 | 12.5 | 5 | 1 | 17.5 | PB-8.8 |
| 9. API and security | 18 | 1 | 10 | 0 | 11 | PB-9.6 |
| 10. Finish | 22 | 2.5 | 10 | 1 | 12.5 | — |
| 11. Bonus | 28 | 0 | 0 | 0 | 0 | whole phase |
| **Total (phases 0–10)** | **240.5** | **121** | **41.5** | **7.5** | **162.5** | |

## Weekly schedule

Hours in the table are net, without the 20% buffer. 🟧 marks Should tasks; the rest are Must. After the MVP the phase order changes: the worker (phase 8) comes before analytics and search, because it is the most valuable block for backend skills and should not end up at the end, where time usually runs out.

| Week | Dates | Focus | Tasks | Net hours |
|---|---|---|---|--:|
| 1 | Dec 2 – Dec 6 | MongoDB from scratch: CRUD, aggregations, indexes, modeling, transactions | PB-0.1, PB-0.2, PB-0.3, PB-0.4, PB-0.5 | 12.5 |
| 2 | Dec 7 – Dec 13 | App Router and React 19 in a sandbox, then project infrastructure (phase 1) | PB-0.6, PB-0.7, PB-0.9, PB-1.1, PB-1.2, PB-1.3, PB-1.4, PB-1.5, PB-1.6, PB-1.7, PB-1.8, PB-1.9, PB-1.10 | 19.5 |
| 3 | Dec 14 – Dec 20 | App Router skeleton and authentication (phase 2), start of the multi-tenant core | PB-2.1, PB-2.2, PB-2.3, PB-2.4, PB-2.5, PB-2.6, PB-2.7, PB-3.1, PB-3.2, PB-3.3 | 19 |
| 4 | Dec 21 – Dec 27 | Multi-tenant core: roles, tenant-scoped repositories, isolation tests, invitations | PB-3.4, PB-3.5, PB-3.6, PB-3.7, PB-3.8, PB-3.9, PB-3.10 🟧 | 17 |
| 5 | Dec 28 – Jan 3 | Migration lab and the start of boards and ideas (phase 4) | PB-3.11 🟧, PB-3.12, PB-4.1, PB-4.2, PB-4.3, PB-4.4, PB-4.5<br>🏁 **M1 "Skeleton"** | 17.5 |
| 6 | Jan 4 – Jan 10 | Comments, voting, caching, MVP (phase 5), logging and errors | PB-4.6, PB-4.7 🟧, PB-5.1, PB-5.2, PB-5.3, PB-5.4, PB-5.6, PB-5.7, PB-10.1 🟧<br>🏁 **M2 "MVP"** | 20 |
| 7 | Jan 11 – Jan 17 | Worker: change streams, queues, notifications, webhooks (phase 8) | PB-10.2 🟧, PB-8.1, PB-8.2, PB-8.3, PB-8.4, PB-8.6 🟧, PB-8.9, PB-8.5 🟧 | 18.5 |
| 8 | Jan 18 – Jan 24 | Analytics (phase 7), custom fields and Atlas Search (phase 6) | PB-7.1, PB-7.2, PB-7.3 🟧, PB-7.6 🟧, PB-6.1 🟧, PB-6.2 🟧, PB-6.3 🟧, PB-6.5 🟧<br>🏁 **M3 "Product"** | 18 |
| 9 | Jan 25 – Feb 1 | API and security (phase 9), finish (phase 10) | PB-9.1 🟧, PB-9.2 🟧, PB-9.3 🟧, PB-9.4 🟧, PB-9.5, PB-10.3 🟧, PB-10.4 🟧, PB-10.5 🟧, PB-10.7, PB-10.8<br>🏁 **M4 "Finished project"** | 20.5 |

**Checkpoint every Sunday.** Compare `PROGRESS.md` with the schedule (`/done` does this automatically when a task is accepted).

## If you fall behind

1. **Up to 4 hours behind** — absorb it with the buffer or on holidays.
2. **More than 4 hours behind** — drop 🟧 Should tasks in this order (least important for the learning goal first):
   1. PB-9.1, PB-9.2 — API keys and REST API;
   2. PB-9.3 — rate limiting;
   3. PB-6.5 — Atlas Search;
   4. PB-10.3 — e2e tests;
   5. PB-7.3, PB-7.6 — trends and profiling;
   6. PB-8.5 — webhooks;
   7. PB-6.1–PB-6.3 — custom fields;
   8. PB-9.4 — merging duplicates;
   9. PB-10.4, PB-10.5 — tenant deletion and restore;
   10. PB-3.10, PB-3.11, PB-4.7, PB-8.6, PB-10.1, PB-10.2.
3. **Must work more than a week behind** — ask Claude to rebuild the schedule (for example, "rebuild the plan based on PROGRESS.md").
4. Mark a dropped task in `PROGRESS.md` with ⏭ and the reason. It can be done after February 1.

## If you're ahead

Take 🟨 Could tasks: PB-6.6 (similar ideas), PB-7.4 (pre-aggregation), PB-7.5 (CSV export), PB-8.7 (job scheduling), PB-10.6 (the whole stack with one command). Then the "optional" parts of tasks already done.
