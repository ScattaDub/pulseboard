# Phase 5. Voting, roadmap, caching

**Phase goal:** the product's main mechanic (votes) built on transactions with an instant UI response, a public roadmap, and caching of public pages with tenant-scoped keys.

**Phase outcome (milestone M2, MVP):** the whole main scenario works end to end on the local stack: company → board → idea → votes → status change → roadmap.

---

### PB-5.1 · Transactional voting
`feature` · 🎓 · ~4 h · 🟥 Must · depends on: PB-4.4, PB-3.2

> **2-month plan:** Not trimmed.

**Why.** US-5.1, BR-19–BR-21. The classic "record + counter" problem under concurrent access.

**Study.** Architecture doc, sections 6.2 (`votes`) and 7.3. The `TransientTransactionError` and `UnknownTransactionCommitResult` errors. Why the unique index is the main protection against double votes, and the transaction is the protection against counter drift.

**Steps.**
1. The `votes` collection (migration, validator, indexes).
2. `votes.add(ideaId, userId)` in a transaction: insert the vote and `$inc: { votesCount: 1 }` on the idea, with a condition on an allowed status (BR-20). A duplicate (`11000`) → idempotent success without an increment.
3. `votes.remove(ideaId, userId)`: delete, and `$inc: -1` only if the vote was actually deleted.
4. `vote` and `unvote` Server Actions following chain 7.2, with `ensureCustomerMembership`.
5. Tests:
   - 20 parallel votes by one user → 1 vote, `votesCount = 1`;
   - 20 parallel votes by different users → 20;
   - a vote for a `done` idea is rejected;
   - removing a non-existent vote does not push the counter below zero.

**Acceptance criteria.**
- [ ] All concurrency tests pass reliably (run them 10 times in a row).
- [ ] No side effects inside the transaction.
- [ ] Isolation tests for `votes`.

**Review focus.** `session` in every operation, conditions in the filters, behavior on `11000` inside the transaction (the transaction is aborted — how is that handled).

**Common mistakes.** Catching `11000` inside the transaction callback and continuing to use the aborted transaction. `$inc` without checking that the insert actually happened.

---

### PB-5.2 · Vote button with optimistic UI
`feature` · 🎓 · ~2 h · 🟥 Must · depends on: PB-5.1, PB-0.7

**Why.** US-5.1, US-5.2: a click responds instantly, an error rolls back.

**Study.** `useOptimistic`, `startTransition`. Separating cacheable and personal data (architecture doc, 7.4).

**Steps.**
1. A `VoteButton` Client Component: counter and "I voted" state, `useOptimistic`, rollback and a toast on error.
2. Guest: a click leads to sign-in with `returnTo` pointing to the idea.
3. "Did I vote" for a list: one query `votes.find({ tenantId, userId, ideaId: { $in: ids } })`, not a query per idea. `explain` in the PR.
4. Personal data renders separately from the shared list (preparation for caching in PB-5.4).

**Acceptance criteria.**
- [ ] Rapid repeated clicks do not desynchronize the UI and the database.
- [ ] A list of 50 ideas makes one "my votes" query.
- [ ] A guest returns to the idea after signing in.

---

### PB-5.3 · Public roadmap
`feature` · 🎓 · ~1.5 h · 🟥 Must · depends on: PB-4.5

> **2-month plan:** One variant with a justification of the choice is enough. `$facet` is covered in depth in PB-7.2.

**Why.** US-7.1. A good opportunity to compare "three queries" with `$facet`.

**Study.** `$facet` and its limits (the result is a single document, 16 MB limit). The `ideas_roadmap` index.

**Steps.**
1. Columns `planned`, `in_progress`, `done` across all of the tenant's public boards, 20 ideas per column, sorted by `lastActivityAt`.
2. Implement it two ways: three queries via `Promise.all` and one aggregation with `$facet`. Compare plans and timings, choose and justify.
3. Ideas from private boards do not appear on the roadmap.

**Acceptance criteria.**
- [ ] The PR contains a comparison of the two approaches with numbers (or, per the 2-month plan, a justification of the chosen one).
- [ ] Private boards are excluded (test).

---

### PB-5.4 · Caching public pages
`feature` · 🎓 · ~4 h · 🟥 Must · depends on: PB-5.2, PB-5.3, PB-0.6

> **2-month plan:** Not trimmed: the most dangerous place for leaks between tenants.

