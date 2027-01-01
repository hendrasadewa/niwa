import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { executeValidateVoucher } from "../application/index.ts";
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
      async findVoucherByCode(storeId, code) {
        return storeId === "store-1" && code === "HEMAT20" ? voucher : null;
      },
      async listActiveByStore() {
        return [voucher];
      },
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
});
