import {
  createOrder,
  createOrderItem,
  type Order,
  type OrderRepository,
  type PaymentPlan,
} from "@niwa/toko/domain/orders";
import {
  calculateBatchDpAmount,
  reserveBatchQuota,
  type PreorderBatch,
  type PreorderBatchRepository,
} from "@niwa/toko/domain/preorder-batches";
import {
  findVariant,
  getDefaultVariant,
  type ProductRepository,
} from "@niwa/toko/domain/products";
import {
  applyItemDiscount,
  normalizeVoucherCode,
  PromotionDomainError,
  validateVoucherForSubtotal,
  type PromotionRepository,
} from "@niwa/toko/domain/promotions";
import { createMoney } from "@niwa/toko/domain/shared";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface CheckoutPreorderCommand {
  readonly orderId: string;
  readonly storeId: string;
  readonly customerId: string;
  readonly orderNumber: string;
  readonly orderToken: string;
  readonly preorderBatchId: string;
  readonly variantId?: string | null;
  readonly quantity: number;
  readonly paymentPlan: PaymentPlan;
  readonly voucherCode?: string | null;
  readonly shippingFeeAmount?: number;
  readonly nowIso?: string;
}

export interface CheckoutPreorderDeps {
  readonly batchRepo: PreorderBatchRepository;
  readonly productRepo: ProductRepository;
  readonly promotionRepo: PromotionRepository;
  readonly orderRepo: OrderRepository;
  readonly generateOrderItemId: () => string;
}

export interface CheckoutPreorderResult {
  readonly order: Order;
  readonly updatedBatch: PreorderBatch;
  readonly appliedPromotionId: string | null;
}

export async function executeCheckoutPreorder(
  deps: CheckoutPreorderDeps,
  command: CheckoutPreorderCommand
): Promise<CheckoutPreorderResult> {
  const nowIso = command.nowIso ?? new Date().toISOString();

  const batch = await deps.batchRepo.findById(command.preorderBatchId);
  if (!batch || batch.storeId !== command.storeId) {
    throw new ApplicationError(
      "PREORDER_BATCH_NOT_FOUND",
      `Pre-order batch "${command.preorderBatchId}" not found`
    );
  }

  // Reserve quota & verify open window
  const updatedBatch = reserveBatchQuota(batch, command.quantity, nowIso);
  if (command.paymentPlan === "dp") {
    calculateBatchDpAmount(updatedBatch, createMoney(1));
  }

  const product = await deps.productRepo.findById(batch.productId);
  if (!product || product.storeId !== command.storeId || !product.isActive) {
    throw new ApplicationError(
      "PRODUCT_NOT_FOUND",
      `Product "${batch.productId}" not found`
    );
  }

  const variant = command.variantId
    ? findVariant(product, command.variantId)
    : getDefaultVariant(product);
  if (!variant || !variant.isActive) {
    throw new ApplicationError(
      "VARIANT_NOT_FOUND",
      `Variant "${command.variantId ?? "default"}" not found on product "${product.id}"`
    );
  }

  const hasVoucher = Boolean(command.voucherCode?.trim());
  const effectiveUnitPrice = hasVoucher
    ? variant.price
    : applyItemDiscount(
        await deps.promotionRepo.listActiveByStore(command.storeId),
        product.id,
        variant.price,
        nowIso
      );

  const item = createOrderItem({
    id: deps.generateOrderItemId(),
    productId: product.id,
    variantId: variant.id,
    productNameSnapshot: product.name,
    variantLabelSnapshot: variant.label,
    unitPriceSnapshot: effectiveUnitPrice,
    costPriceSnapshot: variant.costPrice,
    quantity: command.quantity,
  });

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
    discountAmount = validateVoucherForSubtotal(promo, item.lineTotal, nowIso);
    appliedPromotionId = promo.id;
  }

  const shippingFee = createMoney(command.shippingFeeAmount ?? 0);
  const netTotal = createMoney(
    Math.max(0, item.lineTotal.amount - discountAmount.amount) +
      shippingFee.amount
  );
  const dpAmountDue =
    command.paymentPlan === "dp"
      ? calculateBatchDpAmount(updatedBatch, netTotal)
      : createMoney(0);

  const order = createOrder({
    id: command.orderId,
    storeId: command.storeId,
    customerId: command.customerId,
    orderNumber: command.orderNumber,
    orderToken: command.orderToken,
    orderType: "preorder",
    preorderBatchId: batch.id,
    items: [item],
    discountAmount,
    shippingFee,
    paymentPlan: command.paymentPlan,
    dpAmountDue,
  });

  await deps.batchRepo.save(updatedBatch);
  await deps.orderRepo.save(order);

  return { order, updatedBatch, appliedPromotionId };
}
