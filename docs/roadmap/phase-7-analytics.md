# Phase 7. Analytics

**Phase goal:** in-depth practice with the aggregation pipeline and streaming in the App Router. Compare on-the-fly calculation with pre-aggregation.

**Phase outcome (milestone M3, together with phase 6):** a dashboard with tenant metrics, trends, CSV export.

---

### PB-7.1 · Dashboard: skeleton and streaming
`feature` · 🎓 · ~1.5 h · 🟥 Must · depends on: PB-3.5, PB-0.6

> **2-month plan:** Claude does the skeleton and grid markup.

**Why.** US-10.1. Heavy widgets must not block the whole page.

**Study.** Next.js docs: Streaming, `<Suspense>`, `loading.tsx`. Parallel loading versus request waterfalls.

**Steps.**
1. `admin/analytics/page.tsx`: a grid of 4–5 widgets, each an async Server Component in its own `<Suspense>` with a skeleton.
2. A period filter (7, 30, 90 days) in `searchParams`.
3. Check in the Network tab that widgets arrive as they become ready. Add an artificial delay to one and make sure the others do not wait.

**Acceptance criteria.**
- [ ] The page shows immediately; widgets appear as they are ready.
- [ ] No sequential `await`s that could have run in parallel.

---

### PB-7.2 · Metrics with aggregations
`feature` · 🎓 · ~3.5 h · 🟥 Must · depends on: PB-7.1, PB-5.6

> **2-month plan:** Item 4 (`$unionWith`) is optional.

**Why.** The bulk of aggregation pipeline practice.

**Study.** `$dateTrunc` with `timezone`, `$group`, `$facet`, `$lookup` with a pipeline (T4), `$setWindowFields` (for running totals, optional), `allowDiskUse`.

**Steps.** All pipelines go through `scopedPipeline`.
1. Ideas by status.
2. Votes per day for the period in the tenant's time zone, including days without votes (fill the gaps in code or with `$densify`).
3. Top 10 ideas by votes **for the period** (not all time): `votes` for the period → `$group` by `ideaId` → `$sort` → `$limit` → `$lookup` into `ideas` with a tenant filter.
4. Active users for the period (unique authors of votes, ideas and comments: `$unionWith`).
5. For each: `explain`, cost on the load seed (PB-5.6), conclusions in the PR.

**Acceptance criteria.**
- [ ] Every aggregation goes through `scopedPipeline`; `$lookup` and `$unionWith` filter by tenant.
- [ ] Grouping by day is correct for the tenant's time zone (a test at the day boundary).
- [ ] The time of every widget on the load seed is recorded.

**Review focus.** An early `$match` on an index, correct period boundaries, T4.

---

### PB-7.3 · Trending ideas
`feature` · 🎓 · ~2 h · 🟧 Should · depends on: PB-7.2

**Why.** US-4.2, the "trending" sort. A computed metric and the computed pattern.

**Study.** Arithmetic in aggregations (`$pow`, `$divide`, `$dateDiff`), `$merge` into a collection.

**Steps.**
1. Formula: the sum of vote weights over 14 days, with the weight decaying with the vote's age (for example, `1 / (hours + 2)^1.5`). Describe your choice in the PR.
2. An aggregation that computes `trendingScore` for a tenant's ideas and updates the field in `ideas` (`$merge` with `whenMatched: 'merge'` or `bulkWrite` — compare).
3. For now, run it with `pnpm job:trending`; in phase 8 it becomes a scheduled job.
4. The "trending" sort in the list (index `ideas_board_trending`).

**Acceptance criteria.**
- [ ] A fresh popular idea overtakes an old one with more votes.
- [ ] Recalculating one tenant does not touch the others.

---

### PB-7.4 · Pre-aggregation: dailyStats
`feature` · 🎓 · ~2 h · 🟨 Could · depends on: PB-7.2

**Why.** Compare two approaches to analytics and understand when to choose which.

**Study.** `$merge` (the `whenMatched`/`whenNotMatched` modes), upserts with `$inc`. Time Series Collections (`timeField`, `metaField`) — read up and decide whether they fit here.

**Steps.**
1. A `dailyStats` collection with a unique `{ tenantId, date }`.
2. A "recalculate a day" aggregation with `$merge` (idempotent: a rerun gives the same result).
3. The "votes per day" widget reads from `dailyStats`. Compare its speed with PB-7.2 on the load seed.
4. Record in an ADR or the PR: when to calculate on the fly, when to pre-aggregate, when to use time series, and why.

**Acceptance criteria.**
- [ ] Recalculating again does not double the values.
- [ ] The speed comparison is recorded.

---

### PB-7.5 · Exporting ideas to CSV
`feature` · 🎓 · ~1.5 h · 🟨 Could · depends on: PB-4.3

**Why.** US-10.2. Streaming large data without loading it all into memory.

**Study.** The driver cursor as an async iterable, `ReadableStream` in a Route Handler, CSV escaping, `Content-Disposition`.

**Steps.**
1. A Route Handler `admin/export/ideas`: permissions, tenant, a stream from the cursor to CSV, including custom fields.
2. Correct escaping (quotes, line breaks, formulas starting with `=`/`+`/`-`/`@` — protection against CSV injection).
3. Check on the load seed: process memory does not grow in proportion to the volume.

**Acceptance criteria.**
- [ ] An export of 2,000 ideas opens correctly in a spreadsheet app.
- [ ] A value like `=HYPERLINK(...)` in an idea title is not executed as a formula.

---

### PB-7.6 · Profiling and index review
`learning` · 🎓 · ~1 h · 🟧 Should · depends on: PB-7.2

**Why.** Indexes cost memory and slow down writes. You need to be able to find slow queries and unused indexes.

**Study.** Database Profiler, `$indexStats`, `$collStats`.

**Steps.**
1. Enable the profiler with a 50 ms threshold, run the main scenarios, find slow queries.
2. `$indexStats` on `ideas` and `votes` after the run: which indexes are unused.
3. Write the conclusions in `docs/perf.md`. Drop an index only through a migration.

**Acceptance criteria.**
- [ ] A section in `docs/perf.md` with findings and decisions.
