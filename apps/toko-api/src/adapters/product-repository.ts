import {
  addVariant,
  createMoney,
  createProduct,
  createProductVariant,
  createVariantOption,
  type Product,
  type ProductRepository,
  type ProductType,
} from "@niwa/toko/domain/products";
import type {
  ProductPriceRow,
  ProductRow,
  ProductVariantRow,
} from "../db/schema";
import type { ProductRepo } from "../repositories/product";
import { generateId } from "../utils/id";

export function toDomainProduct(
  row: ProductRow,
  variantRows: ProductVariantRow[],
  activePrices: ProductPriceRow[] = []
): Product {
  const priceByVariant = new Map<string, ProductPriceRow>();
  let fallbackPrice: ProductPriceRow | undefined;
  for (const p of activePrices) {
    if (p.variant_id) {
      priceByVariant.set(p.variant_id, p);
    } else if (!fallbackPrice) {
      fallbackPrice = p;
    }
  }

  let product = createProduct(row.id, row.store_id, row.name, {
    type: row.type as ProductType,
    isActive: row.is_active,
  });

  for (const v of variantRows) {
    const priceRow = priceByVariant.get(v.id) ?? fallbackPrice;
    const options = [];
    if (v.color_name) {
      options.push(createVariantOption("color", v.color_name));
    }
    if (v.size) {
      options.push(createVariantOption("size", v.size));
    }

    const variant = createProductVariant({
      id: v.id,
      sku: v.sku?.trim() || v.id,
      label: v.label,
      isDefault: v.is_default,
      isActive: v.is_active,
      options,
      price: createMoney(priceRow?.price ?? 0),
      costPrice: createMoney(priceRow?.cost_price ?? 0),
      stock: v.stock_qty,
    });

    product = addVariant(product, variant);
  }

  return product;
}

export function createDrizzleProductRepository(
  productRepo: ProductRepo
): ProductRepository {
  return {
    async findById(productId: string): Promise<Product | null> {
      const row = await productRepo.findById(productId);
      if (!row) return null;
      const variants = await productRepo.listVariantsByProduct(productId);
      const variantIds = variants.map((v) => v.id);
      const [variantPrices, legacyPrice] = await Promise.all([
        variantIds.length > 0
          ? productRepo.listActivePricesForVariants(variantIds)
          : Promise.resolve([]),
        productRepo.findActivePrice(productId),
      ]);
      const activePrices = [
        ...variantPrices,
        ...(legacyPrice ? [legacyPrice] : []),
      ];
      return toDomainProduct(row, variants, activePrices);
    },

    async save(product: Product): Promise<void> {
      const now = new Date().toISOString();
      const existingVariants = await productRepo.listVariantsByProduct(
        product.id
      );
      const nextVariantIds = new Set(product.variants.map((v) => v.id));

      // Remove deleted variants
      for (const oldVariant of existingVariants) {
        if (!nextVariantIds.has(oldVariant.id)) {
          await productRepo.deleteVariantById(oldVariant.id);
        }
      }

      // Sync default flag & rotate prices when changed
      const existingById = new Map(existingVariants.map((v) => [v.id, v]));
      for (const v of product.variants) {
        const prev = existingById.get(v.id);
        if (!prev) continue;

        if (v.isDefault && !prev.is_default) {
          await productRepo.setDefaultVariant(product.id, v.id, now);
        }

        const activePrice = await productRepo.findActivePriceForVariant(v.id);
        if (
          !activePrice ||
          activePrice.price !== v.price.amount ||
          activePrice.cost_price !== v.costPrice.amount
        ) {
          await productRepo.rotateVariantPrice(
            product.id,
            v.id,
            {
              id: generateId("price"),
              product_id: product.id,
              variant_id: v.id,
              price: v.price.amount,
              cost_price: v.costPrice.amount,
              effective_from: now,
              effective_to: null,
            },
            now
          );
        }
      }

      await productRepo.syncProductTotalStock(product.id);
    },

    async deleteById(productId: string): Promise<void> {
      await productRepo.deleteById(productId);
    },
  };
}

/**
 * Staging ProductRepository that reads live aggregates from D1 while deferring writes
 * so multi-table graph writes (tags, dimensions, audit diffs) commit via ProductRepo.
 */
export function createStagingProductRepository(
  productRepo: ProductRepo
): ProductRepository {
  const drizzleRepo = createDrizzleProductRepository(productRepo);
  return {
    findById: (productId: string) => drizzleRepo.findById(productId),
    async save() {
      // Deferred to ProductRepo graph/column writer
    },
    async deleteById() {
      // Deferred to ProductRepo writer
    },
  };
}
