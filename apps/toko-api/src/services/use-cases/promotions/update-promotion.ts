import {
  createDiscount,
  updatePromotion,
  type DiscountType,
  type Promotion,
  type PromotionRepository,
} from "@niwa/toko/domain/promotions";
import { createDateWindow, createMoney } from "@niwa/toko/domain/shared";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface UpdatePromotionCommand {
  readonly storeId: string;
  readonly promotionId: string;
  readonly code?: string | null;
  readonly targetProductId?: string | null;
  readonly discountType?: DiscountType;
  readonly discountValue?: number;
  readonly minOrderAmount?: number;
  readonly maxUses?: number | null;
  readonly startsAt?: string;
  readonly endsAt?: string;
  readonly isActive?: boolean;
}

export interface UpdatePromotionDeps {
  readonly promotionRepo: PromotionRepository;
}

export async function executeUpdatePromotion(
  deps: UpdatePromotionDeps,
  command: UpdatePromotionCommand
): Promise<Promotion> {
  const existing = await deps.promotionRepo.findById(command.promotionId);
  if (!existing || existing.storeId !== command.storeId) {
    throw new ApplicationError(
      "PROMOTION_NOT_FOUND",
      `Promotion "${command.promotionId}" not found`
    );
  }

  const nextDiscount =
    command.discountType !== undefined || command.discountValue !== undefined
      ? createDiscount(
          command.discountType ?? existing.discount.type,
          command.discountValue ?? existing.discount.value
        )
      : undefined;

  const nextWindow =
    command.startsAt !== undefined || command.endsAt !== undefined
      ? createDateWindow(
          command.startsAt ?? existing.window.startsAt,
          command.endsAt ?? existing.window.endsAt
        )
      : undefined;

  const updated = updatePromotion(existing, {
    code: command.code,
    targetProductId: command.targetProductId,
    discount: nextDiscount,
    minOrderAmount:
      command.minOrderAmount !== undefined
        ? createMoney(command.minOrderAmount)
        : undefined,
    maxUses: command.maxUses,
    window: nextWindow,
    isActive: command.isActive,
  });

  await deps.promotionRepo.save(updated);
  return updated;
}
