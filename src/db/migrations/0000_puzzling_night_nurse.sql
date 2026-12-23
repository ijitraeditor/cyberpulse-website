CREATE TABLE `committee_members` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`edition` int NOT NULL DEFAULT 2027,
	`group` enum('general_chair','tpc_chair','organizing','advisory') NOT NULL,
	`name` varchar(160) NOT NULL,
	`title` varchar(160) NOT NULL,
	`affiliation` varchar(255) NOT NULL,
	`country` varchar(120) NOT NULL,
	`photo_path` varchar(255),
	`photo_alt` varchar(255),
	`sort_order` int NOT NULL DEFAULT 0,
	CONSTRAINT `committee_members_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `contact_messages` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`email` varchar(255) NOT NULL,
	`subject` varchar(200) NOT NULL,
	`message` text NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`read_at` datetime,
	CONSTRAINT `contact_messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `important_dates` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`edition` int NOT NULL DEFAULT 2027,
	`label` varchar(160) NOT NULL,
	`date` date NOT NULL,
	`extended` boolean NOT NULL DEFAULT false,
	`sort_order` int NOT NULL DEFAULT 0,
	CONSTRAINT `important_dates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` int NOT NULL DEFAULT 1,
	`edition` int NOT NULL DEFAULT 2027,
	`conference_starts_at` datetime,
	`conference_ends_at` datetime,
	`location_line` varchar(255) NOT NULL,
	`submission_url` varchar(500),
	`contact_email` varchar(255) NOT NULL DEFAULT '',
	`ieee_status_text` varchar(255) NOT NULL,
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sponsor_tiers` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`edition` int NOT NULL DEFAULT 2027,
	`name` enum('platinum','gold','silver') NOT NULL,
	`benefits` text NOT NULL,
	`price_text` varchar(120),
	CONSTRAINT `sponsor_tiers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sponsors` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`edition` int NOT NULL DEFAULT 2027,
	`tier` enum('platinum','gold','silver') NOT NULL,
	`name` varchar(160) NOT NULL,
	`url` varchar(500),
	`logo_path` varchar(255) NOT NULL,
	`logo_alt` varchar(255) NOT NULL,
	`sort_order` int NOT NULL DEFAULT 0,
	CONSTRAINT `sponsors_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(255) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`role` enum('admin','editor') NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
