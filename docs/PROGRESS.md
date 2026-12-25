# Pulseboard progress

> Maintained by `/task`, `/review`, `/done` and `/quiz` (through the `progress-keeper` subagent). Manual edits are fine too. The plan and its rules: `docs/roadmap/PLAN-2-MONTHS.md`.

## Now

Nothing in progress.

## Schedule (Must + Should)

Planned net hours. "Cumulative" is the planned hours of tasks that should be accepted by the end of the week.

> **Decision (2026-12-12):** the dates are soft. When behind, the schedule shifts later; the scope stays as planned and no Should tasks are dropped. The table below is kept as the original baseline for comparison.

| Week | Dates | Plan, h | Cumulative, h | Accepted by end of week, h | Milestones | Comment |
|---|---|--:|--:|--:|---|---|
| 1 | Dec 2 – Dec 6 | 12.5 | 12.5 | 0 |  | |
| 2 | Dec 7 – Dec 13 | 19.5 | 32 | 3 |  | |
| 3 | Dec 14 – Dec 20 | 19 | 51 | |  | |
| 4 | Dec 21 – Dec 27 | 17 | 68 | 6 |  | |
| 5 | Dec 28 – Jan 3 | 17.5 | 85.5 | | M1 | |
| 6 | Jan 4 – Jan 10 | 20 | 105.5 | | M2 | |
| 7 | Jan 11 – Jan 17 | 18.5 | 124 | |  | |
| 8 | Jan 18 – Jan 24 | 18 | 142 | | M3 | |
| 9 | Jan 25 – Feb 1 | 20.5 | 162.5 | | M4 | |

## Statuses

⬜ not started · 🟡 in progress · 🔁 changes requested · ✅ accepted · ⏭ skipped or out of plan

Priorities: 🟥 Must · 🟧 Should · 🟨 Could · ⬛ Out of plan

## Phase 0. Learning: MongoDB and App Router (plan M+S ~18.5 h)

| ID | Task | Prio | Mode | Plan, h | Week | Actual, h | Status | Accepted |
|---|---|:-:|:-:|--:|:-:|--:|:-:|---|
| PB-0.1 | MongoDB: documents and CRUD | 🟥 | 🎓 | 3 | 1 | 4.5 | ✅ | 2026-12-12 |
| PB-0.2 | MongoDB: aggregation pipeline | 🟥 | 🎓 | 3 | 1 | ~4 | ✅ | 2026-12-25 |
| PB-0.3 | MongoDB: indexes and explain | 🟥 | 🎓 | 2.5 | 1 | | ⬜ | |
| PB-0.4 | MongoDB: data modeling | 🟥 | 🎓 | 2.5 | 1 | | ⬜ | |
| PB-0.5 | MongoDB: replica sets, transactions, change streams, TTL | 🟥 | 🎓 | 1.5 | 1 | | ⬜ | |
| PB-0.6 | App Router: the mental model | 🟥 | 🎓 | 3.5 | 2 | | ⬜ | |
| PB-0.7 | React 19: forms, Server Actions, optimistic UI | 🟥 | 🎓 | 2 | 2 | | ⬜ | |
| PB-0.8 | Getting to know the project documents | ⬛ | 🎓 | — | — | | ⏭ | |
| PB-0.9 | Phase 0 checkpoint quiz | 🟥 | 🎓 | 0.5 | 2 | | ⬜ | |

## Phase 1. Setup and infrastructure (plan M+S ~13.5 h)

