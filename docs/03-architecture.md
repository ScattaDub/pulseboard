# Pulseboard: architecture and data model

> A tech-lead level document: how the system is built, why, and where things live.
> Versions are as of November 2026. Before using a Next.js API, check the documentation in `apps/web/node_modules/next/dist/docs/` (referenced by `apps/web/AGENTS.md`).

---

## 1. System context

```mermaid
flowchart LR
    Guest[Guest / customer] -->|acme.pulseboard.app| Web
    Team[Tenant team] -->|acme.pulseboard.app/admin| Web
    Dev[Customer's system] -->|REST API with a key| Web
    Web[apps/web<br/>Next.js 16] --> Mongo[(MongoDB<br/>replica set)]
    Web --> Redis[(Redis)]
    Worker[apps/worker<br/>Node.js] --> Mongo
    Worker --> Redis
    Mongo -. change streams .-> Worker
    Worker -->|email| Mail[SMTP / Mailpit]
    Worker -->|webhooks| Ext[Customers' external URLs]
```

- **apps/web** — Next.js (App Router): UI, Server Actions, Route Handlers, public API.
- **apps/worker** — a separate long-running process: change streams, queues, notifications, webhooks, nightly jobs.
- **MongoDB** — always a replica set (locally too), because transactions and change streams do not work without one.
- **Redis** — BullMQ queues, rate limiting, pub/sub for realtime.

## 2. Stack

| Area | Choice | Notes |
|---|---|---|
| Runtime | Node.js 24 LTS | MongoDB driver 7.x requires Node ≥ 20.19 |
| Package manager | pnpm + workspaces, Turborepo | Turborepo caches `build`/`lint`/`test`, but you can start without it |
| Language | TypeScript, `strict` | Next.js 16.3+ can use TypeScript 7 for type checking during builds |
| Web | Next.js 16.x (App Router), React 19.2 | `cacheComponents: true` from day one |
| UI | Tailwind CSS v4, shadcn/ui | |
| Validation | Zod 4 | Schemas shared by client, server and worker |
| Database | MongoDB 8.x | `mongodb/mongodb-atlas-local` image: a single-node replica set plus Atlas Search locally |
| Driver | `mongodb` 7.x (native) | No Mongoose, see ADR-002 |
| Authentication | Better Auth + `@better-auth/mongo-adapter` | Identity only. Tenants and roles are our own, see ADR-003 |
| Queues | BullMQ + Redis (or Valkey) | |
| Logging | pino | |
| Tests | Vitest (unit, integration), Playwright (e2e) | Integration tests run against a real MongoDB |
| Email | Mailpit (SMTP sink with a web UI) | Emails go nowhere; you see them in the browser |
| Lint and format | ESLint (flat config) + Prettier | Next.js 16 has no `next lint`; ESLint runs directly |
| Checks | `pnpm check`, locally | typecheck, lint, tests, isolation tests. GitHub Actions CI is outside the 2-month plan (PB-1.11) |
| Environment | Docker Compose | A learning project that is never deployed to production. The whole stack (MongoDB, Redis, Mailpit, web, worker) runs locally |

## 3. Monorepo structure

