# Pulseboard: multi-tenancy concept

> This is the project's main technical document. If a decision in the code contradicts it, the code is wrong (or the document has to be deliberately updated through an ADR).
> The invariants in section 6 are checked in every review.

---

## 1. Multi-tenancy in plain words

A tenant is a SaaS customer: a company with its own users and data. A multi-tenant system serves many customers with **one codebase and one infrastructure**, while customers never see each other's data.

An analogy: **an apartment building**.
- **A shared storage room with labels** (pool): everything sits in one room, each item labeled with its owner. Cheap and simple, but items must be handed out very carefully.
- **Separate apartments** (silo): everyone has their own database. Isolation is strong, but there cannot be infinitely many apartments.
- **Hybrid** (bridge): small customers in the storage room, large ones in their own apartments.

The pool / bridge / silo terms come from the AWS SaaS Lens; they are worth knowing for interviews.

## 2. Isolation models in MongoDB

| Criterion | Pool: shared collections + `tenantId` | Silo: database per tenant | Collection per tenant |
|---|---|---|---|
| How many tenants it handles | Thousands and more | Tens to hundreds | Worse than both |
| Cost | Minimal | Grows with the number of tenants | High |
| Isolation | Logical, enforced by code | Physical (separate database) | Logical |
| Schema migrations and indexes | Once for everyone | Per database | Per collection |
| Backup and restore of one tenant | Hard | Easy | Medium |
| Deleting a tenant | `deleteMany` across all collections | `dropDatabase` | `drop` collections |
| Noisy neighbor | Yes | Less (none with a dedicated cluster) | Yes |
| Cross-tenant reports | Easy | Hard | Hard |
| Main risk | A forgotten filter = a leak | Explosion of WiredTiger files | Both |

Why "database per tenant" does not scale indefinitely: in WiredTiger every collection and every index is a separate file. 1,000 tenants × 10 collections × 4 indexes ≈ 50,000 files. Atlas explicitly recommends keeping the total number of collections and indexes within a few thousand on smaller tiers.

## 3. Our choice

**Pool (shared collections + `tenantId`), architecturally ready for a hybrid.** The decision is recorded in ADR-001 (`03-architecture.md`).

Why:
1. It is the most common choice in real-world SaaS.
2. It teaches the key discipline: isolation in code, proven by tests.
3. Moving to a hybrid later needs no rewrite: the tenant registry gets a `placement` field, and the repository factory picks the database based on it (task PB-11.1).

Key decisions within the model:
- `tenantId` is the `ObjectId` from the `tenants` collection, **not the slug**. A slug can change; `tenantId` never does.
- The slug lives only in `tenants` and is used only to resolve the tenant from the address.
- Global (non-tenant) collections: `user`, `session`, `account`, `verification` (managed by Better Auth), `tenants`, and the service collections `_migrations`, `_locks`, `_streamState`.
- All other collections are tenant-scoped. Their list has a single source of truth in code: the `TENANT_SCOPED_COLLECTIONS` constant in `packages/db`. Export, tenant deletion and isolation tests all rely on it.

## 4. Tenant context: where the tenant comes from

Two questions have to be kept apart:
1. **"Where am I?"** — which tenant is open. Answered by the request address (subdomain) or an API key.
2. **"Who am I here?"** — the user's role in this tenant. Answered by the session plus a record in `memberships`.

Authorization always needs both answers. Being signed in and opening `acme.pulseboard.app/admin` means nothing until a membership in Acme with the right role is found.

### Tenant sources

Below, `<root>` is the root domain of the local stack. Which one exactly (for example, `pulseboard.localhost` or `pulseboard.test`) is decided in spike PB-2.7.

| Channel | Where the tenant comes from | What we trust |
|---|---|---|
| Browser | `Host: acme.<root>` → slug `acme` | The host, after `proxy.ts` has parsed it |
| Public API | API key → `tenantId` from the key record | Only the key record in the database |
| Worker | `tenantId` in the job payload or in the change stream document | Data the server put there itself; the worker re-checks that the tenant is active |

