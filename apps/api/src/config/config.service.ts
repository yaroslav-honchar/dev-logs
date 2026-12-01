import { inject, injectable } from "inversify";
import { resolve } from "node:path";

import type { ConfigSource, ConfigValues } from "./config.types";

import { CONFIG_REPO_ROOT } from "./config.constants";
import { ConfigValidationError } from "./config.errors";
import { configSchema } from "./config.schema";
import { CONFIG_SOURCE_TOKEN } from "./config.tokens";

@injectable()
export class ConfigService {
  private readonly values: ConfigValues;

  constructor(@inject(CONFIG_SOURCE_TOKEN) source: ConfigSource) {
    const parsed = configSchema.safeParse(source);
    if (!parsed.success) {
      throw new ConfigValidationError(
        parsed.error.issues.map((issue) => `${String(issue.path[0])}: ${issue.message}`),
      );
    }

    this.values = Object.freeze({
      ...parsed.data,
      DATABASE_PATH: resolve(CONFIG_REPO_ROOT, parsed.data.DATABASE_PATH),
    });
  }

  get<Key extends keyof ConfigValues>(key: Key): ConfigValues[Key] {
    return this.values[key];
  }
}
