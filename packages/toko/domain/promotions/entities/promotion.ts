import {
  createMoney,
  isWithinDateWindow,
  type DateWindow,
  type Money,
} from "../../shared/index.ts";
import { PromotionDomainError } from "../errors.ts";
import { calculateDiscount, type Discount } from "../value-objects/discount.ts";
import { normalizeVoucherCode } from "../value-objects/voucher-code.ts";

export type PromotionType = "voucher" | "item_discount";

export interface Promotion {
  readonly id: string;
  readonly storeId: string;
  readonly type: PromotionType;
  readonly code: string | null;
  readonly targetProductId: string | null;
  readonly discount: Discount;
  readonly minOrderAmount: Money;
  readonly maxUses: number | null;
  readonly usedCount: number;
  readonly window: DateWindow;
  readonly isActive: boolean;
}

export interface CreatePromotionInput {
  id: string;
  storeId: string;
  type: PromotionType;
  code?: string | null;
  targetProductId?: string | null;
  discount: Discount;
  minOrderAmount: Money;
  maxUses?: number | null;
  usedCount?: number;
  window: DateWindow;
  isActive?: boolean;
}

export function createPromotion(input: CreatePromotionInput): Promotion {
  const id = input.id.trim();
  const storeId = input.storeId.trim();
  if (!id || !storeId) {
    throw new PromotionDomainError(
      "INVALID_PROMOTION",
      "Promotion id and storeId are required"
    );
  }

  const usedCount = input.usedCount ?? 0;
  if (!Number.isInteger(usedCount) || usedCount < 0) {
    throw new PromotionDomainError(
      "INVALID_PROMOTION",
      "Promotion usedCount must be a non-negative integer"
    );
  }

  const maxUses = input.maxUses ?? null;
  if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses <= 0)) {
    throw new PromotionDomainError(
      "INVALID_PROMOTION",
      "Promotion maxUses must be a positive integer when set"
    );
  }

  const code =
    input.type === "voucher"
      ? normalizeVoucherCode(input.code ?? "")
      : null;

  return Object.freeze({
    id,
    storeId,
    type: input.type,
    code,
    targetProductId:
      input.type === "item_discount" ? (input.targetProductId ?? null) : null,
    discount: input.discount,
    minOrderAmount: input.minOrderAmount,
    maxUses,
    usedCount,
    window: input.window,
    isActive: input.isActive ?? true,
  });
}

export function isPromotionUsableAt(
  promotion: Promotion,
  nowIso = new Date().toISOString()
): boolean {
  if (!promotion.isActive) return false;
  if (!isWithinDateWindow(promotion.window, nowIso)) return false;
  if (promotion.maxUses !== null && promotion.usedCount >= promotion.maxUses) {
    return false;
  }
  return true;
}

export function validateVoucherForSubtotal(
  promotion: Promotion,
  subtotal: Money,
  nowIso = new Date().toISOString()
): Money {
  if (promotion.type !== "voucher" || !promotion.isActive) {
    throw new PromotionDomainError(
      "VOUCHER_INACTIVE",
      "Voucher code is invalid or inactive"
    );
  }
  if (!isWithinDateWindow(promotion.window, nowIso)) {
    throw new PromotionDomainError(
      "VOUCHER_EXPIRED",
      "Voucher code has expired or is not yet active"
    );
  }
  if (promotion.maxUses !== null && promotion.usedCount >= promotion.maxUses) {
    throw new PromotionDomainError(
      "VOUCHER_USAGE_LIMIT_REACHED",
      "Voucher usage limit has been reached"
    );
  }
  if (subtotal.amount < promotion.minOrderAmount.amount) {
    throw new PromotionDomainError(
      "VOUCHER_MIN_ORDER_NOT_MET",
      `Minimum order of Rp ${promotion.minOrderAmount.amount.toLocaleString("id-ID")} is required for this voucher`
    );
  }

  return calculateDiscount(promotion.discount, subtotal);
}

export function applyItemDiscount(
  promotions: readonly Promotion[],
  productId: string,
  unitPrice: Money,
  nowIso = new Date().toISOString()
): Money {
  const match = promotions.find(
    (p) =>
      p.type === "item_discount" &&
      p.targetProductId === productId &&
      isPromotionUsableAt(p, nowIso)
  );
  if (!match) return unitPrice;
  const discount = calculateDiscount(match.discount, unitPrice);
  return createMoney(
    Math.max(0, unitPrice.amount - discount.amount),
    unitPrice.currency
  );
}

export interface UpdatePromotionPatch {
  code?: string | null;
  targetProductId?: string | null;
  discount?: Discount;
  minOrderAmount?: Money;
  maxUses?: number | null;
  window?: DateWindow;
  isActive?: boolean;
}

export function updatePromotion(
  promotion: Promotion,
  patch: UpdatePromotionPatch
): Promotion {
  const nextMaxUses =
    patch.maxUses !== undefined ? patch.maxUses : promotion.maxUses;
  if (nextMaxUses !== null && (!Number.isInteger(nextMaxUses) || nextMaxUses <= 0)) {
    throw new PromotionDomainError(
      "INVALID_PROMOTION",
      "Promotion maxUses must be a positive integer when set"
    );
  }

  const nextCode =
    promotion.type === "voucher"
      ? patch.code !== undefined
        ? patch.code
          ? normalizeVoucherCode(patch.code)
          : null
        : promotion.code
      : null;

  return Object.freeze({
    ...promotion,
    code: nextCode,
    targetProductId:
      promotion.type === "item_discount"
        ? patch.targetProductId !== undefined
          ? patch.targetProductId
          : promotion.targetProductId
        : null,
    discount: patch.discount ?? promotion.discount,
    minOrderAmount: patch.minOrderAmount ?? promotion.minOrderAmount,
    maxUses: nextMaxUses,
    window: patch.window ?? promotion.window,
    isActive: patch.isActive ?? promotion.isActive,
  });
}

export function consumePromotionUse(promotion: Promotion): Promotion {
  if (promotion.maxUses !== null && promotion.usedCount >= promotion.maxUses) {
    throw new PromotionDomainError(
      "VOUCHER_USAGE_LIMIT_REACHED",
      "Voucher usage limit has been reached"
    );
  }
  return Object.freeze({ ...promotion, usedCount: promotion.usedCount + 1 });
}
