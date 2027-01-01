import type { CustomerRepo } from "../../repositories/customer";
import type { OrderRepo } from "../../repositories/order";
import type { PreorderBatchRepo } from "../../repositories/preorder-batch";
import type { ProductRepo } from "../../repositories/product";
import type { PromotionRepo } from "../../repositories/promotion";
import type { StoreRepo } from "../../repositories/store";
import { createStoreService } from "../store";
import { createOrderCheckoutMethods } from "./checkout";
import { createOrderFulfillmentMethods } from "./fulfillment";
import { createOrderPaymentMethods } from "./payments";
import { createOrderReportMethods } from "./reports";

export function createOrderService(deps: {
  storeRepo: StoreRepo;
  productRepo: ProductRepo;
  batchRepo: PreorderBatchRepo;
  promotionRepo: PromotionRepo;
  customerRepo: CustomerRepo;
  orderRepo: OrderRepo;
}) {
  const storeService = createStoreService({ storeRepo: deps.storeRepo });

  return {
    ...createOrderCheckoutMethods({
      storeService,
      productRepo: deps.productRepo,
      batchRepo: deps.batchRepo,
      promotionRepo: deps.promotionRepo,
      customerRepo: deps.customerRepo,
      orderRepo: deps.orderRepo,
    }),
    ...createOrderPaymentMethods({
      storeService,
      orderRepo: deps.orderRepo,
    }),
    ...createOrderFulfillmentMethods({
      storeService,
      orderRepo: deps.orderRepo,
    }),
    ...createOrderReportMethods({
      storeService,
      orderRepo: deps.orderRepo,
    }),
  };
}

export type OrderService = ReturnType<typeof createOrderService>;
