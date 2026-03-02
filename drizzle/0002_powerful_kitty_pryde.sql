CREATE TABLE `dailyPicks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`pickDate` varchar(16) NOT NULL,
	`matchId` int NOT NULL,
	`reason` text,
	`valueRating` float DEFAULT 0,
	`status` enum('pending','generated','completed') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `dailyPicks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `matchNews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`matchId` int NOT NULL,
	`title` varchar(512) NOT NULL,
	`titleOriginal` varchar(512),
	`summary` text NOT NULL,
	`summaryOriginal` text,
	`source` varchar(256),
	`sourceType` enum('major_media','self_media','press_conference','official','other') NOT NULL DEFAULT 'other',
	`sourceUrl` varchar(1024),
	`isTranslated` int DEFAULT 0,
	`originalLanguage` varchar(16),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `matchNews_id` PRIMARY KEY(`id`)
);
