import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import { requireParam } from "../../../../params";
import { getOrderService } from "../../../../services";

export const storeSalesReportRoutes = new Hono<AppEnv>().get("/", async (c) => {
  const user = c.get("user")!;
  const storeId = requireParam(c, "storeId");
  const report = await getOrderService(c).getSalesReport(storeId, user);
  return c.json({ report });
});
