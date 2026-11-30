import type { ConfigSource, WebConfig } from "./config.types";

import {
  CONFIG_API_URL_LOOPBACK_HOSTS,
  CONFIG_API_URL_LOOPBACK_MESSAGE,
  CONFIG_API_URL_MESSAGE,
  CONFIG_API_URL_PATH_MESSAGE,
  CONFIG_API_URL_PORT_MESSAGE,
  CONFIG_API_URL_SCHEME_MESSAGE,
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
    const reason = ConfigService.apiUrlProblem(url);

    if (reason !== undefined || url === null) {
      problems.push(`${CONFIG_API_URL_VARIABLE} ${reason ?? CONFIG_API_URL_MESSAGE}`);
      return undefined;
    }

    return url.origin;
  }

  // The first part that is wrong, so the message says which one to fix.
  private static apiUrlProblem(url: URL | null): string | undefined {
    if (url === null) return CONFIG_API_URL_MESSAGE;
    if (url.protocol !== "http:") return CONFIG_API_URL_SCHEME_MESSAGE;
    if (url.port === "") return CONFIG_API_URL_PORT_MESSAGE;
    if (url.pathname !== "/") return CONFIG_API_URL_PATH_MESSAGE;
    if (!CONFIG_API_URL_LOOPBACK_HOSTS.includes(url.hostname)) return CONFIG_API_URL_LOOPBACK_MESSAGE;
    return undefined;
  }
}
