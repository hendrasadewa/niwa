import { Hono } from "hono";
import type { AppEnv } from "../../../../../types/env";
import {
  CompletePickupSchema,
  ManualOrderSchema,
  PosOrderSchema,
  UpdateOrderStatusSchema,
  UpdateShippingFeeSchema,
  validate,
} from "../../../../../validators";
import { requireParam } from "../../../../params";
import { getOrderService } from "../../../../services";
import { orderShipmentsRoutes } from "./shipments";

export const storeOrdersRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const status = c.req.query("status");
    const orders = await getOrderService(c).listAdminOrders(
      storeId,
      user,
      status ? { status } : undefined
    );
    return c.json({ orders });
  })
  .post("/", validate("json", ManualOrderSchema), async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const body = c.req.valid("json");
    const order = await getOrderService(c).createManualOrder(
      storeId,
      user,
      body
    );
    return c.json({ order }, 201);
  })
  .post("/pos", validate("json", PosOrderSchema), async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const body = c.req.valid("json");
    const result = await getOrderService(c).createPosOrder(storeId, user, body);
    return c.json(
      { order: result.order, stock_warnings: result.stockWarnings },
      result.idempotentHit ? 200 : 201
    );
  })
  .patch(
    "/:orderId/status",
    validate("json", UpdateOrderStatusSchema),
    async (c) => {
      const user = c.get("user")!;
      const storeId = requireParam(c, "storeId");
      const orderId = c.req.param("orderId");
      const body = c.req.valid("json");
      const order = await getOrderService(c).updateOrderStatus(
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
  )
  .patch(
    "/:orderId/shipping-fee",
    validate("json", UpdateShippingFeeSchema),
    async (c) => {
      const user = c.get("user")!;
      const storeId = requireParam(c, "storeId");
      const orderId = c.req.param("orderId");
      const body = c.req.valid("json");
      const order = await getOrderService(c).updateOrderShippingFee(
        storeId,
        orderId,
        user,
        body
      );
      return c.json({ order });
    }
  )
  .post(
    "/:orderId/pickup-complete",
    validate("json", CompletePickupSchema),
    async (c) => {
      const user = c.get("user")!;
      const storeId = requireParam(c, "storeId");
      const orderId = c.req.param("orderId");
      const body = c.req.valid("json");
      const order = await getOrderService(c).completePickup(
        storeId,
        orderId,
        user,
        body
      );
      return c.json({ order });
    }
  )
  .route("/:orderId/shipments", orderShipmentsRoutes);
