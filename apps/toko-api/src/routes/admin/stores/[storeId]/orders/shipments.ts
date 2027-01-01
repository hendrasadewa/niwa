import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import { CreateShipmentSchema, validate } from "../../../../../validators";
import { requireParam } from "../../../../params";
import { getShipmentService } from "../../../../services";

export const orderShipmentsRoutes = new Hono<AppEnv>().post(
  "/",
  validate("json", CreateShipmentSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const orderId = requireParam(c, "orderId");
    const body = c.req.valid("json");
    const order = await getShipmentService(c).createShipment(
      storeId,
      orderId,
      user,
      body
    );
    return c.json({ order }, 201);
  }
);
