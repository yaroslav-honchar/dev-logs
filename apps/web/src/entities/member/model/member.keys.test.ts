import { memberListInputSchema } from "@packages/contract";
import { describe, expect, it } from "vitest";

import { memberKeys } from "./member.keys";

describe("memberKeys", () => {
  it("nests list and detail keys under the entity key", () => {
    const input = memberListInputSchema.parse({});

    expect(memberKeys.list(input).slice(0, 2)).toEqual(memberKeys.lists());
    expect(memberKeys.detail("m1").slice(0, 2)).toEqual(memberKeys.details());
    expect(memberKeys.lists()[0]).toBe(memberKeys.all[0]);
  });

  it("gives equal keys to raw inputs that mean one request", () => {
    const first = memberListInputSchema.parse({ page: "2", search: "  " });
    const second = memberListInputSchema.parse({ page: 2 });

    expect(memberKeys.list(first)).toEqual(memberKeys.list(second));
  });

  it("gives different keys to different pages", () => {
    const first = memberListInputSchema.parse({ page: 1 });
    const second = memberListInputSchema.parse({ page: 2 });

    expect(memberKeys.list(first)).not.toEqual(memberKeys.list(second));
  });
});
