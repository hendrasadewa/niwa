import {
  completePickupOrder,
  selectOrderFulfillment,
  transitionOrderStatus,
  updateOrderShippingFee,
} from "@niwa/toko/domain/orders";
import { createMoney } from "@niwa/toko/domain/shared";
import type {
  CompletePickupInput,
  OrderDto,
  OrderStatus,
  SelectFulfillmentInput,
  UpdateShippingFeeInput,
} from "@niwa/toko-validators";
import { toDomainOrder } from "../../adapters/order-repository";
import { TokoErrors } from "../../errors";
import { mapTokoDomainError } from "../../errors/map-domain-error";
import type { OrderRepo } from "../../repositories/order";
import type { AuthUser } from "../../types/auth";
import { toOrderDto } from "../mappers";
import type { StoreService } from "../store";

export function createOrderFulfillmentMethods(deps: {
  storeService: StoreService;
  orderRepo: OrderRepo;
}) {
  const { storeService, orderRepo } = deps;

  return {
    async listAdminOrders(
      storeId: string,
      user: AuthUser,
      opts?: { status?: string }
    ): Promise<OrderDto[]> {
      await storeService.assertStoreOwner(storeId, user);
      const rows = await orderRepo.listByStore(storeId, opts);
      return rows.map((r) => toOrderDto(r, { includeCostPrice: true }));
    },

    async updateOrderStatus(
      storeId: string,
      orderId: string,
      user: AuthUser,
      nextStatus: OrderStatus,
      tracking?: { trackingNumber?: string | null; courier?: string | null }
    ): Promise<OrderDto> {
      await storeService.assertStoreOwner(storeId, user);
      const hydrated = await orderRepo.findById(orderId);
      if (!hydrated || hydrated.order.store_id !== storeId) {
        throw TokoErrors.orderNotFound();
      }
      let transition;
      try {
        const domainOrder = toDomainOrder(hydrated);
        transition = transitionOrderStatus(domainOrder, nextStatus, tracking);
      } catch (err) {
        mapTokoDomainError(err);
      }

      const shouldRestore = transition.shouldRestoreInventory;
      const totalQty = hydrated.items.reduce((sum, i) => sum + i.quantity, 0);

      const updated = await orderRepo.updateOrderStatusAtomic({
        orderId: hydrated.order.id,
        status: transition.order.status,
        trackingNumber:
          tracking?.trackingNumber !== undefined
            ? transition.order.trackingNumber
            : undefined,
        courier:
          tracking?.courier !== undefined
            ? transition.order.courier
            : undefined,
        updatedAt: new Date().toISOString(),
        restoreStock:
          shouldRestore && hydrated.order.order_type === "ready_stock"
            ? hydrated.items.map((i) => ({
                productId: i.product_id,
                variantId: i.variant_id,
                quantity: i.quantity,
              }))
            : undefined,
        releaseBatchQuota:
          shouldRestore &&
          hydrated.order.order_type === "preorder" &&
          hydrated.order.preorder_batch_id
            ? {
                batchId: hydrated.order.preorder_batch_id,
                quantity: totalQty,
              }
            : null,
      });

      return toOrderDto(updated, { includeCostPrice: true });
    },

    async selectBuyerFulfillment(
      storeSlug: string,
      orderToken: string,
      input: SelectFulfillmentInput
    ): Promise<OrderDto> {
      const store = await storeService.getBySlug(storeSlug);
      const hydrated = await orderRepo.findByStoreAndToken(
        store.id,
        orderToken
      );
      if (!hydrated) {
        throw TokoErrors.orderNotFound();
      }

      let nextOrder;
      try {
        const domainOrder = toDomainOrder(hydrated);
        nextOrder = selectOrderFulfillment(domainOrder, {
          fulfillmentType: input.fulfillment_type,
          pickupNote: input.pickup_note || null,
        });
      } catch (err) {
        mapTokoDomainError(err);
      }

      const updated = await orderRepo.updateOrderFulfillmentAtomic({
        orderId: hydrated.order.id,
        customerId: hydrated.order.customer_id,
        fulfillmentType: nextOrder.fulfillmentType,
        pickupNote: nextOrder.pickupNote,
        shippingAddress:
          input.fulfillment_type === "shipping"
            ? input.shipping_address || null
            : null,
        updatedAt: new Date().toISOString(),
      });

      return toOrderDto(updated, { includeCostPrice: false });
    },

    async updateOrderShippingFee(
      storeId: string,
      orderId: string,
      user: AuthUser,
      input: UpdateShippingFeeInput
    ): Promise<OrderDto> {
      await storeService.assertStoreOwner(storeId, user);
      const hydrated = await orderRepo.findById(orderId);
      if (!hydrated || hydrated.order.store_id !== storeId) {
        throw TokoErrors.orderNotFound();
      }

      let nextOrder;
      try {
        const domainOrder = toDomainOrder(hydrated);
        nextOrder = updateOrderShippingFee(
          domainOrder,
          createMoney(input.shipping_fee)
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const updated = await orderRepo.updateOrderShippingFee({
        orderId: hydrated.order.id,
        shippingFee: nextOrder.shippingFee.amount,
        totalAmount: nextOrder.totalAmount.amount,
        updatedAt: new Date().toISOString(),
      });

      return toOrderDto(updated, { includeCostPrice: true });
    },

    async completePickup(
      storeId: string,
      orderId: string,
      user: AuthUser,
      input: CompletePickupInput
    ): Promise<OrderDto> {
      await storeService.assertStoreOwner(storeId, user);
      const hydrated = await orderRepo.findById(orderId);
      if (!hydrated || hydrated.order.store_id !== storeId) {
        throw TokoErrors.orderNotFound();
      }

      let nextOrder;
      try {
        const domainOrder = toDomainOrder(hydrated);
        nextOrder = completePickupOrder(
          domainOrder,
          input.pickup_note !== undefined ? input.pickup_note || null : undefined
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const updated = await orderRepo.completePickupOrder({
        orderId: hydrated.order.id,
        pickupNote: nextOrder.pickupNote,
        updatedAt: new Date().toISOString(),
      });

      return toOrderDto(updated, { includeCostPrice: true });
    },
  };
}
