import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import {
  CreatePreorderBatchSchema,
  UpdatePreorderBatchSchema,
  validate,
} from "../../../../validators";
import { requireParam } from "../../../params";
import { getPreorderBatchService } from "../../../services";

export const storePreordersRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const batches = await getPreorderBatchService(c).listAdminByStore(
      storeId,
      user
    );
    return c.json({ batches });
  })
  .post("/", validate("json", CreatePreorderBatchSchema), async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const body = c.req.valid("json");
    const batch = await getPreorderBatchService(c).createBatch(
      storeId,
      user,
      body
    );
    return c.json({ batch }, 201);
  })
  .patch("/:batchId", validate("json", UpdatePreorderBatchSchema), async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const batchId = c.req.param("batchId");
    const body = c.req.valid("json");
    const batch = await getPreorderBatchService(c).updateBatch(
      storeId,
      batchId,
      user,
      body
    );
    return c.json({ batch });
  })
  .delete("/:batchId", async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const batchId = c.req.param("batchId");
    await getPreorderBatchService(c).deleteBatch(storeId, batchId, user);
    return c.json({ deleted: true });
  });
