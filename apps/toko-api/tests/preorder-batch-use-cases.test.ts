import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  executeCreatePreorderBatch,
  executeDeletePreorderBatch,
  executeUpdatePreorderBatch,
} from "../src/services/use-cases/index.ts";
import type {
  PreorderBatch,
  PreorderBatchRepository,
} from "@niwa/toko/domain/preorder-batches";
import {
  createProduct,
  ProductDomainError,
  type Product,
  type ProductRepository,
} from "@niwa/toko/domain/products";

describe("PreorderBatch Application Use Cases", () => {
  it("creates, updates, and deletes a batch while enforcing preorder product type", async () => {
    const products = new Map<string, Product>();
    const batches = new Map<string, PreorderBatch>();

    products.set(
      "prod-ready",
      createProduct("prod-ready", "store-1", "Ready Shirt", {
        type: "ready_stock",
      })
    );
    products.set(
      "prod-po",
      createProduct("prod-po", "store-1", "PO Jacket", { type: "preorder" })
    );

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

    // Rejects ready_stock product
    await assert.rejects(
      () =>
        executeCreatePreorderBatch(
          { productRepo, batchRepo },
          {
            id: "batch-bad",
            storeId: "store-1",
            productId: "prod-ready",
            batchName: "Invalid",
            openAt: "2026-06-01T00:00:00.000Z",
            closeAt: "2026-06-30T00:00:00.000Z",
            maxQuota: 10,
            estimatedShipDate: "2026-07-15",
            allowDp: true,
            dpPercentage: 50,
          }
        ),
      (err: unknown) =>
        err instanceof ProductDomainError &&
        err.code === "PRODUCT_TYPE_MISMATCH"
    );

    // Creates batch for preorder product
    const created = await executeCreatePreorderBatch(
      { productRepo, batchRepo },
      {
        id: "batch-1",
        storeId: "store-1",
        productId: "prod-po",
        batchName: "Batch 1",
        openAt: "2026-06-01T00:00:00.000Z",
        closeAt: "2026-06-30T00:00:00.000Z",
        maxQuota: 20,
        estimatedShipDate: "2026-07-15",
        allowDp: true,
        dpPercentage: 40,
      }
    );
    assert.equal(created.dpPercentage, 40);

    // Updates batch
    const updated = await executeUpdatePreorderBatch(
      { batchRepo },
      {
        storeId: "store-1",
        batchId: "batch-1",
        batchName: "Batch 1 Extended",
        allowDp: false,
      }
    );
    assert.equal(updated.batchName, "Batch 1 Extended");
    assert.equal(updated.dpPercentage, null);

    // Deletes batch
    await executeDeletePreorderBatch(
      { batchRepo },
      { storeId: "store-1", batchId: "batch-1" }
    );
    assert.equal(batches.size, 0);
  });
});
