import { Hono } from "hono";
import { ensureDemoSeeded } from "../../db/seed";
import type { AppEnv } from "../../types/env";
import { publicStoresRoutes } from "./stores";

export const publicRoutes = new Hono<AppEnv>();

// Ensure demo portfolio stores exist on local/fresh D1 instances
publicRoutes.use("*", async (c, next) => {
  await ensureDemoSeeded(c.get("db"));
  await next();
});

publicRoutes.route("/stores", publicStoresRoutes);
