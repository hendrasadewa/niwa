import {
  verifyOrderPayment,
  type Order,
  type OrderRepository,
  type OrderStatus,
} from "@niwa/toko/domain/orders";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface VerifyPaymentCommand {
  readonly storeId: string;
  readonly orderId: string;
  readonly paymentId: string;
  readonly decision: "verified" | "rejected";
  readonly verifiedBy: string;
  readonly verifiedAt?: string;
  readonly rejectionReason?: string | null;
}

export interface VerifyPaymentDeps {
  readonly orderRepo: OrderRepository;
}

export interface VerifyPaymentResult {
  readonly order: Order;
  readonly nextStatusChanged: boolean;
  readonly nextOrderStatus: OrderStatus | null;
}

export async function executeVerifyPayment(
  deps: VerifyPaymentDeps,
  command: VerifyPaymentCommand
): Promise<VerifyPaymentResult> {
  const existing = await deps.orderRepo.findById(command.orderId);
  if (!existing || existing.storeId !== command.storeId) {
    throw new ApplicationError(
      "ORDER_NOT_FOUND",
      `Order "${command.orderId}" not found`
    );
  }

  const result = verifyOrderPayment(existing, {
    paymentId: command.paymentId,
    decision: command.decision,
    verifiedBy: command.verifiedBy,
    verifiedAt: command.verifiedAt,
    rejectionReason: command.rejectionReason,
  });

  await deps.orderRepo.save(result.order);
  return result;
}