| ID | Task | Prio | Mode | Plan, h | Week | Actual, h | Status | Accepted |
|---|---|:-:|:-:|--:|:-:|--:|:-:|---|
| PB-1.1 | Repository and monorepo | 🟥 | 🧱 | 1.5 | 2 | | ⬜ | |
| PB-1.2 | Next.js app | 🟥 | 🧱 | 1 | 2 | | ⬜ | |
| PB-1.3 | Linting, formatting, hooks | 🟥 | 🧱 | 1 | 2 | | ⬜ | |
| PB-1.4 | MongoDB, Redis and Mailpit in Docker Compose | 🟥 | 🧱 | 1.5 | 2 | | ⬜ | |
| PB-1.5 | Configuration and environment variables | 🟥 | 🎓 | 0.5 | 2 | | ⬜ | |
| PB-1.6 | The db package: client and types | 🟥 | 🎓 | 2.5 | 2 | | ⬜ | |
| PB-1.7 | Indexes and validators as code | 🟥 | 🎓 | 2 | 2 | | ⬜ | |
| PB-1.8 | Mini migration runner | 🟥 | 🎓 | 1 | 2 | | ⬜ | |
| PB-1.9 | Seed data | 🟥 | 🤝 | 1 | 2 | | ⬜ | |
| PB-1.10 | Test infrastructure | 🟥 | 🤝 | 1.5 | 2 | | ⬜ | |
| PB-1.11 | CI with GitHub Actions | ⬛ | 🧱 | — | — | | ⏭ | |

## Phase 2. App Router skeleton and authentication (plan M+S ~11.5 h)

| ID | Task | Prio | Mode | Plan, h | Week | Actual, h | Status | Accepted |
|---|---|:-:|:-:|--:|:-:|--:|:-:|---|
| PB-2.1 | Route and layout skeleton | 🟥 | 🎓 | 2.5 | 3 | | ⬜ | |
| PB-2.2 | UI kit and base design | 🟥 | 🧱 | 1 | 3 | | ⬜ | |
| PB-2.3 | Better Auth: integration | 🟥 | 🤝 | 2.5 | 3 | | ⬜ | |
| PB-2.4 | Sign-up and sign-in forms | 🟥 | 🤝 | 1.5 | 3 | | ⬜ | |
| PB-2.5 | Server-side session | 🟥 | 🎓 | 1.5 | 3 | | ⬜ | |
| PB-2.6 | proxy.ts: optimistic route protection | 🟥 | 🎓 | 1 | 3 | | ⬜ | |
| PB-2.7 | Spike: session across subdomains and the local domain | 🟥 | 🎓 | 1.5 | 3 | | ⬜ | |

## Phase 3. Multi-tenant core (plan M+S ~29.5 h)

| ID | Task | Prio | Mode | Plan, h | Week | Actual, h | Status | Accepted |
|---|---|:-:|:-:|--:|:-:|--:|:-:|---|
| PB-3.1 | Tenant and membership model | 🟥 | 🎓 | 1.5 | 3 | | ⬜ | |
| PB-3.2 | Company sign-up | 🟥 | 🎓 | 3 | 3 | | ⬜ | |
| PB-3.3 | Subdomain routing in proxy.ts | 🟥 | 🎓 | 3 | 3 | | ⬜ | |
| PB-3.4 | Server-side tenant resolution | 🟥 | 🎓 | 1.5 | 4 | | ⬜ | |
| PB-3.5 | Authorization: memberships and roles | 🟥 | 🎓 | 3 | 4 | | ⬜ | |
| PB-3.6 | Tenant-scoped repositories | 🟥 | 🎓 | 4 | 4 | | ⬜ | |
| PB-3.7 | Isolation tests | 🟥 | 🎓 | 3 | 4 | | ⬜ | |
| PB-3.8 | "My companies" and the switcher | 🟥 | 🧱 | 1 | 4 | | ⬜ | |
| PB-3.9 | Team invitations | 🟥 | 🎓 | 3 | 4 | | ⬜ | |
| PB-3.10 | Team management | 🟧 | 🎓 | 1.5 | 4 | | ⬜ | |
| PB-3.11 | Company settings and slug change | 🟧 | 🤝 | 1 | 5 | | ⬜ | |
| PB-3.12 | Lab: migrating single-tenant data to multi-tenant | 🟥 | 🎓 | 4 | 5 | | ⬜ | |

🏁 **M1 "Skeleton"** — planned: ~Jan 3, actual: 

## Phase 4. Boards, ideas, statuses, comments (plan M+S ~16 h)

