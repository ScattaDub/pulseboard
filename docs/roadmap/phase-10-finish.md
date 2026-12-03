# Phase 10. Finish: quality and operations

**Phase goal:** bring the project to a state worth showing in an interview. The project is never deployed to production, so "operations" here means the skills a backend developer needs regardless of hosting: logging, error handling, e2e tests, the tenant data lifecycle, backups and a reproducible start of the whole stack.

**Phase outcome (milestone M4):** e2e tests pass, the README explains the architecture and decisions, and (if PB-10.6 is done) `docker compose --profile full up` starts the whole project.

---

### PB-10.1 · Logging and request tracing
`feature` · 🤝 · ~2 h · 🟧 Should · depends on: PB-5.7

> **2-month plan:** Do it right after the MVP, before phase 8: logs with `tenantId` help when debugging the worker. Item 4 (worker) is done in PB-8.1.

**Why.** NFR-11, T14. The logs must show what happened to a specific request of a specific tenant.

**Study.** pino: child loggers, redaction. Next.js `instrumentation.ts` (`register`, `onRequestError`). `AsyncLocalStorage` for request context in code outside React. MongoDB driver command monitoring (`monitorCommands`, the `commandStarted`/`commandSucceeded` events).

**Steps.**
1. Generate a `requestId` in `proxy.ts` (a request header); a server logger with `{ requestId, tenantId, userId }`.
2. Redaction: passwords, tokens, keys and emails are masked.
3. Slow MongoDB queries (over 100 ms) are logged as `warn` with the collection name and the filter shape (without values).
4. Worker: `jobId`, `tenantId`, `eventId` in every message.
5. `onRequestError` in `instrumentation.ts`.

**Acceptance criteria.**
- [ ] All records of a request can be found by a single `requestId`.
- [ ] No secrets in the logs (check by searching the logs after running the scenarios).

---

### PB-10.2 · Error handling
`feature` · 🎓 · ~1 h · 🟧 Should · depends on: PB-10.1

> **2-month plan:** Do it right after the MVP, before phase 8.

**Why.** The user sees a clear message, the developer sees everything in the logs, and an attacker sees nothing extra.

**Study.** Next.js docs: Error Handling (`error.tsx`, `global-error.tsx`, `catchError` from 16.3+). Domain errors from `04-conventions.md`, section 5.

**Steps.**
1. A single mapping of domain errors to Server Action results and to API responses.
2. Error boundaries for key segments with a `retry` option.
3. Check: an artificial error in a repository shows no stack trace to the user but is logged with context.

**Acceptance criteria.**
- [ ] No screen shows a stack trace or driver error text.
- [ ] An error in one dashboard widget does not take down the whole page.

---

### PB-10.3 · E2E tests
`test` · 🎓 · ~2.5 h · 🟧 Should · depends on: PB-8.4, PB-2.7

> **2-month plan:** Two scenarios: the main one (without checking emails) and isolation. No CI step needed.

**Why.** Test the system the way a user sees it, including subdomains, cookies and emails.

**Study.** Playwright: `baseURL` and subdomain configuration, `storageState` for authentication, fixtures. The `instant()` helper from `@next/playwright` (16.3+) — optional. The Mailpit API for reading emails in tests.

**Steps.**
1. An e2e setup: a separate database, seed data, running the web app and the worker.
2. Scenario: sign-up → create a company → create a board and an idea → a second user votes → an admin changes the status → an email in Mailpit → a notification in the bell.
3. Isolation: an admin of company A opens company B's admin area and idea page → 404.
4. Cache: two companies with an `ideas` board; changes do not mix.
5. A `pnpm test:e2e` script (separate from `pnpm check` because it is slower).

**Acceptance criteria.**
- [ ] The scenarios pass reliably (5 runs in a row).
- [ ] The tests do not depend on execution order.

---

### PB-10.4 · Tenant data export and deletion
`feature` · 🎓 · ~2.5 h · 🟧 Should · depends on: PB-8.2

> **2-month plan:** Only tenant deletion, with a check across all collections. Export is optional.

**Why.** US-2.5, BR-31, BR-32, NFR-10. The full tenant lifecycle, and a check that `TENANT_SCOPED_COLLECTIONS` is really complete.

**Study.** Streaming NDJSON and archiving (`archiver` or similar). Short-lived signed links (HMAC over `exportId` and `expiresAt`). Deleting in large batches without overloading the database.

