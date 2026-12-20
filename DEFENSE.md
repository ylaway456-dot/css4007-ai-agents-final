# Timfy AI · Defense guide

Use Node.js 22 or later and Python 3.10 or later. Run from the extracted project root.

| Purpose | Command |
|---|---|
| Replay three saved sessions and verify the recorded plan | `python notebooks/defense.py` |
| Run all tests without credentials | `npm test` |
| Check proposal and weekly reports through Week 17 | `REQUIRED_WEEK=17 npm run validate` |
| Install the locked OpenAI SDK for live use | `npm ci --ignore-scripts` |
| Live diagnosis and coaching with recorded practice answers | `python notebooks/defense.py --live` |
| Live diagnosis and four interactive answers | `python notebooks/defense.py --live --interactive` |

For live requests, supply OPENAI_API_KEY through the environment or Colab Secrets. API charges may apply. No Firestore credentials are needed. The demo makes no database writes.

## Three-minute walkthrough

1. Show the one-step run and the normal run in the replay. Explain that a successful tool call can leave the student's goal unfinished. The five-question request was only partially satisfied.
2. Switch to the live demo. The model chooses diagnostic tools. The application calculates 5/8 from eight fixed sample answers and identifies logarithms (0/2). Show the selected actions and their results.
3. For the interactive medium scenario enter C, A, B, B. The second round stays at medium after 1/2. Its score of 0/2 moves the next recommendation to easy.
4. Explain the boundary between code and the model. Code checks IDs and answers, applies difficulty rules and removes previously used items. The coach must use select_practice_plan and chooses a missed question and two eligible exercises. The application checks the choices and displays the stored solution. The model may choose different IDs across runs.
5. Point out the limitation. A valid topic and level do not guarantee a precise subtopic match. The three simulated sessions test control flow. They cannot establish learning gains.

## Evidence and scope

The recorded plan is tied to adaptive_20261213_080554_169522.csv. Historical logs reflect the bank at recording time. The current bank contains 40 practice items. The recovery test in tests/replan.test.mjs simulates an early stop after a progress comparison. A single reminder can be issued within the step budget. Live traffic may still fail or vary.

The original long notebook is a development record. Old writefile cells can overwrite newer modules. Use a fresh runtime and the separate defense notebook. No need to run the historical notebook.

The course documents and reporting templates are retained. Week 16 and the draft Week 17 and final reports are populated; finalize Week 17 after actual work on 21–22 December, and submit the final repository hash after the last commit. The instructor assesses weekly progress. This archive does not contain Git history. Keep the existing course fork.

ChatGPT helped with code, tests, debugging, the walkthrough and the demonstration notebook.

## Colab defense order

Open [Timfy_Defense.ipynb](notebooks/Timfy_Defense.ipynb). Numbered stages 1–4 work offline. Stage 5 enables live API calls; 6–8 show tool routing, progress and partial results; 9 shows interactive adaptation; 10 takes an unseen request. Live mode starts disabled. Use the actual API key via Colab Secrets only. Offline runs are not new live evidence.

## Final defense — 10 minutes (course suggested timing)
- **0–3 minutes: working demo.** Colab stage 6 (actual tool routing) and stage 9 (adaptive practice); then show the deployed assistant's pending lesson plan and matching Google Calendar entries. Use demo data, not identifiable student records. Do not publish new real lessons without teacher approval.
- **3–5 minutes: architecture.** Explain the CLI cycle: goal → LLM → validated tool → observation → state update → replan/stop → verified response. Explain the separate web runtime: user request → AI-assisted plan → deterministic validation/free-busy → approval → database and Calendar adapter. Show why these are separate implementations.
- **5–8 minutes: unseen challenge.** Ask for a different diagnostic + practice request, or deliberately request more hard questions than the research bank contains. Inspect actual tool trace, verified outcome and bounded stop. Demonstrate one safety fixture if needed.
- **8–10 minutes: questions.** Discuss 79 research + 298 web automated tests, 30 separate scenarios, four-person pilot feedback and limitations. The screenshot-based Calendar evidence is not an independent server audit; WhatsApp drafts are manual.
- **Additional 5–7 minutes:** research paper presentation, ToolRobustBench. Explain the paper's problem, method, a figure/experiment, result and connection to the agent's own failure/recovery. Do not claim the benchmark was reproduced.

For stage 10 use a new goal that requires tools, for example: "Проанализируй пробник и подбери 2 задания по степеням, если тема нуждается в повторении." Live model behavior varies; do not pre-claim success. The saved 20 December run is linked in [the evidence summary](evaluation/final-colab-20261220.md).
