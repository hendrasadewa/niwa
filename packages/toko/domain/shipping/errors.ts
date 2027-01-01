export type ShippingDomainErrorCode =
  | "INVALID_SHIPMENT"
  | "SHIPMENT_IMMUTABLE"
  | "INVALID_SHIPMENT_TRANSITION";

export class ShippingDomainError extends Error {
  readonly code: ShippingDomainErrorCode;

  constructor(code: ShippingDomainErrorCode, message: string) {
    super(message);
    this.name = "ShippingDomainError";
    this.code = code;
  }
}
