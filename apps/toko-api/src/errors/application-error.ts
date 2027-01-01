export type ApplicationErrorCode =
  | "PRODUCT_NOT_FOUND"
  | "VARIANT_NOT_FOUND"
  | "CART_NOT_FOUND"
  | "PREORDER_BATCH_NOT_FOUND"
  | "PROMOTION_NOT_FOUND"
  | "ORDER_NOT_FOUND"
  | "SHIPMENT_NOT_FOUND";

export class ApplicationError extends Error {
  readonly code: ApplicationErrorCode;

  constructor(code: ApplicationErrorCode, message: string) {
    super(message);
    this.name = "ApplicationError";
    this.code = code;
  }
}
