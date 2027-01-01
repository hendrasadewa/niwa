import type { OrderRepository } from "@niwa/toko/domain/orders";
import {
  createShipment,
  isActiveShipment,
  ShippingDomainError,
  supersedeShipment,
  type Shipment,
  type ShipmentMethod,
  type ShipmentRepository,
  type ShipmentStatus,
} from "@niwa/toko/domain/shipping";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface CreateShipmentCommand {
  readonly id: string;
  readonly storeId: string;
  readonly orderId: string;
  readonly method: ShipmentMethod;
  readonly courier: string;
  readonly trackingNumber?: string | null;
  readonly status?: ShipmentStatus;
  readonly notes?: string | null;
  readonly replaceActiveShipment?: boolean;
  readonly replaceReason?: string | null;
  readonly nowIso?: string;
}

export interface CreateShipmentDeps {
  readonly orderRepo: OrderRepository;
  readonly shipmentRepo: ShipmentRepository;
}

export interface CreateShipmentResult {
  readonly shipment: Shipment;
  readonly supersededShipments: readonly Shipment[];
}

export async function executeCreateShipment(
  deps: CreateShipmentDeps,
  command: CreateShipmentCommand
): Promise<CreateShipmentResult> {
  const order = await deps.orderRepo.findById(command.orderId);
  if (!order || order.storeId !== command.storeId) {
    throw new ApplicationError(
      "ORDER_NOT_FOUND",
      `Order "${command.orderId}" not found`
    );
  }
  if (order.status === "cancelled") {
    throw new ShippingDomainError(
      "INVALID_SHIPMENT",
      "Cannot create a shipment for a cancelled order"
    );
  }
  if (order.fulfillmentType === "in_person") {
    throw new ShippingDomainError(
      "INVALID_SHIPMENT",
      "In-person POS orders do not use shipments"
    );
  }
  if (order.fulfillmentType === "undecided") {
    throw new ShippingDomainError(
      "INVALID_SHIPMENT",
      "Buyer must choose Shipping on the tracking link before a shipment can be created"
    );
  }

  const nowIso = command.nowIso ?? new Date().toISOString();
  const newShipment = createShipment({
    id: command.id,
    orderId: order.id,
    storeId: command.storeId,
    method: command.method,
    courier: command.courier,
    trackingNumber: command.trackingNumber,
    status: command.status ?? "shipped",
    notes: command.notes,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const supersededShipments: Shipment[] = [];
  if (command.replaceActiveShipment !== false) {
    const existing = await deps.shipmentRepo.listByOrderId(order.id);
    for (const prev of existing) {
      if (isActiveShipment(prev)) {
        const replaced = supersedeShipment(
          prev,
          newShipment.id,
          command.replaceReason ??
            `Replaced by ${newShipment.courier}${newShipment.trackingNumber ? ` (${newShipment.trackingNumber})` : ""}`,
          nowIso
        );
        await deps.shipmentRepo.save(replaced);
        supersededShipments.push(replaced);
      }
    }
  }

  await deps.shipmentRepo.save(newShipment);
  return { shipment: newShipment, supersededShipments };
}
