import type {
  OrderShipmentDto,
  ShipmentMethod,
  ShipmentStatus,
} from "@niwa/toko-validators";
import type { OrderShipmentRow } from "../../db/schema";

export function toOrderShipmentDto(row: OrderShipmentRow): OrderShipmentDto {
  return {
    id: row.id,
    order_id: row.order_id,
    store_id: row.store_id,
    method: row.method as ShipmentMethod,
    courier: row.courier,
    tracking_number: row.tracking_number,
    status: row.status as ShipmentStatus,
    notes: row.notes,
    superseded_by_shipment_id: row.superseded_by_shipment_id,
    shipped_at: row.shipped_at,
    delivered_at: row.delivered_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
