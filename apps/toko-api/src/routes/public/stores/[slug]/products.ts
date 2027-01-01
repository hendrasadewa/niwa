import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { requireParam } from "../../../params";
import {
  getPreorderBatchService,
  getProductService,
  getStoreService,
} from "../../../services";

export const publicProductsRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    const slug = requireParam(c, "slug");
    const type = c.req.query("type") || undefined;
    const productTypeId = c.req.query("productTypeId") || undefined;
    const tag = c.req.query("tag") || undefined;
    const q = c.req.query("q") || undefined;
    const store = await getStoreService(c).getBySlug(slug);
    const products = await getProductService(c).listPublicByStore(store.id, {
      type,
      productTypeId,
      tag,
      q,
    });
    return c.json({ products });
  })
  .get("/:productSlug", async (c) => {
    const slug = requireParam(c, "slug");
    const productSlug = c.req.param("productSlug");
    const store = await getStoreService(c).getBySlug(slug);
    const product = await getProductService(c).getPublicBySlug(
      store.id,
      productSlug
    );
    const preorderBatches =
      product.type === "preorder"
        ? await getPreorderBatchService(c).listPublicByProduct(
            store.id,
            product.id
          )
        : [];

    return c.json({
      store,
      product,
      preorder_batches: preorderBatches,
    });
  });
