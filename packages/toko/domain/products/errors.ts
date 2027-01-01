export type ProductDomainErrorCode =
  | "INVALID_MONEY"
  | "INVALID_VARIANT_OPTION"
  | "INVALID_PRODUCT"
  | "INVALID_VARIANT"
  | "DUPLICATE_VARIANT_ID"
  | "DUPLICATE_VARIANT_SKU"
  | "DUPLICATE_VARIANT_OPTIONS"
  | "VARIANT_NOT_FOUND"
  | "CANNOT_DELETE_LAST_VARIANT"
  | "PRODUCT_TYPE_MISMATCH"
  | "INVALID_QUANTITY"
  | "INSUFFICIENT_STOCK";

export class ProductDomainError extends Error {
  readonly code: ProductDomainErrorCode;

  constructor(code: ProductDomainErrorCode, message: string) {
    super(message);
    this.name = "ProductDomainError";
    this.code = code;
  }
}
