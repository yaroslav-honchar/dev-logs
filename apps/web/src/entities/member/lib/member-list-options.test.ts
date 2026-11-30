import { describe, expect, it } from "vitest";

import { MemberListOptionsCodec } from "./member-list-options";

describe("MemberListOptionsCodec", () => {
  it("reads the defaults from an empty address", () => {
    expect(MemberListOptionsCodec.read(new URLSearchParams())).toEqual({ page: 1, search: undefined });
  });

  it("reads a page and a search with Ukrainian letters", () => {
    const params = new URLSearchParams({ page: "3", search: "  Олена " });

    expect(MemberListOptionsCodec.read(params)).toEqual({ page: 3, search: "Олена" });
  });

  it.each(["0", "-2", "abc", "1.5", ""])("falls back to page 1 for the invalid page %j", (page) => {
    expect(MemberListOptionsCodec.read(new URLSearchParams({ page, search: "Ann" }))).toEqual({ page: 1, search: "Ann" });
  });

  it("falls back to no search for an invalid or blank search", () => {
    expect(MemberListOptionsCodec.read(new URLSearchParams({ search: "a\u0000b", page: "2" }))).toEqual({ page: 2, search: undefined });
    expect(MemberListOptionsCodec.read(new URLSearchParams({ search: "   " })).search).toBeUndefined();
  });

  it("leaves default values out of the address", () => {
    expect(MemberListOptionsCodec.write({ page: 1 }).toString()).toBe("");
  });

  it("writes and reads back a page and a search", () => {
    const options = { page: 2, search: "Олена 🚀" };

    expect(MemberListOptionsCodec.read(MemberListOptionsCodec.write(options))).toEqual(options);
  });
});
