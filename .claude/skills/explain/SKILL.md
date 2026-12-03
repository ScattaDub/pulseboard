---
name: explain
description: Explain a MongoDB, App Router or multi-tenancy concept in the context of Pulseboard
argument-hint: <topic>
disable-model-invocation: true
---

Explain the topic: $ARGUMENTS

Response structure:
1. **Essence** in 2–3 sentences.
2. **How it works under the hood:** the mechanism, not just the API.
3. **Analogy** with PostgreSQL, Pages Router or NestJS, if it fits, and exactly where it stops working.
4. **Where it shows up in Pulseboard:** tasks (`PB-x.y`), files, invariants.
5. **A minimal example** that is not the solution to the current task.
6. **Pitfalls.**
7. **Two self-check questions.** Give the answers only after the developer has answered.

Rules:
- Verify Next.js facts against `apps/web/node_modules/next/dist/docs/` (if the app does not exist yet, say you are relying on general knowledge and suggest checking the docs).
- MongoDB facts come from the official documentation and the driver version in `package.json`. If something can be shown on the local database (`explain`, `mongosh`), suggest the command.
- If a fact needs checking against documentation, delegate the lookup to **`docs-researcher`** and build the explanation on its sourced answer.
- The explanation and the dialog stay in the main thread.
- If you are not sure, say so.
