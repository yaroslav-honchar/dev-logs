import { describe, expect, it } from "vitest";

import { LikePattern } from "./db.like-pattern";

describe("LikePattern", () => {
  it("wraps plain text in wildcards", () => {
    expect(new LikePattern("ann").value).toBe("%ann%");
  });

  it("escapes the LIKE wildcards and the escape character", () => {
    expect(new LikePattern("100%_\\").value).toBe("%100\\%\\_\\\\%");
  });
});
