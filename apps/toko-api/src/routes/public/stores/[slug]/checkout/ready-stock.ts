import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import { ReadyStockCheckoutSchema, validate } from "../../../../../validators";
import { getPublicServices } from "../../../services";

export const publicReadyStockCheckoutRoutes = new Hono<AppEnv>();

publicReadyStockCheckoutRoutes.post(
  "/",
  validate("json", ReadyStockCheckoutSchema),
  async (c) => {
    const slug = c.req.param("slug")!;
    const body = c.req.valid("json");
    const { orderService } = getPublicServices(c);
    const order = await orderService.checkoutReadyStock(slug, body);
    return c.json({ order }, 201);
  }
);
