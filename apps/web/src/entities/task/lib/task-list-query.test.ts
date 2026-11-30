import { taskListInputSchema } from "@packages/contract";
import { describe, expect, it } from "vitest";

import { taskKeys } from "../model";
import { TASK_LIST_DEFAULT_OPTIONS } from "./task-list-options";
import { TaskListQuery } from "./task-list-query";
import { TaskPeriods } from "./task-period";

const VIEWER_ID = "0190a3c4-7b6e-7a41-8f2b-9c1d2e3f4a5b";
const OTHER_ID = "0190a3c4-7b6e-7a41-8f2b-9c1d2e3f4a5c";

describe("TaskListQuery", () => {
  it("sends `mine` as it is, never a member id", () => {
    const query = new URLSearchParams(TaskListQuery.toQuery({ ...TASK_LIST_DEFAULT_OPTIONS, assignee: "mine" }));

    expect(query.get("assigneeId")).toBe("mine");
    expect(query.toString()).not.toContain(VIEWER_ID);
  });

  it("resolves `mine` to the member of the cookie", () => {
    const resolved = TaskListQuery.resolveMine({ assigneeId: "mine", page: "2" }, VIEWER_ID);

    expect(resolved).toEqual({ assigneeId: VIEWER_ID, page: "2" });
  });

  it("answers nothing for `mine` without a member", () => {
    expect(TaskListQuery.resolveMine({ assigneeId: "mine" }, undefined)).toBeUndefined();
  });

  const untouched: Record<string, string>[] = [{}, { assigneeId: "unassigned" }, { assigneeId: OTHER_ID }];

  it.each(untouched)("leaves %j as it is", (record) => {
    expect(TaskListQuery.resolveMine(record, VIEWER_ID)).toEqual(record);
    expect(TaskListQuery.resolveMine(record, undefined)).toEqual(record);
  });

  it("gives `mine` of a viewer and that viewer chosen by id one input", () => {
    const mine = TaskListQuery.toInput({ ...TASK_LIST_DEFAULT_OPTIONS, assignee: "mine" }, VIEWER_ID);
    const chosen = TaskListQuery.toInput({ ...TASK_LIST_DEFAULT_OPTIONS, assignee: VIEWER_ID }, OTHER_ID);

    expect(mine).toEqual(chosen);
  });

  it("keys the query by the input the API receives with the period instead of the date", () => {
    const options = { ...TASK_LIST_DEFAULT_OPTIONS, assignee: "mine", page: 2, period: "90" } as const;
    const { createdFrom, ...input } = TaskListQuery.toInput(options, VIEWER_ID);

    expect(createdFrom).toBeDefined();
    expect(TaskListQuery.key(options, VIEWER_ID)).toEqual(taskKeys.list({ ...input, period: "90" }));
    expect(TaskListQuery.key(options, VIEWER_ID)).toEqual(
      TaskListQuery.key({ ...options, assignee: VIEWER_ID }, OTHER_ID),
    );
  });

  it("gives the same key at any moment, so the server prefetch and the browser agree", () => {
    const options = { ...TASK_LIST_DEFAULT_OPTIONS, period: "7" } as const;

    expect(TaskListQuery.key(options, VIEWER_ID)).toEqual(TaskListQuery.key(options, VIEWER_ID));
    expect(JSON.stringify(TaskListQuery.key(options, VIEWER_ID))).not.toContain("createdFrom");
  });

  it("gives each period its own key", () => {
    const keys = ["7", "30", "90", "all"].map((period) =>
      JSON.stringify(TaskListQuery.key({ ...TASK_LIST_DEFAULT_OPTIONS, period: period as "7" }, VIEWER_ID)));

    expect(new Set(keys).size).toBe(4);
  });

  it("sends the period to the web server, never a date", () => {
    const query = new URLSearchParams(TaskListQuery.toQuery({ ...TASK_LIST_DEFAULT_OPTIONS, period: "90" }));

    expect(query.get("period")).toBe("90");
    expect(query.has("createdFrom")).toBe(false);
  });

  it("computes the date for the API from the period with the given clock", () => {
    const now = new Date("2026-11-30T15:45:10.123Z");

    expect(TaskListQuery.toInput({ ...TASK_LIST_DEFAULT_OPTIONS, period: "7" }, VIEWER_ID, now).createdFrom).toBe(
      TaskPeriods.createdFrom("7", now),
    );
    expect(TaskListQuery.toInput({ ...TASK_LIST_DEFAULT_OPTIONS, period: "all" }, VIEWER_ID, now).createdFrom)
      .toBeUndefined();
  });

  it("gives `mine` of two viewers two inputs", () => {
    const options = { ...TASK_LIST_DEFAULT_OPTIONS, assignee: "mine" };

    expect(TaskListQuery.toInput(options, VIEWER_ID)).not.toEqual(TaskListQuery.toInput(options, OTHER_ID));
  });

  it("round-trips through the list schema, search with Ukrainian letters and an emoji included", () => {
    const options = { ...TASK_LIST_DEFAULT_OPTIONS, page: 2, status: "done", search: "Вхід 🚀", sortKey: "priority" } as const;
    const query = Object.fromEntries(new URLSearchParams(TaskListQuery.toQuery(options)));

    expect(taskListInputSchema.parse(query)).toMatchObject({ page: 2, status: "done", search: "Вхід 🚀", sortKey: "priority" });
  });

  it("leaves the filters out when there are none", () => {
    const query = new URLSearchParams(TaskListQuery.toQuery(TASK_LIST_DEFAULT_OPTIONS));

    expect([query.has("status"), query.has("assigneeId"), query.has("search")]).toEqual([false, false, false]);
  });

  describe("readRequest", () => {
    it("asks for the member of the cookie when the browser sent `mine`", () => {
      const request = TaskListQuery.readRequest({ assigneeId: "mine" }, VIEWER_ID);

      expect(request).toMatchObject({ success: true, data: { assigneeId: VIEWER_ID } });
    });

    it("fails for `mine` without a member", () => {
      const request = TaskListQuery.readRequest({ assigneeId: "mine" }, undefined);

      expect(request).toEqual({ success: false, issues: [{ path: ["assigneeId"], message: "No current member" }] });
    });

    it("passes a member id sent by the browser as a plain filter, whatever the cookie says", () => {
      const request = TaskListQuery.readRequest({ assigneeId: OTHER_ID }, VIEWER_ID);

      expect(request).toMatchObject({ success: true, data: { assigneeId: OTHER_ID } });
    });

    it("needs no member for a list without `mine`", () => {
      expect(TaskListQuery.readRequest({ page: "2" }, undefined)).toMatchObject({ success: true, data: { page: 2 } });
    });

    it("computes `createdFrom` from the period of the request, and a missing period is 30 days", () => {
      const now = new Date("2026-11-30T15:45:10.123Z");

      expect(TaskListQuery.readRequest({ period: "7" }, undefined, now)).toMatchObject({
        success: true,
        data: { createdFrom: "2026-11-23T00:00:00.000Z" },
      });
      expect(TaskListQuery.readRequest({}, undefined, now)).toMatchObject({
        success: true,
        data: { createdFrom: "2026-10-31T00:00:00.000Z" },
      });
    });

    it("asks for no date for the period all", () => {
      const request = TaskListQuery.readRequest({ period: "all" }, undefined);

      expect(request.success && request.data.createdFrom).toBeUndefined();
    });

    it("refuses an unknown period naming it", () => {
      expect(TaskListQuery.readRequest({ period: "14" }, undefined)).toEqual({
        success: false,
        issues: [{ path: ["period"], message: "Unknown period" }],
      });
    });

    it("ignores a date sent by the browser: the period decides", () => {
      const now = new Date("2026-11-30T15:45:10.123Z");
      const request = TaskListQuery.readRequest({ period: "all", createdFrom: "2020-01-01T00:00:00.000Z" }, undefined, now);

      expect(request.success && request.data.createdFrom).toBeUndefined();
    });

    it("fails with the issues of the schema for an invalid value", () => {
      const request = TaskListQuery.readRequest({ page: "0" }, VIEWER_ID);

      expect(request.success).toBe(false);
    });
  });
});
