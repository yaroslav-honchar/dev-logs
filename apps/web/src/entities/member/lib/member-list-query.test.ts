import { memberListInputSchema } from "@packages/contract";
import { describe, expect, it } from "vitest";

import { buildMemberListQuery } from "./member-list-query";

describe("buildMemberListQuery", () => {
  it("round-trips through the list schema, search with Ukrainian letters and an emoji included", () => {
    const input = memberListInputSchema.parse({ page: 3, perPage: 20, search: "Олена 🚀" });
    const query = new URLSearchParams(buildMemberListQuery(input));

    expect(memberListInputSchema.parse(Object.fromEntries(query))).toEqual(input);
  });

  it("leaves search out when there is none", () => {
    const query = new URLSearchParams(buildMemberListQuery(memberListInputSchema.parse({})));

    expect(query.has("search")).toBe(false);
  });
});
