import type { z } from "zod";

export interface LlmToolCall {
  readonly callId: string;
  readonly name: string;
  // The model's raw JSON text; the runtime validates it against the tool's schema.
  readonly arguments: string;
}

export type LlmInputItem =
  | { readonly type: "message"; readonly text: string }
  // What the model said in one turn. `providerItems` is the provider's own record of that turn, returned in
  // `LlmResponse` and handed back unchanged on the next call (the adapter that made it is the only reader).
  | {
    readonly type: "assistant-turn";
    readonly text: string | null;
    readonly toolCalls: readonly LlmToolCall[];
    readonly providerItems?: readonly unknown[];
  }
  | { readonly type: "tool-result"; readonly callId: string; readonly output: string };

export interface LlmToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly parameters: z.ZodType;
}

export interface LlmRequest {
  // Chosen by the feature, never by the adapter.
  readonly model: string;
  readonly instructions: string;
  readonly input: readonly LlmInputItem[];
  readonly tools: readonly LlmToolDefinition[];
  // The final answer is JSON that matches this schema.
  readonly output: { readonly name: string; readonly schema: z.ZodType };
  readonly maxOutputTokens: number;
}

export interface LlmUsage {
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export interface LlmResponse {
  // The final answer as the model wrote it (not yet validated), or null when there is none (a refusal, tool calls).
  readonly text: string | null;
  readonly toolCalls: readonly LlmToolCall[];
  // The answer was cut off (the output limit): it must not be trusted even if it parses.
  readonly truncated: boolean;
  readonly usage: LlmUsage | null;
  readonly providerItems?: readonly unknown[];
}

export interface LlmCallOptions {
  // Aborted when the runtime stops waiting for the answer.
  readonly signal: AbortSignal;
}

// A provider-independent model client: OpenAI now, another provider later, a scripted fake in unit tests.
// A provider failure (network, key, quota, time-out) is thrown as `LlmProviderError`.
export interface LlmClient {
  generate(request: LlmRequest, options: LlmCallOptions): Promise<LlmResponse>;
}
