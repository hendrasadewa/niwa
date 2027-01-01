import { Hono } from "hono";
import type { AppEnv } from "../../../types/env";
import { getPublicServices } from "../services";
import { publicStoreBySlugRoutes } from "./[slug]";

export const publicStoresRoutes = new Hono<AppEnv>();

publicStoresRoutes.get("/", async (c) => {
  const { storeService } = getPublicServices(c);
  const stores = await storeService.listPublicStores();
  return c.json({ stores });
});

publicStoresRoutes.route("/:slug", publicStoreBySlugRoutes);