**`tenantId` is never taken from the request body, query parameters, form fields or client-sent headers.** Input Zod schemas have no `tenantId` field, and unknown fields are stripped.

### Request flow in the browser

```mermaid
sequenceDiagram
    participant B as Browser
    participant P as proxy.ts
    participant L as app/[tenant]/layout.tsx
    participant S as Server Component / Server Action
    participant R as Repository (tenantId inside)
    participant M as MongoDB

    B->>P: GET acme.ROOT_DOMAIN/b/ideas
    P->>P: Parse host → slug "acme"<br/>Strip incoming x-pb-tenant<br/>Set x-pb-tenant: acme
    P->>L: rewrite → /acme/b/ideas
    L->>M: getRequestTenant(): tenants.findOne({slug})
    alt tenant not found
        L-->>B: notFound() or redirect from an old slug
    end
    L->>S: render
    S->>S: requireMembership / requireRole (for private data)
    S->>R: ideasRepo(tenantId).list(...)
    R->>M: find({ tenantId, boardId, ... })
    M-->>B: HTML / RSC payload
```

What matters in this flow:
- `proxy.ts` **does not touch the database**. It only parses the address and rewrites the URL. This is fast and adds no load to every request, including static assets.
- The check that the tenant exists happens on the server in `getRequestTenant()`. The function is wrapped in React's `cache()`, so the database is queried once per request.
- `proxy.ts` **first strips** the incoming `x-pb-tenant` header and only then sets its own. Otherwise a client could send the header and impersonate another tenant.
- Server Actions and Route Handlers get the tenant the same way (`getRequestTenant()`), not from client-supplied arguments.

### Direct access to internal paths

After the rewrite, the internal path looks like `/acme/...`. Opening it directly on the root domain (`<root>/acme/admin`) must be blocked, otherwise there is a second, unchecked entry point. So on the root domain `proxy.ts` lets through only known root routes (`/`, `/sign-in`, `/onboarding`, `/me/...`, `/api/...`) and returns 404 for everything else.

## 5. Data access layer

Rule: **code outside `packages/db` cannot reach a tenant-scoped collection without `tenantId`.** This is enforced by the structure of the code, not by discipline.

```ts
// The only entry point to tenant data
const repos = createTenantRepos(db, tenant._id);
await repos.ideas.list({ boardId, sort: 'top' });   // tenantId is added inside
await repos.ideas.findById(ideaId);                  // { _id, tenantId } inside
```

Protection mechanisms, from strongest to weakest:
1. **A `$jsonSchema` validator** on every tenant-scoped collection requires `tenantId` of type `objectId`. The database itself rejects a write without it.
2. **Repository factory**: `tenantId` is captured in a closure; methods do not accept it.
3. **`scopedFilter` and `scopedPipeline` helpers**: add `tenantId` to the filter and to the start of the aggregation, throw if the filter already contains a different `tenantId`, forbid `$set: { tenantId }` in updates, and check that `$lookup` stages into tenant-scoped collections filter by tenant.
4. **ESLint `no-restricted-imports`**: importing `mongodb` and `getDb` is allowed only in `packages/db`.
5. **Isolation tests** (section 9).
6. **Review** against the invariants (section 6).

**Fail closed:** if the tenant is not resolved, the code throws instead of running the query without a filter.

A few access paths are cross-tenant by nature: "my companies" by `userId`, finding an API key by prefix, finding an invitation by token, resolving a tenant by slug, the platform admin area. They are listed in `03-architecture.md`, section 6.3 (exceptions X1–X5), and each one is marked in code with a `// TENANCY-EXCEPTION Xn` comment. Any new exception is added there through an ADR.

## 6. Invariants (checked in every review)

