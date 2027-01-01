import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import {
  CreateProductSchema,
  UpdateProductSchema,
  validate,
} from "../../../../../validators";
import { getAdminServices } from "../../../services";
import { productAuditLogsRoutes } from "./audit-logs";
import { productPricesRoutes } from "./prices";
import { productVariantsRoutes } from "./variants";

export const storeProductsRoutes = new Hono<AppEnv>();

storeProductsRoutes.get("/", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
  const type = c.req.query("type") || undefined;
  const productTypeId = c.req.query("productTypeId") || undefined;
  const tag = c.req.query("tag") || undefined;
  const q = c.req.query("q") || undefined;
  const { productService } = getAdminServices(c);
  const products = await productService.listAdminByStore(storeId, user, {
    type,
    productTypeId,
    tag,
    q,
  });
  return c.json({ products });
});

storeProductsRoutes.post(
  "/",
  validate("json", CreateProductSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId")!;
    const body = c.req.valid("json");
    const { productService } = getAdminServices(c);
    const product = await productService.createProduct(storeId, user, body);
    return c.json({ product }, 201);
  }
);

storeProductsRoutes.get("/:productId", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
  const productId = c.req.param("productId");
  const { productService } = getAdminServices(c);
  const product = await productService.getAdminById(storeId, productId, user);
  return c.json({ product });
});

storeProductsRoutes.patch(
  "/:productId",
  validate("json", UpdateProductSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId")!;
    const productId = c.req.param("productId");
    const body = c.req.valid("json");
    const { productService } = getAdminServices(c);
    const product = await productService.updateProduct(
      storeId,
      productId,
      user,
      body
    );
    return c.json({ product });
  }
);

storeProductsRoutes.delete("/:productId", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
  const productId = c.req.param("productId");
  const { productService } = getAdminServices(c);
  await productService.deleteProduct(storeId, productId, user);
  return c.json({ deleted: true });
});

storeProductsRoutes.route("/:productId/audit-logs", productAuditLogsRoutes);
storeProductsRoutes.route("/:productId/prices", productPricesRoutes);
storeProductsRoutes.route("/:productId/variants", productVariantsRoutes);
