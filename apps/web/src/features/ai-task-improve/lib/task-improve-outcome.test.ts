import { describe, expect, it } from "vitest";

import { createBffFailure } from "../../../shared/bff";
import { TaskImproveOutcomes } from "./task-improve-outcome";

const PROPOSAL = { title: "Fix the login form", description: "Goal\nx" };

describe("TaskImproveOutcomes.fromResult", () => {
  it("passes an API reply through", () => {
    for (const reply of [
      { kind: "proposal", proposal: PROPOSAL },
      { kind: "unavailable" },
      { kind: "invalid-output" },
      { kind: "failed" },
    ] as const) {
      expect(TaskImproveOutcomes.fromResult({ ok: true, data: reply })).toEqual(reply);
    }
  });

  it("maps the rate limit and a validation error by code", () => {
    expect(TaskImproveOutcomes.fromResult({ ok: false, error: createBffFailure("TOO_MANY_REQUESTS") })).toEqual({
      kind: "rate-limited",
    });
    expect(TaskImproveOutcomes.fromResult({ ok: false, error: createBffFailure("BAD_REQUEST") })).toEqual({
      kind: "validation",
    });
  });

  it("maps every other code, also one it does not know, to the generic failure", () => {
    for (const code of ["NOT_FOUND", "UNAVAILABLE", "INTERNAL"] as const) {
      expect(TaskImproveOutcomes.fromResult({ ok: false, error: createBffFailure(code) })).toEqual({ kind: "failed" });
    }

    const unknown = { code: "SOMETHING_NEW", message: "AI_UNAVAILABLE" } as never;

    expect(TaskImproveOutcomes.fromResult({ ok: false, error: unknown })).toEqual({ kind: "failed" });
  });

  it("has plain words for every failure, with no code in them", () => {
    for (const failure of ["unavailable", "invalid-output", "rate-limited", "validation", "failed"] as const) {
      expect(TaskImproveOutcomes.message(failure)).not.toMatch(/[A-Z]+_[A-Z_]+|\d{3}/);
    }

    expect(TaskImproveOutcomes.message("unavailable")).toMatch(/^AI unavailable/);
    expect(TaskImproveOutcomes.message("rate-limited")).toBe("Too many requests. Try again in a minute.");
  });
});
