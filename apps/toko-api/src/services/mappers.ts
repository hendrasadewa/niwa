import {
  DEFAULT_LAYOUT_CONFIG,
  DEFAULT_PAYMENT_INSTRUCTIONS,
  DEFAULT_THEME_CONFIG,
  type OrderChannel,
  type OrderDto,
  type OrderStatus,
  type OrderType,
  type PaymentInstructions,
  type PaymentPlan,
  type PaymentStage,
  type PaymentStatus,
  type PreorderBatchDto,
  type PreorderBatchStatus,
  type ProductDto,
  type ProductPriceDto,
  type ProductType,
  type PromotionDto,
  type PromotionType,
  type DiscountType,
  type StoreDto,
  type StoreLayoutSection,
  type StoreLink,
  type StoreThemeConfig,
} from "@niwa/toko-validators";
import type {
  PreorderBatchRow,
  ProductPriceRow,
  ProductRow,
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

export function toProductPriceDto(row: ProductPriceRow): ProductPriceDto {
  return {
    id: row.id,
    product_id: row.product_id,
    price: row.price,
    cost_price: row.cost_price,
    effective_from: row.effective_from,
    effective_to: row.effective_to,
  };
}

export function toProductDto(
  row: ProductRow,
  activePrice: ProductPriceRow | null,
  opts?: {
    includeCostPrice?: boolean;
    itemDiscounts?: PromotionRow[];
  }
): ProductDto {
  const currentPrice = activePrice?.price ?? 0;
  let discountedPrice: number | null = null;
  let activeDiscountLabel: string | null = null;

  if (opts?.itemDiscounts && currentPrice > 0) {
    const now = new Date().toISOString();
    const matching = opts.itemDiscounts.find(
      (p) =>
        p.type === "item_discount" &&
        p.target_product_id === row.id &&
        p.is_active &&
        isWithinWindow(p.starts_at, p.ends_at, now)
    );
    if (matching) {
      const disc = calculateDiscountAmount(
        currentPrice,
        matching.discount_type as DiscountType,
        matching.discount_value
      );
      if (disc > 0) {
        discountedPrice = Math.max(0, currentPrice - disc);
        activeDiscountLabel =
          matching.discount_type === "percentage"
            ? `${matching.discount_value}% OFF`
            : `Rp ${matching.discount_value.toLocaleString("id-ID")} OFF`;
      }
    }
  }

  return {
    id: row.id,
    store_id: row.store_id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    type: row.type as ProductType,
    stock_qty: row.stock_qty,
    image_urls: safeJsonParse<string[]>(row.image_urls, []),
    is_active: row.is_active,
    current_price: currentPrice,
    ...(opts?.includeCostPrice
      ? { current_cost_price: activePrice?.cost_price ?? 0 }
      : {}),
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
    product_price: product?.current_price,
    discounted_price: product?.discounted_price ?? null,
    batch_name: row.batch_name,
    open_at: row.open_at,
    close_at: row.close_at,
    max_quota: row.max_quota,
    reserved_qty: row.reserved_qty,
    remaining_quota: Math.max(0, row.max_quota - row.reserved_qty),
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

export function toOrderDto(
  hydrated: HydratedOrderRow,
  opts?: { includeCostPrice?: boolean }
): OrderDto {
  const { order, customer, items, payments, batchName } = hydrated;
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
    notes: order.notes,
    items: items.map((item) => ({
      id: item.id,
      order_id: item.order_id,
      product_id: item.product_id,
      product_name_snapshot: item.product_name_snapshot,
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
    created_at: order.created_at,
    updated_at: order.updated_at,
  };
}
