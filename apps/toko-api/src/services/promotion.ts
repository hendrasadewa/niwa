import { executeValidateVoucher } from "@niwa/toko/application";
import { isPromotionUsableAt } from "@niwa/toko/domain/promotions";
import type {
  CreatePromotionInput,
  PromotionDto,
  UpdatePromotionInput,
  ValidateVoucherInput,
} from "@niwa/toko-validators";
import {
  createDrizzlePromotionRepository,
  toDomainPromotion,
} from "../adapters/promotion-repository";
import { TokoErrors } from "../errors";
import { mapTokoDomainError } from "../errors/map-domain-error";
import type { ProductRepo } from "../repositories/product";
import type { PromotionRepo } from "../repositories/promotion";
import type { StoreRepo } from "../repositories/store";
import type { AuthUser } from "../types/auth";
import { generateId } from "../utils/id";
import { toPromotionDto } from "./mappers";
import { createStoreService } from "./store";

export function createPromotionService(deps: {
  storeRepo: StoreRepo;
  productRepo: ProductRepo;
  promotionRepo: PromotionRepo;
}) {
  const { storeRepo, productRepo, promotionRepo } = deps;
  const storeService = createStoreService({ storeRepo });

  async function hydratePromotions(
    rows: Awaited<ReturnType<PromotionRepo["listByStore"]>>
  ): Promise<PromotionDto[]> {
    const prodIds = Array.from(
      new Set(
        rows
          .map((r) => r.target_product_id)
          .filter((id): id is string => Boolean(id))
      )
    );
    const products = await productRepo.findByIds(prodIds);
    const nameMap = new Map(products.map((p) => [p.id, p.name]));
    return rows.map((r) =>
      toPromotionDto(
        r,
        r.target_product_id ? (nameMap.get(r.target_product_id) ?? null) : null
      )
    );
  }

  return {
    async listPublicActiveByStore(storeId: string): Promise<PromotionDto[]> {
      const rows = await promotionRepo.listByStore(storeId, {
        activeOnly: true,
      });
      const now = new Date().toISOString();
      const validRows = rows.filter((r) =>
        isPromotionUsableAt(toDomainPromotion(r), now)
      );
      return hydratePromotions(validRows);
    },

    async listAdminByStore(
      storeId: string,
      user: AuthUser
    ): Promise<PromotionDto[]> {
      await storeService.assertStoreOwner(storeId, user);
      const rows = await promotionRepo.listByStore(storeId);
      return hydratePromotions(rows);
    },

    async validateVoucher(
      storeId: string,
      input: ValidateVoucherInput
    ): Promise<{
      promotion: PromotionDto;
      discount_amount: number;
    }> {
      const domainRepo = createDrizzlePromotionRepository(promotionRepo);
      try {
        const result = await executeValidateVoucher(
          { promotionRepo: domainRepo },
          {
            storeId,
            code: input.code,
            subtotalAmount: input.subtotal,
          }
        );
        const promoRow = await promotionRepo.findVoucherByCode(
          storeId,
          result.promotion.code!
        );
        if (!promoRow) {
          throw TokoErrors.voucherInvalid("Voucher code is invalid or inactive");
        }
        return {
          promotion: toPromotionDto(promoRow),
          discount_amount: result.discountAmount.amount,
        };
      } catch (err) {
        mapTokoDomainError(err);
      }
    },

    async createPromotion(
      storeId: string,
      user: AuthUser,
      input: CreatePromotionInput
    ): Promise<PromotionDto> {
      await storeService.assertStoreOwner(storeId, user);

      const normalizedCode =
        input.type === "voucher" && input.code
          ? input.code.trim().toUpperCase()
          : null;

      if (normalizedCode) {
        const existing = await promotionRepo.findVoucherByCode(
          storeId,
          normalizedCode
        );
        if (existing) throw TokoErrors.voucherCodeTaken(normalizedCode);
      }

      if (input.type === "item_discount" && input.target_product_id) {
        const product = await productRepo.findById(input.target_product_id);
        if (!product || product.store_id !== storeId) {
          throw TokoErrors.productNotFound();
        }
      }

      const row = await promotionRepo.create({
        id: generateId("promo"),
        store_id: storeId,
        type: input.type,
        code: normalizedCode,
        target_product_id:
          input.type === "item_discount" ? (input.target_product_id ?? null) : null,
        discount_type: input.discount_type,
        discount_value: input.discount_value,
        min_order_amount: input.min_order_amount ?? 0,
        max_uses: input.max_uses ?? null,
        used_count: 0,
        starts_at: input.starts_at,
        ends_at: input.ends_at,
        is_active: input.is_active ?? true,
      });

      const [hydrated] = await hydratePromotions([row]);
      return hydrated!;
    },

    async updatePromotion(
      storeId: string,
      promoId: string,
      user: AuthUser,
      input: UpdatePromotionInput
    ): Promise<PromotionDto> {
      await storeService.assertStoreOwner(storeId, user);
      const existing = await promotionRepo.findById(promoId);
      if (!existing || existing.store_id !== storeId) {
        throw TokoErrors.promotionNotFound();
      }

      const updated = await promotionRepo.update(promoId, {
        ...(input.code !== undefined
          ? { code: input.code ? input.code.trim().toUpperCase() : null }
          : {}),
        ...(input.target_product_id !== undefined
          ? { target_product_id: input.target_product_id }
          : {}),
        ...(input.discount_type !== undefined
          ? { discount_type: input.discount_type }
          : {}),
        ...(input.discount_value !== undefined
          ? { discount_value: input.discount_value }
          : {}),
        ...(input.min_order_amount !== undefined
          ? { min_order_amount: input.min_order_amount }
          : {}),
        ...(input.max_uses !== undefined ? { max_uses: input.max_uses } : {}),
        ...(input.starts_at !== undefined ? { starts_at: input.starts_at } : {}),
        ...(input.ends_at !== undefined ? { ends_at: input.ends_at } : {}),
        ...(input.is_active !== undefined ? { is_active: input.is_active } : {}),
      });

      const [hydrated] = await hydratePromotions([updated!]);
      return hydrated!;
    },

    async deletePromotion(
      storeId: string,
      promoId: string,
      user: AuthUser
    ): Promise<void> {
      await storeService.assertStoreOwner(storeId, user);
      const existing = await promotionRepo.findById(promoId);
      if (!existing || existing.store_id !== storeId) {
        throw TokoErrors.promotionNotFound();
      }
      await promotionRepo.deleteById(promoId);
    },
  };
}

export type PromotionService = ReturnType<typeof createPromotionService>;
