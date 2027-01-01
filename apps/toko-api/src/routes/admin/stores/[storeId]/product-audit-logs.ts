import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { getAdminServices } from "../../services";

export const storeProductAuditLogsRoutes = new Hono<AppEnv>();

storeProductAuditLogsRoutes.get("/", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
  const action = c.req.query("action") || undefined;
  const productId = c.req.query("productId") || undefined;
  const { productService } = getAdminServices(c);
  const audit_logs = await productService.listStoreAuditLogs(storeId, user, {
    action,
    productId,
  });
  return c.json({ audit_logs });
});
