import { z } from "zod";
import { ProductTypeSchema } from "./product";
import type { OrderShipmentDto } from "./shipping";

export const OrderTypeSchema = ProductTypeSchema;
export type OrderType = z.infer<typeof OrderTypeSchema>;

export const FulfillmentTypeSchema = z.enum([
  "in_person",
  "undecided",
  "pickup",
  "shipping",
]);
export type FulfillmentType = z.infer<typeof FulfillmentTypeSchema>;

export const OrderChannelSchema = z.enum(["microsite", "whatsapp", "offline"]);
export type OrderChannel = z.infer<typeof OrderChannelSchema>;

export const PaymentPlanSchema = z.enum(["full", "dp"]);
export type PaymentPlan = z.infer<typeof PaymentPlanSchema>;

export const OrderStatusSchema = z.enum([
  "pending_payment",
  "dp_paid",
  "paid",
  "in_production",
  "ready_to_ship",
  "completed",
  "cancelled",
]);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

export const PaymentStageSchema = z.enum(["full", "dp", "settlement"]);
export type PaymentStage = z.infer<typeof PaymentStageSchema>;

export const PaymentStatusSchema = z.enum([
  "pending_verification",
  "verified",
  "rejected",
]);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

export const PaymentMethodSchema = z.enum([
  "cash",
  "qris",
  "bank_transfer",
  "card",
  "other",
]);
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

export const PosCustomerInputSchema = z.object({
  name: z.string().trim().max(100).optional().or(z.literal("")),
  phone: z.string().trim().max(24).optional().or(z.literal("")),
  email: z.string().trim().email().optional().or(z.literal("")),
});
export type PosCustomerInput = z.infer<typeof PosCustomerInputSchema>;

export const GuestCustomerInputSchema = z.object({
  name: z.string().trim().min(2, "Full name is required").max(100),
  phone: z.string().trim().min(8, "WhatsApp/phone is required").max(24),
  email: z.string().trim().email().optional().or(z.literal("")),
  address: z.string().trim().max(400).optional().or(z.literal("")),
});
export type GuestCustomerInput = z.infer<typeof GuestCustomerInputSchema>;

export const ReadyStockCheckoutSchema = z.object({
  customer: GuestCustomerInputSchema,
  items: z
    .array(
      z.object({
        product_id: z.string().trim().min(1),
        variant_id: z.string().trim().min(1).optional(),
        quantity: z.number().int().min(1).max(100),
      })
    )
    .min(1, "Cart must contain at least one ready-stock item"),
  voucher_code: z.string().trim().toUpperCase().max(32).optional().or(z.literal("")),
  shipping_fee: z.number().int().min(0).default(0),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});
export type ReadyStockCheckoutInput = z.infer<typeof ReadyStockCheckoutSchema>;

export const PreorderCheckoutSchema = z.object({
  customer: GuestCustomerInputSchema,
  preorder_batch_id: z.string().trim().min(1),
  variant_id: z.string().trim().min(1).optional(),
  quantity: z.number().int().min(1).max(100),
  payment_plan: PaymentPlanSchema.default("full"),
  voucher_code: z.string().trim().toUpperCase().max(32).optional().or(z.literal("")),
  shipping_fee: z.number().int().min(0).default(0),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});
export type PreorderCheckoutInput = z.infer<typeof PreorderCheckoutSchema>;

export const ManualOrderSchema = z.object({
  customer: GuestCustomerInputSchema,
  channel: z.enum(["whatsapp", "offline"]),
  order_type: OrderTypeSchema,
  fulfillment_type: FulfillmentTypeSchema.optional(),
  preorder_batch_id: z.string().trim().min(1).nullable().optional(),
  items: z
    .array(
      z.object({
        product_id: z.string().trim().min(1),
        variant_id: z.string().trim().min(1).optional(),
        quantity: z.number().int().min(1).max(100),
      })
    )
    .min(1),
  payment_plan: PaymentPlanSchema.default("full"),
  voucher_code: z.string().trim().toUpperCase().max(32).optional().or(z.literal("")),
  shipping_fee: z.number().int().min(0).default(0),
  mark_as_paid: z.boolean().default(false),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});
export type ManualOrderInput = z.infer<typeof ManualOrderSchema>;

