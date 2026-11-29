import type { SQL, SQLWrapper } from "drizzle-orm";

import { sql } from "drizzle-orm";

import { DB_ALPHABET_SORT_KEY_FUNCTION, DB_FOLD_TEXT_FUNCTION } from "./db.constants";

export function foldedText(value: SQLWrapper | string): SQL {
  return sql`${sql.raw(DB_FOLD_TEXT_FUNCTION)}(${value})`;
}

// Orders text by the alphabet of `DB_SORT_ALPHABET`; the key compares correctly with SQLite's binary text order.
export function alphabetSortKey(value: SQLWrapper): SQL {
  return sql`${sql.raw(DB_ALPHABET_SORT_KEY_FUNCTION)}(${value})`;
}
