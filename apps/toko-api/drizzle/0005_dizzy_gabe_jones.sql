ALTER TABLE `order_payments` ADD `payment_method` text DEFAULT 'bank_transfer' NOT NULL;--> statement-breakpoint
ALTER TABLE `order_payments` ADD `amount_tendered` integer;--> statement-breakpoint
ALTER TABLE `order_payments` ADD `change_amount` integer;--> statement-breakpoint
ALTER TABLE `orders` ADD `client_order_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `orders_store_client_order_uidx` ON `orders` (`store_id`,`client_order_id`);