```
pulseboard/
├── apps/
│   ├── web/
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── (root)/                 # root domain: landing, sign-in, onboarding, "my companies"
│   │   │   │   │   ├── layout.tsx          # root layout #1
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   ├── sign-in/  sign-up/
│   │   │   │   │   ├── onboarding/
│   │   │   │   │   └── me/companies/
│   │   │   │   ├── [tenant]/               # everything tenant-scoped; proxy.ts rewrites here
│   │   │   │   │   ├── layout.tsx          # root layout #2: tenant resolution, branding
│   │   │   │   │   ├── not-found.tsx
│   │   │   │   │   ├── (public)/
│   │   │   │   │   │   ├── page.tsx                     # default board
│   │   │   │   │   │   ├── b/[board]/page.tsx           # idea list
│   │   │   │   │   │   ├── b/[board]/i/[ideaId]/page.tsx
│   │   │   │   │   │   └── roadmap/page.tsx
│   │   │   │   │   └── admin/
│   │   │   │   │       ├── layout.tsx      # requireRole(['owner','admin','member'])
│   │   │   │   │       └── boards/ ideas/ team/ fields/ analytics/ integrations/ settings/
│   │   │   │   └── api/
│   │   │   │       ├── auth/[...all]/route.ts   # Better Auth
│   │   │   │       ├── v1/...                   # public REST API
│   │   │   │       ├── search/route.ts          # search (GET, not a Server Action)
│   │   │   │       └── stream/route.ts          # SSE
│   │   │   ├── features/                   # vertical slices by domain
│   │   │   │   └── ideas/  votes/  comments/  boards/  team/  tenants/  fields/  analytics/ ...
│   │   │   │       ├── actions.ts          # 'use server' — mutations
│   │   │   │       ├── queries.ts          # reads for Server Components (+ 'use cache')
│   │   │   │       ├── dto.ts              # document → DTO (string ids)
│   │   │   │       └── components/
│   │   │   ├── server/                     # server infrastructure (import 'server-only')
│   │   │   │   ├── auth.ts  session.ts  tenant.ts  authz.ts  db.ts  logger.ts
│   │   │   ├── lib/                        # shared utilities: tenantUrl(), formatting
│   │   │   └── proxy.ts                    # Next 16: formerly middleware.ts
│   │   └── next.config.ts
│   └── worker/
│       └── src/  index.ts  streams/  queues/  jobs/  maintenance/
├── packages/
│   ├── db/        src/  client.ts  collections.ts  types/  scoped.ts  repos/  transactions.ts
│   │                    migrations/  seed/  platform/
│   ├── shared/    src/  env.ts  schemas/  policy.ts  events.ts  ids.ts  errors.ts
│   └── config/    tsconfig.base.json  eslint/
├── labs/migration/                         # lab PB-3.12
├── docs/
├── docker-compose.yml
├── turbo.json
└── pnpm-workspace.yaml
```

Why two root layouts and no shared `app/layout.tsx`: the root domain and tenant sites are essentially different websites with different look and feel. The `(root)` route group and the `[tenant]` segment each get their own `<html>`. Navigating between them is a full page load, which happens anyway when the domain changes.

Why a top-level `[tenant]` does not clash with `/sign-in`: static routes in Next.js take precedence over dynamic ones. That is why every root route name (`sign-in`, `sign-up`, `onboarding`, `me`, `api`) is on the reserved slug list (BR-2).

## 4. Layers and dependency rules

```
app/ (pages, layouts)
  └─► features/*/queries.ts, actions.ts, components/
        └─► server/ (session, tenant, authz)        └─► packages/shared (schemas, policy)
              └─► packages/db (repositories)
                    └─► mongodb (driver)
```

Rules:
1. Importing the `mongodb` package and the `getDb()` function is allowed only inside `packages/db` (ESLint `no-restricted-imports`).
2. `server/*`, `features/*/queries.ts` and `features/*/actions.ts` start with `import 'server-only'` (`actions.ts` uses `'use server'` instead).
3. Client Components do not import server code. They get data via props (DTOs) or through Server Actions.
4. Only serializable data crosses the server → client boundary and the `'use cache'` boundary. `ObjectId` is a class instance, so it is converted to a string in `dto.ts`.
5. `packages/db` knows nothing about Next.js and is used by both the web app and the worker.

## 5. App Router cheat sheet for this project

| Pages Router | App Router | Where it appears in the project |
|---|---|---|
| `pages/_app.tsx`, `_document.tsx` | `layout.tsx` (root layout with `<html>`) | `(root)/layout.tsx`, `[tenant]/layout.tsx` |
| `getServerSideProps` | An `async` Server Component that reads data itself | Every page |
| `getStaticProps` + ISR | `'use cache'` + `cacheLife` + `cacheTag` | Public boards, roadmap (PB-5.4) |
| API routes `pages/api/*` | Route Handlers `app/api/**/route.ts` | Auth, REST API, search, SSE |
| Forms + `fetch('/api/...')` | Server Actions (`'use server'`) + `useActionState` | All mutations |
| `next/router` | `next/navigation` (`useRouter`, `redirect`, `notFound`) | |
| `middleware.ts` | `proxy.ts`, runs on the Node.js runtime | PB-2.6, PB-3.3 |
| Synchronous `params`, `query` | `params` and `searchParams` are Promises and need `await` | Every dynamic route |
| A global loading indicator | `loading.tsx` and `<Suspense>` with streaming | Analytics (PB-7.1) |
| `_error.tsx` | `error.tsx`, `not-found.tsx`, `catchError` (16.3+) | PB-10.2 |

