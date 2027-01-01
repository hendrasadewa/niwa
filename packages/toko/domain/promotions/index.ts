export {
  applyItemDiscount,
  consumePromotionUse,
  createPromotion,
  isPromotionUsableAt,
  updatePromotion,
  validateVoucherForSubtotal,
  type CreatePromotionInput,
  type Promotion,
  type PromotionType,
  type UpdatePromotionPatch,
} from "./entities/promotion.ts";
export {
  PromotionDomainError,
  type PromotionDomainErrorCode,
} from "./errors.ts";
export type { PromotionRepository } from "./repositories/promotion-repository.ts";
export {
  calculateDiscount,
  createDiscount,
  type Discount,
  type DiscountType,
} from "./value-objects/discount.ts";
export { normalizeVoucherCode } from "./value-objects/voucher-code.ts";
