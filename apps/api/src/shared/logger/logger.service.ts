import type { Logger } from "pino";

import { injectable } from "inversify";
import { pino } from "pino";

import { LOGGER_LEVEL, LOGGER_REDACT_PATHS, LOGGER_REDACTED_VALUE } from "./logger.constants";

@injectable()
export class LoggerService {
  readonly pino: Logger = pino({
    level: LOGGER_LEVEL,
    redact: { paths: LOGGER_REDACT_PATHS, censor: LOGGER_REDACTED_VALUE },
  });

  info(fields: object, message: string): void {
    this.pino.info(fields, message);
  }

  error(fields: object, message: string): void {
    this.pino.error(fields, message);
  }
}
