import { ContainerModule } from "inversify";

import { TasksRepository } from "./tasks.repository";
import { TasksRouter } from "./tasks.router";
import { TasksService } from "./tasks.service";

export const tasksModule = new ContainerModule(({ bind }) => {
  bind(TasksRepository).toSelf().inSingletonScope();
  bind(TasksService).toSelf().inSingletonScope();
  bind(TasksRouter).toSelf().inSingletonScope();
});
