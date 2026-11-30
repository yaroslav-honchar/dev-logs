import { memberCreateInputSchema } from "@packages/contract";

import { MEMBER_CREATE_HINT_EMPTY, MEMBER_CREATE_HINT_TOO_LONG } from "../config/member-create.constants";

// The same rule as the API (trimmed, 1 to 40 characters), asked of the contract schema; the API stays the real check.
export class MemberNameHint {
  static check(name: string): string | undefined {
    const result = memberCreateInputSchema.safeParse({ name });

    if (result.success) return undefined;
    return result.error.issues.some((issue) => issue.code === "too_big") ? MEMBER_CREATE_HINT_TOO_LONG : MEMBER_CREATE_HINT_EMPTY;
  }
}
