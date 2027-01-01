import type { Money } from "../../shared/index.ts";
import { ProductDomainError } from "../errors.ts";
import { isSameOptionSet } from "../value-objects/variant-option.ts";
import {
  deductVariantStock,
  markVariantDefault,
  restockVariant,
  setVariantPrice,
  type ProductVariant,
} from "./product-variant.ts";

export type ProductType = "ready_stock" | "preorder";

export interface Product {
  readonly id: string;
  readonly storeId: string;
  readonly name: string;
  readonly type: ProductType;
  readonly isActive: boolean;
  readonly variants: readonly ProductVariant[];
}

export function createProduct(
  id: string,
  storeId: string,
  name: string,
  options?: { type?: ProductType; isActive?: boolean }
): Product {
  const cleanId = id.trim();
  const cleanStoreId = storeId.trim();
  const cleanName = name.trim();

  if (!cleanId) {
    throw new ProductDomainError("INVALID_PRODUCT", "Product id is required");
  }
  if (!cleanStoreId) {
    throw new ProductDomainError("INVALID_PRODUCT", "Store id is required");
  }
  if (!cleanName) {
    throw new ProductDomainError(
      "INVALID_PRODUCT",
      "Product name cannot be empty"
    );
  }

  return Object.freeze({
    id: cleanId,
    storeId: cleanStoreId,
    name: cleanName,
    type: options?.type ?? "ready_stock",
    isActive: options?.isActive ?? true,
    variants: Object.freeze([]),
  });
}

export function renameProduct(product: Product, newName: string): Product {
  return updateProduct(product, { name: newName });
}

export function updateProduct(
  product: Product,
  patch: { name?: string; isActive?: boolean }
): Product {
  const nextName =
    patch.name !== undefined ? patch.name.trim() : product.name;
  if (!nextName) {
    throw new ProductDomainError(
      "INVALID_PRODUCT",
      "Product name cannot be empty"
    );
  }
  return Object.freeze({
    ...product,
    name: nextName,
    isActive: patch.isActive ?? product.isActive,
  });
}

export function assertProductType(
  product: Product,
  expected: ProductType
): void {
  if (product.type !== expected) {
    throw new ProductDomainError(
      "PRODUCT_TYPE_MISMATCH",
      `Only ${expected} products are allowed in this checkout flow`
    );
  }
}

export function addVariant(product: Product, variant: ProductVariant): Product {
  if (product.variants.some((v) => v.id === variant.id)) {
    throw new ProductDomainError(
      "DUPLICATE_VARIANT_ID",
      `Variant id "${variant.id}" already exists on product "${product.id}"`
    );
  }

  if (product.variants.some((v) => v.sku === variant.sku)) {
    throw new ProductDomainError(
      "DUPLICATE_VARIANT_SKU",
      `SKU "${variant.sku}" already exists on product "${product.id}"`
    );
  }

  if (
    variant.options.length > 0 &&
    product.variants.some(
      (v) =>
        v.options.length > 0 && isSameOptionSet(v.options, variant.options)
    )
  ) {
    throw new ProductDomainError(
      "DUPLICATE_VARIANT_OPTIONS",
      `A variant with the same option combination already exists on product "${product.id}"`
    );
  }

  const shouldBeDefault = product.variants.length === 0 || variant.isDefault;
  const existingVariants = shouldBeDefault
    ? product.variants.map((v) => markVariantDefault(v, false))
    : product.variants;
  const normalizedVariant = markVariantDefault(variant, shouldBeDefault);

  return Object.freeze({
    ...product,
    variants: Object.freeze([...existingVariants, normalizedVariant]),
  });
}

export function removeVariant(product: Product, variantId: string): Product {
  const target = product.variants.find((v) => v.id === variantId);
  if (!target) {
    throw new ProductDomainError(
      "VARIANT_NOT_FOUND",
      `Variant "${variantId}" not found on product "${product.id}"`
    );
  }
  if (product.variants.length <= 1) {
    throw new ProductDomainError(
      "CANNOT_DELETE_LAST_VARIANT",
      "A product must have at least one variant"
    );
  }

  const remaining = product.variants.filter((v) => v.id !== variantId);
  const nextVariants = target.isDefault
    ? remaining.map((v, idx) => markVariantDefault(v, idx === 0))
    : remaining;

  return Object.freeze({
    ...product,
    variants: Object.freeze(nextVariants),
  });
}

