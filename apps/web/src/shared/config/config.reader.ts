import { ConfigService } from "./config.service";

// The environment is validated and completed from the root .env in next.config.ts before anything is served.
export const readConfig = (): ConfigService => {
  return new ConfigService(process.env);
};
