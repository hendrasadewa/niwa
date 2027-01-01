import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const stores = sqliteTable(
  "stores",
  {
    id: text("id").primaryKey(),
    owner_user_id: text("owner_user_id").notNull(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    bio: text("bio").notNull().default(""),
    whatsapp_number: text("whatsapp_number").notNull(),
    banner_url: text("banner_url"),
    logo_url: text("logo_url"),
    payment_instructions: text("payment_instructions").notNull(),
    social_links: text("social_links").notNull().default("[]"),
    theme_config: text("theme_config").notNull(),
    layout_config: text("layout_config").notNull(),
    created_at: text("created_at").notNull(),
    updated_at: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("stores_slug_uidx").on(table.slug),
    index("stores_owner_user_id_idx").on(table.owner_user_id),
  ]
);

export const productTypes = sqliteTable(
  "product_types",
  {
    id: text("id").primaryKey(),
    store_id: text("store_id").references(() => stores.id, {
      onDelete: "cascade",
    }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    is_system: integer("is_system", { mode: "boolean" })
      .notNull()
      .default(false),
    created_at: text("created_at").notNull(),
    updated_at: text("updated_at").notNull(),
  },
  (table) => [
    index("product_types_store_id_idx").on(table.store_id),
    uniqueIndex("product_types_store_slug_uidx").on(table.store_id, table.slug),
  ]
);

export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),
    store_id: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    product_code: text("product_code").notNull().default(""),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    type: text("type").notNull(), // 'ready_stock' | 'preorder'
    product_type_id: text("product_type_id").references(() => productTypes.id, {
      onDelete: "set null",
    }),
    stock_qty: integer("stock_qty").notNull().default(0),
    image_urls: text("image_urls").notNull().default("[]"),
    is_active: integer("is_active", { mode: "boolean" }).notNull().default(true),
    created_at: text("created_at").notNull(),
    updated_at: text("updated_at").notNull(),
  },
  (table) => [
    index("products_store_id_idx").on(table.store_id),
    index("products_product_type_id_idx").on(table.product_type_id),
    uniqueIndex("products_store_slug_uidx").on(table.store_id, table.slug),
    index("products_store_code_idx").on(table.store_id, table.product_code),
  ]
);

export const productVariants = sqliteTable(
  "product_variants",
  {
    id: text("id").primaryKey(),
    product_id: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    store_id: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    sku: text("sku"),
    label: text("label").notNull().default("Default"),
    is_default: integer("is_default", { mode: "boolean" })
      .notNull()
      .default(false),
    is_active: integer("is_active", { mode: "boolean" }).notNull().default(true),
    stock_qty: integer("stock_qty").notNull().default(0),
    color_name: text("color_name"),
    color_hex: text("color_hex"),
    size: text("size"),
    weight_kg: real("weight_kg"),
    dimensions_cm: text("dimensions_cm"), // JSON: { length, width, height }
    custom_attributes: text("custom_attributes").notNull().default("[]"), // JSON: Array<{ key, value }>
    image_url: text("image_url"),
    sort_order: integer("sort_order").notNull().default(0),
    created_at: text("created_at").notNull(),
    updated_at: text("updated_at").notNull(),
  },
  (table) => [
    index("product_variants_product_id_idx").on(table.product_id),
    index("product_variants_store_id_idx").on(table.store_id),
    uniqueIndex("product_variants_store_sku_uidx").on(table.store_id, table.sku),
  ]
);

export const productPrices = sqliteTable(
  "product_prices",
  {
    id: text("id").primaryKey(),
    product_id: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    variant_id: text("variant_id").references(() => productVariants.id, {
      onDelete: "cascade",
    }),
    price: integer("price").notNull(),
    cost_price: integer("cost_price").notNull().default(0),
    effective_from: text("effective_from").notNull(),
    effective_to: text("effective_to"),
  },
  (table) => [
    index("product_prices_product_id_idx").on(table.product_id),
    index("product_prices_active_idx").on(table.product_id, table.effective_to),
    index("product_prices_variant_active_idx").on(
      table.variant_id,
      table.effective_to
    ),
  ]
);

export const productTags = sqliteTable(
  "product_tags",
  {
    id: text("id").primaryKey(),
    store_id: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    product_id: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    tag: text("tag").notNull(),
    created_at: text("created_at").notNull(),
  },
  (table) => [
    index("product_tags_store_tag_idx").on(table.store_id, table.tag),
    index("product_tags_product_id_idx").on(table.product_id),
    uniqueIndex("product_tags_product_tag_uidx").on(table.product_id, table.tag),
  ]
);

