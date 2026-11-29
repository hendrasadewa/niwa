CREATE TABLE `customers` (
	`id` text PRIMARY KEY NOT NULL,
	`store_id` text NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`email` text,
	`address` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `customers_store_id_idx` ON `customers` (`store_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `customers_store_phone_uidx` ON `customers` (`store_id`,`phone`);--> statement-breakpoint
CREATE TABLE `order_items` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`product_id` text NOT NULL,
	`product_name_snapshot` text NOT NULL,
	`unit_price_snapshot` integer NOT NULL,
	`cost_price_snapshot` integer NOT NULL,
	`quantity` integer NOT NULL,
	`line_total` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `order_items_order_id_idx` ON `order_items` (`order_id`);--> statement-breakpoint
CREATE TABLE `order_payments` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`payment_stage` text NOT NULL,
	`amount` integer NOT NULL,
	`proof_url` text,
	`status` text DEFAULT 'pending_verification' NOT NULL,
	`verified_by` text,
	`verified_at` text,
	`rejection_reason` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `order_payments_order_id_idx` ON `order_payments` (`order_id`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`store_id` text NOT NULL,
	`customer_id` text NOT NULL,
	`order_number` text NOT NULL,
	`order_token` text NOT NULL,
	`order_type` text NOT NULL,
	`preorder_batch_id` text,
	`channel` text DEFAULT 'microsite' NOT NULL,
	`subtotal` integer NOT NULL,
	`promo_id` text,
	`discount_amount` integer DEFAULT 0 NOT NULL,
	`shipping_fee` integer DEFAULT 0 NOT NULL,
	`total_amount` integer NOT NULL,
	`payment_plan` text DEFAULT 'full' NOT NULL,
	`dp_amount_due` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'pending_payment' NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`preorder_batch_id`) REFERENCES `preorder_batches`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`promo_id`) REFERENCES `promotions`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `orders_store_id_idx` ON `orders` (`store_id`);--> statement-breakpoint
CREATE INDEX `orders_customer_id_idx` ON `orders` (`customer_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `orders_order_token_uidx` ON `orders` (`order_token`);--> statement-breakpoint
CREATE UNIQUE INDEX `orders_store_order_number_uidx` ON `orders` (`store_id`,`order_number`);--> statement-breakpoint
CREATE TABLE `preorder_batches` (
	`id` text PRIMARY KEY NOT NULL,
	`store_id` text NOT NULL,
	`product_id` text NOT NULL,
	`batch_name` text NOT NULL,
	`open_at` text NOT NULL,
	`close_at` text NOT NULL,
	`max_quota` integer NOT NULL,
	`reserved_qty` integer DEFAULT 0 NOT NULL,
	`estimated_ship_date` text NOT NULL,
	`allow_dp` integer DEFAULT false NOT NULL,
	`dp_percentage` integer,
	`status` text DEFAULT 'draft' NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `preorder_batches_store_id_idx` ON `preorder_batches` (`store_id`);--> statement-breakpoint
CREATE INDEX `preorder_batches_product_id_idx` ON `preorder_batches` (`product_id`);--> statement-breakpoint
CREATE TABLE `product_prices` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`price` integer NOT NULL,
	`cost_price` integer DEFAULT 0 NOT NULL,
	`effective_from` text NOT NULL,
	`effective_to` text,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `product_prices_product_id_idx` ON `product_prices` (`product_id`);--> statement-breakpoint
CREATE INDEX `product_prices_active_idx` ON `product_prices` (`product_id`,`effective_to`);--> statement-breakpoint
CREATE TABLE `products` (
	`id` text PRIMARY KEY NOT NULL,
	`store_id` text NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`type` text NOT NULL,
	`stock_qty` integer DEFAULT 0 NOT NULL,
	`image_urls` text DEFAULT '[]' NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `products_store_id_idx` ON `products` (`store_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `products_store_slug_uidx` ON `products` (`store_id`,`slug`);--> statement-breakpoint
CREATE TABLE `promotions` (
	`id` text PRIMARY KEY NOT NULL,
	`store_id` text NOT NULL,
	`type` text NOT NULL,
	`code` text,
	`target_product_id` text,
	`discount_type` text NOT NULL,
	`discount_value` integer NOT NULL,
	`min_order_amount` integer DEFAULT 0 NOT NULL,
	`max_uses` integer,
	`used_count` integer DEFAULT 0 NOT NULL,
	`starts_at` text NOT NULL,
	`ends_at` text NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`target_product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `promotions_store_id_idx` ON `promotions` (`store_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `promotions_store_code_uidx` ON `promotions` (`store_id`,`code`);--> statement-breakpoint
CREATE TABLE `stores` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_user_id` text NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`bio` text DEFAULT '' NOT NULL,
	`whatsapp_number` text NOT NULL,
	`banner_url` text,
	`logo_url` text,
	`payment_instructions` text NOT NULL,
	`theme_config` text NOT NULL,
	`layout_config` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `stores_slug_uidx` ON `stores` (`slug`);--> statement-breakpoint
CREATE INDEX `stores_owner_user_id_idx` ON `stores` (`owner_user_id`);