import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { requireParam } from "../../../params";
import { getProductService } from "../../../services";

export const storeProductTagsRoutes = new Hono<AppEnv>().get("/", async (c) => {
  const user = c.get("user")!;
  const storeId = requireParam(c, "storeId");
  const tags = await getProductService(c).listStoreTags(storeId, user);
  return c.json({ tags });
});
