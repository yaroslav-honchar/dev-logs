import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";

import { TaskSubtasksQuery, taskKeys } from "../../../entities/task";
import { createBffFailure } from "../../../shared/bff";
import { TaskDeleteRefresh } from "./task-delete.refresh";

const ID = "0190f0a0-0000-7000-8000-000000000010";
const OTHER_ID = "0190f0a0-0000-7000-8000-000000000011";
const FAILED = { ok: false, error: createBffFailure("UNAVAILABLE") } as const;

const filledClient = () => {
  const client = new QueryClient();

  client.setQueryData(taskKeys.detail(ID), { id: ID });
  client.setQueryData(TaskSubtasksQuery.key(ID), { data: [] });
  client.setQueryData(TaskSubtasksQuery.key(OTHER_ID), { data: [] });
  return client;
};

const isInvalidated = (client: QueryClient, key: readonly unknown[]): boolean => {
  return client.getQueryState(key)?.isInvalidated === true;
};

describe("TaskDeleteRefresh.after", () => {
  it("leaves every cached task untouched after a failed delete", async () => {
    const client = filledClient();

    await TaskDeleteRefresh.after(client, FAILED, ID);

    expect(isInvalidated(client, taskKeys.detail(ID))).toBe(false);
    expect(isInvalidated(client, TaskSubtasksQuery.key(ID))).toBe(false);
  });

  it("keeps the deleted task's subtasks out of the refresh and refreshes the other lists", async () => {
    const client = filledClient();

    await TaskDeleteRefresh.after(client, { ok: true, data: null }, ID);

    expect(isInvalidated(client, TaskSubtasksQuery.key(ID))).toBe(false);
    expect(isInvalidated(client, TaskSubtasksQuery.key(OTHER_ID))).toBe(true);
    expect(isInvalidated(client, taskKeys.detail(ID))).toBe(true);
  });
});
