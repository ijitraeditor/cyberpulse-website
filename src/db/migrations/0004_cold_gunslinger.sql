CREATE TABLE `papers` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`edition` int NOT NULL DEFAULT 2027,
	`paper_id` varchar(40) NOT NULL,
	`title` varchar(500) NOT NULL,
	`authors` text NOT NULL,
	`author_emails` text NOT NULL,
	`track` varchar(255),
	CONSTRAINT `papers_id` PRIMARY KEY(`id`),
	CONSTRAINT `papers_edition_paper_id` UNIQUE(`edition`,`paper_id`)
);
--> statement-breakpoint
CREATE TABLE `payment_events` (
	`event_id` varchar(64) NOT NULL,
	`event_type` varchar(80) NOT NULL,
	`resource_id` varchar(64),
	`payload` text NOT NULL,
	`received_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `payment_events_event_id` PRIMARY KEY(`event_id`)
);
--> statement-breakpoint
CREATE TABLE `registration_config` (
	`edition` int NOT NULL,
	`virtual_discount_cents` int NOT NULL,
	`extra_paper_fee_cents` int NOT NULL,
	`extra_page_fee_cents` int NOT NULL,
	`early_bird_ends_at` datetime NOT NULL,
	`opens_at` datetime NOT NULL,
	`closes_at` datetime NOT NULL,
	`in_person_closed` boolean NOT NULL DEFAULT false,
	`registration_closed` boolean NOT NULL DEFAULT false,
	CONSTRAINT `registration_config_edition` PRIMARY KEY(`edition`)
);
--> statement-breakpoint
CREATE TABLE `registration_papers` (
	`registration_id` int NOT NULL,
	`paper_row_id` int NOT NULL,
	`extra_pages` int NOT NULL DEFAULT 0,
	CONSTRAINT `registration_papers_registration_id_paper_row_id_pk` PRIMARY KEY(`registration_id`,`paper_row_id`)
);
--> statement-breakpoint
CREATE TABLE `registration_prices` (
	`edition` int NOT NULL DEFAULT 2027,
	`category` enum('academic_ieee','academic','industry_ieee','industry','student','listener') NOT NULL,
	`period` enum('early','regular') NOT NULL,
	`amount_cents` int NOT NULL,
	CONSTRAINT `registration_prices_edition_category_period_pk` PRIMARY KEY(`edition`,`category`,`period`)
);
--> statement-breakpoint
CREATE TABLE `registrations` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`edition` int NOT NULL DEFAULT 2027,
	`reg_no` varchar(20),
	`status` enum('pending','paid','paid_offline','partially_refunded','refunded','cancelled') NOT NULL DEFAULT 'pending',
	`payment_method` enum('paypal','bank_transfer') NOT NULL,
	`category` enum('academic_ieee','academic','industry_ieee','industry','student','listener') NOT NULL,
	`mode` enum('in_person','virtual') NOT NULL,
	`full_name` varchar(160) NOT NULL,
	`email` varchar(255) NOT NULL,
	`affiliation` varchar(255) NOT NULL,
	`job_title` varchar(160),
	`country` varchar(120) NOT NULL,
	`phone` varchar(40),
	`ieee_member_no` varchar(40),
	`student_institution` varchar(255),
	`student_id` varchar(80),
	`dietary` varchar(500),
	`accessibility` varchar(500),
	`needs_visa` boolean NOT NULL DEFAULT false,
	`base_cents` int NOT NULL,
	`discount_cents` int NOT NULL,
	`extra_papers_cents` int NOT NULL,
	`extra_pages_cents` int NOT NULL,
	`amount_cents` int NOT NULL,
	`currency` varchar(3) NOT NULL DEFAULT 'USD',
	`paypal_order_id` varchar(64),
	`paypal_capture_id` varchar(64),
	`payer_email` varchar(255),
	`paid_at` datetime,
	`refunded_cents` int NOT NULL DEFAULT 0,
	`refunded_at` datetime,
	`review_note` varchar(500),
	`access_token_hash` char(64) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `registrations_id` PRIMARY KEY(`id`),
	CONSTRAINT `registrations_reg_no_unique` UNIQUE(`reg_no`),
	CONSTRAINT `registrations_paypal_order_id_unique` UNIQUE(`paypal_order_id`)
);
--> statement-breakpoint
CREATE TABLE `visa_requests` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`registration_id` int NOT NULL,
	`passport_name` varchar(160) NOT NULL,
	`nationality` varchar(120) NOT NULL,
	`passport_number` varchar(40) NOT NULL,
	`date_of_birth` date NOT NULL,
	`paper_ref` varchar(255),
	`embassy` varchar(255) NOT NULL,
	`status` enum('requested','letter_sent') NOT NULL DEFAULT 'requested',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `visa_requests_id` PRIMARY KEY(`id`),
	CONSTRAINT `visa_requests_registration_id_unique` UNIQUE(`registration_id`)
);
--> statement-breakpoint
ALTER TABLE `settings` ADD `payee_legal_name` varchar(255);--> statement-breakpoint
ALTER TABLE `settings` ADD `payee_address` text;--> statement-breakpoint
ALTER TABLE `settings` ADD `payee_tax_ids` varchar(255);--> statement-breakpoint
ALTER TABLE `settings` ADD `bank_transfer_details` text;