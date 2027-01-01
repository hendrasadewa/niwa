import { multiplyMoney, type Money } from "../../shared/index.ts";
import { OrderDomainError } from "../errors.ts";

export interface OrderItem {
  readonly id: string;
  readonly productId: string;
  readonly variantId: string | null;
  readonly productNameSnapshot: string;
  readonly variantLabelSnapshot: string | null;
  readonly unitPriceSnapshot: Money;
  readonly costPriceSnapshot: Money;
  readonly quantity: number;
  readonly lineTotal: Money;
}

export interface CreateOrderItemInput {
  id: string;
  productId: string;
  variantId?: string | null;
  productNameSnapshot: string;
  variantLabelSnapshot?: string | null;
  unitPriceSnapshot: Money;
  costPriceSnapshot: Money;
  quantity: number;
}

export function createOrderItem(input: CreateOrderItemInput): OrderItem {
  if (!input.id.trim() || !input.productId.trim()) {
    throw new OrderDomainError(
      "INVALID_ORDER_ITEM",
      "Order item requires id and productId"
    );
  }
  if (!input.productNameSnapshot.trim()) {
    throw new OrderDomainError(
      "INVALID_ORDER_ITEM",
      "Order item requires productNameSnapshot"
    );
  }
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new OrderDomainError(
      "INVALID_ORDER_ITEM",
      "Order item quantity must be a positive integer"
    );
  }

  return Object.freeze({
    id: input.id.trim(),
    productId: input.productId.trim(),
    variantId: input.variantId ?? null,
    productNameSnapshot: input.productNameSnapshot.trim(),
    variantLabelSnapshot: input.variantLabelSnapshot ?? null,
    unitPriceSnapshot: input.unitPriceSnapshot,
    costPriceSnapshot: input.costPriceSnapshot,
    quantity: input.quantity,
    lineTotal: multiplyMoney(input.unitPriceSnapshot, input.quantity),
  });
}
