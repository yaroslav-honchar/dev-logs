import { Container } from "inversify";

import { appModule } from "./app.module";
import { configModule } from "./config/config.module";
import { dbModule } from "./db/db.module";
import { loggerModule } from "./shared/logger/logger.module";
import { middlewareModule } from "./shared/middleware/middleware.module";

export function createContainer(): Container {
  const container = new Container();
  container.load(configModule, dbModule, loggerModule, middlewareModule, appModule);
  return container;
}
