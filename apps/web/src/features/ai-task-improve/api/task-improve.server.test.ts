import { createApiClient } from "@packages/contract/client";
import { createServer, type Server } from "node:http";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TaskImproveReplies } from "./task-improve.server";

vi.mock("server-only", () => ({}));

const INPUT = { title: "Fix the login form", description: "The login fails when the password has a space in it." };
const BODY = {
  proposal: { title: "Fix the login form", description: "Goal\nx\n\nWhat to do\n- y\n\nDone criteria\n- z\n\nNotes\n" },
  trace: { status: "completed", steps: [] },
};

describe("TaskImproveReplies.request", () => {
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

  it("replies with the proposal only, without the trace", async () => {
    const client = await clientAnswering(200, BODY);

    await expect(TaskImproveReplies.request(client, INPUT)).resolves.toEqual({
      kind: "proposal",
      proposal: BODY.proposal,
    });
  });

  it("replies unavailable for AI_UNAVAILABLE and invalid-output for INVALID_AGENT_OUTPUT", async () => {
    const unavailable = await clientAnswering(503, definedError("AI_UNAVAILABLE", 503));

    await expect(TaskImproveReplies.request(unavailable, INPUT)).resolves.toEqual({ kind: "unavailable" });
    server?.close();

    const invalid = await clientAnswering(502, definedError("INVALID_AGENT_OUTPUT", 502));

    await expect(TaskImproveReplies.request(invalid, INPUT)).resolves.toEqual({ kind: "invalid-output" });
  });

  it("replies failed when the proposal cannot be read", async () => {
    const client = await clientAnswering(200, { ...BODY, proposal: { title: "", description: "" } });

    await expect(TaskImproveReplies.request(client, INPUT)).resolves.toEqual({ kind: "failed" });
  });

  it("throws every other refusal for the mapper", async () => {
    const body = { defined: false, code: "INTERNAL_SERVER_ERROR", status: 500, message: "boom", data: {} };
    const client = await clientAnswering(500, body);

    await expect(TaskImproveReplies.request(client, INPUT)).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
  });
});
