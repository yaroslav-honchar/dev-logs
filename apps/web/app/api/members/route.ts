import { memberListInputSchema, memberPageSchema } from "@packages/contract";

import { ApiFailureMapper, callApi, respondWith } from "../../../src/shared/api";

export const GET = async (request: Request) => {
  const input = memberListInputSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));

  if (!input.success) return respondWith({ ok: false, error: ApiFailureMapper.fromIssues(input.error.issues) });
  return respondWith(await callApi(async (client) => memberPageSchema.parse(await client.members.list(input.data))));
};
