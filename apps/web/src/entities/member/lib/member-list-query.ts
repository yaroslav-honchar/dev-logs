import type { MemberListInput } from "@packages/contract";

export const buildMemberListQuery = (input: MemberListInput): string => {
  const query = new URLSearchParams({
    page: String(input.page),
    perPage: String(input.perPage),
    sortKey: input.sortKey,
    sortOrder: input.sortOrder,
  });

  if (input.search !== undefined) query.set("search", input.search);
  return query.toString();
};
