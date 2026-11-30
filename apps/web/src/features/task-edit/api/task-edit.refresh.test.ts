import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";

import { TaskSubtasksQuery, taskKeys } from "../../../entities/task";
import { createBffFailure } from "../../../shared/bff";
import { TaskEditRefresh } from "./task-edit.refresh";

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

describe("TaskEditRefresh.after", () => {
  it("leaves every cached task untouched after a failed edit", async () => {
    const client = filledClient();

    await TaskEditRefresh.after(client, FAILED);

    expect(isInvalidated(client, taskKeys.detail(ID))).toBe(false);
    expect(isInvalidated(client, TaskSubtasksQuery.key(ID))).toBe(false);
  });

  it("refreshes every task key after a saved edit", async () => {
    const client = filledClient();

    await TaskEditRefresh.after(client, { ok: true, data: null });

    expect(isInvalidated(client, taskKeys.detail(ID))).toBe(true);
    expect(isInvalidated(client, TaskSubtasksQuery.key(ID))).toBe(true);
  });
});
