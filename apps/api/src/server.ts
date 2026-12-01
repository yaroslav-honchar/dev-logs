import "reflect-metadata";

import { AppFactory } from "./app";
import { ConfigValidationError } from "./config/config.errors";
import { ConfigService } from "./config/config.service";
import { createContainer } from "./container";
import { DbAdapter } from "./db/db.adapter";
import { DomainError } from "./shared/errors/domain.error";
import { ErrorLogSerializer } from "./shared/errors/error-log.serializer";
import { LoggerService } from "./shared/logger/logger.service";
import { ClientErrorHandler } from "./shared/middleware/client-error.handler";

async function main(): Promise<void> {
  const container = createContainer();
  try {
    const logger = container.get(LoggerService);
    const database = container.get(DbAdapter);

    const applied = await database.migrate();
    logger.info({ applied }, "Migrations applied");

    const serializer = container.get(ErrorLogSerializer);

    startServer(
      container.get(ConfigService),
      logger,
      serializer,
      container.get(AppFactory),
      container.get(ClientErrorHandler),
      database,
    );
  } catch (error) {
    if (error instanceof ConfigValidationError) {
      // The logger is not usable before the configuration is valid, so the message goes straight to stderr.
      process.stderr.write(`${error.message}\n`);
    } else {
      container.get(LoggerService).error(
        {
          error: container.get(ErrorLogSerializer).serialize(error),
          ...(error instanceof DomainError && error.data !== undefined && { data: error.data as unknown }),
        },
        "API failed to start",
      );
    }
    process.exit(1);
  }
}

function startServer(
  config: ConfigService,
  logger: LoggerService,
  serializer: ErrorLogSerializer,
  appFactory: AppFactory,
  clientErrors: ClientErrorHandler,
  database: DbAdapter,
): void {
  const host = config.get("API_HOST");
  const port = config.get("API_PORT");

  const server = appFactory.create().listen(port, host);

  clientErrors.attach(server);
  server.once("listening", () => logger.info({ host, port }, "API listening"));
  server.once("error", (error) => {
    logger.error({ error: serializer.serialize(error), host, port }, "API failed to listen");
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
