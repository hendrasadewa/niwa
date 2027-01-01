import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import { CreateShipmentSchema, validate } from "../../../../../validators";
import { getAdminServices } from "../../../services";

export const orderShipmentsRoutes = new Hono<AppEnv>();

orderShipmentsRoutes.post(
  "/",
  validate("json", CreateShipmentSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId")!;
    const orderId = c.req.param("orderId")!;
    const body = c.req.valid("json");
    const { shipmentService } = getAdminServices(c);
    const order = await shipmentService.createShipment(
      storeId,
      orderId,
      user,
      body
    );
    return c.json({ order }, 201);
  }
);
