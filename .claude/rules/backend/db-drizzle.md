---
paths:
  - "apps/api/src/db/**"
  - "apps/api/src/**/*.repository.ts"
---

# Database — SQLite + Drizzle

Driver: built-in `node:sqlite` (`DatabaseSync`) — no native build, no Docker, so the app runs on any machine with Node. Stable Drizzle has no `node:sqlite` driver, so a small adapter in `db/` connects it through `drizzle-orm/sqlite-proxy` (migrations via its migrator). The adapter is the only file that knows the driver: replacing it (e.g. Drizzle 1.0's native driver) must not touch repositories.

- Queries go through the Drizzle query builder. Raw SQL only via the `sql` template tag with bound parameters — never string concatenation or interpolation of user input.
- Every multi-statement write that must be atomic (e.g. creating a parent's subtasks) runs in one transaction.
- The `sqlite-proxy` client does not return affected-row counts and has no batch: detect a missing row on update/delete with `.returning()`; use `db.transaction`, never `db.batch`. One connection — inside a transaction do not await unrelated work.
- Migrations run with `PRAGMA foreign_keys=OFF` set outside the transaction and `PRAGMA foreign_key_check` before COMMIT: SQLite ignores the pragma inside a transaction, and drizzle-kit's table-recreate migrations would otherwise fire ON DELETE actions.
- Repositories return domain objects (contract types), not raw rows with DB-specific shapes.
- Schema changes: edit `db/schema.ts` → generate a migration → commit both. Never edit a migration that has been applied; add a new one. Changing or dropping data is a destructive action → escalate.
- Constraints live in the schema too (NOT NULL, enums via CHECK, FK `parent_id → tasks.id` with an explicit `ON DELETE` rule) — validation in code is not a substitute.
- `createdAt` / `updatedAt` are set by the server, never accepted from the client.
- Tables reference other entities through a foreign key only; never store a copy of another entity's fields (`assignee_name` in `tasks`) — see `contracts.md`.
- Indexes for the list queries: filter by `status`, sort by `priority` / `created_at`, lookup by `parent_id`.
- The SQLite file lives in a gitignored data directory, path from env; the API creates it and applies migrations on startup. Never commit `*.db`.
