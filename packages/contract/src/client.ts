// Client side of oRPC for the web server only: the browser must not import this entry point.
import type { ContractProcedure, ContractRouterClient } from "@orpc/contract";

import { ORPCError, createORPCClient } from "@orpc/client";
import { OpenAPILink } from "@orpc/openapi-client/fetch";

import type { ErrorTransportCode } from "./contracts/errors";

import { contract } from "./contract";

export { ORPCError, isDefinedError, safe } from "@orpc/client";
export type { SafeResult } from "@orpc/client";

export interface ApiClientContext {
  headers?: Record<string, string>;
}

export type ApiClient = ContractRouterClient<typeof contract, ApiClientContext>;

// The API refuses chunked bodies (411). oRPC hands over a `Request` whose body is a stream, and the patched `fetch` of
// the production Next server sends a stream chunked; reading it into bytes makes `fetch` send a `Content-Length`.
async function fetchBuffered(request: Request, init: RequestInit | undefined): Promise<Response> {
  const body = request.body === null ? undefined : await request.arrayBuffer();
  return fetch(request.url, {
    ...init,
    method: request.method,
    headers: request.headers,
    body,
    signal: request.signal,
  });
}

export function createApiClient(options: { url: string }): ApiClient {
  const link = new OpenAPILink<ApiClientContext>(contract, {
    url: options.url,
    headers: (request: { context: ApiClientContext }) => request.context.headers ?? {},
    fetch: fetchBuffered,
  });
  return createORPCClient(link);
}

// Every code the API answers with: declared per route in the contract (read from its error maps) or a transport code.
type ContractErrorCode<Node>
  = Node extends ContractProcedure<infer _Input, infer _Output, infer Errors, infer _Meta>
    ? Extract<keyof Errors, string>
    : Node extends object
      ? ContractErrorCode<Node[keyof Node]>
      : never;

export type ApiErrorCode = ContractErrorCode<typeof contract> | ErrorTransportCode;

export function hasErrorCode(error: unknown, code: ApiErrorCode): boolean {
  return error instanceof ORPCError && error.code === code;
}
