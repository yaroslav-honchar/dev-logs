import { ContainerModule } from "inversify";

import { CLOCK_TOKEN } from "./clock.tokens";
import { SystemClock } from "./system-clock";

export const clockModule = new ContainerModule(({ bind }) => {
  bind(CLOCK_TOKEN).to(SystemClock).inSingletonScope();
});