Where code runs:
- **Server Component** (the default) runs only on the server, can read the database, cannot use state hooks or event handlers.
- **Client Component** (`'use client'`) renders on the server for HTML and hydrates in the browser. Needed for interactivity: the vote button, forms with instant validation.
- **Server Action** (`'use server'`) is a server function the client calls via POST. **It is a public HTTP endpoint**: authentication and permissions are checked inside every one.
- **Route Handler** is a regular HTTP endpoint. Used for the public API, search GETs, SSE and webhooks.
- **proxy.ts** runs before every matching request. Lightweight logic only: host parsing, rewrites, an optimistic check that a session cookie exists. No database queries.

## 6. Data model

General conventions:
- Every document's `_id` is an `ObjectId`.
- `tenantId` is an `ObjectId` from `tenants._id`.
- Times are in UTC (`Date`). The tenant's time zone is stored in settings and used only for grouping in analytics.
- `createdAt` and `updatedAt` are set by the repository.
- Indexes are created by the migration script, not at application startup. Every index has an explicit name.

### 6.1. Global collections

**Better Auth collections: `user`, `session`, `account`, `verification`.** Better Auth creates and manages them, and the adapter builds their indexes. We never write to them directly. The extra user field `isPlatformAdmin` (server-only) is defined via `additionalFields`. In task PB-2.3, check in Compass how the user's `_id` is stored and use the same type for `memberships.userId`.

**`tenants`**
```js
{
  _id: ObjectId,
  slug: "acme",
  name: "Acme Inc.",
  status: "active",                 // active | suspended | pending_deletion
  plan: "free",                     // free | pro
  branding: { logoUrl: null, primaryColor: "#4f46e5" },
  settings: { timezone: "Europe/Warsaw", defaultBoardId: ObjectId },
  customFields: [                   // embedded: small, always read together with the tenant
    { key: "priority", label: "Priority", type: "select",
      options: ["low", "mid", "high"], required: false, archived: false, createdAt: Date }
  ],
  slugHistory: [ { slug: "acme-old", changedAt: Date } ],
  placement: { mode: "pool" },      // groundwork for the hybrid model (PB-11.1)
  deletionRequestedAt: null,
  createdAt: Date, updatedAt: Date
}
```
| Index | Fields | Options | Purpose |
|---|---|---|---|
| `tenants_slug_uq` | `{ slug: 1 }` | unique | Resolving by subdomain, slug uniqueness |
| `tenants_slug_history` | `{ "slugHistory.slug": 1 }` | | Redirect from an old slug, BR-3 |
| `tenants_status_deletion` | `{ status: 1, deletionRequestedAt: 1 }` | | Tenant deletion job |

**Service collections:** `_migrations { _id: "0003_ideas_indexes", appliedAt }`, `_locks { _id: "worker:stream-leader", owner, expiresAt }` (TTL on `expiresAt`), `_streamState { _id: "ideas-watcher", resumeToken, updatedAt }`.

### 6.2. Tenant-scoped collections

All of them are in `TENANT_SCOPED_COLLECTIONS`. All have a `$jsonSchema` validator with a required `tenantId: objectId` (invariant T1).

**`memberships`**
```js
{ _id, tenantId, userId, role: "owner" | "admin" | "member" | "customer",
  joinedVia: "signup" | "invite" | "auto",
  notificationPrefs: { statusChanges: true, comments: true },
  createdAt, updatedAt }
```
| Index | Fields | Options |
|---|---|---|
| `memberships_tenant_user_uq` | `{ tenantId: 1, userId: 1 }` | unique |
| `memberships_user` | `{ userId: 1 }` | (exception X1) |
| `memberships_tenant_role` | `{ tenantId: 1, role: 1 }` | |

**`boards`**
```js
{ _id, tenantId, slug: "ideas", name: "Ideas", description, isPublic: true, position: 0, createdAt, updatedAt }
```
| Index | Fields | Options |
|---|---|---|
| `boards_tenant_slug_uq` | `{ tenantId: 1, slug: 1 }` | unique |
| `boards_tenant_position` | `{ tenantId: 1, position: 1 }` | |

