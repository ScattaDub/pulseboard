# Phase 6. Custom fields and search

**Phase goal:** two things MongoDB is especially good at: a flexible schema (every tenant has its own fields) and built-in search. Both need extra attention to isolation (T13).

**Phase outcome:** an admin configures idea fields and filters by them; users search ideas and see similar ones when creating a new idea.

---

### PB-6.1 · Custom field builder
`feature` · 🤝 · ~2 h · 🟧 Should · depends on: PB-3.11

> **2-month plan:** Claude does the builder UI markup. You handle the operations on the `customFields` array and race-free limits.

**Why.** US-8.1, BR-24, BR-25.

**Study.** Updating array elements: the positional `$` operator, `arrayFilters`. An atomic uniqueness check for a key in an array via a condition in the filter.

**Steps.**
1. Field types: `text`, `number`, `select`, `multiselect`, `boolean`, `date`. A Zod schema for a field definition.
2. Operations on `tenants.customFields`: add (no more than 10, unique key — via the filter condition `{ 'customFields.key': { $ne: key } }`, not a check beforehand), change the label and options, archive.
3. The key is immutable (BR-24). Changing `select` options: what happens to ideas whose value comes from a removed option? Decide and write it in the PR.
4. The builder UI in the admin area.
5. Invalidate the `t:{tenantId}:tenant` tag.

**Acceptance criteria.**
- [ ] Two parallel additions of a field with the same key create one field.
- [ ] An eleventh field is rejected.
- [ ] An archived field is hidden, but its data remains.

**Review focus.** Atomicity of array operations, race-free limits.

---

### PB-6.2 · Field values and dynamic validation
`feature` · 🎓 · ~2.5 h · 🟧 Should · depends on: PB-6.1, PB-4.2

**Why.** US-8.2. The validation schema depends on the tenant and is built at runtime. Values are stored using the attribute pattern (ADR-007).

**Study.** The Attribute pattern. Zod: building a schema from a description (`z.object` from entries, `z.coerce`, `z.enum` from an array).

**Steps.**
1. `buildCustomFieldsSchema(fields)` in `packages/shared`: builds a Zod schema from the tenant's definitions. Unit tests for every type.
2. Conversion "form object ↔ `customAttrs: [{ k, v }]`", preserving value types (a number stays a number, a date becomes a `Date`).
3. Fields in the idea create and edit forms (rendered from the definitions), server-side validation with the same schema.
4. Showing the values on the idea page (to the team; decide what users see).

**Acceptance criteria.**
- [ ] A value for an unknown key or of the wrong type is rejected on the server.
- [ ] Numbers are stored as numbers in the database (check in Compass), so that ranges work.

**Review focus.** The server does not trust client validation; types in the database.

---

### PB-6.3 · Filtering by custom fields
`feature` · 🎓 · ~2.5 h · 🟧 Should · depends on: PB-6.2, PB-4.3

**Why.** The main payoff of the attribute pattern: one index for all fields of all tenants.

**Study.** `$elemMatch`, multikey indexes, how `{ tenantId, 'customAttrs.k', 'customAttrs.v' }` is used with `$elemMatch`, index bounds (`indexBounds` in `explain`).

**Steps.**
1. `searchParams` → filters: equality, "one of" for `select`, ranges for `number` and `date`. Values are validated against the field definition.
2. Several filters at once (`$and` of several `$elemMatch`).
3. `explain`: which index is chosen with one filter and with two, how many documents are examined. Write down the conclusions.
4. Think it through and describe in the PR: why sorting by a custom field through this index is inefficient, and how you would do it if it were needed.

**Acceptance criteria.**
- [ ] A filter on one field uses the `ideas_custom_attrs` index with tight bounds.
- [ ] Keys and values in filters come only from the tenant's definitions (filtering by an arbitrary document field is impossible).

