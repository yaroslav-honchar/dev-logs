import { Container } from "inversify";

import { appModule } from "./app.module";
import { configModule } from "./config/config.module";
import { dbModule } from "./db/db.module";
import { aiModule } from "./modules/ai";
import { membersModule } from "./modules/members";
import { tasksModule } from "./modules/tasks";
import { clockModule } from "./shared/clock/clock.module";
import { errorsModule } from "./shared/errors/errors.module";
import { loggerModule } from "./shared/logger/logger.module";
import { middlewareModule } from "./shared/middleware/middleware.module";

export function createContainer(): Container {
  const container = new Container();

  container.load(
    configModule,
    dbModule,
    clockModule,
    errorsModule,
    loggerModule,
    middlewareModule,
    tasksModule,
    membersModule,
    aiModule,
    appModule,
  );

  return container;
}
