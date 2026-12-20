# Timfy AI · Adaptive mathematics practice for the UNT

**CSS 4007 · Artificial Intelligence · Individual project · A-level target**

Timfy helps Grade 11 students in Kazakhstan decide what to practise after a mathematics test. It scores a diagnostic, identifies weak topics, adjusts exercise difficulty and offers a worked example from the student's mistakes. Students interact in Russian.

[Defense notebook](notebooks/Timfy_Defense.ipynb) · [Walkthrough](DEFENSE.md) · [Recorded run](evaluation/defense_20261213_081945_449970.json) · [Course instructions](COURSE.md) · [Research paper presentation](presentations/ToolRobustBench.pptx)

## Try it

**Google Colab.** Download the [notebook](notebooks/Timfy_Defense.ipynb) and open it in Colab. Run numbered stages 1–4 for offline tests, replay, guardrail challenges and synthetic evaluation. For live use, grant the notebook access to the Colab secret `OPENAI_API_KEY` and enable `LIVE` in stage 5. Stages 6–8 demonstrate autonomous routing, progress comparison and partial completion. Enable `INTERACTIVE` in stage 9 to answer four practice questions; stage 10 accepts an unseen request. Stages 11–15 demonstrate the actual web application modules in isolated controlled tests, with mock Calendar responses; stage 16 is the live website demonstration guide. Live calls may incur charges. The snapshot stays fixed when repository files change.

**Local setup.** Run these commands in the repository root with Node.js 22+, npm and Python 3.10+. The first two commands work without an API key.

```bash
npm test
python notebooks/defense.py
```

For live mode, set `OPENAI_API_KEY` in your environment. Keep credentials out of the repository.

```bash
npm ci --ignore-scripts
python notebooks/defense.py --live --interactive
```

To try a single request, run `node src/timfy_agent.mjs "Подбери два сложных задания по логарифмам."` The diagnostic uses a fixed demo profile. Comparing attempts separately requires a local Firestore export specified by `TIMFY_PROGRESS_SNAPSHOT`. The defense runs without Firebase credentials.

## What happened in the live demonstration?

| Stage | Observed result |
|---|---|
| Diagnosis | The agent retrieved 5/8 and identified logarithms (0/2) as the weakest topic. |
| Practice | The student answered C, A, B, B. The first round scored 1/2, so the second stayed at medium. The second scored 0/2, moving the next set to easy. |
| Review | The coach chose question 129 among errors 128, 129 and 130. The stored explanation uses the quotient rule for logarithms. |
| Next pair | Questions 105 and 126 passed the topic, difficulty and session history checks. |

Inspect the [four responses](evaluation/adaptive_20261213_081943_955026.csv) and [model decisions](evaluation/defense_20261213_081945_449970.json). A [previous run](evaluation/adaptive_20261213_080554_169522_plan.json) used the same answers and selected a different eligible mistake. Both selections met the constraints. The more effective learning strategy remains an open question.

## How decisions are made

The [main agent](src/timfy_agent.mjs) uses GPT-4.1 mini by default with automatic tool selection. Set `OPENAI_MODEL` to override the model. The [verified response renderer](src/verified_response.mjs) presents stored scores, topic statistics and retrieved questions for recognized diagnostic/practice requests rather than trusting model-generated values. It records tool calls, arguments, outcomes, retries and stopping reasons. The [diagnostic bank](src/question_bank.mjs) has eight questions. The [practice bank](src/practice_bank.mjs) contains 40 exercises across powers, quadratic equations, logarithms and functions.

| Tool | Role |
|---|---|
| `get_test_results` | Grade the fixed diagnostic without sending answer keys to the model. |
| `analyze_mistakes` | Rank topics by accuracy and flag those below 75%. |
| `get_student_progress` | Compare the latest two valid attempts for the configured demo student. |
| `search_question_bank` | Retrieve up to five approved questions per call and exclude previously selected IDs in the run. |

The [practice module](src/adaptive_practice.mjs) starts at medium and changes the level by one step for 0/2 or 2/2. A score of 1/2 keeps the level. A separate [coach](src/practice_coach.mjs) uses the required `select_practice_plan` tool to select a review focus and two fresh questions. Code validates all three IDs and retrieves the worked solution. If a level has fewer than two unused items, the application selects the nearest level with a full pair.

![Difficulty transitions across three simulated sessions](evaluation/adaptive_learning.png)

## Reliability and evaluation

- The default agent budget is six steps. `TIMFY_MAX_STEPS` accepts 1–20. There are at most eight tool calls and twelve tool attempts. Temporary failures allow up to two retries per call within the overall budget.
- [Permissions](src/guardrails.mjs) and [output checks](src/verify_practice_output.mjs) run in code. The model cannot choose file paths, write to Firestore or change the question bank. The local demo saves a CSV and JSON under `evaluation/`.
- [Safety tests](tests/agent_safety.test.mjs) cover injected question text, repeated failure, an unauthorized action and the step limit. A [recovery test](tests/replan.test.mjs) covers an early finish after comparing attempts.
- When five hard logarithm exercises were requested, only two were available. Compare the [original trace](evaluation/insufficient_data.txt) with the [corrected trace](evaluation/insufficient_data_after.txt). A partial result intentionally returns exit code 1.
- The 19 December suite passed 71 tests. The 20 December local regression first passed 76 tests; three additional diagnostic-recovery tests increased the suite to 79, also confirmed in Colab. Automated model simulations run separately from the recorded OpenAI calls. See the [evidence guide](evaluation/README.md).

## Scope and limitations

The Colab and command-line prototype uses anonymous demo data. The level changes are deterministic rules. The examples measure routing, scoring and verification on controlled inputs. They do not establish learning gains or predict an official UNT score. Topic matching can miss a specific subskill. Quantity detection covers common request patterns and may misread unusual phrasing. No-repeat checks apply within a session.

ChatGPT assisted with implementation, exercises, automated tests, debugging, analysis and documentation. See the [proposal](reports/proposal.md), [Week 15 report](reports/week-15.md) and [research selection](reports/paper-selection.md).

## Deployed application (v17)

The separate Cloudflare implementation is in [webapp](webapp/). See [live evaluation](reports/live-web-evaluation.md) and [submission checklist](FINAL_CHECKLIST.md). Run `node --test webapp/*.test.mjs webapp/test.mjs` from the repository root for its 298 regression tests. The updated research suite has 79 tests (377 total); the 30 synthetic scenarios are reported separately. See [the latest local regression](evaluation/finalization-2026-12-20.md).

The [20 December Colab and Calendar evidence](evaluation/final-colab-20261220.md) documents the latest successful live research-agent run and matching real Calendar events shown by the owner. The public notebook preserves observed outputs and starts with LIVE disabled.
