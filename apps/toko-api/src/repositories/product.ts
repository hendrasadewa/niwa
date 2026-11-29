import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNull,
  like,
  or,
  sql,
} from "drizzle-orm";
import type { Database } from "../db";
import {
  productPrices,
  products,
  productTags,
  productVariants,
  type ProductPriceRow,
  type ProductRow,
  type ProductTagRow,
  type ProductVariantRow,
} from "../db/schema";

export function createProductRepo(db: Database) {
  return {
    async listByStore(
      storeId: string,
      opts?: {
        activeOnly?: boolean;
        type?: string;
        productTypeId?: string;
        tag?: string;
        q?: string;
      }
    ): Promise<ProductRow[]> {
      const conditions = [eq(products.store_id, storeId)];
      if (opts?.activeOnly) {
        conditions.push(eq(products.is_active, true));
      }
      if (opts?.type) {
        conditions.push(eq(products.type, opts.type));
      }
      if (opts?.productTypeId) {
        conditions.push(eq(products.product_type_id, opts.productTypeId));
      }
      if (opts?.q && opts.q.trim().length > 0) {
        const pattern = `%${opts.q.trim()}%`;
        conditions.push(
          or(
            like(products.name, pattern),
            like(products.product_code, pattern),
            like(products.slug, pattern)
          )!
        );
      }

      if (opts?.tag && opts.tag.trim().length > 0) {
        const normalizedTag = opts.tag.trim().toLowerCase();
        const taggedRows = await db
          .select({ product_id: productTags.product_id })
          .from(productTags)
          .where(
            and(
              eq(productTags.store_id, storeId),
              eq(productTags.tag, normalizedTag)
            )
          );
        const taggedIds = taggedRows.map((r) => r.product_id);
        if (taggedIds.length === 0) return [];
        conditions.push(inArray(products.id, taggedIds));
      }

      return db
        .select()
        .from(products)
        .where(and(...conditions))
        .orderBy(desc(products.created_at));
    },

    async findById(id: string): Promise<ProductRow | null> {
      const [row] = await db
        .select()
        .from(products)
        .where(eq(products.id, id))
        .limit(1);
      return row ?? null;
    },

    async findByIds(ids: string[]): Promise<ProductRow[]> {
      if (ids.length === 0) return [];
      return db.select().from(products).where(inArray(products.id, ids));
    },

    async findByStoreAndSlug(
      storeId: string,
      slug: string
    ): Promise<ProductRow | null> {
      const [row] = await db
        .select()
        .from(products)
        .where(and(eq(products.store_id, storeId), eq(products.slug, slug)))
        .limit(1);
      return row ?? null;
    },

    async findByStoreAndCode(
      storeId: string,
      code: string
    ): Promise<ProductRow | null> {
      const [row] = await db
        .select()
        .from(products)
        .where(
          and(eq(products.store_id, storeId), eq(products.product_code, code))
        )
        .limit(1);
      return row ?? null;
    },

    async countByStore(storeId: string): Promise<number> {
      const [row] = await db
        .select({ count: sql<number>`count(*)` })
        .from(products)
        .where(eq(products.store_id, storeId));
      return Number(row?.count ?? 0);
    },

    // --- Variants ---
    async listVariantsByProduct(productId: string): Promise<ProductVariantRow[]> {
      return db
        .select()
        .from(productVariants)
        .where(eq(productVariants.product_id, productId))
        .orderBy(
          desc(productVariants.is_default),
          asc(productVariants.sort_order),
          asc(productVariants.created_at)
        );
    },

    async listVariantsByProductIds(
      productIds: string[]
    ): Promise<ProductVariantRow[]> {
      if (productIds.length === 0) return [];
      return db
        .select()
        .from(productVariants)
        .where(inArray(productVariants.product_id, productIds))
        .orderBy(
          desc(productVariants.is_default),
          asc(productVariants.sort_order),
          asc(productVariants.created_at)
        );
    },

    async findVariantById(id: string): Promise<ProductVariantRow | null> {
      const [row] = await db
        .select()
        .from(productVariants)
        .where(eq(productVariants.id, id))
        .limit(1);
      return row ?? null;
    },

    async findVariantByStoreAndSku(
      storeId: string,
      sku: string
    ): Promise<ProductVariantRow | null> {
      const [row] = await db
        .select()
        .from(productVariants)
        .where(
          and(
            eq(productVariants.store_id, storeId),
            eq(productVariants.sku, sku)
          )
        )
        .limit(1);
      return row ?? null;
    },

    async createVariantWithPrice(
      variantData: typeof productVariants.$inferInsert,
      priceData: typeof productPrices.$inferInsert
    ): Promise<{ variant: ProductVariantRow; price: ProductPriceRow }> {
      await db.batch([
        db.insert(productVariants).values(variantData),
        db.insert(productPrices).values(priceData),
      ]);
      const [variant] = await db
        .select()
        .from(productVariants)
        .where(eq(productVariants.id, variantData.id))
        .limit(1);
      const [price] = await db
        .select()
        .from(productPrices)
        .where(eq(productPrices.id, priceData.id))
        .limit(1);
      return { variant: variant!, price: price! };
    },

    async updateVariant(
      id: string,
      data: Partial<typeof productVariants.$inferInsert>
    ): Promise<ProductVariantRow | null> {
      const [row] = await db
        .update(productVariants)
        .set(data)
        .where(eq(productVariants.id, id))
        .returning();
      return row ?? null;
    },

    async setDefaultVariant(
      productId: string,
      variantId: string,
      now: string
    ): Promise<void> {
      await db.batch([
        db
          .update(productVariants)
          .set({ is_default: false, updated_at: now })
          .where(eq(productVariants.product_id, productId)),
        db
          .update(productVariants)
          .set({ is_default: true, updated_at: now })
          .where(eq(productVariants.id, variantId)),
      ]);
    },

    async deleteVariantById(id: string): Promise<void> {
      await db.delete(productVariants).where(eq(productVariants.id, id));
    },

    async adjustVariantStock(
      variantId: string,
      productId: string,
      delta: number
    ): Promise<void> {
      const now = new Date().toISOString();
      await db.batch([
        db
          .update(productVariants)
          .set({
            stock_qty: sql`MAX(0, ${productVariants.stock_qty} + ${delta})`,
            updated_at: now,
          })
          .where(eq(productVariants.id, variantId)),
        db
          .update(products)
          .set({
            stock_qty: sql`MAX(0, ${products.stock_qty} + ${delta})`,
            updated_at: now,
          })
          .where(eq(products.id, productId)),
      ]);
    },

    async syncProductTotalStock(productId: string): Promise<void> {
      const variants = await db
        .select({
          stock_qty: productVariants.stock_qty,
          is_active: productVariants.is_active,
        })
        .from(productVariants)
        .where(eq(productVariants.product_id, productId));
      const total = variants
        .filter((v) => v.is_active)
        .reduce((sum, v) => sum + v.stock_qty, 0);
      await db
        .update(products)
        .set({ stock_qty: total, updated_at: new Date().toISOString() })
        .where(eq(products.id, productId));
    },

    // --- Prices ---
    async listActivePricesForProducts(
      productIds: string[]
    ): Promise<ProductPriceRow[]> {
      if (productIds.length === 0) return [];
      return db
        .select()
        .from(productPrices)
        .where(
          and(
            inArray(productPrices.product_id, productIds),
            isNull(productPrices.effective_to)
          )
        );
    },

    async listActivePricesForVariants(
      variantIds: string[]
    ): Promise<ProductPriceRow[]> {
      if (variantIds.length === 0) return [];
      return db
        .select()
        .from(productPrices)
        .where(
          and(
            inArray(productPrices.variant_id, variantIds),
            isNull(productPrices.effective_to)
          )
        );
    },

    async findActivePrice(productId: string): Promise<ProductPriceRow | null> {
      const [row] = await db
        .select()
        .from(productPrices)
        .where(
          and(
            eq(productPrices.product_id, productId),
            isNull(productPrices.effective_to)
          )
        )
        .orderBy(desc(productPrices.effective_from))
        .limit(1);
      return row ?? null;
    },

    async findActivePriceForVariant(
      variantId: string
    ): Promise<ProductPriceRow | null> {
      const [row] = await db
        .select()
        .from(productPrices)
        .where(
          and(
            eq(productPrices.variant_id, variantId),
            isNull(productPrices.effective_to)
          )
        )
        .orderBy(desc(productPrices.effective_from))
        .limit(1);
      return row ?? null;
    },

    async listPriceHistory(productId: string): Promise<ProductPriceRow[]> {
      return db
        .select()
        .from(productPrices)
        .where(eq(productPrices.product_id, productId))
        .orderBy(desc(productPrices.effective_from));
    },

    async listPriceHistoryForVariant(
      variantId: string
    ): Promise<ProductPriceRow[]> {
      return db
        .select()
        .from(productPrices)
        .where(eq(productPrices.variant_id, variantId))
        .orderBy(desc(productPrices.effective_from));
    },

    async createProductGraph(args: {
      product: typeof products.$inferInsert;
      variants: Array<typeof productVariants.$inferInsert>;
      prices: Array<typeof productPrices.$inferInsert>;
      tags: Array<typeof productTags.$inferInsert>;
    }): Promise<ProductRow> {
      const statements: Array<Parameters<typeof db.batch>[0][number]> = [
        db.insert(products).values(args.product),
      ];
      if (args.variants.length > 0) {
        statements.push(db.insert(productVariants).values(args.variants));
      }
      if (args.prices.length > 0) {
        statements.push(db.insert(productPrices).values(args.prices));
      }
      if (args.tags.length > 0) {
        statements.push(db.insert(productTags).values(args.tags));
      }
      await db.batch(
        statements as [
          Parameters<typeof db.batch>[0][number],
          ...Array<Parameters<typeof db.batch>[0][number]>,
        ]
      );
      const [row] = await db
        .select()
        .from(products)
        .where(eq(products.id, args.product.id))
        .limit(1);
      return row!;
    },

    async update(
      id: string,
      data: Partial<typeof products.$inferInsert>
    ): Promise<ProductRow | null> {
      const [row] = await db
        .update(products)
        .set(data)
        .where(eq(products.id, id))
        .returning();
      return row ?? null;
    },

    async rotateVariantPrice(
      productId: string,
      variantId: string,
      newPrice: typeof productPrices.$inferInsert,
      closedAt: string
    ): Promise<ProductPriceRow> {
      await db.batch([
        db
          .update(productPrices)
          .set({ effective_to: closedAt })
          .where(
            and(
              eq(productPrices.variant_id, variantId),
              isNull(productPrices.effective_to)
            )
          ),
        db.insert(productPrices).values(newPrice),
        db
          .update(productVariants)
          .set({ updated_at: closedAt })
          .where(eq(productVariants.id, variantId)),
        db
          .update(products)
          .set({ updated_at: closedAt })
          .where(eq(products.id, productId)),
      ]);
      const [row] = await db
        .select()
        .from(productPrices)
        .where(eq(productPrices.id, newPrice.id))
        .limit(1);
      return row!;
    },

    async adjustStock(productId: string, delta: number): Promise<void> {
      await db
        .update(products)
        .set({
          stock_qty: sql`MAX(0, ${products.stock_qty} + ${delta})`,
          updated_at: new Date().toISOString(),
        })
        .where(eq(products.id, productId));
    },

    // --- Tags ---
    async listTagsByProductIds(productIds: string[]): Promise<ProductTagRow[]> {
      if (productIds.length === 0) return [];
      return db
        .select()
        .from(productTags)
        .where(inArray(productTags.product_id, productIds))
        .orderBy(asc(productTags.tag));
    },

    async listDistinctTagsByStore(storeId: string): Promise<string[]> {
      const rows = await db
        .selectDistinct({ tag: productTags.tag })
        .from(productTags)
        .where(eq(productTags.store_id, storeId))
        .orderBy(asc(productTags.tag));
      return rows.map((r) => r.tag);
    },

    async replaceProductTags(
      storeId: string,
      productId: string,
      tags: string[],
      now: string
    ): Promise<void> {
      const uniqueTags = Array.from(
        new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean))
      );
      if (uniqueTags.length === 0) {
        await db
          .delete(productTags)
          .where(eq(productTags.product_id, productId));
        return;
      }
      await db.batch([
        db.delete(productTags).where(eq(productTags.product_id, productId)),
        db.insert(productTags).values(
          uniqueTags.map((tag, idx) => ({
            id: `ptag_${productId}_${idx}_${Date.now()}`,
            store_id: storeId,
            product_id: productId,
            tag,
            created_at: now,
          }))
        ),
      ]);
    },

    async deleteById(id: string): Promise<void> {
      await db.delete(products).where(eq(products.id, id));
    },
  };
}

export type ProductRepo = ReturnType<typeof createProductRepo>;
