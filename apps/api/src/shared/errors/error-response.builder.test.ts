import { describe, expect, it } from "vitest";

import { ErrorResponseBuilder } from "./error-response.builder";
import { ERROR_INTERNAL_SERVER, ERROR_ROUTE_NOT_FOUND, ERROR_TOO_MANY_REQUESTS } from "./errors.constants";

describe("ErrorResponseBuilder", () => {
  const builder = new ErrorResponseBuilder();

  it("builds the shape oRPC writes: defined, code, status and message", () => {
    expect(builder.build(ERROR_INTERNAL_SERVER)).toEqual({
      defined: false,
      code: "INTERNAL_SERVER_ERROR",
      status: 500,
      message: "Internal server error",
    });
    expect(builder.build(ERROR_ROUTE_NOT_FOUND)).toMatchObject({ code: "NOT_FOUND", status: 404 });
    expect(builder.build(ERROR_TOO_MANY_REQUESTS)).toMatchObject({ code: "TOO_MANY_REQUESTS", status: 429 });
  });

  it("leaves the data key out when there is no data, and keeps it when there is", () => {
    expect("data" in builder.build(ERROR_INTERNAL_SERVER)).toBe(false);
    expect(builder.build(ERROR_INTERNAL_SERVER, { field: "x" }).data).toEqual({ field: "x" });
  });
});
