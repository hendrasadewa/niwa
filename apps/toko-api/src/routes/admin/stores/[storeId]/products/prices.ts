import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import { UpdateProductPriceSchema, validate } from "../../../../../validators";
import { requireParam } from "../../../../params";
import { getProductService } from "../../../../services";

export const productPricesRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const productId = requireParam(c, "productId");
    const prices = await getProductService(c).listPriceHistory(
      storeId,
      productId,
      user
    );
    return c.json({ prices });
  })
  .post("/", validate("json", UpdateProductPriceSchema), async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const productId = requireParam(c, "productId");
    const body = c.req.valid("json");
    const price = await getProductService(c).rotateProductPrice(
      storeId,
      productId,
      user,
      body
    );
    return c.json({ price }, 201);
  });
