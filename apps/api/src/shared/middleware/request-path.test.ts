import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { TestApp } from "../testing/test-app";

const MEMBER_NAME_MAX_LENGTH = 40;

// The whole request path (guard, oRPC, validation, services, a temp SQLite file).
describe("request path of the composed app", () => {
  let app: TestApp;
  let baseUrl: string;

  beforeEach(async () => {
    app = await TestApp.start();
    baseUrl = app.baseUrl;
  });

  afterEach(() => app.stop());

  function createMember(name: string, contentType = "application/json"): Promise<Response> {
    return fetch(`${baseUrl}/members`, {
      method: "POST",
      headers: { "content-type": contentType },
      body: JSON.stringify({ name }),
    });
  }

  async function issuePaths(response: Response): Promise<string[]> {
    const body = (await response.json()) as { data?: { issues?: { path: (string | number)[] }[] } };
    return (body.data?.issues ?? []).map((issue) => issue.path.join("."));
  }

  describe("Content-Type spelling", () => {
    it.each(["APPLICATION/JSON", "Application/Json; charset=UTF-8"])("parses %s as JSON", async (contentType) => {
      const response = await createMember("Ada", contentType);

      expect(response.status).toBe(201);
      expect(await response.json()).toMatchObject({ name: "Ada" });
    });

    it.each(["application/jsonx", "text/plain"])("still answers 415 to %s", async (contentType) => {
      expect((await createMember("Ada", contentType)).status).toBe(415);
    });
  });

  describe("member name", () => {
    it.each([["empty", ""], ["blank", "   "], ["too long", "a".repeat(MEMBER_NAME_MAX_LENGTH + 1)]])(
      "refuses a %s name with 400 naming name",
      async (_label, name) => {
        const response = await createMember(name);

        expect(response.status).toBe(400);
        expect(await issuePaths(response)).toContain("name");
      },
    );

    it("accepts a name of the maximum length", async () => {
      const response = await createMember("a".repeat(MEMBER_NAME_MAX_LENGTH));

      expect(response.status).toBe(201);
    });
  });

  describe("search", () => {
    it.each(["/tasks", "/members"])("refuses control characters on %s with 400 naming search", async (path) => {
      for (const search of ["\u0000zzz", "a\u001fb", "a\u007fb"]) {
        const response = await fetch(`${baseUrl}${path}?search=${encodeURIComponent(search)}`);

        expect(response.status).toBe(400);
        expect(await issuePaths(response)).toContain("search");
      }
    });

    it.each(["/tasks", "/members"])("still answers a normal search on %s", async (path) => {
      expect((await fetch(`${baseUrl}${path}?search=zzz`)).status).toBe(200);
    });
  });
});