**`ideas`** — the main collection
```js
{
  _id, tenantId, boardId,
  title, description,
  status: "open",                       // open | planned | in_progress | done | closed | merged
  author: { userId, name },             // extended reference: the name is at hand without $lookup
  votesCount: 0, commentsCount: 0,      // computed pattern: denormalized counters
  trendingScore: 0,                     // recalculated by the worker (PB-7.3)
  customAttrs: [ { k: "priority", v: "high" } ],   // attribute pattern (PB-6.2)
  statusHistory: [ { from, to, by, at } ],         // bounded growth ($slice)
  mergedInto: null,
  lastActivityAt, deletedAt: null,
  createdAt, updatedAt
}
```
| Index | Fields | Query it serves |
|---|---|---|
| `ideas_board_status_top` | `{ tenantId: 1, boardId: 1, status: 1, votesCount: -1, _id: -1 }` | Board + status, "top" sort |
| `ideas_board_top` | `{ tenantId: 1, boardId: 1, votesCount: -1, _id: -1 }` | Board without a status filter |
| `ideas_board_new` | `{ tenantId: 1, boardId: 1, createdAt: -1, _id: -1 }` | "New" sort |
| `ideas_board_trending` | `{ tenantId: 1, boardId: 1, trendingScore: -1, _id: -1 }` | "Trending" sort |
| `ideas_roadmap` | `{ tenantId: 1, status: 1, lastActivityAt: -1 }` | Roadmap |
| `ideas_custom_attrs` | `{ tenantId: 1, "customAttrs.k": 1, "customAttrs.v": 1 }` | Custom field filters |
| `ideas_text` | `{ tenantId: 1, title: "text", description: "text" }` | `$text`; the `tenantId` prefix can only be filtered by equality |
| `ideas_search` | Atlas Search index (a separate type) | `$search`, autocomplete, "similar ideas" |

The trailing `_id: -1` in sort indexes gives stable cursor pagination: the order stays deterministic when `votesCount` values are equal.

**`votes`**
```js
{ _id, tenantId, ideaId, userId, createdAt }
```
| Index | Fields | Options | Purpose |
|---|---|---|---|
| `votes_tenant_idea_user_uq` | `{ tenantId: 1, ideaId: 1, userId: 1 }` | unique | One vote per user (BR-19) |
| `votes_tenant_user_idea` | `{ tenantId: 1, userId: 1, ideaId: 1 }` | | "Which of these ideas did I vote for" |
| `votes_tenant_created` | `{ tenantId: 1, createdAt: 1 }` | | Analytics, trends |

Why votes are not embedded in the idea: there can be tens of thousands of them (16 MB document limit, unbounded array growth), and they have to be queried by user.

**`comments`**
```js
{ _id, tenantId, ideaId, author: { userId, name }, body,
  visibility: "public" | "internal", createdAt, editedAt: null, deletedAt: null }
```
Index `comments_tenant_idea_created`: `{ tenantId: 1, ideaId: 1, createdAt: 1 }`.

**`invites`**
```js
{ _id, tenantId, email, role, tokenHash, invitedBy, expiresAt, createdAt }
```
| Index | Fields | Options |
|---|---|---|
| `invites_token_uq` | `{ tokenHash: 1 }` | unique (exception X3) |
| `invites_tenant_email_uq` | `{ tenantId: 1, email: 1 }` | unique (BR-26) |
| `invites_ttl` | `{ expiresAt: 1 }` | `expireAfterSeconds: 0` |

The MongoDB TTL monitor runs every 60 seconds, so an expired document may live a little longer. The code still checks `expiresAt > now`.

**`auditLog`**: `{ _id, tenantId, actor: { kind: "user" | "api" | "platform" | "system", id }, action, target: { type, id }, meta, createdAt }`. Indexes: `{ tenantId: 1, createdAt: -1 }`, TTL `{ createdAt: 1 }` for 365 days.

**`notifications`**: `{ _id, tenantId, userId, eventId, type, payload, readAt, createdAt }`. Indexes: `{ tenantId: 1, userId: 1, createdAt: -1 }`, unique `{ tenantId: 1, userId: 1, eventId: 1 }` (idempotency), TTL `{ createdAt: 1 }` for 90 days.

