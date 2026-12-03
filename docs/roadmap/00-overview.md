# Pulseboard roadmap: overview

> **The 2-month plan (December 2, 2026 – February 1, 2027) is active: `PLAN-2-MONTHS.md`.** It defines priorities, pace and the weekly schedule. This file describes the structure of the roadmap and the full scope of work.

## How to read the roadmap

The work is split into 12 phases (0–11). Each phase is a separate file with tasks. Every task has an ID of the form `PB-<phase>.<number>`, referenced by branches, commits, PRs, `PROGRESS.md` and Claude commands (`/task PB-3.4`, `/review PB-3.4`).

### Task format

```
### PB-3.4 · Title
`type` · mode · ~estimate · priority · depends on: PB-x.y

> 2-month plan: what is trimmed (if anything)

Why                 — business or learning reason
Study               — what to read before starting (docs, sections)
Steps               — what to do
Acceptance criteria — a verifiable checklist (the task's Definition of Done)
Review focus        — what Claude looks at especially closely
Common mistakes     — where people usually stumble
```

### Task types
| Type | Meaning |
|---|---|
| `learning` | Learning task: exercises, sandbox, notes |
| `setup` | Infrastructure, configuration |
| `feature` | User-facing functionality |
| `spike` | Research ending in a decision (usually an ADR) |
| `test` | Test coverage |
| `lab` | Lab: practicing a technique on a separate setup |
| `ops` | Running and operating the local stack |
| `docs` | Documentation |

### Working modes with Claude
| Mode | What Claude does |
|---|---|
| 🎓 **Solo** | Does not write the solution. Explains, gives hints via the ladder (`/hint`), reviews. The developer writes the code |
| 🤝 **Pair** | On request, writes individual parts (for example, a utility or a test), explaining every line. The core of the task is written by the developer |
| 🧱 **Delegate** | Boilerplate and configs: may write them in full, but the developer must be able to explain every line in review |

Most tasks that teach MongoDB, the App Router and multi-tenancy are marked 🎓. That is deliberate.

**Claude may do markup in any task**, including 🎓: JSX, styles, Tailwind, shadcn components. Server code, queries, schemas, Server Actions, authorization and tests are written by the developer.

### Priorities (2-month plan)
| Label | Meaning |
|---|---|
| 🟥 **Must** | Core of the learning goal, never dropped |
| 🟧 **Should** | Done on schedule, dropped first when behind |
| 🟨 **Could** | Only when ahead of schedule |
| ⬛ **Out of plan** | Postponed; can be picked up after the plan |

## Phases and milestones

A learning project that is never deployed to production: the whole stack runs locally in Docker Compose.

| Phase | File | Contents | Full plan | 2 months (Must + Should) |
|---|---|---|--:|--:|
| 0 | `phase-0-learning.md` | MongoDB from scratch and the App Router: exercises and a sandbox | 27.5 h | 18.5 h |
| 1 | `phase-1-setup.md` | Monorepo, Next.js, MongoDB in Docker, `db` package, migrations, seed data, tests | 21 h | 13.5 h |
| 2 | `phase-2-app-router-auth.md` | Route skeleton, UI kit, Better Auth, sessions, cross-subdomain cookie spike | 16 h | 11.5 h |
| 3 | `phase-3-multitenancy.md` | Tenants, subdomains, roles, tenant-scoped repositories, isolation, invitations, migration lab | 33.5 h | 29.5 h |
| | | **🏁 M1 "Skeleton": a multi-tenant foundation with isolation proven by tests** | | **~January 3** |
| 4 | `phase-4-boards-ideas.md` | Boards, ideas, cursor pagination, statuses, comments | 24 h | 16 h |
| 5 | `phase-5-votes-roadmap-cache.md` | Transactional voting, `useOptimistic`, roadmap, caching, load seed, demo | 18.5 h | 14.5 h |
| | | **🏁 M2 "MVP": the main scenario works end to end on the local stack** | | **~January 10** |
| 8 | `phase-8-worker.md` | Worker, change streams, BullMQ, notifications, webhooks | 27 h | 17.5 h |
| 7 | `phase-7-analytics.md` | Aggregations, streaming, trends, profiling | 15 h | 8 h |
| 6 | `phase-6-custom-fields-search.md` | Custom fields, filters, Atlas Search | 18 h | 10 h |
| | | **🏁 M3 "Product": async backend, analytics, flexible schema and search** | | **~January 24** |
| 9 | `phase-9-api-security.md` | API keys, REST API, rate limiting, merging duplicates, security audit | 18 h | 11 h |
| 10 | `phase-10-finish.md` | Logging, errors, e2e, tenant deletion and restore, README | 22 h | 12.5 h |
| | | **🏁 M4 "Finished project"** | **240.5 h** | **162.5 h, ~February 1** |
| 11 | `phase-11-bonus.md` | Pool+silo hybrid, Mongoose, widget, vector search, custom domains, sharding | 28 h | out of plan |

