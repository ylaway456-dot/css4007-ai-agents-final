# Semester Week 13 Progress Report

## Completed Work

This week, I tested and improved tool integration in my Timfy AI agent for Grade 11 UNT mathematics preparation.

I tested three different student requests to check whether the LLM selects appropriate tools. I also improved the agent's behavior when a student requests practice on a specific topic.

## Important Commits

- Updated `src/timfy_agent.mjs` to improve tool selection for explicitly requested mathematics topics.
- Prepared documentation of the available tools, permissions, and safety limits for `README.md`.

[GitHub Commit History](https://github.com/ylaway456-dot/css4007-ai-agents-final/commits/main/)

## Current Functionality

My agent supports four tools:

- `get_test_results` — retrieves diagnostic test results.
- `analyze_mistakes` — identifies weak mathematics topics.
- `get_student_progress` — compares two test attempts.
- `search_question_bank` — finds practice questions.

I tested three scenarios:

1. **Progress analysis:** The agent compared two tests (7/8 and 1/8), selected `get_student_progress`, and then used `search_question_bank` to find quadratic equation exercises.
2. **Direct practice request:** The agent selected `search_question_bank` and returned two logarithm questions (IDs 105 and 106).
3. **Mathematics explanation:** The agent explained the discriminant without calling any tools.

All three scenarios ended with `Verified completion: true` after the correction.

## Problems Encountered

During the second test, I asked the agent for logarithm questions, but it prioritized quadratic equations based on my previous test results.

The agent did not complete my actual request, and the execution ended with `Verified completion: false`.

## Solutions

I updated the agent to give priority to a mathematics topic explicitly requested by the student.

After the correction, I repeated the test. The agent selected `search_question_bank` with `topic: "logarithms"` and returned the correct practice questions.

I also ran the existing automated test suite to check that the project still worked.

## What I Learned

I learned that successful tool execution does not always mean the student's goal has been completed.

The LLM must select tools based on the actual user request, not only on previous recommendations.

I also learned how execution traces and output verification help identify incorrect agent behavior.

## Next Week

In Week 14, I plan to improve and document the complete multi-step agent workflow, demonstrate how the agent adapts to new results, and select a recent scientific paper for the A-level presentation.
