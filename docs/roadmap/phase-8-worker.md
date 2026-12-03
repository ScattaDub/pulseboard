# Phase 8. Worker and asynchronous processing

**Phase goal:** "real" backend work outside HTTP requests: a long-running process, change streams, queues with retries, idempotency, webhooks, realtime.

**Phase outcome:** an idea status change produces emails to voters and a webhook to the customer's system; scheduled jobs recalculate metrics; the idea page updates without a reload.

The main rule of the phase (T10): every job carries `tenantId`; the worker re-validates the tenant and works through the same repositories.

---

### PB-8.1 · Worker application
`setup` · 🤝 · ~2 h · 🟥 Must · depends on: PB-1.6

**Why.** ADR-009. A separate process with its own lifecycle.

**Study.** `SIGTERM`/`SIGINT` signals, graceful shutdown. `tsx` for development, builds with `tsup` or `tsc`. Why no framework is needed here (and when NestJS would be justified).

**Steps.**
1. `apps/worker`: an entry point, configuration via the shared env schema, a pino logger.
2. Graceful shutdown: stop taking new jobs, wait for the current ones (with a timeout), close change streams, Redis and MongoDB.
3. A small `/health` HTTP endpoint (connection status).
4. Scripts: `pnpm --filter @pb/worker dev`, and running together with the web app through Turborepo.

**Acceptance criteria.**
- [ ] `Ctrl+C` shuts the process down cleanly, with no hanging connections.
- [ ] `/health` shows the status of MongoDB and Redis.

---

### PB-8.2 · Queues with BullMQ
`setup` · 🎓 · ~2 h · 🟥 Must · depends on: PB-8.1

> **2-month plan:** Bull Board is optional.

**Why.** Reliable background processing: retries, delays, priorities, observability.

**Study.** BullMQ: Queue, Worker, job options (`attempts`, `backoff`, `removeOnComplete`), `jobId` for deduplication, concurrency. "At-least-once" versus "exactly-once", and why handlers must be idempotent.

**Steps.**
1. Queues `notifications`, `webhooks`, `maintenance` in `packages/shared` (names and payload Zod schemas, each with a required `tenantId`).
2. A `defineJob(name, schema, handler)` wrapper: payload validation, a check that the tenant exists and is `active`, a child logger with `tenantId` and `jobId`.
3. Exponential backoff, a limited number of attempts, separate handling of "permanent" errors (no retry).
4. (Optional) Bull Board to inspect queues locally.

**Acceptance criteria.**
- [ ] A job without `tenantId`, or for a deleted tenant, is not executed and is logged.
- [ ] Enqueuing again with the same `jobId` creates no duplicate.

---

### PB-8.3 · Change streams → domain events
`feature` · 🎓 · ~3.5 h · 🟥 Must · depends on: PB-8.2, PB-0.5

> **2-month plan:** The leader lease can be skipped (a single worker instance), but describe in the PR why it is needed and how you would build it.

**Why.** Reacting to database changes without the web app sending emails and webhooks itself.

**Study.** Change Streams: pipeline filters, `fullDocument: 'updateLookup'`, pre- and post-images (`changeStreamPreAndPostImages`), `resumeAfter` / `startAfter`, what happens when a resume token falls out of the oplog. A simple lease for electing a single leader.

**Steps.**
1. Leader: a lease in `_locks` with a TTL and renewal. Only the leader instance listens to the stream.
2. A stream over `ideas` and `comments`, filtered by operation type and changed fields (for example, only `status` changes).
3. Converting the change event into a domain event: `{ eventId, type: 'idea.status_changed', tenantId, ideaId, from, to, actorId, at }`. `eventId` is deterministic (from the resume token or the event `_id`).
4. Enqueue the jobs and **only then** save the resume token to `_streamState`.
5. Restart: continue from the saved token. What to do if the token is stale: log it and decide (describe in the PR).

**Acceptance criteria.**
- [ ] Killing the worker between events loses no events (a test or a documented manual check).
- [ ] Two running workers do not process the stream twice (only if the leader lease is implemented).
- [ ] Events carry `tenantId` from the document, not from an external source.

**Review focus.** The "enqueue → save token" order and the consequences of the reverse order, stream filters.

**Common mistakes.** Saving the token before enqueuing (events lost on a crash). Opening a separate stream per tenant.

---

### PB-8.4 · Notifications
`feature` · 🎓 · ~3 h · 🟥 Must · depends on: PB-8.3, PB-3.9

> **2-month plan:** An unsubscribe link with a signed token is optional: a flag in the membership settings is enough. Splitting the fan-out into sub-jobs is required.

**Why.** US-11.1, US-11.2, BR-28. Fan-out to thousands of recipients, and idempotency.

**Study.** Batch processing through a cursor, splitting fan-out into sub-jobs. A unique index as an idempotency mechanism.

**Steps.**
1. The `notifications` collection (migration, indexes, 90-day TTL).
2. An `idea.status_changed` handler: recipients are the author and the voters, except the actor, respecting `notificationPrefs` in the membership. For an idea with 5,000 votes — sub-jobs of 500 recipients each.
3. In-app notifications: an insert with a unique `{ tenantId, userId, eventId }`; a retried job creates no duplicates.
4. An email via Mailpit's SMTP with a link to the tenant subdomain and an unsubscribe link (signed token).
5. A bell in the tenant site header: unread count, list, "mark all as read".

