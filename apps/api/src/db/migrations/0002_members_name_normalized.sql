-- drizzle-kit generated plain ADD COLUMN ... NOT NULL, which SQLite refuses on a table that has rows. Hand-changed to
-- the table-recreate form so existing members get both new values in this same migration. `fold_text` is the
-- function DbAdapter registers on the connection before migrating (the service's `foldText`: JS toLowerCase, full
-- Unicode, and the three apostrophes made one): SQLite's own lower() folds ASCII only and would leave "Олена" different
-- from the "олена" the service looks up. length() counts
-- characters (code points), the same as the service's count. The names were trimmed by the service when stored.
-- If two existing names are equal ignoring case or apostrophe kind, the unique index fails and the whole migration rolls back.
CREATE TABLE `__new_members` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`name_normalized` text NOT NULL,
	`name_length` integer NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_members`(`id`, `name`, `name_normalized`, `name_length`, `created_at`) SELECT `id`, `name`, fold_text(trim(`name`)), length(fold_text(trim(`name`))), `created_at` FROM `members`;--> statement-breakpoint
DROP TABLE `members`;--> statement-breakpoint
ALTER TABLE `__new_members` RENAME TO `members`;--> statement-breakpoint
CREATE UNIQUE INDEX `members_name_normalized_unique` ON `members` (`name_normalized`);--> statement-breakpoint
CREATE INDEX `members_name_length_idx` ON `members` (`name_length`);
