# Phase 4. Boards, ideas, statuses, comments

**Phase goal:** the core product content on top of the multi-tenant core. There is plenty of routine CRUD here, but every task has a MongoDB nuance: cursor pagination, optimistic concurrency, denormalization.

**Phase outcome:** the team creates boards, users submit ideas and comment, an admin moves ideas through statuses.

For every new repository method: an isolation test and an `explain` in the PR.

---

### PB-4.1 · Boards
`feature` · 🎓 · ~2 h · 🟥 Must · depends on: PB-3.6, PB-3.5

> **2-month plan:** The plan-based board limit (BR-10) is optional. Claude does the admin UI markup.

**Why.** US-3.1, BR-10, BR-11.

**Study.** The compound unique index `{ tenantId, slug }`. Plan limits: why "count, then insert" allows a race and when that is acceptable.

**Steps.**
1. A `boards` repository: list, by slug, create, update, archive.
2. Admin area: board list, create and edit, public/private.
3. Plan-based board limit (BR-10). Write in the PR which race the implementation allows and why that is acceptable for a plan limit (or solve it if you disagree).
4. Public board navigation on the tenant site: private boards are visible only to the team.

**Acceptance criteria.**
- [ ] The same board slug is allowed in different tenants but not within one.
- [ ] A guest does not see private boards in the navigation or via a direct link (404).
- [ ] Isolation tests for `boards`.

---

### PB-4.2 · Creating an idea
`feature` · 🎓 · ~2.5 h · 🟥 Must · depends on: PB-4.1, PB-0.7

**Why.** US-4.1. The reference Server Action that the others will resemble.

**Study.** Architecture doc, section 7.2. The extended reference pattern (`author: { userId, name }`). BR-8, BR-12.

**Steps.**
1. An idea Zod schema in `packages/shared` (without `tenantId`, `votesCount`, `status`: the server sets them).
2. Repository method `ideas.create`.
3. Server Action: session → tenant → `ensureCustomerMembership` → board access → validation → create → redirect to the idea page.
4. A form with `useActionState`, field errors, pending state.
5. A placeholder for rate limiting (BR-15): a `rateLimit(key)` interface without an implementation for now (PB-9.3).

**Acceptance criteria.**
- [ ] Extra form fields (`tenantId`, `votesCount`) are ignored (test).
- [ ] An idea on a private board can be created only by team members.
- [ ] The form works with JavaScript disabled.

**Review focus.** Mass assignment, the order of checks, schema reuse on client and server.

---

### PB-4.3 · Idea list and cursor pagination
`feature` · 🎓 · ~4 h · 🟥 Must · depends on: PB-4.2, PB-0.3

> **2-month plan:** Not trimmed: the main query of the system.

**Why.** US-4.2, NFR-3, NFR-4. The most frequent query in the system.

**Study.** Architecture doc, sections 6.2 (`ideas`, indexes) and 7.5. Sorting with `$in` on an index prefix (the `SORT_MERGE` stage). `searchParams` as a Promise.

**Steps.**
1. `ideas.list({ boardId, status?, sort, cursor?, limit })` for the `top` and `new` sorts.
2. Cursor: base64url of the last item's sort values. An invalid cursor → the first page, no 500.
3. Status filter. Figure out how an "all open statuses" query (`$in`) uses the index and choose an approach.
4. The board page: a Server Component, parameters from `searchParams`, a "show more" button.
5. `explain` for every combination of sort and filter on a seed of 10,000 ideas in one tenant (generate it). Make sure there is no `COLLSCAN` and no in-memory `SORT`.

**Acceptance criteria.**
- [ ] Pagination neither loses nor duplicates ideas when `votesCount` values are equal (test).
- [ ] Every query variant has a plan without `COLLSCAN` and without a blocking `SORT`; numbers in the PR.
- [ ] The cursor cannot be used to bypass the tenant filter (it contains only sort values).

**Review focus.** Correctness of the "after the cursor" condition, indexes matching the sorts, stable ordering.

**Common mistakes.** `skip`. A cursor on `votesCount` alone without `_id`. A sort that does not match the index direction.

---

### PB-4.4 · Idea page
`feature` · 🎓 · ~1.5 h · 🟥 Must · depends on: PB-4.3

**Why.** US-4.3, T3, T11.

**Steps.**
1. `ideas.findById(id)` with `{ _id, tenantId }`.
2. The page: `parseObjectId(params.ideaId)` → `null` gives `notFound()`. An idea from another board or a deleted one → 404.
3. `generateMetadata` with the title and description.
4. DTO mapping in `features/ideas/dto.ts`: string ids, no internal fields.
5. Tests: another tenant's id, an invalid id, a deleted idea.

