-- SQLite needs a default to add a NOT NULL column; every row is then backfilled from created_at,
-- and the app always writes stored_at, so the '' default is never kept.
ALTER TABLE `items` ADD `stored_at` text NOT NULL DEFAULT '';--> statement-breakpoint
UPDATE `items` SET `stored_at` = substr(`created_at`, 1, 10);
