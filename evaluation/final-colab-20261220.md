# Colab execution and real Calendar observation — 20 December 2026
Source: project owner's saved Colab notebook and two owner-supplied screenshots (names and unrelated calendar entries omitted). The screenshots are not published here to protect student and teacher privacy.

## Colab evidence
Node.js v22.23.5. All executed cells completed without Python cell errors.
- Stage 1: 79 research tests passed, 0 failed.
- Stage 3: all four required safety scenarios passed (included within the test suite).
- Stage 4: 30/30 controlled synthetic scenarios passed, separately reported.
- Stage 6: actual model selected get_test_results, analyze_mistakes, search_question_bank, verified completion true; score 5/8, logarithms 0/2.
- Stage 7: actual model selected get_student_progress; synthetic snapshots 5/8 to 7/8, remaining weakness powers; completed.
- Stage 8: five hard logarithm items requested; two retrieved; partial, exit 1 expected, PASS.
- Stage 9: actual model called both diagnostic tools; interactive synthetic practice scored 0/2 then 1/2, verified coach review 106 and new questions 126 and 127. Evidence filename displayed: defense_20261220_084657_264866.json; that separate JSON is not supplied, but output remains in the submitted notebook.
- Stage 10: discriminant explanation completed without a tool.
- Stage 11: controlled web test: 3 calendars, 3 lessons, 15 unique questions, no write before approval, conflict HTTP 409, repeated approval HTTP 400. Calendar API responses were mocked.
- Stages 12–14: targeted web tests passed; PDF/PPTX outputs generated. These tests overlap with the full web suite.
- Stage 15: 298 web tests passed, 0 failed.

## Deployed website observation (not the Colab mock)
The administrator requested lessons for two students in free time slots. The first screenshot shows the pending plan with explicit approval requirement, two lesson topics and dates. The owner subsequently supplied the actual Google Calendar view, showing matching entries:
| Topic | Plan (UTC+5) | Visible Calendar |
|---|---|---|
| Combinatorics | 22 Dec, 19:00–20:00 | Matches |
| Arithmetic progression | 23 Dec, 19:00–20:00 | Matches |

This is owner-supplied visual evidence consistent with successful external event creation. It does not independently establish calendar IDs, attendee invitations, student dashboard publication, absence of conflicts across hidden calendars, or delivery of messages. Do not claim automatic WhatsApp sending; the current system prepares manual drafts.

## Evidence boundary
79 + 298 = 377 automated tests; 30 separately reported controlled scenarios. Neither test counts nor a four-person pilot survey establish learning gains. The CLI demonstrates real LLM tool selection with synthetic data. The web application is a separate runtime combining AI assistance and deterministic logic. See [submitted notebook](../notebooks/Timfy_Defense.ipynb).

## Follow-up local checks (same source snapshot)
[Research logs](final-checks/final-research-20261220.txt) · [Web logs](final-checks/final-web-20261220.txt) · [Synthetic results](final-checks/final-synthetic-20261220.txt) · [Report validation](final-checks/final-validation-20261220.txt). The latest local rerun also passed 79 research and 298 web tests, and required report completeness validation.
