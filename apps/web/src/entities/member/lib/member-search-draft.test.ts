import { describe, expect, it } from "vitest";

import { MemberSearchDraft } from "./member-search-draft";

describe("MemberSearchDraft.toSearch", () => {
  it("trims the typed text", () => {
    expect(MemberSearchDraft.toSearch("  ann ")).toBe("ann");
  });

  it("sends nothing for blank text", () => {
    expect(MemberSearchDraft.toSearch("   ")).toBeUndefined();
    expect(MemberSearchDraft.toSearch("")).toBeUndefined();
  });
});
