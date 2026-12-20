# Semester Week 17 Progress Report

**Final pre-defense report — 20 December 2026**

The official Week 17 reporting window is 21–22 December 2026. This report is submitted in advance for the scheduled defense on 21 December and records the actual project status as of 20 December. The development and evaluation work described below was completed before the reporting window.

## Completed Work

Pre-defense preparation as of 20 December: the final research and web implementations were evaluated, the updated notebook and evidence were uploaded, and the final project presentation was prepared in the Narxoz template. The research paper presentation is also ready.

Local and Colab checks recorded 79 research-agent automated tests and 298 web application tests, all passed (377 in total). Thirty controlled synthetic scenarios passed separately. Four survey respondents reported mean satisfaction of 4.75/5. These figures measure technical functionality and initial feedback, not learning gains.

The live owner-operated demonstration showed a complete diagnostic and practice workflow, a verified partial result, adaptive difficulty and a direct explanation. The deployed assistant proposed lessons and matching events appeared in the owner's Google Calendar screenshots. See [evidence](../evaluation/final-colab-20261220.md).

The final report, weekly reports and submission checklist have been uploaded to the main branch. GitHub Repository checks #49 completed successfully after the documentation upload. The project is ready for the scheduled oral defense; the defense outcome has not yet occurred.

## Important Commits

- [d12b44c](https://github.com/ylaway456-dot/css4007-ai-agents-final/commit/d12b44c8dfa6a1fe680533ea6ab7392879704150): final tested code, expanded notebook and evidence uploaded on 20 December (Week 16). GitHub displayed a successful check.
- [0e5a79f](https://github.com/ylaway456-dot/css4007-ai-agents-final/commit/0e5a79f): finalized project reports and submission checklist, uploaded on 20 December; Repository checks #49 passed.
- [Repository checks](https://github.com/ylaway456-dot/css4007-ai-agents-final/actions)
- [Final report](final-report.md)

These commits document the completed pre-defense work. The final submitted revision is identified by the latest main-branch commit at the time of submission.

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

This is the final teaching week of the course. The implementation, evaluation, documentation and presentation materials are ready. The scheduled defense includes a working demonstration, an architecture explanation, an instructor-selected unseen request and a separate research paper presentation. Future improvements include expanding the question bank, collecting more student feedback and verifying automatic messaging integration.
