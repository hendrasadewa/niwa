import {
  createMoney,
  updateProductVariant,
  type Product,
  type ProductRepository,
  type ProductVariant,
} from "@niwa/toko/domain/products";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface UpdateProductVariantCommand {
  readonly storeId: string;
  readonly productId: string;
  readonly variantId: string;
  readonly sku?: string;
  readonly label?: string;
  readonly isDefault?: boolean;
  readonly isActive?: boolean;
  readonly priceAmount?: number;
  readonly costPriceAmount?: number;
  readonly stock?: number;
}

export interface UpdateProductVariantDeps {
  readonly productRepo: ProductRepository;
}

export interface UpdateProductVariantResult {
  readonly product: Product;
  readonly variant: ProductVariant;
}

export async function executeUpdateProductVariant(
  deps: UpdateProductVariantDeps,
  command: UpdateProductVariantCommand
): Promise<UpdateProductVariantResult> {
  const existing = await deps.productRepo.findById(command.productId);
  if (!existing || existing.storeId !== command.storeId) {
    throw new ApplicationError(
      "PRODUCT_NOT_FOUND",
      `Product "${command.productId}" not found`
    );
  }

  const updated = updateProductVariant(existing, command.variantId, {
    sku: command.sku,
    label: command.label,
    isDefault: command.isDefault,
    isActive: command.isActive,
    price:
      command.priceAmount !== undefined
        ? createMoney(command.priceAmount)
        : undefined,
    costPrice:
      command.costPriceAmount !== undefined
        ? createMoney(command.costPriceAmount)
        : undefined,
    stock: command.stock,
  });

  await deps.productRepo.save(updated);

  const savedVariant = updated.variants.find(
    (v) => v.id === command.variantId
  )!;
  return { product: updated, variant: savedVariant };
}
