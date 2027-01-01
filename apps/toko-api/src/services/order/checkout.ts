import {
  executeCheckoutPreorder,
  executeCheckoutReadyStock,
  executeCreateManualOrder,
} from "@niwa/toko/application";
import type {
  ManualOrderInput,
  OrderDto,
  PreorderCheckoutInput,
  ReadyStockCheckoutInput,
} from "@niwa/toko-validators";
import { createCheckoutStagingRepos } from "../../adapters/checkout-staging";
import { mapTokoDomainError } from "../../errors/map-domain-error";
import type { CustomerRepo } from "../../repositories/customer";
import type { OrderRepo } from "../../repositories/order";
import type { PreorderBatchRepo } from "../../repositories/preorder-batch";
import type { ProductRepo } from "../../repositories/product";
import type { PromotionRepo } from "../../repositories/promotion";
import type { AuthUser } from "../../types/auth";
import {
  generateId,
  generateOrderNumber,
  generateOrderToken,
  normalizePhone,
} from "../../utils/id";
import { toOrderDto } from "../mappers";
import type { StoreService } from "../store";

export function createOrderCheckoutMethods(deps: {
  storeService: StoreService;
  productRepo: ProductRepo;
  batchRepo: PreorderBatchRepo;
  promotionRepo: PromotionRepo;
  customerRepo: CustomerRepo;
  orderRepo: OrderRepo;
}) {
  const {
    storeService,
    productRepo,
    batchRepo,
    promotionRepo,
    customerRepo,
    orderRepo,
  } = deps;

  return {
    async checkoutReadyStock(
      storeSlug: string,
      input: ReadyStockCheckoutInput
    ): Promise<OrderDto> {
      const store = await storeService.getBySlug(storeSlug);
      const now = new Date().toISOString();
      const orderId = generateId("ord");
      const seq = (await orderRepo.countByStore(store.id)) + 1;
      const staging = createCheckoutStagingRepos({
        productRepo,
        batchRepo,
        promotionRepo,
      });

      const customer = await customerRepo.upsert({
        id: generateId("cust"),
        store_id: store.id,
        name: input.customer.name,
        phone: normalizePhone(input.customer.phone),
        email: input.customer.email || null,
        address: input.customer.address || null,
        created_at: now,
        updated_at: now,
      });

      let checkout;
      try {
        checkout = await executeCheckoutReadyStock(
          {
            productRepo: staging.productRepo,
            promotionRepo: staging.promotionRepo,
            orderRepo: staging.orderRepo,
            generateOrderItemId: () => generateId("oi"),
          },
          {
            orderId,
            storeId: store.id,
            customerId: customer.id,
            orderNumber: generateOrderNumber(seq),
            orderToken: generateOrderToken(28),
            items: input.items.map((i) => ({
              productId: i.product_id,
              variantId: i.variant_id,
              quantity: i.quantity,
            })),
            voucherCode: input.voucher_code,
            shippingFeeAmount: input.shipping_fee ?? 0,
            nowIso: now,
          }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const { order, appliedPromotionId } = checkout;
      const created = await orderRepo.createOrderAtomic({
        order: {
          id: order.id,
          store_id: order.storeId,
          customer_id: order.customerId,
          order_number: order.orderNumber,
          order_token: order.orderToken,
          order_type: order.orderType,
          preorder_batch_id: order.preorderBatchId,
          channel: "microsite",
          subtotal: order.subtotal.amount,
          promo_id: appliedPromotionId,
          discount_amount: order.discountAmount.amount,
          shipping_fee: order.shippingFee.amount,
          total_amount: order.totalAmount.amount,
          payment_plan: order.paymentPlan,
          dp_amount_due: order.dpAmountDue.amount,
          status: order.status,
          notes: input.notes || null,
          created_at: now,
          updated_at: now,
        },
        items: order.items.map((item) => ({
          id: item.id,
          order_id: order.id,
          product_id: item.productId,
          variant_id: item.variantId,
          product_code_snapshot: staging.productCodes.get(item.productId) || null,
          product_name_snapshot: item.productNameSnapshot,
          variant_label_snapshot: item.variantLabelSnapshot,
          unit_price_snapshot: item.unitPriceSnapshot.amount,
          cost_price_snapshot: item.costPriceSnapshot.amount,
          quantity: item.quantity,
          line_total: item.lineTotal.amount,
        })),
        stockDecrements: order.items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        })),
        promoId: appliedPromotionId,
      });

      return toOrderDto(created, { includeCostPrice: false });
    },

    async checkoutPreorder(
      storeSlug: string,
      input: PreorderCheckoutInput
    ): Promise<OrderDto> {
      const store = await storeService.getBySlug(storeSlug);
      const now = new Date().toISOString();
      const orderId = generateId("ord");
      const seq = (await orderRepo.countByStore(store.id)) + 1;
      const staging = createCheckoutStagingRepos({
        productRepo,
        batchRepo,
        promotionRepo,
      });

      const customer = await customerRepo.upsert({
        id: generateId("cust"),
        store_id: store.id,
        name: input.customer.name,
        phone: normalizePhone(input.customer.phone),
        email: input.customer.email || null,
        address: input.customer.address || null,
        created_at: now,
        updated_at: now,
      });

      let checkout;
      try {
        checkout = await executeCheckoutPreorder(
          {
            batchRepo: staging.batchRepo,
            productRepo: staging.productRepo,
            promotionRepo: staging.promotionRepo,
            orderRepo: staging.orderRepo,
            generateOrderItemId: () => generateId("oi"),
          },
          {
            orderId,
            storeId: store.id,
            customerId: customer.id,
            orderNumber: generateOrderNumber(seq),
            orderToken: generateOrderToken(28),
            preorderBatchId: input.preorder_batch_id,
            variantId: input.variant_id,
            quantity: input.quantity,
            paymentPlan: input.payment_plan,
            voucherCode: input.voucher_code,
            shippingFeeAmount: input.shipping_fee ?? 0,
            nowIso: now,
          }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const { order, appliedPromotionId } = checkout;
      const created = await orderRepo.createOrderAtomic({
        order: {
          id: order.id,
          store_id: order.storeId,
          customer_id: order.customerId,
          order_number: order.orderNumber,
          order_token: order.orderToken,
          order_type: order.orderType,
          preorder_batch_id: order.preorderBatchId,
          channel: "microsite",
          subtotal: order.subtotal.amount,
          promo_id: appliedPromotionId,
          discount_amount: order.discountAmount.amount,
          shipping_fee: order.shippingFee.amount,
          total_amount: order.totalAmount.amount,
          payment_plan: order.paymentPlan,
          dp_amount_due: order.dpAmountDue.amount,
          status: order.status,
          notes: input.notes || null,
          created_at: now,
          updated_at: now,
        },
        items: order.items.map((item) => ({
          id: item.id,
          order_id: order.id,
          product_id: item.productId,
          variant_id: item.variantId,
          product_code_snapshot: staging.productCodes.get(item.productId) || null,
          product_name_snapshot: item.productNameSnapshot,
          variant_label_snapshot: item.variantLabelSnapshot,
          unit_price_snapshot: item.unitPriceSnapshot.amount,
          cost_price_snapshot: item.costPriceSnapshot.amount,
          quantity: item.quantity,
          line_total: item.lineTotal.amount,
        })),
        batchReserve: {
          batchId: input.preorder_batch_id,
          quantity: input.quantity,
        },
        promoId: appliedPromotionId,
      });

      return toOrderDto(created, { includeCostPrice: false });
    },

    async createManualOrder(
      storeId: string,
      user: AuthUser,
      input: ManualOrderInput
    ): Promise<OrderDto> {
      await storeService.assertStoreOwner(storeId, user);
      const now = new Date().toISOString();
      const orderId = generateId("ord");
      const seq = (await orderRepo.countByStore(storeId)) + 1;
      const staging = createCheckoutStagingRepos({
        productRepo,
        batchRepo,
        promotionRepo,
      });

      const customer = await customerRepo.upsert({
        id: generateId("cust"),
        store_id: storeId,
        name: input.customer.name,
        phone: normalizePhone(input.customer.phone),
        email: input.customer.email || null,
        address: input.customer.address || null,
        created_at: now,
        updated_at: now,
      });

      let checkout;
      try {
        checkout = await executeCreateManualOrder(
          {
            productRepo: staging.productRepo,
            batchRepo: staging.batchRepo,
            orderRepo: staging.orderRepo,
            generateOrderItemId: () => generateId("oi"),
          },
          {
            orderId,
            storeId,
            customerId: customer.id,
            orderNumber: generateOrderNumber(seq),
            orderToken: generateOrderToken(28),
            orderType: input.order_type,
            preorderBatchId:
              input.order_type === "preorder"
                ? (input.preorder_batch_id ?? null)
                : null,
            items: input.items.map((i) => ({
              productId: i.product_id,
              variantId: i.variant_id,
              quantity: i.quantity,
            })),
            paymentPlan: input.payment_plan,
            shippingFeeAmount: input.shipping_fee ?? 0,
            markAsPaid: input.mark_as_paid,
            nowIso: now,
          }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const { order, updatedBatch } = checkout;
      const totalQty = order.items.reduce((sum, i) => sum + i.quantity, 0);
      const created = await orderRepo.createOrderAtomic({
        order: {
          id: order.id,
          store_id: order.storeId,
          customer_id: order.customerId,
          order_number: order.orderNumber,
          order_token: order.orderToken,
          order_type: order.orderType,
          preorder_batch_id: order.preorderBatchId,
          channel: input.channel,
          subtotal: order.subtotal.amount,
          promo_id: null,
          discount_amount: order.discountAmount.amount,
          shipping_fee: order.shippingFee.amount,
          total_amount: order.totalAmount.amount,
          payment_plan: order.paymentPlan,
          dp_amount_due: order.dpAmountDue.amount,
          status: order.status,
          notes: input.notes || null,
          created_at: now,
          updated_at: now,
        },
        items: order.items.map((item) => ({
          id: item.id,
          order_id: order.id,
          product_id: item.productId,
          variant_id: item.variantId,
          product_code_snapshot: staging.productCodes.get(item.productId) || null,
          product_name_snapshot: item.productNameSnapshot,
          variant_label_snapshot: item.variantLabelSnapshot,
          unit_price_snapshot: item.unitPriceSnapshot.amount,
          cost_price_snapshot: item.costPriceSnapshot.amount,
          quantity: item.quantity,
          line_total: item.lineTotal.amount,
        })),
        initialPayment: input.mark_as_paid
          ? {
              id: generateId("pay"),
              order_id: order.id,
              payment_stage: order.paymentPlan === "dp" ? "dp" : "full",
              amount:
                order.paymentPlan === "dp"
                  ? order.dpAmountDue.amount
                  : order.totalAmount.amount,
              proof_url: null,
              status: "verified",
              verified_by: user.id,
              verified_at: now,
              rejection_reason: null,
              created_at: now,
            }
          : null,
        stockDecrements:
          order.orderType === "ready_stock"
            ? order.items.map((item) => ({
                productId: item.productId,
                variantId: item.variantId,
                quantity: item.quantity,
              }))
            : undefined,
        batchReserve: updatedBatch
          ? { batchId: updatedBatch.id, quantity: totalQty }
          : null,
      });

      return toOrderDto(created, { includeCostPrice: true });
    },
  };
}
