import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateBatchDpAmount,
  createPreorderBatch,
  getRemainingQuota,
  PreorderBatchDomainError,
  releaseBatchQuota,
  reserveBatchQuota,
} from "../domain/preorder-batches/index.ts";
import { createDateWindow, createMoney } from "../domain/shared/index.ts";

describe("PreorderBatch Aggregate", () => {
  const window = createDateWindow(
    "2026-06-01T00:00:00.000Z",
    "2026-06-30T23:59:59.000Z"
  );

  it("reserves and releases quota within open window and enforces maxQuota", () => {
    let batch = createPreorderBatch({
      id: "batch-1",
      storeId: "store-1",
      productId: "prod-1",
      batchName: "Batch 1",
      window,
      maxQuota: 5,
      estimatedShipDate: "2026-07-15",
      allowDp: true,
      dpPercentage: 40,
      status: "open",
    });

    batch = reserveBatchQuota(batch, 3, "2026-06-10T00:00:00.000Z");
    assert.equal(getRemainingQuota(batch), 2);

    assert.throws(
      () => reserveBatchQuota(batch, 3, "2026-06-10T00:00:00.000Z"),
      (err: unknown) =>
        err instanceof PreorderBatchDomainError &&
        err.code === "QUOTA_EXCEEDED" &&
        err.remainingQuota === 2
    );

    assert.throws(
      () => reserveBatchQuota(batch, 1, "2026-07-02T00:00:00.000Z"),
      (err: unknown) =>
        err instanceof PreorderBatchDomainError && err.code === "BATCH_CLOSED"
    );

    batch = releaseBatchQuota(batch, 2);
    assert.equal(getRemainingQuota(batch), 4);
  });

  it("calculates DP amount when enabled and rejects when disabled", () => {
    const withDp = createPreorderBatch({
      id: "batch-dp",
      storeId: "store-1",
      productId: "prod-1",
      batchName: "Batch DP",
      window,
      maxQuota: 10,
      estimatedShipDate: "2026-07-15",
      allowDp: true,
      dpPercentage: 30,
    });
    assert.equal(
      calculateBatchDpAmount(withDp, createMoney(250_000)).amount,
      75_000
    );

    const noDp = createPreorderBatch({
      id: "batch-full",
      storeId: "store-1",
      productId: "prod-1",
      batchName: "Batch Full",
      window,
      maxQuota: 10,
      estimatedShipDate: "2026-07-15",
      allowDp: false,
    });
    assert.throws(
      () => calculateBatchDpAmount(noDp, createMoney(250_000)),
      (err: unknown) =>
        err instanceof PreorderBatchDomainError && err.code === "DP_NOT_ALLOWED"
    );
  });

  it("supports unlimited quota when maxQuota is null", () => {
    let unlimited = createPreorderBatch({
      id: "batch-unlim",
      storeId: "store-1",
      productId: "prod-1",
      batchName: "Unlimited Batch",
      window,
      maxQuota: null,
      estimatedShipDate: "2026-07-15",
      allowDp: false,
      status: "open",
    });

    assert.equal(getRemainingQuota(unlimited), null);
    unlimited = reserveBatchQuota(unlimited, 500, "2026-06-10T00:00:00.000Z");
    assert.equal(unlimited.reservedQty, 500);
    assert.equal(getRemainingQuota(unlimited), null);
  });
});
