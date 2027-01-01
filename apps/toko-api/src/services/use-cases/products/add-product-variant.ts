import {
  addVariant,
  createMoney,
  createProductVariant,
  createVariantOption,
  type Product,
  type ProductRepository,
  type ProductVariant,
} from "@niwa/toko/domain/products";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface AddProductVariantCommand {
  readonly storeId: string;
  readonly productId: string;
  readonly variantId: string;
  readonly sku: string;
  readonly label?: string;
  readonly isDefault?: boolean;
  readonly isActive?: boolean;
  readonly options?: readonly { key: string; value: string }[];
  readonly priceAmount: number;
  readonly costPriceAmount?: number;
  readonly stock: number;
}

export interface AddProductVariantDeps {
  readonly productRepo: ProductRepository;
}

export interface AddProductVariantResult {
  readonly product: Product;
  readonly variant: ProductVariant;
}

export async function executeAddProductVariant(
  deps: AddProductVariantDeps,
  command: AddProductVariantCommand
): Promise<AddProductVariantResult> {
  const existing = await deps.productRepo.findById(command.productId);
  if (!existing || existing.storeId !== command.storeId) {
    throw new ApplicationError(
      "PRODUCT_NOT_FOUND",
      `Product "${command.productId}" not found`
    );
  }

  const newVariant = createProductVariant({
    id: command.variantId,
    sku: command.sku,
    label: command.label,
    isDefault: command.isDefault,
    isActive: command.isActive,
    options: (command.options ?? []).map((o) =>
      createVariantOption(o.key, o.value)
    ),
    price: createMoney(command.priceAmount),
    costPrice: createMoney(command.costPriceAmount ?? 0),
    stock: command.stock,
  });

  const updated = addVariant(existing, newVariant);
  await deps.productRepo.save(updated);

  const savedVariant = updated.variants.find((v) => v.id === newVariant.id)!;
  return { product: updated, variant: savedVariant };
}
