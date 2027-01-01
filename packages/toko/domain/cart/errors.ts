export type CartDomainErrorCode =
  | "INVALID_CART"
  | "INVALID_CART_ITEM"
  | "INVALID_QUANTITY"
  | "STORE_MISMATCH"
  | "ITEM_NOT_FOUND"
  | "INSUFFICIENT_STOCK";

export class CartDomainError extends Error {
  readonly code: CartDomainErrorCode;

  constructor(code: CartDomainErrorCode, message: string) {
    super(message);
    this.name = "CartDomainError";
    this.code = code;
  }
}
