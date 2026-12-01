import type { AiRunStatus, AiTrace, AiTraceStep } from "@packages/contract";

import { AI_TRACE_MAX_NOTE_LENGTH } from "@packages/contract";
import { inject, injectable } from "inversify";

import type { Clock } from "../../../shared/clock/clock";
import type { LlmClient, LlmInputItem, LlmResponse, LlmToolCall } from "../llm/llm.types";
import type { AgentRunLimitStatus, AgentRunRequest, AgentRunResult, AgentRunState, AgentTool } from "./runtime.types";

import { CLOCK_TOKEN } from "../../../shared/clock/clock.tokens";
import { LoggerService } from "../../../shared/logger/logger.service";
import { AiUnavailableError, InvalidAgentOutputError } from "../ai.errors";
import { LlmProviderError } from "../llm/llm.errors";
import { LLM_CLIENT_TOKEN } from "../llm/llm.tokens";
import { AgentIssueFormatter } from "./agent-issue.formatter";
import {
  AGENT_CALL_TIMEOUT_MS,
  AGENT_FEEDBACK_EMPTY,
  AGENT_FEEDBACK_INVALID_JSON,
  AGENT_FEEDBACK_MAX_LENGTH,
  AGENT_FEEDBACK_REPAIR_PREFIX,
  AGENT_FEEDBACK_TOOL_ARGUMENTS_INVALID_JSON,
  AGENT_FEEDBACK_TOOL_FAILED,
  AGENT_FEEDBACK_TOOL_LIMIT,
  AGENT_FEEDBACK_TOOL_NAME_MAX_LENGTH,
  AGENT_FEEDBACK_TOOL_REJECTED_PREFIX,
  AGENT_FEEDBACK_TOOL_UNKNOWN_PREFIX,
  AGENT_FEEDBACK_TRUNCATED,
  AGENT_LOG_RUN_MESSAGE,
  AGENT_LOG_STEP_MESSAGE,
  AGENT_NOTE_ARGUMENTS_INVALID_JSON,
  AGENT_NOTE_LIMIT_TIME,
  AGENT_NOTE_OUTPUT_EMPTY,
  AGENT_NOTE_OUTPUT_INVALID_JSON,
  AGENT_NOTE_OUTPUT_TRUNCATED,
  AGENT_NOTE_PROVIDER_PREFIX,
  AGENT_MAX_TOOL_CALLS_PER_RESPONSE,
  AGENT_MAX_TOOL_CALLS_PER_RUN,
  AGENT_NOTE_TOOL_FAILED,
  AGENT_NOTE_TOOL_LIMIT,
  AGENT_NOTE_TOOL_UNKNOWN,
  AGENT_TRACE_UNKNOWN_TOOL,
} from "./runtime.constants";

// The model's time ran out: the call took longer than it was allowed to.
class CallDeadlineError extends Error {}

type AnswerCheck<Output> =
  | { readonly isValid: true; readonly output: Output }
  | { readonly isValid: false; readonly note: string; readonly feedback: string };

type ToolCheck =
  | { readonly isValid: true; readonly tool: AgentTool; readonly args: unknown }
  | { readonly isValid: false; readonly tool: string; readonly note: string; readonly feedback: string };

// The agent loop every AI feature runs on: ask the model, run the tools it asks for (whitelist, checked arguments),
// check the structured answer (one repair), and stop on a limit with a named status. It never returns a made-up
// result: a provider failure is `AiUnavailableError`, an answer that stays invalid is `InvalidAgentOutputError`.
@injectable()
export class AgentRuntime {
  constructor(
    @inject(LLM_CLIENT_TOKEN) private readonly llmClient: LlmClient,
    @inject(CLOCK_TOKEN) private readonly clock: Clock,
    @inject(LoggerService) private readonly logger: LoggerService,
    @inject(AgentIssueFormatter) private readonly issues: AgentIssueFormatter,
  ) {}

