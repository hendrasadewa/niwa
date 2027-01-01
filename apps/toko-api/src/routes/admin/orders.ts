import { Hono } from "hono";
import type { AppEnv } from "../../types/env";
import {
  ManualOrderSchema,
  UpdateOrderStatusSchema,
  VerifyPaymentSchema,
  validate,
} from "../../validators";
import { getAdminServices } from "./services";

export const adminOrderRoutes = new Hono<AppEnv>();

adminOrderRoutes.get("/stores/:storeId/orders", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const status = c.req.query("status");
  const { orderService } = getAdminServices(c);
  const orders = await orderService.listAdminOrders(
    storeId,
    user,
    status ? { status } : undefined
  );
  return c.json({ orders });
});

adminOrderRoutes.post(
  "/stores/:storeId/orders",
  validate("json", ManualOrderSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const body = c.req.valid("json");
    const { orderService } = getAdminServices(c);
    const order = await orderService.createManualOrder(storeId, user, body);
    return c.json({ order }, 201);
  }
);

adminOrderRoutes.patch(
  "/stores/:storeId/orders/:orderId/status",
  validate("json", UpdateOrderStatusSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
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

adminOrderRoutes.post(
  "/stores/:storeId/payments/:paymentId/verify",
  validate("json", VerifyPaymentSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const paymentId = c.req.param("paymentId");
    const body = c.req.valid("json");
    const { orderService } = getAdminServices(c);
    const order = await orderService.verifyPayment(
      storeId,
      paymentId,
      user,
      body
    );
    return c.json({ order });
  }
);
