import type { ErrorRequestHandler } from "express";

import { inject, injectable } from "inversify";

import { ErrorResponseBuilder } from "../errors/error-response.builder";
import { ERROR_INTERNAL_SERVER } from "../errors/errors.constants";
import { UnexpectedErrorReporter } from "../errors/unexpected-error.reporter";

// Registered after the routes, so it replaces Express's own final handler (which prints the error to stderr and sends
// its text outside production). Catches what happens outside oRPC, including rejected async middleware.
@injectable()
export class ErrorHandlerMiddleware {
  readonly handler: ErrorRequestHandler;

  constructor(
    @inject(ErrorResponseBuilder) builder: ErrorResponseBuilder,
    @inject(UnexpectedErrorReporter) reporter: UnexpectedErrorReporter,
  ) {
    // Express recognises an error handler by its four parameters, `next` included.
    this.handler = (error: unknown, request, response, _next) => {
      reporter.report(error, request.id);

      if (response.headersSent) {
        // Too late for a body; closing the connection is the only honest answer left.
        response.destroy();
        return;
      }

      response.status(ERROR_INTERNAL_SERVER.status).json(builder.build(ERROR_INTERNAL_SERVER));
    };
  }
}
