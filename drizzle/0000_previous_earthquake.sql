CREATE TABLE `cards` (
	`user_id` text NOT NULL,
	`card_id` text NOT NULL,
	`concept` text NOT NULL,
	`schedule` text NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `card_id`)
);
--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`card_id` text NOT NULL,
	`rating` text NOT NULL,
	`reviewed_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `reviews_user_date` ON `reviews` (`user_id`,`reviewed_at`);