import {
  updatePreorderBatch,
  type PreorderBatch,
  type PreorderBatchRepository,
  type PreorderBatchStatus,
} from "@niwa/toko/domain/preorder-batches";
import { createDateWindow } from "@niwa/toko/domain/shared";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface UpdatePreorderBatchCommand {
  readonly storeId: string;
  readonly batchId: string;
  readonly batchName?: string;
  readonly openAt?: string;
  readonly closeAt?: string;
  readonly maxQuota?: number | null;
  readonly estimatedShipDate?: string;
  readonly allowDp?: boolean;
  readonly dpPercentage?: number | null;
  readonly status?: PreorderBatchStatus;
}

export interface UpdatePreorderBatchDeps {
  readonly batchRepo: PreorderBatchRepository;
}

export async function executeUpdatePreorderBatch(
  deps: UpdatePreorderBatchDeps,
  command: UpdatePreorderBatchCommand
): Promise<PreorderBatch> {
  const existing = await deps.batchRepo.findById(command.batchId);
  if (!existing || existing.storeId !== command.storeId) {
    throw new ApplicationError(
      "PREORDER_BATCH_NOT_FOUND",
      `Pre-order batch "${command.batchId}" not found`
    );
  }

  const nextWindow =
    command.openAt !== undefined || command.closeAt !== undefined
      ? createDateWindow(
          command.openAt ?? existing.window.startsAt,
          command.closeAt ?? existing.window.endsAt
        )
      : undefined;

  const updated = updatePreorderBatch(existing, {
    batchName: command.batchName,
    window: nextWindow,
    maxQuota: command.maxQuota,
    estimatedShipDate: command.estimatedShipDate,
    allowDp: command.allowDp,
    dpPercentage: command.dpPercentage,
    status: command.status,
  });

  await deps.batchRepo.save(updated);
  return updated;
}
