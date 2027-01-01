import {
  updateShipmentDetails,
  type Shipment,
  type ShipmentMethod,
  type ShipmentRepository,
  type ShipmentStatus,
} from "@niwa/toko/domain/shipping";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface UpdateShipmentCommand {
  readonly storeId: string;
  readonly shipmentId: string;
  readonly method?: ShipmentMethod;
  readonly courier?: string;
  readonly trackingNumber?: string | null;
  readonly status?: ShipmentStatus;
  readonly notes?: string | null;
  readonly nowIso?: string;
}

export interface UpdateShipmentDeps {
  readonly shipmentRepo: ShipmentRepository;
}

export async function executeUpdateShipment(
  deps: UpdateShipmentDeps,
  command: UpdateShipmentCommand
): Promise<Shipment> {
  const existing = await deps.shipmentRepo.findById(command.shipmentId);
  if (!existing || existing.storeId !== command.storeId) {
    throw new ApplicationError(
      "SHIPMENT_NOT_FOUND",
      `Shipment "${command.shipmentId}" not found`
    );
  }

  const updated = updateShipmentDetails(existing, {
    method: command.method,
    courier: command.courier,
    trackingNumber: command.trackingNumber,
    status: command.status,
    notes: command.notes,
    nowIso: command.nowIso,
  });

  await deps.shipmentRepo.save(updated);
  return updated;
}
