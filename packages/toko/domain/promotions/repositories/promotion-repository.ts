import type { Promotion } from "../entities/promotion.ts";

export interface PromotionRepository {
  findById(promotionId: string): Promise<Promotion | null>;
  findVoucherByCode(storeId: string, code: string): Promise<Promotion | null>;
  listActiveByStore(storeId: string): Promise<Promotion[]>;
  save(promotion: Promotion): Promise<void>;
  deleteById(promotionId: string): Promise<void>;
}
