import type { ConfigSource, WebConfig } from "./config.types";

import {
  CONFIG_API_URL_LOOPBACK_HOSTS,
  CONFIG_API_URL_LOOPBACK_MESSAGE,
  CONFIG_API_URL_MESSAGE,
  CONFIG_API_URL_VARIABLE,
  CONFIG_REQUIRED_MESSAGE,
} from "./config.constants";
import { ConfigValidationError } from "./config.errors";

export class ConfigService {
  private readonly config: WebConfig;

  constructor(source: ConfigSource) {
    const problems: string[] = [];
    const apiUrl = ConfigService.readApiUrl(source[CONFIG_API_URL_VARIABLE], problems);
    if (problems.length > 0 || apiUrl === undefined) throw new ConfigValidationError(problems);
    this.config = { apiUrl };
  }

  get<Key extends keyof WebConfig>(key: Key): WebConfig[Key] {
    return this.config[key];
  }

  // Problems name the variable and the reason, never the value.
  private static readApiUrl(value: string | undefined, problems: string[]): string | undefined {
    if (value === undefined || value === "") {
      problems.push(`${CONFIG_API_URL_VARIABLE} ${CONFIG_REQUIRED_MESSAGE}`);
      return undefined;
    }
    const url = URL.parse(value);
    if (url === null || url.protocol !== "http:" || url.port === "" || url.pathname !== "/") {
      problems.push(`${CONFIG_API_URL_VARIABLE} ${CONFIG_API_URL_MESSAGE}`);
      return undefined;
    }
    if (!CONFIG_API_URL_LOOPBACK_HOSTS.includes(url.hostname)) {
      problems.push(`${CONFIG_API_URL_VARIABLE} ${CONFIG_API_URL_LOOPBACK_MESSAGE}`);
      return undefined;
    }
    return url.origin;
  }
}
