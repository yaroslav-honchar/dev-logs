import { memberParamsSchema } from "@packages/contract";

import { ApiFailureMapper, callApi, respondWith } from "../../../../src/shared/api";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const input = memberParamsSchema.safeParse(await params);
  if (!input.success) return respondWith({ ok: false, error: ApiFailureMapper.fromIssues(input.error.issues) });
  return respondWith(await callApi((client) => client.members.get({ params: input.data })));
}
