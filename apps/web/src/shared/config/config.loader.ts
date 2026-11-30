import { resolve } from "node:path";

import { CONFIG_ENV_FILE_NAME, CONFIG_REPO_ROOT } from "./config.paths";
import { ConfigService } from "./config.service";

// Next reads only its own folder, so the repo-root .env is loaded here; variables already set win.
export const loadConfig = (envFile: string = resolve(CONFIG_REPO_ROOT, CONFIG_ENV_FILE_NAME)): ConfigService => {
  try {
    process.loadEnvFile(envFile);
  } catch (error) {
    // A missing .env is not a crash by itself: validation names the missing variables.
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }

  return new ConfigService(process.env);
};
