import { APIConnectionError, APIConnectionTimeoutError, APIError, APIUserAbortError } from "openai";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import type { LlmRequest } from "./llm.types";

import { createTaskDecompositionOutputSchema } from "../agents/task-decomposition/schema";
import { taskImprovementOutputSchema } from "../agents/task-improvement/schema";
import { LlmProviderError } from "./llm.errors";
import { OpenAiLlmClient, type OpenAiSdk } from "./openai.llm-client";

const SECRET = "SECRET-PROVIDER-TEXT sk-test-key";

const request: LlmRequest = {
  model: "model-from-the-feature",
  instructions: "be careful",
  input: [{ type: "message", text: "hello" }],
  tools: [],
  output: { name: "answer", schema: z.object({ title: z.string() }) },
  maxOutputTokens: 1234,
};

function setup(create = vi.fn()) {
  const client = new OpenAiLlmClient({ responses: { create } } as unknown as OpenAiSdk);
  return { client, create };
}

function apiError(status: number) {
  return APIError.generate(status, { error: { message: SECRET } }, SECRET, new Headers());
}

const signal = new AbortController().signal;

describe("OpenAiLlmClient", () => {
  describe("provider failures", () => {
    it.each([
      ["no network", new APIConnectionError({ message: SECRET }), "network"],
      ["a connection time-out", new APIConnectionTimeoutError({ message: SECRET }), "timeout"],
      ["an abort", new APIUserAbortError({ message: SECRET }), "timeout"],
      ["an invalid key", apiError(401), "auth"],
      ["a forbidden key", apiError(403), "auth"],
      ["an exhausted quota or rate limit", apiError(429), "quota"],
      ["a server error", apiError(500), "provider"],
      ["a rejected request", apiError(400), "provider"],
    ] as const)("maps %s to an LlmProviderError of kind %s without the provider's text", async (_name, failure, kind) => {
      const { client } = setup(vi.fn(() => Promise.reject(failure)));

      const error = await client.generate(request, { signal }).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(LlmProviderError);
      expect((error as LlmProviderError).code).toBe(kind);
      expect((error as LlmProviderError).message).not.toContain("SECRET");
      expect((error as LlmProviderError).cause).toBe(failure);
    });

    it("lets an error that is not a provider failure pass unchanged", async () => {
      const bug = new RangeError("bug");
      const { client } = setup(vi.fn(() => Promise.reject(bug)));

      await expect(client.generate(request, { signal })).rejects.toBe(bug);
    });

    it("treats a response that failed at the provider as a provider failure", async () => {
      const { client } = setup(vi.fn(() => Promise.resolve({ status: "failed", output: [] })));

      await expect(client.generate(request, { signal })).rejects.toMatchObject({ code: "provider" });
    });
  });

  describe("request", () => {
    it("sends the model it is given, the limits, strict structured output and the abort signal", async () => {
      const { client, create } = setup(vi.fn(() => Promise.resolve({ status: "completed", output: [] })));

      await client.generate(request, { signal });

      const [params, options] = create.mock.calls[0] as [Record<string, unknown>, { signal: AbortSignal }];

      expect(params).toMatchObject({
        model: "model-from-the-feature",
        instructions: "be careful",
        max_output_tokens: 1234,
        store: false,
        include: ["reasoning.encrypted_content"],
        input: [{ role: "user", content: "hello" }],
        text: { format: { type: "json_schema", name: "answer", strict: true } },
      });
      expect(params).not.toHaveProperty("tools");
      expect(options.signal).toBe(signal);
    });

    // A conversion failure throws synchronously from the params builder: a programming error (a 500 for every call),
    // so it must be found here, with the real schema, and not in production.
    it("builds strict structured output from the real task-improvement schema with every field required", async () => {
      const { client, create } = setup(vi.fn(() => Promise.resolve({ status: "completed", output: [] })));

      const output = { name: "task_improvement", schema: taskImprovementOutputSchema };
      await client.generate({ ...request, output }, { signal });

      interface Format {
        schema: { required: string[]; properties: object; additionalProperties: boolean };
      }
      const [params] = create.mock.calls[0] as [{ text: { format: Format } }];
      const { format } = params.text;

      expect(format).toMatchObject({ type: "json_schema", strict: true });
      expect(format.schema.additionalProperties).toBe(false);
      expect(format.schema.required.sort()).toEqual(Object.keys(format.schema.properties).sort());
      expect(format.schema.required).toEqual(expect.arrayContaining(["title", "description"]));
    });

    it("builds strict structured output from the real task-decomposition schema: an object at the root, every field required", async () => {
      const { client, create } = setup(vi.fn(() => Promise.resolve({ status: "completed", output: [] })));

      const output = { name: "task_decomposition", schema: createTaskDecompositionOutputSchema([]) };
      await client.generate({ ...request, output }, { signal });

      interface RootSchema {
        type: string;
        required: string[];
        anyOf?: unknown;
      }
      const [params] = create.mock.calls[0] as [{ text: { format: { schema: RootSchema } } }];
      const { schema } = params.text.format;

      expect(schema).toMatchObject({ type: "object", required: ["outcome"] });
      expect(schema.anyOf).toBeUndefined();
    });

    it("offers tools as strict functions built from their zod schemas", async () => {
      const { client, create } = setup(vi.fn(() => Promise.resolve({ status: "completed", output: [] })));
      const tools = [{ name: "count", description: "counts", parameters: z.object({ count: z.number() }) }];

      await client.generate({ ...request, tools }, { signal });

      const [params] = create.mock.calls[0] as [{ tools: unknown[] }];

      expect(params.tools).toMatchObject([{ type: "function", name: "count", description: "counts", strict: true }]);
    });

    it("replays an assistant turn with tool calls and their results", async () => {
      const { client, create } = setup(vi.fn(() => Promise.resolve({ status: "completed", output: [] })));

      await client.generate(
        {
          ...request,
          input: [
            { type: "message", text: "hello" },
            { type: "assistant-turn", text: null, toolCalls: [{ callId: "c1", name: "count", arguments: "{}" }] },
            { type: "tool-result", callId: "c1", output: "{}" },
          ],
        },
        { signal },
      );

      const [params] = create.mock.calls[0] as [{ input: unknown[] }];

      expect(params.input).toEqual([
        { role: "user", content: "hello" },
        { type: "function_call", call_id: "c1", name: "count", arguments: "{}" },
        { type: "function_call_output", call_id: "c1", output: "{}" },
      ]);
    });

    it("replays the provider's own items of a turn when it has them", async () => {
      const { client, create } = setup(vi.fn(() => Promise.resolve({ status: "completed", output: [] })));
      const providerItems = [{ type: "function_call", call_id: "c1", name: "count", arguments: "{}" }];

      await client.generate(
        { ...request, input: [{ type: "assistant-turn", text: null, toolCalls: [], providerItems }] },
        { signal },
      );

      const [params] = create.mock.calls[0] as [{ input: unknown[] }];

      expect(params.input).toMatchObject([{ type: "function_call", call_id: "c1" }]);
    });
  });

  describe("response", () => {
    it("returns the text, the usage and the provider items", async () => {
      const output = [
        { type: "message", content: [{ type: "output_text", text: '{"title":"a"}' }] },
      ];
      const { client } = setup(
        vi.fn(() =>
          Promise.resolve({ status: "completed", output, usage: { input_tokens: 10, output_tokens: 4 } })),
      );

      const response = await client.generate(request, { signal });

      expect(response).toMatchObject({
        text: '{"title":"a"}',
        toolCalls: [],
        truncated: false,
        usage: { inputTokens: 10, outputTokens: 4 },
        providerItems: output,
      });
    });

    it("returns tool calls and no text when the model only asks for tools", async () => {
      const output = [{ type: "function_call", call_id: "c1", name: "count", arguments: '{"count":1}' }];
      const { client } = setup(vi.fn(() => Promise.resolve({ status: "completed", output })));

      const response = await client.generate(request, { signal });

      expect(response.text).toBeNull();
      expect(response.toolCalls).toEqual([{ callId: "c1", name: "count", arguments: '{"count":1}' }]);
      expect(response.usage).toBeNull();
    });

    it("marks an answer cut by the output limit as truncated and gives no text for a refusal", async () => {
      const cut = setup(vi.fn(() => Promise.resolve({ status: "incomplete", incomplete_details: { reason: "max_output_tokens" }, output: [{ type: "message", content: [{ type: "output_text", text: "{" }] }] })));
      const refusal = setup(vi.fn(() => Promise.resolve({ status: "completed", output: [{ type: "message", content: [{ type: "refusal", refusal: "no" }] }] })));

      expect((await cut.client.generate(request, { signal })).truncated).toBe(true);
      expect((await refusal.client.generate(request, { signal })).text).toBeNull();
    });
  });
});
