import {
  createPreorderBatch,
  type PreorderBatch,
  type PreorderBatchRepository,
  type PreorderBatchStatus,
} from "@niwa/toko/domain/preorder-batches";
import { createDateWindow } from "@niwa/toko/domain/shared";
import type { PreorderBatchRow } from "../db/schema";
import type { PreorderBatchRepo } from "../repositories/preorder-batch";

export function toDomainPreorderBatch(row: PreorderBatchRow): PreorderBatch {
  return createPreorderBatch({
    id: row.id,
    storeId: row.store_id,
    productId: row.product_id,
    batchName: row.batch_name,
    window: createDateWindow(row.open_at, row.close_at),
    maxQuota: row.max_quota,
    reservedQty: row.reserved_qty,
    estimatedShipDate: row.estimated_ship_date,
    allowDp: row.allow_dp,
    dpPercentage: row.dp_percentage,
    status: row.status as PreorderBatchStatus,
  });
}

export function createDrizzlePreorderBatchRepository(
  batchRepo: PreorderBatchRepo
): PreorderBatchRepository {
  return {
    async findById(batchId: string) {
      const row = await batchRepo.findById(batchId);
      return row ? toDomainPreorderBatch(row) : null;
    },
    async save(batch: PreorderBatch) {
      const existing = await batchRepo.findById(batch.id);
      if (!existing) {
        await batchRepo.create({
          id: batch.id,
          store_id: batch.storeId,
          product_id: batch.productId,
          batch_name: batch.batchName,
          open_at: batch.window.startsAt,
          close_at: batch.window.endsAt,
          max_quota: batch.maxQuota,
          reserved_qty: batch.reservedQty,
          estimated_ship_date: batch.estimatedShipDate,
          allow_dp: batch.allowDp,
          dp_percentage: batch.dpPercentage,
          status: batch.status,
        });
        return;
      }
      await batchRepo.update(batch.id, {
        batch_name: batch.batchName,
        open_at: batch.window.startsAt,
        close_at: batch.window.endsAt,
        max_quota: batch.maxQuota,
        reserved_qty: batch.reservedQty,
        estimated_ship_date: batch.estimatedShipDate,
        allow_dp: batch.allowDp,
        dp_percentage: batch.dpPercentage,
        status: batch.status,
      });
    },
    async deleteById(batchId: string) {
      await batchRepo.deleteById(batchId);
    },
  };
}
