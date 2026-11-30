import { describe, expect, it } from "vitest";

import { TaskViews } from "./task-view";

const params = (query: string) => new URLSearchParams(query);

describe("TaskViews", () => {
  it("opens the board when the address has no view", () => {
    expect(TaskViews.read(params(""))).toBe("board");
    expect(TaskViews.read(params("status=done&period=7"))).toBe("board");
  });

  it("reads the list from view=list", () => {
    expect(TaskViews.read(params("view=list"))).toBe("list");
  });

  it.each(["", "kanban", "LIST", "board "])("falls back to the board, silently, for the view %j", (value) => {
    expect(TaskViews.read(params(`view=${encodeURIComponent(value)}`))).toBe("board");
  });

  it("writes the list and nothing for the board, keeping the other parameters", () => {
    expect(TaskViews.write(params("assignee=mine"), "list").toString()).toBe("assignee=mine&view=list");
    expect(TaskViews.write(params("assignee=mine&view=list"), "board").toString()).toBe("assignee=mine");
    expect(TaskViews.write(params(""), "board").toString()).toBe("");
  });

  it("does not change the parameters it is given", () => {
    const original = params("view=list");

    TaskViews.write(original, "board");
    expect(original.toString()).toBe("view=list");
  });
});
