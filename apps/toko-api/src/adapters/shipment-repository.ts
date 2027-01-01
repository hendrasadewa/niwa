import {
  createShipment,
  type Shipment,
  type ShipmentMethod,
  type ShipmentRepository,
  type ShipmentStatus,
} from "@niwa/toko/domain/shipping";
import type { OrderShipmentRow } from "../db/schema";
import type { ShipmentRepo } from "../repositories/shipment";

export function toDomainShipment(row: OrderShipmentRow): Shipment {
  return createShipment({
    id: row.id,
    orderId: row.order_id,
    storeId: row.store_id,
    method: row.method as ShipmentMethod,
    courier: row.courier,
    trackingNumber: row.tracking_number,
    status: row.status as ShipmentStatus,
    notes: row.notes,
    supersededByShipmentId: row.superseded_by_shipment_id,
    shippedAt: row.shipped_at,
    deliveredAt: row.delivered_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

export function createDrizzleShipmentRepository(
  shipmentRepo: ShipmentRepo
): ShipmentRepository {
  return {
    async findById(shipmentId: string) {
      const row = await shipmentRepo.findById(shipmentId);
      return row ? toDomainShipment(row) : null;
    },
    async listByOrderId(orderId: string) {
      const rows = await shipmentRepo.listByOrderId(orderId);
      return rows.map(toDomainShipment);
    },
    async save(shipment: Shipment) {
      const existing = await shipmentRepo.findById(shipment.id);
      if (!existing) {
        await shipmentRepo.create({
          id: shipment.id,
          order_id: shipment.orderId,
          store_id: shipment.storeId,
          method: shipment.method,
          courier: shipment.courier,
          tracking_number: shipment.trackingNumber,
          status: shipment.status,
          notes: shipment.notes,
          superseded_by_shipment_id: shipment.supersededByShipmentId,
          shipped_at: shipment.shippedAt,
          delivered_at: shipment.deliveredAt,
          created_at: shipment.createdAt,
          updated_at: shipment.updatedAt,
        });
        return;
      }
      await shipmentRepo.update(shipment.id, {
        method: shipment.method,
        courier: shipment.courier,
        tracking_number: shipment.trackingNumber,
        status: shipment.status,
        notes: shipment.notes,
        superseded_by_shipment_id: shipment.supersededByShipmentId,
        shipped_at: shipment.shippedAt,
        delivered_at: shipment.deliveredAt,
        updated_at: shipment.updatedAt,
      });
    },
  };
}
