import type { ProductRepo } from "../../repositories/product";
import type { ProductAuditRepo } from "../../repositories/product-audit";
import type { ProductTypeRepo } from "../../repositories/product-type";
import type { PromotionRepo } from "../../repositories/promotion";
import type { StoreRepo } from "../../repositories/store";
import { createStoreService } from "../store";
import { createProductHelpers } from "./helpers";
import { createProductPriceMethods } from "./prices";
import { createProductWriteMethods } from "./products";
import { createProductQueryMethods } from "./queries";
import { createProductVariantMethods } from "./variants";

export function createProductService(deps: {
  storeRepo: StoreRepo;
  productRepo: ProductRepo;
  productTypeRepo: ProductTypeRepo;
  productAuditRepo: ProductAuditRepo;
  promotionRepo: PromotionRepo;
}) {
  const storeService = createStoreService({ storeRepo: deps.storeRepo });
  const helpers = createProductHelpers({
    productRepo: deps.productRepo,
    productTypeRepo: deps.productTypeRepo,
    productAuditRepo: deps.productAuditRepo,
    promotionRepo: deps.promotionRepo,
  });

  return {
    ...createProductQueryMethods({
      storeService,
      productRepo: deps.productRepo,
      productAuditRepo: deps.productAuditRepo,
      helpers,
    }),
    ...createProductWriteMethods({
      storeService,
      productRepo: deps.productRepo,
      helpers,
    }),
    ...createProductVariantMethods({
      storeService,
      productRepo: deps.productRepo,
      helpers,
    }),
    ...createProductPriceMethods({
      storeService,
      productRepo: deps.productRepo,
      helpers,
    }),
  };
}

export type ProductService = ReturnType<typeof createProductService>;
