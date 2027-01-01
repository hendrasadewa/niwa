import {
  normalizeVoucherCode,
  PromotionDomainError,
  validateVoucherForSubtotal,
  type Promotion,
  type PromotionRepository,
} from "@niwa/toko/domain/promotions";
import { createMoney, type Money } from "@niwa/toko/domain/shared";

export interface ValidateVoucherCommand {
  readonly storeId: string;
  readonly code: string;
  readonly subtotalAmount: number;
  readonly nowIso?: string;
}

export interface ValidateVoucherResult {
  readonly promotion: Promotion;
  readonly discountAmount: Money;
}

export interface ValidateVoucherDeps {
  readonly promotionRepo: PromotionRepository;
}

export async function executeValidateVoucher(
  deps: ValidateVoucherDeps,
  command: ValidateVoucherCommand
): Promise<ValidateVoucherResult> {
  const normalizedCode = normalizeVoucherCode(command.code);
  const promotion = await deps.promotionRepo.findVoucherByCode(
    command.storeId,
    normalizedCode
  );
  if (!promotion) {
    throw new PromotionDomainError(
      "VOUCHER_INACTIVE",
      "Voucher code is invalid or inactive"
    );
  }

  const discountAmount = validateVoucherForSubtotal(
    promotion,
    createMoney(command.subtotalAmount),
    command.nowIso
  );

  return { promotion, discountAmount };
}
