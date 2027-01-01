import { addMoney, createMoney, type Money } from "../../shared/index.ts";
import { OrderDomainError } from "../errors.ts";
import type { OrderItem } from "./order-item.ts";
import {
  createOrderPayment,
  type OrderPayment,
  type PaymentStage,
} from "./order-payment.ts";

export type OrderType = "ready_stock" | "preorder";
export type FulfillmentType = "in_person" | "undecided" | "pickup" | "shipping";
export type PaymentPlan = "full" | "dp";
export type OrderStatus =
  | "pending_payment"
  | "dp_paid"
  | "paid"
  | "in_production"
  | "ready_to_ship"
  | "completed"
  | "cancelled";

export interface Order {
  readonly id: string;
  readonly storeId: string;
  readonly customerId: string;
  readonly orderNumber: string;
  readonly orderToken: string;
  readonly clientOrderId: string | null;
  readonly orderType: OrderType;
  readonly fulfillmentType: FulfillmentType;
  readonly pickupNote: string | null;
  readonly preorderBatchId: string | null;
  readonly items: readonly OrderItem[];
  readonly payments: readonly OrderPayment[];
  readonly subtotal: Money;
  readonly discountAmount: Money;
  readonly shippingFee: Money;
  readonly totalAmount: Money;
  readonly paymentPlan: PaymentPlan;
  readonly dpAmountDue: Money;
  readonly status: OrderStatus;
  readonly trackingNumber: string | null;
  readonly courier: string | null;
}

export interface CreateOrderInput {
  id: string;
  storeId: string;
  customerId: string;
  orderNumber: string;
  orderToken: string;
  clientOrderId?: string | null;
  orderType: OrderType;
  fulfillmentType?: FulfillmentType;
  pickupNote?: string | null;
  preorderBatchId?: string | null;
  items: readonly OrderItem[];
  payments?: readonly OrderPayment[];
  discountAmount?: Money;
  shippingFee?: Money;
  paymentPlan?: PaymentPlan;
  dpAmountDue?: Money;
  status?: OrderStatus;
  trackingNumber?: string | null;
  courier?: string | null;
}

export function createOrder(input: CreateOrderInput): Order {
  if (!input.id.trim() || !input.storeId.trim() || !input.customerId.trim()) {
    throw new OrderDomainError(
      "INVALID_ORDER",
      "Order requires id, storeId, and customerId"
    );
  }
  if (input.items.length === 0) {
    throw new OrderDomainError(
      "INVALID_ORDER",
      "Order must contain at least one item"
    );
  }

  const subtotal = input.items.reduce(
    (sum, item) => addMoney(sum, item.lineTotal),
    createMoney(0)
  );
  const discountAmount = input.discountAmount ?? createMoney(0);
  const shippingFee = input.shippingFee ?? createMoney(0);
  const totalAmount = createMoney(
    Math.max(0, subtotal.amount - discountAmount.amount + shippingFee.amount)
  );
  const paymentPlan = input.paymentPlan ?? "full";
  const dpAmountDue =
    paymentPlan === "dp"
      ? (input.dpAmountDue ?? createMoney(0))
      : createMoney(0);

  return Object.freeze({
    id: input.id.trim(),
    storeId: input.storeId.trim(),
    customerId: input.customerId.trim(),
    orderNumber: input.orderNumber,
    orderToken: input.orderToken,
    clientOrderId: input.clientOrderId?.trim() || null,
    orderType: input.orderType,
    fulfillmentType: input.fulfillmentType ?? "shipping",
    pickupNote: input.pickupNote?.trim() || null,
    preorderBatchId: input.preorderBatchId ?? null,
    items: Object.freeze([...input.items]),
    payments: Object.freeze([...(input.payments ?? [])]),
    subtotal,
    discountAmount,
    shippingFee,
    totalAmount,
    paymentPlan,
    dpAmountDue,
    status: input.status ?? "pending_payment",
    trackingNumber: input.trackingNumber?.trim() || null,
    courier: input.courier?.trim() || null,
  });
}

export function getVerifiedPaidAmount(order: Order): Money {
  return order.payments
    .filter((p) => p.status === "verified")
    .reduce((sum, p) => addMoney(sum, p.amount), createMoney(0));
}

