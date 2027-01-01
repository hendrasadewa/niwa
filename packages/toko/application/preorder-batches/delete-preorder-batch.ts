import type {
  PreorderBatch,
  PreorderBatchRepository,
} from "../../domain/preorder-batches/index.ts";
import { ApplicationError } from "../errors.ts";

export interface DeletePreorderBatchCommand {
  readonly storeId: string;
  readonly batchId: string;
}

export interface DeletePreorderBatchDeps {
  readonly batchRepo: PreorderBatchRepository;
}

export async function executeDeletePreorderBatch(
  deps: DeletePreorderBatchDeps,
  command: DeletePreorderBatchCommand
): Promise<PreorderBatch> {
  const existing = await deps.batchRepo.findById(command.batchId);
  if (!existing || existing.storeId !== command.storeId) {
    throw new ApplicationError(
      "PREORDER_BATCH_NOT_FOUND",
      `Pre-order batch "${command.batchId}" not found`
    );
  }

  await deps.batchRepo.deleteById(existing.id);
  return existing;
}