export const productAuditLogs = sqliteTable(
  "product_audit_logs",
  {
    id: text("id").primaryKey(),
    store_id: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    product_id: text("product_id").notNull(), // Plain text — survives product deletion
    product_code_snapshot: text("product_code_snapshot").notNull().default(""),
    product_name_snapshot: text("product_name_snapshot").notNull(),
    variant_id: text("variant_id"),
    variant_label_snapshot: text("variant_label_snapshot"),
    actor_user_id: text("actor_user_id").notNull(),
    actor_email: text("actor_email").notNull().default(""),
    action: text("action").notNull(), // 'product.created' | 'product.updated' | 'product.deleted' | 'variant.created' | 'variant.updated' | 'variant.deleted' | 'variant.price_changed'
    changes: text("changes").notNull().default("{}"), // JSON: Record<string, { before, after }>
    created_at: text("created_at").notNull(),
  },
  (table) => [
    index("product_audit_logs_store_created_idx").on(
      table.store_id,
      table.created_at
    ),
    index("product_audit_logs_product_created_idx").on(
      table.product_id,
      table.created_at
    ),
  ]
);

export const preorderBatches = sqliteTable(
  "preorder_batches",
  {
    id: text("id").primaryKey(),
    store_id: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    product_id: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    batch_name: text("batch_name").notNull(),
    open_at: text("open_at").notNull(),
    close_at: text("close_at").notNull(),
    max_quota: integer("max_quota"),
    reserved_qty: integer("reserved_qty").notNull().default(0),
    estimated_ship_date: text("estimated_ship_date").notNull(),
    allow_dp: integer("allow_dp", { mode: "boolean" }).notNull().default(false),
    dp_percentage: integer("dp_percentage"),
    status: text("status").notNull().default("draft"), // 'draft' | 'open' | 'closed' | 'completed'
  },
  (table) => [
    index("preorder_batches_store_id_idx").on(table.store_id),
    index("preorder_batches_product_id_idx").on(table.product_id),
  ]
);

export const promotions = sqliteTable(
  "promotions",
  {
    id: text("id").primaryKey(),
    store_id: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // 'voucher' | 'item_discount'
    code: text("code"),
    target_product_id: text("target_product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    discount_type: text("discount_type").notNull(), // 'fixed' | 'percentage'
    discount_value: integer("discount_value").notNull(),
    min_order_amount: integer("min_order_amount").notNull().default(0),
    max_uses: integer("max_uses"),
    used_count: integer("used_count").notNull().default(0),
    starts_at: text("starts_at").notNull(),
    ends_at: text("ends_at").notNull(),
    is_active: integer("is_active", { mode: "boolean" }).notNull().default(true),
  },
  (table) => [
    index("promotions_store_id_idx").on(table.store_id),
    uniqueIndex("promotions_store_code_uidx").on(table.store_id, table.code),
  ]
);

export const customers = sqliteTable(
  "customers",
  {
    id: text("id").primaryKey(),
    store_id: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    address: text("address"),
    created_at: text("created_at").notNull(),
    updated_at: text("updated_at").notNull(),
  },
  (table) => [
    index("customers_store_id_idx").on(table.store_id),
    uniqueIndex("customers_store_phone_uidx").on(table.store_id, table.phone),
  ]
);

export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    store_id: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    customer_id: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    order_number: text("order_number").notNull(),
    order_token: text("order_token").notNull(),
    client_order_id: text("client_order_id"),
    order_type: text("order_type").notNull(), // 'ready_stock' | 'preorder'
    fulfillment_type: text("fulfillment_type").notNull().default("shipping"), // 'in_person' | 'undecided' | 'pickup' | 'shipping'
    pickup_note: text("pickup_note"),
    preorder_batch_id: text("preorder_batch_id").references(
      () => preorderBatches.id,
      { onDelete: "set null" }
    ),
    channel: text("channel").notNull().default("microsite"), // 'microsite' | 'whatsapp' | 'offline'
    subtotal: integer("subtotal").notNull(),
    promo_id: text("promo_id").references(() => promotions.id, {
      onDelete: "set null",
    }),
    discount_amount: integer("discount_amount").notNull().default(0),
    shipping_fee: integer("shipping_fee").notNull().default(0),
    total_amount: integer("total_amount").notNull(),
    payment_plan: text("payment_plan").notNull().default("full"), // 'full' | 'dp'
    dp_amount_due: integer("dp_amount_due").notNull().default(0),
    status: text("status").notNull().default("pending_payment"),
    tracking_number: text("tracking_number"),
    courier: text("courier"),
    notes: text("notes"),
    created_at: text("created_at").notNull(),
    updated_at: text("updated_at").notNull(),
  },
  (table) => [
    index("orders_store_id_idx").on(table.store_id),
    index("orders_customer_id_idx").on(table.customer_id),
    uniqueIndex("orders_order_token_uidx").on(table.order_token),
    uniqueIndex("orders_store_order_number_uidx").on(
      table.store_id,
      table.order_number
    ),
    uniqueIndex("orders_store_client_order_uidx").on(
      table.store_id,
      table.client_order_id
    ),
  ]
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: text("id").primaryKey(),
    order_id: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    product_id: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    variant_id: text("variant_id").references(() => productVariants.id, {
      onDelete: "set null",
    }),
    product_code_snapshot: text("product_code_snapshot"),
    product_name_snapshot: text("product_name_snapshot").notNull(),
    variant_label_snapshot: text("variant_label_snapshot"),
    unit_price_snapshot: integer("unit_price_snapshot").notNull(),
    cost_price_snapshot: integer("cost_price_snapshot").notNull(),
    quantity: integer("quantity").notNull(),
    line_total: integer("line_total").notNull(),
  },
  (table) => [index("order_items_order_id_idx").on(table.order_id)]
);

