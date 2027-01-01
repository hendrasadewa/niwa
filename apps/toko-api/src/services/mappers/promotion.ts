import type {
  DiscountType,
  PromotionDto,
  PromotionType,
} from "@niwa/toko-validators";
import type { PromotionRow } from "../../db/schema";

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
