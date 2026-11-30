import type { RequestHandler } from "express";

import { rateLimit } from "express-rate-limit";
import { inject, injectable } from "inversify";

import { ErrorResponseBuilder } from "../errors/error-response.builder";
import { ERROR_TOO_MANY_REQUESTS } from "../errors/errors.constants";
import { RATE_LIMIT_MAX_REQUESTS, RATE_LIMIT_WINDOW_MS } from "./middleware.constants";

@injectable()
export class RateLimitMiddleware {
  readonly handler: RequestHandler;

  constructor(@inject(ErrorResponseBuilder) builder: ErrorResponseBuilder) {
    // Counted per `request.ip`: the forwarded user address from the local machine, else the connection's address
    // (the trust rule is `FORWARDED_ADDRESS_TRUST`, set in `AppFactory`).
    this.handler = rateLimit({
      windowMs: RATE_LIMIT_WINDOW_MS,
      limit: RATE_LIMIT_MAX_REQUESTS,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      statusCode: ERROR_TOO_MANY_REQUESTS.status,
      message: builder.build(ERROR_TOO_MANY_REQUESTS),
    });
  }
}
