import assert from "node:assert/strict";
import test from "node:test";
import { executeCreatePosOrder } from "../src/services/use-cases/orders/index.ts";
import type { Order, OrderRepository } from "@niwa/toko/domain/orders";
import { OrderDomainError } from "@niwa/toko/domain/orders";
import {
  createPreorderBatch,
  type PreorderBatch,
  type PreorderBatchRepository,
} from "@niwa/toko/domain/preorder-batches";
import {
  addVariant,
  createProduct,
  createProductVariant,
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

function makeProductRepo(initial: Product[]): ProductRepository & {
  saved: Map<string, Product>;
} {
  const saved = new Map(initial.map((p) => [p.id, p]));
  return {
    saved,
    async findById(id) {
      return saved.get(id) ?? null;
    },
    async save(product) {
      saved.set(product.id, product);
    },
    async deleteById(id) {
      saved.delete(id);
    },
  };
}

function makePromoRepo(initial: Promotion[] = []): PromotionRepository {
  return {
    async findById(id) {
      return initial.find((p) => p.id === id) ?? null;
    },
    async findVoucherByCode(storeId, code) {
      return (
        initial.find(
          (p) => p.storeId === storeId && p.type === "voucher" && p.code === code
        ) ?? null
      );
    },
    async listActiveByStore(storeId) {
      return initial.filter((p) => p.storeId === storeId && p.isActive);
    },
    async save() {},
    async deleteById() {},
  };
}

function makeOrderRepo(): OrderRepository & { saved: Map<string, Order> } {
  const saved = new Map<string, Order>();
  return {
    saved,
    async findById(id) {
      return saved.get(id) ?? null;
    },
    async save(order) {
      saved.set(order.id, order);
    },
  };
}

function sampleProduct(stock = 10): Product {
  let prod = createProduct("prod_1", "store_1", "Matcha Latte Tin", {
    type: "ready_stock",
  });
  prod = addVariant(
    prod,
    createProductVariant({
      id: "var_1",
      sku: "MATCHA-50G",
      label: "50g",
      isDefault: true,
      options: [],
      price: createMoney(75_000),
      costPrice: createMoney(35_000),
      stock,
    })
  );
  return prod;
}

test("executeCreatePosOrder completes cash sale with change calculation and stock deduction", async () => {
  const productRepo = makeProductRepo([sampleProduct(10)]);
  const promotionRepo = makePromoRepo();
  const orderRepo = makeOrderRepo();
  let seq = 0;

  const result = await executeCreatePosOrder(
    {
      productRepo,
      promotionRepo,
      orderRepo,
      generateOrderItemId: () => `oi_${++seq}`,
    },
    {
      orderId: "ord_pos_1",
      paymentId: "pay_pos_1",
      storeId: "store_1",
      customerId: "cust_walkin",
      verifiedBy: "usr_owner",
      orderNumber: "POS-20270101-001",
      orderToken: "tok_1234567890",
      clientOrderId: "client_uuid_1",
      items: [{ productId: "prod_1", variantId: "var_1", quantity: 2 }],
      paymentMethod: "cash",
      amountTendered: 200_000,
      soldAt: "2027-01-01T10:00:00.000Z",
    }
  );

  assert.equal(result.order.status, "completed");
  assert.equal(result.order.fulfillmentType, "in_person");
  assert.equal(result.order.clientOrderId, "client_uuid_1");
  assert.equal(result.order.totalAmount.amount, 150_000);
  assert.equal(result.payment.method, "cash");
  assert.equal(result.payment.amountTendered?.amount, 200_000);
  assert.equal(result.payment.changeAmount?.amount, 50_000);
  assert.equal(result.payment.status, "verified");
  assert.equal(productRepo.saved.get("prod_1")?.variants[0]?.stock, 8);
  assert.equal(result.stockWarnings.length, 0);
});

test("executeCreatePosOrder rejects insufficient cash tendered", async () => {
  const productRepo = makeProductRepo([sampleProduct(5)]);
  const promotionRepo = makePromoRepo();
  const orderRepo = makeOrderRepo();

  await assert.rejects(
    () =>
      executeCreatePosOrder(
        {
          productRepo,
          promotionRepo,
          orderRepo,
          generateOrderItemId: () => "oi_1",
        },
        {
          orderId: "ord_pos_2",
          paymentId: "pay_pos_2",
          storeId: "store_1",
          customerId: "cust_walkin",
          verifiedBy: "usr_owner",
          orderNumber: "POS-20270101-002",
          orderToken: "tok_1234567891",
          clientOrderId: "client_uuid_2",
          items: [{ productId: "prod_1", variantId: "var_1", quantity: 1 }],
          paymentMethod: "cash",
          amountTendered: 50_000,
        }
      ),
    (err: unknown) =>
      err instanceof OrderDomainError &&
      err.code === "INSUFFICIENT_PAYMENT_TENDERED"
  );
});

test("executeCreatePosOrder applies voucher discount and records QRIS payment", async () => {
  const productRepo = makeProductRepo([sampleProduct(5)]);
  const voucher = createPromotion({
    id: "promo_1",
    storeId: "store_1",
    type: "voucher",
    code: "BOOTH10",
    discount: createDiscount("fixed", 10_000),
    minOrderAmount: createMoney(50_000),
    window: createDateWindow(
      "2027-01-01T00:00:00.000Z",
      "2027-01-10T00:00:00.000Z"
    ),
    isActive: true,
  });
  const promotionRepo = makePromoRepo([voucher]);
  const orderRepo = makeOrderRepo();

  const result = await executeCreatePosOrder(
    {
      productRepo,
      promotionRepo,
      orderRepo,
      generateOrderItemId: () => "oi_1",
    },
    {
      orderId: "ord_pos_3",
      paymentId: "pay_pos_3",
      storeId: "store_1",
      customerId: "cust_walkin",
      verifiedBy: "usr_owner",
      orderNumber: "POS-20270101-003",
      orderToken: "tok_1234567892",
      clientOrderId: "client_uuid_3",
      items: [{ productId: "prod_1", variantId: "var_1", quantity: 1 }],
      paymentMethod: "qris",
      voucherCode: "booth10",
      soldAt: "2027-01-01T10:00:00.000Z",
    }
  );

  assert.equal(result.appliedPromotionId, "promo_1");
  assert.equal(result.order.discountAmount.amount, 10_000);
  assert.equal(result.order.totalAmount.amount, 65_000);
  assert.equal(result.payment.method, "qris");
  assert.equal(result.payment.amount.amount, 65_000);
  assert.equal(result.payment.changeAmount?.amount, 0);
});

test("executeCreatePosOrder allows offline oversell when syncing offline sale", async () => {
  const productRepo = makeProductRepo([sampleProduct(1)]);
  const promotionRepo = makePromoRepo();
  const orderRepo = makeOrderRepo();

  // Online mode rejects oversell
  await assert.rejects(
    () =>
      executeCreatePosOrder(
        {
          productRepo,
          promotionRepo,
          orderRepo,
          generateOrderItemId: () => "oi_1",
        },
        {
          orderId: "ord_pos_4",
          paymentId: "pay_pos_4",
          storeId: "store_1",
          customerId: "cust_walkin",
          verifiedBy: "usr_owner",
          orderNumber: "POS-20270101-004",
          orderToken: "tok_1234567893",
          clientOrderId: "client_uuid_4",
          items: [{ productId: "prod_1", variantId: "var_1", quantity: 3 }],
          paymentMethod: "qris",
          allowOfflineOversell: false,
        }
      ),
    (err: unknown) =>
      err instanceof ProductDomainError && err.code === "INSUFFICIENT_STOCK"
  );

  // Offline sync mode clamps stock to 0 and records warning
  const synced = await executeCreatePosOrder(
    {
      productRepo,
      promotionRepo,
      orderRepo,
      generateOrderItemId: () => "oi_2",
    },
    {
      orderId: "ord_pos_5",
      paymentId: "pay_pos_5",
      storeId: "store_1",
      customerId: "cust_walkin",
      verifiedBy: "usr_owner",
      orderNumber: "POS-20270101-005",
      orderToken: "tok_1234567894",
      clientOrderId: "client_uuid_5",
      items: [{ productId: "prod_1", variantId: "var_1", quantity: 3 }],
      paymentMethod: "qris",
      allowOfflineOversell: true,
    }
  );

  assert.equal(synced.order.status, "completed");
  assert.equal(productRepo.saved.get("prod_1")?.variants[0]?.stock, 0);
  assert.equal(synced.stockWarnings.length, 1);
});

test("executeCreatePosOrder supports offline pre-order with DP and undecided fulfillment", async () => {
  let poProd = createProduct("prod_po", "store_1", "Limited Jacket PO", {
    type: "preorder",
  });
  poProd = addVariant(
    poProd,
    createProductVariant({
      id: "var_po_1",
      sku: "JKT-L",
      label: "L",
      isDefault: true,
      options: [],
      price: createMoney(200_000),
      costPrice: createMoney(120_000),
      stock: 0,
    })
  );

  const batch = createPreorderBatch({
    id: "batch_1",
    storeId: "store_1",
    productId: "prod_po",
    batchName: "Batch Jan",
    window: createDateWindow(
      "2027-01-01T00:00:00.000Z",
      "2027-01-20T00:00:00.000Z"
    ),
    maxQuota: 20,
    reservedQty: 0,
    estimatedShipDate: "2027-02-01",
    allowDp: true,
    dpPercentage: 50,
    status: "open",
  });

  const savedBatches = new Map<string, PreorderBatch>([[batch.id, batch]]);
  const batchRepo: PreorderBatchRepository = {
    async findById(id) {
      return savedBatches.get(id) ?? null;
    },
    async save(b) {
      savedBatches.set(b.id, b);
    },
    async deleteById(id) {
      savedBatches.delete(id);
    },
  };

  const productRepo = makeProductRepo([poProd]);
  const promotionRepo = makePromoRepo();
  const orderRepo = makeOrderRepo();

  const res = await executeCreatePosOrder(
    {
      productRepo,
      batchRepo,
      promotionRepo,
      orderRepo,
      generateOrderItemId: () => "oi_po_1",
    },
    {
      orderId: "ord_pos_po",
      paymentId: "pay_pos_po",
      storeId: "store_1",
      customerId: "cust_1",
      verifiedBy: "usr_owner",
      orderNumber: "POS-20270101-010",
      orderToken: "tok_po_12345",
      clientOrderId: "client_uuid_po",
      orderType: "preorder",
      preorderBatchId: "batch_1",
      paymentPlan: "dp",
      items: [{ productId: "prod_po", variantId: "var_po_1", quantity: 2 }],
      paymentMethod: "qris",
      soldAt: "2027-01-05T10:00:00.000Z",
    }
  );

  assert.equal(res.order.orderType, "preorder");
  assert.equal(res.order.fulfillmentType, "undecided");
  assert.equal(res.order.status, "dp_paid");
  assert.equal(res.order.totalAmount.amount, 400_000);
  assert.equal(res.order.dpAmountDue.amount, 200_000);
  assert.equal(res.payment.stage, "dp");
  assert.equal(res.payment.amount.amount, 200_000);
  assert.equal(savedBatches.get("batch_1")?.reservedQty, 2);
});
