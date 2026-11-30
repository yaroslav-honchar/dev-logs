import { createApiClient } from "@packages/contract/client";
import { createServer, type Server } from "node:http";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TaskCreateReplies } from "./task-create.server";

vi.mock("server-only", () => ({}));

const TASK = {
  id: "0190f0a0-0000-7000-8000-000000000001",
  title: "Write",
  description: "",
  status: "todo",
  priority: "medium",
  assignee: null,
  parent: null,
  estimateMinutes: null,
  subtaskCount: 0,
  subtaskDoneCount: 0,
  createdAt: "2026-11-30T10:00:00.000Z",
  updatedAt: "2026-11-30T10:00:00.000Z",
};
const INPUT = { title: "Write", description: "", status: "todo", priority: "medium", assigneeId: null } as const;

describe("TaskCreateReplies.request", () => {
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

  it("replies with the created task", async () => {
    const client = await clientAnswering(201, TASK);

    await expect(TaskCreateReplies.request(client, INPUT)).resolves.toEqual({ kind: "created", task: TASK });
  });

  it("replies too-deep for a subtask under a subtask", async () => {
    const body = { defined: true, code: "SUBTASK_DEPTH", status: 409, message: "x", data: undefined };
    const client = await clientAnswering(409, body);

    await expect(TaskCreateReplies.request(client, INPUT)).resolves.toEqual({ kind: "too-deep" });
  });

  it("replies unreadable when the created task cannot be parsed, so no \"nothing was saved\" is shown", async () => {
    const client = await clientAnswering(201, { ...TASK, status: "archived" });

    await expect(TaskCreateReplies.request(client, INPUT)).resolves.toEqual({ kind: "unreadable" });
  });

  it("throws every other refusal for the mapper", async () => {
    const body = { defined: false, code: "INTERNAL_SERVER_ERROR", status: 500, message: "boom", data: {} };
    const client = await clientAnswering(500, body);

    await expect(TaskCreateReplies.request(client, INPUT)).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
  });
});
