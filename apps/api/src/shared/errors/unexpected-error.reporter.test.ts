import { ORPCError } from "@packages/contract/server";
import { describe, expect, it } from "vitest";

import { LoggerService } from "../logger/logger.service";
import { ErrorLogSerializer } from "./error-log.serializer";
import { UnexpectedErrorReporter } from "./unexpected-error.reporter";

class RecordingLogger extends LoggerService {
  readonly entries: { fields: object; message: string }[] = [];

  override error(fields: object, message: string): void {
    this.entries.push({ fields, message });
  }
}

describe("UnexpectedErrorReporter", () => {
  function create(): { reporter: UnexpectedErrorReporter; logger: RecordingLogger } {
    const logger = new RecordingLogger();
    return { reporter: new UnexpectedErrorReporter(logger, new ErrorLogSerializer()), logger };
  }

  it("takes contract errors below 500 as expected and everything else as unexpected", () => {
    const { reporter } = create();

    expect(reporter.isUnexpected(new ORPCError("NOT_FOUND"))).toBe(false);
    expect(reporter.isUnexpected(new ORPCError("BAD_REQUEST", { cause: new SyntaxError("x") }))).toBe(false);
    expect(reporter.isUnexpected(new ORPCError("INTERNAL_SERVER_ERROR"))).toBe(true);
    expect(reporter.isUnexpected(new RangeError("x"))).toBe(true);
    expect(reporter.isUnexpected("text")).toBe(true);
  });

  it("logs an unexpected failure once through the serializer and rethrows it from the interceptor", async () => {
    const { reporter, logger } = create();
    const failure = new RangeError("SECRET");

    await expect(reporter.interceptor({ context: { requestId: "req-0" }, next: () => Promise.reject(failure) })).rejects.toBe(failure);

    expect(logger.entries).toHaveLength(1);
    expect(JSON.stringify(logger.entries[0])).toContain("RangeError");
    expect(JSON.stringify(logger.entries[0])).not.toContain("SECRET");
  });

  it("puts the request id from the context into the entry", async () => {
    const { reporter, logger } = create();

    await expect(
      reporter.interceptor({ context: { requestId: "req-1" }, next: () => Promise.reject(new RangeError("x")) }),
    ).rejects.toBeInstanceOf(RangeError);

    expect(logger.entries[0]?.fields).toMatchObject({ requestId: "req-1" });
  });

  it("does not log an expected failure and passes a result through", async () => {
    const { reporter, logger } = create();
    const expected = new ORPCError("NOT_FOUND");

    await expect(reporter.interceptor({ context: { requestId: "req-0" }, next: () => Promise.reject(expected) })).rejects.toBe(expected);
    await expect(reporter.interceptor({ context: { requestId: "req-0" }, next: () => Promise.resolve(7) })).resolves.toBe(7);

    expect(logger.entries).toHaveLength(0);
  });
});
