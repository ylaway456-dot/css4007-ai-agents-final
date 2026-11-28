# Semester Week 14 Progress Report

## Completed Work

This week, I focused on multi-step workflows, adaptive decision-making, and error recovery in my Timfy AI project.

I tested whether the agent could change its recommendation after receiving new student results. I also simulated a tool failure to check whether the agent could recover and complete the original request.

I selected a research paper about tool-calling reliability for my A-level presentation.

## Important Commits

- Updated `reports/paper-selection.md` with my selected research paper.
- Documented Week 14 experiments in `reports/week-14.md`.

The agent experiments were performed in Google Colab. I did not modify the production agent during the simulated failure test.

## Current Functionality

### Experiment 1: Adaptive Recommendations

I simulated a new mathematics test where the student's score increased from 1/8 to 6/8.

The agent called `get_student_progress`, identified improvements in quadratic equations, logarithms, and functions, and selected powers as the remaining weak topic.

It then called `search_question_bank` and returned two practice questions.

The workflow finished with `Verified completion: true`.

### Experiment 2: Error Recovery and Replanning

I simulated a temporary failure of `search_question_bank`.

The first tool call failed. The agent received the error message and independently called the same tool again.

The second call succeeded, and the agent returned two logarithm questions.

The workflow finished with `Verified completion: true`.

## Problems Encountered

I needed to test error recovery without breaking the existing agent or changing the student's real test results.

Another challenge was checking whether the agent would actually continue after a tool failure instead of immediately stopping.

## Solutions

For the adaptive workflow, I used a temporary JSON snapshot containing simulated student results.

For error recovery, I created a temporary copy of the agent and introduced a one-time tool failure.

The agent successfully recovered by repeating the failed tool call. The temporary test file was deleted automatically.

The original agent and Firebase data were not modified.

## What I Learned

I learned how an AI agent can make conditional decisions based on tool results.

I also learned the difference between retrying a tool automatically and having the LLM decide to call the tool again.

Execution traces helped me verify the sequence of actions, errors, and successful results.

## Next Week

In Week 15, I plan to focus on end-to-end safety testing, including invalid tool arguments, unauthorized tool requests, and prompt injection.

I will also prepare my research paper presentation and explain how its findings relate to Timfy AI.
