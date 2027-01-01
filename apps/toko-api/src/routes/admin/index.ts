import { Hono } from "hono";
import {
  ensureProductVariantsBackfilled,
  ensureSystemProductTypesSeeded,
} from "../../db/seed";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/rbac";
import type { AppEnv } from "../../types/env";
import { adminOrderRoutes } from "./orders";
import { adminPreorderRoutes } from "./preorders";
import { adminProductTypeRoutes } from "./product-types";
import { adminProductRoutes } from "./products";
import { adminPromotionRoutes } from "./promotions";
import { adminReportRoutes } from "./reports";
import { adminShipmentRoutes } from "./shipments";
import { adminStoreRoutes } from "./stores";

export const adminRoutes = new Hono<AppEnv>();

adminRoutes.use("*", authMiddleware);
adminRoutes.use("*", requireRole("seller"));
adminRoutes.use("*", async (c, next) => {
  await ensureSystemProductTypesSeeded(c.get("db"));
  await ensureProductVariantsBackfilled(c.get("db"));
  await next();
});

adminRoutes.route("/", adminStoreRoutes);
adminRoutes.route("/", adminProductTypeRoutes);
adminRoutes.route("/", adminProductRoutes);
adminRoutes.route("/", adminPreorderRoutes);
adminRoutes.route("/", adminPromotionRoutes);
adminRoutes.route("/", adminOrderRoutes);
adminRoutes.route("/", adminShipmentRoutes);
adminRoutes.route("/", adminReportRoutes);
