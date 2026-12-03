# Phase 9. Public API and security

**Phase goal:** a second entry point into the system (an API with keys) with its own way of resolving the tenant, load limiting, a complex transactional operation (merging duplicates), and an end-to-end security audit.

---

### PB-9.1 · API keys
`feature` · 🎓 · ~2 h · 🟧 Should · depends on: PB-3.6

**Why.** US-12.2, BR-30. The tenant is determined by the key, not the host (exception X2).

**Study.** Prefixed key formats (`pb_live_<prefix>_<secret>`), why the prefix is stored in the clear and the secret only as a hash. Constant-time comparison.

**Steps.**
1. The `apiKeys` collection (migration, indexes).
2. Create (shown once), list (prefix, name, date, last use only), revoke.
3. `authenticateApiKey(request)`: the `Authorization: Bearer ...` header → lookup by prefix → hash comparison → `{ tenant, key, scopes }`. Check the tenant's status.
4. If the request arrived on another tenant's subdomain than the key's, reject it.
5. `lastUsedAt` is updated at most once a minute (explain why in the PR).

**Acceptance criteria.**
- [ ] No plain keys in the database.
- [ ] A revoked key stops working immediately.
- [ ] Tenant A's key on subdomain B is rejected.

---

### PB-9.2 · REST API v1
`feature` · 🎓 · ~2.5 h · 🟧 Should · depends on: PB-9.1, PB-4.3

> **2-month plan:** Three endpoints (`GET` list, `GET` by id, `PATCH` status), no OpenAPI.

**Why.** Route Handlers as a full API: versioning, errors, pagination, documentation.

**Study.** Route Handlers (methods, dynamic segments, `NextResponse.json`), the RFC 9457 error format (`application/problem+json`), Zod 4 `z.toJSONSchema` for generating schemas.

**Steps.**
1. `GET /api/v1/ideas` (filters, cursor pagination), `GET /api/v1/ideas/:id`, `POST /api/v1/ideas`, `PATCH /api/v1/ideas/:id/status`.
2. Permissions by the key's `scopes` (`ideas:read`, `ideas:write`).
3. A single error format, status codes 400/401/403/404/409/422/429.
4. The same services and repositories as the UI: no second copy of the business logic.
5. An OpenAPI description (generated from the Zod schemas) and a documentation page.
6. Audit of API actions (`actor.kind: 'api'`; in the log, or in `auditLog` if PB-4.8 is done).

**Acceptance criteria.**
- [ ] Another tenant's resource via the API returns 404.
- [ ] A key without `ideas:write` gets 403 on a write.
- [ ] The OpenAPI description matches the actual behavior (only if OpenAPI is implemented; check at least manually).

---

### PB-9.3 · Rate limiting
`feature` · 🎓 · ~2 h · 🟧 Should · depends on: PB-8.2, PB-9.1

**Why.** BR-15, protection against noisy neighbors and brute force.

**Study.** Algorithms: fixed window, sliding window, token bucket. Atomicity in Redis (`MULTI` or Lua). The `Retry-After` and `RateLimit-*` headers.

**Steps.**
1. `rateLimit({ key, limit, windowSec })` on top of Redis in `packages/shared` or a separate package.
2. Keys `t:{tenantId}:...` (T9): idea creation (per user), votes (per user), search (per IP and tenant), sign-in (per IP and email), API (per key, the limit depends on the plan).
3. Wire up the placeholder from PB-4.2. Responses: a clear message in the UI, 429 with `Retry-After` in the API.
4. Tests at the window boundary.

**Acceptance criteria.**
- [ ] The eleventh idea within an hour is rejected (BR-15).
- [ ] One tenant's limits do not affect another tenant.

---

### PB-9.4 · Merging duplicates
`feature` · 🎓 · ~3.5 h · 🟧 Should · depends on: PB-5.1, PB-4.6

**Why.** US-4.6. The most complex transaction in the project: moving votes with deduplication, recounting, moving comments.

**Study.** Transaction limits (lifetime, size). Options for large volumes: batched transactions, a resumable "state machine" for the merge operation.

**Steps.**
1. UI: pick the duplicate and the main idea (same board or different boards — decide and document the rule).
2. Transaction:
   - the duplicate's votes are moved, except for users who already voted for the main idea (think about how to do this without loading all votes into memory);
   - the duplicate's remaining votes are deleted;
   - the main idea's `votesCount` is recounted from the actual data;
   - comments are moved with a "moved from ..." note;
   - the duplicate gets the `merged` status and `mergedInto`, plus a `statusHistory` entry.
3. Idempotency: re-running it for an already merged idea does nothing.
4. The test from US-4.6 (30 votes, 5 overlapping → +25).
5. Describe in the PR what would happen with 50,000 votes on the duplicate and how you would redesign it.

**Acceptance criteria.**
- [ ] The US-4.6 test passes.
- [ ] A crash midway leaves no partial result.
- [ ] The reconciliation (PB-8.6) finds no drift after a merge.

---

### PB-9.5 · Security audit
`docs` · 🎓 · ~1 h · 🟥 Must · depends on: PB-9.1–PB-9.4

> **2-month plan:** Only `/tenancy-audit` and `/review security`, with critical findings fixed. The report is a short list.

**Why.** An end-to-end check of everything built so far, against a checklist.

**Study.** OWASP Top 10 (current edition), Next.js docs: Security (Server Actions, CSP with a nonce), `pnpm audit`.

**Steps.**
1. Run `/tenancy-audit` and `/review security`.
2. Go through the checklist: every Server Action checks permissions; no `ObjectId` on the client; security headers (CSP, `X-Frame-Options` or `frame-ancestors`, `Referrer-Policy`); secrets; dependencies; open redirects; SSRF; CSV injection; XSS in user content (idea descriptions and comments).
3. A report `docs/security-review.md`: findings, fixes, accepted risks.

**Acceptance criteria.**
- [ ] The report is written; critical findings are fixed.

---

### PB-9.6 · Platform admin area
`feature` · 🤝 · ~2 h · ⬛ Out of plan · depends on: PB-4.8

> ⬛ **Outside the 2-month plan.** An example of cross-tenant code already exists in `maintenance/` (PB-8.6).

**Why.** US-13.1, T12. An explicit, audited cross-tenant exception (X5).

**Steps.**
1. A `/platform` section on the root domain, available only to `isPlatformAdmin`.
2. A tenant list: plan, status, number of ideas and votes, last activity (an aggregation in `packages/db/src/platform/`).
3. Suspending a tenant (`suspended`) and its effect on the tenant site (a placeholder, mutations blocked).
4. Every view of a specific tenant's data is written to that tenant's `auditLog` with `actor.kind: 'platform'`.

**Acceptance criteria.**
- [ ] A regular user gets 404 on `/platform`.
- [ ] Cross-tenant query code lives only in `platform/` and is marked.
