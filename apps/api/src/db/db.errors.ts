import { DomainError } from "../shared/errors/domain.error";
import { DB_SQLITE_CONSTRAINT_UNIQUE } from "./db.constants";

export interface MemberNameConflictData {
  readonly groups: readonly (readonly string[])[];
  readonly count: number;
}

export class MemberNameConflictError extends DomainError<MemberNameConflictData> {
  readonly code = "MEMBER_NAME_CONFLICT";

  constructor(groups: readonly (readonly string[])[]) {
    super("Stored members have names equal ignoring letter case or apostrophe kind", {
      groups,
      count: groups.reduce((total, ids) => total + ids.length, 0),
    });
  }
}

// True when the failure, or any error in its `cause` chain (the query layer wraps the driver's error), is the driver's
// unique-constraint error — recognised by its result code, not by its message text.
export function isUniqueConstraintViolation(error: unknown): boolean {
  for (let current = error; current instanceof Error; current = current.cause) {
    if ("errcode" in current && current.errcode === DB_SQLITE_CONSTRAINT_UNIQUE) return true;
  }

  return false;
}
