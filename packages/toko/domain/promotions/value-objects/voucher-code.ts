import { PromotionDomainError } from "../errors.ts";

export function normalizeVoucherCode(raw: string): string {
  const clean = raw.trim().toUpperCase();
  if (!clean) {
    throw new PromotionDomainError(
      "INVALID_VOUCHER_CODE",
      "Voucher code cannot be empty"
    );
  }
  return clean;
}
