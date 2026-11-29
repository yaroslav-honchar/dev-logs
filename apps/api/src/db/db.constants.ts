import { resolve } from "node:path";

export const DB_MIGRATIONS_FOLDER = resolve(import.meta.dirname, "migrations");
export const DB_MIGRATIONS_TABLE = "__drizzle_migrations";
