import { Hono } from "hono";
import {
  ensureProductVariantsBackfilled,
  ensureSystemProductTypesSeeded,
} from "../../db/seed";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/rbac";
import type { AppEnv } from "../../types/env";
import { storesRoutes } from "./stores";

export const adminRoutes = new Hono<AppEnv>();

adminRoutes.use("*", authMiddleware);
adminRoutes.use("*", requireRole("seller"));
adminRoutes.use("*", async (c, next) => {
  await ensureSystemProductTypesSeeded(c.get("db"));
  await ensureProductVariantsBackfilled(c.get("db"));
  await next();
});

adminRoutes.route("/stores", storesRoutes);
