import { describe, expect, it } from "vitest";

import { createTaskDecompositionOutputSchema } from "./schema";

const proposal = (title: string, description = "Do it") => ({ title, description });
const proposals = (...titles: string[]) => ({ outcome: { kind: "proposals", proposals: titles.map((title) => proposal(title)) } });

const failedPaths = (existing: string[], value: unknown) => {
  const result = createTaskDecompositionOutputSchema(existing).safeParse(value);
  return result.success ? undefined : result.error.issues.map((issue) => issue.path.join("."));
};

describe("createTaskDecompositionOutputSchema", () => {
  it("wraps the contract's outcome in an object (the provider's strict format needs an object at the root)", () => {
    const schema = createTaskDecompositionOutputSchema([]);

    expect(schema.parse({ outcome: { kind: "not-worth-splitting", reason: " One step " } })).toEqual({
      outcome: { kind: "not-worth-splitting", reason: "One step" },
    });
    expect(schema.safeParse({ kind: "not-worth-splitting", reason: "x" }).success).toBe(false);
  });

  it("accepts the three outcomes of the contract", () => {
    const schema = createTaskDecompositionOutputSchema(["Existing"]);

    expect(schema.safeParse({ outcome: { kind: "needs-detail", missingPoints: ["What is the deadline?"] } }).success).toBe(true);
    expect(schema.safeParse(proposals("Write the report", "Review the report")).success).toBe(true);
  });

  it("refuses a title that ends with a full stop or has a line break, with a path to the title (M1: repair, not a 500)", () => {
    expect(failedPaths([], proposals("Write the report.", "Review it"))).toEqual(["outcome.proposals.0.title"]);
    expect(failedPaths([], proposals("Write\nthe report", "Review it"))).toEqual(["outcome.proposals.0.title"]);
  });

  it("refuses the wrong number of proposals and keys of another kind", () => {
    expect(createTaskDecompositionOutputSchema([]).safeParse(proposals("Only one")).success).toBe(false);
    expect(createTaskDecompositionOutputSchema([]).safeParse(proposals(...Array.from({ length: 9 }, (_, i) => `Step ${i}`))).success).toBe(false);
  });

  describe("duplicate titles (AC-BE-08)", () => {
    it("refuses a title equal to an existing subtask, ignoring letter case and surrounding spaces", () => {
      expect(failedPaths(["Write the Report "], proposals("Review it", "  write THE report"))).toEqual(["outcome.proposals.1.title"]);
    });

    it("refuses a title repeated inside the list, naming the later one", () => {
      expect(failedPaths([], proposals("Write it", "Review it", "WRITE IT"))).toEqual(["outcome.proposals.2.title"]);
    });

    it("accepts titles that differ in anything but case and edge spaces", () => {
      expect(createTaskDecompositionOutputSchema(["Write the report"]).safeParse(proposals("Write the report now", "Review it")).success).toBe(true);
    });

    it("does not look at the existing titles for the other outcomes", () => {
      const outcome = { kind: "not-worth-splitting", reason: "Write the report" };

      expect(createTaskDecompositionOutputSchema(["Write the report"]).safeParse({ outcome }).success).toBe(true);
    });

    it("gives the model a fixed message that carries no title", () => {
      const result = createTaskDecompositionOutputSchema(["Secret title"]).safeParse(proposals("Secret title", "Other"));

      expect(result.success ? "" : result.error.issues[0]?.message).not.toContain("Secret title");
    });
  });
});
