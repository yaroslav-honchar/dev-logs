import { MEMBER_MAX_NAME_LENGTH } from "@packages/contract";
import { describe, expect, it } from "vitest";

import { MEMBER_CREATE_HINT_EMPTY, MEMBER_CREATE_HINT_TOO_LONG } from "../config/member-create.constants";
import { MemberNameHint } from "./member-name-hint";

describe("MemberNameHint.check", () => {
  it("asks for a name when it is empty or only spaces", () => {
    expect(MemberNameHint.check("")).toBe(MEMBER_CREATE_HINT_EMPTY);
    expect(MemberNameHint.check("   \t ")).toBe(MEMBER_CREATE_HINT_EMPTY);
  });

  it("refuses a name longer than 40 characters", () => {
    expect(MemberNameHint.check("a".repeat(MEMBER_MAX_NAME_LENGTH + 1))).toBe(MEMBER_CREATE_HINT_TOO_LONG);
  });

  it("accepts a name of exactly 40 characters", () => {
    expect(MemberNameHint.check("a".repeat(MEMBER_MAX_NAME_LENGTH))).toBeUndefined();
  });

  it("counts the trimmed name, so padding does not push it over the limit", () => {
    expect(MemberNameHint.check(` ${"a".repeat(MEMBER_MAX_NAME_LENGTH)} `)).toBeUndefined();
  });

  it("accepts Ukrainian letters", () => {
    expect(MemberNameHint.check("Олена Шевченко")).toBeUndefined();
  });
});
