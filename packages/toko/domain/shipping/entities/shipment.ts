import { ShippingDomainError } from "../errors.ts";

export type ShipmentMethod = "courier" | "instant" | "pickup";
export type ShipmentStatus =
  | "preparing"
  | "shipped"
  | "delivered"
  | "failed"
  | "cancelled";

export interface Shipment {
  readonly id: string;
  readonly orderId: string;
  readonly storeId: string;
  readonly method: ShipmentMethod;
  readonly courier: string;
  readonly trackingNumber: string | null;
  readonly status: ShipmentStatus;
  readonly notes: string | null;
  readonly supersededByShipmentId: string | null;
  readonly shippedAt: string | null;
  readonly deliveredAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateShipmentInput {
  id: string;
  orderId: string;
  storeId: string;
  method: ShipmentMethod;
  courier: string;
  trackingNumber?: string | null;
  status?: ShipmentStatus;
  notes?: string | null;
  supersededByShipmentId?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export function createShipment(input: CreateShipmentInput): Shipment {
  const id = input.id.trim();
  const orderId = input.orderId.trim();
  const storeId = input.storeId.trim();
  const courier =
    input.courier.trim() || (input.method === "pickup" ? "Self Pickup" : "");

  if (!id || !orderId || !storeId) {
    throw new ShippingDomainError(
      "INVALID_SHIPMENT",
      "Shipment requires id, orderId, and storeId"
    );
  }
  if (!courier) {
    throw new ShippingDomainError(
      "INVALID_SHIPMENT",
      "Courier or delivery provider name is required"
    );
  }

  const now = input.createdAt ?? new Date().toISOString();
  const status = input.status ?? "shipped";
  const shippedAt =
    input.shippedAt !== undefined
      ? input.shippedAt
      : status === "shipped" || status === "delivered"
        ? now
        : null;
  const deliveredAt =
    input.deliveredAt !== undefined
      ? input.deliveredAt
      : status === "delivered"
        ? now
        : null;

  return Object.freeze({
    id,
    orderId,
    storeId,
    method: input.method,
    courier,
    trackingNumber: input.trackingNumber?.trim() || null,
    status,
    notes: input.notes?.trim() || null,
    supersededByShipmentId: input.supersededByShipmentId ?? null,
    shippedAt,
    deliveredAt,
    createdAt: now,
    updatedAt: input.updatedAt ?? now,
  });
}

export function isActiveShipment(shipment: Shipment): boolean {
  return (
    shipment.supersededByShipmentId === null &&
    (shipment.status === "preparing" || shipment.status === "shipped")
  );
}

export function updateShipmentDetails(
  shipment: Shipment,
  patch: {
    method?: ShipmentMethod;
    courier?: string;
    trackingNumber?: string | null;
    status?: ShipmentStatus;
    notes?: string | null;
    nowIso?: string;
  }
): Shipment {
  if (shipment.status === "cancelled" || shipment.status === "delivered") {
    throw new ShippingDomainError(
      "SHIPMENT_IMMUTABLE",
      `Cannot modify a ${shipment.status} shipment; create a new replacement shipment instead`
    );
  }

  const nextCourier =
    patch.courier !== undefined ? patch.courier.trim() : shipment.courier;
  if (!nextCourier) {
    throw new ShippingDomainError(
      "INVALID_SHIPMENT",
      "Courier or delivery provider name cannot be empty"
    );
  }

  const now = patch.nowIso ?? new Date().toISOString();
  const nextStatus = patch.status ?? shipment.status;
  const nextShippedAt =
    shipment.shippedAt ??
    (nextStatus === "shipped" || nextStatus === "delivered" ? now : null);
  const nextDeliveredAt =
    shipment.deliveredAt ?? (nextStatus === "delivered" ? now : null);

  return Object.freeze({
    ...shipment,
    method: patch.method ?? shipment.method,
    courier: nextCourier,
    trackingNumber:
      patch.trackingNumber !== undefined
        ? patch.trackingNumber?.trim() || null
        : shipment.trackingNumber,
    status: nextStatus,
    notes:
      patch.notes !== undefined ? patch.notes?.trim() || null : shipment.notes,
    shippedAt: nextShippedAt,
    deliveredAt: nextDeliveredAt,
    updatedAt: now,
  });
}

export function supersedeShipment(
  shipment: Shipment,
  replacementShipmentId: string,
  reason?: string | null,
  nowIso = new Date().toISOString()
): Shipment {
  if (shipment.status === "delivered") {
    throw new ShippingDomainError(
      "SHIPMENT_IMMUTABLE",
      "Cannot supersede an already delivered shipment"
    );
  }

  const nextStatus: ShipmentStatus =
    shipment.status === "failed" ? "failed" : "cancelled";
  const mergedNotes = reason?.trim()
    ? shipment.notes
      ? `${shipment.notes} | ${reason.trim()}`
      : reason.trim()
    : shipment.notes;

  return Object.freeze({
    ...shipment,
    status: nextStatus,
    supersededByShipmentId: replacementShipmentId,
    notes: mergedNotes,
    updatedAt: nowIso,
  });
}
