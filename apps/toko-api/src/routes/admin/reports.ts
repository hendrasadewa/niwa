import { Hono } from "hono";
import type { AppEnv } from "../../types/env";
import { getAdminServices } from "./services";

export const adminReportRoutes = new Hono<AppEnv>();

adminReportRoutes.get("/stores/:storeId/reports/sales", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const { orderService } = getAdminServices(c);
  const report = await orderService.getSalesReport(storeId, user);
  return c.json({ report });
});
