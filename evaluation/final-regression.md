# Local final regression — 19 December 2026

Node.js 22.16.0. Tested a local copy of the downloaded repository after restoring the two missing modules from v17.

| Command | Result |
|---|---|
| `node --test tests/*.test.mjs` | 71 passed, 0 failed |
| `node --test webapp/*.test.mjs webapp/test.mjs` | 298 passed, 0 failed |
| `node evaluation/synthetic-evaluation.mjs` | 30 controlled scenarios passed |

The expanded web suite is not directly comparable to the earlier 38-test subset. Synthetic checks overlap conceptually with unit tests and are reported separately. No production deployment, live external delivery or new live LLM experiment was performed. The public Wrangler configuration omits the private PAIR_HASH; a new deployment requires private runtime configuration.
