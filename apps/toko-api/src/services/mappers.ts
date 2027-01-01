import {
  DEFAULT_LAYOUT_CONFIG,
  DEFAULT_PAYMENT_INSTRUCTIONS,
  DEFAULT_THEME_CONFIG,
  type CatalogProductTypeDto,
  type CustomAttribute,
  type DiscountType,
  type OrderChannel,
  type OrderDto,
  type OrderShipmentDto,
  type OrderStatus,
  type OrderType,
  type PaymentInstructions,
  type PaymentPlan,
  type PaymentStage,
  type PaymentStatus,
  type PreorderBatchDto,
  type PreorderBatchStatus,
  type ProductAuditAction,
  type ProductAuditFieldDiff,
  type ProductAuditLogDto,
  type ProductDto,
  type ProductPriceDto,
  type ProductType,
  type ProductVariantDto,
  type PromotionDto,
  type PromotionType,
  type ShipmentMethod,
  type ShipmentStatus,
  type StoreDto,
  type StoreLayoutSection,
  type StoreLink,
  type StoreThemeConfig,
  type VariantDimensions,
} from "@niwa/toko-validators";
import type {
  PreorderBatchRow,
  ProductAuditLogRow,
  ProductPriceRow,
  ProductRow,
  ProductTypeRow,
  ProductVariantRow,
  PromotionRow,
  StoreRow,
} from "../db/schema";
import type { HydratedOrderRow } from "../repositories/order";
import {
  calculateDiscountAmount,
  isWithinWindow,
  safeJsonParse,
} from "../utils/pricing";

