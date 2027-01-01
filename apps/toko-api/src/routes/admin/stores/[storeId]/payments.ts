import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { VerifyPaymentSchema, validate } from "../../../../validators";
import { getAdminServices } from "../../services";

export const storePaymentsRoutes = new Hono<AppEnv>();

storePaymentsRoutes.post(
  "/:paymentId/verify",
  validate("json", VerifyPaymentSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId")!;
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
