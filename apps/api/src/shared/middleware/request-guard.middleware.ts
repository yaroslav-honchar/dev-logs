import type { RequestHandler } from "express";

import { inject, injectable } from "inversify";

import { ErrorResponseBuilder } from "../errors/error-response.builder";
import { ERROR_LENGTH_REQUIRED, ERROR_UNSUPPORTED_MEDIA_TYPE } from "../errors/errors.constants";
import { REQUEST_ALLOWED_MEDIA_TYPE } from "./middleware.constants";

// Headers only. 411: oRPC's body limit crashes the process on a chunked body.
// 415: a page on another site can send a form or `text/plain` without a preflight.
@injectable()
export class RequestGuardMiddleware {
  readonly handler: RequestHandler;

  constructor(@inject(ErrorResponseBuilder) builder: ErrorResponseBuilder) {
    this.handler = (request, response, next) => {
      if (request.headers["transfer-encoding"] !== undefined) {
        response.status(ERROR_LENGTH_REQUIRED.status).json(builder.build(ERROR_LENGTH_REQUIRED));
        return;
      }
      const length = Number(request.headers["content-length"] ?? 0);
      if (length > 0 && !this.isJson(request.headers["content-type"])) {
        response.status(ERROR_UNSUPPORTED_MEDIA_TYPE.status).json(builder.build(ERROR_UNSUPPORTED_MEDIA_TYPE));
        return;
      }
      next();
    };
  }

  private isJson(contentType: string | undefined): boolean {
    return contentType?.split(";")[0]?.trim().toLowerCase() === REQUEST_ALLOWED_MEDIA_TYPE;
  }
}
