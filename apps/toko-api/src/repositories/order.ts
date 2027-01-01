import { and, desc, eq, inArray, sql } from "drizzle-orm";
import type { Database } from "../db";
import {
  customers,
  orderItems,
  orderPayments,
  orderShipments,
  orders,
  preorderBatches,
  products,
  productVariants,
  promotions,
  type CustomerRow,
  type OrderItemRow,
  type OrderPaymentRow,
  type OrderRow,
  type OrderShipmentRow,
} from "../db/schema";

export interface HydratedOrderRow {
  order: OrderRow;
  customer: CustomerRow;
  items: OrderItemRow[];
  payments: OrderPaymentRow[];
  shipments: OrderShipmentRow[];
  batchName: string | null;
}

export function createOrderRepo(db: Database) {
  async function hydrateOrders(orderRows: OrderRow[]): Promise<HydratedOrderRow[]> {
    if (orderRows.length === 0) return [];
    const orderIds = orderRows.map((o) => o.id);
    const customerIds = Array.from(new Set(orderRows.map((o) => o.customer_id)));
    const batchIds = Array.from(
      new Set(
        orderRows
          .map((o) => o.preorder_batch_id)
          .filter((id): id is string => Boolean(id))
      )
    );

    const [customerRows, itemRows, paymentRows, shipmentRows, batchRows] =
      await Promise.all([
        db.select().from(customers).where(inArray(customers.id, customerIds)),
        db
          .select()
          .from(orderItems)
          .where(inArray(orderItems.order_id, orderIds)),
        db
          .select()
          .from(orderPayments)
          .where(inArray(orderPayments.order_id, orderIds))
          .orderBy(desc(orderPayments.created_at)),
        db
          .select()
          .from(orderShipments)
          .where(inArray(orderShipments.order_id, orderIds))
          .orderBy(desc(orderShipments.created_at)),
        batchIds.length > 0
          ? db
              .select()
              .from(preorderBatches)
              .where(inArray(preorderBatches.id, batchIds))
          : Promise.resolve([]),
      ]);

    const customerMap = new Map(customerRows.map((c) => [c.id, c]));
    const batchMap = new Map(batchRows.map((b) => [b.id, b.batch_name]));
    const itemsMap = new Map<string, OrderItemRow[]>();
    for (const item of itemRows) {
      const list = itemsMap.get(item.order_id) ?? [];
      list.push(item);
      itemsMap.set(item.order_id, list);
    }
    const paymentsMap = new Map<string, OrderPaymentRow[]>();
    for (const pay of paymentRows) {
      const list = paymentsMap.get(pay.order_id) ?? [];
      list.push(pay);
      paymentsMap.set(pay.order_id, list);
    }
    const shipmentsMap = new Map<string, OrderShipmentRow[]>();
    for (const shp of shipmentRows) {
      const list = shipmentsMap.get(shp.order_id) ?? [];
      list.push(shp);
      shipmentsMap.set(shp.order_id, list);
    }

    return orderRows.map((order) => ({
      order,
      customer: customerMap.get(order.customer_id)!,
      items: itemsMap.get(order.id) ?? [],
      payments: paymentsMap.get(order.id) ?? [],
      shipments: shipmentsMap.get(order.id) ?? [],
      batchName: order.preorder_batch_id
        ? (batchMap.get(order.preorder_batch_id) ?? null)
        : null,
    }));
  }

  return {
    async countByStore(storeId: string): Promise<number> {
      const [row] = await db
        .select({ count: sql<number>`COUNT(*)` })
        .from(orders)
        .where(eq(orders.store_id, storeId));
      return Number(row?.count ?? 0);
    },

    async listByStore(
      storeId: string,
      opts?: { status?: string }
    ): Promise<HydratedOrderRow[]> {
      const conditions = [eq(orders.store_id, storeId)];
      if (opts?.status) {
        conditions.push(eq(orders.status, opts.status));
      }
      const rows = await db
        .select()
        .from(orders)
        .where(and(...conditions))
        .orderBy(desc(orders.created_at));
      return hydrateOrders(rows);
    },

    async findById(id: string): Promise<HydratedOrderRow | null> {
      const [row] = await db
        .select()
        .from(orders)
        .where(eq(orders.id, id))
        .limit(1);
      if (!row) return null;
      const [hydrated] = await hydrateOrders([row]);
      return hydrated ?? null;
    },

    async findByStoreAndToken(
      storeId: string,
      orderToken: string
    ): Promise<HydratedOrderRow | null> {
      const [row] = await db
        .select()
        .from(orders)
        .where(
          and(eq(orders.store_id, storeId), eq(orders.order_token, orderToken))
        )
        .limit(1);
      if (!row) return null;
      const [hydrated] = await hydrateOrders([row]);
      return hydrated ?? null;
    },

    async findByStoreAndClientOrderId(
      storeId: string,
      clientOrderId: string
    ): Promise<HydratedOrderRow | null> {
      const [row] = await db
        .select()
        .from(orders)
        .where(
          and(
            eq(orders.store_id, storeId),
            eq(orders.client_order_id, clientOrderId)
          )
        )
        .limit(1);
      if (!row) return null;
      const [hydrated] = await hydrateOrders([row]);
      return hydrated ?? null;
    },

    async findPaymentById(paymentId: string): Promise<OrderPaymentRow | null> {
      const [row] = await db
        .select()
        .from(orderPayments)
        .where(eq(orderPayments.id, paymentId))
        .limit(1);
      return row ?? null;
    },

    async createOrderAtomic(params: {
      order: typeof orders.$inferInsert;
      items: Array<typeof orderItems.$inferInsert>;
      initialPayment?: typeof orderPayments.$inferInsert | null;
      stockDecrements?: Array<{
        productId: string;
        variantId?: string | null;
        quantity: number;
      }>;
      batchReserve?: { batchId: string; quantity: number } | null;
      promoId?: string | null;
    }): Promise<HydratedOrderRow> {
      const statements: any[] = [
        db.insert(orders).values(params.order),
        db.insert(orderItems).values(params.items),
      ];

      if (params.initialPayment) {
        statements.push(db.insert(orderPayments).values(params.initialPayment));
      }

      if (params.stockDecrements) {
        for (const dec of params.stockDecrements) {
          if (dec.variantId) {
            statements.push(
              db
                .update(productVariants)
                .set({
                  stock_qty: sql`MAX(0, ${productVariants.stock_qty} - ${dec.quantity})`,
                  updated_at: params.order.updated_at,
                })
                .where(eq(productVariants.id, dec.variantId))
            );
          }
          statements.push(
            db
              .update(products)
              .set({
                stock_qty: sql`MAX(0, ${products.stock_qty} - ${dec.quantity})`,
                updated_at: params.order.updated_at,
              })
              .where(eq(products.id, dec.productId))
          );
        }
      }

      if (params.batchReserve) {
        statements.push(
          db
            .update(preorderBatches)
            .set({
              reserved_qty: sql`${preorderBatches.reserved_qty} + ${params.batchReserve.quantity}`,
            })
            .where(eq(preorderBatches.id, params.batchReserve.batchId))
        );
      }

      if (params.promoId) {
        statements.push(
          db
            .update(promotions)
            .set({ used_count: sql`${promotions.used_count} + 1` })
            .where(eq(promotions.id, params.promoId))
        );
      }

      await db.batch(statements as [any, ...any[]]);
      const created = await this.findById(params.order.id);
      return created!;
    },

    async addPaymentProof(
      payment: typeof orderPayments.$inferInsert
    ): Promise<OrderPaymentRow> {
      const [row] = await db.insert(orderPayments).values(payment).returning();
      return row!;
    },

    async processPaymentVerificationAtomic(params: {
      paymentId: string;
      orderId: string;
      decision: "verified" | "rejected";
      verifiedBy: string;
      verifiedAt: string;
      rejectionReason: string | null;
      nextOrderStatus: string | null;
    }): Promise<HydratedOrderRow> {
      const statements: any[] = [
        db
          .update(orderPayments)
          .set({
            status: params.decision,
            verified_by: params.verifiedBy,
            verified_at: params.verifiedAt,
            rejection_reason: params.rejectionReason,
          })
          .where(eq(orderPayments.id, params.paymentId)),
      ];

      if (params.nextOrderStatus) {
        statements.push(
          db
            .update(orders)
            .set({
              status: params.nextOrderStatus,
              updated_at: params.verifiedAt,
            })
            .where(eq(orders.id, params.orderId))
        );
      }

      await db.batch(statements as [any, ...any[]]);
      const updated = await this.findById(params.orderId);
      return updated!;
    },

    async updateOrderStatusAtomic(params: {
      orderId: string;
      status: string;
      trackingNumber?: string | null;
      courier?: string | null;
      updatedAt: string;
      restoreStock?: Array<{
        productId: string;
        variantId?: string | null;
        quantity: number;
      }>;
      releaseBatchQuota?: { batchId: string; quantity: number } | null;
    }): Promise<HydratedOrderRow> {
      const statements: any[] = [
        db
          .update(orders)
          .set({
            status: params.status,
            ...(params.trackingNumber !== undefined
              ? { tracking_number: params.trackingNumber }
              : {}),
            ...(params.courier !== undefined
              ? { courier: params.courier }
              : {}),
            updated_at: params.updatedAt,
          })
          .where(eq(orders.id, params.orderId)),
      ];

      if (params.restoreStock) {
        for (const item of params.restoreStock) {
          if (item.variantId) {
            statements.push(
              db
                .update(productVariants)
                .set({
                  stock_qty: sql`${productVariants.stock_qty} + ${item.quantity}`,
                  updated_at: params.updatedAt,
                })
                .where(eq(productVariants.id, item.variantId))
            );
          }
          statements.push(
            db
              .update(products)
              .set({
                stock_qty: sql`${products.stock_qty} + ${item.quantity}`,
                updated_at: params.updatedAt,
              })
              .where(eq(products.id, item.productId))
          );
        }
      }

      if (params.releaseBatchQuota) {
        statements.push(
          db
            .update(preorderBatches)
            .set({
              reserved_qty: sql`MAX(0, ${preorderBatches.reserved_qty} - ${params.releaseBatchQuota.quantity})`,
            })
            .where(eq(preorderBatches.id, params.releaseBatchQuota.batchId))
        );
      }

      await db.batch(statements as [any, ...any[]]);
      const updated = await this.findById(params.orderId);
      return updated!;
    },

    async updateOrderFulfillmentAtomic(params: {
      orderId: string;
      customerId: string;
      fulfillmentType: string;
      pickupNote: string | null;
      shippingAddress?: string | null;
      updatedAt: string;
    }): Promise<HydratedOrderRow> {
      const statements: any[] = [
        db
          .update(orders)
          .set({
            fulfillment_type: params.fulfillmentType,
            pickup_note: params.pickupNote,
            updated_at: params.updatedAt,
          })
          .where(eq(orders.id, params.orderId)),
      ];

      if (params.shippingAddress && params.shippingAddress.trim().length > 0) {
        statements.push(
          db
            .update(customers)
            .set({
              address: params.shippingAddress.trim(),
              updated_at: params.updatedAt,
            })
            .where(eq(customers.id, params.customerId))
        );
      }

      await db.batch(statements as [any, ...any[]]);
      const updated = await this.findById(params.orderId);
      return updated!;
    },

    async updateOrderShippingFee(params: {
      orderId: string;
      shippingFee: number;
      totalAmount: number;
      updatedAt: string;
    }): Promise<HydratedOrderRow> {
      await db
        .update(orders)
        .set({
          shipping_fee: params.shippingFee,
          total_amount: params.totalAmount,
          updated_at: params.updatedAt,
        })
        .where(eq(orders.id, params.orderId));
      const updated = await this.findById(params.orderId);
      return updated!;
    },

    async completePickupOrder(params: {
      orderId: string;
      pickupNote: string | null;
      updatedAt: string;
    }): Promise<HydratedOrderRow> {
      await db
        .update(orders)
        .set({
          status: "completed",
          pickup_note: params.pickupNote,
          updated_at: params.updatedAt,
        })
        .where(eq(orders.id, params.orderId));
      const updated = await this.findById(params.orderId);
      return updated!;
    },
  };
}

export type OrderRepo = ReturnType<typeof createOrderRepo>;
