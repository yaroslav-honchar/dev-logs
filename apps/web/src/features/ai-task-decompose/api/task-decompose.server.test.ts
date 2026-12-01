import { createApiClient } from "@packages/contract/client";
import { createServer, type Server } from "node:http";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TaskDecomposeReplies } from "./task-decompose.server";
import { TaskSubtasksCreateReplies } from "./task-subtasks-create.server";

vi.mock("server-only", () => ({}));

const ID = "11111111-1111-4111-8111-111111111111";
const OUTCOME = { kind: "not-worth-splitting", reason: "One step." };
const TASK = {
  id: ID,
  parent: { id: ID, title: "Parent" },
  title: "Sub",
  description: "",
  status: "todo",
  priority: "medium",
  assignee: null,
  subtaskCount: 0,
  subtaskDoneCount: 0,
  estimateMinutes: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

describe("decompose and create replies", () => {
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

  it("replies with the outcome only, without the trace", async () => {
    const client = await clientAnswering(200, { outcome: OUTCOME, trace: { status: "completed", steps: [] } });

    await expect(TaskDecomposeReplies.request(client, { taskId: ID })).resolves.toEqual({ kind: "outcome", outcome: OUTCOME });
  });

  it("replies failed when the outcome cannot be read", async () => {
    const client = await clientAnswering(200, { outcome: { kind: "proposals", proposals: [] }, trace: { status: "completed", steps: [] } });

    await expect(TaskDecomposeReplies.request(client, { taskId: ID })).resolves.toEqual({ kind: "failed" });
  });

  it.each([
    ["AI_UNAVAILABLE", 503, "unavailable"],
    ["INVALID_AGENT_OUTPUT", 502, "invalid-output"],
    ["SUBTASK_DEPTH", 409, "subtask-depth"],
  ])("replies %s as %s", async (code, status, kind) => {
    const client = await clientAnswering(status, definedError(code, status));

    await expect(TaskDecomposeReplies.request(client, { taskId: ID })).resolves.toEqual({ kind });
  });

  it("throws any other error for callApi to map", async () => {
    const client = await clientAnswering(404, definedError("NOT_FOUND", 404));

    await expect(TaskDecomposeReplies.request(client, { taskId: ID })).rejects.toBeDefined();
  });

  it("replies created, unreadable and subtask-depth for the create request", async () => {
    const input = { params: { id: ID }, body: { items: [{ title: "Sub", description: "" }] } };

    await expect(TaskSubtasksCreateReplies.request(await clientAnswering(201, [TASK]), input)).resolves.toEqual({ kind: "created" });
    server?.close();
    await expect(TaskSubtasksCreateReplies.request(await clientAnswering(201, [{ nope: 1 }]), input)).resolves.toEqual({ kind: "unreadable" });
    server?.close();
    await expect(TaskSubtasksCreateReplies.request(await clientAnswering(409, definedError("SUBTASK_DEPTH", 409)), input)).resolves.toEqual({ kind: "subtask-depth" });
  });
});