export const orderPayments = sqliteTable(
  "order_payments",
  {
    id: text("id").primaryKey(),
    order_id: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    payment_stage: text("payment_stage").notNull(), // 'full' | 'dp' | 'settlement'
    payment_method: text("payment_method").notNull().default("bank_transfer"), // 'cash' | 'qris' | 'bank_transfer' | 'card' | 'other'
    amount: integer("amount").notNull(),
    amount_tendered: integer("amount_tendered"),
    change_amount: integer("change_amount"),
    proof_url: text("proof_url"),
    status: text("status").notNull().default("pending_verification"), // 'pending_verification' | 'verified' | 'rejected'
    verified_by: text("verified_by"),
    verified_at: text("verified_at"),
    rejection_reason: text("rejection_reason"),
    created_at: text("created_at").notNull(),
  },
  (table) => [index("order_payments_order_id_idx").on(table.order_id)]
);

export const orderShipments = sqliteTable(
  "order_shipments",
  {
    id: text("id").primaryKey(),
    order_id: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    store_id: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    method: text("method").notNull().default("courier"), // 'courier' | 'instant' | 'pickup'
    courier: text("courier").notNull(),
    tracking_number: text("tracking_number"),
    status: text("status").notNull().default("shipped"), // 'preparing' | 'shipped' | 'delivered' | 'failed' | 'cancelled'
    notes: text("notes"),
    superseded_by_shipment_id: text("superseded_by_shipment_id"),
    shipped_at: text("shipped_at"),
    delivered_at: text("delivered_at"),
    created_at: text("created_at").notNull(),
    updated_at: text("updated_at").notNull(),
  },
  (table) => [
    index("order_shipments_order_id_idx").on(table.order_id),
    index("order_shipments_store_id_idx").on(table.store_id),
  ]
);

export type StoreRow = typeof stores.$inferSelect;
export type ProductTypeRow = typeof productTypes.$inferSelect;
export type ProductRow = typeof products.$inferSelect;
export type ProductVariantRow = typeof productVariants.$inferSelect;
export type ProductPriceRow = typeof productPrices.$inferSelect;
export type ProductTagRow = typeof productTags.$inferSelect;
export type ProductAuditLogRow = typeof productAuditLogs.$inferSelect;
export type PreorderBatchRow = typeof preorderBatches.$inferSelect;
export type PromotionRow = typeof promotions.$inferSelect;
export type CustomerRow = typeof customers.$inferSelect;
export type OrderRow = typeof orders.$inferSelect;
export type OrderItemRow = typeof orderItems.$inferSelect;
export type OrderPaymentRow = typeof orderPayments.$inferSelect;
export type OrderShipmentRow = typeof orderShipments.$inferSelect;
