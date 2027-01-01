import type { OrderRepository } from "@niwa/toko/domain/orders";
import type { PreorderBatchRepository } from "@niwa/toko/domain/preorder-batches";
import type { ProductRepository } from "@niwa/toko/domain/products";
import type { PromotionRepository } from "@niwa/toko/domain/promotions";
import type { PreorderBatchRepo } from "../repositories/preorder-batch";
import type { ProductRepo } from "../repositories/product";
import type { PromotionRepo } from "../repositories/promotion";
import { createDrizzlePreorderBatchRepository } from "./preorder-batch-repository";
import { createDrizzleProductRepository } from "./product-repository";
import { createDrizzlePromotionRepository } from "./promotion-repository";

/**
 * Staging Unit-of-Work repositories for Cloudflare D1 checkout flows.
 * Reads live aggregates from D1, while deferring writes so the caller commits
 * orders + order_items + stock/quota/promo updates in a single atomic db.batch().
 */
export function createCheckoutStagingRepos(deps: {
  productRepo: ProductRepo;
  batchRepo: PreorderBatchRepo;
  promotionRepo: PromotionRepo;
}): {
  productRepo: ProductRepository;
  batchRepo: PreorderBatchRepository;
  promotionRepo: PromotionRepository;
  orderRepo: OrderRepository;
  productCodes: Map<string, string>;
} {
  const drizzleProductRepo = createDrizzleProductRepository(deps.productRepo);
  const drizzleBatchRepo = createDrizzlePreorderBatchRepository(deps.batchRepo);
  const promotionRepo = createDrizzlePromotionRepository(deps.promotionRepo);
  const productCodes = new Map<string, string>();

  const productRepo: ProductRepository = {
    async findById(productId: string) {
      const row = await deps.productRepo.findById(productId);
      if (row) {
        productCodes.set(row.id, row.product_code);
      }
      return drizzleProductRepo.findById(productId);
    },
    async save() {
      // Deferred to orderRepo.createOrderAtomic (D1 db.batch)
    },
    async deleteById() {
      // Not used during checkout
    },
  };

  const batchRepo: PreorderBatchRepository = {
    async findById(batchId: string) {
      return drizzleBatchRepo.findById(batchId);
    },
    async save() {
      // Deferred to orderRepo.createOrderAtomic (D1 db.batch)
    },
    async deleteById() {
      // Not used during checkout
    },
  };

  const orderRepo: OrderRepository = {
    async findById() {
      return null;
    },
    async save() {
      // Deferred to orderRepo.createOrderAtomic (D1 db.batch)
    },
  };

  return { productRepo, batchRepo, promotionRepo, orderRepo, productCodes };
}
