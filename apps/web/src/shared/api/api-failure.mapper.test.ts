import { ORPCError } from "@packages/contract/client";
import { describe, expect, it } from "vitest";

import { ApiFailureMapper } from "./api-failure.mapper";

const LEAKS = "Error: boom at /Users/dev/app/src/service.ts:42 http://127.0.0.1:4100/members SQLITE_ERROR";

describe("ApiFailureMapper.fromError", () => {
  it.each([
    ["NOT_FOUND", 404],
    ["TOO_MANY_REQUESTS", 429],
  ])("keeps the code %s and replaces the API message", (code, status) => {
    const failure = ApiFailureMapper.fromError(new ORPCError(code, { status, message: LEAKS }));

    expect(failure.code).toBe(code);
    expect(JSON.stringify(failure)).not.toMatch(/boom|Users|127\.0\.0\.1|SQLITE/);
  });

  it("maps a bad request to its field issues", () => {
    const failure = ApiFailureMapper.fromError(new ORPCError("BAD_REQUEST", {
      status: 400,
      data: { issues: [{ path: ["name"], message: "Too long" }, { nonsense: true }] },
    }));

    expect(failure).toMatchObject({ code: "BAD_REQUEST", issues: [{ path: "name", message: "The request is not valid." }] });
    expect(JSON.stringify(failure)).not.toContain("Too long");
  });

  it("answers UNAVAILABLE when the API cannot be reached", () => {
    const failure = ApiFailureMapper.fromError(new TypeError(LEAKS, { cause: { code: "ECONNREFUSED" } }));

    expect(failure.code).toBe("UNAVAILABLE");
    expect(JSON.stringify(failure)).not.toMatch(/boom|Users|127\.0\.0\.1|ECONNREFUSED/);
  });

  it.each(["INTERNAL_SERVER_ERROR", "MEMBER_NAME_TAKEN", "SIMILAR_MEMBERS", "FORBIDDEN", "PAYLOAD_TOO_LARGE", "SUBTASK_DEPTH", "SOMETHING_NEW"])(
    "hides the API code %s behind INTERNAL",
    (code) => {
      const failure = ApiFailureMapper.fromError(new ORPCError(code, { message: LEAKS, data: { secret: LEAKS } }));

      expect(failure).toEqual({ code: "INTERNAL", message: "Something went wrong." });
    },
  );

  it("does not pass extra data of codes that carry none", () => {
    const failure = ApiFailureMapper.fromError(new ORPCError("NOT_FOUND", { status: 404, data: { secret: LEAKS } }));

    expect(failure).toEqual({ code: "NOT_FOUND", message: "Not found." });
  });
});

describe("ApiFailureMapper.fromIssues", () => {
  it("joins the path of an issue", () => {
    const failure = ApiFailureMapper.fromIssues([{ path: ["body", "name"], message: "Required" }, { message: "Bad" }]);

    expect(failure.issues).toEqual([{ path: "body.name", message: "Required" }, { path: "", message: "Bad" }]);
  });
});

describe("ApiFailureMapper.toStatus", () => {
  it.each([
    ["BAD_REQUEST", 400],
    ["NOT_FOUND", 404],
    ["TOO_MANY_REQUESTS", 429],
    ["UNAVAILABLE", 503],
    ["INTERNAL", 500],
  ] as const)("answers %s with %i", (code, status) => {
    expect(ApiFailureMapper.toStatus({ code, message: "" })).toBe(status);
  });
});
