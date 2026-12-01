import { describe, expect, it } from "vitest";

import type { BffResult } from "../../../shared/bff";
import type { DailyPlanReply } from "./daily-plan-outcome";

import { DAILY_PLAN_FAILURE_MESSAGES } from "../config/daily-plan.constants";
import { DailyPlanOutcomes } from "./daily-plan-outcome";

const failure = (code: string): BffResult<DailyPlanReply> =>
  ({ ok: false, error: { code, message: "technical text", status: 500 } }) as unknown as BffResult<DailyPlanReply>;

describe("DailyPlanOutcomes.fromResult", () => {
  it("passes a reply on", () => {
    expect(DailyPlanOutcomes.fromResult({ ok: true, data: { kind: "unavailable" } })).toEqual({ kind: "unavailable" });
  });

  it.each([
    ["NOT_FOUND", "not-found"],
    ["TOO_MANY_REQUESTS", "rate-limited"],
    ["BAD_REQUEST", "validation"],
    ["UNAVAILABLE", "failed"],
    ["INTERNAL", "failed"],
    ["SOMETHING_NEW", "failed"],
  ])("maps the code %s to %s", (code, kind) => {
    expect(DailyPlanOutcomes.fromResult(failure(code))).toEqual({ kind });
  });
});

describe("DailyPlanOutcomes.message", () => {
  it("says AI unavailable for a 503 and plain words for the rest, never a code", () => {
    expect(DailyPlanOutcomes.message("unavailable")).toMatch(/^AI unavailable/);

    for (const message of Object.values(DAILY_PLAN_FAILURE_MESSAGES)) {
      expect(message).not.toMatch(/[A-Z]+_[A-Z_]+|\b[45]\d\d\b/);
    }
  });
});