export function toStoreDto(row: StoreRow): StoreDto {
  const layout = safeJsonParse<StoreLayoutSection[]>(
    row.layout_config,
    DEFAULT_LAYOUT_CONFIG
  );
  return {
    id: row.id,
    owner_user_id: row.owner_user_id,
    slug: row.slug,
    name: row.name,
    bio: row.bio,
    whatsapp_number: row.whatsapp_number,
    banner_url: row.banner_url,
    logo_url: row.logo_url,
    payment_instructions: safeJsonParse<PaymentInstructions>(
      row.payment_instructions,
      DEFAULT_PAYMENT_INSTRUCTIONS
    ),
    social_links: safeJsonParse<StoreLink[]>(row.social_links, []),
    theme_config: safeJsonParse<StoreThemeConfig>(
      row.theme_config,
      DEFAULT_THEME_CONFIG
    ),
    layout_config: [...layout].sort((a, b) => a.order - b.order),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function toCatalogProductTypeDto(
  row: ProductTypeRow
): CatalogProductTypeDto {
  return {
    id: row.id,
    store_id: row.store_id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    is_system: row.is_system,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function toProductPriceDto(row: ProductPriceRow): ProductPriceDto {
  return {
    id: row.id,
    product_id: row.product_id,
    variant_id: row.variant_id,
    price: row.price,
    cost_price: row.cost_price,
    effective_from: row.effective_from,
    effective_to: row.effective_to,
  };
}

export function toProductAuditLogDto(
  row: ProductAuditLogRow
): ProductAuditLogDto {
  return {
    id: row.id,
    store_id: row.store_id,
    product_id: row.product_id,
    product_code_snapshot: row.product_code_snapshot,
    product_name_snapshot: row.product_name_snapshot,
    variant_id: row.variant_id,
    variant_label_snapshot: row.variant_label_snapshot,
    actor_user_id: row.actor_user_id,
    actor_email: row.actor_email,
    action: row.action as ProductAuditAction,
    changes: safeJsonParse<Record<string, ProductAuditFieldDiff>>(
      row.changes,
      {}
    ),
    created_at: row.created_at,
  };
}

function resolveDiscountForPrice(
  productId: string,
  price: number,
  itemDiscounts?: PromotionRow[]
): { discountedPrice: number | null; activeDiscountLabel: string | null } {
  if (!itemDiscounts || price <= 0) {
    return { discountedPrice: null, activeDiscountLabel: null };
  }
  const now = new Date().toISOString();
  const matching = itemDiscounts.find(
    (p) =>
      p.type === "item_discount" &&
      p.target_product_id === productId &&
      p.is_active &&
      isWithinWindow(p.starts_at, p.ends_at, now)
  );
  if (!matching) {
    return { discountedPrice: null, activeDiscountLabel: null };
  }
  const disc = calculateDiscountAmount(
    price,
    matching.discount_type as DiscountType,
    matching.discount_value
  );
  if (disc <= 0) {
    return { discountedPrice: null, activeDiscountLabel: null };
  }
  return {
    discountedPrice: Math.max(0, price - disc),
    activeDiscountLabel:
      matching.discount_type === "percentage"
        ? `${matching.discount_value}% OFF`
        : `Rp ${matching.discount_value.toLocaleString("id-ID")} OFF`,
  };
}

export function toProductVariantDto(
  row: ProductVariantRow,
  activePrice: ProductPriceRow | null,
  opts?: {
    includeCostPrice?: boolean;
    itemDiscounts?: PromotionRow[];
  }
): ProductVariantDto {
  const currentPrice = activePrice?.price ?? 0;
  const { discountedPrice, activeDiscountLabel } = resolveDiscountForPrice(
    row.product_id,
    currentPrice,
    opts?.itemDiscounts
  );

  const dimensions = row.dimensions_cm
    ? safeJsonParse<VariantDimensions | null>(row.dimensions_cm, null)
    : null;

  return {
    id: row.id,
    product_id: row.product_id,
    store_id: row.store_id,
    sku: row.sku,
    label: row.label,
    is_default: row.is_default,
    is_active: row.is_active,
    stock_qty: row.stock_qty,
    current_price: currentPrice,
    ...(opts?.includeCostPrice
      ? { current_cost_price: activePrice?.cost_price ?? 0 }
      : {}),
    discounted_price: discountedPrice,
    active_discount_label: activeDiscountLabel,
    color:
      row.color_name && row.color_hex
        ? { name: row.color_name, hex: row.color_hex }
        : null,
    size: row.size,
    weight_kg: row.weight_kg,
    dimensions_cm: dimensions,
    custom_attributes: safeJsonParse<CustomAttribute[]>(
      row.custom_attributes,
      []
    ),
    image_url: row.image_url,
    sort_order: row.sort_order,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function toProductDto(
  row: ProductRow,
  activePrice: ProductPriceRow | null,
  opts?: {
    includeCostPrice?: boolean;
    itemDiscounts?: PromotionRow[];
    productType?: ProductTypeRow | null;
    tags?: string[];
    variants?: ProductVariantDto[];
  }
): ProductDto {
  const variants = opts?.variants ?? [];
  const activeVariants = variants.filter((v) => v.is_active);
  const pricingPool = activeVariants.length > 0 ? activeVariants : variants;

  const defaultVariant =
    variants.find((v) => v.is_default) ?? variants[0] ?? null;

  const currentPrice = defaultVariant
    ? defaultVariant.current_price
    : (activePrice?.price ?? 0);
  const currentCostPrice = defaultVariant
    ? (defaultVariant.current_cost_price ?? 0)
    : (activePrice?.cost_price ?? 0);

  const minPrice =
    pricingPool.length > 0
      ? Math.min(...pricingPool.map((v) => v.current_price))
      : currentPrice;
  const maxPrice =
    pricingPool.length > 0
      ? Math.max(...pricingPool.map((v) => v.current_price))
      : currentPrice;

  const totalStock =
    variants.length > 0
      ? activeVariants.reduce((sum, v) => sum + v.stock_qty, 0)
      : row.stock_qty;

  const { discountedPrice, activeDiscountLabel } = resolveDiscountForPrice(
    row.id,
    minPrice,
    opts?.itemDiscounts
  );

  return {
    id: row.id,
    store_id: row.store_id,
    product_code: row.product_code,
    slug: row.slug,
    name: row.name,
    description: row.description,
    type: row.type as ProductType,
    product_type_id: row.product_type_id,
    product_type: opts?.productType
      ? toCatalogProductTypeDto(opts.productType)
      : null,
    tags: opts?.tags ?? [],
    variants,
    stock_qty: totalStock,
    total_stock: totalStock,
    image_urls: safeJsonParse<string[]>(row.image_urls, []),
    is_active: row.is_active,
    current_price: currentPrice,
    min_price: minPrice,
    max_price: maxPrice,
    ...(opts?.includeCostPrice ? { current_cost_price: currentCostPrice } : {}),
    discounted_price: discountedPrice,
    active_discount_label: activeDiscountLabel,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function toPreorderBatchDto(
  row: PreorderBatchRow,
  product?: ProductDto | null
): PreorderBatchDto {
  return {
    id: row.id,
    store_id: row.store_id,
    product_id: row.product_id,
    product_name: product?.name,
    product_slug: product?.slug,
    product_image_url: product?.image_urls[0] ?? null,
    product_price: product?.min_price ?? product?.current_price,
    discounted_price: product?.discounted_price ?? null,
    batch_name: row.batch_name,
    open_at: row.open_at,
    close_at: row.close_at,
    max_quota: row.max_quota,
    reserved_qty: row.reserved_qty,
    remaining_quota:
      row.max_quota === null
        ? null
        : Math.max(0, row.max_quota - row.reserved_qty),
    estimated_ship_date: row.estimated_ship_date,
    allow_dp: row.allow_dp,
    dp_percentage: row.dp_percentage,
    status: row.status as PreorderBatchStatus,
  };
}

export function toPromotionDto(
  row: PromotionRow,
  targetProductName?: string | null
): PromotionDto {
  return {
    id: row.id,
    store_id: row.store_id,
    type: row.type as PromotionType,
    code: row.code,
    target_product_id: row.target_product_id,
    target_product_name: targetProductName ?? null,
    discount_type: row.discount_type as DiscountType,
    discount_value: row.discount_value,
    min_order_amount: row.min_order_amount,
    max_uses: row.max_uses,
    used_count: row.used_count,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    is_active: row.is_active,
  };
}

export function toOrderShipmentDto(
  row: HydratedOrderRow["shipments"][number]
): OrderShipmentDto {
  return {
    id: row.id,
    order_id: row.order_id,
    store_id: row.store_id,
    method: row.method as ShipmentMethod,
    courier: row.courier,
    tracking_number: row.tracking_number,
    status: row.status as ShipmentStatus,
    notes: row.notes,
    superseded_by_shipment_id: row.superseded_by_shipment_id,
    shipped_at: row.shipped_at,
    delivered_at: row.delivered_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function toOrderDto(
  hydrated: HydratedOrderRow,
  opts?: { includeCostPrice?: boolean }
): OrderDto {
  const { order, customer, items, payments, shipments, batchName } = hydrated;
  const verifiedPaid = payments
    .filter((p) => p.status === "verified")
    .reduce((sum, p) => sum + p.amount, 0);
  const remainingDue = Math.max(0, order.total_amount - verifiedPaid);

  return {
    id: order.id,
    store_id: order.store_id,
    customer_id: order.customer_id,
    customer_name: customer?.name ?? "Guest",
    customer_phone: customer?.phone ?? "",
    customer_email: customer?.email ?? null,
    customer_address: customer?.address ?? null,
    order_number: order.order_number,
    order_token: order.order_token,
    order_type: order.order_type as OrderType,
    preorder_batch_id: order.preorder_batch_id,
    preorder_batch_name: batchName,
    channel: order.channel as OrderChannel,
    subtotal: order.subtotal,
    promo_id: order.promo_id,
    discount_amount: order.discount_amount,
    shipping_fee: order.shipping_fee,
    total_amount: order.total_amount,
    payment_plan: order.payment_plan as PaymentPlan,
    dp_amount_due: order.dp_amount_due,
    remaining_amount_due: remainingDue,
    status: order.status as OrderStatus,
    tracking_number: order.tracking_number,
    courier: order.courier,
    notes: order.notes,
    items: items.map((item) => ({
      id: item.id,
      order_id: item.order_id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      product_code_snapshot: item.product_code_snapshot,
      product_name_snapshot: item.product_name_snapshot,
      variant_label_snapshot: item.variant_label_snapshot,
      unit_price_snapshot: item.unit_price_snapshot,
      ...(opts?.includeCostPrice
        ? { cost_price_snapshot: item.cost_price_snapshot }
        : {}),
      quantity: item.quantity,
      line_total: item.line_total,
    })),
    payments: payments.map((p) => ({
      id: p.id,
      order_id: p.order_id,
      payment_stage: p.payment_stage as PaymentStage,
      amount: p.amount,
      proof_url: p.proof_url,
      status: p.status as PaymentStatus,
      verified_by: p.verified_by,
      verified_at: p.verified_at,
      rejection_reason: p.rejection_reason,
      created_at: p.created_at,
    })),
    shipments: shipments.map(toOrderShipmentDto),
    created_at: order.created_at,
    updated_at: order.updated_at,
  };
}