**Steps.**
1. Export (owner): a worker job goes through `TENANT_SCOPED_COLLECTIONS` and writes NDJSON per collection into an archive in a local folder of the stack (a Docker volume); a record in `exports`; an email with a link to a download Route Handler, signed and valid for 24 hours (T15).
2. Deletion: a request (owner, confirmed by typing the slug) → `pending_deletion` for 7 days with the option to cancel → a job deletes data in batches across all tenant-scoped collections, the Redis keys `t:{tenantId}:*`, memberships, then the tenant itself.
3. Test: create a tenant with data in every collection, delete it, verify that no document with this `tenantId` remains in the database (check every collection in the database, not just the list — this catches a collection missing from the list).

**Acceptance criteria.**
- [ ] The export contains data from every tenant-scoped collection and nothing from other tenants (only if export is implemented).
- [ ] The download link stops working after expiry and cannot be guessed (only if export is implemented).
- [ ] After deletion, no documents with the deleted tenant's `tenantId` remain in the database.

---

### PB-10.5 · Backup and restore of a single tenant
`lab` · 🎓 · ~2 h · 🟧 Should · depends on: PB-10.4

> **2-month plan:** Not trimmed: restoring a single tenant in the pool model is a common real-world question.

**Why.** In the pool model, restoring one customer from a backup is harder than in a silo. It is worth doing by hand once.

**Study.** `mongodump` and `mongorestore` (`--archive`, `--gzip`, `--nsFrom`/`--nsTo`). Point-in-time recovery: the concept (not available on the local stack).

**Steps.**
1. A full dump of the stack.
2. "Disaster": delete some of one tenant's ideas.
3. Restore: the dump into a temporary database → a script copies this `tenantId`'s documents that are missing from the working database (without overwriting fresh changes) → drop the temporary database.
4. A runbook `docs/runbooks/restore-tenant.md`: steps, commands, checks, risks (related documents, counters → run the reconciliation).

**Acceptance criteria.**
- [ ] The tenant's deleted ideas are restored; other tenants are untouched.
- [ ] The runbook allows someone else to repeat the procedure.

---

### PB-10.6 · The whole stack with one command
`ops` · 🧱 · ~1 h · 🟨 Could · depends on: PB-8.1

> **2-month plan:** Claude writes the Dockerfiles and the compose profile.

**Why.** A reproducible start: anyone (including you six months from now) brings the project up with one command. Plus practice containerizing Node apps.

**Study.** Next.js `output: 'standalone'` and building in a monorepo, multi-stage Dockerfiles, `pnpm deploy` or `turbo prune` for building a single app from a monorepo. Docker Compose: `profiles`, `depends_on` with `condition: service_healthy` and `service_completed_successfully`.

**Steps.**
1. Dockerfiles for `web` and `worker`.
2. A one-off `migrate` service: applies migrations and exits; `web` and `worker` start after it.
3. A `full` profile in `docker-compose.yml`: database, Redis, Mailpit, migrate, web, worker.
4. `pnpm demo`: start the stack and load demo data.

**Acceptance criteria.**
- [ ] From a clean state (after `docker compose down -v`), `docker compose --profile full up` results in a working app.
- [ ] The images contain no test sources and no dev dependencies.

---

### PB-10.7 · README and portfolio documentation
`docs` · 🎓 · ~1.5 h · 🟥 Must · depends on: PB-10.5

> **2-month plan:** A README without an article or a video.

**Why.** The project sells itself through its README. It is also the best preparation for talking about it in an interview.

**Steps.**
1. README: the problem and the product, a GIF of the scenario, key features, architecture (the Mermaid diagram from `03-architecture.md`), multi-tenancy (the model, the invariants, how isolation is proven), key trade-offs with links to ADRs, how to run it, what you would do differently.
2. Bring `docs/` up to date with the implementation (where it diverged from the plan).
3. Optional: an article or post about the project (for example, about the migration lab or the isolation tests).

**Acceptance criteria.**
- [ ] Someone without context can run the project from the README.
- [ ] The architecture can be explained in 5 minutes from the README without preparation.

---

### PB-10.8 · Final review and retrospective
`docs` · 🎓 · ~1 h · 🟥 Must · depends on: PB-10.1–PB-10.7

**Why.** Close the project deliberately: see what came out of it, where the debt is, and what to carry over to future projects.

**Steps.**
1. `/review architecture`: Claude goes through the whole codebase against `docs/` and compiles a tech debt list.
2. `/tenancy-audit` over the whole repository.
3. `/quiz final` on the whole project.
4. Retrospective in `PROGRESS.md`: planned versus actual time, what was learned, what to take forward.

**Acceptance criteria.**
- [ ] The tech debt list is recorded.
- [ ] The retrospective and the final quiz result are recorded.
