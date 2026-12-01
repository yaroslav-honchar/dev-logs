import { describe, expect, it } from "vitest";

import { TaskImproveStates } from "./task-improve-state";

const PROPOSAL = { title: "<script>alert(1)</script>", description: "Goal\nline" };

describe("TaskImproveStates", () => {
  it("shows a proposal exactly as it came, as text to display", () => {
    expect(TaskImproveStates.after({ kind: "proposal", proposal: PROPOSAL })).toEqual({
      kind: "proposal",
      proposal: PROPOSAL,
    });
  });

  it("turns every failing outcome into a failure that keeps its kind", () => {
    expect(TaskImproveStates.after({ kind: "unavailable" })).toEqual({ kind: "failure", failure: "unavailable" });
    expect(TaskImproveStates.after({ kind: "rate-limited" })).toEqual({ kind: "failure", failure: "rate-limited" });
  });

  it("announces loading, a ready proposal and a failure, and nothing when idle", () => {
    expect(TaskImproveStates.announcement(TaskImproveStates.idle)).toBe("");
    expect(TaskImproveStates.announcement(TaskImproveStates.loading)).not.toBe("");
    expect(TaskImproveStates.announcement(TaskImproveStates.after({ kind: "proposal", proposal: PROPOSAL }))).toMatch(
      /proposal/i,
    );
    expect(TaskImproveStates.announcement(TaskImproveStates.after({ kind: "unavailable" }))).toMatch(/^AI unavailable/);
  });
});
