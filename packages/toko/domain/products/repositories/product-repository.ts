import type { Product } from "../entities/product.ts";

/**
 * Repository Port (interface) owned by the Product domain.
 * Infrastructure (e.g., Drizzle/D1 in apps/toko-api, or in-memory in tests)
 * implements this contract without the domain ever knowing about SQL.
 */
export interface ProductRepository {
  findById(productId: string): Promise<Product | null>;
  save(product: Product): Promise<void>;
  deleteById(productId: string): Promise<void>;
}