| ID | Task | Prio | Mode | Plan, h | Week | Actual, h | Status | Accepted |
|---|---|:-:|:-:|--:|:-:|--:|:-:|---|
| PB-4.1 | Boards | 🟥 | 🎓 | 2 | 5 | | ⬜ | |
| PB-4.2 | Creating an idea | 🟥 | 🎓 | 2.5 | 5 | | ⬜ | |
| PB-4.3 | Idea list and cursor pagination | 🟥 | 🎓 | 4 | 5 | | ⬜ | |
| PB-4.4 | Idea page | 🟥 | 🎓 | 1.5 | 5 | | ⬜ | |
| PB-4.5 | Statuses and the state machine | 🟥 | 🎓 | 2.5 | 5 | | ⬜ | |
| PB-4.6 | Comments | 🟥 | 🎓 | 2.5 | 6 | | ⬜ | |
| PB-4.7 | Editing and soft-deleting an idea | 🟧 | 🎓 | 1 | 6 | | ⬜ | |
| PB-4.8 | Action audit log | ⬛ | 🤝 | — | — | | ⏭ | |
| PB-4.9 | Tenant site branding | ⬛ | 🧱 | — | — | | ⏭ | |

## Phase 5. Voting, roadmap, caching (plan M+S ~14.5 h)

| ID | Task | Prio | Mode | Plan, h | Week | Actual, h | Status | Accepted |
|---|---|:-:|:-:|--:|:-:|--:|:-:|---|
| PB-5.1 | Transactional voting | 🟥 | 🎓 | 4 | 6 | | ⬜ | |
| PB-5.2 | Vote button with optimistic UI | 🟥 | 🎓 | 2 | 6 | | ⬜ | |
| PB-5.3 | Public roadmap | 🟥 | 🎓 | 1.5 | 6 | | ⬜ | |
| PB-5.4 | Caching public pages | 🟥 | 🎓 | 4 | 6 | | ⬜ | |
| PB-5.5 | Tenant site SEO | ⬛ | 🤝 | — | — | | ⏭ | |
| PB-5.6 | Load seed and performance check | 🟥 | 🎓 | 2 | 6 | | ⬜ | |
| PB-5.7 | MVP demo and retrospective | 🟥 | 🎓 | 1 | 6 | | ⬜ | |

🏁 **M2 "MVP"** — planned: ~Jan 10, actual: 

## Phase 8. Worker and asynchronous processing (plan M+S ~17.5 h)

| ID | Task | Prio | Mode | Plan, h | Week | Actual, h | Status | Accepted |
|---|---|:-:|:-:|--:|:-:|--:|:-:|---|
| PB-8.1 | Worker application | 🟥 | 🤝 | 2 | 7 | | ⬜ | |
| PB-8.2 | Queues with BullMQ | 🟥 | 🎓 | 2 | 7 | | ⬜ | |
| PB-8.3 | Change streams → domain events | 🟥 | 🎓 | 3.5 | 7 | | ⬜ | |
| PB-8.4 | Notifications | 🟥 | 🎓 | 3 | 7 | | ⬜ | |
| PB-8.5 | Webhooks | 🟧 | 🎓 | 3.5 | 7 | | ⬜ | |
| PB-8.6 | Counter reconciliation | 🟧 | 🎓 | 1.5 | 7 | | ⬜ | |
| PB-8.7 | Scheduling background jobs | 🟨 | 🤝 | 1 | if ahead | | ⬜ | |
| PB-8.8 | Realtime updates | ⬛ | 🎓 | — | — | | ⏭ | |
| PB-8.9 | Worker tests | 🟥 | 🤝 | 2 | 7 | | ⬜ | |

## Phase 7. Analytics (plan M+S ~8 h)

