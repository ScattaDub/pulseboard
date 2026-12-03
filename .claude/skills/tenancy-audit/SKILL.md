---
name: tenancy-audit
description: Tenant isolation audit of the Pulseboard repository against invariants T1–T15 and exceptions X1–X5, delegated to the tenancy-auditor subagent and verified by the main agent
argument-hint: "[path]"
disable-model-invocation: true
---

Run a tenant isolation audit. Scope: $ARGUMENTS (if empty, the whole repository).

## Steps
1. Delegate the audit to the **`tenancy-auditor`** subagent with the scope. For a large repository, you may split the scope (for example, `packages/db`, `apps/web`, `apps/worker`) and run several auditors in parallel.
2. **Verify** the report: open the code at every 🔴 and 🟠 finding and confirm it; drop or downgrade what you cannot confirm. Low-confidence findings need your own check before they are shown.
3. Present:
   1. a table of confirmed findings: invariant, `file:line`, description, severity (🔴 / 🟠 / 🟡);
   2. "Clean": the checklist items with no violations;
   3. recommendations: what to add to isolation tests or lint rules so these mistakes are caught automatically.

Do not fix anything unless asked.
