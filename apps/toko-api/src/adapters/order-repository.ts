import {
  createOrder,
  createOrderItem,
  createOrderPayment,
  type Order,
  type OrderStatus,
  type OrderType,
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
    orderType: order.order_type as OrderType,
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
        amount: createMoney(p.amount),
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
