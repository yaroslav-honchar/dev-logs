import "reflect-metadata";

import { AppFactory } from "./app";
import { ConfigValidationError } from "./config/config.errors";
import { ConfigService } from "./config/config.service";
import { createContainer } from "./container";
import { DbAdapter } from "./db/db.adapter";
import { LoggerService } from "./shared/logger/logger.service";

async function main(): Promise<void> {
  const container = createContainer();
  try {
    const logger = container.get(LoggerService);
    const database = container.get(DbAdapter);
    const applied = await database.migrate();
    logger.info({ applied }, "Migrations applied");
    startServer(container.get(ConfigService), logger, container.get(AppFactory), database);
  } catch (error) {
    if (error instanceof ConfigValidationError) {
      // The logger is not usable before the configuration is valid, so the message goes straight to stderr.
      process.stderr.write(`${error.message}\n`);
    } else {
      container.get(LoggerService).error({ err: error }, "API failed to start");
    }
    process.exit(1);
  }
}

function startServer(
  config: ConfigService,
  logger: LoggerService,
  appFactory: AppFactory,
  database: DbAdapter,
): void {
  const host = config.get("API_HOST");
  const port = config.get("API_PORT");
  const server = appFactory.create().listen(port, host);

  server.once("listening", () => logger.info({ host, port }, "API listening"));
  server.once("error", (error) => {
    logger.error({ err: error, host, port }, "API failed to listen");
    process.exit(1);
  });

  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => {
      server.close(() => {
        database.close();
        process.exit(0);
      });
      server.closeAllConnections();
    });
  }
}

void main();
