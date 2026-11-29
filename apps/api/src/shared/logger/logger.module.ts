import { ContainerModule } from "inversify";

import { LoggerService } from "./logger.service";

export const loggerModule = new ContainerModule(({ bind }) => {
  bind(LoggerService).toSelf().inSingletonScope();
});