  async run<Output>(request: AgentRunRequest<Output>): Promise<AgentRunResult<Output>> {
    const state: AgentRunState = {
      startedAtMs: this.clock.now().getTime(),
      history: [{ type: "message", text: request.input }],
      steps: [],
      modelCalls: 0,
      toolCalls: 0,
      hasRepaired: false,
    };

    for (;;) {
      const limit = this.limitReached(request, state);
      if (limit) return this.stopOnLimit(request, state, limit);

      const call = await this.callModel(request, state);
      if (call === "time-limit") return this.stopOnLimit(request, state, "time-limit");
      const { response, durationMs } = call;

      if (response.toolCalls.length > 0 && !response.truncated) {
        this.recordModelCall(request, state, response, durationMs, "valid");
        const toolsOutcome = await this.runTools(request, state, response);
        if (toolsOutcome === "time-limit") return this.stopOnLimit(request, state, "time-limit");
        continue;
      }

      const answer = this.checkAnswer(request, response);
      if (answer.isValid) {
        this.recordModelCall(request, state, response, durationMs, "valid");
        this.logRun(request, state, "completed");

        return { status: "completed", output: answer.output, trace: this.traceOf(state, "completed") };
      }
      this.recordModelCall(request, state, response, durationMs, "invalid", answer.note);
      if (state.hasRepaired) {
        this.logRun(request, state, "invalid-output");
        throw new InvalidAgentOutputError();
      }

      state.hasRepaired = true;
      state.history.push(this.assistantTurn(response), { type: "message", text: answer.feedback });
    }
  }

  private stopOnLimit(
    request: AgentRunRequest<unknown>,
    state: AgentRunState,
    status: AgentRunLimitStatus,
  ): { status: AgentRunLimitStatus; trace: AiTrace } {
    this.logRun(request, state, status);
    return { status, trace: this.traceOf(state, status) };
  }

  private limitReached(request: AgentRunRequest<unknown>, state: AgentRunState): AgentRunLimitStatus | undefined {
    if (state.modelCalls >= request.limits.maxSteps) return "step-limit";
    if (this.remainingMs(request, state) <= 0) return "time-limit";

    return undefined;
  }

  private remainingMs(request: AgentRunRequest<unknown>, state: AgentRunState): number {
    return request.limits.overallTimeoutMs - (this.clock.now().getTime() - state.startedAtMs);
  }

  // One model call, never waiting longer than the per-call time or the time the run has left. A provider failure ends
  // the run as `AiUnavailableError`; running out of the run's own time is a limit, not a failure.
  private async callModel<Output>(
    request: AgentRunRequest<Output>,
    state: AgentRunState,
  ): Promise<{ response: LlmResponse; durationMs: number } | "time-limit"> {
    const remainingMs = this.remainingMs(request, state);
    const startedAtMs = this.clock.now().getTime();

    state.modelCalls += 1;

    try {
      const response = await this.generateWithin(request, state, Math.min(AGENT_CALL_TIMEOUT_MS, remainingMs));

      return { response, durationMs: this.clock.now().getTime() - startedAtMs };
    } catch (error) {
      const isDeadline = error instanceof CallDeadlineError;
      if (!isDeadline && !(error instanceof LlmProviderError)) throw error;

      const durationMs = this.clock.now().getTime() - startedAtMs;
      if (isDeadline && remainingMs < AGENT_CALL_TIMEOUT_MS) {
        this.recordFailedCall(request, state, durationMs, AGENT_NOTE_LIMIT_TIME);
        return "time-limit";
      }

      const failure = isDeadline ? new LlmProviderError("timeout") : error;

      this.recordFailedCall(request, state, durationMs, `${AGENT_NOTE_PROVIDER_PREFIX}${failure.code}`);
      this.logRun(request, state, `provider-${failure.code}`);

      throw new AiUnavailableError(failure);
    }
  }

