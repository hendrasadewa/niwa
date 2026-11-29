import { and, desc, eq, sql } from "drizzle-orm";
import type { Database } from "../db";
import { preorderBatches, type PreorderBatchRow } from "../db/schema";

export function createPreorderBatchRepo(db: Database) {
  return {
    async listByStore(
      storeId: string,
      opts?: { openOnly?: boolean }
    ): Promise<PreorderBatchRow[]> {
      const conditions = [eq(preorderBatches.store_id, storeId)];
      if (opts?.openOnly) {
        conditions.push(eq(preorderBatches.status, "open"));
      }
      return db
        .select()
        .from(preorderBatches)
        .where(and(...conditions))
        .orderBy(desc(preorderBatches.open_at));
    },

    async listByProduct(productId: string): Promise<PreorderBatchRow[]> {
      return db
        .select()
        .from(preorderBatches)
        .where(eq(preorderBatches.product_id, productId))
        .orderBy(desc(preorderBatches.open_at));
    },

    async findById(id: string): Promise<PreorderBatchRow | null> {
      const [row] = await db
        .select()
        .from(preorderBatches)
        .where(eq(preorderBatches.id, id))
        .limit(1);
      return row ?? null;
    },

    async create(
      data: typeof preorderBatches.$inferInsert
    ): Promise<PreorderBatchRow> {
      const [row] = await db.insert(preorderBatches).values(data).returning();
      return row!;
    },

    async update(
      id: string,
      data: Partial<typeof preorderBatches.$inferInsert>
    ): Promise<PreorderBatchRow | null> {
      const [row] = await db
        .update(preorderBatches)
        .set(data)
        .where(eq(preorderBatches.id, id))
        .returning();
      return row ?? null;
    },

    async adjustReservedQty(batchId: string, delta: number): Promise<void> {
      await db
        .update(preorderBatches)
        .set({
          reserved_qty: sql`MAX(0, ${preorderBatches.reserved_qty} + ${delta})`,
        })
        .where(eq(preorderBatches.id, batchId));
    },

    async deleteById(id: string): Promise<void> {
      await db.delete(preorderBatches).where(eq(preorderBatches.id, id));
    },
  };
}

export type PreorderBatchRepo = ReturnType<typeof createPreorderBatchRepo>;
