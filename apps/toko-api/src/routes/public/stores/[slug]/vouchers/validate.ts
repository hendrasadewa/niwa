import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import { ValidateVoucherSchema, validate } from "../../../../../validators";
import { requireParam } from "../../../../params";
import { getPromotionService, getStoreService } from "../../../../services";

export const publicValidateVoucherRoutes = new Hono<AppEnv>().post(
  "/",
  validate("json", ValidateVoucherSchema),
  async (c) => {
    const slug = requireParam(c, "slug");
    const body = c.req.valid("json");
    const store = await getStoreService(c).getBySlug(slug);
    const result = await getPromotionService(c).validateVoucher(store.id, body);
    return c.json(result);
  }
);
