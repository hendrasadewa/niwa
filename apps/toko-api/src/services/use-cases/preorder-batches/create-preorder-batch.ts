import {
  createPreorderBatch,
  type PreorderBatch,
  type PreorderBatchRepository,
  type PreorderBatchStatus,
} from "@niwa/toko/domain/preorder-batches";
import {
  assertProductType,
  type ProductRepository,
} from "@niwa/toko/domain/products";
import { createDateWindow } from "@niwa/toko/domain/shared";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface CreatePreorderBatchCommand {
  readonly id: string;
  readonly storeId: string;
  readonly productId: string;
  readonly batchName: string;
  readonly openAt: string;
  readonly closeAt: string;
  readonly maxQuota: number | null;
  readonly estimatedShipDate: string;
  readonly allowDp: boolean;
  readonly dpPercentage?: number | null;
  readonly status?: PreorderBatchStatus;
}

export interface CreatePreorderBatchDeps {
  readonly productRepo: ProductRepository;
  readonly batchRepo: PreorderBatchRepository;
}

export async function executeCreatePreorderBatch(
  deps: CreatePreorderBatchDeps,
  command: CreatePreorderBatchCommand
): Promise<PreorderBatch> {
  const product = await deps.productRepo.findById(command.productId);
  if (!product || product.storeId !== command.storeId) {
    throw new ApplicationError(
      "PRODUCT_NOT_FOUND",
      `Product "${command.productId}" not found`
    );
  }
  assertProductType(product, "preorder");

  const batch = createPreorderBatch({
    id: command.id,
    storeId: command.storeId,
    productId: command.productId,
    batchName: command.batchName,
    window: createDateWindow(command.openAt, command.closeAt),
    maxQuota: command.maxQuota,
    estimatedShipDate: command.estimatedShipDate,
    allowDp: command.allowDp,
    dpPercentage: command.dpPercentage,
    status: command.status,
  });

  await deps.batchRepo.save(batch);
  return batch;
}
