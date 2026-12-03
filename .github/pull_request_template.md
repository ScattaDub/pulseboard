## Task
PB-x.y — <title> (link to the section in `docs/roadmap/`)

## What was done
-

## Acceptance criteria
<!-- copy the checklist from the task and tick what is done -->
- [ ]

## New and changed MongoDB queries
<!-- for each: collection, filter/sort, index, plan from explain('executionStats') -->
| Query | Index | Stage | keysExamined / docsExamined / nReturned |
|---|---|---|---|
| | | IXSCAN | |

## Tenant isolation checklist
- [ ] All queries to tenant-scoped collections go through repositories (T2)
- [ ] Lookups by `_id` always include `tenantId` (T3)
- [ ] `$lookup` / `$unionWith` / search filter by tenant (T4, T13)
- [ ] New indexes start with `tenantId`; unique indexes are compound (T5, T6)
- [ ] `tenantId` does not come from the client (T7)
- [ ] Permissions are checked on the server (T8)
- [ ] Cache keys and tags contain `tenantId` (T9)
- [ ] Isolation tests added for new methods
- [ ] Not applicable (the task does not touch data)

## Checks
- [ ] `pnpm check` (typecheck, lint, test, test:isolation)
- [ ] `/review` passed

## What I learned
<!-- 2–3 items; they go into PROGRESS.md -->
