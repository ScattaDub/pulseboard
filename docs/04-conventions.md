# Pulseboard: code and process conventions

## 1. Git and process

**Markup:** in any task, JSX and styles may be written by Claude. Server code, queries, schemas, authorization and tests are written by the developer.

**Branches:** `pb-<phase>.<task>-<short>`, for example `pb-3.4-request-tenant`. One task — one branch — one PR into `main`.

**Commits:** Conventional Commits with a domain scope.
```
feat(ideas): cursor pagination for board list
fix(tenancy): scope findById by tenantId
test(isolation): votes repo cross-tenant cases
chore(db): add ideas_board_new index
docs(adr): 011 cross-subdomain session
```

**PRs:** described using `.github/pull_request_template.md`: task ID, acceptance criteria checklist, `explain` results for new queries, invariants checklist.

**Task cycle:**
1. `/task PB-x.y` — walk through the task with Claude before starting.
2. Study the materials listed in the task.
3. Implement on a branch. Stuck — `/hint`.
4. Self-check: `pnpm check` (typecheck, lint, test, test:isolation).
5. `/review PB-x.y` — review.
6. Fixes, another review if needed.
7. `/done PB-x.y` — acceptance, `PROGRESS.md` update, merge.

## 2. TypeScript
- `strict: true`, `noUncheckedIndexedAccess: true`, `verbatimModuleSyntax: true`.
- No `any`. If a type is truly unknown, use `unknown` and narrow it.
- Database document types (`IdeaDoc`) live in `packages/db/src/types`, DTOs (`IdeaDTO`) in `apps/web/src/features/*/dto.ts`.
- Input is described by Zod schemas in `packages/shared/src/schemas`; types are derived with `z.infer`.

## 3. Working with MongoDB
- String → `ObjectId` only at the boundary, via `parseObjectId(value)`. It returns `null` for an invalid string, and the caller responds with `notFound()`.
- Never pass a whole input object to `updateOne`. Only explicit fields via `$set`.
- Every new query comes with an `explain('executionStats')` check: the PR lists the plan (`IXSCAN`), `totalKeysExamined`, `totalDocsExamined`, `nReturned`.
- Duplicate key errors (`code === 11000`) are handled explicitly and turned into domain errors ("slug taken", "already voted").
- Long operations over many documents run in batches via `bulkWrite`, not as one unbounded `updateMany`.

## 4. Next.js
- Server Components by default. `'use client'` goes as low in the tree as possible, only on interactive leaves.
- Client Components receive data as DTO props. No `ObjectId`s and no database documents on the client.
- `params` and `searchParams` are Promises and must be awaited. Page types use `PageProps<'/...'>` and `LayoutProps<'/...'>`.
- Server Actions live in `features/*/actions.ts` and follow the chain from `03-architecture.md`, section 7.2.
- Client Components do not read data through Server Actions (they run via POST, one at a time). Use a Route Handler with GET for that.
- Tenant links are built only via `tenantUrl(slug, path)`: the function knows the root domain and port of the local stack.

## 5. Errors
- Domain errors are classes in `packages/shared/src/errors.ts`: `NotFoundError`, `ForbiddenError`, `ConflictError`, `ValidationError`, `RateLimitError`.
- `NotFoundError` and "no access to another tenant" produce the same 404 response (T11).
- Users see a clear message; stack traces and details go only to the log.

## 6. Tests
- Test files sit next to the code: `ideas.repo.ts` → `ideas.repo.test.ts`.
- Repository integration tests run against a real MongoDB, without driver mocks.
- Isolation tests: `*.isolation.test.ts`, with a shared two-tenant fixture.
- Test names describe behavior: `it('returns null for an idea of another tenant')`.

## 7. Logging
- Only through the logger; no `console.log` in commits.
- Levels: `debug` (local), `info` (business events), `warn` (expected failures), `error` (unexpected).
- No passwords, tokens, secrets or full emails in logs (mask them).

## 8. Comments and documentation
- Everything in the repository is written in English.
- A comment explains "why", not "what".
- Exceptions to tenant isolation are marked `// TENANCY-EXCEPTION Xn`.
- A significant architectural decision is recorded as an ADR in `docs/adr/`.
