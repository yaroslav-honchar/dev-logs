import { createApiClient } from "@packages/contract/client";
import { createServer, type Server } from "node:http";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DailyPlanReplies } from "./daily-plan.server";

vi.mock("server-only", () => ({}));

const ID = "11111111-1111-4111-8111-111111111111";
const TRACE = { status: "completed", steps: [] };
const PLAN = {
  status: "planned",
  order: [{ task: { id: ID, title: "Ship it", status: "todo", priority: "high", parent: null }, reason: "High priority." }],
  blocked: [],
  openCount: 1,
  consideredCount: 1,
};

describe("daily plan replies", () => {
  let server: Server | undefined;

  afterEach(() => {
    server?.close();
    server = undefined;
  });

  const clientAnswering = async (status: number, body: unknown) => {
    const stubApi = createServer((_request, response) => {
      response.statusCode = status;
      response.setHeader("content-type", "application/json").end(JSON.stringify(body));
    });

    server = stubApi;
    await new Promise<void>((resolve) => stubApi.listen(0, "127.0.0.1", resolve));
    const address = stubApi.address();

    return createApiClient({ url: typeof address === "object" && address !== null ? `http://127.0.0.1:${address.port}` : "" });
  };

  const definedError = (code: string, status: number) => ({ defined: true, code, status, message: "x", data: undefined });

  it("replies with the plan only, without the trace", async () => {
    const client = await clientAnswering(200, { plan: PLAN, trace: TRACE });

    await expect(DailyPlanReplies.request(client, { memberId: ID })).resolves.toEqual({ kind: "plan", plan: PLAN });
  });

  it("replies failed when the plan cannot be read", async () => {
    const client = await clientAnswering(200, { plan: { ...PLAN, status: "nothing-to-plan" }, trace: TRACE });

    await expect(DailyPlanReplies.request(client, { memberId: ID })).resolves.toEqual({ kind: "failed" });
  });

  it.each([
    ["AI_UNAVAILABLE", 503, "unavailable"],
    ["INVALID_AGENT_OUTPUT", 502, "invalid-output"],
  ])("replies %s as %s", async (code, status, kind) => {
    const client = await clientAnswering(status, definedError(code, status));

    await expect(DailyPlanReplies.request(client, { memberId: ID })).resolves.toEqual({ kind });
  });

  it("throws any other error for callApi to map", async () => {
    const client = await clientAnswering(404, definedError("NOT_FOUND", 404));

    await expect(DailyPlanReplies.request(client, { memberId: ID })).rejects.toBeDefined();
  });
});
