import type { LlmCallOptions, LlmClient, LlmRequest, LlmResponse } from "../llm/llm.types";

import { LlmProviderError, type LlmProviderFailureKind } from "../llm/llm.errors";

// One prepared answer. `failure` makes the call throw a provider failure; `delayMs` makes it answer late (it ends with
// a timeout failure when the runtime aborts it first).
export interface FakeLlmReply extends Partial<LlmResponse> {
  readonly failure?: LlmProviderFailureKind;
  readonly delayMs?: number;
}

export type FakeLlmScript = readonly FakeLlmReply[] | ((callIndex: number) => FakeLlmReply);

// The stand-in for the provider in unit tests: returns prepared answers or failures and records every call.
export class FakeLlmClient implements LlmClient {
  readonly calls: LlmRequest[] = [];

  constructor(private readonly script: FakeLlmScript) {}

  async generate(request: LlmRequest, { signal }: LlmCallOptions): Promise<LlmResponse> {
    const callIndex = this.calls.length;

    this.calls.push(request);

    const reply = typeof this.script === "function" ? this.script(callIndex) : this.script[callIndex];
    if (!reply) throw new Error(`FakeLlmClient has no reply for call ${callIndex}`);

    const { failure, delayMs, ...response } = reply;

    if (delayMs !== undefined) await this.wait(delayMs, signal);
    if (failure) throw new LlmProviderError(failure);

    return { text: null, toolCalls: [], truncated: false, usage: null, ...response };
  }

  private wait(delayMs: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, delayMs);

      signal.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          reject(new LlmProviderError("timeout"));
        },
        { once: true },
      );
    });
  }
}
