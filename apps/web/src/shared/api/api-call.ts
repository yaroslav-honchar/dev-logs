import type { ApiClient } from "@packages/contract/client";

import type { BffResult } from "../bff";

import { getApiClient } from "./api-client";
import { ApiFailureMapper } from "./api-failure.mapper";
import { API_CALL_TIMEOUT_MS } from "./api.constants";

class ApiTimeoutError extends Error {}

// Every API call of the web server goes through here and turns every failure into a safe result. The request's own
// headers are never copied: the call sends no forwarded address, so the API counts the web server's address.
// A call that does not answer in time ends as a failure that is not an API answer, so it maps to UNAVAILABLE.
export const callApi = async <Data>(call: (client: ApiClient) => Promise<Data>): Promise<BffResult<Data>> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new ApiTimeoutError()), API_CALL_TIMEOUT_MS);
  });

  try {
    return { ok: true, data: await Promise.race([call(getApiClient()), timeout]) };
  } catch (error) {
    return { ok: false, error: ApiFailureMapper.fromError(error) };
  } finally {
    clearTimeout(timer);
  }
};
