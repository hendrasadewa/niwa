import { Hono } from "hono";
import type { AppEnv } from "../../types/env";
import {
  CreateShipmentSchema,
  UpdateShipmentSchema,
  validate,
} from "../../validators";
import { getAdminServices } from "./services";

export const adminShipmentRoutes = new Hono<AppEnv>();

adminShipmentRoutes.post(
  "/stores/:storeId/orders/:orderId/shipments",
  validate("json", CreateShipmentSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const orderId = c.req.param("orderId");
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

adminShipmentRoutes.patch(
  "/stores/:storeId/shipments/:shipmentId",
  validate("json", UpdateShipmentSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const shipmentId = c.req.param("shipmentId");
    const body = c.req.valid("json");
    const { shipmentService } = getAdminServices(c);
    const order = await shipmentService.updateShipment(
      storeId,
      shipmentId,
      user,
      body
    );
    return c.json({ order });
  }
);
