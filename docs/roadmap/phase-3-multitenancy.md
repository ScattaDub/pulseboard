# Phase 3. Multi-tenant core

**Phase goal:** implement the concept from `docs/02-multitenancy.md`: tenants, subdomains, memberships and roles, tenant-scoped repositories, isolation tests, team and invitations. Plus a lab on migrating single-tenant data, which mirrors a common real-world task.

**Phase outcome (milestone M1):** you can create a company, open its site on a subdomain and invite a colleague; the data of two companies is guaranteed to be isolated, and isolation tests prove it.

Before every task in this phase, re-read invariants T1–T15. Reviews in this phase are especially strict.

---

### PB-3.1 · Tenant and membership model
`feature` · 🎓 · ~1.5 h · 🟥 Must · depends on: PB-1.7, PB-2.3

**Why.** The foundation of all isolation: what a tenant is and how a user is linked to it.

**Study.** `docs/02-multitenancy.md`, sections 3–4 and 8. Architecture doc, sections 6.1–6.2 (`tenants`, `memberships`). BR-1–BR-8.

**Steps.**
1. Types `TenantDoc`, `MembershipDoc`, roles as a union type.
2. Migration: collections, validators and indexes for `tenants` and `memberships`.
3. `packages/shared`: the slug Zod schema (BR-1), the reserved slug list (BR-2), an `isReservedSlug` function.
4. Permission policy in `packages/shared/src/policy.ts`: a `can(role, action)` table following section 8 of the concept.
5. Unit tests for the slug schema and the policy.

**Acceptance criteria.**
- [ ] The migration applies; the validator requires `tenantId` on `memberships`.
- [ ] Tests: valid and invalid slugs, including reserved ones and root route names.
- [ ] Test: each role gets exactly the permissions in the table.

**Review focus.** The policy is described as data, not as scattered conditions; indexes match the architecture doc.

---

### PB-3.2 · Company sign-up
`feature` · 🎓 · ~3 h · 🟥 Must · depends on: PB-3.1, PB-2.5

> **2-month plan:** Claude does the onboarding page markup. The Server Action, the transaction and the slug race are yours.

**Why.** US-2.1. The first transaction in the project: three records must appear together or not at all.

**Study.** MongoDB Node.js Driver: Transactions, the Convenient Transaction API (`session.withTransaction`), why the callback may run more than once. Handling error `11000`. Architecture doc, section 7.3.

**Steps.**
1. `packages/db/src/transactions.ts`: a `withTransaction(fn)` helper.
2. A `/onboarding/new-company` page with a form (name, slug suggested from the name).
3. A Server Action following the chain from the architecture doc (7.2): session → validation → transaction `tenants` + `memberships(owner)` + an `ideas` board → redirect to `acme.<root>/admin`.
4. Slug race: two simultaneous requests with the same slug. The second must get a clear error thanks to the unique index, not thanks to a "does this slug exist" check before the insert.
5. `slugHistory` check (BR-3): another tenant's old slug cannot be taken.
6. Integration tests: success, taken slug, parallel requests, rollback on an error in the third insert.

**Acceptance criteria.**
- [ ] The company is created entirely or not at all (test with an artificial error).
- [ ] Parallel creation with the same slug: one company, the second attempt gets a field error.
- [ ] No side effects outside the database inside the transaction.

**Review focus.** `session` passed to every operation in the transaction, handling of `11000`, no check-then-insert.

**Common mistakes.** Forgetting to pass `{ session }` to one of the operations, so it runs outside the transaction. Checking uniqueness with `findOne` before the insert.

---

### PB-3.3 · Subdomain routing in proxy.ts
`feature` · 🎓 · ~3 h · 🟥 Must · depends on: PB-2.6, PB-2.7

**Why.** `acme.<root>/b/ideas` must land in `app/[tenant]/...` with `tenant = acme`, and the root domain must stay its own site.

**Study.** Next.js docs: Proxy (rewrites, modifying request headers via `NextResponse.next({ request: { headers } })`). The concept doc, section 4 (request flow and "direct access to internal paths").

**Steps.**
1. A pure function `resolveHost(host, rootDomain)` → `{ kind: 'root' } | { kind: 'tenant', slug } | { kind: 'invalid' }` in `packages/shared`. Port, case, `www`, reserved slugs, nested subdomains.
2. In `proxy.ts`:
   - always strip the incoming `x-pb-tenant` header;
   - for a tenant: rewrite to `/<slug>/<path>` and set `x-pb-tenant: <slug>`;
   - for the root domain: let through only known root routes, 404 for the rest;
   - `/api/auth/*` is available on all domains (or only on the root, per ADR-011);
   - keep the logic from PB-2.6.