**Acceptance criteria.**
- [ ] All three cases return the same 404.
- [ ] Not a single `ObjectId` reaches the client (check the props of Client Components).

---

### PB-4.5 · Statuses and the state machine
`feature` · 🎓 · ~2.5 h · 🟥 Must · depends on: PB-4.4

**Why.** US-4.5, BR-16–BR-18. An introduction to optimistic concurrency in MongoDB.

**Study.** Conditional updates (a filter on the expected current value), `matchedCount`. `$push` with `$slice` to bound an array.

**Steps.**
1. `packages/shared/src/status.ts`: a transition table, a `canTransition(from, to)` function, unit tests.
2. `ideas.changeStatus(id, from, to, by)`: `updateOne({ _id, tenantId, status: from }, { $set: { status: to, lastActivityAt }, $push: { statusHistory: { $each: [...], $slice: -50 } } })`.
3. `matchedCount === 0` → tell the cases apart: the idea does not exist (404) or the status has already changed (conflict, BR-18).
4. UI in the admin area and a status badge on the tenant site. Status history on the idea page.

**Acceptance criteria.**
- [ ] An invalid transition is rejected.
- [ ] Test: two parallel changes from the same status — one succeeds, the other gets a conflict.
- [ ] History is capped at 50 entries.

**Review focus.** Atomicity (no "read → check → write"), distinguishing "not found" from "conflict".

---

### PB-4.6 · Comments
`feature` · 🎓 · ~2.5 h · 🟥 Must · depends on: PB-4.4

> **2-month plan:** Editing your own comments is optional.

**Why.** US-6.1, US-6.2, BR-22, BR-23. A denormalized counter and visibility enforced in the query.

**Study.** The computed pattern (the `commentsCount` counter). Options for maintaining a counter: a transaction, or `$inc` after the insert plus reconciliation.

**Steps.**
1. A `comments` repository: list by idea (ascending by date, paginated), create, edit your own, soft delete.
2. Visibility: for guests and `customer`, the filter `visibility: 'public'` is set in the database query (BR-23).
3. `commentsCount`: pick an approach and justify it in the PR (voting in PB-5.1 uses a transaction — you can compare).
4. UI: list, form, an "internal" toggle for the team.

**Acceptance criteria.**
- [ ] Test: a `customer` does not get internal comments even by calling the repository directly with their role.
- [ ] The counter matches the number of visible comments after a series of creates and deletes.

---

### PB-4.7 · Editing and soft-deleting an idea
`feature` · 🎓 · ~1 h · 🟧 Should · depends on: PB-4.5

> **2-month plan:** Soft delete only. Editing ideas is optional.

**Why.** US-4.4, BR-13, BR-14.

**Steps.**
1. Editing: the author while the status is `open`, or an admin. The status condition goes into the update filter.
2. Soft delete: `deletedAt`. All repository read methods exclude deleted ideas by default. Think about how this affects indexes and which queries must see deleted ideas (audit, reconciliation).
3. Update the isolation and list tests.

**Acceptance criteria.**
- [ ] A deleted idea is not visible in any list and returns 404 by link.
- [ ] The author cannot edit an idea in the `planned` status (only if editing is implemented).

---

### PB-4.8 · Action audit log
`feature` · 🤝 · ~2 h · ⬛ Out of plan · depends on: PB-4.5, PB-3.10

> ⬛ **Outside the 2-month plan.** Important actions are written to the log for now (PB-10.1). A dedicated audit collection comes after the plan.

**Why.** Who changed a status or a role, or deleted an idea, and when. Also useful for the platform admin area (T12).

**Steps.**
1. The `auditLog` collection (migration, indexes, 365-day TTL).
2. An `audit(action, target, meta)` helper that takes the actor and the tenant from the context.
3. Hook it into status changes, idea deletion, team and settings changes.
4. An audit page in the admin area (owner, admin).

**Acceptance criteria.**
- [ ] Every listed action writes a record.
- [ ] Records contain no secrets and no unnecessary personal data.

---

### PB-4.9 · Tenant site branding
`feature` · 🧱 · ~2 h · ⬛ Out of plan · depends on: PB-3.11, PB-2.2

> ⬛ **Outside the 2-month plan.** Merged into PB-3.11.

**Why.** US-2.4: the tenant's color and logo on the public site.

**Steps.**
1. `[tenant]/layout.tsx` sets the accent CSS variable from `tenant.branding.primaryColor`.
2. Color validation (hex only) — protection against CSS injection.
3. Logo and name in the tenant site header.

**Acceptance criteria.**
- [ ] A color value like `red; background: url(...)` is rejected on save.
- [ ] Different tenants have different accent colors.