**Acceptance criteria.**
- [ ] Re-running a job duplicates neither notifications nor emails (describe how you ensured this for emails).
- [ ] Unsubscribing from tenant A does not affect tenant B.
- [ ] Test: an event of tenant A creates no notifications for users without a membership in A.

---

### PB-8.5 · Webhooks
`feature` · 🎓 · ~3.5 h · 🟧 Should · depends on: PB-8.3

**Why.** US-12.1, BR-29. Signatures, retries, SSRF protection.

**Study.** HMAC-SHA256, constant-time signature comparison (`timingSafeEqual`), replay protection (a timestamp in the signature). SSRF: why string checks on the URL are not enough and the DNS resolution result must be checked. AES-256-GCM for storing the secret.

**Steps.**
1. Collections `webhooks` and `webhookDeliveries`. Admin UI: URL, events, secret (shown once), enable/disable, delivery log.
2. A delivery job: POST JSON with headers carrying `eventId`, a timestamp and the signature `HMAC(secret, timestamp + '.' + body)`, a 10-second timeout.
3. Retries with exponential delay, a log entry for every attempt, automatic disabling after 20 consecutive failures (BR-29) and a notification to the owner.
4. SSRF: block `localhost`, private ranges and link-local (including `169.254.169.254`); check after DNS resolution; disallow redirects.
5. A receiver script `pnpm webhook:receiver` that verifies the signature.

**Acceptance criteria.**
- [ ] The receiver verifies the signature; modifying the body breaks verification.
- [ ] A webhook to `http://127.0.0.1:...` or to a name resolving to a private address is rejected.
- [ ] The secret is encrypted in the database.

**Review focus.** Cryptography, SSRF, delivery idempotency.

---

### PB-8.6 · Counter reconciliation
`feature` · 🎓 · ~1.5 h · 🟧 Should · depends on: PB-8.2, PB-5.1

**Why.** BR-21. A safety net for denormalization (ADR-006): even with transactions, counters can drift (manual edits, bugs, failures).

**Study.** An aggregation with `$group` by `ideaId`, comparison with `votesCount`, `bulkWrite` for fixes.

**Steps.**
1. A `maintenance.reconcile-counters` job: one tenant at a time, ideas in batches.
2. It finds `votesCount` and `commentsCount` drift, fixes it, and logs the count and examples.
3. Test: corrupt the counters by hand → the job restores them.

**Acceptance criteria.**
- [ ] The reconciliation does not hold all of a tenant's ideas in memory.
- [ ] The module lives in `maintenance/` and is marked as cross-tenant (T12).

---

### PB-8.7 · Scheduling background jobs
`setup` · 🤝 · ~1 h · 🟨 Could · depends on: PB-8.6, PB-7.3, PB-7.4

**Why.** Nightly recalculations without an external cron.

**Study.** BullMQ Job Schedulers (`upsertJobScheduler`), and why schedules must be created idempotently.

**Steps.**
1. Schedules: counter reconciliation, yesterday's `dailyStats`, `trendingScore` every hour.
2. Fan-out by tenant: one "dispatcher" job enqueues one job per tenant.
3. Restarting the worker does not duplicate schedules.

**Acceptance criteria.**
- [ ] Schedules are visible in the queue and are not duplicated after a restart.

---

### PB-8.8 · Realtime updates
`feature` · 🎓 · ~3 h · ⬛ Out of plan · depends on: PB-8.3

> ⬛ **Outside the 2-month plan.** Pick it up after the plan.

**Why.** US-11.3. Server-Sent Events and fan-out via Redis pub/sub.

**Study.** SSE (`text/event-stream`, `EventSource`, reconnection), Redis pub/sub. Why not to open a change stream per browser connection.

**Steps.**
1. The worker publishes events to the channels `t:{tenantId}:idea:{ideaId}` and `t:{tenantId}:board:{boardId}`.
2. A Route Handler `api/stream`: tenant via `getRequestTenant()`, private board permissions, a subscription to channels of **its own tenant only**, a heartbeat, closing the subscription when the client disconnects.
3. Client: updating the vote count and new comments without a reload.

**Acceptance criteria.**
- [ ] A vote in one tab shows up in another.
- [ ] Closing the tab releases the subscription (no subscriber leak in Redis).
- [ ] A client cannot subscribe to another tenant's channel by tampering with parameters.

---

### PB-8.9 · Worker tests
`test` · 🤝 · ~2 h · 🟥 Must · depends on: PB-8.3–PB-8.6

> **2-month plan:** Instead of a CI step, these are part of `pnpm test:isolation`.

**Why.** Asynchronous code breaks the most quietly: errors show up late and far from where they happened. Tests pin down the worker's behavior and its isolation.

**Steps.**
1. Integration tests: a change in the database → a job in the queue with the correct payload.
2. Handlers: idempotency (running twice), retries, permanent errors.
3. Isolation: events of tenant A cause no actions in tenant B.

**Acceptance criteria.**
- [ ] Tests are stable (10 runs in a row).
- [ ] Worker isolation tests are part of `pnpm test:isolation`.
