import type {
  FulfillmentType,
  OrderChannel,
  OrderDto,
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentPlan,
  PaymentStage,
  PaymentStatus,
} from "@niwa/toko-validators";
import type { HydratedOrderRow } from "../../repositories/order";
import { toOrderShipmentDto } from "./shipping";

export function toOrderDto(
  hydrated: HydratedOrderRow,
  opts?: { includeCostPrice?: boolean }
): OrderDto {
  const { order, customer, items, payments, shipments, batchName } = hydrated;
  const verifiedPaid = payments
    .filter((p) => p.status === "verified")
    .reduce((sum, p) => sum + p.amount, 0);
  const remainingDue = Math.max(0, order.total_amount - verifiedPaid);

  return {
    id: order.id,
    store_id: order.store_id,
    customer_id: order.customer_id,
    customer_name: customer?.name ?? "Guest",
    customer_phone: customer?.phone ?? "",
    customer_email: customer?.email ?? null,
    customer_address: customer?.address ?? null,
    order_number: order.order_number,
    order_token: order.order_token,
    client_order_id: order.client_order_id,
    order_type: order.order_type as OrderType,
    fulfillment_type: (order.fulfillment_type as FulfillmentType) ?? "shipping",
    pickup_note: order.pickup_note ?? null,
    preorder_batch_id: order.preorder_batch_id,
    preorder_batch_name: batchName,
    channel: order.channel as OrderChannel,
    subtotal: order.subtotal,
    promo_id: order.promo_id,
    discount_amount: order.discount_amount,
    shipping_fee: order.shipping_fee,
    total_amount: order.total_amount,
    payment_plan: order.payment_plan as PaymentPlan,
    dp_amount_due: order.dp_amount_due,
    remaining_amount_due: remainingDue,
    status: order.status as OrderStatus,
    tracking_number: order.tracking_number,
    courier: order.courier,
    notes: order.notes,
    items: items.map((item) => ({
      id: item.id,
      order_id: item.order_id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      product_code_snapshot: item.product_code_snapshot,
      product_name_snapshot: item.product_name_snapshot,
      variant_label_snapshot: item.variant_label_snapshot,
      unit_price_snapshot: item.unit_price_snapshot,
      ...(opts?.includeCostPrice
        ? { cost_price_snapshot: item.cost_price_snapshot }
        : {}),
      quantity: item.quantity,
      line_total: item.line_total,
    })),
    payments: payments.map((p) => ({
      id: p.id,
      order_id: p.order_id,
      payment_stage: p.payment_stage as PaymentStage,
      payment_method: (p.payment_method as PaymentMethod) ?? "bank_transfer",
      amount: p.amount,
      amount_tendered: p.amount_tendered,
      change_amount: p.change_amount,
      proof_url: p.proof_url,
      status: p.status as PaymentStatus,
      verified_by: p.verified_by,
      verified_at: p.verified_at,
      rejection_reason: p.rejection_reason,
      created_at: p.created_at,
    })),
    shipments: shipments.map(toOrderShipmentDto),
    created_at: order.created_at,
    updated_at: order.updated_at,
  };
}
