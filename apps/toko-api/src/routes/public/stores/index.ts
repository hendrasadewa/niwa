import { Hono } from "hono";
import type { AppEnv } from "../../../types/env";
import { getStoreService } from "../../services";
import { publicStoreBySlugRoutes } from "./[slug]";

export const publicStoresRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    const stores = await getStoreService(c).listPublicStores();
    return c.json({ stores });
  })
  .route("/:slug", publicStoreBySlugRoutes);
