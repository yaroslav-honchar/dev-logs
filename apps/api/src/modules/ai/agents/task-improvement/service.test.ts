import { describe, expect, it, vi } from "vitest";

import type { AgentRuntime } from "../../runtime/agent.runtime";
import type { AgentRunLimitStatus } from "../../runtime/runtime.types";

import { AiUnavailableError } from "../../ai.errors";
import { TASK_IMPROVEMENT_LIMITS } from "./config";
import { TaskImprovementPrompt } from "./prompt";
import { TaskImprovementService } from "./service";

const TASK = { title: "fix login bug on the page", description: "Login fails when the password has a space, users cannot sign in" };

describe("TaskImprovementService", () => {
  // With two steps of at most 30 s inside 60 s the real runtime cannot reach a limit by the clock alone (the second
  // call is cut by its own 30 s first), so the mapping is checked against a runtime that reports the limit.
  const serviceStoppedBy = (status: AgentRunLimitStatus) => {
    const run = vi.fn().mockResolvedValue({ status, trace: { status, steps: [] } });
    return new TaskImprovementService({ run } as unknown as AgentRuntime, new TaskImprovementPrompt());
  };

  it.each(["time-limit", "step-limit"] as const)("answers AI unavailable when the run ends on the %s without a proposal", async (status) => {
    await expect(serviceStoppedBy(status).improve(TASK)).rejects.toBeInstanceOf(AiUnavailableError);
  });

  it("allows one repair: two steps, the 60 s overall limit and room for a 5000-character description", () => {
    expect(TASK_IMPROVEMENT_LIMITS).toMatchObject({ maxSteps: 2, overallTimeoutMs: 60_000 });
    expect(TASK_IMPROVEMENT_LIMITS.maxOutputTokens).toBeGreaterThanOrEqual(5300);
  });
});
