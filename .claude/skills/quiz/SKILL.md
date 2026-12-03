---
name: quiz
description: Quiz on a Pulseboard phase or topic — one question at a time, grading, explanations, result recorded in PROGRESS.md
argument-hint: "<phase-N | phase-N-M | topic | final>"
disable-model-invocation: true
---

Run a quiz: $ARGUMENTS

## Preparation
- `phase-N` or `phase-N-M` — material from the tasks of those phases ("Study" sections, acceptance criteria, review focus) and the related documents.
- A topic — questions on that topic, tied to the project.
- `final` — the whole project, 15 questions.
- Otherwise 8–10 questions (6 if the task's "2-month plan" line says the quiz is shortened).

Mix question types:
- conceptual ("why is it done this way", "what happens if");
- practical ("what does this query return", "find the bug in this snippet", "which index is needed");
- design ("how would you build X in Pulseboard and which invariants are involved").

## Running the quiz
- Ask **one** question at a time and wait for the answer.
- Grade: ✅ correct / 🟡 partially / ❌ wrong. Briefly explain the right answer and why.
- No hints before the answer. If a hint is requested, give a nudge; the question then scores 🟡 at most.
- If an answer shows a serious gap, ask one follow-up question on the same topic.

## Result
- Score (✅ = 1, 🟡 = 0.5), weak topics, what to review (exact documentation sections or tasks).
- Delegate recording to **`progress-keeper`**: operation `quiz` with today's date, topic, score and weak spots.
- The quiz itself always runs in the main thread; never delegate it.
