import {
  createOrder,
  createOrderItem,
  createOrderPayment,
  OrderDomainError,
  type FulfillmentType,
  type Order,
  type OrderItem,
  type OrderPayment,
  type OrderRepository,
  type OrderStatus,
  type OrderType,
  type PaymentMethod,
  type PaymentPlan,
} from "@niwa/toko/domain/orders";
import {
  calculateBatchDpAmount,
  reserveBatchQuota,
  type PreorderBatch,
  type PreorderBatchRepository,
} from "@niwa/toko/domain/preorder-batches";
import {
  assertProductType,
  deductProductStock,
  findVariant,
  getDefaultVariant,
  type Product,
  type ProductRepository,
} from "@niwa/toko/domain/products";
import {
  applyItemDiscount,
  normalizeVoucherCode,
  PromotionDomainError,
  validateVoucherForSubtotal,
  type PromotionRepository,
} from "@niwa/toko/domain/promotions";
import { addMoney, createMoney } from "@niwa/toko/domain/shared";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface PosOrderItemInput {
  readonly productId: string;
  readonly variantId?: string | null;
  readonly quantity: number;
}

export interface CreatePosOrderCommand {
  readonly orderId: string;
  readonly paymentId: string;
  readonly storeId: string;
  readonly customerId: string;
  readonly verifiedBy: string;
  readonly orderNumber: string;
  readonly orderToken: string;
  readonly clientOrderId: string;
  readonly orderType?: OrderType;
  readonly preorderBatchId?: string | null;
  readonly paymentPlan?: PaymentPlan;
  readonly items: readonly PosOrderItemInput[];
  readonly paymentMethod: PaymentMethod;
  readonly amountTendered?: number | null;
  readonly voucherCode?: string | null;
  readonly allowOfflineOversell?: boolean;
  readonly soldAt?: string;
}

export interface CreatePosOrderDeps {
  readonly productRepo: ProductRepository;
  readonly batchRepo?: PreorderBatchRepository;
  readonly promotionRepo: PromotionRepository;
  readonly orderRepo: OrderRepository;
  readonly generateOrderItemId: () => string;
}

export interface CreatePosOrderResult {
  readonly order: Order;
  readonly payment: OrderPayment;
  readonly updatedProducts: readonly Product[];
  readonly updatedBatch: PreorderBatch | null;
  readonly appliedPromotionId: string | null;
  readonly stockWarnings: readonly string[];
}

