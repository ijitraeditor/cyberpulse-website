CREATE TABLE `keynotes` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`edition` int NOT NULL DEFAULT 2027,
	`name` varchar(160) NOT NULL,
	`affiliation` varchar(255) NOT NULL,
	`talk_title` varchar(255) NOT NULL,
	`starts_at` datetime,
	`ends_at` datetime,
	`bio` text,
	`abstract` text,
	`photo_path` varchar(255),
	`photo_alt` varchar(255),
	`sort_order` int NOT NULL DEFAULT 0,
	CONSTRAINT `keynotes_id` PRIMARY KEY(`id`)
);
