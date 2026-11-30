"use server";

import { memberCreateInputSchema, type MemberCreateRequest } from "@packages/contract";

import type { BffResult } from "../../../shared/bff";
import type { MemberCreateReply } from "../model/member-create-reply";

import { ApiFailureMapper, callApi } from "../../../shared/api";
import { MemberCreateReplies } from "./member-create.server";

export const createMemberAction = async (request: MemberCreateRequest): Promise<BffResult<MemberCreateReply>> => {
  const input = memberCreateInputSchema.safeParse(request);

  if (!input.success) return { ok: false, error: ApiFailureMapper.fromIssues(input.error.issues) };
  return callApi((client) => MemberCreateReplies.request(client, input.data));
};
