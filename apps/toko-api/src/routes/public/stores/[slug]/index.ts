import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { requireParam } from "../../../params";
import {
  getPreorderBatchService,
  getProductService,
  getProductTypeService,
  getPromotionService,
  getStoreService,
} from "../../../services";
import { publicCheckoutRoutes } from "./checkout";
import { publicOrderByTokenRoutes } from "./orders/[orderToken]";
import { publicProductsRoutes } from "./products";
import { publicValidateVoucherRoutes } from "./vouchers/validate";

export const publicStoreBySlugRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    const slug = requireParam(c, "slug");
    const productService = getProductService(c);
    const store = await getStoreService(c).getBySlug(slug);
    const [
      readyStockProducts,
      preorderBatches,
      activePromos,
      productTypes,
      tags,
    ] = await Promise.all([
      productService.listPublicByStore(store.id, { type: "ready_stock" }),
      getPreorderBatchService(c).listPublicOpenByStore(store.id),
      getPromotionService(c).listPublicActiveByStore(store.id),
      getProductTypeService(c).listPublicForStore(store.id),
      productService.listPublicStoreTags(store.id),
    ]);

    return c.json({
      store,
      ready_stock_products: readyStockProducts,
      preorder_batches: preorderBatches,
      active_promos: activePromos,
      product_types: productTypes,
      tags,
    });
  })
  .route("/products", publicProductsRoutes)
  .route("/vouchers/validate", publicValidateVoucherRoutes)
  .route("/checkout", publicCheckoutRoutes)
  .route("/orders/:orderToken", publicOrderByTokenRoutes);
