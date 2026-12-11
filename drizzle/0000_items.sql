CREATE TABLE `items` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`expiration_date` text,
	`photo_id` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
