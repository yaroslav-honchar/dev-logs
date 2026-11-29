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
    // Counted per client address (the socket address: `trust proxy` stays off, the API sits behind the BFF).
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