3. `lib/tenant-url.ts`: `tenantUrl(slug, path)` for building links to a tenant site.
4. Unit tests for `resolveHost` with 15+ cases.

**Acceptance criteria.**
- [ ] `acme.<root>/b/ideas` renders tenant `acme`'s board page.
- [ ] `<root>/acme/admin` returns 404.
- [ ] A request to `acme.<root>` with a forged `x-pb-tenant: globex` header still sees `acme`.
- [ ] The `resolveHost` tests pass.

**Review focus.** Stripping the incoming header, host edge cases, no database queries in the proxy.

**Common mistakes.** Forgetting to strip the incoming header. Parsing the host with `split('.')[0]` without comparing against the root domain.

---

### PB-3.4 · Server-side tenant resolution
`feature` · 🎓 · ~1.5 h · 🟥 Must · depends on: PB-3.3

> **2-month plan:** Skip the `slugHistory` redirect: slug changes are out of plan.

**Why.** The only way to get the current tenant in Server Components, Server Actions and Route Handlers (T7).

**Study.** React `cache()`, `headers()`, `notFound()`, `redirect()`. Optional: `next/root-params` (16.3+) and why it does not fit Server Actions yet.

**Steps.**
1. `server/tenant.ts`: `getRequestTenant()` reads the slug from `x-pb-tenant`, loads the tenant (via the tenant repository, exception X4), wrapped in `cache()`.
2. No tenant for the slug → check `slugHistory` → redirect to the new subdomain (BR-3), otherwise `notFound()`.
3. Status `suspended` → a placeholder page (the full scenario is in PB-9.6).
4. `[tenant]/layout.tsx` calls `getRequestTenant()` and shows the company name.
5. Compare the slug from the header with `params.tenant`: on mismatch, 404 (protection against odd rewrites).

**Acceptance criteria.**
- [ ] A non-existent subdomain returns 404.
- [ ] An old slug redirects to the new one (only if slug changes are implemented).
- [ ] The tenant is loaded once per request, even if `getRequestTenant()` is called in several places.

**Review focus.** Source of the slug (the header from the proxy, not client input), memoization, a single entry point.

---

### PB-3.5 · Authorization: memberships and roles
`feature` · 🎓 · ~3 h · 🟥 Must · depends on: PB-3.4, PB-3.1

**Why.** The answer to "who am I in this tenant" (T8). A session on the parent domain grants no permissions by itself.

**Study.** The concept doc, sections 4 and 8. BR-5–BR-9.

**Steps.**
1. `server/authz.ts`:
   - `getMembership()` — the current user's membership in the current tenant (memoized);
   - `requireMembership(roles?)` — no session → sign-in; no membership or wrong role → 404 (T11);
   - `ensureCustomerMembership()` — create a `customer` membership on the first action (BR-8), idempotently via upsert and the unique index.
2. `admin/layout.tsx`: `requireMembership(['owner', 'admin', 'member'])`.
3. Integration tests: every role × admin access; a user without a membership; a member of another tenant.

**Acceptance criteria.**
- [ ] An admin of tenant A opening `globex.<root>/admin` gets a 404.
- [ ] Parallel calls to `ensureCustomerMembership` create a single membership.
- [ ] Permission checks use the `can()` policy, not role string comparisons.

**Review focus.** 404 instead of 403, no UI-only permission checks, idempotent auto-membership.

---

### PB-3.6 · Tenant-scoped repositories
`feature` · 🎓 · ~4 h · 🟥 Must · depends on: PB-3.1

> **2-month plan:** Not trimmed: the central multi-tenancy task.

**Why.** The central task of the phase. After it, reaching a tenant-scoped collection without `tenantId` is technically impossible (T2–T4).

**Study.** The concept doc, section 5. Architecture doc, section 6.3 (exceptions X1–X5). Driver filter types (`Filter<T>`, `UpdateFilter<T>`).

**Steps.**
1. `scoped.ts`:
   - `scopedFilter(tenantId, filter)` — adds `tenantId`, throws if the filter contains a different `tenantId`;
   - `assertSafeUpdate(update)` — forbids changing `tenantId` through any operator;
   - `scopedPipeline(tenantId, pipeline)` — puts `$match: { tenantId }` first and throws if a `$lookup`/`$unionWith`/`$graphLookup` into a collection from `TENANT_SCOPED_COLLECTIONS` lacks a tenant filter.
