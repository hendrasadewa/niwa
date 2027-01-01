import {
  submitPaymentProof,
  type Order,
  type OrderPayment,
  type OrderRepository,
  type PaymentStage,
} from "../../domain/orders/index.ts";
import { createMoney } from "../../domain/shared/index.ts";
import { ApplicationError } from "../errors.ts";

export interface SubmitPaymentProofCommand {
  readonly storeId: string;
  readonly orderId: string;
  readonly paymentId: string;
  readonly stage: PaymentStage;
  readonly amount?: number;
  readonly proofUrl: string;
  readonly createdAt?: string;
}

export interface SubmitPaymentProofDeps {
  readonly orderRepo: OrderRepository;
}

export interface SubmitPaymentProofResult {
  readonly order: Order;
  readonly payment: OrderPayment;
}

export async function executeSubmitPaymentProof(
  deps: SubmitPaymentProofDeps,
  command: SubmitPaymentProofCommand
): Promise<SubmitPaymentProofResult> {
  const existing = await deps.orderRepo.findById(command.orderId);
  if (!existing || existing.storeId !== command.storeId) {
    throw new ApplicationError(
      "ORDER_NOT_FOUND",
      `Order "${command.orderId}" not found`
    );
  }

  const result = submitPaymentProof(existing, {
    paymentId: command.paymentId,
    stage: command.stage,
    amount:
      command.amount !== undefined ? createMoney(command.amount) : undefined,
    proofUrl: command.proofUrl,
    createdAt: command.createdAt,
  });

  await deps.orderRepo.save(result.order);
  return result;
}
