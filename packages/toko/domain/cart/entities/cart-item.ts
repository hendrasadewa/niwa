import { multiplyMoney, type Money } from "../../shared/index.ts";
import { CartDomainError } from "../errors.ts";

/**
 * Child Entity inside the Cart Aggregate.
 * References Product & ProductVariant strictly by ID (never the full Product object),
 * plus a lightweight snapshot of display/pricing info for cart calculations.
 */
export interface CartItem {
  readonly productId: string;
  readonly variantId: string;
  readonly sku: string;
  readonly productName: string;
  readonly unitPrice: Money;
  readonly quantity: number;
}

export interface CreateCartItemInput {
  productId: string;
  variantId: string;
  sku: string;
  productName: string;
  unitPrice: Money;
  quantity: number;
}

export function createCartItem(input: CreateCartItemInput): CartItem {
  const productId = input.productId.trim();
  const variantId = input.variantId.trim();
  const sku = input.sku.trim().toUpperCase();
  const productName = input.productName.trim();

  if (!productId || !variantId) {
    throw new CartDomainError(
      "INVALID_CART_ITEM",
      "Cart item requires both productId and variantId"
    );
  }
  if (!sku || !productName) {
    throw new CartDomainError(
      "INVALID_CART_ITEM",
      "Cart item requires sku and productName"
    );
  }
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new CartDomainError(
      "INVALID_QUANTITY",
      "Cart item quantity must be a positive integer"
    );
  }

  return Object.freeze({
    productId,
    variantId,
    sku,
    productName,
    unitPrice: input.unitPrice,
    quantity: input.quantity,
  });
}

export function isSameCartItemTarget(
  item: CartItem,
  productId: string,
  variantId: string
): boolean {
  return item.productId === productId && item.variantId === variantId;
}

export function updateCartItemQuantity(
  item: CartItem,
  quantity: number
): CartItem {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new CartDomainError(
      "INVALID_QUANTITY",
      "Cart item quantity must be a positive integer"
    );
  }
  return Object.freeze({ ...item, quantity });
}

export function getCartItemSubtotal(item: CartItem): Money {
  return multiplyMoney(item.unitPrice, item.quantity);
}
