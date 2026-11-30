import { afterEach, describe, expect, it } from "vitest";

import { TestApp } from "../testing/test-app";
import { AI_RATE_LIMIT_MAX_REQUESTS, AI_ROUTE_PREFIX } from "./middleware.constants";

const FORWARDED_HEADER = "x-forwarded-for";

// The stricter limit of the AI routes. Any path under the prefix is counted, matched or not, so the test needs no
// model and no AI route: the limiter runs before routing.
describe("AI rate limit", () => {
  let app: TestApp | undefined;

  afterEach(async () => {
    await app?.stop();
    app = undefined;
  });

  const aiRequest = (baseUrl: string, address: string) =>
    fetch(`${baseUrl}${AI_ROUTE_PREFIX}/limit-probe`, { method: "POST", headers: { [FORWARDED_HEADER]: address } });

  it("answers the 11th request of one address within a minute with the usual 429 and serves the first 10", async () => {
    app = await TestApp.start();

    const statuses: number[] = [];
    for (let index = 0; index < AI_RATE_LIMIT_MAX_REQUESTS; index += 1) {
      statuses.push((await aiRequest(app.baseUrl, "203.0.113.1")).status);
    }
    const limited = await aiRequest(app.baseUrl, "203.0.113.1");

    expect(statuses.every((status) => status !== 429)).toBe(true);
    expect(limited.status).toBe(429);
    expect(await limited.json()).toMatchObject({ defined: false, code: "TOO_MANY_REQUESTS", status: 429 });
  });

  it("counts per address: another address is still served", async () => {
    app = await TestApp.start();
    for (let index = 0; index <= AI_RATE_LIMIT_MAX_REQUESTS; index += 1) await aiRequest(app.baseUrl, "203.0.113.1");

    expect((await aiRequest(app.baseUrl, "203.0.113.2")).status).not.toBe(429);
  });

  it("leaves the other routes alone: they are served after the AI limit is hit", async () => {
    app = await TestApp.start();
    for (let index = 0; index <= AI_RATE_LIMIT_MAX_REQUESTS; index += 1) await aiRequest(app.baseUrl, "203.0.113.1");

    const tasks = await fetch(`${app.baseUrl}/tasks`, { headers: { [FORWARDED_HEADER]: "203.0.113.1" } });

    expect(tasks.status).toBe(200);
  });

  it("does not count other routes towards the AI limit", async () => {
    app = await TestApp.start();
    for (let index = 0; index < AI_RATE_LIMIT_MAX_REQUESTS + 5; index += 1) {
      await fetch(`${app.baseUrl}/tasks`, { headers: { [FORWARDED_HEADER]: "203.0.113.1" } });
    }

    expect((await aiRequest(app.baseUrl, "203.0.113.1")).status).not.toBe(429);
  });
});
