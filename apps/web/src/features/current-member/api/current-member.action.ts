"use server";

import { memberIdSchema } from "@packages/contract";
import { cookies } from "next/headers";

import type { BffResult } from "../../../shared/bff";

import { ApiFailureMapper } from "../../../shared/api";
import { CurrentMemberCookie } from "../lib";

export const chooseMemberAction = async (memberId: string): Promise<BffResult<string>> => {
  const id = memberIdSchema.safeParse(memberId);

  if (!id.success) return { ok: false, error: ApiFailureMapper.fromIssues(id.error.issues) };
  CurrentMemberCookie.write(await cookies(), id.data);
  return { ok: true, data: id.data };
};
