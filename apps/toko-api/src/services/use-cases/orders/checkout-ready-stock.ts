import {
  createOrder,
  createOrderItem,
  type Order,
  type OrderItem,
  type OrderRepository,
} from "@niwa/toko/domain/orders";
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

export interface CheckoutReadyStockItemInput {
  readonly productId: string;
  readonly variantId?: string | null;
  readonly quantity: number;
}

export interface CheckoutReadyStockCommand {
  readonly orderId: string;
  readonly storeId: string;
  readonly customerId: string;
  readonly orderNumber: string;
  readonly orderToken: string;
  readonly items: readonly CheckoutReadyStockItemInput[];
  readonly voucherCode?: string | null;
  readonly shippingFeeAmount?: number;
  readonly nowIso?: string;
}

export interface CheckoutReadyStockDeps {
  readonly productRepo: ProductRepository;
  readonly promotionRepo: PromotionRepository;
  readonly orderRepo: OrderRepository;
  readonly generateOrderItemId: () => string;
}

export interface CheckoutReadyStockResult {
  readonly order: Order;
  readonly updatedProducts: readonly Product[];
  readonly appliedPromotionId: string | null;
}

export async function executeCheckoutReadyStock(
  deps: CheckoutReadyStockDeps,
  command: CheckoutReadyStockCommand
): Promise<CheckoutReadyStockResult> {
  const nowIso = command.nowIso ?? new Date().toISOString();
  const hasVoucher = Boolean(command.voucherCode?.trim());
  const activePromos = hasVoucher
    ? []
    : await deps.promotionRepo.listActiveByStore(command.storeId);

  const productCache = new Map<string, Product>();
  const orderItems: OrderItem[] = [];
  let subtotal = createMoney(0);

  for (const reqItem of command.items) {
    let product = productCache.get(reqItem.productId);
    if (!product) {
      const loaded = await deps.productRepo.findById(reqItem.productId);
      if (!loaded || loaded.storeId !== command.storeId || !loaded.isActive) {
        throw new ApplicationError(
          "PRODUCT_NOT_FOUND",
          `Product "${reqItem.productId}" not found`
        );
      }
      product = loaded;
    }

    assertProductType(product, "ready_stock");

    const variant = reqItem.variantId
      ? findVariant(product, reqItem.variantId)
      : getDefaultVariant(product);
    if (!variant || !variant.isActive) {
      throw new ApplicationError(
        "VARIANT_NOT_FOUND",
        `Variant "${reqItem.variantId ?? "default"}" not found on product "${product.id}"`
      );
    }

    // Deduct stock through the Product Aggregate Root (guards cumulative qty too)
    product = deductProductStock(product, variant.id, reqItem.quantity);
    productCache.set(product.id, product);

    // Non-stackable discount rule: apply item discount only when no voucher is used
    const effectiveUnitPrice = hasVoucher
      ? variant.price
      : applyItemDiscount(activePromos, product.id, variant.price, nowIso);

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
    discountAmount = validateVoucherForSubtotal(promo, subtotal, nowIso);
    appliedPromotionId = promo.id;
  }

  const order = createOrder({
    id: command.orderId,
    storeId: command.storeId,
    customerId: command.customerId,
    orderNumber: command.orderNumber,
    orderToken: command.orderToken,
    orderType: "ready_stock",
    items: orderItems,
    discountAmount,
    shippingFee: createMoney(command.shippingFeeAmount ?? 0),
    paymentPlan: "full",
  });

  const updatedProducts = Array.from(productCache.values());
  for (const product of updatedProducts) {
    await deps.productRepo.save(product);
  }
  await deps.orderRepo.save(order);

  return { order, updatedProducts, appliedPromotionId };
}
