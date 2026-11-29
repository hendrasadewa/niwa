import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { Database } from "../db";
import {
  productPrices,
  products,
  type ProductPriceRow,
  type ProductRow,
} from "../db/schema";

export function createProductRepo(db: Database) {
  return {
    async listByStore(
      storeId: string,
      opts?: { activeOnly?: boolean; type?: string }
    ): Promise<ProductRow[]> {
      const conditions = [eq(products.store_id, storeId)];
      if (opts?.activeOnly) {
        conditions.push(eq(products.is_active, true));
      }
      if (opts?.type) {
        conditions.push(eq(products.type, opts.type));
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

    async listPriceHistory(productId: string): Promise<ProductPriceRow[]> {
      return db
        .select()
        .from(productPrices)
        .where(eq(productPrices.product_id, productId))
        .orderBy(desc(productPrices.effective_from));
    },

    async createWithInitialPrice(
      productData: typeof products.$inferInsert,
      priceData: typeof productPrices.$inferInsert
    ): Promise<{ product: ProductRow; price: ProductPriceRow }> {
      await db.batch([
        db.insert(products).values(productData),
        db.insert(productPrices).values(priceData),
      ]);
      const [product] = await db
        .select()
        .from(products)
        .where(eq(products.id, productData.id))
        .limit(1);
      const [price] = await db
        .select()
        .from(productPrices)
        .where(eq(productPrices.id, priceData.id))
        .limit(1);
      return { product: product!, price: price! };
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

    async rotatePrice(
      productId: string,
      newPrice: typeof productPrices.$inferInsert,
      closedAt: string
    ): Promise<ProductPriceRow> {
      await db.batch([
        db
          .update(productPrices)
          .set({ effective_to: closedAt })
          .where(
            and(
              eq(productPrices.product_id, productId),
              isNull(productPrices.effective_to)
            )
          ),
        db.insert(productPrices).values(newPrice),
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

    async deleteById(id: string): Promise<void> {
      await db.delete(products).where(eq(products.id, id));
    },
  };
}

export type ProductRepo = ReturnType<typeof createProductRepo>;
