import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import { ValidateVoucherSchema, validate } from "../../../../../validators";
import { getPublicServices } from "../../../services";

export const publicValidateVoucherRoutes = new Hono<AppEnv>();

publicValidateVoucherRoutes.post(
  "/",
  validate("json", ValidateVoucherSchema),
  async (c) => {
    const slug = c.req.param("slug")!;
    const body = c.req.valid("json");
    const { storeService, promotionService } = getPublicServices(c);
    const store = await storeService.getBySlug(slug);
    const result = await promotionService.validateVoucher(store.id, body);
    return c.json(result);
  }
);
