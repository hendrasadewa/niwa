import { and, desc, eq, sql } from "drizzle-orm";
import type { Database } from "../db";
import { promotions, type PromotionRow } from "../db/schema";

export function createPromotionRepo(db: Database) {
  return {
    async listByStore(
      storeId: string,
      opts?: { activeOnly?: boolean }
    ): Promise<PromotionRow[]> {
      const conditions = [eq(promotions.store_id, storeId)];
      if (opts?.activeOnly) {
        conditions.push(eq(promotions.is_active, true));
      }
      return db
        .select()
        .from(promotions)
        .where(and(...conditions))
        .orderBy(desc(promotions.starts_at));
    },

    async findById(id: string): Promise<PromotionRow | null> {
      const [row] = await db
        .select()
        .from(promotions)
        .where(eq(promotions.id, id))
        .limit(1);
      return row ?? null;
    },

    async findVoucherByCode(
      storeId: string,
      code: string
    ): Promise<PromotionRow | null> {
      const [row] = await db
        .select()
        .from(promotions)
        .where(
          and(
            eq(promotions.store_id, storeId),
            eq(promotions.type, "voucher"),
            eq(promotions.code, code.toUpperCase())
          )
        )
        .limit(1);
      return row ?? null;
    },

    async create(
      data: typeof promotions.$inferInsert
    ): Promise<PromotionRow> {
      const [row] = await db.insert(promotions).values(data).returning();
      return row!;
    },

    async update(
      id: string,
      data: Partial<typeof promotions.$inferInsert>
    ): Promise<PromotionRow | null> {
      const [row] = await db
        .update(promotions)
        .set(data)
        .where(eq(promotions.id, id))
        .returning();
      return row ?? null;
    },

    async incrementUsedCount(id: string): Promise<void> {
      await db
        .update(promotions)
        .set({
          used_count: sql`${promotions.used_count} + 1`,
        })
        .where(eq(promotions.id, id));
    },

    async deleteById(id: string): Promise<void> {
      await db.delete(promotions).where(eq(promotions.id, id));
    },
  };
}

export type PromotionRepo = ReturnType<typeof createPromotionRepo>;
