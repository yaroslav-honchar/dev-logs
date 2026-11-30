import { taskStatusSchema } from "@packages/contract";
import { describe, expect, it } from "vitest";

import { TASK_STATUS_ACCENTS } from "./task.accents";
import { TASK_STATUS_LABELS } from "./task.labels";
import { TASK_STATUS_ORDER } from "./task.statuses";

describe("TASK_STATUS_ORDER", () => {
  it("puts blocked first, then todo, in progress and done", () => {
    expect(TASK_STATUS_ORDER).toEqual(["blocked", "todo", "in-progress", "done"]);
  });

  it("has exactly the four statuses the board's four column hooks are written for", () => {
    expect(TASK_STATUS_ORDER).toHaveLength(4);
  });

  it("holds every status of the contract once, each with a word and an accent of its own colour", () => {
    expect([...TASK_STATUS_ORDER].sort()).toEqual([...taskStatusSchema.options].sort());
    expect(TASK_STATUS_LABELS.blocked).toBe("Blocked");
    const inks = TASK_STATUS_ORDER.map((status) => TASK_STATUS_ACCENTS[status].ink);

    expect(new Set(inks).size).toBe(TASK_STATUS_ORDER.length);
  });
});
