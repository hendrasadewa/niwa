import type { Money } from "../../shared/index.ts";

export interface PriceEntry {
  readonly sellingPrice: Money;
  readonly costPrice: Money;
}

export function createPriceEntry(
  sellingPrice: Money,
  costPrice: Money
): PriceEntry {
  return Object.freeze({ sellingPrice, costPrice });
}

export function getGrossMargin(entry: PriceEntry): number {
  return entry.sellingPrice.amount - entry.costPrice.amount;
}
