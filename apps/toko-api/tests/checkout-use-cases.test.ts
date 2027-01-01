import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  executeCheckoutPreorder,
  executeCheckoutReadyStock,
  executeCreateManualOrder,
} from "../src/services/use-cases/index.ts";
import type { Order, OrderRepository } from "@niwa/toko/domain/orders";
import {
  createPreorderBatch,
  type PreorderBatch,
  type PreorderBatchRepository,
} from "@niwa/toko/domain/preorder-batches";
import {
  addVariant,
  createProduct,
  createProductVariant,
  findVariant,
  ProductDomainError,
  type Product,
  type ProductRepository,
} from "@niwa/toko/domain/products";
import {
  createDiscount,
  createPromotion,
  type Promotion,
  type PromotionRepository,
} from "@niwa/toko/domain/promotions";
import { createDateWindow, createMoney } from "@niwa/toko/domain/shared";

function setupRepos() {
  const products = new Map<string, Product>();
  const batches = new Map<string, PreorderBatch>();
  const orders = new Map<string, Order>();
  const promotions: Promotion[] = [];
  let seq = 1;

  const productRepo: ProductRepository = {
    async findById(id) {
      return products.get(id) ?? null;
    },
    async save(p) {
      products.set(p.id, p);
    },
    async deleteById(id) {
      products.delete(id);
    },
  };

  const batchRepo: PreorderBatchRepository = {
    async findById(id) {
      return batches.get(id) ?? null;
    },
    async save(b) {
      batches.set(b.id, b);
    },
    async deleteById(id) {
      batches.delete(id);
    },
  };

  const promotionRepo: PromotionRepository = {
    async findById(id) {
      return promotions.find((p) => p.id === id) ?? null;
    },
    async findVoucherByCode(storeId, code) {
      return (
        promotions.find(
          (p) => p.storeId === storeId && p.type === "voucher" && p.code === code
        ) ?? null
      );
    },
    async listActiveByStore(storeId) {
      return promotions.filter((p) => p.storeId === storeId && p.isActive);
    },
    async save(promo) {
      const idx = promotions.findIndex((p) => p.id === promo.id);
      if (idx >= 0) promotions[idx] = promo;
      else promotions.push(promo);
    },
    async deleteById(id) {
      const idx = promotions.findIndex((p) => p.id === id);
      if (idx >= 0) promotions.splice(idx, 1);
    },
  };

  const orderRepo: OrderRepository = {
    async findById(id) {
      return orders.get(id) ?? null;
    },
    async save(o) {
      orders.set(o.id, o);
    },
  };

  return {
    products,
    batches,
    orders,
    promotions,
    productRepo,
    batchRepo,
    promotionRepo,
    orderRepo,
    generateOrderItemId: () => `oi-${seq++}`,
  };
}

