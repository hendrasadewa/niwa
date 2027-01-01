PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_preorder_batches` (
	`id` text PRIMARY KEY NOT NULL,
	`store_id` text NOT NULL,
	`product_id` text NOT NULL,
	`batch_name` text NOT NULL,
	`open_at` text NOT NULL,
	`close_at` text NOT NULL,
	`max_quota` integer,
	`reserved_qty` integer DEFAULT 0 NOT NULL,
	`estimated_ship_date` text NOT NULL,
	`allow_dp` integer DEFAULT false NOT NULL,
	`dp_percentage` integer,
	`status` text DEFAULT 'draft' NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_preorder_batches`("id", "store_id", "product_id", "batch_name", "open_at", "close_at", "max_quota", "reserved_qty", "estimated_ship_date", "allow_dp", "dp_percentage", "status") SELECT "id", "store_id", "product_id", "batch_name", "open_at", "close_at", "max_quota", "reserved_qty", "estimated_ship_date", "allow_dp", "dp_percentage", "status" FROM `preorder_batches`;--> statement-breakpoint
DROP TABLE `preorder_batches`;--> statement-breakpoint
ALTER TABLE `__new_preorder_batches` RENAME TO `preorder_batches`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `preorder_batches_store_id_idx` ON `preorder_batches` (`store_id`);--> statement-breakpoint
CREATE INDEX `preorder_batches_product_id_idx` ON `preorder_batches` (`product_id`);--> statement-breakpoint
ALTER TABLE `orders` ADD `tracking_number` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `courier` text;