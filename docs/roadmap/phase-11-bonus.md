# Phase 11. Bonus (optional)

The tasks are independent; take them in any order. The first two are the most useful for real-world MongoDB work.

---

### PB-11.1 · Hybrid isolation: a dedicated database per tenant
`feature` · 🎓 · ~6 h · ⬛ Out of plan · depends on: PB-10.4

> ⬛ **Outside the 2-month plan.** Pick it up after the plan.

**Why.** The concept doc, section 11. A large customer gets its own database (silo), the rest stay in the pool. A common real request from enterprise customers.

**Study.** `client.db(name)` and the shared connection pool. Migrations across several databases.

**Steps.**
1. `tenants.placement` and a `getTenantDb(tenant)` factory; `createTenantRepos` receives the right database.
2. The migration runner applies the schema to all silo databases.
3. A tool to move a tenant from pool to silo: copy all tenant-scoped collections by `tenantId`, compare counts, switch `placement`, delete from the pool. Decide and document what to do with writes that arrive during the copy (the write window).
4. Isolation tests pass in both modes.
5. ADR: what changed in the invariants (is the `tenantId` filter still needed in a silo database, and why it is better to keep it).

**Acceptance criteria.**
- [ ] After the move, the tenant works with no changes to feature code.
- [ ] The number of MongoDB connections does not grow with the number of silo tenants.

---

### PB-11.2 · A Mongoose version of a repository
`lab` · 🎓 · ~3 h · ⬛ Out of plan · depends on: PB-3.7

> ⬛ **Outside the 2-month plan.** Pick it up after the plan.

**Why.** Many MongoDB codebases use Mongoose; it is worth knowing how tenant isolation works there and where it leaks.

**Study.** Mongoose: schemas, plugins, middleware (`pre('find')`, `pre('findOneAndUpdate')`, `pre('aggregate')`, `pre('save')`), `lean()`, `populate`.

**Steps.**
1. A branch or a separate package: `ideas` on Mongoose with a plugin that injects `tenantId` from the context (`AsyncLocalStorage`).
2. Find ways to bypass the plugin (for example, `Model.collection`, `bulkWrite`, `updateMany` without the right hook, aggregations with `$lookup`) and close them or document them.
3. Run the existing isolation tests against this version.
4. A report: comparison with the native approach.

**Acceptance criteria.**
- [ ] A list of ways to bypass the plugin and how each is closed.
- [ ] Isolation tests pass.

---

### PB-11.3 · Embeddable widget
`feature` · 🤝 · ~5 h · ⬛ Out of plan · depends on: PB-5.2

> ⬛ **Outside the 2-month plan.** Pick it up after the plan.

**Why.** A "Give feedback" button on the customer's website that recognizes their users without a separate sign-up.

**Study.** `iframe`, `postMessage` with an `origin` check, CSP `frame-ancestors` based on the tenant's domain list. A signed user token from the customer's backend (JWT or HMAC).

**Steps.**
1. A widget script creates an iframe pointing to the tenant subdomain.
2. The customer's backend signs `{ email, name, exp }` with the tenant secret; Pulseboard verifies the signature and creates or finds the user.
3. Allowed embedding domains in the tenant settings.

**Acceptance criteria.**
- [ ] The widget works on a test page from an allowed domain and cannot be embedded on a disallowed one.
- [ ] A token with an invalid signature or an expired `exp` is rejected.
- [ ] `postMessage` accepts messages only from the expected `origin`.

---

### PB-11.4 · Vector search for duplicates
`feature` · 🎓 · ~4 h · ⬛ Out of plan · depends on: PB-6.5

> ⬛ **Outside the 2-month plan.** Pick it up after the plan.

**Why.** Similar ideas by meaning, not by words.

**Study.** `$vectorSearch`, a `vectorSearch` index with filter fields (the `tenantId` filter must be declared in the index — T13). A local embedding model or an external API.

**Steps.**
1. The worker computes embeddings of the title and description when an idea is created or changed.
2. An index with `tenantId` and `boardId` filters.
3. "Similar ideas" based on vector search, compared with PB-6.6.

**Acceptance criteria.**
- [ ] `$vectorSearch` cannot be run without a `tenantId` filter through the repository methods (T13).
- [ ] A quality comparison with PB-6.6 is recorded on 10+ examples.

---

### PB-11.5 · Custom tenant domains
`feature` · 🤝 · ~3 h · ⬛ Out of plan · depends on: PB-3.3

> ⬛ **Outside the 2-month plan.** Pick it up after the plan.

**Why.** `feedback.acme.com` instead of `acme.<root>`. Tenant resolution in the proxy changes.

**Steps.**
1. `tenants.customDomain` with a unique index and a verification procedure (a TXT record — describe it, simulate it locally).
2. Proxy: an unknown host → resolve the tenant by domain. The proxy now needs a fast lookup: an in-memory cache with a short TTL, or Redis. Justify the choice.
3. Local testing via `/etc/hosts`.

**Acceptance criteria.**
- [ ] The tenant site opens on a custom domain; an unverified domain returns 404.
- [ ] An unknown host does not trigger a database query on every request (the cache works).

---

### PB-11.6 · Sharding: choosing a key
`learning` · 🎓 · ~4 h · ⬛ Out of plan · depends on: PB-5.6

> ⬛ **Outside the 2-month plan.** Pick it up after the plan.

**Why.** Understand how the pool model scales horizontally and be able to justify a shard key in an interview.

**Study.** Sharding: shard keys, chunks, the balancer, targeted and scatter-gather queries, hashed and ranged keys, `reshardCollection`, zone sharding.

**Steps.**
1. Propose a shard key for every tenant-scoped collection and justify it by the main queries.
2. Optional: a local sharded cluster in Docker (a config server, two shards, `mongos`), sharding `ideas` by `{ tenantId: 1, _id: 1 }`, checking with `explain` which queries hit one shard and which hit all.
3. Describe a data residency scenario using zone sharding.

**Acceptance criteria.**
- [ ] A document with the chosen keys and a justification for each tenant-scoped collection.
- [ ] For the main queries: targeted or scatter-gather.

---

### PB-11.7 · Changelog
`feature` · 🤝 · ~3 h · ⬛ Out of plan · depends on: PB-5.4

> ⬛ **Outside the 2-month plan.** Pick it up after the plan.

**Why.** Public "what's new" announcements linking to implemented ideas, with notifications to voters.

**Steps.**
1. A `changelogEntries` collection (tenant-scoped), an editor in the admin area, a public page.
2. Linking an entry to ideas in the `done` status, notifying voters through the worker.

**Acceptance criteria.**
- [ ] Publishing an entry notifies voters of the linked ideas exactly once.
- [ ] Isolation tests for `changelogEntries`.
