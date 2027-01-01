import { Hono } from "hono";
import type { AppEnv } from "../../../../../../types/env";
import { SubmitPaymentProofSchema, validate } from "../../../../../../validators";
import { getPublicServices } from "../../../../services";

export const publicOrderPaymentsRoutes = new Hono<AppEnv>();

publicOrderPaymentsRoutes.post(
  "/",
  validate("json", SubmitPaymentProofSchema),
  async (c) => {
    const slug = c.req.param("slug")!;
    const orderToken = c.req.param("orderToken")!;
    const body = c.req.valid("json");
    const { orderService } = getPublicServices(c);
    const order = await orderService.submitPublicPaymentProof(
      slug,
      orderToken,
      body
    );
    return c.json({ order }, 201);
  }
);
