import {
  createOrder,
  createOrderItem,
  createOrderPayment,
  type FulfillmentType,
  type Order,
  type OrderStatus,
  type OrderType,
  type PaymentMethod,
  type PaymentPlan,
  type PaymentStage,
  type PaymentStatus,
} from "@niwa/toko/domain/orders";
import { createMoney } from "@niwa/toko/domain/shared";
import type { HydratedOrderRow } from "../repositories/order";

export function toDomainOrder(hydrated: HydratedOrderRow): Order {
  const { order, items, payments } = hydrated;

  return createOrder({
    id: order.id,
    storeId: order.store_id,
    customerId: order.customer_id,
    orderNumber: order.order_number,
    orderToken: order.order_token,
    clientOrderId: order.client_order_id,
    orderType: order.order_type as OrderType,
    fulfillmentType: (order.fulfillment_type as FulfillmentType) ?? "shipping",
    pickupNote: order.pickup_note ?? null,
    preorderBatchId: order.preorder_batch_id,
    items: items.map((i) =>
      createOrderItem({
        id: i.id,
        productId: i.product_id,
        variantId: i.variant_id,
        productNameSnapshot: i.product_name_snapshot,
        variantLabelSnapshot: i.variant_label_snapshot,
        unitPriceSnapshot: createMoney(i.unit_price_snapshot),
        costPriceSnapshot: createMoney(i.cost_price_snapshot),
        quantity: i.quantity,
      })
    ),
    payments: payments.map((p) =>
      createOrderPayment({
        id: p.id,
        stage: p.payment_stage as PaymentStage,
        method: (p.payment_method as PaymentMethod) ?? "bank_transfer",
        amount: createMoney(p.amount),
        amountTendered:
          p.amount_tendered !== null ? createMoney(p.amount_tendered) : null,
        changeAmount:
          p.change_amount !== null ? createMoney(p.change_amount) : null,
        proofUrl: p.proof_url,
        status: p.status as PaymentStatus,
        verifiedBy: p.verified_by,
        verifiedAt: p.verified_at,
        rejectionReason: p.rejection_reason,
        createdAt: p.created_at,
      })
    ),
    discountAmount: createMoney(order.discount_amount),
    shippingFee: createMoney(order.shipping_fee),
    paymentPlan: order.payment_plan as PaymentPlan,
    dpAmountDue: createMoney(order.dp_amount_due),
    status: order.status as OrderStatus,
    trackingNumber: order.tracking_number,
    courier: order.courier,
  });
}
