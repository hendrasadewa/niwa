import type {
  CreatePreorderBatchInput,
  PreorderBatchDto,
  UpdatePreorderBatchInput,
} from "@niwa/toko-validators";
import { TokoErrors } from "../errors";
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
      const product = await productRepo.findById(input.product_id);
      if (!product || product.store_id !== storeId) {
        throw TokoErrors.productNotFound();
      }
      if (product.type !== "preorder") {
        throw TokoErrors.productTypeMismatch("preorder");
      }

      const row = await batchRepo.create({
        id: generateId("batch"),
        store_id: storeId,
        product_id: input.product_id,
        batch_name: input.batch_name,
        open_at: input.open_at,
        close_at: input.close_at,
        max_quota: input.max_quota,
        reserved_qty: 0,
        estimated_ship_date: input.estimated_ship_date,
        allow_dp: input.allow_dp,
        dp_percentage: input.allow_dp ? (input.dp_percentage ?? 50) : null,
        status: input.status ?? "open",
      });

      const [hydrated] = await hydrateBatches(storeId, [row]);
      return hydrated!;
    },

    async updateBatch(
      storeId: string,
      batchId: string,
      user: AuthUser,
      input: UpdatePreorderBatchInput
    ): Promise<PreorderBatchDto> {
      await storeService.assertStoreOwner(storeId, user);
      const existing = await batchRepo.findById(batchId);
      if (!existing || existing.store_id !== storeId) {
        throw TokoErrors.batchNotFound();
      }

      const allowDp = input.allow_dp ?? existing.allow_dp;
      const updated = await batchRepo.update(batchId, {
        ...(input.batch_name !== undefined
          ? { batch_name: input.batch_name }
          : {}),
        ...(input.open_at !== undefined ? { open_at: input.open_at } : {}),
        ...(input.close_at !== undefined ? { close_at: input.close_at } : {}),
        ...(input.max_quota !== undefined ? { max_quota: input.max_quota } : {}),
        ...(input.estimated_ship_date !== undefined
          ? { estimated_ship_date: input.estimated_ship_date }
          : {}),
        allow_dp: allowDp,
        dp_percentage: allowDp
          ? (input.dp_percentage ?? existing.dp_percentage ?? 50)
          : null,
        ...(input.status !== undefined ? { status: input.status } : {}),
      });

      const [hydrated] = await hydrateBatches(storeId, [updated!]);
      return hydrated!;
    },

    async deleteBatch(
      storeId: string,
      batchId: string,
      user: AuthUser
    ): Promise<void> {
      await storeService.assertStoreOwner(storeId, user);
      const existing = await batchRepo.findById(batchId);
      if (!existing || existing.store_id !== storeId) {
        throw TokoErrors.batchNotFound();
      }
      await batchRepo.deleteById(batchId);
    },
  };
}

export type PreorderBatchService = ReturnType<typeof createPreorderBatchService>;
