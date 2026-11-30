"use server";

import { type TaskCreateRequest, taskCreateInputSchema } from "@packages/contract";

import type { BffResult } from "../../../shared/bff";
import type { TaskCreateReply } from "../model/task-create-reply";

import { ApiFailureMapper, callApi } from "../../../shared/api";
import { TaskCreateReplies } from "./task-create.server";

export const createTaskAction = async (request: TaskCreateRequest): Promise<BffResult<TaskCreateReply>> => {
  const input = taskCreateInputSchema.safeParse(request);

  if (!input.success) return { ok: false, error: ApiFailureMapper.fromIssues(input.error.issues) };
  return callApi((client) => TaskCreateReplies.request(client, input.data));
};
