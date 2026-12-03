# How to work with this repository

## What's inside

```
CLAUDE.md                       # instructions for Claude Code: mentor/reviewer role, invariants, rules
.claude/skills/                 # commands /task /hint /review /done /explain /quiz /tenancy-audit
.claude/agents/                 # subagents: reviewer, tenancy-auditor, query-analyst, progress-keeper, docs-researcher
.github/pull_request_template.md
docs/
├── HOW-TO-USE.md               # this file
├── 01-product.md               # product: roles, user stories, business rules, NFRs
├── 02-multitenancy.md          # multi-tenancy concept, invariants T1–T15, threats
├── 03-architecture.md          # stack, structure, data model, indexes, patterns, ADRs
├── 04-conventions.md           # code and process conventions
├── PROGRESS.md                 # tracker: current task, statuses of all 97 tasks, quizzes, log, tech debt
├── adr/0000-template.md
└── roadmap/
    ├── PLAN-2-MONTHS.md        # active plan: priorities, hours per day, weekly schedule
    ├── 00-overview.md          # phases, milestones, modes, Definition of Done
    └── phase-0 … phase-11      # tasks PB-x.y
```

## Setup

1. These files live in the repository root from the very first commit, before phase 0: Claude also reviews the exercises in `learning/`.
2. Open the folder in VS Code and start Claude Code from the repository root so it picks up `CLAUDE.md` and the commands.
3. Do not run `/init`: `CLAUDE.md` is already set up. If you do run it, check the diff so the content is not overwritten.
4. In task PB-1.2, `next dev` creates `apps/web/AGENTS.md` and `apps/web/CLAUDE.md` (Next.js 16.3+). Keep and commit them: they make Claude read the documentation of the exact Next.js version that is installed.

## Task cycle

```
/task PB-x.y      → walkthrough: essence, concepts, approach, decisions to make
   (study the materials from the "Study" section)
   (write code on branch pb-x.y-...)
/hint …           → when stuck: direction first, then concept, plan, snippet
/review PB-x.y    → strict review: criteria, invariants, quality, comprehension questions
   (fix, run /review again if needed)
/done PB-x.y      → acceptance, PROGRESS.md entry, commit and the next task
```

Also:
- `/explain <topic>` — to dig deeper into a concept;
- `/quiz phase-N` — at the end of a phase (required in PB-0.9, PB-5.7, PB-10.8);
- `/tenancy-audit` — once per phase after phase 3, and required in PB-9.5 and PB-10.8;
- `/review security`, `/review architecture` — in PB-9.5 and PB-10.8.

## Orchestrator and subagents

The main Claude session is the orchestrator: it holds the conversation, does the mentoring and delegates focused work to subagents in `.claude/agents/`, each with its own role, tools and model.

| Subagent | Model | What it does | Called from |
|---|---|---|---|
| `reviewer` | Sonnet | Reviews a task's changes against criteria, invariants and conventions | `/review PB-x.y` |
| `tenancy-auditor` | Sonnet | Read-only tenant isolation audit | `/tenancy-audit`, `/review security` |
| `query-analyst` | Haiku | Runs `explain` for new queries on the local database | `/review` when queries change |
| `progress-keeper` | Haiku | Updates `PROGRESS.md` and computes the schedule status | `/task`, `/done`, `/quiz` |
| `docs-researcher` | Haiku | Finds version-correct facts in documentation | `/task`, `/hint`, `/explain` |

Why these models: reviewing and auditing need real reasoning about races, permissions and data leaks, so they run on Sonnet; bookkeeping, running `explain` and documentation lookups are mechanical, so they run on Haiku. The orchestrator double-checks every serious finding before showing it. `/task`, `/hint`, `/explain` and `/quiz` are never delegated: they need the conversation and live interaction.

**Orchestrator model.** Choose it with `/model`. A sensible default: a stronger model for `/task` walkthroughs, `/review security` and `/review architecture`, and a cheaper one for routine sessions.

**Changing a subagent.** Edit the `model:` line in its file (`haiku`, `sonnet`, `opus` or `inherit` to use the orchestrator's model) or its `tools:` list. You can call a subagent directly too, for example: "use the query-analyst subagent to check `ideas.list`".

## Task modes

About three quarters of the 97 tasks are marked 🎓: in them Claude does not write the solution, it explains and reviews. The exception is markup: Claude may write JSX and styles in any task, because the learning goal of the project is the backend, MongoDB and the App Router, not markup. If you want to speed up a particular task, say so explicitly ("write the solution for this task, I'll study it"), and Claude will, but you will learn less.

## Practical tips

- **One task — one session.** Run `/clear` between tasks to keep the context clean. Claude gets everything it needs from `docs/` and `PROGRESS.md`.
- **Priorities.** 🟥 Must is never dropped, 🟧 Should goes first when behind, 🟨 Could only when ahead. The "2-month plan" line under a task heading says what can be skipped in it.
- **Review early, not only at the end.** In large tasks (PB-3.6, PB-5.1, PB-8.3), run `/review` after every significant step.
- **`explain` in the PR.** Record the plan of every new MongoDB query in the PR description (the template has a section for it). This is the main habit the project builds.
- **The plan is not dogma.** If the implementation diverges from the documents, that's fine. Update the document or write an ADR so that reviews rely on the current picture.
- **Time and schedule.** Record actual hours in `/done`: it compares progress with the planned week and, when behind, suggests which 🟧 Should tasks to drop. Once a week (for example, on Sunday), check the "Schedule" section of `PROGRESS.md`.
- **Local only.** The project is never deployed to production, so everything related to hosting is deliberately out of scope.

## Where to start

1. Read `docs/roadmap/PLAN-2-MONTHS.md` and `docs/roadmap/00-overview.md` (15 minutes).
2. `/task PB-0.1`.
