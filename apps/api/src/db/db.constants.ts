import { resolve } from "node:path";

export const DB_MIGRATIONS_FOLDER = resolve(import.meta.dirname, "migrations");
export const DB_MIGRATIONS_TABLE = "__drizzle_migrations";
// SQLite's lower() and LIKE fold ASCII only; this function (registered by DbAdapter) applies `foldText`: every Unicode
// letter lower-cased and the apostrophes made one.
export const DB_FOLD_TEXT_FUNCTION = "fold_text";
// Ukrainian names use all three apostrophes (ASCII, typographic, modifier letter): they count as one character.
export const DB_APOSTROPHES = "'’ʼ";
export const DB_CANONICAL_APOSTROPHE = "'";

// Order of the member list: space, hyphen and apostrophes (ASCII, typographic and modifier letter, all used in
// Ukrainian names), then Ukrainian letters and Latin letters; every other character, digits included, goes after them
// by code point. `ґ`, `є`, `і`, `ї` sit where the Ukrainian alphabet puts them, not by code point.
export const DB_SORT_ALPHABET = ` -${DB_APOSTROPHES}абвгґдеєжзиіїйклмнопрстуфхцчшщьюяabcdefghijklmnopqrstuvwxyz`;
export const DB_ALPHABET_SORT_KEY_FUNCTION = "alphabet_sort_key";

// node:sqlite reports a failed statement with the SQLite extended result code in `errcode`.
export const DB_SQLITE_CONSTRAINT_UNIQUE = 2067;
