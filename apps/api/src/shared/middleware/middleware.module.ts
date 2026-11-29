import { ContainerModule } from "inversify";

import { RequestLoggerMiddleware } from "./request-logger.middleware";

export const middlewareModule = new ContainerModule(({ bind }) => {
  bind(RequestLoggerMiddleware).toSelf().inSingletonScope();
});
