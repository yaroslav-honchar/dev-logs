import type { RequestHandler } from "express";

import { rateLimit } from "express-rate-limit";
import { inject, injectable } from "inversify";

import { ErrorResponseBuilder } from "../errors/error-response.builder";
import { ERROR_TOO_MANY_REQUESTS } from "../errors/errors.constants";
import { AI_RATE_LIMIT_MAX_REQUESTS, RATE_LIMIT_WINDOW_MS } from "./middleware.constants";

// The limit of the AI routes: same window, address rule and answer as the general limit, a lower number. It has its own
// counter, so AI requests also count towards the general limit and the other routes never count towards this one.
@injectable()
export class AiRateLimitMiddleware {
  readonly handler: RequestHandler;

  constructor(@inject(ErrorResponseBuilder) builder: ErrorResponseBuilder) {
    this.handler = rateLimit({
      windowMs: RATE_LIMIT_WINDOW_MS,
      limit: AI_RATE_LIMIT_MAX_REQUESTS,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      statusCode: ERROR_TOO_MANY_REQUESTS.status,
      message: builder.build(ERROR_TOO_MANY_REQUESTS),
    });
  }
}
