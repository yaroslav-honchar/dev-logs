import { describe, expect, it } from "vitest";

import { ErrorLogSerializer } from "./error-log.serializer";
import { ERROR_LOG_MAX_CAUSES } from "./errors.constants";

class DrizzleQueryError extends Error {}

const SECRET = "insert into tasks (title) values (?) params: SECRET-TITLE";

describe("ErrorLogSerializer", () => {
  const serializer = new ErrorLogSerializer();

  it("keeps the kind, the codes of the error and of its cause chain, and the stack frames", () => {
    const driver = Object.assign(new Error(SECRET), { code: "ERR_SQLITE_ERROR", errcode: 1 });
    const failure = new DrizzleQueryError(`Failed query: ${SECRET}`, { cause: driver });

    const serialized = serializer.serialize(failure);

    expect(serialized.name).toBe("DrizzleQueryError");
    expect(serialized.causes).toEqual([{ name: "Error", code: "ERR_SQLITE_ERROR", errcode: 1 }]);
    expect(serialized.stack).toMatch(/^\s+at /);
  });

  it("never copies a message, not even through the stack's first line", () => {
    const failure = new Error(`line one ${SECRET}\nline two SECRET-DESCRIPTION`, { cause: new Error(SECRET) });

    const text = JSON.stringify(serializer.serialize(failure));

    expect(text).not.toContain("SECRET");
    expect(text).not.toContain("message");
  });

  it("reports a thrown non-error by type only", () => {
    expect(serializer.serialize("SECRET-TITLE")).toEqual({ name: "Non-error thrown (string)" });
  });

  it("follows a bounded number of causes", () => {
    let failure = new Error("last");
    for (let depth = 0; depth < ERROR_LOG_MAX_CAUSES + 3; depth += 1) failure = new Error("wrapper", { cause: failure });

    expect(serializer.serialize(failure).causes).toHaveLength(ERROR_LOG_MAX_CAUSES);
  });

  it("omits a code that is not a string or a number", () => {
    expect(serializer.serialize(Object.assign(new Error("x"), { code: { a: 1 } })).code).toBeUndefined();
  });
});
