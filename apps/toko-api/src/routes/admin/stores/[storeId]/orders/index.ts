import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import {
  ManualOrderSchema,
  UpdateOrderStatusSchema,
  validate,
} from "../../../../../validators";
import { getAdminServices } from "../../../services";
import { orderShipmentsRoutes } from "./shipments";

export const storeOrdersRoutes = new Hono<AppEnv>();

storeOrdersRoutes.get("/", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
  const status = c.req.query("status");
  const { orderService } = getAdminServices(c);
  const orders = await orderService.listAdminOrders(
    storeId,
    user,
    status ? { status } : undefined
  );
  return c.json({ orders });
});

storeOrdersRoutes.post("/", validate("json", ManualOrderSchema), async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
  const body = c.req.valid("json");
  const { orderService } = getAdminServices(c);
  const order = await orderService.createManualOrder(storeId, user, body);
  return c.json({ order }, 201);
});

storeOrdersRoutes.patch(
  "/:orderId/status",
  validate("json", UpdateOrderStatusSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId")!;
    const orderId = c.req.param("orderId");
    const body = c.req.valid("json");
    const { orderService } = getAdminServices(c);
    const order = await orderService.updateOrderStatus(
      storeId,
      orderId,
      user,
      body.status,
      {
        trackingNumber: body.tracking_number,
        courier: body.courier,
      }
    );
    return c.json({ order });
  }
);

storeOrdersRoutes.route("/:orderId/shipments", orderShipmentsRoutes);
