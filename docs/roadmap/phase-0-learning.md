# Phase 0. Learning: MongoDB from scratch and the App Router

**Phase goal:** build the foundation without which phase 1 would turn into copying code. There is no Pulseboard code here, only exercises, a sandbox and notes.

**Where to work:** the `learning/` folder in the repository root (it can be deleted later or kept as a log). The MongoDB exercises need MongoDB's sample datasets (`sample_mflix`, `sample_supplies`). Two options:
- **locally (recommended, everything stays on your machine):** the `mongodb/mongodb-atlas-local` container plus loading the sample data archive with `mongorestore` — MongoDB's Docker Compose docs for Atlas Local include an example;
- **a free Atlas M0 cluster** with the Load Sample Dataset button — faster, but in the cloud. Needed only for the learning phase; Pulseboard itself runs on the local database.

**How to check yourself:** save every exercise to a file, then run `/review PB-0.x`. Claude checks correctness and efficiency and asks a couple of comprehension questions.

---

### PB-0.1 · MongoDB: documents and CRUD
`learning` · 🎓 · ~3 h · 🟥 Must · depends on: —

> **2-month plan:** Exercises 2.1–2.6 and 3.1–3.4, 3.6 are required. The rest are optional.

**Why.** Everything in the project is built on MongoDB queries. The syntax has to be learned by typing, not by reading.

**Study.**
- MongoDB University: the "MongoDB for SQL Professionals" path (if available) or "Introduction to MongoDB", the CRUD units.
- MongoDB Manual: CRUD Operations, Query and Projection Operators, Update Operators.
- BSON types: `ObjectId`, `Date`, `Decimal128`; how an `ObjectId` differs from a string.

**Steps.**
1. Start a database with sample data (see "Where to work") and connect with `mongosh` and MongoDB Compass. Local connection string: `mongodb://localhost:27017/?directConnection=true`.
2. Solve the exercises on `sample_mflix.movies` and save the queries to `learning/mongo/01-crud.js`, each with a comment:
   1. Movies from 1999 in the Drama genre: only `title`, `year`, `genres`, sorted by `imdb.rating` descending, first 10.
   2. Movies whose `cast` includes Keanu Reeves.
   3. Movies with `imdb.rating > 8` and `imdb.votes > 100000`.
   4. The number of movies longer than 180 minutes (`countDocuments`).
   5. Movies whose `genres` contain both Comedy and Romance.
   6. Movies without a `metacritic` field.
   7. Movies whose `genres` contain exactly 3 items.
3. In your own `sandbox` database (collection `items`):
   1. Insert a document with a nested object and an array.
   2. Update it with `$set`, `$inc`, `$push`, `$addToSet`, `$pull`, `$unset`.
   3. Run `updateOne` with an object **without** operators. What happened? Write down your conclusion.
   4. Do an upsert.
   5. Use `findOneAndUpdate` with `returnDocument: 'after'` and explain when it is needed instead of `updateOne`.
   6. Find a document by `_id`, passing a string instead of an `ObjectId`. Write down what happened and why.

**Acceptance criteria.**
- [ ] All 13 queries are in the file, each with a comment "what it does and why this way".
- [ ] Conclusions for items 3.3 and 3.6 are written down.
- [ ] Can explain the difference between `updateOne`, `replaceOne` and `findOneAndUpdate`.

**Review focus.** Correct operators (`$all`, `$size`, `$exists`, `$elemMatch` where needed), projection, understanding full document replacement.

**Common mistakes.** A forgotten `$set`. A string instead of an `ObjectId`. Using `$and` when an object with several fields is enough.

---

### PB-0.2 · MongoDB: aggregation pipeline
`learning` · 🎓 · ~3 h · 🟥 Must · depends on: PB-0.1

> **2-month plan:** Items 1, 3, 4 and 6 are required. In item 8, one SQL query is enough.

**Why.** Aggregations replace `GROUP BY`, `JOIN` and complex reports. The project's roadmap, analytics, trends and counter reconciliation are built on them.

**Study.**
- MongoDB Manual: Aggregation Pipeline, the stages `$match`, `$project`, `$addFields`, `$group`, `$sort`, `$limit`, `$unwind`, `$lookup` (both forms), `$facet`, `$bucket`, `$count`.
- The "Aggregation Pipeline Optimization" section: why `$match` and `$sort` should come as early as possible.

