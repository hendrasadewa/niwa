import {
  calculateDiscount,
  createDiscount,
  type DiscountType,
} from "@niwa/toko/domain/promotions";
import {
  createDateWindow,
  createMoney,
  isWithinDateWindow,
} from "@niwa/toko/domain/shared";

export function calculateDiscountAmount(
  baseAmount: number,
  discountType: DiscountType,
  discountValue: number
): number {
  if (baseAmount <= 0 || discountValue <= 0) return 0;
  return calculateDiscount(
    createDiscount(discountType, discountValue),
    createMoney(baseAmount)
  ).amount;
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function isWithinWindow(
  startsAt: string,
  endsAt: string,
  nowIso = new Date().toISOString()
): boolean {
  try {
    return isWithinDateWindow(createDateWindow(startsAt, endsAt), nowIso);
  } catch {
    return false;
  }
}
