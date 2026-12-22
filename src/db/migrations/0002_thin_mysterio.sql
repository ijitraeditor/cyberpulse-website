CREATE TABLE `site_photos` (
	`edition` int NOT NULL DEFAULT 2027,
	`slot` varchar(40) NOT NULL,
	`path` varchar(255) NOT NULL,
	`alt` varchar(255) NOT NULL,
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `site_photos_edition_slot_pk` PRIMARY KEY(`edition`,`slot`)
);
