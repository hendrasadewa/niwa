import { Hono } from "hono";
import { authMiddleware } from "../../middlewares/auth";
import type { AppEnv } from "../../types/env";
import { getStoreService } from "../services";

export const meRoutes = new Hono<AppEnv>()
  .use("*", authMiddleware)
  .get("/", async (c) => {
    const user = c.get("user")!;
    const stores = await getStoreService(c).listOwnedStores(user);
    return c.json({ user, stores });
  });
