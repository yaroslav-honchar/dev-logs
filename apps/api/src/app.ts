import type { Express } from "express";

import { BodyLimitPlugin, OpenAPIHandler } from "@packages/contract/server";
import express from "express";
import { inject, injectable } from "inversify";

import type { ApiContext } from "./shared/errors/errors.types";

import { AiRouter } from "./modules/ai";
import { MembersRouter } from "./modules/members";
import { TasksRouter } from "./modules/tasks";
import { UnexpectedErrorReporter } from "./shared/errors/unexpected-error.reporter";
import { AiRateLimitMiddleware } from "./shared/middleware/ai-rate-limit.middleware";
import { ErrorHandlerMiddleware } from "./shared/middleware/error-handler.middleware";
import { AI_ROUTE_PREFIX, BODY_LIMIT_MAX_BYTES, FORWARDED_ADDRESS_TRUST } from "./shared/middleware/middleware.constants";
import { NotFoundMiddleware } from "./shared/middleware/not-found.middleware";
import { RateLimitMiddleware } from "./shared/middleware/rate-limit.middleware";
import { RequestGuardMiddleware } from "./shared/middleware/request-guard.middleware";
import { RequestLoggerMiddleware } from "./shared/middleware/request-logger.middleware";
import { RequestOriginMiddleware } from "./shared/middleware/request-origin.middleware";
import { RequestPathMiddleware } from "./shared/middleware/request-path.middleware";
import { SecurityHeadersMiddleware } from "./shared/middleware/security-headers.middleware";

@injectable()
export class AppFactory {
  constructor(
    @inject(RequestLoggerMiddleware) private readonly requestLogger: RequestLoggerMiddleware,
    @inject(SecurityHeadersMiddleware) private readonly securityHeaders: SecurityHeadersMiddleware,
    @inject(RequestOriginMiddleware) private readonly requestOrigin: RequestOriginMiddleware,
    @inject(RequestPathMiddleware) private readonly requestPath: RequestPathMiddleware,
    @inject(RateLimitMiddleware) private readonly rateLimit: RateLimitMiddleware,
    @inject(AiRateLimitMiddleware) private readonly aiRateLimit: AiRateLimitMiddleware,
    @inject(RequestGuardMiddleware) private readonly requestGuard: RequestGuardMiddleware,
    @inject(NotFoundMiddleware) private readonly notFound: NotFoundMiddleware,
    @inject(ErrorHandlerMiddleware) private readonly errorHandler: ErrorHandlerMiddleware,
    @inject(UnexpectedErrorReporter) private readonly errorReporter: UnexpectedErrorReporter,
    @inject(TasksRouter) private readonly tasksRouter: TasksRouter,
    @inject(MembersRouter) private readonly membersRouter: MembersRouter,
    @inject(AiRouter) private readonly aiRouter: AiRouter,
  ) {}

  create(): Express {
    const apiHandler = new OpenAPIHandler(
      { tasks: this.tasksRouter.router, members: this.membersRouter.router, ai: this.aiRouter.router },
      {
        plugins: [new BodyLimitPlugin({ maxBodySize: BODY_LIMIT_MAX_BYTES })],
        clientInterceptors: [this.errorReporter.interceptor],
      },
    );
    const app = express();

    app.set("trust proxy", FORWARDED_ADDRESS_TRUST);
    // The logger stays first so that every response, including 403 and 429, is logged; helmet comes right after it.
    // The host and cross-site check sits before the rate limit: a page on another site must not use up the limit
    // of the address the web server calls from.
    app.use(this.requestLogger.handler);
    app.use(this.securityHeaders.handler);
    app.use(this.requestOrigin.handler);
    // A path not in its normal form is refused before any limiter: they match the raw path, oRPC the normal one.
    app.use(this.requestPath.handler);
    app.use(this.rateLimit.handler);
    app.use(this.requestGuard.handler);
    // The stricter limit of the AI routes counts the same address. After the guard, so a request the guard refuses
    // (411, 415) never used the quota; other routes never reach it.
    app.use(AI_ROUTE_PREFIX, this.aiRateLimit.handler);
    // oRPC reads and validates the body itself, so there is no express.json() in front of it.
    app.use(async (request, response, next) => {
      const context: ApiContext = { requestId: request.id };

      const { matched } = await apiHandler.handle(request, response, { context });
      if (!matched) next();
    });
    // After the routes: anything unmatched is a JSON 404, anything thrown outside oRPC is a logged JSON 500.
    app.use(this.notFound.handler);
    app.use(this.errorHandler.handler);

    return app;
  }
}
