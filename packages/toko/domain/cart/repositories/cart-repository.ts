import type { Cart } from "../entities/cart.ts";

/**
 * Repository Port (interface) owned by the Cart domain.
 */
export interface CartRepository {
  findById(cartId: string): Promise<Cart | null>;
  save(cart: Cart): Promise<void>;
}
