import { DB_APOSTROPHES, DB_CANONICAL_APOSTROPHE } from "./db.constants";

const APOSTROPHE_PATTERN = new RegExp(`[${DB_APOSTROPHES}]`, "gu");

// The one comparison form of a text: lower-cased in full Unicode, every apostrophe written as the canonical one. The
// service stores it for member names (exact duplicate check) and the database function of the same name applies it to
// both sides of a search, so the two never disagree.
export function foldText(value: string): string {
  return value.toLowerCase().replace(APOSTROPHE_PATTERN, DB_CANONICAL_APOSTROPHE);
}
