import type { ReqId } from "pino-http";

export interface ErrorDefinition {
  readonly code: string;
  readonly status: number;
  readonly message: string;
}

// The oRPC context of every call: filled by `app.ts` with the id the request logger generated, read by the
// unexpected-error reporter so its log entry matches the request line.
export interface ApiContext {
  readonly requestId: ReqId;
}
