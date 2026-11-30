import { resolve } from "node:path";

// Used only by the loader (next.config.ts and scripts): import.meta.dirname does not exist in the bundled server code.
export const CONFIG_REPO_ROOT = resolve(import.meta.dirname, "../../../../..");
export const CONFIG_ENV_FILE_NAME = ".env";
