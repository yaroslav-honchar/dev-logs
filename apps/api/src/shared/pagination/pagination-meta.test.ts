import { describe, expect, it } from "vitest";

import { PaginationMeta } from "./pagination-meta";

describe("PaginationMeta", () => {
  it("reports no pages for no items", () => {
    expect(new PaginationMeta({ page: 1, perPage: 10, itemCount: 0 })).toEqual({
      page: 1,
      perPage: 10,
      itemCount: 0,
      pageCount: 0,
      hasPreviousPage: false,
      hasNextPage: false,
    });
  });

  it("rounds the page count up", () => {
    expect(new PaginationMeta({ page: 1, perPage: 2, itemCount: 5 }).pageCount).toBe(3);
    expect(new PaginationMeta({ page: 1, perPage: 5, itemCount: 5 }).pageCount).toBe(1);
  });

  it("has a next page only before the last one and a previous page only after the first", () => {
    const flags = (page: number) => {
      const { hasPreviousPage, hasNextPage } = new PaginationMeta({ page, perPage: 2, itemCount: 5 });
      return [hasPreviousPage, hasNextPage];
    };

    expect([flags(1), flags(2), flags(3), flags(4)]).toEqual([
      [false, true],
      [true, true],
      [true, false],
      [true, false],
    ]);
  });
});
