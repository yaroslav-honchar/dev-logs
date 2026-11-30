import { memberParamsSchema, memberSchema } from "@packages/contract";

import { ApiFailureMapper, callApi, respondWith } from "../../../../src/shared/api";

export const GET = async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const input = memberParamsSchema.safeParse(await params);

  if (!input.success) return respondWith({ ok: false, error: ApiFailureMapper.fromIssues(input.error.issues) });
  return respondWith(
    await callApi(async (client) => memberSchema.parse(await client.members.get({ params: input.data }))),
  );
};
