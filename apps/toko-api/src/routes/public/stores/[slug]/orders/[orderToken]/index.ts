import { Hono } from "hono";
import type { AppEnv } from "../../../../../../types/env";
import { getPublicServices } from "../../../../services";
import { publicOrderPaymentsRoutes } from "./payments";
import { publicOrderProofUploadRoutes } from "./proof-upload";

export const publicOrderByTokenRoutes = new Hono<AppEnv>();

publicOrderByTokenRoutes.get("/", async (c) => {
  const slug = c.req.param("slug")!;
  const orderToken = c.req.param("orderToken")!;
  const { storeService, orderService } = getPublicServices(c);
  const [store, order] = await Promise.all([
    storeService.getBySlug(slug),
    orderService.getPublicOrderByToken(slug, orderToken),
  ]);
  return c.json({ store, order });
});

publicOrderByTokenRoutes.route("/proof-upload", publicOrderProofUploadRoutes);
publicOrderByTokenRoutes.route("/payments", publicOrderPaymentsRoutes);
