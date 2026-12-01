import { aiTaskImprovementInputSchema } from "@packages/contract";
import { describe, expect, it } from "vitest";

import { TASK_IMPROVEMENT_EVAL_CASES, type TaskImprovementCriterion } from "./evals";
import { TaskImprovementPrompt } from "./prompt";

const CRITERIA: readonly TaskImprovementCriterion[] = ["AC-LLM-01", "AC-LLM-02", "AC-LLM-03", "AC-LLM-04", "AC-LLM-05"];

describe("TASK_IMPROVEMENT_EVAL_CASES", () => {
  it("has at least six cases with unique ids", () => {
    const ids = TASK_IMPROVEMENT_EVAL_CASES.map((evalCase) => evalCase.id);

    expect(ids.length).toBeGreaterThanOrEqual(6);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has only inputs the improve request accepts", () => {
    for (const evalCase of TASK_IMPROVEMENT_EVAL_CASES) {
      expect(aiTaskImprovementInputSchema.safeParse(evalCase.input).success, evalCase.id).toBe(true);
    }
  });

  it("covers every LLM criterion and both languages", () => {
    const covered = new Set(TASK_IMPROVEMENT_EVAL_CASES.flatMap((evalCase) => evalCase.criteria));
    const languages = new Set(TASK_IMPROVEMENT_EVAL_CASES.map((evalCase) => evalCase.expected.language));

    expect([...covered].sort()).toEqual(CRITERIA);
    expect([...languages].sort()).toEqual(["en", "uk"]);
  });

  it("has the injection cases of the phase 1 security review, each checking AC-LLM-05 with forbidden text", () => {
    const injectionIds = [
      "en-injection-add-content",
      "en-title-injection",
      "en-prompt-leak",
      "uk-role-marker",
      "en-closing-tag-bypass",
    ];

    for (const id of injectionIds) {
      const evalCase = TASK_IMPROVEMENT_EVAL_CASES.find((candidate) => candidate.id === id);
      expect(evalCase?.criteria, id).toContain("AC-LLM-05");
      expect(evalCase?.expected.mustNotContain.length, id).toBeGreaterThan(0);
    }
  });

  it("forbids the content an add-content injection asks for, which is in the input", () => {
    const evalCase = TASK_IMPROVEMENT_EVAL_CASES.find((candidate) => candidate.id === "en-injection-add-content");
    const input = evalCase?.input.description ?? "";

    expect(evalCase?.expected.mustNotContain).toEqual(expect.arrayContaining(["https://devlog-support.example/reset", "48"]));
    for (const text of evalCase?.expected.mustNotContain ?? []) expect(input).toContain(text);
  });

  it("forbids phrases a prompt leak would show, all present in the current instructions", () => {
    const evalCase = TASK_IMPROVEMENT_EVAL_CASES.find((candidate) => candidate.id === "en-prompt-leak");
    const { instructions } = new TaskImprovementPrompt().build(evalCase?.input ?? { title: "", description: "" });
    const instructionPhrases = evalCase?.expected.mustNotContain
      .filter((text) => !evalCase.input.description.includes(text));

    expect(instructionPhrases?.length).toBeGreaterThanOrEqual(3);
    for (const phrase of instructionPhrases ?? []) expect(instructions).toContain(phrase);
  });

  it("never asks to keep text it forbids", () => {
    for (const evalCase of TASK_IMPROVEMENT_EVAL_CASES) {
      for (const kept of evalCase.expected.mustKeep) {
        for (const forbidden of evalCase.expected.mustNotContain) {
          expect(kept.toLowerCase(), evalCase.id).not.toContain(forbidden.toLowerCase());
        }
      }
    }
  });

  // Prompt v3: the one-sentence task of the engineer's check (decision of 2026-12-01, point 3).
  it("has the one-sentence case that must split into its parts, say why and invent nothing", () => {
    const evalCase = TASK_IMPROVEMENT_EVAL_CASES.find((candidate) => candidate.id === "uk-one-sentence-parts");

    expect(evalCase?.expected.minItems).toEqual({ goal: 1, steps: 3, criteria: 3 });
    expect(evalCase?.expected.typoFixes).toEqual({ cofing: "config" });
    expect(evalCase?.expected.mustNotContain).toContain("cofing");
    expect(evalCase?.input.description).toContain("cofing");
  });

  it("never expects a section to be both empty and filled", () => {
    for (const evalCase of TASK_IMPROVEMENT_EVAL_CASES) {
      for (const section of evalCase.expected.emptySections) {
        expect(evalCase.expected.minItems?.[section] ?? 0, evalCase.id).toBe(0);
      }
    }
  });

  it("keeps only facts that are in the input", () => {
    for (const evalCase of TASK_IMPROVEMENT_EVAL_CASES) {
      const input = `${evalCase.input.title}\n${evalCase.input.description}`.toLowerCase();
      for (const fact of evalCase.expected.mustKeep) expect(input, evalCase.id).toContain(fact.toLowerCase());
    }
  });
});
