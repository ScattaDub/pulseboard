# Pulseboard: product concept

> A business-analysis level document. It answers "what are we building, for whom, and by which rules".
> Technical decisions live in `03-architecture.md`, multi-tenancy in `02-multitenancy.md`.

---

## 1. Vision

**Pulseboard** is a SaaS for collecting feedback from a product's users. A company signs up and gets its own site on a subdomain (`acme.pulseboard.app`), where its users submit ideas, vote and comment. The company's team triages ideas, moves them through statuses and publishes a public roadmap.

**The problem.** Feedback is scattered across email, chats and calls. The team cannot see which requests are truly widespread, and users never know whether they were heard.

**Value:**
- for the team: a single source of truth for requests, prioritization by votes and custom attributes (for example, deal size);
- for users: transparency (statuses, roadmap, progress notifications).

Comparable products: Canny, Featurebase, Frill, UserVoice.

## 2. Project goals

Pulseboard is a learning project. Product goals serve learning goals, so every feature was chosen to practice a specific skill.

| Learning goal | Features that exercise it |
|---|---|
| Multi-tenancy on MongoDB (shared collections + `tenantId`) | Every feature; especially E2, isolation tests and the migration lab |
| Document modeling (embed/reference, patterns) | Ideas, votes, custom fields, statistics |
| Indexes, `explain`, performance | Sorted lists, filters, analytics |
| Transactions and atomicity | Company sign-up, voting, merging duplicates |
| Aggregation pipeline | Roadmap, analytics, trending ideas, counter reconciliation |
| Search (text index, Atlas Search) | Idea search, "similar ideas" |
| Change streams, queues, background jobs | Notifications, webhooks, nightly jobs |
| Next.js App Router (RSC, Server Actions, caching, streaming) | The entire web layer |
| Backend security | Authorization, API keys, rate limiting, SSRF protection for webhooks |
| Operations | Logging, tests, starting the whole stack with one command, backups, tenant data export and deletion |

## 3. Personas and roles

| Persona | Role in the system | Who they are | What they need |
|---|---|---|---|
| Oliver, startup founder | `owner` | Created the company in Pulseboard | Set up the site, invite the team, see analytics |
| Marta, product manager | `admin` | Team member | Triage ideas, change statuses, merge duplicates, configure fields |
| Ian, support | `member` | Team member | Read everything, leave internal notes, reply to users |
| Anna, a user of Acme's product | `customer` | External user | Submit an idea, vote, follow its status |
| Guest | no role (anonymous) | Not signed in | Read public boards and the roadmap |
| Platform operator | platform admin | Runs the SaaS | See the list of tenants and usage metrics (audited) |

One person (`user`) can belong to several companies with different roles. For example, Marta is an `admin` at Acme and a `customer` at Globex.

## 4. Glossary

| Term | Meaning |
|---|---|
| Tenant, company | A SaaS customer with its own data, team and subdomain |
| Slug | A tenant's short name in the URL (`acme`). Can change |
| User | A person's account, one per platform |
| Membership | A "user ↔ tenant" link with a role |
| Team | Tenant members with the roles `owner`, `admin`, `member` |
| Board | A section of ideas inside a tenant: "Ideas", "Bugs", "Integrations" |
| Idea | A user request on a board |
| Vote | One user's "I need this" mark on one idea |
| Status | A stage in an idea's lifecycle |
| Roadmap | Public view of ideas in the planned / in progress / done statuses |
| Custom field | An idea attribute defined by the tenant (priority, ARR, segment) |
| Internal comment | A comment visible to the team only |
| Merge | Combining a duplicate with the main idea, moving its votes over |
| Webhook | An HTTP notification about an event sent to the customer's system |

## 5. Epics and user stories

Format: **US-<epic>.<number>**: As a <role>, I want <action>, so that <value>. Key stories have Given/When/Then acceptance criteria. Roadmap task references are in square brackets.

### E1. Account and sign-in

- **US-1.1** As a guest, I want to sign up with email and password, so that I can vote and submit ideas. [PB-2.3, PB-2.4]
- **US-1.2** As a user, I want to sign in once and stay signed in on every Pulseboard site, so that I don't have to sign in again on each subdomain. [PB-2.7]
- **US-1.3** As a user, I want to see the companies I belong to and switch between them. [PB-3.8]
- *Optional:* sign-in with GitHub OAuth.

### E2. Companies (tenants) and team

- **US-2.1** As a user, I want to create a company with my own slug, so that I get the site `slug.pulseboard.app`. [PB-3.2]
  - Given the slug `acme` is free, When I create the company, Then the company, my `owner` membership and an "Ideas" board are created, and I am redirected to the admin area.
  - Given the slug `acme` is taken (including when someone takes it at the same moment), When I submit the form, Then I see the error "This address is already taken", and nothing is partially created.
- **US-2.2** As an owner/admin, I want to invite a colleague by email with a role, so that we can work together. [PB-3.9]
  - An invitation lives for 7 days, then disappears on its own.
  - An invitation can be accepted only when signed in with the same email.
