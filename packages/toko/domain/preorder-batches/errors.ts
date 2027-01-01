export type PreorderBatchDomainErrorCode =
  | "INVALID_BATCH"
  | "BATCH_CLOSED"
  | "QUOTA_EXCEEDED"
  | "DP_NOT_ALLOWED"
  | "INVALID_QUANTITY";

export class PreorderBatchDomainError extends Error {
  readonly code: PreorderBatchDomainErrorCode;
  readonly remainingQuota?: number;

  constructor(
    code: PreorderBatchDomainErrorCode,
    message: string,
    remainingQuota?: number
  ) {
    super(message);
    this.name = "PreorderBatchDomainError";
    this.code = code;
    this.remainingQuota = remainingQuota;
  }
}
