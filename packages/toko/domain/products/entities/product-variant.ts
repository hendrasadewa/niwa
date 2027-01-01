import { createMoney, type Money } from "../../shared/index.ts";
import { ProductDomainError } from "../errors.ts";
import type { VariantOption } from "../value-objects/variant-option.ts";

export interface ProductVariant {
  readonly id: string;
  readonly sku: string;
  readonly label: string;
  readonly isDefault: boolean;
  readonly isActive: boolean;
  readonly options: readonly VariantOption[];
  readonly price: Money;
  readonly costPrice: Money;
  readonly stock: number;
}

export interface CreateProductVariantInput {
  id: string;
  sku: string;
  label?: string;
  isDefault?: boolean;
  isActive?: boolean;
  options: readonly VariantOption[];
  price: Money;
  costPrice?: Money;
  stock: number;
}

export function createProductVariant(
  input: CreateProductVariantInput
): ProductVariant {
  const cleanId = input.id.trim();
  const cleanSku = input.sku.trim().toUpperCase();
  const cleanLabel = (input.label ?? "Default").trim() || "Default";

  if (!cleanId) {
    throw new ProductDomainError("INVALID_VARIANT", "Variant id is required");
  }
  if (!cleanSku) {
    throw new ProductDomainError("INVALID_VARIANT", "Variant sku is required");
  }
  if (!Number.isInteger(input.stock) || input.stock < 0) {
    throw new ProductDomainError(
      "INVALID_VARIANT",
      "Variant stock must be a non-negative integer"
    );
  }

  const seenKeys = new Set<string>();
  for (const option of input.options) {
    if (seenKeys.has(option.key)) {
      throw new ProductDomainError(
        "INVALID_VARIANT_OPTION",
        `Duplicate option key "${option.key}" within the same variant`
      );
    }
    seenKeys.add(option.key);
  }

  return Object.freeze({
    id: cleanId,
    sku: cleanSku,
    label: cleanLabel,
    isDefault: input.isDefault ?? false,
    isActive: input.isActive ?? true,
    options: Object.freeze([...input.options]),
    price: input.price,
    costPrice: input.costPrice ?? createMoney(0, input.price.currency),
    stock: input.stock,
  });
}

export function setVariantPrice(
  variant: ProductVariant,
  newPrice: Money,
  newCostPrice?: Money
): ProductVariant {
  return Object.freeze({
    ...variant,
    price: newPrice,
    costPrice: newCostPrice ?? variant.costPrice,
  });
}

export function markVariantDefault(
  variant: ProductVariant,
  isDefault: boolean
): ProductVariant {
  return Object.freeze({ ...variant, isDefault });
}

export function deductVariantStock(
  variant: ProductVariant,
  quantity: number,
  options?: { allowOversell?: boolean }
): ProductVariant {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new ProductDomainError(
      "INVALID_QUANTITY",
      "Quantity to deduct must be a positive integer"
    );
  }
  if (!options?.allowOversell && variant.stock < quantity) {
    throw new ProductDomainError(
      "INSUFFICIENT_STOCK",
      `Insufficient stock for SKU ${variant.sku}: requested ${quantity}, available ${variant.stock}`
    );
  }
  return Object.freeze({
    ...variant,
    stock: Math.max(0, variant.stock - quantity),
  });
}

export function restockVariant(
  variant: ProductVariant,
  quantity: number
): ProductVariant {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new ProductDomainError(
      "INVALID_QUANTITY",
      "Restock quantity must be a positive integer"
    );
  }
  return Object.freeze({ ...variant, stock: variant.stock + quantity });
}