2. `repos/`: `createTenantRepos(db, tenantId)` with `boards` and `memberships` repositories (for now); `tenantId` is captured in a closure.
3. Separate global methods marked `// TENANCY-EXCEPTION Xn`: tenant by slug (X4), a user's memberships (X1).
4. ESLint: `getDb` and collections can be imported only inside `packages/db`.
5. Unit tests for the helpers: every check fails where it should.

**Acceptance criteria.**
- [ ] Repository methods do not accept `tenantId` as a parameter.
- [ ] `scopedPipeline` throws on a `$lookup` into `votes` without a tenant filter.
- [ ] An attempt to `$set: { tenantId }` is rejected.
- [ ] Every exception is marked and matches the X1–X5 list.

**Review focus.** Completeness of the checks (all update operators, all stages with sub-pipelines), no loopholes such as a "raw" collection in the package's public API.

**Common mistakes.** Exporting collections from `packages/db` "for convenience". Checking only `$lookup` and forgetting `$unionWith`.

---

### PB-3.7 · Isolation tests
`test` · 🎓 · ~3 h · 🟥 Must · depends on: PB-3.6, PB-3.5

> **2-month plan:** Instead of a CI step, a `pnpm test:isolation` script, required before `/done`.

**Why.** Proof of NFR-1. The suite grows with every new feature.

**Study.** The concept doc, section 9.

**Steps.**
1. A `createTwoTenantsFixture()` fixture: tenants A and B, one user per role each, boards with the same slug `ideas`.
2. For every method of the existing repositories: reading, updating and deleting a foreign document, lists.
3. A "registry" test: every collection in `TENANT_SCOPED_COLLECTIONS` has a validator with `tenantId`, and all its indexes start with `tenantId` (checked via `listIndexes`). This catches forgotten indexes automatically.
4. A `pnpm test:isolation` script that is part of `pnpm check` (required before `/done`).

**Acceptance criteria.**
- [ ] Isolation tests cover every repository method.
- [ ] The registry test fails when an index without `tenantId` is added (check manually).
- [ ] `pnpm test:isolation` is part of `pnpm check`.

