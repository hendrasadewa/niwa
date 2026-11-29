CREATE TABLE `product_audit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`store_id` text NOT NULL,
	`product_id` text NOT NULL,
	`product_code_snapshot` text DEFAULT '' NOT NULL,
	`product_name_snapshot` text NOT NULL,
	`variant_id` text,
	`variant_label_snapshot` text,
	`actor_user_id` text NOT NULL,
	`actor_email` text DEFAULT '' NOT NULL,
	`action` text NOT NULL,
	`changes` text DEFAULT '{}' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `product_audit_logs_store_created_idx` ON `product_audit_logs` (`store_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `product_audit_logs_product_created_idx` ON `product_audit_logs` (`product_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `product_tags` (
	`id` text PRIMARY KEY NOT NULL,
	`store_id` text NOT NULL,
	`product_id` text NOT NULL,
	`tag` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `product_tags_store_tag_idx` ON `product_tags` (`store_id`,`tag`);--> statement-breakpoint
CREATE INDEX `product_tags_product_id_idx` ON `product_tags` (`product_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `product_tags_product_tag_uidx` ON `product_tags` (`product_id`,`tag`);--> statement-breakpoint
CREATE TABLE `product_types` (
	`id` text PRIMARY KEY NOT NULL,
	`store_id` text,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`is_system` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `product_types_store_id_idx` ON `product_types` (`store_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `product_types_store_slug_uidx` ON `product_types` (`store_id`,`slug`);--> statement-breakpoint
CREATE TABLE `product_variants` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`store_id` text NOT NULL,
	`sku` text,
	`label` text DEFAULT 'Default' NOT NULL,
	`is_default` integer DEFAULT false NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`stock_qty` integer DEFAULT 0 NOT NULL,
	`color_name` text,
	`color_hex` text,
	`size` text,
	`weight_kg` real,
	`dimensions_cm` text,
	`custom_attributes` text DEFAULT '[]' NOT NULL,
	`image_url` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `product_variants_product_id_idx` ON `product_variants` (`product_id`);--> statement-breakpoint
CREATE INDEX `product_variants_store_id_idx` ON `product_variants` (`store_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `product_variants_store_sku_uidx` ON `product_variants` (`store_id`,`sku`);--> statement-breakpoint
ALTER TABLE `order_items` ADD `variant_id` text REFERENCES product_variants(id);--> statement-breakpoint
ALTER TABLE `order_items` ADD `product_code_snapshot` text;--> statement-breakpoint
ALTER TABLE `order_items` ADD `variant_label_snapshot` text;--> statement-breakpoint
ALTER TABLE `product_prices` ADD `variant_id` text REFERENCES product_variants(id);--> statement-breakpoint
CREATE INDEX `product_prices_variant_active_idx` ON `product_prices` (`variant_id`,`effective_to`);--> statement-breakpoint
ALTER TABLE `products` ADD `product_code` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `product_type_id` text REFERENCES product_types(id);--> statement-breakpoint
CREATE INDEX `products_product_type_id_idx` ON `products` (`product_type_id`);--> statement-breakpoint
CREATE INDEX `products_store_code_idx` ON `products` (`store_id`,`product_code`);