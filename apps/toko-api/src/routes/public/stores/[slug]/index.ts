import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { getPublicServices } from "../../services";
import { publicCheckoutRoutes } from "./checkout";
import { publicOrderByTokenRoutes } from "./orders/[orderToken]";
import { publicProductsRoutes } from "./products";
import { publicValidateVoucherRoutes } from "./vouchers/validate";

export const publicStoreBySlugRoutes = new Hono<AppEnv>();

publicStoreBySlugRoutes.get("/", async (c) => {
  const slug = c.req.param("slug")!;
  const {
    storeService,
    productService,
    productTypeService,
    batchService,
    promotionService,
  } = getPublicServices(c);

  const store = await storeService.getBySlug(slug);
  const [
    readyStockProducts,
    preorderBatches,
    activePromos,
    productTypes,
    tags,
  ] = await Promise.all([
    productService.listPublicByStore(store.id, { type: "ready_stock" }),
    batchService.listPublicOpenByStore(store.id),
    promotionService.listPublicActiveByStore(store.id),
    productTypeService.listPublicForStore(store.id),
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
});

publicStoreBySlugRoutes.route("/products", publicProductsRoutes);
publicStoreBySlugRoutes.route("/vouchers/validate", publicValidateVoucherRoutes);
publicStoreBySlugRoutes.route("/checkout", publicCheckoutRoutes);
publicStoreBySlugRoutes.route("/orders/:orderToken", publicOrderByTokenRoutes);