**Why.** Public pages are read far more often than they change. This is the most dangerous place for multi-tenant leaks (T9).

**Study.** Next.js docs: Cache Components, `'use cache'`, `cacheLife`, `cacheTag`, `updateTag`, `revalidateTag`. The requirement that arguments and results be serializable. Architecture doc, section 7.4.

**Steps.**
1. Cached functions in `features/*/queries.ts`: a board's idea list, an idea page, the roadmap. Arguments are strings (`tenantId`, `boardId`, `sort`, `cursor`); the result is a DTO.
2. Tags follow the `t:{tenantId}:...` scheme. A helper such as `tags.board(tenantId, boardId)` so strings are not assembled by hand.
3. `updateTag` in Server Actions: idea creation, vote, status change, comment. Think about which tags each action affects.
4. Personal parts (my votes, admin buttons) stay outside the cache, inside `<Suspense>`.
5. Cache isolation test: tenants A and B have boards with the slug `ideas` and different ideas. Open both, change one, verify that the other did not change and was not mixed up.

**Acceptance criteria.**
- [ ] Reopening a board does not hit MongoDB (visible in the driver logs).
- [ ] After voting, the voter immediately sees the new count.
- [ ] The "two tenants with the same board slug" test passes.
- [ ] No `cookies()`, `headers()` or session reads anywhere inside `'use cache'`.

**Review focus.** Arguments of cached functions (is `tenantId` there), completeness of invalidation, no personal data in the cache.

**Common mistakes.** Passing an `ObjectId` or a document into a cached function. Caching a function that calls `getRequestTenant()` inside. Forgetting to invalidate the roadmap on a status change.

---

### PB-5.5 · Tenant site SEO
`feature` · 🤝 · ~2 h · ⬛ Out of plan · depends on: PB-5.4

> ⬛ **Outside the 2-month plan.** `generateMetadata` already exists from PB-4.4. Sitemap and OG images come after the plan.

**Why.** US-7.2, NFR-9. Plus an introduction to the metadata file conventions.

**Study.** Next.js docs: Metadata, `sitemap.ts`, `robots.ts`, `opengraph-image.tsx` (`next/og`).

**Steps.**
1. `generateMetadata` for the board, the idea and the roadmap.
2. `app/[tenant]/sitemap.ts`: the tenant's public ideas, absolute URLs on the subdomain.
3. `robots.ts`: the admin area is excluded from indexing.
4. An idea OG image: title, vote count, brand color.

**Acceptance criteria.**
- [ ] Tenant A's sitemap contains no URLs of tenant B and no private boards.
- [ ] The OG image is generated.

---

### PB-5.6 · Load seed and performance check
`test` · 🎓 · ~2 h · 🟥 Must · depends on: PB-5.1

**Why.** NFR-3, NFR-5. Check the indexes at a volume where mistakes become visible.

**Study.** `insertMany` in batches, `explain('executionStats')`, the database profiler (`db.setProfilingLevel`).

**Steps.**
1. `pnpm db:seed:load`: 50 tenants × 2,000 ideas, about 20,000 votes per tenant, comments. An uneven vote distribution (a few very popular ideas).
2. A measurement script: the main queries (the list for each sort, the idea page, the roadmap, my votes) 100 times each, p50 and p95.
3. A report `docs/perf.md`: a table of queries, plans, numbers. If anything misses NFR-3, fix it and describe the fix.

**Acceptance criteria.**
- [ ] A report with numbers and plans.
- [ ] All main queries are within NFR-3.

---

### PB-5.7 · MVP demo and retrospective
`docs` · 🎓 · ~1 h · 🟥 Must · depends on: PB-5.1–PB-5.6

> **2-month plan:** A video is optional. The quiz is shortened to 6 questions.

**Why.** Lock in milestone M2: check the scenario end to end and take stock.

**Steps.**
1. `pnpm demo:seed`: good-looking demo data (2–3 companies with meaningful ideas).
2. Walk through the main scenario by hand, from sign-up to the roadmap, on two companies. Record any bugs found in `PROGRESS.md`.
3. Record a short video or GIF of the scenario for the README.
4. Retrospective in `PROGRESS.md`: what worked, what was hard, tech debt, what to change in the approach.
5. `/quiz phase-3-5` — a quiz on multi-tenancy, transactions and caching.

**Acceptance criteria.**
- [ ] The scenario runs without errors.
- [ ] The retrospective and the quiz result are recorded.
