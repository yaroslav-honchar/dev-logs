import { ContainerModule } from "inversify";

import { ClientErrorHandler } from "./client-error.handler";
import { ErrorHandlerMiddleware } from "./error-handler.middleware";
import { NotFoundMiddleware } from "./not-found.middleware";
import { RateLimitMiddleware } from "./rate-limit.middleware";
import { RequestGuardMiddleware } from "./request-guard.middleware";
import { RequestLoggerMiddleware } from "./request-logger.middleware";
import { RequestOriginMiddleware } from "./request-origin.middleware";
import { SecurityHeadersMiddleware } from "./security-headers.middleware";

export const middlewareModule = new ContainerModule(({ bind }) => {
  bind(RequestLoggerMiddleware).toSelf().inSingletonScope();
  bind(SecurityHeadersMiddleware).toSelf().inSingletonScope();
  bind(RateLimitMiddleware).toSelf().inSingletonScope();
  bind(RequestOriginMiddleware).toSelf().inSingletonScope();
  bind(RequestGuardMiddleware).toSelf().inSingletonScope();
  bind(NotFoundMiddleware).toSelf().inSingletonScope();
  bind(ClientErrorHandler).toSelf().inSingletonScope();
  bind(ErrorHandlerMiddleware).toSelf().inSingletonScope();
});