| ID | Invariant | How it is checked |
|---|---|---|
| **T1** | Every document in a tenant-scoped collection contains `tenantId: ObjectId` | `$jsonSchema` validator, migration test |
| **T2** | Every query to a tenant-scoped collection filters by `tenantId` and goes only through repositories in `packages/db` | Repository architecture, ESLint, review |
| **T3** | Lookups by `_id` always include `tenantId`: `{ _id, tenantId }` | Isolation tests "foreign id → null" |
| **T4** | In `$lookup`, `$graphLookup`, `$unionWith` into tenant-scoped collections, the `tenantId` filter sits inside the pipeline | Runtime check in `scopedPipeline`, tests |
| **T5** | Unique indexes of tenant-scoped collections are compound and start with `tenantId` | Index script, review |
| **T6** | Query indexes of tenant-scoped collections start with `tenantId` | Index script, `explain` |
| **T7** | `tenantId` never comes from client input. The tenant is resolved on the server: from the host via `proxy.ts` or from an API key | Zod schemas without `tenantId`, review of `proxy.ts` |
| **T8** | Permissions are checked on the server in every mutation and every private read: session → membership in **this** tenant → role | `requireMembership`/`requireRole` helpers, tests |
| **T9** | Cache keys contain the tenant: arguments of `'use cache'` functions include `tenantId`, tags look like `t:{tenantId}:...`, Redis keys look like `t:{tenantId}:...` | Test "two tenants with the same board slug", review |
| **T10** | Background jobs carry `tenantId` in the payload. The worker re-checks that the tenant exists and is active, and works through the same repositories | Job Zod schemas, worker tests |
| **T11** | A resource of another tenant, or a non-existent one, returns 404, not 403 | Isolation tests, e2e |
| **T12** | Cross-tenant operations (platform admin, reconciliation across all tenants) live only in explicitly named `platform/` and `maintenance/` modules, and every access to a tenant's data is logged | Folder structure, review |
| **T13** | Search queries (`$text`, `$search`, `$vectorSearch`) always filter by `tenantId` | Search helper in the repository, tests |
| **T14** | Logs, errors and metrics contain `tenantId` and no data of another tenant | Logger with child context, review |
| **T15** | External artifacts (export files, webhooks, API keys, notifications) are bound to a tenant and are not reachable via a guessable URL | Signed links, review |

## 7. Threat model

| Threat | What it looks like | Protection |
|---|---|---|
| IDOR | `GET /b/ideas/i/<id of another tenant's idea>` shows a foreign idea | T3, T11 |
| Forgotten filter | A new method bypasses the repository: `db.collection('ideas').find({ status })` | T2, ESLint, review |
| Leak via `$lookup` | An aggregation pulls in users or ideas of other tenants | T4 |
| Leak via cache | A `'use cache'` function without `tenantId` in its arguments serves Acme's cached list to a Globex user because both have an `ideas` board | T9 |
| Tenant spoofing | The client sends `tenantId` in a form or an `x-pb-tenant` header | T7, header stripping in `proxy.ts` |
| Parent-domain cookie | The session is valid on `*.<root>`, and an Acme admin opens Globex's admin area | T8: a session is not a permission; a membership is required |
| Mass assignment | `updateOne` receives the whole form object, including `tenantId`, `votesCount`, `role` | Zod schemas with an explicit field list, `$set: { tenantId }` forbidden |
| ID enumeration | Iterating over ObjectIds to discover which resources exist | T11 (identical 404), rate limiting |
| Slug squatting | Registering `admin`, `api`, `www` or a well-known company's old slug | BR-2, BR-3 |
| Noisy neighbor | One tenant floods the system with requests or jobs | Per-tenant rate limiting, plan limits, separate queues |
| Leak via search | `$search` without a tenant filter | T13 |
| Leak via events | The worker sends a status change notification to users of another tenant | T10, worker tests |
| SSRF via webhooks | A tenant points a webhook at `http://169.254.169.254/` or an internal service | URL and DNS-resolution checks against private addresses |
| Leak via export | An export file link is guessable or never expires | T15: short-lived signed link |

## 8. Roles and permissions

