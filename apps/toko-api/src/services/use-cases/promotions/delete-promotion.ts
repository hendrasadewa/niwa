import type {
  Promotion,
  PromotionRepository,
} from "@niwa/toko/domain/promotions";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface DeletePromotionCommand {
  readonly storeId: string;
  readonly promotionId: string;
}

export interface DeletePromotionDeps {
  readonly promotionRepo: PromotionRepository;
}

export async function executeDeletePromotion(
  deps: DeletePromotionDeps,
  command: DeletePromotionCommand
): Promise<Promotion> {
  const existing = await deps.promotionRepo.findById(command.promotionId);
  if (!existing || existing.storeId !== command.storeId) {
    throw new ApplicationError(
      "PROMOTION_NOT_FOUND",
      `Promotion "${command.promotionId}" not found`
    );
  }

  await deps.promotionRepo.deleteById(existing.id);
  return existing;
}