export function setDefaultVariant(
  product: Product,
  variantId: string
): Product {
  if (!product.variants.some((v) => v.id === variantId)) {
    throw new ProductDomainError(
      "VARIANT_NOT_FOUND",
      `Variant "${variantId}" not found on product "${product.id}"`
    );
  }

  return Object.freeze({
    ...product,
    variants: Object.freeze(
      product.variants.map((v) => markVariantDefault(v, v.id === variantId))
    ),
  });
}

export function findVariant(
  product: Product,
  variantId: string
): ProductVariant | undefined {
  return product.variants.find((v) => v.id === variantId);
}

export function getDefaultVariant(
  product: Product
): ProductVariant | undefined {
  return product.variants.find((v) => v.isDefault) ?? product.variants[0];
}

function updateVariant(
  product: Product,
  variantId: string,
  updater: (variant: ProductVariant) => ProductVariant
): Product {
  if (!product.variants.some((v) => v.id === variantId)) {
    throw new ProductDomainError(
      "VARIANT_NOT_FOUND",
      `Variant "${variantId}" not found on product "${product.id}"`
    );
  }

  return Object.freeze({
    ...product,
    variants: Object.freeze(
      product.variants.map((v) => (v.id === variantId ? updater(v) : v))
    ),
  });
}

export function changeProductVariantPrice(
  product: Product,
  variantId: string,
  newPrice: Money,
  newCostPrice?: Money
): Product {
  return updateVariant(product, variantId, (v) =>
    setVariantPrice(v, newPrice, newCostPrice)
  );
}

export interface UpdateProductVariantPatch {
  sku?: string;
  label?: string;
  isDefault?: boolean;
  isActive?: boolean;
  price?: Money;
  costPrice?: Money;
  stock?: number;
}

export function updateProductVariant(
  product: Product,
  variantId: string,
  patch: UpdateProductVariantPatch
): Product {
  const existing = product.variants.find((v) => v.id === variantId);
  if (!existing) {
    throw new ProductDomainError(
      "VARIANT_NOT_FOUND",
      `Variant "${variantId}" not found on product "${product.id}"`
    );
  }

  const nextSku =
    patch.sku !== undefined ? patch.sku.trim().toUpperCase() : existing.sku;
  if (!nextSku) {
    throw new ProductDomainError("INVALID_VARIANT", "Variant sku is required");
  }
  if (
    product.variants.some((v) => v.id !== variantId && v.sku === nextSku)
  ) {
    throw new ProductDomainError(
      "DUPLICATE_VARIANT_SKU",
      `SKU "${nextSku}" already exists on product "${product.id}"`
    );
  }

  const nextStock = patch.stock ?? existing.stock;
  if (!Number.isInteger(nextStock) || nextStock < 0) {
    throw new ProductDomainError(
      "INVALID_VARIANT",
      "Variant stock must be a non-negative integer"
    );
  }

  const nextLabel =
    patch.label !== undefined
      ? patch.label.trim() || "Default"
      : existing.label;

  const promoteDefault = patch.isDefault === true;
  const nextVariants = product.variants.map((v) => {
    if (v.id !== variantId) {
      return promoteDefault ? markVariantDefault(v, false) : v;
    }
    return Object.freeze({
      ...v,
      sku: nextSku,
      label: nextLabel,
      isDefault: patch.isDefault ?? v.isDefault,
      isActive: patch.isActive ?? v.isActive,
      price: patch.price ?? v.price,
      costPrice: patch.costPrice ?? v.costPrice,
      stock: nextStock,
    });
  });

  return Object.freeze({
    ...product,
    variants: Object.freeze(nextVariants),
  });
}

export function deductProductStock(
  product: Product,
  variantId: string,
  quantity: number,
  options?: { allowOversell?: boolean }
): Product {
  return updateVariant(product, variantId, (v) =>
    deductVariantStock(v, quantity, options)
  );
}

export function restockProductVariant(
  product: Product,
  variantId: string,
  quantity: number
): Product {
  return updateVariant(product, variantId, (v) => restockVariant(v, quantity));
}

export function getTotalStock(product: Product): number {
  return product.variants.reduce((sum, v) => sum + v.stock, 0);
}
