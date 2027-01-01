import type { Shipment } from "../entities/shipment.ts";

export interface ShipmentRepository {
  findById(shipmentId: string): Promise<Shipment | null>;
  listByOrderId(orderId: string): Promise<Shipment[]>;
  save(shipment: Shipment): Promise<void>;
}
