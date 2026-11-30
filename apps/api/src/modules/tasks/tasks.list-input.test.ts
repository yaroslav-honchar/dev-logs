import { taskListInputSchema } from "@packages/contract";
import { describe, expect, it } from "vitest";

describe("taskListInputSchema createdFrom", () => {
  it("leaves the option out by default", () => {
    expect(taskListInputSchema.parse({}).createdFrom).toBeUndefined();
  });

  it.each(["2026-01-01T10:30:00Z", "2026-01-01T10:30:00.123Z", "2026-01-01T12:30:00+02:00", "2999-01-01T00:00:00Z"])(
    "accepts the date-time %s, a future one included",
    (createdFrom) => {
      expect(taskListInputSchema.parse({ createdFrom }).createdFrom).toBe(createdFrom);
    },
  );

  it.each(["yesterday", "2026-13-45", "2026-01-01", "2026-01-01T10:30:00", "", "1700000000"])(
    "refuses %j with an issue on createdFrom",
    (createdFrom) => {
      const result = taskListInputSchema.safeParse({ createdFrom });

      expect(result.success).toBe(false);
      expect(result.error?.issues.map((issue) => issue.path)).toEqual([["createdFrom"]]);
    },
  );
});