**Steps.** File `learning/mongo/02-aggregation.js`:
1. Top 10 genres by number of movies.
2. Average `imdb.rating` by decade.
3. Movies with 50+ comments (the `comments` collection): title and number of comments. Do it two ways: (a) `$lookup` from movies to comments, (b) `$group` on comments, then `$lookup` to movies. Compare the timings and explain the difference.
4. `sample_supplies.sales`: revenue by `storeLocation` (sum of `price * quantity` across all `items`).
5. Top 5 products by quantity sold.
6. One query with `$facet`: number of sales by `purchaseMethod` and average customer age.
7. Distribution of movies by runtime with `$bucket` (0–60, 60–90, 90–120, 120–180, 180+).
8. Rewrite 3 queries from a PostgreSQL project you know as aggregations. Put the original SQL next to each.

**Acceptance criteria.**
- [ ] 8 pipelines with per-stage comments.
- [ ] Task 3 includes a comparison of the two approaches and a conclusion.
- [ ] Can explain when `$lookup` is appropriate and when the schema should be denormalized instead.

**Review focus.** Stage order, filtering data early, correct `$unwind` usage (what happens to empty arrays), `$lookup` with a pipeline.

**Common mistakes.** `$group` before `$match`. An `$unwind` that silently drops documents without the array. `$lookup` on fields without an index.

---

### PB-0.3 · MongoDB: indexes and explain
`learning` · 🎓 · ~2.5 h · 🟥 Must · depends on: PB-0.1

> **2-month plan:** Items 7 and 8 are optional.

**Why.** Almost all performance requirements (NFR-3, NFR-4) come down to the right indexes. Reading `explain` is a basic skill for a backend developer on MongoDB.

**Study.**
- MongoDB Manual: Indexes, Compound Indexes, the ESR guideline (Equality, Sort, Range), Multikey Indexes, Unique, Partial, TTL, Covered Queries.
- Explain Results: the stages `COLLSCAN`, `IXSCAN`, `FETCH`, `SORT`, the fields `totalKeysExamined`, `totalDocsExamined`, `nReturned`.

**Steps.** Work on a copy of the collection (`$out` the movies into `sandbox.movies`) so the sample data stays untouched. Collect the results in a table in `learning/mongo/03-indexes.md`.
1. Query: `year = 2000`, `genres = 'Drama'`, sorted by `imdb.rating` descending. `explain('executionStats')` without an index.
2. An index following ESR. Run `explain` again and compare the numbers.
3. An index with the "wrong" field order. Force it with `hint` and compare.
4. Add a range on `year` (1990–2000). What should the index look like now according to ESR? Verify.
5. Covered query: project only indexed fields, without `_id`. Achieve `totalDocsExamined: 0`.
6. A multikey index on `genres`: find the multikey indicator in `explain`.
7. Unique index: trigger an `E11000` error and note how it looks in the driver (`code`).
8. Partial index: create one and show a query that uses it and a query that cannot.

**Acceptance criteria.**
- [ ] A table: query, index, stage, `keysExamined`, `docsExamined`, `nReturned`, time.
- [ ] The ESR guideline is explained in your own words using the example from item 4.
- [ ] It is written down why the index with the wrong field order is worse.

**Review focus.** Understanding ESR, reading plan stages, the `docsExamined / nReturned` ratio as an index quality metric.

**Common mistakes.** A separate index for every field instead of a compound one. A range before the sort in a compound index. Concluding "the index is used, so all is well" without looking at `docsExamined`.

---

### PB-0.4 · MongoDB: data modeling
`learning` · 🎓 · ~2.5 h · 🟥 Must · depends on: PB-0.2, PB-0.3

> **2-month plan:** Design your own model only for `tenants`, `ideas`, `votes`, `comments`. This task also covers reading `docs/01–04` and working through questions from the former PB-0.8.

**Why.** The main shift after PostgreSQL: the schema is designed around queries, not normal forms.

