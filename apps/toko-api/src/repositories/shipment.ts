import { desc, eq } from "drizzle-orm";
import type { Database } from "../db";
import { orderShipments, type OrderShipmentRow } from "../db/schema";

export function createShipmentRepo(db: Database) {
  return {
    async findById(id: string): Promise<OrderShipmentRow | null> {
      const [row] = await db
        .select()
        .from(orderShipments)
        .where(eq(orderShipments.id, id))
        .limit(1);
      return row ?? null;
    },

    async listByOrderId(orderId: string): Promise<OrderShipmentRow[]> {
      return db
        .select()
        .from(orderShipments)
        .where(eq(orderShipments.order_id, orderId))
        .orderBy(desc(orderShipments.created_at));
    },

    async create(
      values: typeof orderShipments.$inferInsert
    ): Promise<OrderShipmentRow> {
      const [row] = await db
        .insert(orderShipments)
        .values(values)
        .returning();
      return row!;
    },

    async update(
      id: string,
      values: Partial<typeof orderShipments.$inferInsert>
    ): Promise<OrderShipmentRow | null> {
      const [row] = await db
        .update(orderShipments)
        .set(values)
        .where(eq(orderShipments.id, id))
        .returning();
      return row ?? null;
    },
  };
}

export type ShipmentRepo = ReturnType<typeof createShipmentRepo>;
