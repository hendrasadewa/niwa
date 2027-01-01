ALTER TABLE `orders` ADD `fulfillment_type` text DEFAULT 'shipping' NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `pickup_note` text;--> statement-breakpoint
UPDATE `orders` SET `fulfillment_type` = 'in_person' WHERE `channel` = 'offline' AND `order_type` = 'ready_stock' AND `id` NOT IN (SELECT `order_id` FROM `order_shipments`);
