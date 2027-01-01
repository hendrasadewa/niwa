import { and, eq } from "drizzle-orm";
import type { Database } from "../db";
import { customers, type CustomerRow } from "../db/schema";

export function createCustomerRepo(db: Database) {
  return {
    async findByStoreAndPhone(
      storeId: string,
      phone: string
    ): Promise<CustomerRow | null> {
      const [row] = await db
        .select()
        .from(customers)
        .where(and(eq(customers.store_id, storeId), eq(customers.phone, phone)))
        .limit(1);
      return row ?? null;
    },

    async findById(id: string): Promise<CustomerRow | null> {
      const [row] = await db
        .select()
        .from(customers)
        .where(eq(customers.id, id))
        .limit(1);
      return row ?? null;
    },

    async upsert(data: typeof customers.$inferInsert): Promise<CustomerRow> {
      const existing = await this.findByStoreAndPhone(
        data.store_id,
        data.phone
      );
      if (existing) {
        const [updated] = await db
          .update(customers)
          .set({
            name: data.name,
            email: data.email ?? existing.email,
            address: data.address ?? existing.address,
            updated_at: data.updated_at,
          })
          .where(eq(customers.id, existing.id))
          .returning();
        return updated!;
      }
      const [created] = await db.insert(customers).values(data).returning();
      return created!;
    },

    async getOrCreateWalkIn(
      storeId: string,
      id: string,
      now: string
    ): Promise<CustomerRow> {
      const existing = await this.findByStoreAndPhone(storeId, "WALKIN");
      if (existing) return existing;
      const [created] = await db
        .insert(customers)
        .values({
          id,
          store_id: storeId,
          name: "Walk-in Customer",
          phone: "WALKIN",
          email: null,
          address: null,
          created_at: now,
          updated_at: now,
        })
        .returning();
      return created!;
    },

    async updateAddress(
      customerId: string,
      address: string,
      updatedAt: string
    ): Promise<CustomerRow | null> {
      const [updated] = await db
        .update(customers)
        .set({
          address,
          updated_at: updatedAt,
        })
        .where(eq(customers.id, customerId))
        .returning();
      return updated ?? null;
    },
  };
}

export type CustomerRepo = ReturnType<typeof createCustomerRepo>;
