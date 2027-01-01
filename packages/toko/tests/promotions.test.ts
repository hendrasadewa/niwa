import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  executeCreatePromotion,
  executeDeletePromotion,
  executeUpdatePromotion,
  executeValidateVoucher,
} from "../application/index.ts";
import { createProduct, type ProductRepository } from "../domain/products/index.ts";
import {
  applyItemDiscount,
  calculateDiscount,
  createDiscount,
  createPromotion,
  PromotionDomainError,
  type Promotion,
  type PromotionRepository,
} from "../domain/promotions/index.ts";
import { createDateWindow, createMoney } from "../domain/shared/index.ts";

describe("Promotions Domain", () => {
  const activeWindow = createDateWindow(
    "2026-01-01T00:00:00.000Z",
    "2026-12-31T23:59:59.000Z"
  );

  it("clamps fixed discount to base amount and rounds percentage discount", () => {
    const fixed = createDiscount("fixed", 50_000);
    assert.equal(calculateDiscount(fixed, createMoney(30_000)).amount, 30_000);

    const pct = createDiscount("percentage", 15);
    assert.equal(calculateDiscount(pct, createMoney(100_000)).amount, 15_000);
  });

  it("validates voucher window, min order, and usage limit", async () => {
    const voucher = createPromotion({
      id: "promo-1",
      storeId: "store-1",
      type: "voucher",
      code: "hemat20",
      discount: createDiscount("percentage", 20),
      minOrderAmount: createMoney(100_000),
      maxUses: 10,
      usedCount: 2,
      window: activeWindow,
    });

    const repo: PromotionRepository = {
      async findById(id) {
        return id === voucher.id ? voucher : null;
      },
      async findVoucherByCode(storeId, code) {
        return storeId === "store-1" && code === "HEMAT20" ? voucher : null;
      },
      async listActiveByStore() {
        return [voucher];
      },
      async save() {},
      async deleteById() {},
    };

    const ok = await executeValidateVoucher(
      { promotionRepo: repo },
      {
        storeId: "store-1",
        code: "  hemat20 ",
        subtotalAmount: 200_000,
        nowIso: "2026-06-01T00:00:00.000Z",
      }
    );
    assert.equal(ok.discountAmount.amount, 40_000);

    await assert.rejects(
      () =>
        executeValidateVoucher(
          { promotionRepo: repo },
          {
            storeId: "store-1",
            code: "HEMAT20",
            subtotalAmount: 50_000,
            nowIso: "2026-06-01T00:00:00.000Z",
          }
        ),
      (err: unknown) =>
        err instanceof PromotionDomainError &&
        err.code === "VOUCHER_MIN_ORDER_NOT_MET"
    );

    await assert.rejects(
      () =>
        executeValidateVoucher(
          { promotionRepo: repo },
          {
            storeId: "store-1",
            code: "HEMAT20",
            subtotalAmount: 200_000,
            nowIso: "2027-01-01T00:00:00.000Z",
          }
        ),
      (err: unknown) =>
        err instanceof PromotionDomainError && err.code === "VOUCHER_EXPIRED"
    );
  });

  it("applies matching active item_discount to a product unit price", () => {
    const promos: Promotion[] = [
      createPromotion({
        id: "promo-item",
        storeId: "store-1",
        type: "item_discount",
        targetProductId: "prod-1",
        discount: createDiscount("fixed", 25_000),
        minOrderAmount: createMoney(0),
        window: activeWindow,
      }),
    ];

    const discounted = applyItemDiscount(
      promos,
      "prod-1",
      createMoney(150_000),
      "2026-06-01T00:00:00.000Z"
    );
    assert.equal(discounted.amount, 125_000);
  });

  it("creates, updates, and deletes promotions while rejecting duplicate voucher codes", async () => {
    const store = new Map<string, Promotion>();
    const promoRepo: PromotionRepository = {
      async findById(id) {
        return store.get(id) ?? null;
      },
      async findVoucherByCode(storeId, code) {
        return (
          Array.from(store.values()).find(
            (p) => p.storeId === storeId && p.type === "voucher" && p.code === code
          ) ?? null
        );
      },
      async listActiveByStore(storeId) {
        return Array.from(store.values()).filter(
          (p) => p.storeId === storeId && p.isActive
        );
      },
      async save(p) {
        store.set(p.id, p);
      },
      async deleteById(id) {
        store.delete(id);
      },
    };

    const productRepo: ProductRepository = {
      async findById(id) {
        return id === "prod-1" ? createProduct("prod-1", "store-1", "Kaos") : null;
      },
      async save() {},
      async deleteById() {},
    };

    const created = await executeCreatePromotion(
      { promotionRepo: promoRepo, productRepo },
      {
        id: "p-1",
        storeId: "store-1",
        type: "voucher",
        code: "welcome10",
        discountType: "percentage",
        discountValue: 10,
        startsAt: "2026-01-01T00:00:00.000Z",
        endsAt: "2026-12-31T23:59:59.000Z",
      }
    );
    assert.equal(created.code, "WELCOME10");

    await assert.rejects(
      () =>
        executeCreatePromotion(
          { promotionRepo: promoRepo, productRepo },
          {
            id: "p-2",
            storeId: "store-1",
            type: "voucher",
            code: "WELCOME10",
            discountType: "fixed",
            discountValue: 5_000,
            startsAt: "2026-01-01T00:00:00.000Z",
            endsAt: "2026-12-31T23:59:59.000Z",
          }
        ),
      (err: unknown) =>
        err instanceof PromotionDomainError &&
        err.code === "VOUCHER_CODE_TAKEN"
    );

    const updated = await executeUpdatePromotion(
      { promotionRepo: promoRepo },
      { storeId: "store-1", promotionId: "p-1", discountValue: 15 }
    );
    assert.equal(updated.discount.value, 15);

    await executeDeletePromotion(
      { promotionRepo: promoRepo },
      { storeId: "store-1", promotionId: "p-1" }
    );
    assert.equal(store.size, 0);
  });
});
