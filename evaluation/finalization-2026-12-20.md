# Local finalization regression — 20 December 2026

Assisted local archive review; Node.js 24.24.0. This does not replace the historical live traces or 19 December regression record.

| Command | Observed result |
|---|---|
| `npm test` | 76 passed, 0 failed |
| `node --test webapp/*.test.mjs webapp/test.mjs` | 298 passed, 0 failed |
| `node evaluation/synthetic-evaluation.mjs` | 30/30 scenarios passed |
| `REQUIRED_WEEK=17 npm run validate` | Report completeness passed; instructor review required |
| `python notebooks/defense.py` | Recorded trace and adaptive replay succeeded |

Total: 374 automated tests, plus 30 synthetic scenarios reported separately. Five added scripted-model CLI integration tests cover the deterministic response renderer, partial requests, and intent classification. Live calls were not made. The production website and external integrations were not modified.

Evidence: [research](final-checks/research-tests-20261220.txt), [web](final-checks/web-tests-20261220.txt), [replay](final-checks/replay-20261220.txt), [new tests](../tests/verified_response.test.mjs).
