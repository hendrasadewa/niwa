import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { getPublicServices } from "../../services";

export const publicProductsRoutes = new Hono<AppEnv>();

publicProductsRoutes.get("/", async (c) => {
  const slug = c.req.param("slug")!;
  const type = c.req.query("type") || undefined;
  const productTypeId = c.req.query("productTypeId") || undefined;
  const tag = c.req.query("tag") || undefined;
  const q = c.req.query("q") || undefined;
  const { storeService, productService } = getPublicServices(c);
  const store = await storeService.getBySlug(slug);
  const products = await productService.listPublicByStore(store.id, {
    type,
    productTypeId,
    tag,
    q,
  });
  return c.json({ products });
});

publicProductsRoutes.get("/:productSlug", async (c) => {
  const slug = c.req.param("slug")!;
  const productSlug = c.req.param("productSlug");
  const { storeService, productService, batchService } = getPublicServices(c);

  const store = await storeService.getBySlug(slug);
  const product = await productService.getPublicBySlug(store.id, productSlug);
  const preorderBatches =
    product.type === "preorder"
      ? await batchService.listPublicByProduct(store.id, product.id)
      : [];

  return c.json({
    store,
    product,
    preorder_batches: preorderBatches,
  });
});
