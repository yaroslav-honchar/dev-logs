import { describe, expect, it } from "vitest";

import { BffRequestError } from "./bff.errors";
import { createBffFailure, toBffFailure } from "./bff.failures";

describe("toBffFailure", () => {
  it("keeps the failure of a failed request", () => {
    const failure = createBffFailure("TOO_MANY_REQUESTS");

    expect(toBffFailure(new BffRequestError(failure))).toBe(failure);
  });

  it("hides anything else behind INTERNAL", () => {
    expect(toBffFailure(new TypeError("boom"))).toEqual(createBffFailure("INTERNAL"));
    expect(toBffFailure("x")).toEqual(createBffFailure("INTERNAL"));
  });
});
