import { ContainerModule } from "inversify";

import { DbAdapter } from "./db.adapter";

export const dbModule = new ContainerModule(({ bind }) => {
  bind(DbAdapter).toSelf().inSingletonScope();
});
