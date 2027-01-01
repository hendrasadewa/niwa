import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { getAdminServices } from "../../services";

export const storeProductTagsRoutes = new Hono<AppEnv>();

storeProductTagsRoutes.get("/", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
  const { productService } = getAdminServices(c);
  const tags = await productService.listStoreTags(storeId, user);
  return c.json({ tags });
});
