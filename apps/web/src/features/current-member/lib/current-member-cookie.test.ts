import { describe, expect, it } from "vitest";

import { CURRENT_MEMBER_COOKIE_MAX_AGE_SECONDS, CURRENT_MEMBER_COOKIE_NAME } from "../config/current-member.constants";
import { CurrentMemberCookie } from "./current-member-cookie";

const MEMBER_ID = "0190f0a0-0000-7000-8000-000000000001";

const jarWith = (value: string | undefined) => {
  const isStored = value !== undefined;

  return { get: (name: string) => (name === CURRENT_MEMBER_COOKIE_NAME && isStored ? { value } : undefined) };
};

describe("CurrentMemberCookie", () => {
  it("reads the stored member id", () => {
    expect(CurrentMemberCookie.read(jarWith(MEMBER_ID))).toBe(MEMBER_ID);
  });

  it.each([undefined, "", "not-a-uuid", `${MEMBER_ID}x`, "<script>"])("treats %j as nobody chosen", (value) => {
    expect(CurrentMemberCookie.read(jarWith(value))).toBeUndefined();
  });

  it("writes the id under the cookie name with the long-lived, site-wide, script-proof options", () => {
    const written: unknown[][] = [];

    CurrentMemberCookie.write({ set: (...args) => written.push(args) }, MEMBER_ID);

    expect(written).toEqual([[CURRENT_MEMBER_COOKIE_NAME, MEMBER_ID, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: CURRENT_MEMBER_COOKIE_MAX_AGE_SECONDS,
    }]]);
    expect(CURRENT_MEMBER_COOKIE_MAX_AGE_SECONDS).toBeGreaterThanOrEqual(60 * 60 * 24 * 30);
  });
});
