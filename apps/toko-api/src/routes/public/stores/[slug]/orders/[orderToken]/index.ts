import { Hono } from "hono";
import type { AppEnv } from "../../../../../../types/env";
import { requireParam } from "../../../../../params";
import { getOrderService, getStoreService } from "../../../../../services";
import { publicOrderPaymentsRoutes } from "./payments";
import { publicOrderProofUploadRoutes } from "./proof-upload";

export const publicOrderByTokenRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    const slug = requireParam(c, "slug");
    const orderToken = requireParam(c, "orderToken");
    const [store, order] = await Promise.all([
      getStoreService(c).getBySlug(slug),
      getOrderService(c).getPublicOrderByToken(slug, orderToken),
    ]);
    return c.json({ store, order });
  })
  .route("/proof-upload", publicOrderProofUploadRoutes)
  .route("/payments", publicOrderPaymentsRoutes);
