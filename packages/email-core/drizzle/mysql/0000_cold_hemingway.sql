CREATE TABLE `mail_accounts` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`email` varchar(320) NOT NULL,
	`created_at` timestamp(3) NOT NULL,
	`updated_at` timestamp(3) NOT NULL,
	CONSTRAINT `mail_accounts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `mail_accounts_user_id_index` ON `mail_accounts` (`user_id`);