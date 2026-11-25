CREATE TABLE `faqs` (
	`id` integer PRIMARY KEY,
	`scope` text NOT NULL,
	`destination` text,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`url` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `itinerary_days` (
	`travelId` integer NOT NULL,
	`day` integer NOT NULL,
	`title` text NOT NULL,
	`nights` text,
	`highlights` text NOT NULL,
	CONSTRAINT `itinerary_days_pk` PRIMARY KEY(`travelId`, `day`),
	CONSTRAINT `fk_itinerary_days_travelId_travels_id_fk` FOREIGN KEY (`travelId`) REFERENCES `travels`(`id`)
);
--> statement-breakpoint
CREATE TABLE `tours` (
	`id` text PRIMARY KEY,
	`travelId` integer NOT NULL,
	`startingDate` text NOT NULL,
	`endingDate` text NOT NULL,
	`priceEur` integer NOT NULL,
	`basePriceEur` integer,
	`salesStatus` text NOT NULL,
	`isConfirmed` integer NOT NULL,
	`maxPax` integer NOT NULL,
	`seatsLeft` integer NOT NULL,
	`paxBooked` integer NOT NULL,
	`privateRoomBookable` integer NOT NULL,
	`isWomenOnly` integer NOT NULL,
	`ageBand` text NOT NULL,
	CONSTRAINT `fk_tours_travelId_travels_id_fk` FOREIGN KEY (`travelId`) REFERENCES `travels`(`id`)
);
--> statement-breakpoint
CREATE TABLE `travel_types` (
	`travelId` integer NOT NULL,
	`type` text NOT NULL,
	CONSTRAINT `travel_types_pk` PRIMARY KEY(`travelId`, `type`),
	CONSTRAINT `fk_travel_types_travelId_travels_id_fk` FOREIGN KEY (`travelId`) REFERENCES `travels`(`id`)
);
--> statement-breakpoint
CREATE TABLE `travels` (
	`id` integer PRIMARY KEY,
	`slug` text NOT NULL UNIQUE,
	`url` text NOT NULL,
	`title` text NOT NULL,
	`destination` text NOT NULL,
	`continent` text NOT NULL,
	`destinationLabel` text NOT NULL,
	`numberOfDays` integer NOT NULL,
	`startingPlace` text NOT NULL,
	`endingPlace` text NOT NULL,
	`arrivalAirportCode` text NOT NULL,
	`arrivalAirportCity` text NOT NULL,
	`travelStyle` text NOT NULL,
	`physicalRating` text NOT NULL,
	`moodParty` integer NOT NULL,
	`moodRelax` integer NOT NULL,
	`moodNature` integer NOT NULL,
	`moodCulture` integer NOT NULL,
	`moodHistory` integer NOT NULL,
	`shortDescription` text,
	`description` text NOT NULL,
	`ratingValue` real,
	`ratingCount` integer
);
--> statement-breakpoint
CREATE INDEX `tours_travel_id` ON `tours` (`travelId`);