import { createApiClient } from "@packages/contract/client";
import { createServer, type Server } from "node:http";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MemberCreateReplies } from "./member-create.server";

vi.mock("server-only", () => ({}));

const ANNA = { id: "0190f0a0-0000-7000-8000-000000000001", name: "Anna", createdAt: "2026-11-30T10:00:00.000Z" };
const INPUT = { name: "Anna", confirmSimilar: false };

describe("MemberCreateReplies.request", () => {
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

  it("replies with the created member", async () => {
    const client = await clientAnswering(201, ANNA);

    await expect(MemberCreateReplies.request(client, INPUT)).resolves.toEqual({ kind: "created", member: ANNA });
  });

  it("replies with the existing member of a taken name and nothing else of the answer", async () => {
    const body = { defined: true, code: "MEMBER_NAME_TAKEN", status: 409, message: "x", data: { member: { ...ANNA, secret: "s" }, extra: 1 } };
    const client = await clientAnswering(409, body);

    await expect(MemberCreateReplies.request(client, INPUT)).resolves.toEqual({ kind: "taken", existing: ANNA });
  });

  it("replies with the similar members", async () => {
    const body = { defined: true, code: "SIMILAR_MEMBERS", status: 409, message: "x", data: { suggestions: [ANNA] } };
    const client = await clientAnswering(409, body);

    await expect(MemberCreateReplies.request(client, INPUT)).resolves.toEqual({ kind: "similar", suggestions: [ANNA] });
  });

  it("throws every other refusal for the mapper", async () => {
    const body = { defined: false, code: "INTERNAL_SERVER_ERROR", status: 500, message: "boom", data: {} };
    const client = await clientAnswering(500, body);

    await expect(MemberCreateReplies.request(client, INPUT)).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
  });
});
