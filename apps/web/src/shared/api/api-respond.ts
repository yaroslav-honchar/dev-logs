import type { BffResult } from "../bff";

import { ApiFailureMapper } from "./api-failure.mapper";

export const respondWith = <Data>(result: BffResult<Data>): Response => {
  if (result.ok) return Response.json(result.data);
  return Response.json(result.error, { status: ApiFailureMapper.toStatus(result.error) });
};