**Review focus.** Coverage, and that the tests really fail on a violation (check by temporarily removing `tenantId` from one method's filter).

---

### PB-3.8 · "My companies" and the switcher
`feature` · 🧱 · ~1 h · 🟥 Must · depends on: PB-3.5

> **2-month plan:** Only the list of companies with links. The header switcher is optional.

**Why.** US-1.3. The only legitimate place for a cross-tenant query by user (X1).

**Steps.**
1. `/me/companies` on the root domain: the current user's memberships with roles and links to the tenant sites.
2. A company switcher in the admin header.
3. Explain in the PR why the client cache does not need resetting here (moving between subdomains is a full page load) and when it would be needed.

**Acceptance criteria.**
- [ ] Only the user's own memberships are visible.
- [ ] The link leads to the correct subdomain.

---

### PB-3.9 · Team invitations
`feature` · 🎓 · ~3 h · 🟥 Must · depends on: PB-3.5, PB-3.6

> **2-month plan:** Claude does the invitation UI markup.

**Why.** US-2.2. A TTL index, token hashing and the second transaction, all at once.

**Study.** TTL Indexes. `crypto.randomBytes`, `createHash('sha256')`. Why the token's hash is stored instead of the token. Nodemailer with Mailpit's SMTP address. BR-26, BR-27.

**Steps.**
1. The `invites` collection (migration, validator, indexes, TTL).
2. An "invite" Server Action: permissions per BR-27, email normalization, replacing a previous invitation (upsert by `{ tenantId, email }`), token generation, storing the hash, an email with a link. The email is sent **after** the database write.
3. An accept page `/invite/[token]` on the root domain: find the invitation by hash (X3), check the expiry and the current user's email, then a transaction "create membership + delete invitation".
4. Revoking an invitation by an admin.
5. Tests: expired, different email, accepting twice, already a member.

**Acceptance criteria.**
- [ ] No plain tokens in the database.
- [ ] The email is visible in Mailpit.
- [ ] An invitation can be accepted exactly once.
- [ ] An expired invitation is rejected by the code even if the TTL monitor has not deleted the document yet.

**Review focus.** Cryptography (token length, hashing), idempotency, the email check, the inviter's permissions.

---

### PB-3.10 · Team management
`feature` · 🎓 · ~1.5 h · 🟧 Should · depends on: PB-3.9

> **2-month plan:** Only role changes and the last-owner rule with a race test. Removing a member is optional.

**Why.** US-2.3 and BR-4: the last owner cannot be demoted or removed.

**Study.** Conditional updates, a transaction with reads and writes.

**Steps.**
1. A team page in the admin area: members, roles, invitations.
2. Changing roles and removing members: only an `owner` can perform operations involving `owner`.
3. BR-4 under races: two owners demote each other at the same time. At least one must remain. Solve it with a transaction (count owners and update in the same transaction) and explain in the PR why a simple "more than one owner" check before the update does not work.
4. Log the actions (a dedicated audit collection comes with PB-4.8).

**Acceptance criteria.**
- [ ] Race test: after two parallel demotions, an owner remains.
- [ ] An admin cannot grant owner.

**Review focus.** Correctness under concurrent access, permission boundaries.

---

### PB-3.11 · Company settings and slug change
`feature` · 🤝 · ~1 h · 🟧 Should · depends on: PB-3.4

> **2-month plan:** Only name, logo and color (together with the branding from PB-4.9). Slug changes are out of plan.

**Why.** US-2.4 and BR-3.

**Steps.**
1. A settings page: name, logo (URL), color, time zone.
2. Slug change (owner only): availability check, updating `slug` and `$push`ing the old one into `slugHistory` in a single operation, protection against conflicts via the unique index.
3. Check the redirect from the old address (PB-3.4).
4. Think it through and write in the PR: what else in the system depends on the slug and breaks when it changes (emails with links, cache, external links).

**Acceptance criteria.**
- [ ] Settings changes are saved and visible on the tenant site.
- [ ] After a slug change, the old address redirects to the new one (only if slug changes are implemented).
- [ ] A taken slug produces a field error (only if slug changes are implemented).

---

### PB-3.12 · Lab: migrating single-tenant data to multi-tenant
`lab` · 🎓 · ~4 h · 🟥 Must · depends on: PB-1.8, PB-0.3

> **2-month plan:** Not trimmed: this mirrors a common real-world task.

**Why.** Migrating an existing system without downtime. All the steps from the concept doc, section 12, practiced on a separate setup.

**Study.** `bulkWrite`, batch processing by `_id` ranges, the oplog and replica lag in general terms, building indexes on a live collection, `collMod` to enable a validator, `validationLevel: "moderate"`.

**Steps.** A separate `labs/migration` package and a separate `legacy_lab` database.
1. A "legacy" generator: collections `orders` (200,000 documents) and `customers` (20,000) without `tenantId`, with a `companyCode` field (the tenant is derived from it), the old indexes `{ status: 1, createdAt: -1 }` and a unique `{ email: 1 }` on customers.
2. A backfill script:
   - batches of 1,000 documents in ascending `_id` order, filter `tenantId: { $exists: false }`;
   - `bulkWrite` with a condition in the filter so that a rerun does not overwrite;
   - a progress checkpoint in a `_backfill_state` collection, resuming after a crash;
   - a pause between batches, a "batches per second" parameter;
   - metrics: processed, remaining, throughput.
3. Kill the script midway and run it again: it must continue without corrupting data.
4. New indexes with the `tenantId` prefix, a compound unique `{ tenantId: 1, email: 1 }`. Compare the `explain` of "a tenant's orders by status" before and after.
5. Verification: `countDocuments({ tenantId: { $exists: false } })` equals 0. Enable the validator. Drop the old indexes.
6. For comparison, run the "naive" approach: one `updateMany` with a pipeline over the whole collection in a copy of the database. Compare timings and describe the risks on a real system under load.
7. A report `labs/migration/REPORT.md`: steps, numbers, problems, a checklist for a real migration.

**Acceptance criteria.**
- [ ] The backfill survives being stopped and restarted.
- [ ] A repeated full run changes nothing.
- [ ] The report contains measurements and a checklist.
- [ ] Can explain in which order indexes are changed and the validator is enabled, and why.

**Review focus.** Idempotency, resumability, no races with live writes, the order of steps.

**Common mistakes.** Paginating with `skip`. Enabling the validator before the backfill finishes. Dropping old indexes before queries have switched over.
