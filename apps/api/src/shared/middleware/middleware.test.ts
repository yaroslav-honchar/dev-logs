import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import express from "express";
import { afterEach, describe, expect, it } from "vitest";

import { ErrorResponseBuilder } from "../errors/error-response.builder";
import { RATE_LIMIT_MAX_REQUESTS } from "./middleware.constants";
import { RateLimitMiddleware } from "./rate-limit.middleware";
import { RequestGuardMiddleware } from "./request-guard.middleware";
import { SecurityHeadersMiddleware } from "./security-headers.middleware";

let server: Server | undefined;

async function start(...handlers: express.RequestHandler[]): Promise<string> {
  const app = express();
  app.use(...handlers);
  app.get("/ok", (_request, response) => void response.json({ ok: true }));

  const listening = app.listen(0, "127.0.0.1");
  server = listening;
  await new Promise((resolve) => listening.once("listening", resolve));

  return `http://127.0.0.1:${(listening.address() as AddressInfo).port}`;
}

afterEach(async () => {
  const closing = server;
  server = undefined;

  if (closing) {
    closing.closeAllConnections();
    await new Promise((resolve) => closing.close(resolve));
  }
});

describe("SecurityHeadersMiddleware", () => {
  it("denies framing, sets nosniff and hides the framework, also on a 404", async () => {
    const baseUrl = await start(new SecurityHeadersMiddleware().handler);

    for (const path of ["/ok", "/missing"]) {
      const { headers } = await fetch(baseUrl + path);
      expect(headers.get("x-content-type-options")).toBe("nosniff");
      expect(headers.get("x-frame-options")).toBe("DENY");
      // Express's own 404 page replaces the CSP header, so only X-Frame-Options is guaranteed there.
      if (path === "/ok") expect(headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
      expect(headers.get("x-powered-by")).toBeNull();
    }
  });
});

describe("RateLimitMiddleware", () => {
  it("answers 429 TOO_MANY_REQUESTS to the request after the limit and lets the earlier ones through", async () => {
    const baseUrl = await start(new RateLimitMiddleware(new ErrorResponseBuilder()).handler);

    for (let sent = 0; sent < RATE_LIMIT_MAX_REQUESTS; sent += 1) {
      expect((await fetch(`${baseUrl}/ok`)).status).toBe(200);
    }
    const limited = await fetch(`${baseUrl}/ok`);

    expect(limited.status).toBe(429);
    expect(await limited.json()).toMatchObject({ code: "TOO_MANY_REQUESTS", status: 429, defined: false });
  });
});

describe("RequestGuardMiddleware", () => {
  async function startGuarded(): Promise<string> {
    const baseUrl = await start(new RequestGuardMiddleware(new ErrorResponseBuilder()).handler);
    return baseUrl;
  }

  // The test app has no POST route, so a 404 from Express means the guard let the request pass.
  function send(baseUrl: string, headers: Record<string, string>, body: string | Uint8Array): Promise<Response> {
    return fetch(`${baseUrl}/ok`, { method: "POST", headers, body });
  }

  it("lets bodyless requests and JSON bodies through, parameters on the media type included", async () => {
    const baseUrl = await startGuarded();

    expect((await fetch(`${baseUrl}/ok`)).status).toBe(200);
    expect((await fetch(`${baseUrl}/ok`, { method: "POST" })).status).toBe(404);
    for (const type of ["application/json", "Application/JSON; charset=utf-8"]) {
      expect((await send(baseUrl, { "content-type": type }, "{}")).status).toBe(404);
    }
  });

  it("answers 415 to a body that is not JSON or has no media type", async () => {
    const baseUrl = await startGuarded();
    const refusals = [
      send(baseUrl, { "content-type": "application/x-www-form-urlencoded" }, "title=x"),
      send(baseUrl, { "content-type": "text/plain" }, "{}"),
      send(baseUrl, { "content-type": "application/jsonx" }, "{}"),
      send(baseUrl, {}, new Uint8Array([123, 125])),
    ];

    for (const refused of await Promise.all(refusals)) {
      expect(refused.status).toBe(415);
      expect(await refused.json()).toMatchObject({ code: "UNSUPPORTED_MEDIA_TYPE", status: 415, defined: false });
    }
  });
});
