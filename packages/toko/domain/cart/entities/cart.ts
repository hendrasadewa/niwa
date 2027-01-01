import { addMoney, createMoney, type Money } from "../../shared/index.ts";
import { CartDomainError } from "../errors.ts";
import {
  createCartItem,
  getCartItemSubtotal,
  isSameCartItemTarget,
  updateCartItemQuantity,
  type CartItem,
} from "./cart-item.ts";

export interface Cart {
  readonly id: string;
  readonly storeId: string;
  readonly items: readonly CartItem[];
}

/**
 * Input passed when adding a product variant to the cart.
 * Notice: Cart does NOT import Product directly — the caller (Application layer)
 * loads the Product, finds the chosen ProductVariant, and passes its snapshot + stock here.
 */
export interface AddToCartInput {
  storeId: string;
  productId: string;
  variantId: string;
  sku: string;
  productName: string;
  unitPrice: Money;
  availableStock: number;
  quantity: number;
}

export function createCart(id: string, storeId: string): Cart {
  const cleanId = id.trim();
  const cleanStoreId = storeId.trim();

  if (!cleanId) {
    throw new CartDomainError("INVALID_CART", "Cart id is required");
  }
  if (!cleanStoreId) {
    throw new CartDomainError("INVALID_CART", "Store id is required");
  }

  return Object.freeze({
    id: cleanId,
    storeId: cleanStoreId,
    items: Object.freeze([]),
  });
}

export function addItemToCart(cart: Cart, input: AddToCartInput): Cart {
  if (input.storeId !== cart.storeId) {
    throw new CartDomainError(
      "STORE_MISMATCH",
      `Cannot add product from store "${input.storeId}" into cart for store "${cart.storeId}"`
    );
  }

  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new CartDomainError(
      "INVALID_QUANTITY",
      "Quantity to add must be a positive integer"
    );
  }

  const existing = cart.items.find((item) =>
    isSameCartItemTarget(item, input.productId, input.variantId)
  );

  const nextQuantity = (existing?.quantity ?? 0) + input.quantity;
  if (nextQuantity > input.availableStock) {
    throw new CartDomainError(
      "INSUFFICIENT_STOCK",
      `Cannot hold ${nextQuantity} of SKU ${input.sku}; only ${input.availableStock} available`
    );
  }

  if (existing) {
    return Object.freeze({
      ...cart,
      items: Object.freeze(
        cart.items.map((item) =>
          isSameCartItemTarget(item, input.productId, input.variantId)
            ? Object.freeze({
                ...updateCartItemQuantity(item, nextQuantity),
                unitPrice: input.unitPrice, // refresh price snapshot
              })
            : item
        )
      ),
    });
  }

  const newItem = createCartItem({
    productId: input.productId,
    variantId: input.variantId,
    sku: input.sku,
    productName: input.productName,
    unitPrice: input.unitPrice,
    quantity: input.quantity,
  });

  return Object.freeze({
    ...cart,
    items: Object.freeze([...cart.items, newItem]),
  });
}

export function changeCartItemQuantity(
  cart: Cart,
  productId: string,
  variantId: string,
  quantity: number,
  availableStock: number
): Cart {
  const existing = cart.items.find((item) =>
    isSameCartItemTarget(item, productId, variantId)
  );
  if (!existing) {
    throw new CartDomainError(
      "ITEM_NOT_FOUND",
      `Item (${productId} / ${variantId}) not found in cart`
    );
  }

  if (quantity === 0) {
    return removeItemFromCart(cart, productId, variantId);
  }

  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new CartDomainError(
      "INVALID_QUANTITY",
      "Quantity must be a non-negative integer"
    );
  }

  if (quantity > availableStock) {
    throw new CartDomainError(
      "INSUFFICIENT_STOCK",
      `Cannot set quantity to ${quantity} for SKU ${existing.sku}; only ${availableStock} available`
    );
  }

  return Object.freeze({
    ...cart,
    items: Object.freeze(
      cart.items.map((item) =>
        isSameCartItemTarget(item, productId, variantId)
          ? updateCartItemQuantity(item, quantity)
          : item
      )
    ),
  });
}

export function removeItemFromCart(
  cart: Cart,
  productId: string,
  variantId: string
): Cart {
  const exists = cart.items.some((item) =>
    isSameCartItemTarget(item, productId, variantId)
  );
  if (!exists) {
    throw new CartDomainError(
      "ITEM_NOT_FOUND",
      `Item (${productId} / ${variantId}) not found in cart`
    );
  }

  return Object.freeze({
    ...cart,
    items: Object.freeze(
      cart.items.filter(
        (item) => !isSameCartItemTarget(item, productId, variantId)
      )
    ),
  });
}

export function clearCart(cart: Cart): Cart {
  return Object.freeze({ ...cart, items: Object.freeze([]) });
}

export function getCartTotalItems(cart: Cart): number {
  return cart.items.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartSubtotal(cart: Cart): Money {
  return cart.items.reduce(
    (total, item) => addMoney(total, getCartItemSubtotal(item)),
    createMoney(0)
  );
}
