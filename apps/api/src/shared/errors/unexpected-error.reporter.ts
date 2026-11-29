import { ORPCError } from "@packages/contract/server";
import { inject, injectable } from "inversify";

import type { ApiContext } from "./errors.types";

import { LoggerService } from "../logger/logger.service";
import { ErrorLogSerializer } from "./error-log.serializer";
import { ERROR_LOG_MESSAGE } from "./errors.constants";

// Writes the one error log entry of an unexpected failure. Expected failures (contract errors, anything answered 4xx)
// are the client's doing and are not logged as errors.
@injectable()
export class UnexpectedErrorReporter {
  // For the oRPC handler's `clientInterceptors`: oRPC turns an unexpected error into a generic 500 itself, so the
  // Express error handler never sees it. Errors thrown while the body is decoded (malformed JSON) do not pass here.
  // The request id comes from the typed oRPC context (`ApiContext`), which `app.ts` fills.
  readonly interceptor = async <Result>(options: {
    context: ApiContext;
    next(): Promise<Result>;
  }): Promise<Result> => {
    try {
      return await options.next();
    } catch (error) {
      if (this.isUnexpected(error)) this.report(error, options.context.requestId);
      throw error;
    }
  };

  constructor(
    @inject(LoggerService) private readonly logger: LoggerService,
    @inject(ErrorLogSerializer) private readonly serializer: ErrorLogSerializer,
  ) {}

  isUnexpected(error: unknown): boolean {
    return !(error instanceof ORPCError) || error.status >= 500;
  }

  report(error: unknown, requestId?: ApiContext["requestId"]): void {
    this.logger.error({ requestId, error: this.serializer.serialize(error) }, ERROR_LOG_MESSAGE);
  }
}
