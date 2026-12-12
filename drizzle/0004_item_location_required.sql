PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_items` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`kind` text,
	`location` text NOT NULL,
	`stored_at` text NOT NULL,
	`expiration_date` text,
	`photo_id` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_items`("id", "name", "notes", "kind", "location", "stored_at", "expiration_date", "photo_id", "created_at", "updated_at") SELECT "id", "name", "notes", "kind", "location", "stored_at", "expiration_date", "photo_id", "created_at", "updated_at" FROM `items`;--> statement-breakpoint
DROP TABLE `items`;--> statement-breakpoint
ALTER TABLE `__new_items` RENAME TO `items`;--> statement-breakpoint
PRAGMA foreign_keys=ON;