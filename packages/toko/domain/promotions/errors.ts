export type PromotionDomainErrorCode =
  | "INVALID_PROMOTION"
  | "INVALID_DISCOUNT"
  | "INVALID_VOUCHER_CODE"
  | "VOUCHER_INACTIVE"
  | "VOUCHER_EXPIRED"
  | "VOUCHER_USAGE_LIMIT_REACHED"
  | "VOUCHER_MIN_ORDER_NOT_MET";

export class PromotionDomainError extends Error {
  readonly code: PromotionDomainErrorCode;

  constructor(code: PromotionDomainErrorCode, message: string) {
    super(message);
    this.name = "PromotionDomainError";
    this.code = code;
  }
}