  private async generateWithin<Output>(
    request: AgentRunRequest<Output>,
    state: AgentRunState,
    timeoutMs: number,
  ): Promise<LlmResponse> {
    const controller = new AbortController();
    let timer: NodeJS.Timeout | undefined;
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new CallDeadlineError());
      }, timeoutMs);
    });

    try {
      const call = this.llmClient.generate(
        {
          model: request.model,
          instructions: request.instructions,
          // A copy: the history grows while a recorded call is still being read.
          input: [...state.history],
          tools: (request.tools ?? []).map(({ name, description, parameters }) => ({ name, description, parameters })),
          output: request.output,
          maxOutputTokens: request.limits.maxOutputTokens,
        },
        { signal: controller.signal },
      );

      return await Promise.race([call, deadline]);
    } finally {
      clearTimeout(timer);
    }
  }

  private checkAnswer<Output>(request: AgentRunRequest<Output>, response: LlmResponse): AnswerCheck<Output> {
    if (response.truncated) {
      return { isValid: false, note: AGENT_NOTE_OUTPUT_TRUNCATED, feedback: AGENT_FEEDBACK_TRUNCATED };
    }

    if (response.text === null || response.text.trim() === "") {
      return { isValid: false, note: AGENT_NOTE_OUTPUT_EMPTY, feedback: AGENT_FEEDBACK_EMPTY };
    }

    const json = this.parseJson(response.text);
    if (json === undefined) {
      return { isValid: false, note: AGENT_NOTE_OUTPUT_INVALID_JSON, feedback: AGENT_FEEDBACK_INVALID_JSON };
    }

    const parsed = request.output.schema.safeParse(json.value);
    if (parsed.success) return { isValid: true, output: parsed.data };

    return {
      isValid: false,
      note: this.issues.note(parsed.error),
      feedback: `${AGENT_FEEDBACK_REPAIR_PREFIX}${this.issues.feedback(parsed.error)}`.slice(0, AGENT_FEEDBACK_MAX_LENGTH),
    };
  }

  // Runs the calls of one response in order. Calls over the per-response or per-run cap are refused with fixed
  // feedback; a tool never starts or keeps running past the run's time (the run then ends as a time limit).
  private async runTools<Output>(
    request: AgentRunRequest<Output>,
    state: AgentRunState,
    response: LlmResponse,
  ): Promise<"done" | "time-limit"> {
    state.history.push(this.assistantTurn(response));

    for (const [index, call] of response.toolCalls.entries()) {
      const startedAtMs = this.clock.now().getTime();

      state.toolCalls += 1;

      const check = this.checkToolCall(request.tools ?? [], call);
      const isOverCap = index >= AGENT_MAX_TOOL_CALLS_PER_RESPONSE || state.toolCalls > AGENT_MAX_TOOL_CALLS_PER_RUN;
      if (isOverCap) {
        const tool = check.isValid ? check.tool.name : check.tool;

        this.recordTool(request, state, tool, "rejected", startedAtMs, AGENT_NOTE_TOOL_LIMIT);
        state.history.push({ type: "tool-result", callId: call.callId, output: AGENT_FEEDBACK_TOOL_LIMIT });
        continue;
      }

      if (!check.isValid) {
        this.recordTool(request, state, check.tool, "rejected", startedAtMs, check.note);
        state.history.push({ type: "tool-result", callId: call.callId, output: check.feedback });
        continue;
      }

      const remainingMs = this.remainingMs(request, state);
      if (remainingMs <= 0) return this.recordToolTimeLimit(request, state, check.tool.name, startedAtMs);

      try {
        const result = await this.runToolWithin(check.tool, check.args, remainingMs);

        this.recordTool(request, state, check.tool.name, "valid", startedAtMs);
        state.history.push({ type: "tool-result", callId: call.callId, output: JSON.stringify(result) ?? "null" });
      } catch (error) {
        if (error instanceof CallDeadlineError) {
          return this.recordToolTimeLimit(request, state, check.tool.name, startedAtMs);
        }

        // The tool's own failure: the model is told it failed, the error text goes nowhere.
        this.recordTool(request, state, check.tool.name, "failed", startedAtMs, AGENT_NOTE_TOOL_FAILED);
        state.history.push({ type: "tool-result", callId: call.callId, output: AGENT_FEEDBACK_TOOL_FAILED });
      }
    }

    return "done";
  }

  private recordToolTimeLimit<Output>(
    request: AgentRunRequest<Output>,
    state: AgentRunState,
    tool: string,
    startedAtMs: number,
  ): "time-limit" {
    this.recordTool(request, state, tool, "failed", startedAtMs, AGENT_NOTE_LIMIT_TIME);
    return "time-limit";
  }

  // The tool gets a signal that is aborted when the run's time is up, and the run stops waiting at that moment even
  // if the tool ignores the signal.
  private async runToolWithin(tool: AgentTool, args: unknown, timeoutMs: number): Promise<unknown> {
    const controller = new AbortController();
    let timer: NodeJS.Timeout | undefined;
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new CallDeadlineError());
      }, timeoutMs);
    });

    try {
      return await Promise.race([tool.run(args, controller.signal), deadline]);
    } finally {
      clearTimeout(timer);
    }
  }

  private checkToolCall(tools: readonly AgentTool[], call: LlmToolCall): ToolCheck {
    const tool = tools.find(({ name }) => name === call.name);
    if (!tool) {
      const available = tools.map(({ name }) => name).join(", ");

      return {
        isValid: false,
        tool: AGENT_TRACE_UNKNOWN_TOOL,
        note: AGENT_NOTE_TOOL_UNKNOWN,
        feedback: `${AGENT_FEEDBACK_TOOL_UNKNOWN_PREFIX}${available}. Requested: ${call.name.slice(0, AGENT_FEEDBACK_TOOL_NAME_MAX_LENGTH)}`,
      };
    }

    const json = this.parseJson(call.arguments);
    if (json === undefined) {
      return {
        isValid: false,
        tool: tool.name,
        note: AGENT_NOTE_ARGUMENTS_INVALID_JSON,
        feedback: AGENT_FEEDBACK_TOOL_ARGUMENTS_INVALID_JSON,
      };
    }

    const parsed = tool.parameters.safeParse(json.value);
    if (parsed.success) return { isValid: true, tool, args: parsed.data };

    return {
      isValid: false,
      tool: tool.name,
      note: this.issues.note(parsed.error),
      feedback: `${AGENT_FEEDBACK_TOOL_REJECTED_PREFIX}${this.issues.feedback(parsed.error)}`.slice(0, AGENT_FEEDBACK_MAX_LENGTH),
    };
  }

  private parseJson(text: string): { value: unknown } | undefined {
    try {
      return { value: JSON.parse(text) };
    } catch {
      return undefined;
    }
  }

  private assistantTurn(response: LlmResponse): LlmInputItem {
    return {
      type: "assistant-turn",
      text: response.text,
      toolCalls: response.truncated ? [] : response.toolCalls,
      ...(response.providerItems && { providerItems: response.providerItems }),
    };
  }

  private recordModelCall<Output>(
    request: AgentRunRequest<Output>,
    state: AgentRunState,
    response: LlmResponse,
    durationMs: number,
    outcome: "valid" | "invalid",
    note?: string,
  ): void {
    this.record(request, state, {
      kind: "model-call",
      outcome,
      durationMs,
      inputTokens: response.usage?.inputTokens ?? null,
      outputTokens: response.usage?.outputTokens ?? null,
      ...(note !== undefined && { note }),
    });
  }

  private recordFailedCall<Output>(
    request: AgentRunRequest<Output>,
    state: AgentRunState,
    durationMs: number,
    note: string,
  ): void {
    this.record(request, state, { kind: "model-call", outcome: "failed", durationMs, inputTokens: null, outputTokens: null, note });
  }

  private recordTool<Output>(
    request: AgentRunRequest<Output>,
    state: AgentRunState,
    tool: string,
    outcome: "valid" | "failed" | "rejected",
    startedAtMs: number,
    note?: string,
  ): void {
    const durationMs = this.clock.now().getTime() - startedAtMs;
    this.record(request, state, { kind: "tool-call", tool, outcome, durationMs, ...(note !== undefined && { note }) });
  }

  // Every step is kept for the trace and logged: tool, duration, outcome, tokens and the note, never any text.
  private record<Output>(request: AgentRunRequest<Output>, state: AgentRunState, step: AiTraceStep): void {
    const recorded = step.note === undefined ? step : { ...step, note: step.note.slice(0, AI_TRACE_MAX_NOTE_LENGTH) };

    this.logger.info({ agent: request.agent, step: state.steps.length, ...recorded }, AGENT_LOG_STEP_MESSAGE);
    state.steps.push(recorded);
  }

  private traceOf(state: AgentRunState, status: AiRunStatus): AiTrace {
    return { status, steps: [...state.steps] };
  }

  private logRun<Output>(request: AgentRunRequest<Output>, state: AgentRunState, outcome: string): void {
    this.logger.info(
      {
        agent: request.agent,
        outcome,
        steps: state.steps.length,
        durationMs: this.clock.now().getTime() - state.startedAtMs,
      },
      AGENT_LOG_RUN_MESSAGE,
    );
  }
}