describe("Checkout Application Use Cases", () => {
  const window = createDateWindow(
    "2026-01-01T00:00:00.000Z",
    "2026-12-31T23:59:59.000Z"
  );

  it("executes ready-stock checkout, deducts variant stock, and applies non-stackable discounts", async () => {
    const ctx = setupRepos();
    let shirt = createProduct("prod-1", "store-1", "Kaos Niwa", {
      type: "ready_stock",
    });
    shirt = addVariant(
      shirt,
      createProductVariant({
        id: "var-m",
        sku: "KAOS-M",
        label: "Size M",
        options: [],
        price: createMoney(150_000),
        costPrice: createMoney(80_000),
        stock: 5,
      })
    );
    ctx.products.set(shirt.id, shirt);

    // Active item discount (Rp 20,000 off) AND active voucher (10% off)
    ctx.promotions.push(
      createPromotion({
        id: "promo-item",
        storeId: "store-1",
        type: "item_discount",
        targetProductId: "prod-1",
        discount: createDiscount("fixed", 20_000),
        minOrderAmount: createMoney(0),
        window,
      }),
      createPromotion({
        id: "promo-voucher",
        storeId: "store-1",
        type: "voucher",
        code: "NIWA10",
        discount: createDiscount("percentage", 10),
        minOrderAmount: createMoney(100_000),
        window,
      })
    );

    // Without voucher -> item_discount applies (150k - 20k = 130k x 2 = 260k + 15k shipping = 275k)
    const res1 = await executeCheckoutReadyStock(ctx, {
      orderId: "ord-1",
      storeId: "store-1",
      customerId: "cust-1",
      orderNumber: "TK-001",
      orderToken: "tok-1",
      items: [{ productId: "prod-1", variantId: "var-m", quantity: 2 }],
      shippingFeeAmount: 15_000,
      nowIso: "2026-06-01T00:00:00.000Z",
    });
    assert.equal(res1.order.subtotal.amount, 260_000);
    assert.equal(res1.order.totalAmount.amount, 275_000);
    assert.equal(findVariant(ctx.products.get("prod-1")!, "var-m")?.stock, 3);

    // With voucher -> non-stackable, uses base price 150k x 2 = 300k, minus 10% (30k) = 270k
    const res2 = await executeCheckoutReadyStock(ctx, {
      orderId: "ord-2",
      storeId: "store-1",
      customerId: "cust-1",
      orderNumber: "TK-002",
      orderToken: "tok-2",
      items: [{ productId: "prod-1", variantId: "var-m", quantity: 2 }],
      voucherCode: "niwa10",
      nowIso: "2026-06-01T00:00:00.000Z",
    });
    assert.equal(res2.order.subtotal.amount, 300_000);
    assert.equal(res2.order.discountAmount.amount, 30_000);
    assert.equal(res2.order.totalAmount.amount, 270_000);
    assert.equal(res2.appliedPromotionId, "promo-voucher");
    assert.equal(findVariant(ctx.products.get("prod-1")!, "var-m")?.stock, 1);

    // Trying to buy 2 more fails with INSUFFICIENT_STOCK
    await assert.rejects(
      () =>
        executeCheckoutReadyStock(ctx, {
          orderId: "ord-3",
          storeId: "store-1",
          customerId: "cust-1",
          orderNumber: "TK-003",
          orderToken: "tok-3",
          items: [{ productId: "prod-1", variantId: "var-m", quantity: 2 }],
          nowIso: "2026-06-01T00:00:00.000Z",
        }),
      (err: unknown) =>
        err instanceof ProductDomainError && err.code === "INSUFFICIENT_STOCK"
    );
  });

  it("executes pre-order checkout, reserves batch quota, and calculates DP", async () => {
    const ctx = setupRepos();
    let jacket = createProduct("prod-po", "store-1", "Jaket PO", {
      type: "preorder",
    });
    jacket = addVariant(
      jacket,
      createProductVariant({
        id: "var-l",
        sku: "JKT-L",
        label: "Size L",
        options: [],
        price: createMoney(400_000),
        costPrice: createMoney(220_000),
        stock: 0,
      })
    );
    ctx.products.set(jacket.id, jacket);

    ctx.batches.set(
      "batch-1",
      createPreorderBatch({
        id: "batch-1",
        storeId: "store-1",
        productId: "prod-po",
        batchName: "Batch 1",
        window,
        maxQuota: 10,
        estimatedShipDate: "2026-08-01",
        allowDp: true,
        dpPercentage: 50,
        status: "open",
      })
    );

    const res = await executeCheckoutPreorder(ctx, {
      orderId: "ord-po-1",
      storeId: "store-1",
      customerId: "cust-1",
      orderNumber: "TK-PO-1",
      orderToken: "tok-po-1",
      preorderBatchId: "batch-1",
      variantId: "var-l",
      quantity: 3,
      paymentPlan: "dp",
      nowIso: "2026-06-01T00:00:00.000Z",
    });

    assert.equal(res.order.totalAmount.amount, 1_200_000);
    assert.equal(res.order.dpAmountDue.amount, 600_000);
    assert.equal(ctx.batches.get("batch-1")?.reservedQty, 3);
  });

  it("creates a manual order with markAsPaid setting dp_paid or paid", async () => {
    const ctx = setupRepos();
    let shirt = createProduct("prod-1", "store-1", "Kaos Niwa", {
      type: "ready_stock",
    });
    shirt = addVariant(
      shirt,
      createProductVariant({
        id: "var-m",
        sku: "KAOS-M",
        label: "Size M",
        options: [],
        price: createMoney(100_000),
        costPrice: createMoney(60_000),
        stock: 10,
      })
    );
    ctx.products.set(shirt.id, shirt);

    const res = await executeCreateManualOrder(ctx, {
      orderId: "ord-man-1",
      storeId: "store-1",
      customerId: "cust-1",
      orderNumber: "TK-MAN-1",
      orderToken: "tok-man-1",
      orderType: "ready_stock",
      items: [{ productId: "prod-1", variantId: "var-m", quantity: 2 }],
      paymentPlan: "full",
      shippingFeeAmount: 10_000,
      markAsPaid: true,
    });

    assert.equal(res.order.status, "paid");
    assert.equal(res.order.totalAmount.amount, 210_000);
    assert.equal(findVariant(ctx.products.get("prod-1")!, "var-m")?.stock, 8);
  });
});
