import { taskPageSchema } from "@packages/contract";
import { cookies } from "next/headers";

import { TaskListQuery } from "../../../src/entities/task";
import { CurrentMemberCookie } from "../../../src/features/current-member";
import { ApiFailureMapper, callApi, respondWith } from "../../../src/shared/api";

export const GET = async (request: Request) => {
  const memberId = CurrentMemberCookie.read(await cookies());
  const input = TaskListQuery.readRequest(Object.fromEntries(new URL(request.url).searchParams), memberId);

  if (!input.success) return respondWith({ ok: false, error: ApiFailureMapper.fromIssues(input.issues) });
  return respondWith(await callApi(async (client) => taskPageSchema.parse(await client.tasks.list(input.data))));
};
