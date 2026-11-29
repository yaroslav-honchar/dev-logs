import type { RequestHandler } from "express";

import { inject, injectable } from "inversify";

import { ErrorResponseBuilder } from "../errors/error-response.builder";
import { ERROR_ROUTE_NOT_FOUND } from "../errors/errors.constants";

// Last in the chain: any route no handler took, whatever the method, answers in the common error shape (not the
// framework's HTML page, which would also replace the security headers' CSP).
@injectable()
export class NotFoundMiddleware {
  readonly handler: RequestHandler;

  constructor(@inject(ErrorResponseBuilder) builder: ErrorResponseBuilder) {
    this.handler = (_request, response) => {
      response.status(ERROR_ROUTE_NOT_FOUND.status).json(builder.build(ERROR_ROUTE_NOT_FOUND));
    };
  }
}
