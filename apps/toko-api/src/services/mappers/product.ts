import type {
  CatalogProductTypeDto,
  CustomAttribute,
  DiscountType,
  ProductAuditAction,
  ProductAuditFieldDiff,
  ProductAuditLogDto,
  ProductDto,
  ProductPriceDto,
  ProductType,
  ProductVariantDto,
  VariantDimensions,
} from "@niwa/toko-validators";
import type {
  ProductAuditLogRow,
  ProductPriceRow,
  ProductRow,
  ProductTypeRow,
  ProductVariantRow,
  PromotionRow,
} from "../../db/schema";
import {
  calculateDiscountAmount,
  isWithinWindow,
  safeJsonParse,
} from "../../utils/pricing";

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
