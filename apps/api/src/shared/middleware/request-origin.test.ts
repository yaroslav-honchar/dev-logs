import { request } from "node:http";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { TestApp } from "../testing/test-app";

interface Answer {
  readonly status: number;
  readonly headers: Record<string, string | string[] | undefined>;
  readonly body: string;
}

// `fetch` fixes the `Host` header; `node:http` sends it as given.
function send(
  app: TestApp,
  method: string,
  path: string,
  headers: Record<string, string>,
  body?: string,
): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const outgoing = request(`${app.baseUrl}${path}`, { method, headers }, (incoming) => {
      const chunks: Buffer[] = [];
      incoming.on("data", (chunk: Buffer) => chunks.push(chunk));
      incoming.on("end", () => {
        const body = Buffer.concat(chunks).toString();
        resolve({ status: incoming.statusCode ?? 0, headers: incoming.headers, body });
      });
    });
    outgoing.on("error", reject);
    outgoing.end(body);
  });
}

const JSON_HEADERS = { "content-type": "application/json" };

// The host allow-list and the cross-site check of the composed app.
describe("request origin", () => {
  let app: TestApp;
  let authority: string;

  beforeEach(async () => {
    app = await TestApp.start();
    authority = new URL(app.baseUrl).host;
  });

  afterEach(() => app.stop());

  async function countMembers(): Promise<number> {
    const answer = await send(app, "GET", "/members", {});
    return (JSON.parse(answer.body) as { meta: { itemCount: number } }).meta.itemCount;
  }

  describe("Host", () => {
    it("serves the configured address and port", async () => {
      expect((await send(app, "GET", "/members", { host: authority })).status).toBe(200);
    });

    it("serves the same host in another letter case", async () => {
      expect((await send(app, "GET", "/members", { host: authority.toUpperCase() })).status).toBe(200);
    });

    it.each([
      ["another host", () => "evil.example"],
      ["another name of the same machine", (port: string) => `localhost:${port}`],
      ["the same host without the port", () => "127.0.0.1"],
      ["the same host with another port", (port: string) => `127.0.0.1:${Number(port) + 1}`],
    ])("refuses %s with 403 FORBIDDEN and no data", async (_label, host) => {
      const port = new URL(app.baseUrl).port;
      await send(app, "POST", "/members", { ...JSON_HEADERS, host: authority }, JSON.stringify({ name: "Ada" }));

      const answer = await send(app, "GET", "/members", { host: host(port) });

      expect(answer.status).toBe(403);
      expect(JSON.parse(answer.body)).toEqual({
        defined: false,
        code: "FORBIDDEN",
        status: 403,
        message: "Request refused",
      });
      expect(answer.body).not.toContain("Ada");
    });
  });

  describe("cross-site", () => {
    it.each(["GET", "POST"])("refuses a foreign Origin on %s and stores nothing", async (method) => {
      const before = await countMembers();

      const answer = await send(
        app,
        method,
        "/members",
        { ...JSON_HEADERS, origin: "https://evil.example" },
        method === "POST" ? JSON.stringify({ name: "Mallory" }) : undefined,
      );

      expect(answer.status).toBe(403);
      expect(JSON.parse(answer.body)).toMatchObject({ code: "FORBIDDEN", defined: false });
      expect(await countMembers()).toBe(before);
    });

    it.each(["GET", "POST"])("refuses Sec-Fetch-Site: cross-site on %s and stores nothing", async (method) => {
      const before = await countMembers();

      const answer = await send(
        app,
        method,
        "/members",
        { ...JSON_HEADERS, "sec-fetch-site": "cross-site" },
        method === "POST" ? JSON.stringify({ name: "Mallory" }) : undefined,
      );

      expect(answer.status).toBe(403);
      expect(await countMembers()).toBe(before);
    });

    it("refuses the Origin null", async () => {
      expect((await send(app, "GET", "/members", { origin: "null" })).status).toBe(403);
    });

    it("serves the API's own Origin", async () => {
      expect((await send(app, "GET", "/members", { origin: `http://${authority}` })).status).toBe(200);
    });

    it.each(["same-origin", "same-site", "none"])("serves Sec-Fetch-Site: %s", async (value) => {
      expect((await send(app, "GET", "/members", { "sec-fetch-site": value })).status).toBe(200);
    });

    it("serves a request with neither header, also a create", async () => {
      const created = await send(app, "POST", "/members", JSON_HEADERS, JSON.stringify({ name: "Ada" }));

      expect(created.status).toBe(201);
      expect(await countMembers()).toBe(1);
    });
  });

  it("answers a refusal with the security headers", async () => {
    const answer = await send(app, "GET", "/members", { host: "evil.example" });

    expect(answer.headers["x-content-type-options"]).toBe("nosniff");
    expect(answer.headers["content-security-policy"]).toBeDefined();
  });

  it("does not count a refused request against the rate limit", async () => {
    for (let index = 0; index < 150; index += 1) await send(app, "GET", "/members", { origin: "https://evil.example" });

    expect((await send(app, "GET", "/members", {})).status).toBe(200);
  });
});
