import {
  addItemToCart,
  createCart,
  getCartSubtotal,
  getCartTotalItems,
  type Cart,
  type CartRepository,
} from "@niwa/toko/domain/cart";
import { findVariant, type ProductRepository } from "@niwa/toko/domain/products";
import type { Money } from "@niwa/toko/domain/shared";
import { ApplicationError } from "../../../errors/application-error.ts";

/**
 * External Command coming from an API route / controller / UI.
 * Notice how minimal it is compared to the domain's AddToCartInput:
 * the caller only sends IDs and quantity — never trusting client-sent prices or stock!
 */
export interface AddToCartCommand {
  readonly cartId: string;
  readonly productId: string;
  readonly variantId: string;
  readonly quantity: number;
}

export interface AddToCartResult {
  readonly cart: Cart;
  readonly totalItems: number;
  readonly subtotal: Money;
}

export interface AddToCartDeps {
  readonly productRepo: ProductRepository;
  readonly cartRepo: CartRepository;
}

/**
 * Application Use Case: coordinates the Product and Cart aggregates
 * without either domain module importing the other.
 */
export async function executeAddToCart(
  deps: AddToCartDeps,
  command: AddToCartCommand
): Promise<AddToCartResult> {
  // 1. Load the Product aggregate and locate the requested variant
  const product = await deps.productRepo.findById(command.productId);
  if (!product) {
    throw new ApplicationError(
      "PRODUCT_NOT_FOUND",
      `Product "${command.productId}" not found`
    );
  }

  const variant = findVariant(product, command.variantId);
  if (!variant) {
    throw new ApplicationError(
      "VARIANT_NOT_FOUND",
      `Variant "${command.variantId}" not found on product "${product.id}"`
    );
  }

  // 2. Load existing Cart (or initialize one for this store on first item)
  const existingCart = await deps.cartRepo.findById(command.cartId);
  const cart = existingCart ?? createCart(command.cartId, product.storeId);

  // 3. Delegate business rules (store match, duplicate merge, stock limit) to Cart domain
  const updatedCart = addItemToCart(cart, {
    storeId: product.storeId,
    productId: product.id,
    variantId: variant.id,
    sku: variant.sku,
    productName: product.name,
    unitPrice: variant.price,
    availableStock: variant.stock,
    quantity: command.quantity,
  });

  // 4. Persist the updated Cart aggregate
  await deps.cartRepo.save(updatedCart);

  return {
    cart: updatedCart,
    totalItems: getCartTotalItems(updatedCart),
    subtotal: getCartSubtotal(updatedCart),
  };
}
