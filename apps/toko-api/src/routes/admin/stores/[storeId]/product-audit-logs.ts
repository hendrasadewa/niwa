import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { requireParam } from "../../../params";
import { getProductService } from "../../../services";

export const storeProductAuditLogsRoutes = new Hono<AppEnv>().get(
  "/",
  async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const action = c.req.query("action") || undefined;
    const productId = c.req.query("productId") || undefined;
    const audit_logs = await getProductService(c).listStoreAuditLogs(
      storeId,
      user,
      { action, productId }
    );
    return c.json({ audit_logs });
  }
);