export async function executeCreatePosOrder(
  deps: CreatePosOrderDeps,
  command: CreatePosOrderCommand
): Promise<CreatePosOrderResult> {
  const soldAt = command.soldAt ?? new Date().toISOString();
  const orderType: OrderType = command.orderType ?? "ready_stock";
  const paymentPlan: PaymentPlan =
    orderType === "preorder" ? (command.paymentPlan ?? "full") : "full";
  const hasVoucher = Boolean(command.voucherCode?.trim());
  const activePromos = hasVoucher
    ? []
    : await deps.promotionRepo.listActiveByStore(command.storeId);

  const productCache = new Map<string, Product>();
  const orderItems: OrderItem[] = [];
  const stockWarnings: string[] = [];
  let subtotal = createMoney(0);
  let totalQty = 0;

  for (const reqItem of command.items) {
    let product = productCache.get(reqItem.productId);
    if (!product) {
      const loaded = await deps.productRepo.findById(reqItem.productId);
      if (!loaded || loaded.storeId !== command.storeId) {
        throw new ApplicationError(
          "PRODUCT_NOT_FOUND",
          `Product "${reqItem.productId}" not found`
        );
      }
      product = loaded;
    }

    assertProductType(product, orderType);

    const variant = reqItem.variantId
      ? findVariant(product, reqItem.variantId)
      : getDefaultVariant(product);
    if (!variant) {
      throw new ApplicationError(
        "VARIANT_NOT_FOUND",
        `Variant "${reqItem.variantId ?? "default"}" not found on product "${product.id}"`
      );
    }

    if (orderType === "ready_stock") {
      if (command.allowOfflineOversell && variant.stock < reqItem.quantity) {
        stockWarnings.push(
          `SKU ${variant.sku}: sold ${reqItem.quantity} offline, only ${variant.stock} left in server stock`
        );
      }

      product = deductProductStock(product, variant.id, reqItem.quantity, {
        allowOversell: command.allowOfflineOversell,
      });
      productCache.set(product.id, product);
    }

    const effectiveUnitPrice = hasVoucher
      ? variant.price
      : applyItemDiscount(activePromos, product.id, variant.price, soldAt);

    const item = createOrderItem({
      id: deps.generateOrderItemId(),
      productId: product.id,
      variantId: variant.id,
      productNameSnapshot: product.name,
      variantLabelSnapshot: variant.label,
      unitPriceSnapshot: effectiveUnitPrice,
      costPriceSnapshot: variant.costPrice,
      quantity: reqItem.quantity,
    });
    orderItems.push(item);
    subtotal = addMoney(subtotal, item.lineTotal);
    totalQty += reqItem.quantity;
  }

  let updatedBatch: PreorderBatch | null = null;
  if (orderType === "preorder") {
    if (!command.preorderBatchId || !deps.batchRepo) {
      throw new ApplicationError(
        "PREORDER_BATCH_NOT_FOUND",
        "An active pre-order batch is required for pre-order POS sales"
      );
    }
    const batch = await deps.batchRepo.findById(command.preorderBatchId);
    if (!batch || batch.storeId !== command.storeId) {
      throw new ApplicationError(
        "PREORDER_BATCH_NOT_FOUND",
        `Pre-order batch "${command.preorderBatchId}" not found`
      );
    }
    updatedBatch = reserveBatchQuota(batch, totalQty, soldAt);
  }

  let appliedPromotionId: string | null = null;
  let discountAmount = createMoney(0);

  if (hasVoucher && command.voucherCode) {
    const code = normalizeVoucherCode(command.voucherCode);
    const promo = await deps.promotionRepo.findVoucherByCode(
      command.storeId,
      code
    );
    if (!promo) {
      throw new PromotionDomainError(
        "VOUCHER_INACTIVE",
        "Voucher code is invalid or inactive"
      );
    }
    discountAmount = validateVoucherForSubtotal(promo, subtotal, soldAt);
    appliedPromotionId = promo.id;
  }

  const totalAmount = createMoney(
    Math.max(0, subtotal.amount - discountAmount.amount)
  );

  const dpAmountDue =
    orderType === "preorder" && paymentPlan === "dp" && updatedBatch
      ? calculateBatchDpAmount(updatedBatch, totalAmount)
      : createMoney(0);

  const amountDueNow =
    orderType === "preorder" && paymentPlan === "dp"
      ? dpAmountDue
      : totalAmount;

  let amountTenderedMoney = createMoney(amountDueNow.amount);
  let changeAmountMoney = createMoney(0);

  if (command.paymentMethod === "cash") {
    const tendered = command.amountTendered ?? amountDueNow.amount;
    if (!Number.isInteger(tendered) || tendered < amountDueNow.amount) {
      throw new OrderDomainError(
        "INSUFFICIENT_PAYMENT_TENDERED",
        `Cash tendered (${tendered}) is less than amount due (${amountDueNow.amount})`
      );
    }
    amountTenderedMoney = createMoney(tendered);
    changeAmountMoney = createMoney(tendered - amountDueNow.amount);
  }

  const payment = createOrderPayment({
    id: command.paymentId,
    stage: paymentPlan === "dp" ? "dp" : "full",
    method: command.paymentMethod,
    amount: amountDueNow,
    amountTendered: amountTenderedMoney,
    changeAmount: changeAmountMoney,
    proofUrl: null,
    status: "verified",
    verifiedBy: command.verifiedBy,
    verifiedAt: soldAt,
    rejectionReason: null,
    createdAt: soldAt,
  });

  const fulfillmentType: FulfillmentType =
    orderType === "preorder" ? "undecided" : "in_person";
  const initialStatus: OrderStatus =
    orderType === "preorder"
      ? paymentPlan === "dp"
        ? "dp_paid"
        : "in_production"
      : "completed";

  const order = createOrder({
    id: command.orderId,
    storeId: command.storeId,
    customerId: command.customerId,
    orderNumber: command.orderNumber,
    orderToken: command.orderToken,
    clientOrderId: command.clientOrderId,
    orderType,
    fulfillmentType,
    preorderBatchId: updatedBatch?.id ?? null,
    items: orderItems,
    payments: [payment],
    discountAmount,
    shippingFee: createMoney(0),
    paymentPlan,
    dpAmountDue,
    status: initialStatus,
  });

  const updatedProducts = Array.from(productCache.values());
  for (const product of updatedProducts) {
    await deps.productRepo.save(product);
  }
  if (updatedBatch && deps.batchRepo) {
    await deps.batchRepo.save(updatedBatch);
  }
  await deps.orderRepo.save(order);

  return {
    order,
    payment,
    updatedProducts,
    updatedBatch,
    appliedPromotionId,
    stockWarnings,
  };
}
