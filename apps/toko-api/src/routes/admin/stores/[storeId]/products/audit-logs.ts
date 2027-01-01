import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import { getAdminServices } from "../../../services";

export const productAuditLogsRoutes = new Hono<AppEnv>();

productAuditLogsRoutes.get("/", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
  const productId = c.req.param("productId")!;
  const { productService } = getAdminServices(c);
  const audit_logs = await productService.listProductAuditLogs(
    storeId,
    productId,
    user
  );
  return c.json({ audit_logs });
});
