import { Hono } from "hono";
import type { AppEnv } from "../../types/env";
import {
  CreatePreorderBatchSchema,
  UpdatePreorderBatchSchema,
  validate,
} from "../../validators";
import { getAdminServices } from "./services";

export const adminPreorderRoutes = new Hono<AppEnv>();

adminPreorderRoutes.get("/stores/:storeId/preorders", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const { batchService } = getAdminServices(c);
  const batches = await batchService.listAdminByStore(storeId, user);
  return c.json({ batches });
});

adminPreorderRoutes.post(
  "/stores/:storeId/preorders",
  validate("json", CreatePreorderBatchSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const body = c.req.valid("json");
    const { batchService } = getAdminServices(c);
    const batch = await batchService.createBatch(storeId, user, body);
    return c.json({ batch }, 201);
  }
);

adminPreorderRoutes.patch(
  "/stores/:storeId/preorders/:batchId",
  validate("json", UpdatePreorderBatchSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const batchId = c.req.param("batchId");
    const body = c.req.valid("json");
    const { batchService } = getAdminServices(c);
    const batch = await batchService.updateBatch(storeId, batchId, user, body);
    return c.json({ batch });
  }
);

adminPreorderRoutes.delete("/stores/:storeId/preorders/:batchId", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const batchId = c.req.param("batchId");
  const { batchService } = getAdminServices(c);
  await batchService.deleteBatch(storeId, batchId, user);
  return c.json({ deleted: true });
});