| Action | Guest | customer | member | admin | owner |
|---|:-:|:-:|:-:|:-:|:-:|
| Read public boards and the roadmap | ✅ | ✅ | ✅ | ✅ | ✅ |
| Read private boards | | | ✅ | ✅ | ✅ |
| Submit ideas, vote, comment | | ✅ | ✅ | ✅ | ✅ |
| See and write internal comments | | | ✅ | ✅ | ✅ |
| Change statuses, edit others' ideas, merge duplicates | | | | ✅ | ✅ |
| Manage boards and custom fields | | | | ✅ | ✅ |
| Invite `admin` and `member` | | | | ✅ | ✅ |
| Grant and revoke `owner` | | | | | ✅ |
| Webhooks, API keys | | | | ✅ | ✅ |
| Company settings except the slug | | | | ✅ | ✅ |
| Change slug, export, delete the company | | | | | ✅ |

In code, permissions are described by a single policy table (`can(role, action)`), not by scattered `if (role === 'admin')` checks.

## 9. Isolation testing

**Fixture:** two tenants, A and B. Each has one user per role, a board with the same slug `ideas`, ideas, votes and comments.

**Required checks for every method of every repository:**
- reading a foreign document by `_id` returns `null`;
- updating a foreign document gives `matchedCount: 0`, and B's data does not change;
- deleting a foreign document gives `deletedCount: 0`;
- A's lists contain no B documents, even with identical filters;
- A's aggregations contain no B data.

**Application-level checks:**
- a Server Action called in A's context with an id of B's resource responds "not found";
- an `admin` of A opening B's admin area gets a 404 or a redirect;
- the cached `ideas` board page of A and B shows different data;
- the worker processing an event of A sends no notifications to B's users.

Isolation tests are tagged and run by a separate `pnpm test:isolation` script. It is part of `pnpm check`, which is required before every task is accepted.

## 10. Tenant lifecycle

| Stage | What happens | Task |
|---|---|---|
| Creation | Transaction: `tenants` + `memberships(owner)` + first board | PB-3.2 |
| Operation | Team, boards, ideas | Phases 3–9 |
| Slug change | New slug in `tenants.slug`, the old one in `slugHistory`; the layout redirects from the old one | PB-3.11 |
| Suspension | `status: 'suspended'`: the public site shows a placeholder, mutations are blocked | PB-9.6 |
| Export | A worker job dumps all `TENANT_SCOPED_COLLECTIONS` to NDJSON | PB-10.4 |
| Deletion | `status: 'pending_deletion'` for 7 days → the worker deletes data in batches across all collections, Redis keys, memberships → deletes the tenant record | PB-10.4 |
| Restore from backup | In the pool model: restore the dump into a temporary database and copy the documents with the right `tenantId` | PB-10.5 |

## 11. Architecture evolution

### Hybrid (pool + silo)
`tenants` gets a placement field:
```js
{ placement: { mode: 'pool' } }
{ placement: { mode: 'silo', dbName: 'tenant_bigcorp' } }
```
The repository factory picks the database based on `placement`. A silo tenant uses **the same `MongoClient`** and `client.db(dbName)`, so the connection pool is shared. Moving a tenant from pool to silo: copy by `tenantId`, compare counts, switch `placement`, delete from the pool. Task PB-11.1.

### Sharding
At large volumes, tenant-scoped collections are sharded by `{ tenantId: 1, _id: 1 }`. A key of `tenantId` alone is a bad choice: a large tenant would end up in one indivisible chunk. For data residency requirements (for example, "EU data only"), zone sharding by `tenantId` ranges is used. Theory and the choice of key: task PB-11.6.

## 12. Migrating an existing system

Real projects often do not build multi-tenancy from scratch but **migrate** a single-tenant system. That is a different set of problems: the data already exists and the service cannot be stopped. It is practiced in lab PB-3.12. The order of steps:
1. New documents are written with `tenantId` right away (the field is optional for now).
2. Old documents are backfilled in batches by `_id`: idempotently, resumable from where it stopped, with pauses so as not to overload the oplog and replicas.
3. New indexes with the `tenantId` prefix are built in advance; old ones are dropped only after queries are switched over and `explain` confirms it.
4. Unique indexes become compound `{ tenantId, ... }`.
5. Reads switch to a mandatory filter; the absence of documents without `tenantId` is verified.
6. The validator is enabled and the field becomes required.
7. Isolation tests.
