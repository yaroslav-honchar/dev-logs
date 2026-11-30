import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";

import { TaskSubtasksQuery, taskKeys } from "../../../entities/task";
import { createBffFailure } from "../../../shared/bff";
import { TaskCreateRefresh } from "./task-create.refresh";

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

describe("TaskCreateRefresh.after", () => {
  it("leaves every cached task untouched after a failed or refused create", async () => {
    for (const result of [FAILED, { ok: true, data: { kind: "too-deep" } }] as const) {
      const client = filledClient();

      await TaskCreateRefresh.after(client, result);

      expect(isInvalidated(client, taskKeys.detail(ID))).toBe(false);
      expect(isInvalidated(client, TaskSubtasksQuery.key(ID))).toBe(false);
    }
  });

  it("refreshes every task key after a create, also when the reply could not be read", async () => {
    const client = filledClient();

    await TaskCreateRefresh.after(client, { ok: true, data: { kind: "unreadable" } });

    expect(isInvalidated(client, taskKeys.detail(ID))).toBe(true);
    expect(isInvalidated(client, TaskSubtasksQuery.key(ID))).toBe(true);
  });
});