| ID | Task | Prio | Mode | Plan, h | Week | Actual, h | Status | Accepted |
|---|---|:-:|:-:|--:|:-:|--:|:-:|---|
| PB-7.1 | Dashboard: skeleton and streaming | 🟥 | 🎓 | 1.5 | 8 | | ⬜ | |
| PB-7.2 | Metrics with aggregations | 🟥 | 🎓 | 3.5 | 8 | | ⬜ | |
| PB-7.3 | Trending ideas | 🟧 | 🎓 | 2 | 8 | | ⬜ | |
| PB-7.4 | Pre-aggregation: dailyStats | 🟨 | 🎓 | 2 | if ahead | | ⬜ | |
| PB-7.5 | Exporting ideas to CSV | 🟨 | 🎓 | 1.5 | if ahead | | ⬜ | |
| PB-7.6 | Profiling and index review | 🟧 | 🎓 | 1 | 8 | | ⬜ | |

## Phase 6. Custom fields and search (plan M+S ~10 h)

| ID | Task | Prio | Mode | Plan, h | Week | Actual, h | Status | Accepted |
|---|---|:-:|:-:|--:|:-:|--:|:-:|---|
| PB-6.1 | Custom field builder | 🟧 | 🤝 | 2 | 8 | | ⬜ | |
| PB-6.2 | Field values and dynamic validation | 🟧 | 🎓 | 2.5 | 8 | | ⬜ | |
| PB-6.3 | Filtering by custom fields | 🟧 | 🎓 | 2.5 | 8 | | ⬜ | |
| PB-6.4 | Text search with a text index | ⬛ | 🎓 | — | — | | ⏭ | |
| PB-6.5 | Atlas Search | 🟧 | 🎓 | 3 | 8 | | ⬜ | |
| PB-6.6 | "Similar ideas" while creating | 🟨 | 🎓 | 2 | if ahead | | ⬜ | |

🏁 **M3 "Product"** (after phases 8, 7 and 6) — planned: ~Jan 24, actual: 

## Phase 9. Public API and security (plan M+S ~11 h)

| ID | Task | Prio | Mode | Plan, h | Week | Actual, h | Status | Accepted |
|---|---|:-:|:-:|--:|:-:|--:|:-:|---|
| PB-9.1 | API keys | 🟧 | 🎓 | 2 | 9 | | ⬜ | |
| PB-9.2 | REST API v1 | 🟧 | 🎓 | 2.5 | 9 | | ⬜ | |
| PB-9.3 | Rate limiting | 🟧 | 🎓 | 2 | 9 | | ⬜ | |
| PB-9.4 | Merging duplicates | 🟧 | 🎓 | 3.5 | 9 | | ⬜ | |
| PB-9.5 | Security audit | 🟥 | 🎓 | 1 | 9 | | ⬜ | |
| PB-9.6 | Platform admin area | ⬛ | 🤝 | — | — | | ⏭ | |

## Phase 10. Finish: quality and operations (plan M+S ~12.5 h)

| ID | Task | Prio | Mode | Plan, h | Week | Actual, h | Status | Accepted |
|---|---|:-:|:-:|--:|:-:|--:|:-:|---|
| PB-10.1 | Logging and request tracing | 🟧 | 🤝 | 2 | 6 | | ⬜ | |
| PB-10.2 | Error handling | 🟧 | 🎓 | 1 | 7 | | ⬜ | |
| PB-10.3 | E2E tests | 🟧 | 🎓 | 2.5 | 9 | | ⬜ | |
| PB-10.4 | Tenant data export and deletion | 🟧 | 🎓 | 2.5 | 9 | | ⬜ | |
| PB-10.5 | Backup and restore of a single tenant | 🟧 | 🎓 | 2 | 9 | | ⬜ | |
| PB-10.6 | The whole stack with one command | 🟨 | 🧱 | 1 | if ahead | | ⬜ | |
| PB-10.7 | README and portfolio documentation | 🟥 | 🎓 | 1.5 | 9 | | ⬜ | |
| PB-10.8 | Final review and retrospective | 🟥 | 🎓 | 1 | 9 | | ⬜ | |

🏁 **M4 "Finished project"** — planned: ~Feb 1, actual: 

