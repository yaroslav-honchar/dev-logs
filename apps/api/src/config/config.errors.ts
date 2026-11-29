import { CONFIG_INVALID_MESSAGE } from "./config.constants";

export class ConfigValidationError extends Error {
  constructor(readonly problems: readonly string[]) {
    super([CONFIG_INVALID_MESSAGE, ...problems.map((problem) => `  - ${problem}`)].join("\n"));
    this.name = "ConfigValidationError";
  }
}
