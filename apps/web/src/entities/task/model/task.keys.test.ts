import { taskListInputSchema } from "@packages/contract";
import { describe, expect, it } from "vitest";

import { taskKeys } from "./task.keys";

describe("taskKeys", () => {
  it("nests the list key under the entity key", () => {
    const input = taskListInputSchema.parse({});

    expect(taskKeys.list(input).slice(0, 2)).toEqual(taskKeys.lists());
    expect(taskKeys.lists()[0]).toBe(taskKeys.all[0]);
  });

  it("gives equal keys to raw inputs that mean one request", () => {
    const first = taskListInputSchema.parse({ page: "2", search: "  " });
    const second = taskListInputSchema.parse({ page: 2 });

    expect(taskKeys.list(first)).toEqual(taskKeys.list(second));
  });

  it("gives different keys to different statuses", () => {
    const first = taskListInputSchema.parse({ status: "todo" });
    const second = taskListInputSchema.parse({ status: "done" });

    expect(taskKeys.list(first)).not.toEqual(taskKeys.list(second));
  });

  it("nests the detail key under the entity key, apart from the lists", () => {
    expect(taskKeys.detail("a").slice(0, 2)).toEqual(taskKeys.details());
    expect(taskKeys.details()).not.toEqual(taskKeys.lists());
    expect(taskKeys.detail("a")).not.toEqual(taskKeys.detail("b"));
  });
});
