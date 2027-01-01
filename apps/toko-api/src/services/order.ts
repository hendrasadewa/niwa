import {
  executeCheckoutPreorder,
  executeCheckoutReadyStock,
  executeCreateManualOrder,
} from "@niwa/toko/application";
import {
  submitPaymentProof,
  transitionOrderStatus,
  verifyOrderPayment,
} from "@niwa/toko/domain/orders";
import { createMoney } from "@niwa/toko/domain/shared";
import type {
  ChannelBreakdownDto,
  ManualOrderInput,
  OrderChannel,
  OrderDto,
  OrderStatus,
  PreorderCheckoutInput,
  ProductSalesBreakdownDto,
  ReadyStockCheckoutInput,
  SalesReportDto,
  SubmitPaymentProofInput,
  VerifyPaymentInput,
} from "@niwa/toko-validators";
import { createCheckoutStagingRepos } from "../adapters/checkout-staging";
import { toDomainOrder } from "../adapters/order-repository";
import { TokoErrors } from "../errors";
import { mapTokoDomainError } from "../errors/map-domain-error";
import type { CustomerRepo } from "../repositories/customer";
import type { OrderRepo } from "../repositories/order";
import type { PreorderBatchRepo } from "../repositories/preorder-batch";
import type { ProductRepo } from "../repositories/product";
import type { PromotionRepo } from "../repositories/promotion";
import type { StoreRepo } from "../repositories/store";
import type { AuthUser } from "../types/auth";
import {
  generateId,
  generateOrderNumber,
  generateOrderToken,
  normalizePhone,
} from "../utils/id";
import { toOrderDto } from "./mappers";
import { createStoreService } from "./store";

const REVENUE_STATUSES = new Set<string>([
  "paid",
  "in_production",
  "ready_to_ship",
  "completed",
]);

