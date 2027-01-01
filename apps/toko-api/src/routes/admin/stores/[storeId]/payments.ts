import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { VerifyPaymentSchema, validate } from "../../../../validators";
import { requireParam } from "../../../params";
import { getOrderService } from "../../../services";

export const storePaymentsRoutes = new Hono<AppEnv>().post(
  "/:paymentId/verify",
  validate("json", VerifyPaymentSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const paymentId = c.req.param("paymentId");
    const body = c.req.valid("json");
    const order = await getOrderService(c).verifyPayment(
      storeId,
      paymentId,
      user,
      body
    );
    return c.json({ order });
  }
);