export function getRemainingAmountDue(order: Order): Money {
  const verifiedPaid = getVerifiedPaidAmount(order);
  return createMoney(Math.max(0, order.totalAmount.amount - verifiedPaid.amount));
}

export function getExpectedPaymentAmount(
  order: Order,
  stage: PaymentStage
): Money {
  if (stage === "dp") return order.dpAmountDue;
  if (stage === "settlement") {
    const verifiedPaid = getVerifiedPaidAmount(order).amount;
    const paidOrDp =
      order.paymentPlan === "dp"
        ? Math.max(verifiedPaid, order.dpAmountDue.amount)
        : verifiedPaid;
    return createMoney(Math.max(0, order.totalAmount.amount - paidOrDp));
  }
  return order.totalAmount;
}

export function submitPaymentProof(
  order: Order,
  input: {
    paymentId: string;
    stage: PaymentStage;
    amount?: Money;
    proofUrl: string;
    createdAt?: string;
  }
): { order: Order; payment: OrderPayment } {
  if (order.status === "cancelled" || order.status === "completed") {
    throw new OrderDomainError(
      "INVALID_PAYMENT_STAGE",
      "Payments cannot be submitted for completed or cancelled orders"
    );
  }
  if (order.paymentPlan === "full") {
    const hasVerifiedFull = order.payments.some(
      (p) => p.stage === "full" && p.status === "verified"
    );
    const remainingDue = getRemainingAmountDue(order).amount;
    if (input.stage === "dp") {
      throw new OrderDomainError(
        "INVALID_PAYMENT_STAGE",
        "This order uses full payment upfront"
      );
    }
    if (input.stage === "settlement" && !(hasVerifiedFull && remainingDue > 0)) {
      throw new OrderDomainError(
        "INVALID_PAYMENT_STAGE",
        "This order uses full payment upfront"
      );
    }
  }
  if (order.paymentPlan === "dp" && input.stage === "full") {
    throw new OrderDomainError(
      "INVALID_PAYMENT_STAGE",
      "This order uses DP + Settlement payment stages"
    );
  }

  const payment = createOrderPayment({
    id: input.paymentId,
    stage: input.stage,
    amount: input.amount ?? getExpectedPaymentAmount(order, input.stage),
    proofUrl: input.proofUrl,
    status: "pending_verification",
    createdAt: input.createdAt ?? new Date().toISOString(),
  });

  const updatedOrder: Order = Object.freeze({
    ...order,
    payments: Object.freeze([...order.payments, payment]),
  });

  return { order: updatedOrder, payment };
}

export function verifyOrderPayment(
  order: Order,
  input: {
    paymentId: string;
    decision: "verified" | "rejected";
    verifiedBy: string;
    verifiedAt?: string;
    rejectionReason?: string | null;
  }
): { order: Order; nextStatusChanged: boolean; nextOrderStatus: OrderStatus | null } {
  const target = order.payments.find((p) => p.id === input.paymentId);
  if (!target) {
    throw new OrderDomainError("PAYMENT_NOT_FOUND", "Payment record not found");
  }
  if (target.status !== "pending_verification") {
    throw new OrderDomainError(
      "PAYMENT_ALREADY_PROCESSED",
      "This payment has already been processed"
    );
  }

  const verifiedAt = input.verifiedAt ?? new Date().toISOString();
  const rejectionReason =
    input.decision === "rejected"
      ? (input.rejectionReason ?? "Payment proof rejected")
      : null;

  let nextOrderStatus: OrderStatus | null = null;
  if (input.decision === "verified") {
    if (target.stage === "dp") {
      nextOrderStatus = "dp_paid";
    } else if (target.stage === "full" || target.stage === "settlement") {
      nextOrderStatus =
        order.orderType === "preorder" && order.status === "pending_payment"
          ? "in_production"
          : "paid";
    }
  }

  const updatedPayments = order.payments.map((p) =>
    p.id === target.id
      ? Object.freeze({
          ...p,
          status: input.decision,
          verifiedBy: input.verifiedBy,
          verifiedAt,
          rejectionReason,
        })
      : p
  );

  const updatedOrder: Order = Object.freeze({
    ...order,
    status: nextOrderStatus ?? order.status,
    payments: Object.freeze(updatedPayments),
  });

  return {
    order: updatedOrder,
    nextStatusChanged: nextOrderStatus !== null,
    nextOrderStatus,
  };
}

