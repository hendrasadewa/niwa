import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  executeSubmitPaymentProof,
  executeUpdateOrderStatus,
  executeVerifyPayment,
} from "../src/services/use-cases/index.ts";
import {
  createOrder,
  createOrderItem,
  type Order,
  type OrderRepository,
} from "@niwa/toko/domain/orders";
import { createMoney } from "@niwa/toko/domain/shared";

describe("Order Application Use Cases", () => {
  it("runs payment proof submission, verification, and status transitions", async () => {
    const orders = new Map<string, Order>();
    const initial = createOrder({
      id: "ord-1",
      storeId: "store-1",
      customerId: "cust-1",
      orderNumber: "TK-001",
      orderToken: "tok-1",
      orderType: "ready_stock",
      items: [
        createOrderItem({
          id: "oi-1",
          productId: "prod-1",
          productNameSnapshot: "Kaos Niwa",
          unitPriceSnapshot: createMoney(150_000),
          costPriceSnapshot: createMoney(80_000),
          quantity: 2,
        }),
      ],
    });
    orders.set(initial.id, initial);

    const orderRepo: OrderRepository = {
      async findById(id) {
        return orders.get(id) ?? null;
      },
      async save(o) {
        orders.set(o.id, o);
      },
    };

    const submitted = await executeSubmitPaymentProof(
      { orderRepo },
      {
        storeId: "store-1",
        orderId: "ord-1",
        paymentId: "pay-1",
        stage: "full",
        proofUrl: "https://example.com/proof.jpg",
      }
    );
    assert.equal(submitted.payment.amount.amount, 300_000);

    const verified = await executeVerifyPayment(
      { orderRepo },
      {
        storeId: "store-1",
        orderId: "ord-1",
        paymentId: "pay-1",
        decision: "verified",
        verifiedBy: "admin-1",
      }
    );
    assert.equal(verified.order.status, "paid");

    const shipped = await executeUpdateOrderStatus(
      { orderRepo },
      { storeId: "store-1", orderId: "ord-1", nextStatus: "completed" }
    );
    assert.equal(shipped.order.status, "completed");
    assert.equal(shipped.shouldRestoreInventory, false);
  });
});
