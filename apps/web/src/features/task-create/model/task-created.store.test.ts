import type { Task } from "@packages/contract";

import { beforeEach, describe, expect, it } from "vitest";

import { useTaskCreatedStore } from "./task-created.store";

const task = (id: string) => ({ id, title: id }) as Task;

describe("useTaskCreatedStore", () => {
  beforeEach(() => useTaskCreatedStore.getState().reset());

  it("holds nothing at first", () => {
    expect(useTaskCreatedStore.getState().created).toBeUndefined();
  });

  it("holds the last saved task and counts each creation, also of the same task", () => {
    useTaskCreatedStore.getState().announce(task("a"));
    useTaskCreatedStore.getState().announce(task("a"));

    expect(useTaskCreatedStore.getState().created).toEqual({ task: task("a"), sequence: 2 });
  });

  it("starts counting again after a reset", () => {
    useTaskCreatedStore.getState().announce(task("a"));
    useTaskCreatedStore.getState().reset();
    useTaskCreatedStore.getState().announce(task("b"));

    expect(useTaskCreatedStore.getState().created?.sequence).toBe(1);
  });
});
