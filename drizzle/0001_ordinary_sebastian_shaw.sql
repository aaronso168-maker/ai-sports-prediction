CREATE TABLE `alerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`matchId` int NOT NULL,
	`type` enum('goal_probability','corner_surge','pressure_shift','live_bet_signal','custom') NOT NULL,
	`title` varchar(256) NOT NULL,
	`message` text NOT NULL,
	`severity` enum('info','warning','critical') NOT NULL DEFAULT 'info',
	`triggerMinute` int,
	`triggerData` json,
	`isRead` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `alerts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `comboAnalysis` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(256) NOT NULL,
	`matchIds` json NOT NULL,
	`selections` json NOT NULL,
	`combinedProbability` float DEFAULT 0,
	`analysis` text,
	`status` enum('active','won','lost','partial') NOT NULL DEFAULT 'active',
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `comboAnalysis_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `liveMatchData` (
	`id` int AUTO_INCREMENT NOT NULL,
	`matchId` int NOT NULL,
	`minute` int NOT NULL,
	`homePossession` float DEFAULT 50,
	`awayPossession` float DEFAULT 50,
	`homeDangerousAttacks` int DEFAULT 0,
	`awayDangerousAttacks` int DEFAULT 0,
	`homeShotsOnTarget` int DEFAULT 0,
	`awayShotsOnTarget` int DEFAULT 0,
	`homeShotsOffTarget` int DEFAULT 0,
	`awayShotsOffTarget` int DEFAULT 0,
	`homeCorners` int DEFAULT 0,
	`awayCorners` int DEFAULT 0,
	`homeYellowCards` int DEFAULT 0,
	`awayYellowCards` int DEFAULT 0,
	`homeRedCards` int DEFAULT 0,
	`awayRedCards` int DEFAULT 0,
	`homeFouls` int DEFAULT 0,
	`awayFouls` int DEFAULT 0,
	`homePressureIndex` float DEFAULT 50,
	`awayPressureIndex` float DEFAULT 50,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `liveMatchData_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `matches` (
	`id` int AUTO_INCREMENT NOT NULL,
	`homeTeamId` int NOT NULL,
	`awayTeamId` int NOT NULL,
	`league` varchar(128),
	`matchDate` timestamp NOT NULL,
	`status` enum('upcoming','live','finished','postponed') NOT NULL DEFAULT 'upcoming',
	`homeScore` int DEFAULT 0,
	`awayScore` int DEFAULT 0,
	`halfHomeScore` int DEFAULT 0,
	`halfAwayScore` int DEFAULT 0,
	`currentMinute` int DEFAULT 0,
	`weather` varchar(128),
	`venue` varchar(256),
	`injuries` json,
	`headToHead` json,
	`recentForm` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `matches_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `membershipLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`action` enum('activate','renew','expire','upgrade','downgrade') NOT NULL,
	`fromLevel` varchar(32),
	`toLevel` varchar(32),
	`duration` int,
	`operatedBy` int,
	`note` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `membershipLogs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `predictions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`matchId` int NOT NULL,
	`type` enum('full_handicap','half_handicap','full_over_under','half_over_under','full_corners','match_result','goal_distribution','live_betting_signal') NOT NULL,
	`prediction` json NOT NULL,
	`confidence` float DEFAULT 0,
	`analysis` text,
	`handicapLine` float,
	`recommendedAction` varchar(64),
	`isCorrect` int,
	`actualResult` json,
	`triggerMinute` int,
	`betWindow` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `predictions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `strategyReports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`matchId` int NOT NULL,
	`title` varchar(256) NOT NULL,
	`content` text NOT NULL,
	`focusPoints` json,
	`highProbEvents` json,
	`publishedBy` int,
	`isPublished` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `strategyReports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `teams` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(128) NOT NULL,
	`nameEn` varchar(128),
	`logo` varchar(512),
	`league` varchar(128),
	`country` varchar(64),
	`attackRating` float DEFAULT 50,
	`defenseRating` float DEFAULT 50,
	`midfieldRating` float DEFAULT 50,
	`formRating` float DEFAULT 50,
	`homeAdvantage` float DEFAULT 50,
	`awayStrength` float DEFAULT 50,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `teams_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `membershipLevel` enum('free','vip','premium') DEFAULT 'free' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `membershipExpiry` timestamp;