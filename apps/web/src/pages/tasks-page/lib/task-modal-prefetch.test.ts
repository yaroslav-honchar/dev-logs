import { describe, expect, it, vi } from "vitest";

import { TaskSubtasksQuery, taskKeys } from "../../../entities/task";

const ID = "0190a3c4-7b6e-7a41-8f2b-9c1d2e3f4a5b";
const TASK = {
  id: ID,
  title: "Task",
  description: "",
  status: "todo",
  priority: "medium",
  parent: null,
  assignee: null,
  estimateMinutes: null,
  subtaskCount: 0,
  subtaskDoneCount: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};
const PAGE = {
  data: [],
  meta: { page: 1, perPage: 100, itemCount: 0, pageCount: 0, hasPreviousPage: false, hasNextPage: false },
};

const calls = vi.hoisted(() => ({ get: vi.fn(), list: vi.fn() }));

vi.mock("../../../shared/api", () => ({
  callApi: async (call: (client: unknown) => Promise<unknown>) => {
    try {
      return { ok: true, data: await call({ tasks: { get: calls.get, list: calls.list } }) };
    } catch {
      return { ok: false, error: { code: "UNAVAILABLE", message: "down" } };
    }
  },
}));

const { TaskModalPrefetch } = await import("./task-modal-prefetch");

const keysOf = (state: Awaited<ReturnType<typeof TaskModalPrefetch.run>>): unknown[] => {
  return state.queries.map((query) => query.queryKey);
};

describe("TaskModalPrefetch.run", () => {
  it("fills the keys the modal reads, task and subtasks, under the same factories", async () => {
    calls.get.mockResolvedValue(TASK);
    calls.list.mockResolvedValue(PAGE);

    const state = await TaskModalPrefetch.run(new URLSearchParams({ task: ID }));

    expect(keysOf(state)).toEqual(expect.arrayContaining([taskKeys.detail(ID), TaskSubtasksQuery.key(ID)]));
    expect(calls.list).toHaveBeenCalledWith(TaskSubtasksQuery.toInput(ID));
  });

  it("leaves the cache empty when a read fails, so the modal asks itself", async () => {
    calls.get.mockRejectedValue(new Error("down"));
    calls.list.mockRejectedValue(new Error("down"));

    const state = await TaskModalPrefetch.run(new URLSearchParams({ task: ID }));

    expect(state.queries).toEqual([]);
  });

  it("fetches nothing without a valid task id", async () => {
    calls.get.mockClear();
    calls.list.mockClear();

    for (const params of [new URLSearchParams(), new URLSearchParams({ task: "not-an-id" })]) {
      expect((await TaskModalPrefetch.run(params)).queries).toEqual([]);
    }

    expect(calls.get).not.toHaveBeenCalled();
    expect(calls.list).not.toHaveBeenCalled();
  });
});