**`webhooks`**: `{ _id, tenantId, url, secretEnc, events: [], active, consecutiveFailures, createdAt }`. The secret is needed for signing, so it is encrypted with an application key (AES-256-GCM) rather than hashed. Index `{ tenantId: 1, active: 1 }`.

**`webhookDeliveries`**: `{ _id, tenantId, webhookId, eventId, status, attempts, responseCode, durationMs, error, createdAt }`. Indexes: `{ tenantId: 1, webhookId: 1, createdAt: -1 }`, unique `{ tenantId: 1, webhookId: 1, eventId: 1 }`, TTL 30 days.

**`apiKeys`**: `{ _id, tenantId, name, prefix, hash, scopes: [], createdBy, lastUsedAt, revokedAt, createdAt }`. Indexes: unique `{ prefix: 1 }` (exception X2), `{ tenantId: 1, createdAt: -1 }`.

**`dailyStats`**: `{ _id, tenantId, date, ideasCreated, votes, comments, activeUsers }`. Index: unique `{ tenantId: 1, date: 1 }`.

**`exports`**: `{ _id, tenantId, requestedBy, status, fileKey, expiresAt, createdAt }`. Indexes: `{ tenantId: 1, createdAt: -1 }`, TTL on `expiresAt`.

### 6.3. Allowed cross-tenant access

These are deliberate exceptions to T2. Each lives in a dedicated method with a `// TENANCY-EXCEPTION Xn` comment:

| ID | Access | Why it is acceptable |
|---|---|---|
| X1 | `memberships` by `userId` | Only for the current user: "my companies" |
| X2 | `apiKeys` by `prefix` | The key itself determines the tenant. Everything after that stays strictly within it |
| X3 | `invites` by `tokenHash` | The token itself determines the tenant. The accepting user must match by email |
| X4 | `tenants` by `slug` and `slugHistory.slug` | The collection is global by nature |
| X5 | Modules `packages/db/src/platform/` and `apps/worker/src/maintenance/` | Platform admin and reconciliation jobs; every access is logged (to `auditLog` once PB-4.8 exists, otherwise via the logger) |

## 7. Patterns

### 7.1. Reading in a Server Component
1. `const tenant = await getRequestTenant()` (cached per request via `cache()`).
2. For private data: `await requireMembership(tenant, ['member', 'admin', 'owner'])`.
3. Call a function from `features/*/queries.ts` that uses the repositories and returns DTOs.

### 7.2. Mutation via a Server Action
Every action goes through the same chain:
1. Session: `requireSession()`.
2. Tenant: `getRequestTenant()` (not from arguments).
3. Permissions: `requireRole(...)` or `can(role, action)`.
4. Input: `schema.safeParse(...)`; validation errors are returned as form field errors.
5. Business logic through repositories (in a transaction when needed).
6. Cache invalidation: `updateTag(...)` with tenant-scoped tags.
7. Response: a typed result `{ ok: true, data } | { ok: false, error, fieldErrors? }` or `redirect()`.

Expected errors (validation, conflict, "not found") are returned as values. Exceptions are reserved for the unexpected.

### 7.3. Transactions
Used where several writes must succeed together:
- tenant creation (PB-3.2);
- accepting an invitation (PB-3.9);
- a vote and its counter (PB-5.1);
- merging duplicates (PB-9.4).

The `withTransaction(fn)` helper wraps `session.withTransaction()`: the driver retries the transaction on `TransientTransactionError` and retries the commit on `UnknownTransactionCommitResult`. Consequence: `fn` must have no side effects outside the database (emails, HTTP requests, `updateTag`); they run after the commit. The default transaction lifetime limit is 60 seconds.

