import type { Product, ProductRepository } from "@niwa/toko/domain/products";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface DeleteProductCommand {
  readonly storeId: string;
  readonly productId: string;
}

export interface DeleteProductDeps {
  readonly productRepo: ProductRepository;
}

export async function executeDeleteProduct(
  deps: DeleteProductDeps,
  command: DeleteProductCommand
): Promise<Product> {
  const existing = await deps.productRepo.findById(command.productId);
  if (!existing || existing.storeId !== command.storeId) {
    throw new ApplicationError(
      "PRODUCT_NOT_FOUND",
      `Product "${command.productId}" not found`
    );
  }

  await deps.productRepo.deleteById(existing.id);
  return existing;
}
