# Final submission checklist

Latest local verification (20 December 2026): Node 24.24.0, 76 research tests and 298 web tests passed; 30 separate controlled scenarios passed. See [new evidence](evaluation/finalization-2026-12-20.md). Historical 19 December evidence remains in place.

- [x] Repair the defense notebook path and align its bundled code with the research agent.
- [x] Update setup, README, defense instructions and test counts.
- [x] Re-run offline tests, replay and Week 10–17 document validation.
- [ ] In Colab, enable stage 5 and repeat stages 6–10 with real OpenAI credentials; save the resulting observed traces.
- [ ] Review the research paper presentation and rehearse the 5–7 minute explanation.
- [ ] Prepare the project defense and test an unseen request.
- [ ] Use the existing Git clone, preserve its .git and commit only genuine reviewed changes. Include the paper presentation. Do not replace the fork with a new repository.
- [ ] Finalize the Week 17 report after actual work on 21–22 December; inspect GitHub Actions and record the actual final commit hash in the submission form.
- [ ] Check the production student login, diagnostic submission, adaptive practice and admin plan preview with a dedicated test account. External actions require authorization. Do not send real parent messages for testing.

The production deployment and its private secrets have not been changed. No redeployment is required for the research-agent-only fixes.
