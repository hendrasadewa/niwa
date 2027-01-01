import type { Money } from "../../shared/index.ts";

export type PaymentStage = "full" | "dp" | "settlement";
export type PaymentStatus = "pending_verification" | "verified" | "rejected";

export interface OrderPayment {
  readonly id: string;
  readonly stage: PaymentStage;
  readonly amount: Money;
  readonly proofUrl: string | null;
  readonly status: PaymentStatus;
  readonly verifiedBy: string | null;
  readonly verifiedAt: string | null;
  readonly rejectionReason: string | null;
  readonly createdAt: string;
}

export function createOrderPayment(input: {
  id: string;
  stage: PaymentStage;
  amount: Money;
  proofUrl?: string | null;
  status?: PaymentStatus;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  rejectionReason?: string | null;
  createdAt: string;
}): OrderPayment {
  return Object.freeze({
    id: input.id,
    stage: input.stage,
    amount: input.amount,
    proofUrl: input.proofUrl ?? null,
    status: input.status ?? "pending_verification",
    verifiedBy: input.verifiedBy ?? null,
    verifiedAt: input.verifiedAt ?? null,
    rejectionReason: input.rejectionReason ?? null,
    createdAt: input.createdAt,
  });
}
