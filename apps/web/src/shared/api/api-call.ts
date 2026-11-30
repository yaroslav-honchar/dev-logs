import type { ApiClient } from "@packages/contract/client";

import type { BffResult } from "../bff";

import { getApiClient } from "./api-client";
import { ApiFailureMapper } from "./api-failure.mapper";

// Every API call of the web server goes through here and turns every failure into a safe result. The request's own
// headers are never copied: the call sends no forwarded address, so the API counts the web server's address.
export async function callApi<Data>(call: (client: ApiClient) => Promise<Data>): Promise<BffResult<Data>> {
  try {
    return { ok: true, data: await call(getApiClient()) };
  } catch (error) {
    return { ok: false, error: ApiFailureMapper.fromError(error) };
  }
}
