import { ProductDomainError } from "../errors.ts";

export interface VariantOption {
  readonly key: string;
  readonly value: string;
}

export function createVariantOption(key: string, value: string): VariantOption {
  const cleanKey = key.trim().toLowerCase();
  const cleanValue = value.trim();

  if (!cleanKey || !cleanValue) {
    throw new ProductDomainError(
      "INVALID_VARIANT_OPTION",
      "Variant option key and value are required"
    );
  }

  return Object.freeze({ key: cleanKey, value: cleanValue });
}

export function isSameVariantOption(
  a: VariantOption,
  b: VariantOption
): boolean {
  return (
    a.key === b.key && a.value.toLowerCase() === b.value.toLowerCase()
  );
}

export function isSameOptionSet(
  a: readonly VariantOption[],
  b: readonly VariantOption[]
): boolean {
  if (a.length !== b.length) return false;
  return a.every((optA) => b.some((optB) => isSameVariantOption(optA, optB)));
}
