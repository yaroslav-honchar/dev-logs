import type { RequestHandler } from "express";
import type { ServerResponse } from "node:http";
import type { SerializedRequest } from "pino";

import { inject, injectable } from "inversify";
import { randomUUID } from "node:crypto";
import { pinoHttp } from "pino-http";

import { LoggerService } from "../logger/logger.service";

@injectable()
export class RequestLoggerMiddleware {
  readonly handler: RequestHandler;

  constructor(@inject(LoggerService) logger: LoggerService) {
    this.handler = pinoHttp({
      logger: logger.pino,
      genReqId: () => randomUUID(),
      // Only method, path and status: no headers, no query string, no body.
      serializers: {
        req: (request: SerializedRequest) => ({
          id: request.id,
          method: request.method,
          path: request.url.split("?")[0],
        }),
        res: (response: ServerResponse) => ({ statusCode: response.statusCode }),
      },
    });
  }
}
