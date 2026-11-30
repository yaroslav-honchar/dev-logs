import { createServer, type IncomingHttpHeaders, type Server } from "node:http";
import { afterEach, describe, expect, it, vi } from "vitest";

import { callApi } from "./api-call";
import { API_CALL_TIMEOUT_MS } from "./api.constants";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: () => Promise.resolve(new Headers({ "x-forwarded-for": "6.6.6.6" })) }));

const stub = vi.hoisted(() => ({ url: "" }));

vi.mock("./api-client", async () => {
  const { createApiClient } = await import("@packages/contract/client");

  return { getApiClient: () => createApiClient({ url: stub.url }) };
});

const PAGE = {
  data: [],
  meta: { page: 1, perPage: 10, itemCount: 0, pageCount: 0, hasPreviousPage: false, hasNextPage: false },
};
const LIST_INPUT = { page: 1, perPage: 10, sortKey: "name", sortOrder: "asc" } as const;

describe("callApi", () => {
  let server: Server | undefined;

  afterEach(() => {
    server?.close();
    server = undefined;
  });

  const startStubApi = async (): Promise<IncomingHttpHeaders[]> => {
    const seen: IncomingHttpHeaders[] = [];
    const stubApi = createServer((request, response) => {
      seen.push(request.headers);
      response.setHeader("content-type", "application/json").end(JSON.stringify(PAGE));
    });

    server = stubApi;
    await new Promise<void>((resolve) => stubApi.listen(0, "127.0.0.1", resolve));
    const address = stubApi.address();

    stub.url = typeof address === "object" && address !== null ? `http://127.0.0.1:${address.port}` : "";
    return seen;
  };

  it("sends no forwarded address even when the incoming request carried one", async () => {
    const seen = await startStubApi();

    const result = await callApi((client) => client.members.list(LIST_INPUT));

    expect(result.ok).toBe(true);
    expect(seen).toHaveLength(1);
    expect(seen[0]).not.toHaveProperty("x-forwarded-for");
  });

  it("turns an unreachable API into a safe failure", async () => {
    stub.url = "http://127.0.0.1:9";

    const result = await callApi((client) => client.members.list(LIST_INPUT));

    expect(result).toMatchObject({ ok: false, error: { code: "UNAVAILABLE" } });
  });

  it("ends a call that never answers as unavailable after the timeout", async () => {
    vi.useFakeTimers();

    try {
      stub.url = "http://127.0.0.1:9";
      const pending = callApi(() => new Promise<never>(() => {}));

      await vi.advanceTimersByTimeAsync(API_CALL_TIMEOUT_MS);

      expect(await pending).toMatchObject({ ok: false, error: { code: "UNAVAILABLE" } });
    } finally {
      vi.useRealTimers();
    }
  });
});
