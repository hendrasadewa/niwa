import {
  createMoney,
  isWithinDateWindow,
  type DateWindow,
  type Money,
} from "../../shared/index.ts";
import { PreorderBatchDomainError } from "../errors.ts";

export type PreorderBatchStatus = "draft" | "open" | "closed" | "completed";

export interface PreorderBatch {
  readonly id: string;
  readonly storeId: string;
  readonly productId: string;
  readonly batchName: string;
  readonly window: DateWindow;
  readonly maxQuota: number | null;
  readonly reservedQty: number;
  readonly estimatedShipDate: string;
  readonly allowDp: boolean;
  readonly dpPercentage: number | null;
  readonly status: PreorderBatchStatus;
}

export interface CreatePreorderBatchInput {
  id: string;
  storeId: string;
  productId: string;
  batchName: string;
  window: DateWindow;
  maxQuota: number | null;
  reservedQty?: number;
  estimatedShipDate: string;
  allowDp: boolean;
  dpPercentage?: number | null;
  status?: PreorderBatchStatus;
}

export interface UpdatePreorderBatchPatch {
  batchName?: string;
  window?: DateWindow;
  maxQuota?: number | null;
  estimatedShipDate?: string;
  allowDp?: boolean;
  dpPercentage?: number | null;
  status?: PreorderBatchStatus;
}

function normalizeDpPercentage(
  allowDp: boolean,
  dpPercentage: number | null | undefined
): number | null {
  if (!allowDp) return null;
  const pct = dpPercentage ?? 50;
  if (!Number.isInteger(pct) || pct <= 0 || pct >= 100) {
    throw new PreorderBatchDomainError(
      "INVALID_BATCH",
      "DP percentage must be an integer between 1 and 99"
    );
  }
  return pct;
}

export function createPreorderBatch(
  input: CreatePreorderBatchInput
): PreorderBatch {
  const id = input.id.trim();
  const storeId = input.storeId.trim();
  const productId = input.productId.trim();
  const batchName = input.batchName.trim();

  if (!id || !storeId || !productId || !batchName) {
    throw new PreorderBatchDomainError(
      "INVALID_BATCH",
      "Batch id, storeId, productId, and batchName are required"
    );
  }
  if (
    input.maxQuota !== null &&
    (!Number.isInteger(input.maxQuota) || input.maxQuota <= 0)
  ) {
    throw new PreorderBatchDomainError(
      "INVALID_BATCH",
      "maxQuota must be a positive integer or null for unlimited"
    );
  }
  const reservedQty = input.reservedQty ?? 0;
  if (!Number.isInteger(reservedQty) || reservedQty < 0) {
    throw new PreorderBatchDomainError(
      "INVALID_BATCH",
      "reservedQty must be a non-negative integer"
    );
  }

  return Object.freeze({
    id,
    storeId,
    productId,
    batchName,
    window: input.window,
    maxQuota: input.maxQuota,
    reservedQty,
    estimatedShipDate: input.estimatedShipDate,
    allowDp: input.allowDp,
    dpPercentage: normalizeDpPercentage(input.allowDp, input.dpPercentage),
    status: input.status ?? "open",
  });
}

export function updatePreorderBatch(
  batch: PreorderBatch,
  patch: UpdatePreorderBatchPatch
): PreorderBatch {
  const nextAllowDp = patch.allowDp ?? batch.allowDp;
  const nextMaxQuota =
    patch.maxQuota !== undefined ? patch.maxQuota : batch.maxQuota;
  if (
    nextMaxQuota !== null &&
    (!Number.isInteger(nextMaxQuota) || nextMaxQuota <= 0)
  ) {
    throw new PreorderBatchDomainError(
      "INVALID_BATCH",
      "maxQuota must be a positive integer or null for unlimited"
    );
  }

  const nextName =
    patch.batchName !== undefined ? patch.batchName.trim() : batch.batchName;
  if (!nextName) {
    throw new PreorderBatchDomainError(
      "INVALID_BATCH",
      "batchName cannot be empty"
    );
  }

  return Object.freeze({
    ...batch,
    batchName: nextName,
    window: patch.window ?? batch.window,
    maxQuota: nextMaxQuota,
    estimatedShipDate: patch.estimatedShipDate ?? batch.estimatedShipDate,
    allowDp: nextAllowDp,
    dpPercentage: normalizeDpPercentage(
      nextAllowDp,
      patch.dpPercentage !== undefined ? patch.dpPercentage : batch.dpPercentage
    ),
    status: patch.status ?? batch.status,
  });
}

export function getRemainingQuota(batch: PreorderBatch): number | null {
  if (batch.maxQuota === null) return null;
  return Math.max(0, batch.maxQuota - batch.reservedQty);
}

export function isBatchOpenAt(
  batch: PreorderBatch,
  nowIso = new Date().toISOString()
): boolean {
  return batch.status === "open" && isWithinDateWindow(batch.window, nowIso);
}

export function reserveBatchQuota(
  batch: PreorderBatch,
  quantity: number,
  nowIso = new Date().toISOString()
): PreorderBatch {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new PreorderBatchDomainError(
      "INVALID_QUANTITY",
      "Reservation quantity must be a positive integer"
    );
  }
  if (!isBatchOpenAt(batch, nowIso)) {
    throw new PreorderBatchDomainError(
      "BATCH_CLOSED",
      "This pre-order batch is not currently open"
    );
  }
  const remaining = getRemainingQuota(batch);
  if (remaining !== null && quantity > remaining) {
    throw new PreorderBatchDomainError(
      "QUOTA_EXCEEDED",
      `Only ${remaining} slot(s) remaining in this pre-order batch`,
      remaining
    );
  }
  return Object.freeze({
    ...batch,
    reservedQty: batch.reservedQty + quantity,
  });
}

export function releaseBatchQuota(
  batch: PreorderBatch,
  quantity: number
): PreorderBatch {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new PreorderBatchDomainError(
      "INVALID_QUANTITY",
      "Release quantity must be a positive integer"
    );
  }
  return Object.freeze({
    ...batch,
    reservedQty: Math.max(0, batch.reservedQty - quantity),
  });
}

export function calculateBatchDpAmount(
  batch: PreorderBatch,
  totalAmount: Money
): Money {
  if (!batch.allowDp || batch.dpPercentage === null) {
    throw new PreorderBatchDomainError(
      "DP_NOT_ALLOWED",
      "Down payment (DP) is not enabled for this batch"
    );
  }
  if (totalAmount.amount <= 0) {
    return createMoney(0, totalAmount.currency);
  }
  const dp = Math.round((totalAmount.amount * batch.dpPercentage) / 100);
  return createMoney(dp, totalAmount.currency);
}
