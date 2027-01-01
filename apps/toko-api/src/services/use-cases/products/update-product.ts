import {
  updateProduct,
  type Product,
  type ProductRepository,
} from "@niwa/toko/domain/products";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface UpdateProductCommand {
  readonly storeId: string;
  readonly productId: string;
  readonly name?: string;
  readonly isActive?: boolean;
}

export interface UpdateProductDeps {
  readonly productRepo: ProductRepository;
}

export async function executeUpdateProduct(
  deps: UpdateProductDeps,
  command: UpdateProductCommand
): Promise<Product> {
  const existing = await deps.productRepo.findById(command.productId);
  if (!existing || existing.storeId !== command.storeId) {
    throw new ApplicationError(
      "PRODUCT_NOT_FOUND",
      `Product "${command.productId}" not found`
    );
  }

  const updated = updateProduct(existing, {
    name: command.name,
    isActive: command.isActive,
  });

  await deps.productRepo.save(updated);
  return updated;
}
