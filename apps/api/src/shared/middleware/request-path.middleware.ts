import type { RequestHandler } from "express";

import { inject, injectable } from "inversify";

import { ErrorResponseBuilder } from "../errors/error-response.builder";
import { ERROR_ROUTE_NOT_FOUND } from "../errors/errors.constants";

const PATH_PROBE_ORIGIN = "http://path.invalid";

// Express matches a mount (`/ai`) on the raw path, while oRPC routes on the path as a URL parser reads it: dot segments
// resolved (`/./ai/x`, `/x/../ai/x`, `/%2e/ai/x` all become `/ai/x`). A request whose raw path is not already in that
// form could so reach a route behind a limiter that never saw it. Such a request is a plain 404: no client sends one.
@injectable()
export class RequestPathMiddleware {
  readonly handler: RequestHandler;

  constructor(@inject(ErrorResponseBuilder) builder: ErrorResponseBuilder) {
    this.handler = (request, response, next) => {
      if (this.isCanonical(request.originalUrl)) {
        next();
        return;
      }

      response.status(ERROR_ROUTE_NOT_FOUND.status).json(builder.build(ERROR_ROUTE_NOT_FOUND));
    };
  }

  private isCanonical(originalUrl: string): boolean {
    const rawPath = originalUrl.split("?")[0] ?? "";

    try {
      return new URL(`${PATH_PROBE_ORIGIN}${originalUrl}`).pathname === rawPath;
    } catch {
      return false;
    }
  }
}
