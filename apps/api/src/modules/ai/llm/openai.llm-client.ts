import type OpenAI from "openai";
import type { Response, ResponseInputItem, ResponseOutputItem } from "openai/resources/responses/responses";

import { inject, injectable } from "inversify";
import {
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  APIUserAbortError,
  AuthenticationError,
  PermissionDeniedError,
  RateLimitError,
} from "openai";
import { zodResponsesFunction, zodTextFormat } from "openai/helpers/zod";
import { toResponseInputItems } from "openai/lib/responses/ResponseInputItems";

import type { LlmCallOptions, LlmClient, LlmInputItem, LlmRequest, LlmResponse, LlmToolCall } from "./llm.types";

import { LlmProviderError } from "./llm.errors";
import { OPENAI_SDK_TOKEN } from "./llm.tokens";

// Only what the adapter uses, so a test can pass a stub.
export type OpenAiSdk = Pick<OpenAI, "responses">;

// The OpenAI adapter of `LlmClient` (Responses API, strict structured output built from the zod schema). The key lives
// in the SDK client built by `ai.module.ts` from `ConfigService`; nothing here reads or logs it.
@injectable()
export class OpenAiLlmClient implements LlmClient {
  constructor(@inject(OPENAI_SDK_TOKEN) private readonly sdk: OpenAiSdk) {}

  async generate(request: LlmRequest, { signal }: LlmCallOptions): Promise<LlmResponse> {
    const response = await this.sdk.responses.create(this.toParams(request), { signal }).catch((error: unknown) => {
      throw this.toProviderError(error);
    });

    return this.toResponse(response);
  }

  // Builds the whole request, so a schema the provider's strict format cannot take throws here (a bug, a 500): the test
  // of the real feature schemas (`openai.llm-client.test.ts`) is what catches it before it ships.
  private toParams(request: LlmRequest) {
    return {
      model: request.model,
      instructions: request.instructions,
      input: request.input.flatMap((item) => this.toInputItems(item)),
      max_output_tokens: request.maxOutputTokens,
      // The runtime keeps the conversation itself; nothing is stored at the provider.
      store: false,
      // Nothing is stored, so a replayed reasoning item can only be resolved from its own encrypted content.
      include: ["reasoning.encrypted_content" as const],
      text: { format: zodTextFormat(request.output.schema, request.output.name) },
      ...(request.tools.length > 0 && {
        tools: request.tools.map((tool) =>
          zodResponsesFunction({ name: tool.name, description: tool.description, parameters: tool.parameters })),
      }),
    };
  }

  private toInputItems(item: LlmInputItem): ResponseInputItem[] {
    switch (item.type) {
      case "message":
        return [{ role: "user", content: item.text }];
      case "tool-result":
        return [{ type: "function_call_output", call_id: item.callId, output: item.output }];
      case "assistant-turn":
        // `providerItems` are this adapter's own `response.output`, returned by `toResponse` below.
        return item.providerItems
          ? toResponseInputItems(item.providerItems as ResponseOutputItem[])
          : [
              ...(item.text === null ? [] : [{ role: "assistant" as const, content: item.text }]),
              ...item.toolCalls.map((call) => ({
                type: "function_call" as const,
                call_id: call.callId,
                name: call.name,
                arguments: call.arguments,
              })),
            ];
    }
  }

  private toResponse(response: Response): LlmResponse {
    if (response.status === "failed") throw new LlmProviderError("provider");

    const toolCalls: LlmToolCall[] = [];
    const texts: string[] = [];

    for (const item of response.output) {
      if (item.type === "function_call") {
        toolCalls.push({ callId: item.call_id, name: item.name, arguments: item.arguments });
      } else if (item.type === "message") {
        for (const part of item.content) {
          if (part.type === "output_text") texts.push(part.text);
        }
      }
    }

    return {
      text: texts.length > 0 ? texts.join("") : null,
      toolCalls,
      truncated: response.status === "incomplete",
      usage: response.usage
        ? { inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens }
        : null,
      providerItems: response.output,
    };
  }

  // A provider failure becomes our error; anything else (a bug) passes through unchanged.
  private toProviderError(error: unknown): unknown {
    if (error instanceof APIConnectionTimeoutError || error instanceof APIUserAbortError) {
      return new LlmProviderError("timeout", error);
    }
    if (error instanceof APIConnectionError) return new LlmProviderError("network", error);
    if (error instanceof AuthenticationError || error instanceof PermissionDeniedError) {
      return new LlmProviderError("auth", error);
    }
    if (error instanceof RateLimitError) return new LlmProviderError("quota", error);
    if (error instanceof APIError) return new LlmProviderError("provider", error);

    return error;
  }
}
