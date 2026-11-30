"use server";

import { type TaskByIdInput, taskByIdInputSchema } from "@packages/contract";

import type { BffResult } from "../../../shared/bff";

import { ApiFailureMapper, callApi } from "../../../shared/api";

export const deleteTaskAction = async (request: TaskByIdInput): Promise<BffResult<null>> => {
  const input = taskByIdInputSchema.safeParse(request);

  if (!input.success) return { ok: false, error: ApiFailureMapper.fromIssues(input.error.issues) };
  return callApi(async (client) => {
    await client.tasks.delete(input.data);
    return null;
  });
};
