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
      // A 500 line gets no `err`: pino-http would invent an error with a stack for it, and the one error entry of the
      // failure is the reporter's (it carries the cause chain through the safe serializer).
      customErrorObject: (_request, _response, _error, value: Record<string, unknown>) => {
        const { err: _omitted, ...rest } = value;
        return rest;
      },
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
