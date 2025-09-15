CREATE TABLE `buyer_history` (
	`id` text PRIMARY KEY NOT NULL,
	`buyerId` text NOT NULL,
	`changedBy` text NOT NULL,
	`changedAt` text NOT NULL,
	`diff` text NOT NULL,
	FOREIGN KEY (`buyerId`) REFERENCES `buyers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `buyers` (
	`id` text PRIMARY KEY NOT NULL,
	`fullName` text NOT NULL,
	`email` text,
	`phone` text NOT NULL,
	`city` text NOT NULL,
	`propertyType` text NOT NULL,
	`bhk` text,
	`purpose` text NOT NULL,
	`budgetMin` integer,
	`budgetMax` integer,
	`timeline` text NOT NULL,
	`source` text NOT NULL,
	`notes` text,
	`tags` text,
	`status` text DEFAULT 'New' NOT NULL,
	`ownerId` text NOT NULL,
	`updatedAt` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`role` text DEFAULT 'user' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);