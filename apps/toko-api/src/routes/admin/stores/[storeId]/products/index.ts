import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import {
  CreateProductSchema,
  UpdateProductSchema,
  validate,
} from "../../../../../validators";
import { requireParam } from "../../../../params";
import { getProductService } from "../../../../services";
import { productAuditLogsRoutes } from "./audit-logs";
import { productPricesRoutes } from "./prices";
import { productVariantsRoutes } from "./variants";

export const storeProductsRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const type = c.req.query("type") || undefined;
    const productTypeId = c.req.query("productTypeId") || undefined;
    const tag = c.req.query("tag") || undefined;
    const q = c.req.query("q") || undefined;
    const products = await getProductService(c).listAdminByStore(
      storeId,
      user,
      { type, productTypeId, tag, q }
    );
    return c.json({ products });
  })
  .post("/", validate("json", CreateProductSchema), async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const body = c.req.valid("json");
    const product = await getProductService(c).createProduct(
      storeId,
      user,
      body
    );
    return c.json({ product }, 201);
  })
  .get("/:productId", async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const productId = c.req.param("productId");
    const product = await getProductService(c).getAdminById(
      storeId,
      productId,
      user
    );
    return c.json({ product });
  })
  .patch("/:productId", validate("json", UpdateProductSchema), async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const productId = c.req.param("productId");
    const body = c.req.valid("json");
    const product = await getProductService(c).updateProduct(
      storeId,
      productId,
      user,
      body
    );
    return c.json({ product });
  })
  .delete("/:productId", async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const productId = c.req.param("productId");
    await getProductService(c).deleteProduct(storeId, productId, user);
    return c.json({ deleted: true });
  })
  .route("/:productId/audit-logs", productAuditLogsRoutes)
  .route("/:productId/prices", productPricesRoutes)
  .route("/:productId/variants", productVariantsRoutes);
