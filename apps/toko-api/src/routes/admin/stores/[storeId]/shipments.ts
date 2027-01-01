import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { UpdateShipmentSchema, validate } from "../../../../validators";
import { getAdminServices } from "../../services";

export const storeShipmentsRoutes = new Hono<AppEnv>();

storeShipmentsRoutes.patch(
  "/:shipmentId",
  validate("json", UpdateShipmentSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId")!;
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
