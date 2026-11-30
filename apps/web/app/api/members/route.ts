import { memberListInputSchema } from "@packages/contract";

import { ApiFailureMapper, callApi, respondWith } from "../../../src/shared/api";

export async function GET(request: Request) {
  const input = memberListInputSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!input.success) return respondWith({ ok: false, error: ApiFailureMapper.fromIssues(input.error.issues) });
  return respondWith(await callApi((client) => client.members.list(input.data)));
}
