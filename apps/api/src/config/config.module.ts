import { ContainerModule } from "inversify";
import { resolve } from "node:path";

import { CONFIG_ENV_FILE_NAME, CONFIG_REPO_ROOT } from "./config.constants";
import { ConfigService } from "./config.service";
import { CONFIG_SOURCE_TOKEN } from "./config.tokens";

export const configModule = new ContainerModule(({ bind }) => {
  bind(CONFIG_SOURCE_TOKEN)
    .toDynamicValue(() => {
      try {
        process.loadEnvFile(resolve(CONFIG_REPO_ROOT, CONFIG_ENV_FILE_NAME));
      } catch (error) {
        // A missing .env is not a crash by itself: validation names the missing variables.
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
      return process.env;
    })
    .inSingletonScope();
  bind(ConfigService).toSelf().inSingletonScope();
});
