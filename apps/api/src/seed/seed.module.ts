import { ContainerModule } from "inversify";

import { SeedService } from "./seed.service";

export const seedModule = new ContainerModule(({ bind }) => {
  bind(SeedService).toSelf().inSingletonScope();
});
