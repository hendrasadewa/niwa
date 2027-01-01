import {
  createOrder,
  createOrderItem,
  type FulfillmentType,
  type Order,
  type OrderItem,
  type OrderRepository,
  type OrderStatus,
  type OrderType,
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
  calculateDiscount,
  createDiscount,
} from "@niwa/toko/domain/promotions";
import { addMoney, createMoney } from "@niwa/toko/domain/shared";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface ManualOrderItemInput {
  readonly productId: string;
  readonly variantId?: string | null;
  readonly quantity: number;
}

export interface CreateManualOrderCommand {
  readonly orderId: string;
  readonly storeId: string;
  readonly customerId: string;
  readonly orderNumber: string;
  readonly orderToken: string;
  readonly orderType: OrderType;
  readonly fulfillmentType?: FulfillmentType;
  readonly preorderBatchId?: string | null;
  readonly items: readonly ManualOrderItemInput[];
  readonly paymentPlan: PaymentPlan;
  readonly shippingFeeAmount?: number;
  readonly markAsPaid?: boolean;
  readonly nowIso?: string;
}

export interface CreateManualOrderDeps {
  readonly productRepo: ProductRepository;
  readonly batchRepo: PreorderBatchRepository;
  readonly orderRepo: OrderRepository;
  readonly generateOrderItemId: () => string;
}

export interface CreateManualOrderResult {
  readonly order: Order;
  readonly updatedProducts: readonly Product[];
  readonly updatedBatch: PreorderBatch | null;
}

export async function executeCreateManualOrder(
  deps: CreateManualOrderDeps,
  command: CreateManualOrderCommand
): Promise<CreateManualOrderResult> {
  const nowIso = command.nowIso ?? new Date().toISOString();
  const productCache = new Map<string, Product>();
  const orderItems: OrderItem[] = [];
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

    assertProductType(product, command.orderType);

    const variant = reqItem.variantId
      ? findVariant(product, reqItem.variantId)
      : getDefaultVariant(product);
    if (!variant) {
      throw new ApplicationError(
        "VARIANT_NOT_FOUND",
        `Variant "${reqItem.variantId ?? "default"}" not found on product "${product.id}"`
      );
    }

    if (command.orderType === "ready_stock") {
      product = deductProductStock(product, variant.id, reqItem.quantity);
      productCache.set(product.id, product);
    }

    const item = createOrderItem({
      id: deps.generateOrderItemId(),
      productId: product.id,
      variantId: variant.id,
      productNameSnapshot: product.name,
      variantLabelSnapshot: variant.label,
      unitPriceSnapshot: variant.price,
      costPriceSnapshot: variant.costPrice,
      quantity: reqItem.quantity,
    });
    orderItems.push(item);
    subtotal = addMoney(subtotal, item.lineTotal);
    totalQty += reqItem.quantity;
  }

  let updatedBatch: PreorderBatch | null = null;
  if (command.preorderBatchId) {
    const batch = await deps.batchRepo.findById(command.preorderBatchId);
    if (!batch || batch.storeId !== command.storeId) {
      throw new ApplicationError(
        "PREORDER_BATCH_NOT_FOUND",
        `Pre-order batch "${command.preorderBatchId}" not found`
      );
    }
    updatedBatch = reserveBatchQuota(batch, totalQty, nowIso);
  }

  const shippingFee = createMoney(command.shippingFeeAmount ?? 0);
  const totalAmount = addMoney(subtotal, shippingFee);
  const dpAmountDue =
    command.paymentPlan === "dp"
      ? updatedBatch && updatedBatch.allowDp
        ? calculateBatchDpAmount(updatedBatch, totalAmount)
        : calculateDiscount(
            createDiscount("percentage", updatedBatch?.dpPercentage ?? 50),
            totalAmount
          )
      : createMoney(0);

  const initialStatus: OrderStatus = command.markAsPaid
    ? command.paymentPlan === "dp"
      ? "dp_paid"
      : "paid"
    : "pending_payment";

  const order = createOrder({
    id: command.orderId,
    storeId: command.storeId,
    customerId: command.customerId,
    orderNumber: command.orderNumber,
    orderToken: command.orderToken,
    orderType: command.orderType,
    fulfillmentType:
      command.fulfillmentType ??
      (command.orderType === "preorder" ? "undecided" : "shipping"),
    preorderBatchId: command.preorderBatchId ?? null,
    items: orderItems,
    shippingFee,
    paymentPlan: command.paymentPlan,
    dpAmountDue,
    status: initialStatus,
  });

  const updatedProducts = Array.from(productCache.values());
  for (const product of updatedProducts) {
    await deps.productRepo.save(product);
  }
  if (updatedBatch) {
    await deps.batchRepo.save(updatedBatch);
  }
  await deps.orderRepo.save(order);

  return { order, updatedProducts, updatedBatch };
}
