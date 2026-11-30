import type { AiRunStatus, AiTrace, AiTraceStep } from "@packages/contract";
import type { z } from "zod";

import type { LlmInputItem } from "../llm/llm.types";

export interface AgentTool<Parameters extends z.ZodType = z.ZodType> {
  readonly name: string;
  readonly description: string;
  // Arguments are validated against this before `run` is called; a tool never sees unchecked arguments.
  readonly parameters: Parameters;
  // The result goes back to the model as JSON. A tool reaches data only through services.
  // `signal` is aborted when the run's time is used up; a tool that can stop early should honour it.
  run(args: z.output<Parameters>, signal?: AbortSignal): Promise<unknown>;
}

export interface AgentRunLimits {
  // Model calls in one run (a repair call counts).
  readonly maxSteps: number;
  readonly overallTimeoutMs: number;
  readonly maxOutputTokens: number;
}

export interface AgentRunRequest<Output> {
  // The agent's name, for the logs.
  readonly agent: string;
  readonly model: string;
  readonly instructions: string;
  // The user's side of the conversation: data, never instructions.
  readonly input: string;
  readonly output: { readonly name: string; readonly schema: z.ZodType<Output> };
  readonly tools?: readonly AgentTool[];
  readonly limits: AgentRunLimits;
}

export type AgentRunLimitStatus = Exclude<AiRunStatus, "completed">;

// A run that stopped on a limit has no output; a caller whose result needs one maps that to an error.
export type AgentRunResult<Output> =
  | { readonly status: "completed"; readonly output: Output; readonly trace: AiTrace }
  | { readonly status: AgentRunLimitStatus; readonly trace: AiTrace };

// What one run keeps between its model calls.
export interface AgentRunState {
  readonly startedAtMs: number;
  readonly history: LlmInputItem[];
  readonly steps: AiTraceStep[];
  modelCalls: number;
  // Tool calls seen in the run (run or refused), against `AGENT_MAX_TOOL_CALLS_PER_RUN`.
  toolCalls: number;
  hasRepaired: boolean;
}
