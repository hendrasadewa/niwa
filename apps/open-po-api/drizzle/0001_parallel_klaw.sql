ALTER TABLE `orders` ADD `guest_access_token_hash` text;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_wave_products` (
	`id` text PRIMARY KEY NOT NULL,
	`wave_id` text NOT NULL,
	`product_id` text NOT NULL,
	`locked_price` integer NOT NULL,
	`quota` integer,
	`reserved_quantity` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`wave_id`) REFERENCES `pre_order_waves`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "wave_products_quota_check" CHECK("__new_wave_products"."quota" IS NULL OR "__new_wave_products"."reserved_quantity" <= "__new_wave_products"."quota")
);
--> statement-breakpoint
INSERT INTO `__new_wave_products`("id", "wave_id", "product_id", "locked_price", "quota", "reserved_quantity") SELECT "id", "wave_id", "product_id", "locked_price", "quota", "reserved_quantity" FROM `wave_products`;--> statement-breakpoint
DROP TABLE `wave_products`;--> statement-breakpoint
ALTER TABLE `__new_wave_products` RENAME TO `wave_products`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `wave_products_wave_product_unique` ON `wave_products` (`wave_id`,`product_id`);