import { Hono } from "hono";
import type { AppEnv } from "../../types/env";
import {
  CreatePromotionSchema,
  UpdatePromotionSchema,
  validate,
} from "../../validators";
import { getAdminServices } from "./services";

export const adminPromotionRoutes = new Hono<AppEnv>();

adminPromotionRoutes.get("/stores/:storeId/promotions", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const { promotionService } = getAdminServices(c);
  const promotions = await promotionService.listAdminByStore(storeId, user);
  return c.json({ promotions });
});

adminPromotionRoutes.post(
  "/stores/:storeId/promotions",
  validate("json", CreatePromotionSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const body = c.req.valid("json");
    const { promotionService } = getAdminServices(c);
    const promotion = await promotionService.createPromotion(
      storeId,
      user,
      body
    );
    return c.json({ promotion }, 201);
  }
);

adminPromotionRoutes.patch(
  "/stores/:storeId/promotions/:promoId",
  validate("json", UpdatePromotionSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const promoId = c.req.param("promoId");
    const body = c.req.valid("json");
    const { promotionService } = getAdminServices(c);
    const promotion = await promotionService.updatePromotion(
      storeId,
      promoId,
      user,
      body
    );
    return c.json({ promotion });
  }
);

adminPromotionRoutes.delete(
  "/stores/:storeId/promotions/:promoId",
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const promoId = c.req.param("promoId");
    const { promotionService } = getAdminServices(c);
    await promotionService.deletePromotion(storeId, promoId, user);
    return c.json({ deleted: true });
  }
);
