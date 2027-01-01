import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import { PreorderCheckoutSchema, validate } from "../../../../../validators";
import { getPublicServices } from "../../../services";

export const publicPreorderCheckoutRoutes = new Hono<AppEnv>();

publicPreorderCheckoutRoutes.post(
  "/",
  validate("json", PreorderCheckoutSchema),
  async (c) => {
    const slug = c.req.param("slug")!;
    const body = c.req.valid("json");
    const { orderService } = getPublicServices(c);
    const order = await orderService.checkoutPreorder(slug, body);
    return c.json({ order }, 201);
  }
);
