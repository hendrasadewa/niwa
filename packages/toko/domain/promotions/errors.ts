export type PromotionDomainErrorCode =
  | "INVALID_PROMOTION"
  | "INVALID_DISCOUNT"
  | "INVALID_VOUCHER_CODE"
  | "VOUCHER_CODE_TAKEN"
  | "VOUCHER_INACTIVE"
  | "VOUCHER_EXPIRED"
  | "VOUCHER_USAGE_LIMIT_REACHED"
  | "VOUCHER_MIN_ORDER_NOT_MET";

export class PromotionDomainError extends Error {
  readonly code: PromotionDomainErrorCode;
  readonly voucherCode?: string;

  constructor(
    code: PromotionDomainErrorCode,
    message: string,
    voucherCode?: string
  ) {
    super(message);
    this.name = "PromotionDomainError";
    this.code = code;
    this.voucherCode = voucherCode;
  }
}