## Phase 11. Bonus (plan M+S ~0 h)

| ID | Task | Prio | Mode | Plan, h | Week | Actual, h | Status | Accepted |
|---|---|:-:|:-:|--:|:-:|--:|:-:|---|
| PB-11.1 | Hybrid isolation: a dedicated database per tenant | ⬛ | 🎓 | — | — | | ⏭ | |
| PB-11.2 | A Mongoose version of a repository | ⬛ | 🎓 | — | — | | ⏭ | |
| PB-11.3 | Embeddable widget | ⬛ | 🤝 | — | — | | ⏭ | |
| PB-11.4 | Vector search for duplicates | ⬛ | 🎓 | — | — | | ⏭ | |
| PB-11.5 | Custom tenant domains | ⬛ | 🤝 | — | — | | ⏭ | |
| PB-11.6 | Sharding: choosing a key | ⬛ | 🎓 | — | — | | ⏭ | |
| PB-11.7 | Changelog | ⬛ | 🤝 | — | — | | ⏭ | |

## Quizzes

| Date | Topic | Score | Weak spots |
|---|---|---|---|
| | | | |

## Learning log

<!-- Format:
### PB-x.y · YYYY-MM-DD
- what I learned
- what was not obvious
-->

### PB-0.2 · 2026-12-25
- Filter before `$lookup`, and look up by an indexed field. Item 3a (`$lookup` into `comments` with no index on `comments.movie_id`) took ~161 s with a NestedLoopJoin; item 3b (filter first) took ~23 ms with 243 indexed lookups.
- The same operator behaves differently by position: `$sum` inside `$group` is an accumulator over documents; outside `$group` it sums the elements of an array.
- Missing fields never raise errors in MongoDB. Documents with a missing grouping field silently fall into the `null` group. `$exists` does not catch the empty array that `$lookup` creates. A field computed in a stage is not visible to that same stage.
- Embedding is a JOIN done at write time. In item 8, the SQL JOIN and GROUP BY became computations inside one document. The cost is that frequent updates hit a single document.
- Process: at the developer's request, most stage comments in items 1, 3, 4, 6 and 8 were written by Claude; the pipeline code was written by the developer. The quiz scenario where `$unwind` dropping documents is a bug was provided by Claude.

### PB-0.1 · 2026-12-12
- Documents are read with query filters and changed with update operators (`$set`, `$inc`, `$push`, and others). `updateOne` without operators is rejected by the driver, which prevents an accidental full-document replacement.
- `matchedCount` is the number of documents the filter matched; `modifiedCount` is the number actually changed. A write that sets a field to its current value matches but does not modify.
- `upsert: true` inserts a new document when nothing matches. `findOneAndUpdate` with `returnDocument` returns the document either before or after the update.
- Not obvious: BSON comparison is strict about types. A string `_id` never matches an ObjectId `_id`, and `findOne` returns `null` without an error.
- Not obvious: `$gt` and similar operators skip values of other BSON types, so non-numeric values are silently left out of a numeric range.
- Not obvious: `{ field: null }` matches both a stored `null` and a missing field.

## Tech debt

| # | Where | What | From task | Priority | Resolved in |
|---|---|---|---|---|---|
| 1 | `learning/mongo/02-aggregation.js`, item 3 conclusion | Claim that an index on `comments.movie_id` speeds up item 3a is not measured; verify with `explain('executionStats')` | PB-0.2 | Medium | open (PB-0.3) |
| 2 | `learning/mongo/02-aggregation.js`, item 3 | `$lookup` in its `pipeline` form (correlated subquery) not practiced; needed for invariant T4 (tenant filter inside `$lookup`) | PB-0.2 | High | open (before PB-3.6) |

## Bugs found

| # | Description | Found in | Fixed in |
|---|---|---|---|
| | | | |

## Dropped from the plan

| Task | Date | Reason |
|---|---|---|
| | | |

## Retrospectives

<!-- After each milestone: what worked, what was hard, planned vs actual time, what to change in the approach -->
