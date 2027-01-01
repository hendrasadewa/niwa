CREATE TABLE `order_shipments` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`store_id` text NOT NULL,
	`method` text DEFAULT 'courier' NOT NULL,
	`courier` text NOT NULL,
	`tracking_number` text,
	`status` text DEFAULT 'shipped' NOT NULL,
	`notes` text,
	`superseded_by_shipment_id` text,
	`shipped_at` text,
	`delivered_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `order_shipments_order_id_idx` ON `order_shipments` (`order_id`);--> statement-breakpoint
CREATE INDEX `order_shipments_store_id_idx` ON `order_shipments` (`store_id`);