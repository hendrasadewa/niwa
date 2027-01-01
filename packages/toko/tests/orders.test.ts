import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  completePickupOrder,
  createOrder,
  createOrderItem,
  createOrderPayment,
  getRemainingAmountDue,
  OrderDomainError,
  selectOrderFulfillment,
  submitPaymentProof,
  transitionOrderStatus,
  updateOrderShippingFee,
  verifyOrderPayment,
} from "../domain/orders/index.ts";
import { createMoney } from "../domain/shared/index.ts";

describe("Order Aggregate", () => {
  it("handles DP + settlement payment workflow for pre-order", () => {
    const item = createOrderItem({
      id: "oi-1",
      productId: "prod-1",
      variantId: "var-1",
      productNameSnapshot: "Jaket Niwa PO",
      variantLabelSnapshot: "Olive / L",
      unitPriceSnapshot: createMoney(300_000),
      costPriceSnapshot: createMoney(180_000),
      quantity: 2,
    });

    let order = createOrder({
      id: "ord-1",
      storeId: "store-1",
      customerId: "cust-1",
      orderNumber: "TK-001",
      orderToken: "tok-1",
      orderType: "preorder",
      preorderBatchId: "batch-1",
      items: [item],
      discountAmount: createMoney(50_000),
      shippingFee: createMoney(20_000),
      paymentPlan: "dp",
      dpAmountDue: createMoney(200_000),
    });

    assert.equal(order.subtotal.amount, 600_000);
    assert.equal(order.totalAmount.amount, 570_000);

    // Reject full payment on DP plan
    assert.throws(
      () =>
        submitPaymentProof(order, {
          paymentId: "pay-bad",
          stage: "full",
          proofUrl: "https://example.com/proof.jpg",
        }),
      (err: unknown) =>
        err instanceof OrderDomainError && err.code === "INVALID_PAYMENT_STAGE"
    );

    // Submit & verify DP
    const dpSub = submitPaymentProof(order, {
      paymentId: "pay-dp",
      stage: "dp",
      proofUrl: "https://example.com/dp.jpg",
    });
    assert.equal(dpSub.payment.amount.amount, 200_000);

    const dpVer = verifyOrderPayment(dpSub.order, {
      paymentId: "pay-dp",
      decision: "verified",
      verifiedBy: "admin-1",
    });
    order = dpVer.order;
    assert.equal(order.status, "dp_paid");

    // Cannot verify same payment twice
    assert.throws(
      () =>
        verifyOrderPayment(order, {
          paymentId: "pay-dp",
          decision: "verified",
          verifiedBy: "admin-1",
        }),
      (err: unknown) =>
        err instanceof OrderDomainError &&
        err.code === "PAYMENT_ALREADY_PROCESSED"
    );

    // Submit & verify settlement (remaining = 570_000 - 200_000 = 370_000)
    const setSub = submitPaymentProof(order, {
      paymentId: "pay-set",
      stage: "settlement",
      proofUrl: "https://example.com/set.jpg",
    });
    assert.equal(setSub.payment.amount.amount, 370_000);

    const setVer = verifyOrderPayment(setSub.order, {
      paymentId: "pay-set",
      decision: "verified",
      verifiedBy: "admin-1",
    });
    assert.equal(setVer.order.status, "paid");
  });

  it("flags inventory restoration on cancel and blocks leaving cancelled", () => {
    const order = createOrder({
      id: "ord-2",
      storeId: "store-1",
      customerId: "cust-1",
      orderNumber: "TK-002",
      orderToken: "tok-2",
      orderType: "ready_stock",
      items: [
        createOrderItem({
          id: "oi-2",
          productId: "prod-1",
          productNameSnapshot: "Kaos",
          unitPriceSnapshot: createMoney(100_000),
          costPriceSnapshot: createMoney(50_000),
          quantity: 1,
        }),
      ],
    });

    const cancelled = transitionOrderStatus(order, "cancelled");
    assert.equal(cancelled.shouldRestoreInventory, true);
    assert.equal(cancelled.order.status, "cancelled");

    assert.throws(
      () => transitionOrderStatus(cancelled.order, "paid"),
      (err: unknown) =>
        err instanceof OrderDomainError &&
        err.code === "INVALID_ORDER_TRANSITION"
    );
  });

  it("attaches tracking number and courier when transitioning to ready_to_ship", () => {
    const order = createOrder({
      id: "ord-3",
      storeId: "store-1",
      customerId: "cust-1",
      orderNumber: "TK-003",
      orderToken: "tok-3",
      orderType: "ready_stock",
      items: [
        createOrderItem({
          id: "oi-3",
          productId: "prod-1",
          productNameSnapshot: "Kaos",
          unitPriceSnapshot: createMoney(100_000),
          costPriceSnapshot: createMoney(50_000),
          quantity: 1,
        }),
      ],
    });

    const shipped = transitionOrderStatus(order, "ready_to_ship", {
      trackingNumber: " JNE-123456 ",
      courier: "JNE REG",
    });
    assert.equal(shipped.order.status, "ready_to_ship");
    assert.equal(shipped.order.trackingNumber, "JNE-123456");
    assert.equal(shipped.order.courier, "JNE REG");
  });

  it("supports pre-order fulfillment selection, deferred shipping fee, and remaining balance settlement", () => {
    const item = createOrderItem({
      id: "oi-4",
      productId: "prod-po",
      productNameSnapshot: "Pre-order Mug",
      unitPriceSnapshot: createMoney(150_000),
      costPriceSnapshot: createMoney(80_000),
      quantity: 1,
    });

    const paidFull = createOrderPayment({
      id: "pay-pos-full",
      stage: "full",
      method: "cash",
      amount: createMoney(150_000),
      status: "verified",
      verifiedBy: "admin-1",
      verifiedAt: "2027-01-01T10:00:00.000Z",
      createdAt: "2027-01-01T10:00:00.000Z",
    });

    let order = createOrder({
      id: "ord-4",
      storeId: "store-1",
      customerId: "cust-1",
      orderNumber: "TK-004",
      orderToken: "tok-4",
      orderType: "preorder",
      fulfillmentType: "undecided",
      preorderBatchId: "batch-1",
      items: [item],
      payments: [paidFull],
      paymentPlan: "full",
      status: "in_production",
    });

    assert.equal(getRemainingAmountDue(order).amount, 0);

    // Buyer chooses shipping when ready
    order = selectOrderFulfillment(order, { fulfillmentType: "shipping" });
    assert.equal(order.fulfillmentType, "shipping");

    // Seller adds shipping fee later
    order = updateOrderShippingFee(order, createMoney(25_000));
    assert.equal(order.shippingFee.amount, 25_000);
    assert.equal(order.totalAmount.amount, 175_000);
    assert.equal(getRemainingAmountDue(order).amount, 25_000);

    // Buyer can submit settlement proof for the deferred shipping fee
    const shipPay = submitPaymentProof(order, {
      paymentId: "pay-ship",
      stage: "settlement",
      proofUrl: "https://example.com/ship.jpg",
    });
    assert.equal(shipPay.payment.amount.amount, 25_000);
  });

  it("supports lightweight pickup completion and blocks shipping fees on in_person POS orders", () => {
    const item = createOrderItem({
      id: "oi-5",
      productId: "prod-1",
      productNameSnapshot: "Latte",
      unitPriceSnapshot: createMoney(28_000),
      costPriceSnapshot: createMoney(12_000),
      quantity: 1,
    });

    const posOrder = createOrder({
      id: "ord-5",
      storeId: "store-1",
      customerId: "cust-1",
      orderNumber: "TK-005",
      orderToken: "tok-5",
      orderType: "ready_stock",
      fulfillmentType: "in_person",
      items: [item],
      status: "completed",
    });

    assert.throws(
      () => updateOrderShippingFee(posOrder, createMoney(10_000)),
      (err: unknown) =>
        err instanceof OrderDomainError && err.code === "INVALID_FULFILLMENT"
    );

    let poOrder = createOrder({
      id: "ord-6",
      storeId: "store-1",
      customerId: "cust-1",
      orderNumber: "TK-006",
      orderToken: "tok-6",
      orderType: "preorder",
      fulfillmentType: "undecided",
      preorderBatchId: "batch-1",
      items: [item],
      status: "ready_to_ship",
    });

    poOrder = selectOrderFulfillment(poOrder, {
      fulfillmentType: "pickup",
      pickupNote: "Saturday 3pm",
    });
    assert.equal(poOrder.fulfillmentType, "pickup");
    assert.equal(poOrder.pickupNote, "Saturday 3pm");

    poOrder = completePickupOrder(poOrder, "Picked up by buyer");
    assert.equal(poOrder.status, "completed");
    assert.equal(poOrder.pickupNote, "Picked up by buyer");
  });
});
