import type { MemberListRequest } from "@packages/contract";

import { memberListInputSchema } from "@packages/contract";
import { useQuery } from "@tanstack/react-query";

import { memberKeys } from "../model";
import { fetchMember, fetchMemberPage } from "./member.requests";

export const useMembers = (request: MemberListRequest = {}) => {
  const input = memberListInputSchema.parse(request);

  return useQuery({
    queryKey: memberKeys.list(input),
    queryFn: ({ signal }) => fetchMemberPage(input, signal),
  });
};

export const useMember = (id: string) => {
  return useQuery({
    queryKey: memberKeys.detail(id),
    queryFn: ({ signal }) => fetchMember(id, signal),
  });
};
