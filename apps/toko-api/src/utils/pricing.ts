import type { DiscountType } from "@niwa/toko-validators";

export function calculateDiscountAmount(
  baseAmount: number,
  discountType: DiscountType,
  discountValue: number
): number {
  if (baseAmount <= 0 || discountValue <= 0) return 0;
  const raw =
    discountType === "percentage"
      ? Math.round((baseAmount * discountValue) / 100)
      : discountValue;
  return Math.max(0, Math.min(baseAmount, raw));
}

export function calculateDpAmount(
  totalAmount: number,
  dpPercentage: number
): number {
  if (totalAmount <= 0 || dpPercentage <= 0) return 0;
  return Math.round((totalAmount * dpPercentage) / 100);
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
  const now = Date.parse(nowIso);
  const start = Date.parse(startsAt);
  const end = Date.parse(endsAt);
  if (Number.isNaN(now)) return false;
  if (!Number.isNaN(start) && now < start) return false;
  if (!Number.isNaN(end) && now > end) return false;
  return true;
}
