CREATE TABLE `momentumSnapshots` (
	`id` int AUTO_INCREMENT NOT NULL,
	`matchId` int NOT NULL,
	`minute` int NOT NULL,
	`homeMomentum` float NOT NULL DEFAULT 50,
	`awayMomentum` float NOT NULL DEFAULT 50,
	`dominantTeam` enum('home','away','neutral') NOT NULL DEFAULT 'neutral',
	`signalTriggered` int DEFAULT 0,
	`signalMessage` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `momentumSnapshots_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `valueFinds` (
	`id` int AUTO_INCREMENT NOT NULL,
	`matchId` int NOT NULL,
	`predictionId` int,
	`betType` varchar(64) NOT NULL,
	`marketOdds` float,
	`marketImpliedProb` float,
	`aiProbability` float NOT NULL,
	`edge` float NOT NULL,
	`isHighValue` int DEFAULT 0,
	`outcome` enum('pending','won','lost','void') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `valueFinds_id` PRIMARY KEY(`id`)
);
