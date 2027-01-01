import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import {
  CreateProductVariantSchema,
  UpdateProductPriceSchema,
  UpdateProductVariantSchema,
  validate,
} from "../../../../../validators";
import { requireParam } from "../../../../params";
import { getProductService } from "../../../../services";

export const productVariantsRoutes = new Hono<AppEnv>()
  .post("/", validate("json", CreateProductVariantSchema), async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const productId = requireParam(c, "productId");
    const body = c.req.valid("json");
    const variant = await getProductService(c).createVariant(
      storeId,
      productId,
      user,
      body
    );
    return c.json({ variant }, 201);
  })
  .patch(
    "/:variantId",
    validate("json", UpdateProductVariantSchema),
    async (c) => {
      const user = c.get("user")!;
      const storeId = requireParam(c, "storeId");
      const productId = requireParam(c, "productId");
      const variantId = c.req.param("variantId");
      const body = c.req.valid("json");
      const variant = await getProductService(c).updateVariant(
        storeId,
        productId,
        variantId,
        user,
        body
      );
      return c.json({ variant });
    }
  )
  .delete("/:variantId", async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const productId = requireParam(c, "productId");
    const variantId = c.req.param("variantId");
    await getProductService(c).deleteVariant(
      storeId,
      productId,
      variantId,
      user
    );
    return c.json({ deleted: true });
  })
  .get("/:variantId/prices", async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const productId = requireParam(c, "productId");
    const variantId = c.req.param("variantId");
    const prices = await getProductService(c).listVariantPriceHistory(
      storeId,
      productId,
      variantId,
      user
    );
    return c.json({ prices });
  })
  .post(
    "/:variantId/prices",
    validate("json", UpdateProductPriceSchema),
    async (c) => {
      const user = c.get("user")!;
      const storeId = requireParam(c, "storeId");
      const productId = requireParam(c, "productId");
      const variantId = c.req.param("variantId");
      const body = c.req.valid("json");
      const price = await getProductService(c).rotateVariantPrice(
        storeId,
        productId,
        variantId,
        user,
        body
      );
      return c.json({ price }, 201);
    }
  );
