import { ContainerModule } from "inversify";

import { AppFactory } from "./app";

export const appModule = new ContainerModule(({ bind }) => {
  bind(AppFactory).toSelf().inSingletonScope();
});
