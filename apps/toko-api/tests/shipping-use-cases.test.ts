import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  executeCreateShipment,
  executeUpdateShipment,
} from "../src/services/use-cases/index.ts";
import {
  createOrder,
  createOrderItem,
  type Order,
  type OrderRepository,
} from "@niwa/toko/domain/orders";
import { createMoney } from "@niwa/toko/domain/shared";
import {
  ShippingDomainError,
  type Shipment,
  type ShipmentRepository,
} from "@niwa/toko/domain/shipping";

describe("Shipping Domain & Application Use Cases", () => {
  it("preserves full shipment history when correcting resi or switching JNE -> Gojek Instant", async () => {
    const orders = new Map<string, Order>();
    const shipments = new Map<string, Shipment>();

    orders.set(
      "ord-1",
      createOrder({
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
            quantity: 1,
          }),
        ],
      })
    );

    const orderRepo: OrderRepository = {
      async findById(id) {
        return orders.get(id) ?? null;
      },
      async save(o) {
        orders.set(o.id, o);
      },
    };

    const shipmentRepo: ShipmentRepository = {
      async findById(id) {
        return shipments.get(id) ?? null;
      },
      async listByOrderId(orderId) {
        return Array.from(shipments.values()).filter(
          (s) => s.orderId === orderId
        );
      },
      async save(s) {
        shipments.set(s.id, s);
      },
    };

    // 1. Initial shipment via JNE
    const s1 = await executeCreateShipment(
      { orderRepo, shipmentRepo },
      {
        id: "shp-1",
        storeId: "store-1",
        orderId: "ord-1",
        method: "courier",
        courier: "JNE REG",
        trackingNumber: "JNE-001",
      }
    );
    assert.equal(s1.shipment.status, "shipped");
    assert.equal(s1.supersededShipments.length, 0);

    // 2. Resi typo correction on active shipment
    const corrected = await executeUpdateShipment(
      { shipmentRepo },
      {
        storeId: "store-1",
        shipmentId: "shp-1",
        trackingNumber: "JNE-001-FIXED",
        notes: "Corrected resi typo",
      }
    );
    assert.equal(corrected.trackingNumber, "JNE-001-FIXED");

    // 3. Switch courier from JNE REG to Gojek Instant -> supersedes shp-1 while preserving history
    const s2 = await executeCreateShipment(
      { orderRepo, shipmentRepo },
      {
        id: "shp-2",
        storeId: "store-1",
        orderId: "ord-1",
        method: "instant",
        courier: "Gojek Instant",
        trackingNumber: null,
        notes: "Buyer upgraded to same-day delivery",
        replaceActiveShipment: true,
        replaceReason: "Switched to Gojek Instant",
      }
    );
    assert.equal(s2.supersededShipments.length, 1);
    assert.equal(shipments.get("shp-1")?.status, "cancelled");
    assert.equal(shipments.get("shp-1")?.supersededByShipmentId, "shp-2");

    // 4. Mark Gojek Instant shipment delivered -> immutable afterwards
    const delivered = await executeUpdateShipment(
      { shipmentRepo },
      {
        storeId: "store-1",
        shipmentId: "shp-2",
        status: "delivered",
      }
    );
    assert.equal(delivered.status, "delivered");
    assert.ok(delivered.deliveredAt);

    await assert.rejects(
      () =>
        executeUpdateShipment(
          { shipmentRepo },
          {
            storeId: "store-1",
            shipmentId: "shp-2",
            trackingNumber: "LATE-EDIT",
          }
        ),
      (err: unknown) =>
        err instanceof ShippingDomainError && err.code === "SHIPMENT_IMMUTABLE"
    );
  });

  it("blocks creating shipments for in_person POS orders and undecided pre-orders", async () => {
    const item = createOrderItem({
      id: "oi-1",
      productId: "prod-1",
      productNameSnapshot: "Latte",
      unitPriceSnapshot: createMoney(25_000),
      costPriceSnapshot: createMoney(10_000),
      quantity: 1,
    });

    const orders = new Map<string, Order>([
      [
        "ord-pos",
        createOrder({
          id: "ord-pos",
          storeId: "store-1",
          customerId: "cust-1",
          orderNumber: "TK-POS",
          orderToken: "tok-pos",
          orderType: "ready_stock",
          fulfillmentType: "in_person",
          items: [item],
          status: "completed",
        }),
      ],
      [
        "ord-po",
        createOrder({
          id: "ord-po",
          storeId: "store-1",
          customerId: "cust-1",
          orderNumber: "TK-PO",
          orderToken: "tok-po",
          orderType: "preorder",
          fulfillmentType: "undecided",
          preorderBatchId: "batch-1",
          items: [item],
          status: "in_production",
        }),
      ],
    ]);

    const orderRepo: OrderRepository = {
      async findById(id) {
        return orders.get(id) ?? null;
      },
      async save(o) {
        orders.set(o.id, o);
      },
    };
    const shipmentRepo: ShipmentRepository = {
      async findById() {
        return null;
      },
      async listByOrderId() {
        return [];
      },
      async save() {},
    };

    await assert.rejects(
      () =>
        executeCreateShipment(
          { orderRepo, shipmentRepo },
          {
            id: "shp-pos",
            storeId: "store-1",
            orderId: "ord-pos",
            method: "courier",
            courier: "JNE",
          }
        ),
      (err: unknown) =>
        err instanceof ShippingDomainError && err.code === "INVALID_SHIPMENT"
    );

    await assert.rejects(
      () =>
        executeCreateShipment(
          { orderRepo, shipmentRepo },
          {
            id: "shp-po",
            storeId: "store-1",
            orderId: "ord-po",
            method: "courier",
            courier: "JNE",
          }
        ),
      (err: unknown) =>
        err instanceof ShippingDomainError && err.code === "INVALID_SHIPMENT"
    );
  });
});
