import type { Promotion } from "../entities/promotion.ts";

export interface PromotionRepository {
  findVoucherByCode(storeId: string, code: string): Promise<Promotion | null>;
  listActiveByStore(storeId: string): Promise<Promotion[]>;
}
