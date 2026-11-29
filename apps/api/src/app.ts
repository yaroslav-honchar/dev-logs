import type { Express } from "express";

import express from "express";
import { inject, injectable } from "inversify";

import { RequestLoggerMiddleware } from "./shared/middleware/request-logger.middleware";

@injectable()
export class AppFactory {
  constructor(@inject(RequestLoggerMiddleware) private readonly requestLogger: RequestLoggerMiddleware) {}

  create(): Express {
    const app = express();
    app.use(this.requestLogger.handler);
    return app;
  }
}
