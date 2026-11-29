import { desc, eq } from "drizzle-orm";
import type { Database } from "../db";
import { stores, type StoreRow } from "../db/schema";

export function createStoreRepo(db: Database) {
  return {
    async listAll(): Promise<StoreRow[]> {
      return db.select().from(stores).orderBy(desc(stores.created_at));
    },

    async findByOwner(ownerUserId: string): Promise<StoreRow[]> {
      return db
        .select()
        .from(stores)
        .where(eq(stores.owner_user_id, ownerUserId))
        .orderBy(desc(stores.created_at));
    },

    async findById(id: string): Promise<StoreRow | null> {
      const [row] = await db
        .select()
        .from(stores)
        .where(eq(stores.id, id))
        .limit(1);
      return row ?? null;
    },

    async findBySlug(slug: string): Promise<StoreRow | null> {
      const [row] = await db
        .select()
        .from(stores)
        .where(eq(stores.slug, slug))
        .limit(1);
      return row ?? null;
    },

    async create(data: typeof stores.$inferInsert): Promise<StoreRow> {
      const [row] = await db.insert(stores).values(data).returning();
      return row!;
    },

    async update(
      id: string,
      data: Partial<typeof stores.$inferInsert>
    ): Promise<StoreRow | null> {
      const [row] = await db
        .update(stores)
        .set(data)
        .where(eq(stores.id, id))
        .returning();
      return row ?? null;
    },
  };
}

export type StoreRepo = ReturnType<typeof createStoreRepo>;