After the MVP the phase order changes: the worker (8) comes before analytics (7) and search (6). Logging and error handling (PB-10.1, PB-10.2) are done right after the MVP. Pace, hours per day and the weekly schedule are in `PLAN-2-MONTHS.md`.

Phases 0–3 are the most learning-dense: MongoDB, the App Router and multi-tenancy are all new at once. The pace usually picks up afterwards.

## Phase dependency graph

```mermaid
flowchart LR
    P0[0 Learning] --> P1[1 Setup]
    P1 --> P2[2 App Router + Auth]
    P2 --> P3[3 Multi-tenancy]
    P3 --> P4[4 Boards and ideas]
    P4 --> P5[5 Votes, cache, MVP]
    P5 --> P6[6 Fields and search]
    P5 --> P7[7 Analytics]
    P5 --> P8[8 Worker]
    P8 --> P9[9 API and security]
    P6 --> P10[10 Finish]
    P7 --> P10
    P9 --> P10
    P10 --> P11[11 Bonus]
```

After the MVP, phases 6, 7 and 8 can be done in any order; the 2-month plan puts phase 8 first because it is the most valuable block for backend skills.

## Skills matrix: where each skill is learned

| Skill | First introduced | Reinforced in |
|---|---|---|
| MongoDB CRUD and operators | PB-0.1 | PB-4.x |
| Aggregation pipeline | PB-0.2 | PB-5.3, PB-7.2–7.4, PB-8.6 |
| Indexes, ESR, `explain` | PB-0.3 | PB-1.7, PB-4.3, PB-5.6, PB-7.6 |
| Modeling and patterns (extended reference, computed, attribute) | PB-0.4 | PB-3.1, PB-4.2, PB-6.2 |
| Transactions | PB-0.5 | PB-3.2, PB-3.9, PB-5.1, PB-9.4 |
| TTL indexes | PB-0.5 | PB-3.9, PB-8.4 |
| Change streams and resume tokens | PB-0.5 | PB-8.3 |
| `$jsonSchema` validators and migrations | PB-1.7 | PB-1.8, PB-3.12 |
| Backfills and data migration | PB-3.12 | PB-11.1 |
| Text index, Atlas Search | PB-6.4 | PB-6.5, PB-6.6 |
| `$merge`, pre-aggregation, time series | PB-7.4 | PB-8.7 |
| Server and Client Components | PB-0.6 | PB-2.1 onwards |
| Server Actions, `useActionState` | PB-0.7 | PB-3.2, PB-4.2 |
| `useOptimistic` | PB-0.7 | PB-5.2 |
| `proxy.ts`, rewrites | PB-2.6 | PB-3.3 |
| Cache Components: `'use cache'`, `cacheTag`, `updateTag` | PB-0.6 | PB-5.4 |
| Streaming and Suspense | PB-0.6 | PB-7.1 |
| Route Handlers | PB-2.3 | PB-6.6, PB-7.5, PB-9.2 |
| Multi-tenant isolation | PB-3.1 | Every task after phase 3 |
| Queues, idempotency, retries | PB-8.2 | PB-8.4, PB-8.5 |
| Security: hashing, HMAC, SSRF, rate limiting | PB-3.9 | PB-8.5, PB-9.1, PB-9.3 |

## Overall Definition of Done (for any task)

- [ ] All acceptance criteria of the task are met.
- [ ] `pnpm check` passes locally (typecheck, lint, test, test:isolation).
- [ ] New queries to tenant-scoped collections are covered by isolation tests.
- [ ] `explain` was checked for new queries and the plan is recorded in the PR.
- [ ] No violations of invariants T1–T15 (`docs/02-multitenancy.md`).
- [ ] `/review` passed; blocker and major findings are fixed.
- [ ] Significant decisions are recorded as ADRs.
- [ ] `/done` updated `docs/PROGRESS.md`: status, actual time, what was learned, tech debt.
