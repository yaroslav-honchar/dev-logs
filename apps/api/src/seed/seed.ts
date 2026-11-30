import "reflect-metadata";

import { ConfigValidationError } from "../config/config.errors";
import { createContainer } from "../container";
import { DbAdapter } from "../db/db.adapter";
import { CLOCK_TOKEN } from "../shared/clock/clock.tokens";
import { DomainError } from "../shared/errors/domain.error";
import { ErrorLogSerializer } from "../shared/errors/error-log.serializer";
import { LoggerService } from "../shared/logger/logger.service";
import { SEED_CLOCK_START_AGE_MS, SEED_CLOCK_STEP_MS, SEED_FAILED_MESSAGE, SEED_NOT_EMPTY_MESSAGE } from "./seed.constants";
import { seedModule } from "./seed.module";
import { SeedService } from "./seed.service";
import { SteppingClock } from "./stepping-clock";

async function main(): Promise<void> {
  const container = createContainer();
  container.load(seedModule);
  const clockStart = new Date(Date.now() - SEED_CLOCK_START_AGE_MS);
  container.rebind(CLOCK_TOKEN).toConstantValue(new SteppingClock(clockStart, SEED_CLOCK_STEP_MS));
  try {
    const database = container.get(DbAdapter);
    await database.migrate();
    const result = await container.get(SeedService).run();
    database.close();
    process.stdout.write(
      result === undefined
        ? `${SEED_NOT_EMPTY_MESSAGE}\n`
        : `Seeded ${result.memberCount} members, ${result.taskCount} tasks and ${result.subtaskCount} subtasks\n`,
    );
  } catch (error) {
    if (error instanceof ConfigValidationError) {
      process.stderr.write(`${error.message}\n`);
    } else {
      container.get(LoggerService).error(
        {
          error: container.get(ErrorLogSerializer).serialize(error),
          ...(error instanceof DomainError && error.data !== undefined && { data: error.data as unknown }),
        },
        SEED_FAILED_MESSAGE,
      );
    }
    process.exit(1);
  }
}

void main();
