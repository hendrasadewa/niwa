import { Hono } from "hono";
import type { AppEnv } from "../../../../../../types/env";
import { SubmitPaymentProofSchema, validate } from "../../../../../../validators";
import { requireParam } from "../../../../../params";
import { getOrderService } from "../../../../../services";

export const publicOrderPaymentsRoutes = new Hono<AppEnv>().post(
  "/",
  validate("json", SubmitPaymentProofSchema),
  async (c) => {
    const slug = requireParam(c, "slug");
    const orderToken = requireParam(c, "orderToken");
    const body = c.req.valid("json");
    const order = await getOrderService(c).submitPublicPaymentProof(
      slug,
      orderToken,
      body
    );
    return c.json({ order }, 201);
  }
);
