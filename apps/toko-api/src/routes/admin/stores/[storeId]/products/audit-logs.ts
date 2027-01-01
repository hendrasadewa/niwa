import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import { requireParam } from "../../../../params";
import { getProductService } from "../../../../services";

export const productAuditLogsRoutes = new Hono<AppEnv>().get("/", async (c) => {
  const user = c.get("user")!;
  const storeId = requireParam(c, "storeId");
  const productId = requireParam(c, "productId");
  const audit_logs = await getProductService(c).listProductAuditLogs(
    storeId,
    productId,
    user
  );
  return c.json({ audit_logs });
});
