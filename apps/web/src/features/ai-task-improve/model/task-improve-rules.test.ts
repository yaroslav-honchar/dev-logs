import { aiTaskImprovementInputSchema } from "@packages/contract";
import { describe, expect, it } from "vitest";

import { TASK_IMPROVE_REQUIREMENTS } from "../config/task-improve.constants";
import { TaskImproveRules } from "./task-improve-rules";

const TITLE = "Fix the login";
const DESCRIPTION = "The login page fails when the password has a space.";

describe("TaskImproveRules.canImprove", () => {
  it("is on when the title has 10 characters and the description 30", () => {
    expect(TaskImproveRules.canImprove("a".repeat(10), "b".repeat(30))).toBe(true);
    expect(TaskImproveRules.canImprove(TITLE, DESCRIPTION)).toBe(true);
  });

  it("is off below either minimum", () => {
    expect(TaskImproveRules.canImprove("a".repeat(9), DESCRIPTION)).toBe(false);
    expect(TaskImproveRules.canImprove(TITLE, "b".repeat(29))).toBe(false);
    expect(TaskImproveRules.canImprove("", "")).toBe(false);
  });

  it("does not count the spaces around the text", () => {
    expect(TaskImproveRules.canImprove(`   ${"a".repeat(9)}   `, DESCRIPTION)).toBe(false);
    expect(TaskImproveRules.canImprove(TITLE, `  ${"b".repeat(29)}  `)).toBe(false);
    expect(TaskImproveRules.canImprove(`  ${"a".repeat(10)}  `, `  ${"b".repeat(30)}  `)).toBe(true);
  });

  it("is off for a title over 200 characters or a description over 5000", () => {
    expect(TaskImproveRules.canImprove("a".repeat(201), DESCRIPTION)).toBe(false);
    expect(TaskImproveRules.canImprove(TITLE, "b".repeat(5001))).toBe(false);
  });
});

describe("TaskImproveRules.canImprove and the contract schema", () => {
  it("agree on the boundaries", () => {
    const cases: [string, string][] = [
      ["a".repeat(9), DESCRIPTION],
      ["a".repeat(10), "b".repeat(30)],
      ["a".repeat(200), DESCRIPTION],
      ["a".repeat(201), DESCRIPTION],
      [TITLE, "b".repeat(5000)],
      [TITLE, "b".repeat(5001)],
    ];

    for (const [title, description] of cases) {
      expect(TaskImproveRules.canImprove(title, description)).toBe(
        aiTaskImprovementInputSchema.safeParse({ title, description }).success,
      );
    }
  });
});

describe("TASK_IMPROVE_REQUIREMENTS", () => {
  it("names the minimums of both fields and no maximums", () => {
    expect(TASK_IMPROVE_REQUIREMENTS).toBe(
      "Needs a title of at least 10 characters and a description of at least 30.",
    );
  });
});
