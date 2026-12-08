CREATE TABLE `mail_account_connections` (
	`account_id` varchar(36) NOT NULL,
	`imap_host` varchar(253) NOT NULL,
	`imap_port` int NOT NULL,
	`imap_secure` boolean NOT NULL,
	`smtp_host` varchar(253) NOT NULL,
	`smtp_port` int NOT NULL,
	`smtp_secure` boolean NOT NULL,
	`username` varchar(320) NOT NULL,
	`encrypted_credential` text NOT NULL,
	`created_at` timestamp(3) NOT NULL,
	`updated_at` timestamp(3) NOT NULL,
	CONSTRAINT `mail_account_connections_account_id` PRIMARY KEY(`account_id`)
);
--> statement-breakpoint
ALTER TABLE `mail_account_connections` ADD CONSTRAINT `mail_account_connections_account_id_mail_accounts_id_fk` FOREIGN KEY (`account_id`) REFERENCES `mail_accounts`(`id`) ON DELETE cascade ON UPDATE no action;