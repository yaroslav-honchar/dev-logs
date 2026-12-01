import { networkInterfaces } from "node:os";
import { afterEach, describe, expect, it } from "vitest";

import { TestApp } from "../testing/test-app";
import { RATE_LIMIT_MAX_REQUESTS } from "./middleware.constants";

const FORWARDED_HEADER = "x-forwarded-for";

function lanAddress(): string | undefined {
  return Object.values(networkInterfaces())
    .flat()
    .find((entry) => entry && entry.family === "IPv4" && !entry.internal)?.address;
}

// The per-address limit of the composed app, with and without a forwarded address.
describe("rate limit and the forwarded address", () => {
  let app: TestApp | undefined;

  afterEach(async () => {
    await app?.stop();
    app = undefined;
  });

  async function sendMany(baseUrl: string, count: number, forwardedFor: (index: number) => string | undefined) {
    const statuses: number[] = [];

    for (let index = 0; index < count; index += 1) {
      const forwarded = forwardedFor(index);
      const response = await fetch(`${baseUrl}/tasks`, { headers: forwarded ? { [FORWARDED_HEADER]: forwarded } : {} });

      statuses.push(response.status);
    }

    return statuses;
  }

  it("counts a forwarded address from the local machine: A limited after 100, B still served", async () => {
    app = await TestApp.start();

    const statuses = await sendMany(app.baseUrl, RATE_LIMIT_MAX_REQUESTS, () => "203.0.113.1");
    const limited = await fetch(`${app.baseUrl}/tasks`, { headers: { [FORWARDED_HEADER]: "203.0.113.1" } });
    const other = await fetch(`${app.baseUrl}/tasks`, { headers: { [FORWARDED_HEADER]: "203.0.113.2" } });

    expect(statuses.every((status) => status === 200)).toBe(true);
    expect(limited.status).toBe(429);
    expect(await limited.json()).toMatchObject({ code: "TOO_MANY_REQUESTS", status: 429, defined: false });
    expect(other.status).toBe(200);
  });

  it("counts a request without the header by the connection's own address", async () => {
    app = await TestApp.start();

    await sendMany(app.baseUrl, RATE_LIMIT_MAX_REQUESTS, () => undefined);

    expect((await fetch(`${app.baseUrl}/tasks`)).status).toBe(429);
    expect((await fetch(`${app.baseUrl}/tasks`, { headers: { [FORWARDED_HEADER]: "203.0.113.9" } })).status).toBe(200);
  });

  it("counts the right-most non-loopback address of a forwarded chain, the one the local web server added", async () => {
    app = await TestApp.start();

    await sendMany(app.baseUrl, RATE_LIMIT_MAX_REQUESTS, () => "198.51.100.1, 203.0.113.1");

    expect((await fetch(`${app.baseUrl}/tasks`, { headers: { [FORWARDED_HEADER]: "203.0.113.1" } })).status).toBe(429);
  });

  it("skips loopback entries at the right end of the chain", async () => {
    app = await TestApp.start();

    await sendMany(app.baseUrl, RATE_LIMIT_MAX_REQUESTS, () => "203.0.113.1, 127.0.0.1");

    expect((await fetch(`${app.baseUrl}/tasks`, { headers: { [FORWARDED_HEADER]: "203.0.113.1" } })).status).toBe(429);
    expect((await fetch(`${app.baseUrl}/tasks`, { headers: { [FORWARDED_HEADER]: "203.0.113.2" } })).status).toBe(200);
  });

  // A real non-loopback peer: the server listens on this machine's LAN address and is called on it.
  it.skipIf(lanAddress() === undefined)(
    "ignores the forwarded address from a non-loopback connection and counts the connection's own",
    async () => {
      app = await TestApp.start(lanAddress());

      const statuses = await sendMany(app.baseUrl, RATE_LIMIT_MAX_REQUESTS, (index) => `203.0.113.${index + 1}`);
      const limited = await fetch(`${app.baseUrl}/tasks`, { headers: { [FORWARDED_HEADER]: "203.0.113.200" } });

      expect(statuses.every((status) => status === 200)).toBe(true);
      expect(limited.status).toBe(429);
      expect(await limited.json()).toMatchObject({ code: "TOO_MANY_REQUESTS" });
    },
  );
});
