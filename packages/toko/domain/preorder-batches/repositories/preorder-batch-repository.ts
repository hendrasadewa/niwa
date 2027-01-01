import type { PreorderBatch } from "../entities/preorder-batch.ts";

export interface PreorderBatchRepository {
  findById(batchId: string): Promise<PreorderBatch | null>;
  save(batch: PreorderBatch): Promise<void>;
  deleteById(batchId: string): Promise<void>;
}
