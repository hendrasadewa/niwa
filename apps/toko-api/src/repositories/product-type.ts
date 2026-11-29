import { and, asc, eq, isNull, or } from "drizzle-orm";
import type { Database } from "../db";
import { productTypes, type ProductTypeRow } from "../db/schema";

export function createProductTypeRepo(db: Database) {
  return {
    async listForStore(storeId: string): Promise<ProductTypeRow[]> {
      return db
        .select()
        .from(productTypes)
        .where(
          or(isNull(productTypes.store_id), eq(productTypes.store_id, storeId))
        )
        .orderBy(asc(productTypes.is_system), asc(productTypes.name));
    },

    async findById(id: string): Promise<ProductTypeRow | null> {
      const [row] = await db
        .select()
        .from(productTypes)
        .where(eq(productTypes.id, id))
        .limit(1);
      return row ?? null;
    },

    async findByStoreOrSystemSlug(
      storeId: string,
      slug: string
    ): Promise<ProductTypeRow | null> {
      const [row] = await db
        .select()
        .from(productTypes)
        .where(
          and(
            eq(productTypes.slug, slug),
            or(
              isNull(productTypes.store_id),
              eq(productTypes.store_id, storeId)
            )
          )
        )
        .limit(1);
      return row ?? null;
    },

    async create(
      data: typeof productTypes.$inferInsert
    ): Promise<ProductTypeRow> {
      const [row] = await db.insert(productTypes).values(data).returning();
      return row!;
    },

    async update(
      id: string,
      data: Partial<typeof productTypes.$inferInsert>
    ): Promise<ProductTypeRow | null> {
      const [row] = await db
        .update(productTypes)
        .set(data)
        .where(eq(productTypes.id, id))
        .returning();
      return row ?? null;
    },

    async deleteById(id: string): Promise<void> {
      await db.delete(productTypes).where(eq(productTypes.id, id));
    },
  };
}

export type ProductTypeRepo = ReturnType<typeof createProductTypeRepo>;
