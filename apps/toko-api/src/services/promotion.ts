import {
  executeCreatePromotion,
  executeDeletePromotion,
  executeUpdatePromotion,
  executeValidateVoucher,
} from "@niwa/toko/application";
import { isPromotionUsableAt } from "@niwa/toko/domain/promotions";
import type {
  CreatePromotionInput,
  PromotionDto,
  UpdatePromotionInput,
  ValidateVoucherInput,
} from "@niwa/toko-validators";
import { createDrizzleProductRepository } from "../adapters/product-repository";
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
      const promoId = generateId("promo");

      try {
        await executeCreatePromotion(
          {
            promotionRepo: createDrizzlePromotionRepository(promotionRepo),
            productRepo: createDrizzleProductRepository(productRepo),
          },
          {
            id: promoId,
            storeId,
            type: input.type,
            code: input.code,
            targetProductId: input.target_product_id,
            discountType: input.discount_type,
            discountValue: input.discount_value,
            minOrderAmount: input.min_order_amount ?? 0,
            maxUses: input.max_uses ?? null,
            startsAt: input.starts_at,
            endsAt: input.ends_at,
            isActive: input.is_active ?? true,
          }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const row = await promotionRepo.findById(promoId);
      const [hydrated] = await hydratePromotions([row!]);
      return hydrated!;
    },

    async updatePromotion(
      storeId: string,
      promoId: string,
      user: AuthUser,
      input: UpdatePromotionInput
    ): Promise<PromotionDto> {
      await storeService.assertStoreOwner(storeId, user);

      try {
        await executeUpdatePromotion(
          { promotionRepo: createDrizzlePromotionRepository(promotionRepo) },
          {
            storeId,
            promotionId: promoId,
            code: input.code,
            targetProductId: input.target_product_id,
            discountType: input.discount_type,
            discountValue: input.discount_value,
            minOrderAmount: input.min_order_amount,
            maxUses: input.max_uses,
            startsAt: input.starts_at,
            endsAt: input.ends_at,
            isActive: input.is_active,
          }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const updated = await promotionRepo.findById(promoId);
      const [hydrated] = await hydratePromotions([updated!]);
      return hydrated!;
    },

    async deletePromotion(
      storeId: string,
      promoId: string,
      user: AuthUser
    ): Promise<void> {
      await storeService.assertStoreOwner(storeId, user);

      try {
        await executeDeletePromotion(
          { promotionRepo: createDrizzlePromotionRepository(promotionRepo) },
          { storeId, promotionId: promoId }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }
    },
  };
}

export type PromotionService = ReturnType<typeof createPromotionService>;
