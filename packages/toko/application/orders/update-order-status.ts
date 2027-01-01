import {
  transitionOrderStatus,
  type Order,
  type OrderRepository,
  type OrderStatus,
} from "../../domain/orders/index.ts";
import { ApplicationError } from "../errors.ts";

export interface UpdateOrderStatusCommand {
  readonly storeId: string;
  readonly orderId: string;
  readonly nextStatus: OrderStatus;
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

  const result = transitionOrderStatus(existing, command.nextStatus);
  await deps.orderRepo.save(result.order);
  return result;
}
