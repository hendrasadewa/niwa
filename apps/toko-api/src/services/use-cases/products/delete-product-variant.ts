import {
  getDefaultVariant,
  removeVariant,
  type Product,
  type ProductRepository,
  type ProductVariant,
} from "@niwa/toko/domain/products";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface DeleteProductVariantCommand {
  readonly storeId: string;
  readonly productId: string;
  readonly variantId: string;
}

export interface DeleteProductVariantDeps {
  readonly productRepo: ProductRepository;
}

export interface DeleteProductVariantResult {
  readonly product: Product;
  readonly deletedVariant: ProductVariant;
  readonly promotedDefaultVariant: ProductVariant | null;
}

export async function executeDeleteProductVariant(
  deps: DeleteProductVariantDeps,
  command: DeleteProductVariantCommand
): Promise<DeleteProductVariantResult> {
  const existing = await deps.productRepo.findById(command.productId);
  if (!existing || existing.storeId !== command.storeId) {
    throw new ApplicationError(
      "PRODUCT_NOT_FOUND",
      `Product "${command.productId}" not found`
    );
  }

  const target = existing.variants.find((v) => v.id === command.variantId);
  const updated = removeVariant(existing, command.variantId);

  await deps.productRepo.save(updated);

  return {
    product: updated,
    deletedVariant: target!,
    promotedDefaultVariant: target?.isDefault
      ? (getDefaultVariant(updated) ?? null)
      : null,
  };
}
