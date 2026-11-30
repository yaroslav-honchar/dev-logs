// Validates the web configuration before `next dev` starts, with the same validator as next.config.ts.
import { ConfigValidationError } from "../src/shared/config/config.errors";
import { loadConfig } from "../src/shared/config/config.loader";

try {
  loadConfig();
} catch (error) {
  if (!(error instanceof ConfigValidationError)) throw error;
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}
