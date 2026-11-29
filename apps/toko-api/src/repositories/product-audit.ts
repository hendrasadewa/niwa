import { and, desc, eq } from "drizzle-orm";
import type { Database } from "../db";
import { productAuditLogs, type ProductAuditLogRow } from "../db/schema";

export function createProductAuditRepo(db: Database) {
  return {
    async append(
      data: typeof productAuditLogs.$inferInsert
    ): Promise<ProductAuditLogRow> {
      const [row] = await db.insert(productAuditLogs).values(data).returning();
      return row!;
    },

    async listByProduct(
      storeId: string,
      productId: string,
      limit = 100
    ): Promise<ProductAuditLogRow[]> {
      return db
        .select()
        .from(productAuditLogs)
        .where(
          and(
            eq(productAuditLogs.store_id, storeId),
            eq(productAuditLogs.product_id, productId)
          )
        )
        .orderBy(desc(productAuditLogs.created_at))
        .limit(limit);
    },

    async listByStore(
      storeId: string,
      opts?: { action?: string; productId?: string; limit?: number }
    ): Promise<ProductAuditLogRow[]> {
      const conditions = [eq(productAuditLogs.store_id, storeId)];
      if (opts?.action) {
        conditions.push(eq(productAuditLogs.action, opts.action));
      }
      if (opts?.productId) {
        conditions.push(eq(productAuditLogs.product_id, opts.productId));
      }
      return db
        .select()
        .from(productAuditLogs)
        .where(and(...conditions))
        .orderBy(desc(productAuditLogs.created_at))
        .limit(opts?.limit ?? 150);
    },
  };
}

export type ProductAuditRepo = ReturnType<typeof createProductAuditRepo>;
