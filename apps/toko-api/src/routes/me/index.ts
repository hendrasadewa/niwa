import { Hono } from "hono";
import { authMiddleware } from "../../middlewares/auth";
import { createStoreRepo } from "../../repositories/store";
import { createStoreService } from "../../services/store";
import type { AppEnv } from "../../types/env";

export const meRoutes = new Hono<AppEnv>();

meRoutes.use("*", authMiddleware);

meRoutes.get("/", async (c) => {
  const user = c.get("user")!;
  const storeService = createStoreService({
    storeRepo: createStoreRepo(c.get("db")),
  });
  const stores = await storeService.listOwnedStores(user);
  return c.json({ user, stores });
});
