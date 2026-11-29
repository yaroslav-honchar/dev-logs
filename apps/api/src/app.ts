import type { Express } from "express";

import { OpenAPIHandler } from "@packages/contract/server";
import express from "express";
import { inject, injectable } from "inversify";

import { MembersRouter } from "./modules/members";
import { TasksRouter } from "./modules/tasks";
import { RequestLoggerMiddleware } from "./shared/middleware/request-logger.middleware";

@injectable()
export class AppFactory {
  constructor(
    @inject(RequestLoggerMiddleware) private readonly requestLogger: RequestLoggerMiddleware,
    @inject(TasksRouter) private readonly tasksRouter: TasksRouter,
    @inject(MembersRouter) private readonly membersRouter: MembersRouter,
  ) {}

  create(): Express {
    const apiHandler = new OpenAPIHandler({ tasks: this.tasksRouter.router, members: this.membersRouter.router });
    const app = express();
    app.use(this.requestLogger.handler);
    // oRPC reads and validates the body itself, so there is no express.json() in front of it.
    app.use(async (request, response, next) => {
      const { matched } = await apiHandler.handle(request, response);
      if (!matched) next();
    });
    return app;
  }
}
