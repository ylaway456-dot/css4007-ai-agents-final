
# Research Paper Selection — Semester Week 14 (A level)

## Title

ToolRobustBench: Stage-Wise Perturbation Evaluation and Failure Diagnosis for Tool-Calling Agents

## Authors

YiShan Zheng, Yuan Wu, Yi Chang

## Original Public Release Date

23 August 2026

## Paper Link

https://arxiv.org/abs/2608.23635

## Relevance and Technical Contribution

I selected this paper because my Timfy AI project uses LLM tool calling.

The paper introduces ToolRobustBench, a benchmark that evaluates how reliably AI agents select tools, provide arguments, and process tool results.

The researchers test agents under different types of perturbations and identify where failures happen.

This is relevant to my project because I found a tool-selection problem during Week 13. My agent initially recommended a different topic instead of following the student's specific request.

The paper helps me understand how to evaluate tool-calling reliability and diagnose errors.

## Figure, Algorithm, or Experiment to Explain

I plan to explain Figure 1, which presents the ToolRobustBench diagnostic pipeline.

The figure illustrates different stages of tool calling and shows where errors can occur.

I will also discuss the experiments across seven models and explain why successful tool calling in normal conditions does not guarantee reliability under perturbations.
