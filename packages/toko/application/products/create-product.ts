import {
  addVariant,
  createMoney,
  createProduct,
  createProductVariant,
  createVariantOption,
  type Product,
  type ProductRepository,
  type ProductType,
} from "../../domain/products/index.ts";

export interface CreateProductVariantCommandInput {
  readonly id: string;
  readonly sku: string;
  readonly label?: string;
  readonly isDefault?: boolean;
  readonly isActive?: boolean;
  readonly options?: readonly { key: string; value: string }[];
  readonly priceAmount: number;
  readonly costPriceAmount?: number;
  readonly stock: number;
}

export interface CreateProductCommand {
  readonly id: string;
  readonly storeId: string;
  readonly name: string;
  readonly type?: ProductType;
  readonly isActive?: boolean;
  readonly variants: readonly CreateProductVariantCommandInput[];
}

export interface CreateProductDeps {
  readonly productRepo: ProductRepository;
}

export async function executeCreateProduct(
  deps: CreateProductDeps,
  command: CreateProductCommand
): Promise<Product> {
  let product = createProduct(command.id, command.storeId, command.name, {
    type: command.type,
    isActive: command.isActive,
  });

  for (const v of command.variants) {
    const variant = createProductVariant({
      id: v.id,
      sku: v.sku,
      label: v.label,
      isDefault: v.isDefault,
      isActive: v.isActive,
      options: (v.options ?? []).map((o) =>
        createVariantOption(o.key, o.value)
      ),
      price: createMoney(v.priceAmount),
      costPrice: createMoney(v.costPriceAmount ?? 0),
      stock: v.stock,
    });
    product = addVariant(product, variant);
  }

  await deps.productRepo.save(product);
  return product;
}