- **US-2.3** As an owner, I want to change roles and remove members. [PB-3.10]
- **US-2.4** As an owner, I want to change the company's name, logo, color and slug. [PB-3.11, PB-4.9]
  - The old slug keeps working as a redirect to the new one.
- **US-2.5** As an owner, I want to export all company data and delete the company. [PB-10.4]

### E3. Boards

- **US-3.1** As an admin, I want to create boards and make them public or private. [PB-4.1]
- **US-3.2** As a guest, I want to read public boards without signing up. [PB-4.3]

### E4. Ideas

- **US-4.1** As a user, I want to submit an idea with a title and description. [PB-4.2]
- **US-4.2** As a user, I want to see a board's ideas sorted by "Top / New / Trending" and filtered by status. [PB-4.3, PB-7.3]
- **US-4.3** As a user, I want to open an idea page with its description, votes, status and status history. [PB-4.4]
- **US-4.4** As an author, I want to edit my idea while it is `open`. [PB-4.7]
- **US-4.5** As an admin, I want to change an idea's status, so that users can see progress. [PB-4.5]
- **US-4.6** As an admin, I want to merge a duplicate into the main idea. [PB-9.4]
  - Given the duplicate has 30 votes, 5 of them from people who already voted for the main idea, When I merge the duplicate, Then the main idea gains exactly 25 votes, and the duplicate is closed and points to the main idea.

### E5. Voting

- **US-5.1** As a user, I want to vote for an idea with one click and remove my vote. [PB-5.1, PB-5.2]
  - Given I have already voted, When I click "vote" twice quickly or from two tabs, Then my vote is counted exactly once.
  - The button responds instantly, rolls back on error and shows a message.
- **US-5.2** As a guest, when I try to vote, I want to be taken to sign-in and then back to the idea. [PB-5.2]

### E6. Comments

- **US-6.1** As a user, I want to comment on ideas. [PB-4.6]
- **US-6.2** As a team member, I want to leave internal comments that users cannot see. [PB-4.6]

### E7. Roadmap and SEO

- **US-7.1** As a guest, I want to see the company's roadmap: what is planned, in progress and done. [PB-5.3]
- **US-7.2** As a company, I want public ideas to be indexed by search engines. [PB-5.5]

### E8. Custom fields

- **US-8.1** As an admin, I want to add up to 10 custom fields to ideas (text, number, select, flag, date). [PB-6.1]
- **US-8.2** As an admin, I want to fill in these fields and filter ideas by them. [PB-6.2, PB-6.3]

### E9. Search

- **US-9.1** As a user, I want to search ideas by text. [PB-6.4, PB-6.5]
- **US-9.2** As a user creating an idea, I want to see similar existing ideas, so that I can vote for them instead of creating a duplicate. [PB-6.6]

### E10. Analytics

- **US-10.1** As an owner/admin, I want a dashboard: ideas by status, votes per day, top ideas for a period, activity. [PB-7.1, PB-7.2]
- **US-10.2** As an admin, I want to export ideas to CSV. [PB-7.5]

### E11. Notifications

- **US-11.1** As an author or voter, I want to be notified when an idea's status changes. [PB-8.4]
- **US-11.2** As a user, I want to unsubscribe from a specific company's notifications. [PB-8.4]
- **US-11.3** As a user, I want to see vote and comment updates without reloading the page. [PB-8.8]

### E12. Integrations

- **US-12.1** As an admin, I want to set up a webhook for events (new idea, status change), so that I can integrate Pulseboard with our systems. [PB-8.5]
- **US-12.2** As a developer at the company, I want to work with ideas through a REST API using a key. [PB-9.1, PB-9.2]

### E13. Platform

- **US-13.1** As the platform operator, I want to see the list of tenants and their usage, with every access to a tenant's data logged. [PB-9.6]

## 6. Business rules

Rules are numbered; tasks and reviews refer to them.

### Tenants and slugs
- **BR-1.** Slug: 3–32 characters, `[a-z0-9-]`, does not start or end with a hyphen, no double hyphens.
- **BR-2.** Reserved slugs are unavailable: `www`, `app`, `api`, `admin`, `auth`, `mail`, `static`, `assets`, `docs`, `blog`, `status`, `help`, `support`, `platform`, `t`, `demo`, plus the names of all root routes of the app (`sign-in`, `sign-up`, `onboarding`, `me`). The list lives in one place in the code (`packages/shared`) and grows with new root routes.
- **BR-3.** A slug is globally unique. Old slugs are kept in history and redirect to the new one. Another tenant's old slug cannot be taken for 90 days.
- **BR-4.** A tenant always has at least one `owner`. The last owner cannot be demoted or removed.

### Roles
- **BR-5.** `owner` can do everything, including deleting the company and managing roles.
- **BR-6.** `admin` can do everything except deleting the company, changing the slug, and granting or revoking `owner`.
- **BR-7.** `member` reads everything, including private boards, and comments (including internally), but does not change statuses or settings.
- **BR-8.** `customer` is created automatically on the user's first action on the site (vote, idea, comment). Can submit ideas, vote and comment on public boards.
- **BR-9.** A guest reads only public boards and the roadmap.

