import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import { PreorderCheckoutSchema, validate } from "../../../../../validators";
import { requireParam } from "../../../../params";
import { getOrderService } from "../../../../services";

export const publicPreorderCheckoutRoutes = new Hono<AppEnv>().post(
  "/",
  validate("json", PreorderCheckoutSchema),
  async (c) => {
    const slug = requireParam(c, "slug");
    const body = c.req.valid("json");
    const order = await getOrderService(c).checkoutPreorder(slug, body);
    return c.json({ order }, 201);
  }
);
