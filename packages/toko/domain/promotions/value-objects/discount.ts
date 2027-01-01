import { createMoney, type Money } from "../../shared/index.ts";
import { PromotionDomainError } from "../errors.ts";

export type DiscountType = "fixed" | "percentage";

export interface Discount {
  readonly type: DiscountType;
  readonly value: number;
}

export function createDiscount(type: DiscountType, value: number): Discount {
  if (!Number.isInteger(value) || value < 0) {
    throw new PromotionDomainError(
      "INVALID_DISCOUNT",
      "Discount value must be a non-negative integer"
    );
  }
  if (type === "percentage" && value > 100) {
    throw new PromotionDomainError(
      "INVALID_DISCOUNT",
      "Percentage discount cannot exceed 100"
    );
  }
  return Object.freeze({ type, value });
}

export function calculateDiscount(discount: Discount, base: Money): Money {
  if (base.amount <= 0 || discount.value <= 0) {
    return createMoney(0, base.currency);
  }
  const raw =
    discount.type === "percentage"
      ? Math.round((base.amount * discount.value) / 100)
      : discount.value;
  const clamped = Math.max(0, Math.min(base.amount, raw));
  return createMoney(clamped, base.currency);
}
