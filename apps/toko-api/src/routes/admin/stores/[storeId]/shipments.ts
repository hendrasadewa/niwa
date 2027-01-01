import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { UpdateShipmentSchema, validate } from "../../../../validators";
import { requireParam } from "../../../params";
import { getShipmentService } from "../../../services";

export const storeShipmentsRoutes = new Hono<AppEnv>().patch(
  "/:shipmentId",
  validate("json", UpdateShipmentSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const shipmentId = c.req.param("shipmentId");
    const body = c.req.valid("json");
    const order = await getShipmentService(c).updateShipment(
      storeId,
      shipmentId,
      user,
      body
    );
    return c.json({ order });
  }
);
