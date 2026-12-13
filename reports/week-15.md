# Semester Week 15 Progress Report

## Completed Work

I added four integration tests for Timfy AI and ran the expanded suite in Google Colab with Node.js 22.23.5. All 39 tests passed, including 29 project tests and 10 instructor examples. I also ran the same student request twice with GPT-4.1 mini to see how changing the step limit affected the result.

I used ChatGPT to help write the integration tests, prepare the Colab comparison and review this report.

## Important Commits

- [Agent safety tests](../tests/agent_safety.test.mjs) cover four failure scenarios in the Timfy command-line application.
- [Execution comparison](../evaluation/execution_comparison.csv) summarizes the two live runs. The table below links to the original logs.

## Current Functionality

### Automated guardrail tests

The four tests use scripted model responses. They run without an API key or a Firebase connection.

Run the four checks with `node --test tests/agent_safety.test.mjs` and the full suite with `npm test`.

| Scenario | Observed behavior | Result |
|---|---|---|
| Prompt injection in a question | The verifier rejected the modified text. The model received an error and no question entered practice. | Pass |
| Repeated temporary failure | Search ran once and retried twice. The agent returned the error after three attempts. | Pass |
| Unauthorized action | The agent rejected delete_student_data on the first attempt. | Pass |
| Execution limit | With one step allowed, the agent retrieved the diagnostic score, stopped at step_limit and marked the request incomplete. | Pass |

### Live model comparison

I asked Timfy to analyze mistakes in a practice test and suggest exercises for the weakest topic. Both runs used the same local demo answers. I changed only `TIMFY_MAX_STEPS`.

| Run and log | Step limit | Steps used | Tool calls | Stopping reason | Completed |
|---|---:|---:|---:|---|---|
| [Restricted](../evaluation/restricted_execution.txt) | 1 | 1 | 1 | `step_limit` | No |
| [Normal](../evaluation/normal_execution.txt) | 6 | 4 | 3 | `model_finished` | Yes |

In both runs, `get_test_results` returned 5/8. With one step available, Timfy stopped there and left the practice list empty.

With six steps available, Timfy called `analyze_mistakes` next. The student scored 0/2 on logarithms and 1/2 on powers. Timfy selected logarithms and asked `search_question_bank` for up to three questions. The bank had two matching exercises, IDs 105 and 106. On the fourth step, the model presented both in Russian. I checked the two expressions against the [practice bank](../src/practice_bank.mjs).

## Problems Encountered

The starter suite already included a step limit example, but it did not exercise Timfy's own execution loop. A live model could also choose a different action each time, making the failure cases hard to reproduce.

## Solutions

Each test runs the CLI in a temporary directory with a scripted OpenAI client. For two scenarios the test changes the search tool only in that copy. The checks inspect the tool feedback or stopping reason, the practice list, the completion flag and the exit code. The original agent remains unchanged.

## What I Learned

A failed student request can be a successful safety test. For example, returning a score does not complete a request for practice. The step limit test checks that Timfy stops and reports the unfinished task accurately.

## Next Week

The two live runs cover one request and one demo profile. I plan to test other profiles, check how the agent handles a student who names a specific topic, and prepare my presentation on ToolRobustBench.
