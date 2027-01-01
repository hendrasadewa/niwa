import {
  createDiscount,
  createPromotion,
  type DiscountType,
  type Promotion,
  type PromotionRepository,
  type PromotionType,
} from "@niwa/toko/domain/promotions";
import { createDateWindow, createMoney } from "@niwa/toko/domain/shared";
import type { PromotionRow } from "../db/schema";
import type { PromotionRepo } from "../repositories/promotion";

export function toDomainPromotion(row: PromotionRow): Promotion {
  return createPromotion({
    id: row.id,
    storeId: row.store_id,
    type: row.type as PromotionType,
    code: row.code,
    targetProductId: row.target_product_id,
    discount: createDiscount(
      row.discount_type as DiscountType,
      row.discount_value
    ),
    minOrderAmount: createMoney(row.min_order_amount),
    maxUses: row.max_uses,
    usedCount: row.used_count,
    window: createDateWindow(row.starts_at, row.ends_at),
    isActive: row.is_active,
  });
}

export function createDrizzlePromotionRepository(
  promotionRepo: PromotionRepo
): PromotionRepository {
  return {
    async findVoucherByCode(storeId: string, code: string) {
      const row = await promotionRepo.findVoucherByCode(storeId, code);
      return row ? toDomainPromotion(row) : null;
    },
    async listActiveByStore(storeId: string) {
      const rows = await promotionRepo.listByStore(storeId, {
        activeOnly: true,
      });
      return rows.map(toDomainPromotion);
    },
  };
}
