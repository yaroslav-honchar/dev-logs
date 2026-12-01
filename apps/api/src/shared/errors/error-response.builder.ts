import { injectable } from "inversify";

import type { ErrorDefinition } from "./errors.types";

// The error body every client gets, the one oRPC writes for its own errors: `defined` is false because these failures
// are not declared in the contract; `data` is omitted when there is none (as oRPC's JSON does).
export interface ErrorResponseBody {
  readonly defined: boolean;
  readonly code: string;
  readonly status: number;
  readonly message: string;
  readonly data?: unknown;
}

// The one place that builds that body for every answer that does not come from oRPC.
@injectable()
export class ErrorResponseBuilder {
  build(definition: ErrorDefinition, data?: unknown): ErrorResponseBody {
    const { code, status, message } = definition;

    return data === undefined
      ? { defined: false, code, status, message }
      : { defined: false, code, status, message, data };
  }
}
