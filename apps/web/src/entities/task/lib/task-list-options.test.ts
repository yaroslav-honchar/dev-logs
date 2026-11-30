import { describe, expect, it } from "vitest";

import { TASK_LIST_DEFAULT_OPTIONS, TaskListOptionsCodec } from "./task-list-options";

const MEMBER_ID = "0190a3c4-7b6e-7a41-8f2b-9c1d2e3f4a5b";

describe("TaskListOptionsCodec", () => {
  it("reads the defaults from an empty address: newest first, no filters", () => {
    expect(TaskListOptionsCodec.read(new URLSearchParams())).toEqual({
      page: 1,
      status: undefined,
      assignee: undefined,
      sortKey: "createdAt",
      sortOrder: "desc",
      search: undefined,
      period: "30",
    });
  });

  it("reads every option, with `mine` kept relative", () => {
    const params = new URLSearchParams({
      page: "2",
      status: "in-progress",
      assignee: "mine",
      sortKey: "priority",
      sortOrder: "asc",
      search: "  LOGIN ",
      period: "7",
    });

    expect(TaskListOptionsCodec.read(params)).toEqual({
      page: 2,
      status: "in-progress",
      assignee: "mine",
      sortKey: "priority",
      sortOrder: "asc",
      search: "LOGIN",
      period: "7",
    });
  });

  it.each(["unassigned", MEMBER_ID])("reads the assignee %s as it is", (assignee) => {
    expect(TaskListOptionsCodec.read(new URLSearchParams({ assignee })).assignee).toBe(assignee);
  });

  it.each([
    ["status", "waiting"],
    ["status", ""],
    ["page", "abc"],
    ["page", "0"],
    ["page", "-1"],
    ["sortKey", "title"],
    ["sortOrder", "up"],
    ["assignee", "someone"],
    ["assignee", ""],
    ["search", "a\u0000b"],
    ["period", "14"],
    ["period", ""],
    ["period", "30d"],
  ])("falls back to the default for the invalid %s %j, silently", (name, value) => {
    expect(TaskListOptionsCodec.read(new URLSearchParams({ [name]: value }))).toEqual(
      TaskListOptionsCodec.read(new URLSearchParams()),
    );
  });

  it("keeps the valid options when another one is invalid", () => {
    const options = TaskListOptionsCodec.read(new URLSearchParams({ status: "done", page: "x", sortKey: "nope" }));

    expect(options).toMatchObject({ status: "done", page: 1, sortKey: "createdAt" });
  });

  it("trims the search read from the address, and a blank one is no search", () => {
    expect(TaskListOptionsCodec.read(new URLSearchParams({ search: "  login " })).search).toBe("login");
    expect(TaskListOptionsCodec.read(new URLSearchParams("search=%20")).search).toBeUndefined();
    expect(TaskListOptionsCodec.read(new URLSearchParams({ search: "   " })).search).toBeUndefined();
  });

  it("falls back to no search for a search over the limit", () => {
    expect(TaskListOptionsCodec.read(new URLSearchParams({ search: "a".repeat(256) })).search).toBeUndefined();
  });

  it("leaves default options out of the address", () => {
    expect(TaskListOptionsCodec.write(TASK_LIST_DEFAULT_OPTIONS).toString()).toBe("");
  });

  it.each(["7", "90", "all"] as const)("writes the period %s and reads it back", (period) => {
    const query = TaskListOptionsCodec.write({ ...TASK_LIST_DEFAULT_OPTIONS, period });

    expect(query.toString()).toBe(`period=${period}`);
    expect(TaskListOptionsCodec.read(query).period).toBe(period);
  });

  it("leaves the default period 30 out of the address", () => {
    expect(TaskListOptionsCodec.write({ ...TASK_LIST_DEFAULT_OPTIONS, period: "30" }).has("period")).toBe(false);
  });

  it("leaves only the changed options in the address", () => {
    const query = TaskListOptionsCodec.write({ ...TASK_LIST_DEFAULT_OPTIONS, sortKey: "priority", status: "done" });

    expect(query.toString()).toBe("status=done&sortKey=priority");
  });

  it("writes and reads back every option, search with Ukrainian letters and an emoji included", () => {
    const options = {
      page: 3,
      status: "todo",
      assignee: MEMBER_ID,
      sortKey: "priority",
      sortOrder: "asc",
      search: "Вхід 🚀",
      period: "all",
    } as const;

    expect(TaskListOptionsCodec.read(TaskListOptionsCodec.write(options))).toEqual(options);
  });
});

describe("TaskListOptionsCodec, blocked", () => {
  it("reads blocked as a status", () => {
    expect(TaskListOptionsCodec.read(new URLSearchParams({ status: "blocked" })).status).toBe("blocked");
  });
});
