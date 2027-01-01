import {
  executeCreateShipment,
  executeUpdateShipment,
} from "@niwa/toko/application";
import type {
  CreateShipmentInput,
  OrderDto,
  UpdateShipmentInput,
} from "@niwa/toko-validators";
import { toDomainOrder } from "../adapters/order-repository";
import { createDrizzleShipmentRepository } from "../adapters/shipment-repository";
import { mapTokoDomainError } from "../errors/map-domain-error";
import type { OrderRepo } from "../repositories/order";
import type { ShipmentRepo } from "../repositories/shipment";
import type { StoreRepo } from "../repositories/store";
import type { AuthUser } from "../types/auth";
import { generateId } from "../utils/id";
import { toOrderDto } from "./mappers";
import { createStoreService } from "./store";

export function createShipmentService(deps: {
  storeRepo: StoreRepo;
  orderRepo: OrderRepo;
  shipmentRepo: ShipmentRepo;
}) {
  const { storeRepo, orderRepo, shipmentRepo } = deps;
  const storeService = createStoreService({ storeRepo });

  const domainOrderRepo = {
    async findById(orderId: string) {
      const hydrated = await orderRepo.findById(orderId);
      return hydrated ? toDomainOrder(hydrated) : null;
    },
    async save() {},
  };

  return {
    async createShipment(
      storeId: string,
      orderId: string,
      user: AuthUser,
      input: CreateShipmentInput
    ): Promise<OrderDto> {
      await storeService.assertStoreOwner(storeId, user);
      const now = new Date().toISOString();

      let result;
      try {
        result = await executeCreateShipment(
          {
            orderRepo: domainOrderRepo,
            shipmentRepo: createDrizzleShipmentRepository(shipmentRepo),
          },
          {
            id: generateId("shp"),
            storeId,
            orderId,
            method: input.method,
            courier: input.courier,
            trackingNumber: input.tracking_number,
            status: input.status,
            notes: input.notes,
            replaceActiveShipment: input.replace_active_shipment,
            replaceReason: input.replace_reason,
            nowIso: now,
          }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      // Keep top-level order tracking_number/courier synced with latest shipment
      const hydrated = await orderRepo.findById(orderId);
      const updated = await orderRepo.updateOrderStatusAtomic({
        orderId,
        status: hydrated!.order.status,
        trackingNumber: result.shipment.trackingNumber,
        courier: result.shipment.courier,
        updatedAt: now,
      });

      return toOrderDto(updated, { includeCostPrice: true });
    },

    async updateShipment(
      storeId: string,
      shipmentId: string,
      user: AuthUser,
      input: UpdateShipmentInput
    ): Promise<OrderDto> {
      await storeService.assertStoreOwner(storeId, user);
      const now = new Date().toISOString();

      let updatedShipment;
      try {
        updatedShipment = await executeUpdateShipment(
          { shipmentRepo: createDrizzleShipmentRepository(shipmentRepo) },
          {
            storeId,
            shipmentId,
            method: input.method,
            courier: input.courier,
            trackingNumber: input.tracking_number,
            status: input.status,
            notes: input.notes,
            nowIso: now,
          }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const hydrated = await orderRepo.findById(updatedShipment.orderId);
      if (
        hydrated &&
        updatedShipment.supersededByShipmentId === null &&
        updatedShipment.status !== "cancelled"
      ) {
        const synced = await orderRepo.updateOrderStatusAtomic({
          orderId: updatedShipment.orderId,
          status: hydrated.order.status,
          trackingNumber: updatedShipment.trackingNumber,
          courier: updatedShipment.courier,
          updatedAt: now,
        });
        return toOrderDto(synced, { includeCostPrice: true });
      }

      return toOrderDto(hydrated!, { includeCostPrice: true });
    },
  };
}

export type ShipmentService = ReturnType<typeof createShipmentService>;