export function setOrderTracking(
  order: Order,
  input: { trackingNumber?: string | null; courier?: string | null }
): Order {
  if (order.status === "cancelled") {
    throw new OrderDomainError(
      "INVALID_ORDER_TRANSITION",
      "Cannot set tracking info on a cancelled order",
      { fromStatus: order.status, toStatus: order.status }
    );
  }
  const nextTracking =
    input.trackingNumber !== undefined
      ? input.trackingNumber?.trim() || null
      : order.trackingNumber;
  const nextCourier =
    input.courier !== undefined
      ? input.courier?.trim() || null
      : order.courier;

  return Object.freeze({
    ...order,
    trackingNumber: nextTracking,
    courier: nextCourier,
  });
}

export function transitionOrderStatus(
  order: Order,
  nextStatus: OrderStatus,
  tracking?: { trackingNumber?: string | null; courier?: string | null }
): { order: Order; shouldRestoreInventory: boolean } {
  if (order.status === "cancelled" && nextStatus !== "cancelled") {
    throw new OrderDomainError(
      "INVALID_ORDER_TRANSITION",
      `Cannot transition order from "${order.status}" to "${nextStatus}"`,
      { fromStatus: order.status, toStatus: nextStatus }
    );
  }

  const shouldRestoreInventory =
    nextStatus === "cancelled" && order.status !== "cancelled";

  let updated: Order = Object.freeze({ ...order, status: nextStatus });
  if (
    tracking &&
    nextStatus !== "cancelled" &&
    (tracking.trackingNumber !== undefined || tracking.courier !== undefined)
  ) {
    updated = setOrderTracking(updated, tracking);
  }

  return {
    order: updated,
    shouldRestoreInventory,
  };
}

export function selectOrderFulfillment(
  order: Order,
  input: {
    fulfillmentType: "pickup" | "shipping";
    pickupNote?: string | null;
  }
): Order {
  if (order.status === "cancelled" || order.status === "completed") {
    throw new OrderDomainError(
      "INVALID_FULFILLMENT",
      "Cannot change fulfillment method on a completed or cancelled order"
    );
  }
  if (order.orderType !== "preorder" || order.fulfillmentType === "in_person") {
    throw new OrderDomainError(
      "INVALID_FULFILLMENT",
      "Fulfillment choice is only available for pre-orders"
    );
  }
  return Object.freeze({
    ...order,
    fulfillmentType: input.fulfillmentType,
    pickupNote:
      input.fulfillmentType === "pickup"
        ? input.pickupNote?.trim() || null
        : null,
  });
}

export function updateOrderShippingFee(order: Order, shippingFee: Money): Order {
  if (order.status === "cancelled" || order.status === "completed") {
    throw new OrderDomainError(
      "INVALID_FULFILLMENT",
      "Cannot update shipping fee on a completed or cancelled order"
    );
  }
  if (order.fulfillmentType === "in_person") {
    throw new OrderDomainError(
      "INVALID_FULFILLMENT",
      "In-person orders do not support shipping fees"
    );
  }
  const totalAmount = createMoney(
    Math.max(
      0,
      order.subtotal.amount - order.discountAmount.amount + shippingFee.amount
    )
  );
  return Object.freeze({
    ...order,
    shippingFee,
    totalAmount,
  });
}

export function completePickupOrder(
  order: Order,
  pickupNote?: string | null
): Order {
  if (order.status === "cancelled") {
    throw new OrderDomainError(
      "INVALID_ORDER_TRANSITION",
      "Cannot complete pickup for a cancelled order",
      { fromStatus: order.status, toStatus: "completed" }
    );
  }
  if (order.fulfillmentType !== "pickup") {
    throw new OrderDomainError(
      "INVALID_FULFILLMENT",
      "Order is not configured for self-pickup"
    );
  }
  return Object.freeze({
    ...order,
    status: "completed",
    pickupNote:
      pickupNote !== undefined ? pickupNote?.trim() || null : order.pickupNote,
  });
}
