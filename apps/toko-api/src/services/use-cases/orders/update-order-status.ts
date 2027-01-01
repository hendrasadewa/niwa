import {
  transitionOrderStatus,
  type Order,
  type OrderRepository,
  type OrderStatus,
} from "@niwa/toko/domain/orders";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface UpdateOrderStatusCommand {
  readonly storeId: string;
  readonly orderId: string;
  readonly nextStatus: OrderStatus;
  readonly trackingNumber?: string | null;
  readonly courier?: string | null;
}

export interface UpdateOrderStatusDeps {
  readonly orderRepo: OrderRepository;
}

export interface UpdateOrderStatusResult {
  readonly order: Order;
  readonly shouldRestoreInventory: boolean;
}

export async function executeUpdateOrderStatus(
  deps: UpdateOrderStatusDeps,
  command: UpdateOrderStatusCommand
): Promise<UpdateOrderStatusResult> {
  const existing = await deps.orderRepo.findById(command.orderId);
  if (!existing || existing.storeId !== command.storeId) {
    throw new ApplicationError(
      "ORDER_NOT_FOUND",
      `Order "${command.orderId}" not found`
    );
  }

  const result = transitionOrderStatus(existing, command.nextStatus, {
    trackingNumber: command.trackingNumber,
    courier: command.courier,
  });
  await deps.orderRepo.save(result.order);
  return result;
}
