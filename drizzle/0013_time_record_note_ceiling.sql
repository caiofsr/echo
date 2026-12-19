CREATE TABLE `__new_time_record_note` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`record_id` integer NOT NULL,
	`text` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`record_id`) REFERENCES `time_record`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "time_record_note_text" CHECK(length("text") <= 5000)
);
--> statement-breakpoint
INSERT INTO `__new_time_record_note`("id", "record_id", "text", "created_at") SELECT "id", "record_id", "text", "created_at" FROM `time_record_note`;--> statement-breakpoint
DROP TABLE `time_record_note`;--> statement-breakpoint
ALTER TABLE `__new_time_record_note` RENAME TO `time_record_note`;--> statement-breakpoint
CREATE INDEX `time_record_note_record_idx` ON `time_record_note` (`record_id`,`id`);
