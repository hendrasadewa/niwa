import {
  changeProductVariantPrice,
  createMoney,
  findVariant,
  type Product,
  type ProductRepository,
  type ProductVariant,
} from "@niwa/toko/domain/products";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface RotateVariantPriceCommand {
  readonly storeId: string;
  readonly productId: string;
  readonly variantId: string;
  readonly priceAmount: number;
  readonly costPriceAmount: number;
}

export interface RotateVariantPriceDeps {
  readonly productRepo: ProductRepository;
}

export interface RotateVariantPriceResult {
  readonly product: Product;
  readonly previousVariant: ProductVariant;
  readonly updatedVariant: ProductVariant;
}

export async function executeRotateVariantPrice(
  deps: RotateVariantPriceDeps,
  command: RotateVariantPriceCommand
): Promise<RotateVariantPriceResult> {
  const existing = await deps.productRepo.findById(command.productId);
  if (!existing || existing.storeId !== command.storeId) {
    throw new ApplicationError(
      "PRODUCT_NOT_FOUND",
      `Product "${command.productId}" not found`
    );
  }

  const previousVariant = findVariant(existing, command.variantId);
  const updated = changeProductVariantPrice(
    existing,
    command.variantId,
    createMoney(command.priceAmount),
    createMoney(command.costPriceAmount)
  );

  await deps.productRepo.save(updated);

  const updatedVariant = findVariant(updated, command.variantId)!;
  return {
    product: updated,
    previousVariant: previousVariant!,
    updatedVariant,
  };
}
