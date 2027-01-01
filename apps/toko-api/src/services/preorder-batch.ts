import {
  executeCreatePreorderBatch,
  executeDeletePreorderBatch,
  executeUpdatePreorderBatch,
} from "@niwa/toko/application";
import type {
  CreatePreorderBatchInput,
  PreorderBatchDto,
  UpdatePreorderBatchInput,
} from "@niwa/toko-validators";
import { createDrizzlePreorderBatchRepository } from "../adapters/preorder-batch-repository";
import { createDrizzleProductRepository } from "../adapters/product-repository";
import { TokoErrors } from "../errors";
import { mapTokoDomainError } from "../errors/map-domain-error";
import type { PreorderBatchRepo } from "../repositories/preorder-batch";
import type { ProductRepo } from "../repositories/product";
import type { PromotionRepo } from "../repositories/promotion";
import type { StoreRepo } from "../repositories/store";
import type { AuthUser } from "../types/auth";
import { generateId } from "../utils/id";
import { toPreorderBatchDto, toProductDto, toProductVariantDto } from "./mappers";
import { createStoreService } from "./store";

export function createPreorderBatchService(deps: {
  storeRepo: StoreRepo;
  productRepo: ProductRepo;
  promotionRepo: PromotionRepo;
  batchRepo: PreorderBatchRepo;
}) {
  const { storeRepo, productRepo, promotionRepo, batchRepo } = deps;
  const storeService = createStoreService({ storeRepo });

  async function hydrateBatches(
    storeId: string,
    batches: Awaited<ReturnType<PreorderBatchRepo["listByStore"]>>
  ): Promise<PreorderBatchDto[]> {
    if (batches.length === 0) return [];
    const productIds = Array.from(new Set(batches.map((b) => b.product_id)));
    const [prodRows, allVariants, prices, promos] = await Promise.all([
      productRepo.findByIds(productIds),
      productRepo.listVariantsByProductIds(productIds),
      productRepo.listActivePricesForProducts(productIds),
      promotionRepo.listByStore(storeId, { activeOnly: true }),
    ]);
    const variantIds = allVariants.map((v) => v.id);
    const variantPrices =
      variantIds.length > 0
        ? await productRepo.listActivePricesForVariants(variantIds)
        : [];
    const variantPriceMap = new Map(
      variantPrices.filter((p) => p.variant_id).map((p) => [p.variant_id!, p])
    );
    const priceMap = new Map(prices.map((p) => [p.product_id, p]));
    const variantsByProduct = new Map<
      string,
      ReturnType<typeof toProductVariantDto>[]
    >();
    for (const v of allVariants) {
      if (!v.is_active) continue;
      const list = variantsByProduct.get(v.product_id) ?? [];
      list.push(
        toProductVariantDto(
          v,
          variantPriceMap.get(v.id) ?? priceMap.get(v.product_id) ?? null,
          { includeCostPrice: false, itemDiscounts: promos }
        )
      );
      variantsByProduct.set(v.product_id, list);
    }
    const prodMap = new Map(
      prodRows.map((p) => [
        p.id,
        toProductDto(p, priceMap.get(p.id) ?? null, {
          includeCostPrice: false,
          itemDiscounts: promos,
          variants: variantsByProduct.get(p.id) ?? [],
        }),
      ])
    );
    return batches.map((b) => toPreorderBatchDto(b, prodMap.get(b.product_id)));
  }

  return {
    async listPublicOpenByStore(storeId: string): Promise<PreorderBatchDto[]> {
      const rows = await batchRepo.listByStore(storeId, { openOnly: true });
      return hydrateBatches(storeId, rows);
    },

    async listPublicByProduct(
      storeId: string,
      productId: string
    ): Promise<PreorderBatchDto[]> {
      const rows = await batchRepo.listByProduct(productId);
      const openRows = rows.filter((b) => b.status === "open");
      return hydrateBatches(storeId, openRows);
    },

    async listAdminByStore(
      storeId: string,
      user: AuthUser
    ): Promise<PreorderBatchDto[]> {
      await storeService.assertStoreOwner(storeId, user);
      const rows = await batchRepo.listByStore(storeId);
      return hydrateBatches(storeId, rows);
    },

    async createBatch(
      storeId: string,
      user: AuthUser,
      input: CreatePreorderBatchInput
    ): Promise<PreorderBatchDto> {
      await storeService.assertStoreOwner(storeId, user);

      const batchId = generateId("batch");
      try {
        await executeCreatePreorderBatch(
          {
            productRepo: createDrizzleProductRepository(productRepo),
            batchRepo: createDrizzlePreorderBatchRepository(batchRepo),
          },
          {
            id: batchId,
            storeId,
            productId: input.product_id,
            batchName: input.batch_name,
            openAt: input.open_at,
            closeAt: input.close_at,
            maxQuota: input.max_quota,
            estimatedShipDate: input.estimated_ship_date,
            allowDp: input.allow_dp,
            dpPercentage: input.dp_percentage,
            status: input.status ?? "open",
          }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const row = await batchRepo.findById(batchId);
      const [hydrated] = await hydrateBatches(storeId, [row!]);
      return hydrated!;
    },

    async updateBatch(
      storeId: string,
      batchId: string,
      user: AuthUser,
      input: UpdatePreorderBatchInput
    ): Promise<PreorderBatchDto> {
      await storeService.assertStoreOwner(storeId, user);

      try {
        await executeUpdatePreorderBatch(
          { batchRepo: createDrizzlePreorderBatchRepository(batchRepo) },
          {
            storeId,
            batchId,
            batchName: input.batch_name,
            openAt: input.open_at,
            closeAt: input.close_at,
            maxQuota: input.max_quota,
            estimatedShipDate: input.estimated_ship_date,
            allowDp: input.allow_dp,
            dpPercentage: input.dp_percentage,
            status: input.status,
          }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const updated = await batchRepo.findById(batchId);
      const [hydrated] = await hydrateBatches(storeId, [updated!]);
      return hydrated!;
    },

    async deleteBatch(
      storeId: string,
      batchId: string,
      user: AuthUser
    ): Promise<void> {
      await storeService.assertStoreOwner(storeId, user);

      try {
        await executeDeletePreorderBatch(
          { batchRepo: createDrizzlePreorderBatchRepository(batchRepo) },
          { storeId, batchId }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }
    },
  };
}

export type PreorderBatchService = ReturnType<typeof createPreorderBatchService>;
