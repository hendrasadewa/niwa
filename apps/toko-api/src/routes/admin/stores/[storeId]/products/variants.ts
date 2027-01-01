import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import {
  CreateProductVariantSchema,
  UpdateProductPriceSchema,
  UpdateProductVariantSchema,
  validate,
} from "../../../../../validators";
import { getAdminServices } from "../../../services";

export const productVariantsRoutes = new Hono<AppEnv>();

productVariantsRoutes.post(
  "/",
  validate("json", CreateProductVariantSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId")!;
    const productId = c.req.param("productId")!;
    const body = c.req.valid("json");
    const { productService } = getAdminServices(c);
    const variant = await productService.createVariant(
      storeId,
      productId,
      user,
      body
    );
    return c.json({ variant }, 201);
  }
);

productVariantsRoutes.patch(
  "/:variantId",
  validate("json", UpdateProductVariantSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId")!;
    const productId = c.req.param("productId")!;
    const variantId = c.req.param("variantId");
    const body = c.req.valid("json");
    const { productService } = getAdminServices(c);
    const variant = await productService.updateVariant(
      storeId,
      productId,
      variantId,
      user,
      body
    );
    return c.json({ variant });
  }
);

productVariantsRoutes.delete("/:variantId", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
  const productId = c.req.param("productId")!;
  const variantId = c.req.param("variantId");
  const { productService } = getAdminServices(c);
  await productService.deleteVariant(storeId, productId, variantId, user);
  return c.json({ deleted: true });
});

productVariantsRoutes.get("/:variantId/prices", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
  const productId = c.req.param("productId")!;
  const variantId = c.req.param("variantId");
  const { productService } = getAdminServices(c);
  const prices = await productService.listVariantPriceHistory(
    storeId,
    productId,
    variantId,
    user
  );
  return c.json({ prices });
});

productVariantsRoutes.post(
  "/:variantId/prices",
  validate("json", UpdateProductPriceSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId")!;
    const productId = c.req.param("productId")!;
    const variantId = c.req.param("variantId");
    const body = c.req.valid("json");
    const { productService } = getAdminServices(c);
    const price = await productService.rotateVariantPrice(
      storeId,
      productId,
      variantId,
      user,
      body
    );
    return c.json({ price }, 201);
  }
);