**Study.**
- MongoDB Manual: Data Modeling, Embedded vs References, the 16 MB document limit.
- Schema Design Patterns: Attribute, Extended Reference, Computed, Subset, Bucket, Outlier, Schema Versioning.
- (Optional) MongoDB University: the "Data Modeling Path".

**Steps.**
1. **Before reading `docs/03-architecture.md`, section 6**, design the Pulseboard model yourself from `docs/01-product.md`: collections, fields, what is embedded, what is referenced, indexes for the main screens. File `learning/mongo/04-modeling.md`.
2. For every embed/reference decision, answer: how often is it read together with the parent, can it grow without bound, does it change independently.
3. Now read section 6 of the architecture doc and list the differences. For each: who is right and why. If you think you are, that is a reason for an ADR.

**Acceptance criteria.**
- [ ] Your own model with justifications.
- [ ] A table of differences from the architecture document, with conclusions.
- [ ] Can name 4 modeling patterns and where each is used in Pulseboard.

**Review focus.** The reasoning, not agreement with the document. Claude will push back on decisions to test how well they are justified.

**Common mistakes.** Embedding votes or comments in the idea. Normalizing everything "like in SQL" and stitching it together with `$lookup`.

---

### PB-0.5 · MongoDB: replica sets, transactions, change streams, TTL
`learning` · 🎓 · ~1.5 h · 🟥 Must · depends on: PB-0.1

> **2-month plan:** Only items 1, 2 and 4. Atomicity and TTL will be covered hands-on in PB-3.9 and PB-5.1.

**Why.** These mechanisms are needed in phases 3, 5 and 8, and all of them require a replica set. It helps to see them live before they show up in the code.

**Study.**
- MongoDB Manual: Replication (primary, secondary, oplog), Transactions (what is atomic without transactions, limitations), Read/Write Concern in general terms, Change Streams (resume token), TTL Indexes.

**Steps.** Run `docker run -p 27017:27017 mongodb/mongodb-atlas-local` locally and connect with `mongosh "mongodb://localhost:27017/?directConnection=true"`. Notes and commands go to `learning/mongo/05-replica-tx-streams.md`.
1. `rs.status()`: find the primary. Explain why a single node needs to be a replica set.
2. A transaction in `mongosh`: two inserts into different collections, `abortTransaction`, verify that nothing was written. Then the same with `commitTransaction`.
3. Single-document atomicity: two parallel `$inc` loops (two terminals). Is the final value correct?
4. Change stream: `db.items.watch()` in one terminal, inserts, updates and deletes in another. Look at the event structure and find the event `_id` (the resume token).
5. TTL: an index with `expireAfterSeconds: 60`; insert a document and time when it disappears. Why not exactly after 60 seconds?

**Acceptance criteria.**
- [ ] Notes with commands and conclusions for every item.
- [ ] Can explain why transactions and change streams do not work on a standalone `mongod` without a replica set.
- [ ] Can explain what a resume token is and why it has to be stored.

**Review focus.** Understanding when a transaction is truly needed and when single-document atomicity is enough.

**Common mistakes.** Treating transactions as free. Forgetting `directConnection=true` when connecting to a single replica set node from the host.

---

### PB-0.6 · App Router: the mental model
`learning` · 🎓 · ~3.5 h · 🟥 Must · depends on: —

> **2-month plan:** Items 2 and 7 are optional.

**Why.** The App Router is a different model from the Pages Router: code runs on the server by default, data is read directly in components, caching is explicit.

**Study.** The Next.js documentation, Getting Started section, in order: Project Structure, Layouts and Pages, Linking and Navigating, Server and Client Components, Cache Components, Fetching Data, Updating Data, Caching and Revalidating, Error Handling. Since 16.2 the same docs ship in `node_modules/next/dist/docs/` and match the installed version. The "before → after" table is in `docs/03-architecture.md`, section 5.

