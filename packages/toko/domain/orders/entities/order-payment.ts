import type { Money } from "../../shared/index.ts";

export type PaymentStage = "full" | "dp" | "settlement";
export type PaymentStatus = "pending_verification" | "verified" | "rejected";
export type PaymentMethod =
  | "cash"
  | "qris"
  | "bank_transfer"
  | "card"
  | "other";

export interface OrderPayment {
  readonly id: string;
  readonly stage: PaymentStage;
  readonly method: PaymentMethod;
  readonly amount: Money;
  readonly amountTendered: Money | null;
  readonly changeAmount: Money | null;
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
  method?: PaymentMethod;
  amount: Money;
  amountTendered?: Money | null;
  changeAmount?: Money | null;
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
    method: input.method ?? "bank_transfer",
    amount: input.amount,
    amountTendered: input.amountTendered ?? null,
    changeAmount: input.changeAmount ?? null,
    proofUrl: input.proofUrl ?? null,
    status: input.status ?? "pending_verification",
    verifiedBy: input.verifiedBy ?? null,
    verifiedAt: input.verifiedAt ?? null,
    rejectionReason: input.rejectionReason ?? null,
    createdAt: input.createdAt,
  });
}
