export {
  createShipment,
  isActiveShipment,
  supersedeShipment,
  updateShipmentDetails,
  type CreateShipmentInput,
  type Shipment,
  type ShipmentMethod,
  type ShipmentStatus,
} from "./entities/shipment.ts";
export {
  ShippingDomainError,
  type ShippingDomainErrorCode,
} from "./errors.ts";
export type { ShipmentRepository } from "./repositories/shipment-repository.ts";
