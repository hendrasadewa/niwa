import type { ProductRepository } from "@niwa/toko/domain/products";
import {
  createDiscount,
  createPromotion,
  PromotionDomainError,
  type DiscountType,
  type Promotion,
  type PromotionRepository,
  type PromotionType,
} from "@niwa/toko/domain/promotions";
import { createDateWindow, createMoney } from "@niwa/toko/domain/shared";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface CreatePromotionCommand {
  readonly id: string;
  readonly storeId: string;
  readonly type: PromotionType;
  readonly code?: string | null;
  readonly targetProductId?: string | null;
  readonly discountType: DiscountType;
  readonly discountValue: number;
  readonly minOrderAmount?: number;
  readonly maxUses?: number | null;
  readonly startsAt: string;
  readonly endsAt: string;
  readonly isActive?: boolean;
}

export interface CreatePromotionDeps {
  readonly promotionRepo: PromotionRepository;
  readonly productRepo: ProductRepository;
}

export async function executeCreatePromotion(
  deps: CreatePromotionDeps,
  command: CreatePromotionCommand
): Promise<Promotion> {
  const promotion = createPromotion({
    id: command.id,
    storeId: command.storeId,
    type: command.type,
    code: command.code,
    targetProductId: command.targetProductId,
    discount: createDiscount(command.discountType, command.discountValue),
    minOrderAmount: createMoney(command.minOrderAmount ?? 0),
    maxUses: command.maxUses ?? null,
    window: createDateWindow(command.startsAt, command.endsAt),
    isActive: command.isActive ?? true,
  });

  if (promotion.code) {
    const existing = await deps.promotionRepo.findVoucherByCode(
      command.storeId,
      promotion.code
    );
    if (existing) {
      throw new PromotionDomainError(
        "VOUCHER_CODE_TAKEN",
        `Voucher code "${promotion.code}" already exists in this store`,
        promotion.code
      );
    }
  }

  if (promotion.type === "item_discount" && promotion.targetProductId) {
    const product = await deps.productRepo.findById(promotion.targetProductId);
    if (!product || product.storeId !== command.storeId) {
      throw new ApplicationError(
        "PRODUCT_NOT_FOUND",
        `Product "${promotion.targetProductId}" not found`
      );
    }
  }

  await deps.promotionRepo.save(promotion);
  return promotion;
}
