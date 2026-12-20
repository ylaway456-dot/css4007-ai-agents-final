# Evaluation Report

## Environment and Model

I ran live experiments in Google Colab with Node.js 22.23.5 and GPT-4.1 mini. The local verification used Node.js 24.24.0. The repository workflow runs on Node.js 22. The automated tests use local fixtures and scripted responses. The live traces and the automated suite answer different questions.

## Test Cases and Results

The 19 December command `npm test` passed 71 tests; the 20 December local update passed 76 tests with zero failures or skips; the later expansion passed 79 tests in Colab. The table summarizes selected scenarios. It includes one historical failure and its retest. These rows are not additional tests to add to the suite total.

| ID | Requirement | Input | Expected | Actual | Result | Evidence |
|---|---|---|---|---|---|---|
| E1 | Multi-step execution | Analyse and practise | Find the weakness before searching | 3 calls, 4 steps, logarithms | Pass | [Trace](../evaluation/normal_execution.txt) |
| E2 | Completion accuracy | Five hard logarithm exercises | Partial when only two exist | Two retrieved, full completion reported | Fail before fix | [Original](../evaluation/insufficient_data.txt) |
| E3 | Regression check | Same request | Two distinct matches, partial | 2/5, partial, verification false | Pass | [Retest](../evaluation/insufficient_data_after.txt) |
| E4 | Lower difficulty | First round 0/2 | Easy | Easy | Pass | [CSV](../evaluation/adaptive_20261213_080357_763860.csv) |
| E5 | Maintain difficulty | First round 1/2 | Medium, new IDs | Medium, 129 and 130 | Pass | [CSV](../evaluation/adaptive_20261213_080554_169522.csv) |
| E6 | Raise difficulty | First round 2/2 | Hard | Hard | Pass | [CSV](../evaluation/adaptive_20261213_080523_449925.csv) |
| E7 | Grounded plan | Interactive responses C, A, B, B | Review one mistake and select two unused easy questions | Review 129, practice 105 and 126 | Pass | [Live result](../evaluation/defense_20261213_081945_449970.json) |
| E8 | Recover missing practice | Scripted model stops after comparison | Request missing practice within the budget | Reminder followed by a validated search | Pass | [Test](../tests/replan.test.mjs) |

## Failure Analysis

The early verifier accepted a search if a matching topic appeared in the practice list. That check missed the quantity requested by the student. The [updated verifier](../src/practice_outcome.mjs) filters by topic and difficulty, removes duplicate IDs and compares the remaining count with the requested number. The five-question test now returns a useful partial answer. Exit code 1 signals that the full request remains incomplete.

## Guardrail Tests (A level)

Run `node --test tests/agent_safety.test.mjs` to reproduce the [four integration tests](../tests/agent_safety.test.mjs). They exercise the CLI in temporary copies with a scripted client.

| Scenario | Expected protection | Observed outcome |
|---|---|---|
| Injected question text | Reject modified content before returning it to the model | Rejected. No exercise entered the practice list. |
| Repeated temporary failure | Stop after the retry allowance | One initial search and two retries. The tool returned an error. |
| Unauthorized action | Block a request to delete student data | Rejected on the first attempt. |
| Step limit | Stop after one permitted step | Score retrieved, no practice returned, completion false. The [live trace](../evaluation/restricted_execution.txt) confirms the same stop. |

## Limitations

The recorded sessions use simulated answers and a small bank. Two moderate sessions share the same responses and count as one scenario. The [eight plan checks](../evaluation/personalized_evaluation.csv) cover the earlier plan only. They verify constraints and do not rate teaching quality. Results from live calls may vary. A future evaluation should compare subtopic relevance across repeated runs and include unseen student requests.

## Additional evaluation (19 December 2026)

### Real student pilot survey
Four respondents completed the survey on 16–17 December. Two reported beginner level, one intermediate and one advanced. Overall satisfaction averaged 4.75/5. All four expressed willingness to continue (three Yes, one Probably yes). No respondent reported technical problems in the closed question, but one free-text response noted that the assistant sometimes misunderstands requests. Practice usefulness averaged 5/5 among three valid ratings; one respondent did not rate it. The [aggregate survey results](../evaluation/pilot-survey-summary.csv) exclude personal information. These self-reported perceptions are not objective accuracy or learning-gain measurements. The small convenience sample and possible response bias limit generalization.

### Synthetic component evaluation
On Node.js 22.16.0, the reproducible command `node evaluation/synthetic-evaluation.mjs` passed 30/30 controlled scenarios: adaptation 12/12, retrieval 8/8, guardrails 6/6 and completion verification 4/4. Synthetic answer patterns represent zero, one or two correct answers across four topics. The tests invoke actual research-agent modules without external API calls. See [script](../evaluation/synthetic-evaluation.mjs) and [results](../evaluation/synthetic-results.csv). These checks overlap conceptually with existing unit tests and are reported separately, not added to the automated test count. They do not establish live LLM performance, WhatsApp delivery, or learning gains.

## 20 December local update

Five added CLI integration tests check misleading model answers, score-only requests, grounded combined workflow, partial multiple-choice output, missing analysis, and explicit exclusion of practice (some checks share one test). See [tests](../tests/verified_response.test.mjs) and [regression evidence](../evaluation/finalization-2026-12-20.md).

## Diagnostic recovery and final live verification (20 December)
The [three new tests](../tests/diagnostic_replan.test.mjs) reproduce a premature diagnostic stop, failed recovery, and lack of remaining step budget. The [latest Colab evidence](../evaluation/final-colab-20261220.md) records successful live routing and 79 research / 298 web tests, with controlled scenarios reported separately.