export function createOrderService(deps: {
  storeRepo: StoreRepo;
  productRepo: ProductRepo;
  batchRepo: PreorderBatchRepo;
  promotionRepo: PromotionRepo;
  customerRepo: CustomerRepo;
  orderRepo: OrderRepo;
}) {
  const {
    storeRepo,
    productRepo,
    batchRepo,
    promotionRepo,
    customerRepo,
    orderRepo,
  } = deps;
  const storeService = createStoreService({ storeRepo });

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

    async getPublicOrderByToken(
      storeSlug: string,
      orderToken: string
    ): Promise<OrderDto> {
      const store = await storeService.getBySlug(storeSlug);
      const hydrated = await orderRepo.findByStoreAndToken(
        store.id,
        orderToken
      );
      if (!hydrated) throw TokoErrors.orderNotFound();
      return toOrderDto(hydrated, { includeCostPrice: false });
    },

    async submitPublicPaymentProof(
      storeSlug: string,
      orderToken: string,
      input: SubmitPaymentProofInput
    ): Promise<OrderDto> {
      const store = await storeService.getBySlug(storeSlug);
      const hydrated = await orderRepo.findByStoreAndToken(
        store.id,
        orderToken
      );
      if (!hydrated) throw TokoErrors.orderNotFound();

      const { order } = hydrated;
      let submitted;
      try {
        const domainOrder = toDomainOrder(hydrated);
        submitted = submitPaymentProof(domainOrder, {
          paymentId: generateId("pay"),
          stage: input.payment_stage,
          amount:
            input.amount !== undefined ? createMoney(input.amount) : undefined,
          proofUrl: input.proof_url,
          createdAt: new Date().toISOString(),
        });
      } catch (err) {
        mapTokoDomainError(err);
      }

      await orderRepo.addPaymentProof({
        id: submitted.payment.id,
        order_id: order.id,
        payment_stage: submitted.payment.stage,
        amount: submitted.payment.amount.amount,
        proof_url: submitted.payment.proofUrl,
        status: submitted.payment.status,
        verified_by: submitted.payment.verifiedBy,
        verified_at: submitted.payment.verifiedAt,
        rejection_reason: submitted.payment.rejectionReason,
        created_at: submitted.payment.createdAt,
      });

      const refreshed = await orderRepo.findById(order.id);
      return toOrderDto(refreshed!, { includeCostPrice: false });
    },

    async listAdminOrders(
      storeId: string,
      user: AuthUser,
      opts?: { status?: string }
    ): Promise<OrderDto[]> {
      await storeService.assertStoreOwner(storeId, user);
      const rows = await orderRepo.listByStore(storeId, opts);
      return rows.map((r) => toOrderDto(r, { includeCostPrice: true }));
    },

    async verifyPayment(
      storeId: string,
      paymentId: string,
      user: AuthUser,
      input: VerifyPaymentInput
    ): Promise<OrderDto> {
      await storeService.assertStoreOwner(storeId, user);
      const payment = await orderRepo.findPaymentById(paymentId);
      if (!payment) throw TokoErrors.paymentNotFound();

      const hydrated = await orderRepo.findById(payment.order_id);
      if (!hydrated || hydrated.order.store_id !== storeId) {
        throw TokoErrors.orderNotFound();
      }
      const verifiedAt = new Date().toISOString();
      let verification;
      try {
        const domainOrder = toDomainOrder(hydrated);
        verification = verifyOrderPayment(domainOrder, {
          paymentId: payment.id,
          decision: input.decision,
          verifiedBy: user.id,
          verifiedAt,
          rejectionReason: input.rejection_reason,
        });
      } catch (err) {
        mapTokoDomainError(err);
      }

      const updated = await orderRepo.processPaymentVerificationAtomic({
        paymentId: payment.id,
        orderId: hydrated.order.id,
        decision: input.decision,
        verifiedBy: user.id,
        verifiedAt,
        rejectionReason:
          input.decision === "rejected"
            ? (input.rejection_reason ?? "Payment proof rejected")
            : null,
        nextOrderStatus: verification.nextOrderStatus,
      });

      return toOrderDto(updated, { includeCostPrice: true });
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

    async getSalesReport(
      storeId: string,
      user: AuthUser
    ): Promise<SalesReportDto> {
      await storeService.assertStoreOwner(storeId, user);
      const allOrders = await orderRepo.listByStore(storeId);

      let grossRevenue = 0;
      let totalCogs = 0;
      let verifiedOrders = 0;
      let pendingVerificationPayments = 0;

      const channelMap = new Map<OrderChannel, ChannelBreakdownDto>();
      const productMap = new Map<string, ProductSalesBreakdownDto>();

      for (const h of allOrders) {
        for (const p of h.payments) {
          if (p.status === "pending_verification") {
            pendingVerificationPayments++;
          }
        }

        if (!REVENUE_STATUSES.has(h.order.status)) continue;

        verifiedOrders++;
        const orderRevenue = Math.max(
          0,
          h.order.total_amount - h.order.shipping_fee
        );
        const orderCogs = h.items.reduce(
          (sum, i) => sum + i.cost_price_snapshot * i.quantity,
          0
        );
        const orderMargin = orderRevenue - orderCogs;

        grossRevenue += orderRevenue;
        totalCogs += orderCogs;

        const ch = h.order.channel as OrderChannel;
        const chEntry = channelMap.get(ch) ?? {
          channel: ch,
          order_count: 0,
          gross_revenue: 0,
          total_cogs: 0,
          gross_margin: 0,
        };
        chEntry.order_count += 1;
        chEntry.gross_revenue += orderRevenue;
        chEntry.total_cogs += orderCogs;
        chEntry.gross_margin += orderMargin;
        channelMap.set(ch, chEntry);

        for (const item of h.items) {
          const itemCogs = item.cost_price_snapshot * item.quantity;
          const pEntry = productMap.get(item.product_id) ?? {
            product_id: item.product_id,
            product_name: item.product_name_snapshot,
            units_sold: 0,
            gross_revenue: 0,
            total_cogs: 0,
            gross_margin: 0,
          };
          pEntry.units_sold += item.quantity;
          pEntry.gross_revenue += item.line_total;
          pEntry.total_cogs += itemCogs;
          pEntry.gross_margin += item.line_total - itemCogs;
          productMap.set(item.product_id, pEntry);
        }
      }

      const grossMargin = grossRevenue - totalCogs;
      const marginPercentage =
        grossRevenue > 0 ? Math.round((grossMargin / grossRevenue) * 1000) / 10 : 0;

      return {
        total_orders: allOrders.length,
        verified_orders: verifiedOrders,
        pending_verification_payments: pendingVerificationPayments,
        gross_revenue: grossRevenue,
        total_cogs: totalCogs,
        gross_margin: grossMargin,
        margin_percentage: marginPercentage,
        by_channel: Array.from(channelMap.values()),
        by_product: Array.from(productMap.values()).sort(
          (a, b) => b.gross_revenue - a.gross_revenue
        ),
      };
    },
  };
}

export type OrderService = ReturnType<typeof createOrderService>;
