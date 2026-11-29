import { DB_SQLITE_CONSTRAINT_UNIQUE } from "./db.constants";

// True when the failure, or any error in its `cause` chain (the query layer wraps the driver's error), is the driver's
// unique-constraint error — recognised by its result code, not by its message text.
export function isUniqueConstraintViolation(error: unknown): boolean {
  for (let current = error; current instanceof Error; current = current.cause) {
    if ("errcode" in current && current.errcode === DB_SQLITE_CONSTRAINT_UNIQUE) return true;
  }
  return false;
}
