export type OrderDomainErrorCode =
  | "INVALID_ORDER"
  | "INVALID_ORDER_ITEM"
  | "INVALID_PAYMENT_STAGE"
  | "INSUFFICIENT_PAYMENT_TENDERED"
  | "PAYMENT_NOT_FOUND"
  | "PAYMENT_ALREADY_PROCESSED"
  | "INVALID_ORDER_TRANSITION"
  | "INVALID_FULFILLMENT";

export class OrderDomainError extends Error {
  readonly code: OrderDomainErrorCode;
  readonly fromStatus?: string;
  readonly toStatus?: string;

  constructor(
    code: OrderDomainErrorCode,
    message: string,
    meta?: { fromStatus?: string; toStatus?: string }
  ) {
    super(message);
    this.name = "OrderDomainError";
    this.code = code;
    this.fromStatus = meta?.fromStatus;
    this.toStatus = meta?.toStatus;
  }
}
