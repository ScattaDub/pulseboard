# Phase 1. Setup and infrastructure

**Phase goal:** a repository ready for feature work: a monorepo, Next.js, MongoDB as a replica set, a `db` package with migrations and seed data, tests against a real database, and a `pnpm check` script (CI is outside the 2-month plan).

**Phase outcome:** `docker compose up -d && pnpm install && pnpm db:migrate && pnpm db:seed && pnpm dev` starts an empty app, and `pnpm check` passes.

---

### PB-1.1 · Repository and monorepo
`setup` · 🧱 · ~1.5 h · 🟥 Must · depends on: —

> **2-month plan:** Claude may generate the configs. Your job is to be able to explain every line.

**Why.** The web app and the worker share code (`db`, `shared`). A monorepo gives one build system, shared configs and atomic changes.

**Study.** pnpm workspaces (`pnpm-workspace.yaml`, the `workspace:*` protocol). Turborepo: `turbo.json`, tasks, task dependencies (`dependsOn: ["^build"]`), caching. TypeScript: project references or internal packages (packages consumed as TS source without a build step).

**Steps.**
1. `git init` (if not done yet), `.gitignore` (including `.claude/settings.local.json`), `.editorconfig`, `.nvmrc` (Node 24 LTS), `packageManager` in `package.json` (via Corepack).
2. `pnpm-workspace.yaml`: `apps/*`, `packages/*`, `labs/*`.
3. `packages/config`: `tsconfig.base.json` with strict settings (`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `moduleResolution: "bundler"`).
4. Empty packages `packages/db` and `packages/shared` with `package.json` (`"name": "@pb/db"`), `tsconfig.json`, `src/index.ts`.
5. `turbo.json` with `dev`, `build`, `lint`, `typecheck`, `test` tasks. Root scripts in `package.json`.
6. Make sure the planning files (`CLAUDE.md`, `docs/`, `.claude/`, `.github/`) are in the repository root.

**Acceptance criteria.**
- [ ] `pnpm install` and `pnpm typecheck` pass.
- [ ] Importing `@pb/shared` from `@pb/db` works and is typed.
- [ ] Can explain what `dependsOn: ["^build"]` does and why internal packages may not need a build step.

**Review focus.** `tsconfig` strictness, no stray dependencies in the root, correct `exports` in the packages' `package.json`.

**Common mistakes.** Dependencies installed in the root instead of the specific package. Different TypeScript versions across packages.

---

### PB-1.2 · Next.js app
`setup` · 🧱 · ~1 h · 🟥 Must · depends on: PB-1.1

**Why.** The base web app, configured from the start for Cache Components and typed routes.

**Study.** `create-next-app` (flags), `next.config.ts`: `cacheComponents`, `typedRoutes`. Next.js docs: AI Coding Agents (how `next dev` creates `AGENTS.md`).

**Steps.**
1. `pnpm create next-app@latest apps/web` (TypeScript, ESLint, Tailwind, `src/`, App Router, Turbopack, the `@/*` alias).
2. Rename the package to `@pb/web` and extend the shared `tsconfig`.
3. `next.config.ts`: `cacheComponents: true`, `typedRoutes: true`, `transpilePackages: ['@pb/db', '@pb/shared']`.
4. Run `pnpm dev` and check that `AGENTS.md` and a `CLAUDE.md` containing `@AGENTS.md` appeared in `apps/web`. Commit them.
5. Remove the demo content, leaving an empty page.

**Acceptance criteria.**
- [ ] `pnpm --filter @pb/web dev` opens an empty page.
- [ ] `apps/web/AGENTS.md` is committed.
- [ ] `cacheComponents` and `typedRoutes` are enabled.

**Review focus.** Next.js config, no unnecessary dependencies, working imports from internal packages.

---

### PB-1.3 · Linting, formatting, hooks
`setup` · 🧱 · ~1 h · 🟥 Must · depends on: PB-1.2

> **2-month plan:** Husky and lint-staged are optional. The `no-restricted-imports` rule is required.

**Why.** Consistent style and automated checks. This is also where the rule appears that physically prevents bypassing the data access layer.

**Study.** ESLint flat config, `eslint-config-next`, the `no-restricted-imports` rule (`paths`, `patterns`, exceptions via config blocks). Prettier, `lint-staged`, `husky` or `simple-git-hooks`.

**Steps.**
1. A shared ESLint config in `packages/config/eslint`, used by `apps/web` and the packages.
2. Rule: importing `mongodb` is allowed only in `packages/db/**`. Check that an import in `apps/web` produces an error.
3. Prettier with the Tailwind plugin.
4. Pre-commit: `lint-staged` (eslint + prettier for changed files).

**Acceptance criteria.**
- [ ] `pnpm lint` passes.
- [ ] A test import of `mongodb` in `apps/web` is caught by the linter (remove the test import afterwards).
- [ ] The pre-commit hook fires (if set up).

**Review focus.** The `no-restricted-imports` rule works exactly as intended and does not break `packages/db`.

---

### PB-1.4 · MongoDB, Redis and Mailpit in Docker Compose
`setup` · 🧱 · ~1.5 h · 🟥 Must · depends on: PB-1.1

**Why.** The local database must be a replica set, otherwise transactions and change streams do not work. The `mongodb-atlas-local` image provides a single-node replica set and Atlas Search (needed in phase 6).

**Study.** MongoDB docs: "Create a Local Atlas Deployment with Docker" and the Docker Compose example. Important: do not override `command` for this image in compose. Mailpit: SMTP port and web UI.

**Steps.**
1. `docker-compose.yml`:
   - `mongodb`: the `mongodb/mongodb-atlas-local` image with a pinned 8.x tag, port 27017, volumes for data, config and search indexes, a healthcheck;
   - `redis`: `redis:7` or `valkey/valkey` (needed in phase 8, but convenient to add now);
   - `mailpit`: SMTP and web UI ports.
2. Connection string in `.env.example`: `mongodb://localhost:27017/pulseboard?directConnection=true` (plus user and password if you set them).
3. Connect from Compass and `mongosh`, run `rs.status()`.
4. Verify a transaction in `mongosh` (as in PB-0.5).

**Acceptance criteria.**
- [ ] `docker compose up -d` starts three services, the healthcheck is green.
- [ ] `rs.status()` shows a primary.
- [ ] A transaction in `mongosh` succeeds.
- [ ] Data survives `docker compose down && up`.

**Review focus.** Volumes, pinned image versions, no secrets in `docker-compose.yml`.

**Common mistakes.** An overridden `command`. The `latest` tag. A forgotten `directConnection=true`.

---

### PB-1.5 · Configuration and environment variables
`setup` · 🎓 · ~0.5 h · 🟥 Must · depends on: PB-1.2

**Why.** A configuration error is better caught at startup than in the middle of a request. Server secrets must not end up in the client bundle.

**Study.** Next.js docs: Environment Variables (`NEXT_PUBLIC_`, when values are inlined at build time). Zod 4: `z.object`, `z.url()`, `z.enum`, `coerce`.

**Steps.**
1. `packages/shared/src/env.ts`: a Zod schema for server variables (`MONGODB_URI`, `MONGODB_DB`, `ROOT_DOMAIN`, `REDIS_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `SMTP_URL`, `APP_ENCRYPTION_KEY`) and a separate schema for public ones.
2. Validation on import, with a clear error message listing the problems.
3. `.env.example` with every variable and comments.

**Acceptance criteria.**
- [ ] Starting without a required variable fails with a clear error.
- [ ] The server schema cannot be imported into Client Components (`server-only`).

**Review focus.** Separation of server and public variables, no real secrets in the repository.

---

### PB-1.6 · The db package: client and types
`setup` · 🎓 · ~2.5 h · 🟥 Must · depends on: PB-1.4, PB-1.5

**Why.** The single place where the MongoDB connection lives. The web app, the worker, scripts and tests depend on it.

**Study.** MongoDB Node.js Driver docs: Connection Guide, Connection Pools (`maxPoolSize`), typing with `Collection<T>`, `WithId<T>`, `OptionalId<T>`. Why Next.js dev mode spawns connections without a `globalThis` cache (HMR).

**Steps.**
1. `client.ts`: one `MongoClient` per process, cached on `globalThis` in dev, with `getMongoClient()`, `getDb()`, `closeMongo()`.
2. `types/`: document types (`TenantDoc`, `MembershipDoc`, `BoardDoc`, `IdeaDoc`, `VoteDoc`, `CommentDoc`) per `docs/03-architecture.md`, section 6.
3. `collections.ts`: typed collection access and the `TENANT_SCOPED_COLLECTIONS` constant.
4. `ids.ts` in `shared`: `parseObjectId(value): ObjectId | null` (checks the string with `ObjectId.isValid` plus a 24-hex-character check, because `isValid` also accepts 12-character strings).
5. A smoke script `pnpm --filter @pb/db smoke`: connect, insert and read a document, close the connection.

**Acceptance criteria.**
- [ ] The smoke script passes and closes the connection properly (the process exits on its own).
- [ ] Repeated `getDb()` calls do not create new clients.
- [ ] Document types match the architecture document.
- [ ] `parseObjectId('abcdefghijkl')` returns `null`.

**Review focus.** Client singleton, no connection on module import (lazy connection), strict types without `any`, handling of invalid ids.

**Common mistakes.** `new MongoClient()` per request. `ObjectId.isValid` as the only check.

---

### PB-1.7 · Indexes and validators as code
`setup` · 🎓 · ~2 h · 🟥 Must · depends on: PB-1.6

**Why.** Indexes and validators are part of the schema. They must be created reproducibly and identically on any machine, not by hand in Compass.

**Study.** `createIndexes` (idempotency, what happens with the same name and different options), `createCollection` with a `validator`, the `collMod` command, `$jsonSchema` (`bsonType`, `required`, `properties`), `validationLevel` and `validationAction`.

**Steps.**
1. `packages/db/src/schema/`: a declarative description of each collection's indexes (name, keys, options) and `$jsonSchema` validators.
2. At this stage: `tenants`, `memberships`, `boards`, `ideas`, `votes`, `comments`, `invites` (fields per the architecture doc; `tenantId: objectId` is required on every tenant-scoped collection).
3. An `ensureSchema(db)` function: creates missing collections, applies validators via `collMod`, creates indexes.

**Acceptance criteria.**
- [ ] Running it again breaks nothing and creates no duplicates.
- [ ] An insert into `ideas` without `tenantId` is rejected by the database.
- [ ] All tenant-scoped indexes start with `tenantId`; unique ones are compound (T5, T6).

**Review focus.** Index names, indexes matching the queries in the architecture doc, validator strictness (not too strict for future fields: `additionalProperties`).

**Common mistakes.** `additionalProperties: false`, which makes every new field break writes. An unnamed index that is hard to drop later.

---

### PB-1.8 · Mini migration runner
`setup` · 🎓 · ~1 h · 🟥 Must · depends on: PB-1.7

> **2-month plan:** No lock in `_locks` (migrations run on a single machine): only `_migrations` and the order of application. Describe in the PR how you would implement the lock.

**Why.** The schema will change: new indexes, backfills, renames. A history of applied changes is needed, just like migrations in PostgreSQL.

**Study.** How `migrate-mongo` works (the idea, not the library). An atomic lock via `findOneAndUpdate` with `upsert` and an expiry.

**Steps.**
1. A `_migrations` collection: `{ _id: "0001_initial_schema", appliedAt }`.
2. A `migrations/` folder with `NNNN_name.ts` files exporting `up(db)`.
3. A lock in `_locks`: two parallel runs never apply migrations at the same time.
4. The first migration calls `ensureSchema`.
5. Commands `pnpm db:migrate` and `pnpm db:status`.

**Acceptance criteria.**
- [ ] A repeated `db:migrate` does nothing.
- [ ] Two simultaneous runs: one applies, the other waits or exits with a clear message.
- [ ] A failed migration is not marked as applied.

**Review focus.** Lock atomicity, behavior when a migration fails midway, order of application.

---

### PB-1.9 · Seed data
`setup` · 🤝 · ~1 h · 🟥 Must · depends on: PB-1.8

> **2-month plan:** A deterministic faker seed is optional.

**Why.** Realistic data for development and manual testing.

**Study.** `@faker-js/faker`, `insertMany` with `ordered: false`.

**Steps.**
1. `pnpm db:seed`: 3 tenants (`acme`, `globex`, `initech`), one board each, 50 ideas, votes and comments. Users are placeholders for now: real ones arrive with Better Auth (PB-2.3), and the seed will be updated then.
2. `pnpm db:reset`: drop the database, apply migrations, seed. Safety: the command refuses to run if `MONGODB_URI` does not point to localhost.
3. Determinism: a fixed faker seed.

**Acceptance criteria.**
- [ ] `db:reset` reproducibly yields the same data.
- [ ] The seed passes the database validators.
- [ ] `db:reset` with a non-local URI refuses to run.

**Review focus.** Counters (`votesCount`, `commentsCount`) match the actual number of documents.

---

### PB-1.10 · Test infrastructure
`test` · 🤝 · ~1.5 h · 🟥 Must · depends on: PB-1.8

> **2-month plan:** Also add a `pnpm check` script here (typecheck, lint, test) — it replaces CI. `test:isolation` is added in PB-3.7.

**Why.** Integration tests against a real MongoDB: driver mocks hide exactly the errors we care about (indexes, validators, transactions).

**Study.** Vitest: workspace or projects, `globalSetup`, `setupFiles`, file parallelism.

**Steps.**
1. Vitest in every package, a root `pnpm test`.
2. A `createTestDb()` helper: a unique `pb_test_<random>` database per file, `ensureSchema`, dropping the database after the file.
3. Smoke test: an insert into `ideas` without `tenantId` is rejected.
4. A cleanup script for leftover test databases.

**Acceptance criteria.**
- [ ] Tests in different files do not interfere when run in parallel.
- [ ] No test databases remain after a run.

**Review focus.** Test isolation, closing connections, run time.

---

### PB-1.11 · CI with GitHub Actions
`setup` · 🧱 · ~1.5 h · ⬛ Out of plan · depends on: PB-1.10

> ⬛ **Outside the 2-month plan.** Instead of CI, the `pnpm check` script (typecheck, lint, test, test:isolation) runs before every `/done`. CI can be added after the plan ends.

**Why.** Checks on every PR. Later, a required isolation test step is added here.

**Study.** GitHub Actions: `services` (containers next to the job), pnpm caching, `concurrency`. MongoDB's docs include an example of running `mongodb-atlas-local` in GitHub Actions.

**Steps.**
1. A workflow on `pull_request` and `push` to `main`: install, lint, typecheck, test.
2. MongoDB in CI via `services` or a `docker run` step waiting for the healthcheck.
3. Branch protection for `main`: merge only with green checks.

**Acceptance criteria.**
- [ ] A PR shows green checks.
- [ ] A deliberately broken test turns the check red.

**Review focus.** Pipeline time, caching, pinned action versions.
