# Semester Week 17 Progress Report

Prepared early on 19 December 2026. This report records work completed by that date, not events during the future reporting week.

## Completed Work

A local final submission candidate was checked with Node.js 22.16.0. The research suite passed 71 tests, the expanded web suite passed 298 tests, and the synthetic component evaluation passed 30 scenarios. ChatGPT assisted with the final review and documentation.

## Important Commits

The last confirmed successful repository workflow shown on 19 December was for `b205399`. The later local repair is not yet a confirmed remote commit. Evidence: [final report](final-report.md), [local regression summary](../evaluation/final-regression.md).

## Current Functionality

The research agent supports bounded tool selection, diagnostic analysis, practice retrieval and output verification. The web application supports student analysis, homework previews, calendar availability and parent report drafts. The WhatsApp module creates a click-to-chat draft rather than sending messages automatically.

## Problems Encountered

The downloaded repository was missing two imported modules and the Wrangler configuration. The existing repository workflow did not exercise the full web suite.

## Solutions

The local candidate restores the modules, removes the private pairing hash from the public configuration, and adds web regression and synthetic checks to CI. The production settings are not changed by these local edits.

## What I Learned

Reproducible tests and explicit limitations are important for evaluating tool-calling agents. A passing component test is not evidence of live delivery or improved learning outcomes.

## Next Week

Before submission, upload the repair, verify the new GitHub workflow, complete the presentations and rehearse the defense. No future submission or defense outcome is claimed.
