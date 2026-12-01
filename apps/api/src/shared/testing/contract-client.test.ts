import { createApiClient, hasErrorCode, safe } from "@packages/contract/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RATE_LIMIT_MAX_REQUESTS } from "../middleware/middleware.constants";
import { TestApp } from "./test-app";

const TEXT = "Привіт, світе! Їжак, ґанок, єдність 🚀👩‍💻";

describe("contract client against the composed app", () => {
  let app: TestApp;
  let baseUrl: string;
  let seenRequests: { headers: Record<string, string | string[] | undefined> }[];

  beforeEach(async () => {
    app = await TestApp.start();
    baseUrl = app.baseUrl;
    seenRequests = [];
    app.server.prependListener("request", (request) => seenRequests.push({ headers: request.headers }));
  });

  afterEach(() => app.stop());

  it("stores and reads back Ukrainian letters and emoji exactly", async () => {
    const client = createApiClient({ url: baseUrl });
    const description = TEXT.repeat(100);

    const created = await client.tasks.create({ title: TEXT, description });
    const read = await client.tasks.get({ params: { id: created.id } });

    expect(read.title).toBe(TEXT);
    expect(read.description).toBe(description);
  });

  it("sends a buffered JSON body with a content length", async () => {
    const client = createApiClient({ url: baseUrl });

    await client.tasks.create({ title: TEXT });

    const headers = seenRequests[0]?.headers;

    expect(headers?.["content-type"]).toBe("application/json");
    expect(headers?.["content-length"]).toBeDefined();
    expect(headers?.["transfer-encoding"]).toBeUndefined();
  });

  it("hands fetch the body as bytes, not a stream, so a patched fetch cannot send it chunked", async () => {
    const realFetch = globalThis.fetch;
    const spy = vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => realFetch(input, init));
    const client = createApiClient({ url: baseUrl });

    await client.tasks.create({ title: TEXT });

    const body = spy.mock.calls[0]?.[1]?.body;

    expect(body).toBeInstanceOf(ArrayBuffer);
    spy.mockRestore();
  });

  it("lists tasks", async () => {
    const client = createApiClient({ url: baseUrl });
    await client.tasks.create({ title: TEXT });

    const page = await client.tasks.list({});

    expect(page.data.map((task) => task.title)).toEqual([TEXT]);
  });

  it("recognises a contract error by its code", async () => {
    const client = createApiClient({ url: baseUrl });

    const error = await client.tasks.get({ params: { id: crypto.randomUUID() } }).catch((caught: unknown) => caught);

    expect(hasErrorCode(error, "NOT_FOUND")).toBe(true);
    expect(hasErrorCode(error, "BAD_REQUEST")).toBe(false);
    expect(hasErrorCode(new Error("x"), "NOT_FOUND")).toBe(false);
  });

  it("sends the headers of one request only to that request", async () => {
    const client = createApiClient({ url: baseUrl });

    await client.tasks.list({}, { context: { headers: { "x-forwarded-for": "203.0.113.7" } } });
    await client.tasks.list({});

    expect(seenRequests[0]?.headers["x-forwarded-for"]).toBe("203.0.113.7");
    expect(seenRequests[1]?.headers["x-forwarded-for"]).toBeUndefined();
  });

  it("reads the typed data of a declared error through the safe call", async () => {
    const client = createApiClient({ url: baseUrl });
    const created = await client.members.create({ name: "Anna Kovalenko" });

    const [error, , isDefined] = await safe(client.members.create({ name: "Anna Kovalenko" }));

    if (!isDefined) throw new Error("Expected a declared error");
    if (error.code !== "MEMBER_NAME_TAKEN") throw new Error("Expected MEMBER_NAME_TAKEN");
    expect(error.data.member.id).toBe(created.id);
  });

  it("delivers a 403 transport answer to the client as a contract error", async () => {
    const client = createApiClient({ url: baseUrl.replace("127.0.0.1", "localhost") });

    const error = await client.tasks.list({}).catch((caught: unknown) => caught);

    expect(hasErrorCode(error, "FORBIDDEN")).toBe(true);
    expect(hasErrorCode(error, "TOO_MANY_REQUESTS")).toBe(false);
  });

  it("delivers a 429 transport answer to the client as a contract error", async () => {
    const client = createApiClient({ url: baseUrl });
    for (let call = 0; call < RATE_LIMIT_MAX_REQUESTS; call += 1) await client.tasks.list({});

    const error = await client.tasks.list({}).catch((caught: unknown) => caught);

    expect(hasErrorCode(error, "TOO_MANY_REQUESTS")).toBe(true);
  });
});
