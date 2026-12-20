# Live web evaluation — 19 December 2026

Deployment: https://timfy-ent-pilot.yla-way456.workers.dev/ (v17 displayed in the administrator interface).

| Scenario | Observed result | Status |
|---|---|---|
| Calendar access | Interface reported access confirmed | Observed |
| Availability | Three proposed slots matched the visible calendar: Dec 22 and 23 at 19:00, Dec 24 at 14:00 (UTC+5), each one hour | Observed |
| Student lookup | A request using a declined Russian name with an initial selected the intended student after the v17 fix | Observed |
| Diagnosis | One practice attempt, 25 topics for review; five displayed scores: 0/4, 0/3, 0/3, 0/3, 1/3 | Observed |
| Practice selection | Ten of ten bank questions returned with IDs and options | Observed |
| Homework planning | Ten questions and a deadline were displayed before approval | Preview observed; publication not verified |
| Parent report | Weekly preview showed one test, 11/50 points, review topics and recommendations | Preview observed |
| Bulk report approval | Pending plan and confirmation controls displayed | Preview observed; delivery not verified |
| Scheduled automation | UI displayed 15-minute checks and Sunday 20:00 reporting | Configuration displayed; unattended execution not verified |

The administrator dashboard displayed five students, 35 lessons and three active homework assignments. These are interface counts, not a measured learning outcome. Survey responses were not available during the initial screenshot review; the subsequent aggregate pilot survey (four respondents) is documented in the final report. No parent messages were sent as part of these observed tests. Student names and contact information are omitted from this evidence summary. The screenshots were supplied by the project owner; the observations do not constitute an independent server audit.

Local regression checks: Node 22.16.0; 71/71 research tests and 298/298 expanded web regression tests passed on 19 December. The 20 December local update passed 76/76 research tests and 298/298 web tests; production functionality was not independently retested. The research agent and Cloudflare application are separate runtimes. The web administrator analysis uses deterministic server-side logic; it should not be described as an LLM tool-selection trace.

## Owner-operated real Calendar follow-up — 20 December 2026
The owner supplied the pending plan and subsequent Google Calendar screenshot. Combinatorics (22 December, 19:00–20:00) and arithmetic progression (23 December, 19:00–20:00), UTC+5, appear at the proposed times. This supports real event creation, based on supplied screenshots, not an independent backend inspection. Student names and unrelated calendar details are not reproduced. The expanded notebook's Calendar tests are separate mocked integration tests. Student dashboard publication, invitations and WhatsApp delivery were not verified. See [evidence summary](../evaluation/final-colab-20261220.md).
