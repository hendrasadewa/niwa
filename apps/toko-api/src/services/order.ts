import type {
  ChannelBreakdownDto,
  DiscountType,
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
import { TokoErrors } from "../errors";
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
import {
  calculateDiscountAmount,
  calculateDpAmount,
  isWithinWindow,
} from "../utils/pricing";
import { toOrderDto } from "./mappers";
import { createPromotionService } from "./promotion";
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
  const promotionService = createPromotionService({
    storeRepo,
    productRepo,
    promotionRepo,
  });

  async function resolveItemDiscount(
    storeId: string,
    productId: string,
    unitPrice: number
  ): Promise<number> {
    const promos = await promotionRepo.listByStore(storeId, { activeOnly: true });
    const now = new Date().toISOString();
    const match = promos.find(
      (p) =>
        p.type === "item_discount" &&
        p.target_product_id === productId &&
        p.is_active &&
        isWithinWindow(p.starts_at, p.ends_at, now)
    );
    if (!match) return unitPrice;
    const disc = calculateDiscountAmount(
      unitPrice,
      match.discount_type as DiscountType,
      match.discount_value
    );
    return Math.max(0, unitPrice - disc);
  }

  return {
    async checkoutReadyStock(
      storeSlug: string,
      input: ReadyStockCheckoutInput
    ): Promise<OrderDto> {
      const store = await storeService.getBySlug(storeSlug);
      const productIds = Array.from(new Set(input.items.map((i) => i.product_id)));
      const [prodRows, allVariants, legacyPrices] = await Promise.all([
        productRepo.findByIds(productIds),
        productRepo.listVariantsByProductIds(productIds),
        productRepo.listActivePricesForProducts(productIds),
      ]);
      const variantIds = allVariants.map((v) => v.id);
      const variantPrices =
        variantIds.length > 0
          ? await productRepo.listActivePricesForVariants(variantIds)
          : [];
      const prodMap = new Map(prodRows.map((p) => [p.id, p]));
      const variantMap = new Map(allVariants.map((v) => [v.id, v]));
      const defaultVariantByProduct = new Map<string, (typeof allVariants)[number]>();
      for (const v of allVariants) {
        if (!defaultVariantByProduct.has(v.product_id) || v.is_default) {
          defaultVariantByProduct.set(v.product_id, v);
        }
      }
      const variantPriceMap = new Map(
        variantPrices
          .filter((p) => p.variant_id)
          .map((p) => [p.variant_id!, p])
      );
      const legacyPriceMap = new Map(legacyPrices.map((p) => [p.product_id, p]));

      const now = new Date().toISOString();
      const orderId = generateId("ord");
      let subtotal = 0;
      const itemsToInsert: Array<{
        id: string;
        order_id: string;
        product_id: string;
        variant_id: string | null;
        product_code_snapshot: string | null;
        product_name_snapshot: string;
        variant_label_snapshot: string | null;
        unit_price_snapshot: number;
        cost_price_snapshot: number;
        quantity: number;
        line_total: number;
      }> = [];
      const stockDecrements: Array<{
        productId: string;
        variantId?: string | null;
        quantity: number;
      }> = [];

      for (const reqItem of input.items) {
        const product = prodMap.get(reqItem.product_id);
        if (!product || product.store_id !== store.id || !product.is_active) {
          throw TokoErrors.productNotFound();
        }
        if (product.type !== "ready_stock") {
          throw TokoErrors.productTypeMismatch("ready_stock");
        }

        const variant = reqItem.variant_id
          ? variantMap.get(reqItem.variant_id)
          : defaultVariantByProduct.get(product.id);
        if (
          reqItem.variant_id &&
          (!variant || variant.product_id !== product.id || !variant.is_active)
        ) {
          throw TokoErrors.variantNotFound();
        }

        const availableStock = variant ? variant.stock_qty : product.stock_qty;
        if (availableStock < reqItem.quantity) {
          const itemName = variant
            ? `${product.name} (${variant.label})`
            : product.name;
          throw TokoErrors.insufficientStock(itemName, availableStock);
        }

        const activePrice =
          (variant ? variantPriceMap.get(variant.id) : undefined) ??
          legacyPriceMap.get(product.id);
        const baseUnitPrice = activePrice?.price ?? 0;
        // Apply item discount if no voucher is stacked (non-stackable rule)
        const effectiveUnitPrice = input.voucher_code
          ? baseUnitPrice
          : await resolveItemDiscount(store.id, product.id, baseUnitPrice);
        const lineTotal = effectiveUnitPrice * reqItem.quantity;
        subtotal += lineTotal;

        itemsToInsert.push({
          id: generateId("oi"),
          order_id: orderId,
          product_id: product.id,
          variant_id: variant?.id ?? null,
          product_code_snapshot: product.product_code || null,
          product_name_snapshot: product.name,
          variant_label_snapshot: variant?.label ?? null,
          unit_price_snapshot: effectiveUnitPrice,
          cost_price_snapshot: activePrice?.cost_price ?? 0,
          quantity: reqItem.quantity,
          line_total: lineTotal,
        });
        stockDecrements.push({
          productId: product.id,
          variantId: variant?.id ?? null,
          quantity: reqItem.quantity,
        });
      }

      let promoId: string | null = null;
      let discountAmount = 0;
      if (input.voucher_code && input.voucher_code.trim().length > 0) {
        const validated = await promotionService.validateVoucher(store.id, {
          code: input.voucher_code,
          subtotal,
        });
        promoId = validated.promotion.id;
        discountAmount = validated.discount_amount;
      }

      const shippingFee = input.shipping_fee ?? 0;
      const totalAmount = Math.max(0, subtotal - discountAmount) + shippingFee;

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

      const seq = (await orderRepo.countByStore(store.id)) + 1;
      const created = await orderRepo.createOrderAtomic({
        order: {
          id: orderId,
          store_id: store.id,
          customer_id: customer.id,
          order_number: generateOrderNumber(seq),
          order_token: generateOrderToken(28),
          order_type: "ready_stock",
          preorder_batch_id: null,
          channel: "microsite",
          subtotal,
          promo_id: promoId,
          discount_amount: discountAmount,
          shipping_fee: shippingFee,
          total_amount: totalAmount,
          payment_plan: "full",
          dp_amount_due: 0,
          status: "pending_payment",
          notes: input.notes || null,
          created_at: now,
          updated_at: now,
        },
        items: itemsToInsert,
        stockDecrements,
        promoId,
      });

      return toOrderDto(created, { includeCostPrice: false });
    },

    async checkoutPreorder(
      storeSlug: string,
      input: PreorderCheckoutInput
    ): Promise<OrderDto> {
      const store = await storeService.getBySlug(storeSlug);
      const batch = await batchRepo.findById(input.preorder_batch_id);
      if (!batch || batch.store_id !== store.id) {
        throw TokoErrors.batchNotFound();
      }
      if (batch.status !== "open") {
        throw TokoErrors.batchClosed();
      }
      const remaining = Math.max(0, batch.max_quota - batch.reserved_qty);
      if (input.quantity > remaining) {
        throw TokoErrors.batchQuotaExceeded(remaining);
      }
      if (input.payment_plan === "dp" && !batch.allow_dp) {
        throw TokoErrors.dpNotAllowed();
      }

      const product = await productRepo.findById(batch.product_id);
      if (!product || !product.is_active) throw TokoErrors.productNotFound();

      const productVariantsList = await productRepo.listVariantsByProduct(
        product.id
      );
      const selectedVariant = input.variant_id
        ? productVariantsList.find(
            (v) => v.id === input.variant_id && v.is_active
          )
        : (productVariantsList.find((v) => v.is_default) ??
          productVariantsList[0]);
      if (input.variant_id && !selectedVariant) {
        throw TokoErrors.variantNotFound();
      }

      const activePrice = selectedVariant
        ? ((await productRepo.findActivePriceForVariant(selectedVariant.id)) ??
          (await productRepo.findActivePrice(product.id)))
        : await productRepo.findActivePrice(product.id);
      const baseUnitPrice = activePrice?.price ?? 0;
      const effectiveUnitPrice = input.voucher_code
        ? baseUnitPrice
        : await resolveItemDiscount(store.id, product.id, baseUnitPrice);

      const subtotal = effectiveUnitPrice * input.quantity;
      let promoId: string | null = null;
      let discountAmount = 0;
      if (input.voucher_code && input.voucher_code.trim().length > 0) {
        const validated = await promotionService.validateVoucher(store.id, {
          code: input.voucher_code,
          subtotal,
        });
        promoId = validated.promotion.id;
        discountAmount = validated.discount_amount;
      }

      const shippingFee = input.shipping_fee ?? 0;
      const totalAmount = Math.max(0, subtotal - discountAmount) + shippingFee;
      const dpAmountDue =
        input.payment_plan === "dp"
          ? calculateDpAmount(totalAmount, batch.dp_percentage ?? 50)
          : 0;

      const now = new Date().toISOString();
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

      const orderId = generateId("ord");
      const seq = (await orderRepo.countByStore(store.id)) + 1;
      const created = await orderRepo.createOrderAtomic({
        order: {
          id: orderId,
          store_id: store.id,
          customer_id: customer.id,
          order_number: generateOrderNumber(seq),
          order_token: generateOrderToken(28),
          order_type: "preorder",
          preorder_batch_id: batch.id,
          channel: "microsite",
          subtotal,
          promo_id: promoId,
          discount_amount: discountAmount,
          shipping_fee: shippingFee,
          total_amount: totalAmount,
          payment_plan: input.payment_plan,
          dp_amount_due: dpAmountDue,
          status: "pending_payment",
          notes: input.notes || null,
          created_at: now,
          updated_at: now,
        },
        items: [
          {
            id: generateId("oi"),
            order_id: orderId,
            product_id: product.id,
            variant_id: selectedVariant?.id ?? null,
            product_code_snapshot: product.product_code || null,
            product_name_snapshot: product.name,
            variant_label_snapshot: selectedVariant?.label ?? null,
            unit_price_snapshot: effectiveUnitPrice,
            cost_price_snapshot: activePrice?.cost_price ?? 0,
            quantity: input.quantity,
            line_total: subtotal,
          },
        ],
        batchReserve: { batchId: batch.id, quantity: input.quantity },
        promoId,
      });

      return toOrderDto(created, { includeCostPrice: false });
    },

    async createManualOrder(
      storeId: string,
      user: AuthUser,
      input: ManualOrderInput
    ): Promise<OrderDto> {
      await storeService.assertStoreOwner(storeId, user);
      const productIds = Array.from(new Set(input.items.map((i) => i.product_id)));
      const [prodRows, allVariants, legacyPrices] = await Promise.all([
        productRepo.findByIds(productIds),
        productRepo.listVariantsByProductIds(productIds),
        productRepo.listActivePricesForProducts(productIds),
      ]);
      const variantIds = allVariants.map((v) => v.id);
      const variantPrices =
        variantIds.length > 0
          ? await productRepo.listActivePricesForVariants(variantIds)
          : [];
      const prodMap = new Map(prodRows.map((p) => [p.id, p]));
      const variantMap = new Map(allVariants.map((v) => [v.id, v]));
      const defaultVariantByProduct = new Map<string, (typeof allVariants)[number]>();
      for (const v of allVariants) {
        if (!defaultVariantByProduct.has(v.product_id) || v.is_default) {
          defaultVariantByProduct.set(v.product_id, v);
        }
      }
      const variantPriceMap = new Map(
        variantPrices
          .filter((p) => p.variant_id)
          .map((p) => [p.variant_id!, p])
      );
      const legacyPriceMap = new Map(legacyPrices.map((p) => [p.product_id, p]));

      let batch: Awaited<ReturnType<PreorderBatchRepo["findById"]>> = null;
      if (input.order_type === "preorder" && input.preorder_batch_id) {
        batch = await batchRepo.findById(input.preorder_batch_id);
        if (!batch || batch.store_id !== storeId) {
          throw TokoErrors.batchNotFound();
        }
      }

      const now = new Date().toISOString();
      const orderId = generateId("ord");
      let subtotal = 0;
      let totalQty = 0;
      const itemsToInsert: Array<{
        id: string;
        order_id: string;
        product_id: string;
        variant_id: string | null;
        product_code_snapshot: string | null;
        product_name_snapshot: string;
        variant_label_snapshot: string | null;
        unit_price_snapshot: number;
        cost_price_snapshot: number;
        quantity: number;
        line_total: number;
      }> = [];
      const stockDecrements: Array<{
        productId: string;
        variantId?: string | null;
        quantity: number;
      }> = [];

      for (const reqItem of input.items) {
        const product = prodMap.get(reqItem.product_id);
        if (!product || product.store_id !== storeId) {
          throw TokoErrors.productNotFound();
        }
        if (product.type !== input.order_type) {
          throw TokoErrors.productTypeMismatch(input.order_type);
        }

        const variant = reqItem.variant_id
          ? variantMap.get(reqItem.variant_id)
          : defaultVariantByProduct.get(product.id);
        if (reqItem.variant_id && (!variant || variant.product_id !== product.id)) {
          throw TokoErrors.variantNotFound();
        }

        const availableStock = variant ? variant.stock_qty : product.stock_qty;
        if (
          input.order_type === "ready_stock" &&
          availableStock < reqItem.quantity
        ) {
          const itemName = variant
            ? `${product.name} (${variant.label})`
            : product.name;
          throw TokoErrors.insufficientStock(itemName, availableStock);
        }
        const activePrice =
          (variant ? variantPriceMap.get(variant.id) : undefined) ??
          legacyPriceMap.get(product.id);
        const unitPrice = activePrice?.price ?? 0;
        const lineTotal = unitPrice * reqItem.quantity;
        subtotal += lineTotal;
        totalQty += reqItem.quantity;
        itemsToInsert.push({
          id: generateId("oi"),
          order_id: orderId,
          product_id: product.id,
          variant_id: variant?.id ?? null,
          product_code_snapshot: product.product_code || null,
          product_name_snapshot: product.name,
          variant_label_snapshot: variant?.label ?? null,
          unit_price_snapshot: unitPrice,
          cost_price_snapshot: activePrice?.cost_price ?? 0,
          quantity: reqItem.quantity,
          line_total: lineTotal,
        });
        if (input.order_type === "ready_stock") {
          stockDecrements.push({
            productId: product.id,
            variantId: variant?.id ?? null,
            quantity: reqItem.quantity,
          });
        }
      }

      if (batch) {
        const remaining = Math.max(0, batch.max_quota - batch.reserved_qty);
        if (totalQty > remaining) {
          throw TokoErrors.batchQuotaExceeded(remaining);
        }
      }

      const shippingFee = input.shipping_fee ?? 0;
      const totalAmount = subtotal + shippingFee;
      const dpAmountDue =
        input.payment_plan === "dp"
          ? calculateDpAmount(totalAmount, batch?.dp_percentage ?? 50)
          : 0;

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

      const initialStatus: OrderStatus = input.mark_as_paid
        ? input.payment_plan === "dp"
          ? "dp_paid"
          : "paid"
        : "pending_payment";

      const seq = (await orderRepo.countByStore(storeId)) + 1;
      const created = await orderRepo.createOrderAtomic({
        order: {
          id: orderId,
          store_id: storeId,
          customer_id: customer.id,
          order_number: generateOrderNumber(seq),
          order_token: generateOrderToken(28),
          order_type: input.order_type,
          preorder_batch_id: batch?.id ?? null,
          channel: input.channel,
          subtotal,
          promo_id: null,
          discount_amount: 0,
          shipping_fee: shippingFee,
          total_amount: totalAmount,
          payment_plan: input.payment_plan,
          dp_amount_due: dpAmountDue,
          status: initialStatus,
          notes: input.notes || null,
          created_at: now,
          updated_at: now,
        },
        items: itemsToInsert,
        initialPayment: input.mark_as_paid
          ? {
              id: generateId("pay"),
              order_id: orderId,
              payment_stage: input.payment_plan === "dp" ? "dp" : "full",
              amount:
                input.payment_plan === "dp" ? dpAmountDue : totalAmount,
              proof_url: null,
              status: "verified",
              verified_by: user.id,
              verified_at: now,
              rejection_reason: null,
              created_at: now,
            }
          : null,
        stockDecrements:
          input.order_type === "ready_stock" ? stockDecrements : undefined,
        batchReserve: batch ? { batchId: batch.id, quantity: totalQty } : null,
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
      if (order.status === "cancelled" || order.status === "completed") {
        throw TokoErrors.invalidPaymentStage(
          "Payments cannot be submitted for completed or cancelled orders"
        );
      }

      if (order.payment_plan === "full" && input.payment_stage !== "full") {
        throw TokoErrors.invalidPaymentStage(
          "This order uses full payment upfront"
        );
      }
      if (order.payment_plan === "dp" && input.payment_stage === "full") {
        throw TokoErrors.invalidPaymentStage(
          "This order uses DP + Settlement payment stages"
        );
      }

      const expectedAmount =
        input.payment_stage === "dp"
          ? order.dp_amount_due
          : input.payment_stage === "settlement"
            ? Math.max(0, order.total_amount - order.dp_amount_due)
            : order.total_amount;

      await orderRepo.addPaymentProof({
        id: generateId("pay"),
        order_id: order.id,
        payment_stage: input.payment_stage,
        amount: input.amount ?? expectedAmount,
        proof_url: input.proof_url,
        status: "pending_verification",
        verified_by: null,
        verified_at: null,
        rejection_reason: null,
        created_at: new Date().toISOString(),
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
      if (payment.status !== "pending_verification") {
        throw TokoErrors.paymentAlreadyProcessed();
      }

      let nextOrderStatus: string | null = null;
      if (input.decision === "verified") {
        if (payment.payment_stage === "dp") {
          nextOrderStatus = "dp_paid";
        } else if (
          payment.payment_stage === "full" ||
          payment.payment_stage === "settlement"
        ) {
          nextOrderStatus =
            hydrated.order.order_type === "preorder" &&
            hydrated.order.status === "pending_payment"
              ? "in_production"
              : "paid";
        }
      }

      const updated = await orderRepo.processPaymentVerificationAtomic({
        paymentId: payment.id,
        orderId: hydrated.order.id,
        decision: input.decision,
        verifiedBy: user.id,
        verifiedAt: new Date().toISOString(),
        rejectionReason:
          input.decision === "rejected"
            ? (input.rejection_reason ?? "Payment proof rejected")
            : null,
        nextOrderStatus,
      });

      return toOrderDto(updated, { includeCostPrice: true });
    },

    async updateOrderStatus(
      storeId: string,
      orderId: string,
      user: AuthUser,
      nextStatus: OrderStatus
    ): Promise<OrderDto> {
      await storeService.assertStoreOwner(storeId, user);
      const hydrated = await orderRepo.findById(orderId);
      if (!hydrated || hydrated.order.store_id !== storeId) {
        throw TokoErrors.orderNotFound();
      }
      const currentStatus = hydrated.order.status;
      if (currentStatus === "cancelled" && nextStatus !== "cancelled") {
        throw TokoErrors.invalidOrderTransition(currentStatus, nextStatus);
      }

      const shouldRestore =
        nextStatus === "cancelled" && currentStatus !== "cancelled";
      const totalQty = hydrated.items.reduce((sum, i) => sum + i.quantity, 0);

      const updated = await orderRepo.updateOrderStatusAtomic({
        orderId: hydrated.order.id,
        status: nextStatus,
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