### Boards
- **BR-10.** Up to 3 boards on the free plan, up to 20 on the (fictional) paid plan.
- **BR-11.** A board's slug is unique within the tenant.

### Ideas
- **BR-12.** Title: 5–120 characters. Description: up to 5,000 characters.
- **BR-13.** The author can edit an idea while it is `open`. An admin can always edit.
- **BR-14.** Deletion is soft: the idea is hidden, votes and comments are kept for audit.
- **BR-15.** No more than 10 new ideas per hour from one user in one tenant.

### Statuses (state machine)

```
open ──► planned ──► in_progress ──► done
  │         │             │
  └────────►┴─────────────┴──────► closed
closed ──► open        (reopen)
merged     (terminal, only via merge)
```

- **BR-16.** Allowed transitions are defined only by the diagram above. Any other transition is rejected.
- **BR-17.** Every transition is recorded in history: from, to, by whom, when.
- **BR-18.** If two people change the status at the same time, the first wins and the second gets a conflict error.

### Votes
- **BR-19.** One user: at most one vote per idea. A vote can be removed.
- **BR-20.** Ideas in `done`, `closed` or `merged` cannot be voted on.
- **BR-21.** An idea's vote counter always equals the number of votes in the database. A temporary drift is fixed by a nightly reconciliation.

### Comments
- **BR-22.** Comment: 1–2,000 characters. The author can edit their comment; an admin can delete any comment.
- **BR-23.** Internal comments are visible only to `owner`, `admin`, `member`. This is enforced in the database query, not in the UI.

### Custom fields
- **BR-24.** Up to 10 fields per tenant. A field's key is immutable after creation.
- **BR-25.** Deleting a field archives it: values stay in the data but are hidden from the UI and filters.

### Invitations
- **BR-26.** An invitation is valid for 7 days. Re-inviting the same email replaces the previous invitation.
- **BR-27.** `admin` can invite `admin` and `member`. Only an `owner` can invite an `owner`.

### Notifications and integrations
- **BR-28.** A status change notification goes to the author and all voters, except the person who changed the status.
- **BR-29.** A webhook is disabled automatically after 20 consecutive failed deliveries, and the owner is notified.
- **BR-30.** An API key is shown once at creation. Only its hash is stored.

### Data
- **BR-31.** Deleting a company: 7 days in "pending deletion" with the option to cancel, then irreversible deletion of all tenant data.
- **BR-32.** An export contains all tenant data in machine-readable form (NDJSON per collection).

## 7. Non-functional requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-1 | Security | One tenant's data is never accessible to another under any circumstances (see the invariants in `02-multitenancy.md`). This requirement outranks any feature |
| NFR-2 | Security | Every mutation checks authentication, membership and role on the server |
| NFR-3 | Performance | A board's idea list (up to 10,000 ideas per tenant): database p95 under 50 ms, page under 300 ms on the local stack |
| NFR-4 | Performance | All frequent queries use indexes (`IXSCAN`), no `COLLSCAN` |
| NFR-5 | Scale (learning) | Load seed: 50 tenants × 2,000 ideas × 20,000 votes works without degradation |
| NFR-6 | Reliability | Resubmitting any form or redelivering any job creates no duplicates (idempotency) |
| NFR-7 | Reliability | Restarting the worker loses no events (resume token) |
| NFR-8 | Accessibility | Basic accessibility: semantic markup, focus, contrast, keyboard navigation |
| NFR-9 | SEO | Public pages are server-rendered and have metadata, a sitemap and OG images |
| NFR-10 | Privacy | Tenant data export and deletion (GDPR-like scenarios) |
| NFR-11 | Observability | Every log line contains `requestId`, `tenantId`, `userId` (when present) |
| NFR-12 | Testability | The isolation test suite runs before every task is accepted (`pnpm check`) and blocks merging |
| NFR-13 | Localization | The UI is in English. Strings are organized so that i18n can be added later |

## 8. Scope

**MVP (milestone M2):** E1, E2 (without company deletion), E3, E4 (without merging), E5, E6, E7.

**v1 (milestones M3–M4):** E8–E13, tenant data export and deletion, the whole stack starts with one command.

**Bonus:** hybrid isolation (a dedicated database for an "enterprise" tenant), an embeddable widget, vector search for duplicates, custom domains, a changelog.

**Out of scope:** production deployment and cloud hosting (this is a learning project that runs locally in Docker Compose), real billing and payments, SSO/SAML, mobile apps, multilingual idea content.

> Addresses like `acme.pulseboard.app` in this document are illustrative. The local stack uses a different domain, chosen in spike PB-2.7.

## 9. How we know the project succeeded

- All tasks of phases 0–10 in the active plan are closed via `/done`.
- The isolation test suite covers every repository method.
- The `README` explains the architecture, multi-tenancy and trade-offs clearly enough to retell them in an interview without preparation.
- The author can, without help: design a collection and its indexes for a given set of queries, read an `explain` plan, write an aggregation with 5+ stages, and explain where code runs in the App Router and how caching works.
