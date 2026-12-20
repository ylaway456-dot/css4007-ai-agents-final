# Evaluation evidence

The CSV files contain scripted answers for an anonymous demo profile. The live runs used the OpenAI API. Replay the recorded evidence with `python notebooks/defense.py` from the repository root.

| Question | Evidence | Result |
|---|---|---|
| Will the agent stop at the step limit? | [Restricted](restricted_execution.txt) and [normal](normal_execution.txt) runs | The restricted run stopped after one step. The normal run finished after four. |
| Does the agent detect insufficient inventory? | [Before](insufficient_data.txt) and [after](insufficient_data_after.txt) | Two of five requested questions now count as partial completion. |
| Does difficulty follow the first-round score? | [Low](adaptive_20261213_080357_763860.csv), [moderate](adaptive_20261213_080554_169522.csv), [high](adaptive_20261213_080523_449925.csv) | All three expected transitions occurred. |
| Does the final plan match the session? | [Responses](adaptive_20261213_081943_955026.csv) and [full run](defense_20261213_081945_449970.json) | Review 129 and exercises 105 and 126 passed replay checks. |

The [eight checks](personalized_evaluation.csv) refer to the [earlier plan](adaptive_20261213_080554_169522_plan.json). They do not score educational quality. The earlier and final moderate runs have identical responses. They are repeated runs of one scenario. The original execution comparison predates the expanded question bank.

[20 December final Colab and real Calendar observations](final-colab-20261220.md): 79 research tests, 298 web tests, 30 separate controlled scenarios.