export const PosOrderSchema = z.object({
  client_order_id: z.string().trim().min(4).max(80),
  sold_at: z.string().datetime().optional(),
  offline_queued: z.boolean().default(false),
  order_type: OrderTypeSchema.default("ready_stock"),
  preorder_batch_id: z.string().trim().min(1).nullable().optional(),
  payment_plan: PaymentPlanSchema.default("full"),
  customer: PosCustomerInputSchema.optional(),
  items: z
    .array(
      z.object({
        product_id: z.string().trim().min(1),
        variant_id: z.string().trim().min(1).optional(),
        quantity: z.number().int().min(1).max(100),
      })
    )
    .min(1, "Cart must contain at least one item"),
  payment_method: PaymentMethodSchema,
  amount_tendered: z.number().int().min(0).nullable().optional(),
  voucher_code: z.string().trim().toUpperCase().max(32).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});
export type PosOrderInput = z.infer<typeof PosOrderSchema>;

export const SelectFulfillmentSchema = z
  .object({
    fulfillment_type: z.enum(["pickup", "shipping"]),
    shipping_address: z.string().trim().max(400).optional().or(z.literal("")),
    pickup_note: z.string().trim().max(300).optional().or(z.literal("")),
  })
  .refine(
    (val) =>
      val.fulfillment_type !== "shipping" ||
      Boolean(val.shipping_address && val.shipping_address.trim().length >= 5),
    {
      message: "Delivery address is required when choosing shipping",
      path: ["shipping_address"],
    }
  );
export type SelectFulfillmentInput = z.infer<typeof SelectFulfillmentSchema>;

export const UpdateShippingFeeSchema = z.object({
  shipping_fee: z.number().int().min(0),
});
export type UpdateShippingFeeInput = z.infer<typeof UpdateShippingFeeSchema>;

export const CompletePickupSchema = z.object({
  pickup_note: z.string().trim().max(300).optional().or(z.literal("")),
});
export type CompletePickupInput = z.infer<typeof CompletePickupSchema>;

export const UpdateOrderStatusSchema = z.object({
  status: OrderStatusSchema,
  tracking_number: z.string().trim().max(120).nullable().optional(),
  courier: z.string().trim().max(80).nullable().optional(),
});
export type UpdateOrderStatusInput = z.infer<typeof UpdateOrderStatusSchema>;

export const VerifyPaymentSchema = z
  .object({
    decision: z.enum(["verified", "rejected"]),
    rejection_reason: z.string().trim().max(300).optional(),
  })
  .refine(
    (val) => val.decision !== "rejected" || Boolean(val.rejection_reason && val.rejection_reason.length >= 2),
    {
      message: "Rejection reason is required when rejecting a payment",
      path: ["rejection_reason"],
    }
  );
export type VerifyPaymentInput = z.infer<typeof VerifyPaymentSchema>;

export const SubmitPaymentProofSchema = z.object({
  payment_stage: PaymentStageSchema,
  proof_url: z.string().trim().min(1).max(500),
  amount: z.number().int().min(1).optional(),
});
export type SubmitPaymentProofInput = z.infer<typeof SubmitPaymentProofSchema>;

export interface OrderItemDto {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string | null;
  product_code_snapshot: string | null;
  product_name_snapshot: string;
  variant_label_snapshot: string | null;
  unit_price_snapshot: number;
  cost_price_snapshot?: number;
  quantity: number;
  line_total: number;
}

export interface OrderPaymentDto {
  id: string;
  order_id: string;
  payment_stage: PaymentStage;
  payment_method: PaymentMethod;
  amount: number;
  amount_tendered: number | null;
  change_amount: number | null;
  proof_url: string | null;
  status: PaymentStatus;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  created_at: string;
}

export interface OrderDto {
  id: string;
  store_id: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  customer_address: string | null;
  order_number: string;
  order_token: string;
  client_order_id: string | null;
  order_type: OrderType;
  fulfillment_type: FulfillmentType;
  pickup_note: string | null;
  preorder_batch_id: string | null;
  preorder_batch_name?: string | null;
  channel: OrderChannel;
  subtotal: number;
  promo_id: string | null;
  discount_amount: number;
  shipping_fee: number;
  total_amount: number;
  payment_plan: PaymentPlan;
  dp_amount_due: number;
  remaining_amount_due: number;
  status: OrderStatus;
  tracking_number: string | null;
  courier: string | null;
  notes: string | null;
  items: OrderItemDto[];
  payments: OrderPaymentDto[];
  shipments: OrderShipmentDto[];
  created_at: string;
  updated_at: string;
}