### 7.4. Caching (Cache Components)
- `cacheComponents: true` is enabled.
- Public data (a board's idea list, the roadmap, an idea page) is read through `'use cache'` functions.
- **`tenantId` is always passed as an argument** (as a string): arguments become part of the cache key (T9). `cookies()`/`headers()` cannot be read inside `'use cache'`, so the tenant is resolved outside and passed in.
- Tags: `t:{tenantId}:board:{boardId}`, `t:{tenantId}:idea:{ideaId}`, `t:{tenantId}:roadmap`, `t:{tenantId}:tenant`.
- Personal data (did I vote, my drafts) is not cached and renders in a separate component inside `<Suspense>`.
- After a mutation, the Server Action calls `updateTag(tag)`: the next request gets fresh data (read-your-own-writes). Route Handlers and the worker use `revalidateTag(tag, 'max')`.

### 7.5. Pagination
Cursor-based, not `skip/limit`: the cursor is base64 of the last item's sort values (`{ votesCount, _id }`). The next page query: `{ $or: [ { votesCount: { $lt: v } }, { votesCount: v, _id: { $lt: id } } ] }`. It costs O(page size) at any depth.

### 7.6. Asynchronous processing
```
change in Mongo ─► change stream (worker, single leader) ─► domain event { type, tenantId, ... }
                                                        ─► BullMQ: notifications | webhooks | maintenance
                                                        ─► save resume token
```
- The resume token is saved after the job has been enqueued successfully. On restart, the stream continues from it.
- Jobs are idempotent: `jobId` is derived from `eventId`, and result records have unique indexes.
- One instance listens to the stream: the leader holds a lease in `_locks` (a document with a TTL).

## 8. Security (summary)
- Isolation: invariants T1–T15.
- Secrets only in env; the env schema is validated at startup (fail fast).
- Server Actions have a built-in Origin/Host check against CSRF; for non-standard domains, configure `serverActions.allowedOrigins`.
- Passwords and sessions are handled by Better Auth. Invitation tokens and API keys are stored as SHA-256 hashes; webhook secrets are encrypted.
- Rate limiting for voting, idea creation, sign-in and the public API.
- Webhooks: URL checks against private addresses (SSRF), timeouts, HMAC signatures.
- Security headers (CSP and others) are set in `next.config.ts`.

## 9. Observability
- A pino logger with child context `{ requestId, tenantId, userId }`.
- `instrumentation.ts` in Next.js for initialization and error capture.
- Worker metrics: queue sizes, delivery errors, change stream lag.

## 10. Testing
| Level | Tool | What it covers |
|---|---|---|
| Unit | Vitest | Pure functions: host parsing, permission policy, status state machine, cursors, webhook signatures |
| Integration | Vitest + MongoDB atlas-local | Repositories, transactions, aggregations, isolation. Each test file gets its own database `pb_test_<random>` |
| E2E | Playwright | Key user scenarios and isolation through the browser |

## 11. Architecture decision log (ADR)

Format and template: `docs/adr/0000-template.md`. New decisions are added as separate files.

| ADR | Decision | Alternatives | Why |
|---|---|---|---|
| 001 | Pool model (shared collections + `tenantId`) with a `placement` field for a future hybrid | Silo, collection per tenant | Scalability, the norm for SaaS, learning value |
| 002 | Native driver + Zod, no Mongoose | Mongoose | Real MongoDB queries stay visible. Mongoose can be learned on top later (PB-11.2) |
| 003 | Better Auth for identity only; tenants, memberships and roles are our own | Better Auth organization plugin, Auth.js, Clerk | Our own tenant model is the central learning goal of the project |
| 004 | Tenant resolved by subdomain (`acme.<local domain>`), rewrite in `proxy.ts`, existence checked on the server | Tenant in the path (`/t/acme`) | Subdomains are closer to real SaaS and teach working with hosts, cookies and rewrites. The local domain is chosen in spike PB-2.7 |
| 005 | `tenantId` is an `ObjectId`; the slug lives only in `tenants` | Slug as the key | Slugs change; `tenantId` never does |
| 006 | Denormalized counters + transaction + nightly reconciliation | Counting on the fly via `$lookup`/`$count` | Sorting by popularity must use an index |
| 007 | Custom fields via the attribute pattern (`[{ k, v }]`) | A `custom: {}` object | One index for all fields of all tenants |
| 008 | Cursor pagination | `skip/limit` | Stable speed at any depth |
| 009 | A separate worker process | Background jobs inside Next.js | Background work must not depend on the HTTP request lifecycle or dev-server restarts; change streams need a long-running process; web and worker scale independently |
| 010 | pnpm + Turborepo monorepo | Separate repositories | Shared `db` and `shared` packages for the web app and the worker |
| 011 | Session across subdomains | Filled in after spike PB-2.7 | |
