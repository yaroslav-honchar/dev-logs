import { memberIdSchema } from "@packages/contract";

import { CURRENT_MEMBER_COOKIE_MAX_AGE_SECONDS, CURRENT_MEMBER_COOKIE_NAME } from "../config/current-member.constants";

interface CookieJar {
  get: (name: string) => { value: string } | undefined;
  set: (name: string, value: string, options: ReturnType<typeof CurrentMemberCookie.options>) => unknown;
}

// A view preference, not a security boundary: the cookie holds the member id and only the web server reads it.
export class CurrentMemberCookie {
  // A missing or malformed value means "nobody chosen yet".
  static read(jar: Pick<CookieJar, "get">): string | undefined {
    return memberIdSchema.safeParse(jar.get(CURRENT_MEMBER_COOKIE_NAME)?.value).data;
  }

  static write(jar: Pick<CookieJar, "set">, memberId: string): void {
    jar.set(CURRENT_MEMBER_COOKIE_NAME, memberId, CurrentMemberCookie.options());
  }

  static options() {
    return { httpOnly: true, sameSite: "lax", path: "/", maxAge: CURRENT_MEMBER_COOKIE_MAX_AGE_SECONDS } as const;
  }
}
