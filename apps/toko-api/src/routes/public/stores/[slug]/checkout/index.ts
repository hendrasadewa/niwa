import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import { publicPreorderCheckoutRoutes } from "./preorder";
import { publicReadyStockCheckoutRoutes } from "./ready-stock";

export const publicCheckoutRoutes = new Hono<AppEnv>();

publicCheckoutRoutes.route("/ready-stock", publicReadyStockCheckoutRoutes);
publicCheckoutRoutes.route("/preorder", publicPreorderCheckoutRoutes);
