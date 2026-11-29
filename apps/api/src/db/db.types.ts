import type { SqliteRemoteDatabase } from "drizzle-orm/sqlite-proxy";

import type { members, tasks } from "./schema";

export type DbSchema = { members: typeof members; tasks: typeof tasks };

export type DbClient = SqliteRemoteDatabase<DbSchema>;
