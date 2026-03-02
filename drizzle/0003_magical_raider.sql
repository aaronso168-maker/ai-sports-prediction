ALTER TABLE `predictions` ADD `isTopPick` int DEFAULT 0;--> statement-breakpoint
ALTER TABLE `predictions` ADD `topPickReason` text;