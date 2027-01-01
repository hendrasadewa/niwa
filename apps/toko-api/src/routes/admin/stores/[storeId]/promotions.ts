import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import {
  CreatePromotionSchema,
  UpdatePromotionSchema,
  validate,
} from "../../../../validators";
import { requireParam } from "../../../params";
import { getPromotionService } from "../../../services";

export const storePromotionsRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const promotions = await getPromotionService(c).listAdminByStore(
      storeId,
      user
    );
    return c.json({ promotions });
  })
  .post("/", validate("json", CreatePromotionSchema), async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const body = c.req.valid("json");
    const promotion = await getPromotionService(c).createPromotion(
      storeId,
      user,
      body
    );
    return c.json({ promotion }, 201);
  })
  .patch("/:promoId", validate("json", UpdatePromotionSchema), async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const promoId = c.req.param("promoId");
    const body = c.req.valid("json");
    const promotion = await getPromotionService(c).updatePromotion(
      storeId,
      promoId,
      user,
      body
    );
    return c.json({ promotion });
  })
  .delete("/:promoId", async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const promoId = c.req.param("promoId");
    await getPromotionService(c).deletePromotion(storeId, promoId, user);
    return c.json({ deleted: true });
  });
