import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import { ReadyStockCheckoutSchema, validate } from "../../../../../validators";
import { requireParam } from "../../../../params";
import { getOrderService } from "../../../../services";

export const publicReadyStockCheckoutRoutes = new Hono<AppEnv>().post(
  "/",
  validate("json", ReadyStockCheckoutSchema),
  async (c) => {
    const slug = requireParam(c, "slug");
    const body = c.req.valid("json");
    const order = await getOrderService(c).checkoutReadyStock(slug, body);
    return c.json({ order }, 201);
  }
);
