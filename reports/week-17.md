# Semester Week 17 Progress Report

Reporting window: 21–22 December 2026. Prepared on 20 December before the defense. All completed work described below took place by 20 December (Week 16); it must not be counted as activity in Week 17. The student will record actual final-week activity after it occurs.

## Completed Work

Pre-defense preparation as of 20 December: the final research and web implementations were evaluated, the updated notebook and evidence were uploaded, and the final project presentation was prepared in the Narxoz template. The research paper presentation is also ready.

Local and Colab checks recorded 79 research-agent automated tests and 298 web application tests, all passed (377 in total). Thirty controlled synthetic scenarios passed separately. Four survey respondents reported mean satisfaction of 4.75/5. These figures measure technical functionality and initial feedback, not learning gains.

The live owner-operated demonstration showed a complete diagnostic and practice workflow, a verified partial result, adaptive difficulty and a direct explanation. The deployed assistant proposed lessons and matching events appeared in the owner's Google Calendar screenshots. See [evidence](../evaluation/final-colab-20261220.md).

Actual Week 17 defense, submission and any additional changes are not yet recorded.

## Important Commits

- [d12b44c](https://github.com/ylaway456-dot/css4007-ai-agents-final/commit/d12b44c8dfa6a1fe680533ea6ab7392879704150): final tested code, expanded notebook and evidence uploaded on 20 December (Week 16). GitHub displayed a successful check.
- [Repository checks](https://github.com/ylaway456-dot/css4007-ai-agents-final/actions)
- [Final report](final-report.md)

Record any actual Week 17 commit and the submitted HEAD after the last change. No final-week commit is claimed in advance.

## Current Functionality

The read-only research agent supports four tools, multi-step diagnosis, progress comparison, adaptive practice, verified output and bounded execution. The separate web application supports student analysis, homework, educational materials, parent report drafts, lesson scheduling and Calendar integration with human approval.

## Problems Encountered

Earlier versions sometimes stopped after the first diagnostic call or claimed completion with too few retrieved questions. Other limitations are a small research question bank, a four-person survey, model variability and unverified automatic WhatsApp delivery.

## Solutions

The final implementation added bounded diagnostic recovery, state-based response rendering and explicit partial-result verification. Regression tests cover these fixes. Documentation separates synthetic tests, actual LLM calls, web tests with mocked API responses and owner-observed production events. No student personal details are included in the public evidence.

## What I Learned

I learned to separate model decisions from deterministic scoring and validation. A successful tool call is not sufficient to demonstrate task completion. Autonomous execution needs restricted permissions, explicit stopping conditions and reliable verification. Real integration observations and automated tests provide different kinds of evidence.

ChatGPT assisted with code, testing, debugging, documentation, the notebook and presentation preparation.

## Next Week

Remaining Week 17 tasks: perform the defense and instructor-selected unseen request; record what actually happened; submit the fork URL and final real commit hash. Future improvements include more subtopic questions, evaluation with more students and verified messaging integration.
