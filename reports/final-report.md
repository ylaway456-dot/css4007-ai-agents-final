# Final Report

**Timfy AI · Adaptive practice for UNT mathematics**  
CSS 4007 · Artificial Intelligence · Individual project

## Fork URL and Evaluated Code Revision

- [Student fork](https://github.com/ylaway456-dot/css4007-ai-agents-final)
- [Evaluated implementation](https://github.com/ylaway456-dot/css4007-ai-agents-final/commit/d12b44c8dfa6a1fe680533ea6ab7392879704150) — `d12b44c8dfa6a1fe680533ea6ab7392879704150`
- [Repository checks](https://github.com/ylaway456-dot/css4007-ai-agents-final/actions): the latest main commit displayed a successful check on 20 December 2026.

This revision contains the final tested source and notebook. If documentation is committed after this revision, the final submission hash is the new HEAD of the main branch. It must be copied from GitHub after the last actual commit and submitted with the fork URL. The hash in this report identifies the evaluated code, not a future documentation commit.

## Demonstrated Level and Functionality

I developed Timfy AI for Grade 11 students preparing for Kazakhstan's Unified National Testing (UNT). As a mathematics tutor, I wanted to create an educational assistant that helps students understand their mistakes and select suitable practice tasks.

I targeted the A level by implementing multi-step tool selection, adaptive practice, state management, output verification and safety mechanisms.

The research agent grades eight diagnostic questions, identifies weak topics and selects practice from a bank of 40 questions across powers, quadratic equations, logarithms and functions.

The project also includes a deployed web application, TimfyFlow v17:

https://timfy-ent-pilot.yla-way456.workers.dev/

The web application provides student performance analysis, adaptive question selection, homework preparation, Google Calendar integration, parent report generation and administrative task planning.

Important external actions require human approval.

The research agent and the web application are separate runtime implementations. The research agent demonstrates LLM-based tool selection, while the web application combines AI-assisted functionality with deterministic server-side operations.

The defense demonstration includes adaptive practice, multi-step tool execution and selected functionality of the deployed application.

## Setup and Execution

The [Colab notebook](../notebooks/Timfy_Defense.ipynb) includes a project snapshot. Numbered stages 1–4 run tests, replay saved evidence, test guardrails and run synthetic scenarios. For live use, grant access to the Colab secret `OPENAI_API_KEY`, enable `LIVE` in stage 5, and enable `INTERACTIVE` in stage 9. The live mode calls GPT-4.1 mini through the OpenAI Responses API.

For a local run, use Node.js 22 or later, npm and Python 3.10 or later from the repository root.

```bash
npm test
python notebooks/defense.py
```

For live use, set the API key in the environment and run the following commands.

```bash
npm ci --ignore-scripts
python notebooks/defense.py --live --interactive
```

The [walkthrough](../DEFENSE.md) describes the interactive inputs. The separate progress tool expects a Firestore export through `TIMFY_PROGRESS_SNAPSHOT`. The defense demo needs no Firebase account.

## Architecture and Decisions

I separated decisions that require language understanding from calculations that should give the same result every time. The [main agent](../src/timfy_agent.mjs) interprets the request and chooses tools. JavaScript calculates scores, ranks topics by accuracy and flags scores below 75%. The model receives the tool observations before choosing its next action.

The [practice module](../src/adaptive_practice.mjs) starts at medium. A score of 0/2 lowers the next level, 1/2 keeps it unchanged and 2/2 raises it. The [coach](../src/practice_coach.mjs) then uses a required function call to select a review focus and two eligible exercises. The application verifies the IDs and displays the stored worked solution. If a level has fewer than two unused questions, the code selects the nearest level with a full pair.

## Evaluation Results and Limitations

On 19 December, all 71 automated tests passed locally, including 61 project tests and 10 instructor examples. On 20 December, five additional response-verification tests passed, increasing the research suite to 76. Three later diagnostic-recovery tests increased the suite to 79, confirmed in Colab. I used scripted model responses to reproduce failures and separate live calls to observe model decisions. The [evaluation report](evaluation-report.md) records the inputs, expected outcomes and evidence.

The most useful failure occurred when I requested five hard logarithm exercises. The model correctly returned the only two available questions, yet the application marked the task complete. I changed the verifier to count distinct matches against the requested quantity. The same request then returned partial completion.

The three controlled practice scenarios produced the expected level changes. They test the logic on simulated answers. They do not establish that students learn faster. In the live demonstration, the recommended exercises covered basic logarithms, while the selected error concerned the quotient rule. A larger bank with more examples per subtopic would make it possible to test closer matches. Quantity detection also depends on common phrasing.

## Tool Selection Evidence (C/A)

| User goal | Observed action | Evidence |
|---|---|---|
| Analyse errors and recommend practice | The agent called `get_test_results`, then `analyze_mistakes`, then `search_question_bank`. It answered on step four. | [Recorded workflow](../evaluation/normal_execution.txt) |
| Request five hard logarithm exercises | The agent searched directly with topic logarithms, difficulty hard and limit 5. | [Search trace](../evaluation/insufficient_data_after.txt) |
| Compare attempts and find the remaining weakness | In a simulated improvement from 1/8 to 6/8, `get_student_progress` identified powers as the remaining weak topic. | [Week 14 experiment](week-14.md) |
| Explain the discriminant | The agent answered without a tool call. | [Week 13 observation](week-13.md) |

## State, Multi-step Trace, and Guardrails (A)

The agent keeps diagnostic results, analysis, progress, selected questions, call counters and a trace during execution. The [live run](../evaluation/defense_20261213_081945_449970.json) and [session CSV](../evaluation/adaptive_20261213_081943_955026.csv) show how the state changed.

1. The model requested diagnostic results and then analysed the mistakes. The demo student scored 5/8, including 0/2 on logarithms and 1/2 on powers.
2. The application selected logarithms. Answers C and A produced 1/2. The next pair stayed at medium.
3. Answers B and B produced 0/2. The application selected easy exercises and excluded the four attempted IDs.
4. The coach selected question 129 from errors 128, 129 and 130. It chose exercises 105 and 126. Both passed validation. The coach stopped with `plan_verified`.

The main agent defaults to six steps, eight tool calls and twelve attempts. A temporary failure allows two retries within that budget. One bounded reminder can recover a missing practice search. The coach allows two selection attempts. The application rejects unknown tools, malformed arguments and altered question text. It distinguishes completed, partial, failed and unverified practice outcomes.

The registered tools cannot write to Firestore or select arbitrary paths. The local demo saves evidence files automatically. The CLI does not offer external plan-saving actions. The separate web application supports administrative plans and parent reports with explicit confirmation. Calendar event creation has owner-supplied visual evidence from 20 December; external message delivery remains unverified.

## Research Paper and Presentation (A)

I selected [ToolRobustBench: Stage-Wise Perturbation Evaluation and Failure Diagnosis for Tool-Calling Agents](https://arxiv.org/abs/2608.23635) by YiShan Zheng, Yuan Wu and Yi Chang, first released on 23 August 2026. The paper separates failures at different stages of tool use. My five-question experiment illustrates why this distinction matters. The tool choice and retrieval were correct, but the final completion check was wrong.

The [research paper presentation](../presentations/ToolRobustBench.pptx) explains how the authors isolate failure stages and compares this approach with my own small set of tests. I did not reproduce their benchmark.

## AI Assistance Disclosure

I used ChatGPT to help develop JavaScript and Python modules, draft practice questions, design tests, debug completion checks, prepare visualizations and edit the documentation. I ran the experiments in Colab, entered the simulated answers and reviewed the resulting traces. ChatGPT also helped replay the saved sessions, check the submitted files against the repository, and prepare the final project presentation and defense notes.

## Deployed Web Application Evaluation

The Cloudflare Workers application v17 was evaluated on 19 December 2026.

The live functional evaluation demonstrated:

- Successful student identification.
- Analysis of student performance.
- Identification of weak mathematical topics.
- Retrieval of ten questions from the question bank.
- Preparation of adaptive homework.
- Human approval before homework publication.
- Google Calendar access and available time slot identification.
- Weekly parent report generation.

The expanded web application regression suite passed 298 out of 298 automated tests during local testing.

Four students also participated in a pilot survey. The average satisfaction score was 4.75 out of 5.

The web application provides practical educational functionality, while the separate research agent demonstrates controlled LLM-based tool selection.

Automatic WhatsApp delivery, unattended execution and actual homework publication remain unverified.

Detailed evidence is available in [live-web-evaluation.md](live-web-evaluation.md).

## Additional evaluation (19 December 2026)

### Real student pilot survey
Four respondents completed the survey on 16–17 December. Two reported beginner level, one intermediate and one advanced. Overall satisfaction averaged 4.75/5. All four expressed willingness to continue (three Yes, one Probably yes). No respondent reported technical problems in the closed question, but one free-text response noted that the assistant sometimes misunderstands requests. Practice usefulness averaged 5/5 among three valid ratings; one respondent did not rate it. The [aggregate survey results](../evaluation/pilot-survey-summary.csv) exclude personal information. These self-reported perceptions are not objective accuracy or learning-gain measurements. The small convenience sample and possible response bias limit generalization.

### Synthetic component evaluation
On Node.js 22.16.0, the reproducible command `node evaluation/synthetic-evaluation.mjs` passed 30/30 controlled scenarios: adaptation 12/12, retrieval 8/8, guardrails 6/6 and completion verification 4/4. Synthetic answer patterns represent zero, one or two correct answers across four topics. The tests invoke actual research-agent modules without external API calls. See [script](../evaluation/synthetic-evaluation.mjs) and [results](../evaluation/synthetic-results.csv). These checks overlap conceptually with existing unit tests and are reported separately, not added to the automated test count. They do not establish live LLM performance, WhatsApp delivery, or learning gains.

## Final Regression and Evaluation Summary

The 19 December baseline used Node.js 22.16.0. A local archive was updated and independently retested on 20 December using Node.js 24.24.0.

| Evaluation Method | Result |
|---|---:|
| Research agent automated tests | 79/79 |
| Web application automated tests | 298/298 |
| Total automated tests | 377/377 |
| Synthetic component evaluation | 30/30 |
| Real student survey participants | 4 |
| Average student satisfaction | 4.75/5 |
| Willingness to continue | 100% |

The synthetic scenarios are reported separately because they overlap conceptually with existing automated tests.

All automated tests passed locally. The deployed application was also evaluated through selected live functional scenarios.

The results demonstrate technical functionality and positive initial user feedback. However, the small survey sample does not establish statistically significant learning improvements.

Automatic external message delivery and unattended execution require further verification.

Detailed regression evidence is available in [final-regression.md](../evaluation/final-regression.md).

## Finalization update (20 December 2026)

ChatGPT assisted with a local review and implemented a deterministic response renderer for recognized diagnostic and practice requests. It now uses validated state, exact stored question text and options rather than trusting model-generated factual claims; test fixtures deliberately supply inaccurate model answers. Five new integration tests passed. This improves the recognized workflows but does not establish general semantic accuracy for arbitrary requests. The web code and deployment were not modified. See [updated local evidence](../evaluation/finalization-2026-12-20.md). No new live OpenAI experiment or external delivery was performed during that initial local update. Later the same day, the owner ran the expanded Colab notebook and supplied screenshots showing matching real Calendar entries. The final tested implementation was uploaded in commit `d12b44c8dfa6a1fe680533ea6ab7392879704150`; the final submission hash is the HEAD after any subsequent documentation-only changes.

### Latest owner-operated defense run (20 December)

See [Colab and Calendar evidence](../evaluation/final-colab-20261220.md). The notebook preserves live traces, including a successful diagnostic, synthetic progress comparison, partial retrieval, interactive practice and a direct explanation. The separate web tests passed 298/298 and created sample educational materials. Two proposed lesson events matched the owner’s real Calendar screenshot. This does not establish invitation delivery or validate all production accounts and configurations. The final public notebook defaults to offline mode for reproducibility.


## A-level Acceptance Evidence

| Required capability | Implementation and evidence |
|---|---|
| Real LLM, prompts, validated user input and outputs | GPT-4.1 mini, [model adapter](../src/model-client.mjs), [agent](../src/timfy_agent.mjs), [response verifier](../src/verified_response.mjs) |
| At least three meaningful tools with model-driven selection | Four registered research tools; [live trace](../evaluation/normal_execution.txt) |
| Multi-step execution and decisions using observations | Diagnostic, error analysis and practice retrieval; [latest run](../evaluation/final-colab-20261220.md) |
| Explicit execution state and trace | Stored results, analysis, progress, selected question IDs, counters and stop reason in the agent; [recorded session](../evaluation/defense_20261213_081945_449970.json) |
| Planning, replanning and adaptation | [Recovery tests](../tests/replan.test.mjs), [diagnostic recovery](../tests/diagnostic_replan.test.mjs), [adaptive practice](../src/adaptive_practice.mjs) |
| Error handling and safe stopping | Retry limit, step/call/attempt budgets and verified completion status; [safety tests](../tests/agent_safety.test.mjs) |
| Permission boundaries and human approval where applicable | Research tools read only; consequential web actions require teacher confirmation and validation; [web approval tests](../webapp/approval.test.mjs) |
| At least twelve test cases and four required guardrail scenarios | 79 research tests and 298 web tests passed; [evaluation report](evaluation-report.md) |
| Complete autonomous workflow and working demonstration | [Defense notebook](../notebooks/Timfy_Defense.ipynb), [live evidence](../evaluation/final-colab-20261220.md), and [walkthrough](../DEFENSE.md) |
| Recent scientific paper link and presentation | [Selection](paper-selection.md), [presentation](../presentations/ToolRobustBench.pptx) |
| AI assistance disclosure | Section above |

The A-level assessment remains the instructor's decision. The final oral defense and the instructor-selected unseen request are not claimed as completed before they occur.