**Steps.** Sandbox `learning/next-sandbox` (`pnpm create next-app@latest`, TypeScript, App Router, Tailwind). Enable `cacheComponents: true` in `next.config.ts`.
1. Nested layouts: `/dashboard` with a sidebar and two nested pages. Make sure the layout does not re-render on navigation (state in a Client Component inside the layout is preserved).
2. A `(marketing)` route group with its own layout.
3. A dynamic route `/posts/[id]` with `await params`, `generateMetadata`, and `notFound()` for a non-existent id.
4. A Server Component that reads data from a "fake database" (a module with an array and an `await`ed delay).
5. A Client Component (a counter) nested in a Server Component. Pass data to it via props. Try passing a function and look at the error.
6. `loading.tsx` and a separate `<Suspense>` around a slow component: watch the streaming in the Network tab.
7. `error.tsx` for a segment: throw an error in a component and check the recovery.
8. A function with `'use cache'`, `cacheLife` and `cacheTag`. Get the data cached and invalidate it by tag from a Server Action.
9. Try reading `cookies()` inside a `'use cache'` function. Write down the error and the correct approach.

**Acceptance criteria.**
- [ ] All 9 items in the sandbox, each with a short code comment.
- [ ] A `learning/next-sandbox/NOTES.md` file: where each file runs (server, client, both) and why.
- [ ] Can answer: what ends up in the client bundle, what the RSC payload is, when a page is dynamic.

**Review focus.** The `'use client'` boundary (not too high), prop serializability, correct handling of `params`, understanding of caching.

**Common mistakes.** `'use client'` on the whole page. Trying to use hooks in a Server Component. Expecting `'use cache'` to know about the current user.

---

### PB-0.7 · React 19: forms, Server Actions, optimistic UI
`learning` · 🎓 · ~2 h · 🟥 Must · depends on: PB-0.6

> **2-month plan:** Items 1, 3 and 5 are required.

**Why.** Every mutation in Pulseboard goes through Server Actions. Voting uses `useOptimistic`.

**Study.** React docs: `useActionState`, `useFormStatus`, `useOptimistic`, `useTransition`, the `'use server'` and `'use client'` directives. Next.js docs: Updating Data (Server Functions), the Server Actions security section.

**Steps.** In the same sandbox:
1. A "create post" form on a Server Action with `useActionState`: Zod validation, field errors, pending state via `useFormStatus`.
2. Check progressive enhancement: does the form work with JavaScript disabled?
3. A "like" button with `useOptimistic`: instant increment, an artificial server error in 30% of cases, rollback.
4. A Server Action called not from a form but from an `onClick` handler via `startTransition`.
5. Find the Server Action in the Network tab: what does the request look like? Conclude why every one of them has to check permissions.

**Acceptance criteria.**
- [ ] All 5 items work.
- [ ] An answer is written down: why a Server Action is a public endpoint and what follows from that.
- [ ] An answer is written down: why data should not be read through Server Actions.

**Review focus.** Error handling, returning a result instead of throwing for expected errors, rolling back optimistic state.

**Common mistakes.** Throwing instead of returning a validation error. Optimistic state that never rolls back.

---

### PB-0.8 · Getting to know the project documents
`docs` · 🎓 · ~1.5 h · ⬛ Out of plan · depends on: PB-0.4

> ⬛ **Outside the 2-month plan.** Merged into PB-0.4.

**Why.** Before writing code, the product model and the multi-tenancy invariants need to be clear; otherwise reviews keep coming back to the same points.

**Steps.**
1. Read `docs/01-product.md`, `02-multitenancy.md`, `03-architecture.md`, `04-conventions.md`.
2. Write down questions and disagreements in `learning/questions.md` and go through them with Claude (`/explain`).
3. If you disagree with something and can justify it, write an ADR.

**Acceptance criteria.**
- [ ] Can explain invariants T1–T9 in your own words, and why each exists.
- [ ] Questions are resolved and decisions recorded.

---

### PB-0.9 · Phase 0 checkpoint quiz
`learning` · 🎓 · ~0.5 h · 🟥 Must · depends on: PB-0.1–PB-0.7

> **2-month plan:** The quiz is shortened to 6 questions.

**Why.** Confirm that the phase 0 foundation has stuck before the code starts relying on it.

**Steps.** `/quiz phase-0`. Claude asks questions on MongoDB and the App Router one at a time, grades the answers and explains mistakes.

**Acceptance criteria.**
- [ ] Score of at least 80%. If lower, review the weak topics and retake the quiz.
- [ ] The result is recorded in `docs/PROGRESS.md`.