**Common mistakes.** `{ 'customAttrs.k': 'priority', 'customAttrs.v': 'high' }` without `$elemMatch`, which matches an idea where `priority` is `low` and `high` is the value of another field.

---

### PB-6.4 · Text search with a text index
`feature` · 🎓 · ~2 h · ⬛ Out of plan · depends on: PB-4.3

> ⬛ **Outside the 2-month plan.** Merged into PB-6.5 as a short comparison with `$text` (about 30 minutes).

**Why.** US-9.1, first version. Understand the capabilities and limits of the built-in text index.

**Study.** Text Indexes: one per collection, compound with a prefix (the prefix can only be filtered by equality), `$text`, `$meta: 'textScore'`, languages and stemming (`default_language`, the `language` field).

**Steps.**
1. An `ideas_text` index with weights (the title matters more than the description).
2. `ideas.searchText(query, boardId?)` with `tenantId` in the filter, sorted by relevance.
3. Search on the tenant site.
4. Describe the limitations you ran into (partial words, typos, mixed languages). This is the motivation for PB-6.5.

**Acceptance criteria.**
- [ ] Search returns no ideas from other tenants (test).
- [ ] `explain` shows a `TEXT` stage with the `tenantId` prefix.

---

### PB-6.5 · Atlas Search
`feature` · 🎓 · ~3 h · 🟧 Should · depends on: PB-4.3, PB-1.4

> **2-month plan:** Highlighting (`highlight`) is optional. Includes a short comparison with the text index from PB-6.4.

**Why.** Full-featured search: typos, autocomplete, relevance. It works locally thanks to the `mongodb-atlas-local` image.

**Study.** MongoDB Search (Atlas Search): index definitions (`mappings`, static fields, the `string`, `autocomplete`, `token`, `objectId` types), the `$search` stage, the `compound` operator (`must`, `should`, `filter`), `text` with `fuzzy`, `autocomplete`, `equals`. The index is updated asynchronously. Management via the driver: `createSearchIndex`, `listSearchIndexes`.

**Steps.**
1. A migration that creates the `ideas_search` search index: `title` and `description` for text, `title` for autocomplete, `tenantId` as `objectId`, `boardId`, `status`, `deletedAt` for filters. Wait for the index to become ready.
2. A repository helper that **always** adds `filter: [{ equals: { path: 'tenantId', value: tenantId } }]` to `compound` (T13). It throws when called without a tenant.
3. Typo-tolerant search with highlighting (`highlight`).
4. A search isolation test. Account for the index being asynchronous: in the test, wait until the documents become searchable.
5. Compare quality and speed with PB-6.4 and write down the conclusions.

**Acceptance criteria.**
- [ ] Search finds an idea for a query with a typo.
- [ ] Running `$search` without a tenant filter is impossible through the repository's public methods.
- [ ] The search isolation test is stable.

**Review focus.** The tenant filter sits in `filter` (not in `must`, where it would affect relevance), the index migration, waiting for readiness.

---

### PB-6.6 · "Similar ideas" while creating
`feature` · 🎓 · ~2 h · 🟨 Could · depends on: PB-6.5

**Why.** US-9.2. Also a lesson: reads from a Client Component go through a Route Handler, not a Server Action.

**Study.** Route Handlers (`GET`, `NextRequest`, `searchParams`), `AbortController` on the client, debouncing. Why Server Actions are not suitable for frequent reads.

**Steps.**
1. `app/api/search/route.ts` (on the tenant subdomain): tenant via `getRequestTenant()`, board privacy respected by the user's role, a query length limit.
2. Autocomplete on the title, top 5 within the board.
3. In the idea form: a 300 ms debounce, cancelling the previous request, a list of similar ideas with links and a vote button.
4. A simple rate limit placeholder or a note for PB-9.3.

**Acceptance criteria.**
- [ ] Typing does not cause response races (an old response never overwrites a newer one).
- [ ] A guest does not get ideas from private boards through this endpoint.
