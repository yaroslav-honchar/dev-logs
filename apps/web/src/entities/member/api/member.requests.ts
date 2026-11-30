import type { Member, MemberListInput, MemberPage } from "@packages/contract";

import { memberPageSchema, memberSchema } from "@packages/contract";

import { BFF_BASE_PATH, fetchBff } from "../../../shared/bff";
import { buildMemberListQuery } from "../lib";

export const fetchMemberPage = (input: MemberListInput, signal?: AbortSignal): Promise<MemberPage> => {
  return fetchBff(`${BFF_BASE_PATH}/members?${buildMemberListQuery(input)}`, (data) => memberPageSchema.parse(data), signal);
};

export const fetchMember = (id: string, signal?: AbortSignal): Promise<Member> => {
  return fetchBff(`${BFF_BASE_PATH}/members/${encodeURIComponent(id)}`, (data) => memberSchema.parse(data), signal);
};
