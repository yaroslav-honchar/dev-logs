"use server";

import { type Task, type TaskUpdateRequest, taskSchema, taskUpdateInputSchema } from "@packages/contract";

import type { BffResult } from "../../../shared/bff";

import { ApiFailureMapper, callApi } from "../../../shared/api";

export const editTaskAction = async (request: TaskUpdateRequest): Promise<BffResult<Task>> => {
  const input = taskUpdateInputSchema.safeParse(request);

  if (!input.success) return { ok: false, error: ApiFailureMapper.fromIssues(input.error.issues) };
  return callApi(async (client) => taskSchema.parse(await client.tasks.update(input.data)));
};
