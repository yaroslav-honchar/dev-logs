import type { SQL, SQLWrapper } from "drizzle-orm";

import { sql } from "drizzle-orm";

import { foldedText } from "./db.functions";

// A user's search text as a case-insensitive "contains" condition: `\`, `%` and `_` in the text lose their wildcard
// meaning, and both the pattern and its `ESCAPE` clause come from here, so callers pass the raw search.
export class LikePattern {
  readonly value: string;

  constructor(search: string) {
    this.value = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  }

  // SQLite's lower() and LIKE fold ASCII only and know nothing of the apostrophes being one, so both sides go through
  // `foldedText`.
  matches(column: SQLWrapper): SQL {
    return sql`${foldedText(column)} LIKE ${foldedText(this.value)} ESCAPE '\\'`;
  }
}
