import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import { UpdateProductPriceSchema, validate } from "../../../../../validators";
import { getAdminServices } from "../../../services";

export const productPricesRoutes = new Hono<AppEnv>();

productPricesRoutes.get("/", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
  const productId = c.req.param("productId")!;
  const { productService } = getAdminServices(c);
  const prices = await productService.listPriceHistory(
    storeId,
    productId,
    user
  );
  return c.json({ prices });
});

productPricesRoutes.post(
  "/",
  validate("json", UpdateProductPriceSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId")!;
    const productId = c.req.param("productId")!;
    const body = c.req.valid("json");
    const { productService } = getAdminServices(c);
    const price = await productService.rotateProductPrice(
      storeId,
      productId,
      user,
      body
    );
    return c.json({ price }, 201);
  }
);
