import type { RequestHandler } from "express";

import { inject, injectable } from "inversify";

import { ConfigService } from "../../config/config.service";
import { ErrorResponseBuilder } from "../errors/error-response.builder";
import { ERROR_FORBIDDEN } from "../errors/errors.constants";
import { REQUEST_CROSS_SITE_VALUE, REQUEST_ORIGIN_SCHEME } from "./middleware.constants";

@injectable()
export class RequestOriginMiddleware {
  readonly handler: RequestHandler;

  constructor(
    @inject(ConfigService) config: ConfigService,
    @inject(ErrorResponseBuilder) builder: ErrorResponseBuilder,
  ) {
    const authority = this.authority(config.get("API_HOST"), config.get("API_PORT"));
    const origin = `${REQUEST_ORIGIN_SCHEME}://${authority}`;

    this.handler = (request, response, next) => {
      const isOwnHost = request.headers.host?.toLowerCase() === authority;
      const requestOrigin = request.headers.origin;
      const isForeignOrigin = requestOrigin !== undefined && requestOrigin.toLowerCase() !== origin;
      const isCrossSite = request.headers["sec-fetch-site"] === REQUEST_CROSS_SITE_VALUE;
      if (isOwnHost && !isForeignOrigin && !isCrossSite) {
        next();
        return;
      }

      response.status(ERROR_FORBIDDEN.status).json(builder.build(ERROR_FORBIDDEN));
    };
  }

  // As written in `Host`: lower case, an IPv6 address in brackets.
  private authority(host: string, port: number): string {
    const name = host.toLowerCase();

    return `${name.includes(":") ? `[${name}]` : name}:${port}`;
  }
}
