import type { Context } from "hono";
import { createCustomerRepo } from "../../repositories/customer";
import { createOrderRepo } from "../../repositories/order";
import { createPreorderBatchRepo } from "../../repositories/preorder-batch";
import { createProductRepo } from "../../repositories/product";
import { createProductAuditRepo } from "../../repositories/product-audit";
import { createProductTypeRepo } from "../../repositories/product-type";
import { createPromotionRepo } from "../../repositories/promotion";
import { createShipmentRepo } from "../../repositories/shipment";
import { createStoreRepo } from "../../repositories/store";
import { createOrderService } from "../../services/order";
import { createPreorderBatchService } from "../../services/preorder-batch";
import { createProductService } from "../../services/product";
import { createProductTypeService } from "../../services/product-type";
import { createPromotionService } from "../../services/promotion";
import { createShipmentService } from "../../services/shipment";
import { createStoreService } from "../../services/store";
import type { AppEnv } from "../../types/env";

export function getAdminServices(c: Context<AppEnv>) {
  const db = c.get("db");
  const storeRepo = createStoreRepo(db);
  const productRepo = createProductRepo(db);
  const productTypeRepo = createProductTypeRepo(db);
  const productAuditRepo = createProductAuditRepo(db);
  const batchRepo = createPreorderBatchRepo(db);
  const promotionRepo = createPromotionRepo(db);
  const customerRepo = createCustomerRepo(db);
  const orderRepo = createOrderRepo(db);
  const shipmentRepo = createShipmentRepo(db);

  return {
    storeService: createStoreService({ storeRepo }),
    shipmentService: createShipmentService({
      storeRepo,
      orderRepo,
      shipmentRepo,
    }),
    productTypeService: createProductTypeService({
      storeRepo,
      productTypeRepo,
    }),
    productService: createProductService({
      storeRepo,
      productRepo,
      productTypeRepo,
      productAuditRepo,
      promotionRepo,
    }),
    batchService: createPreorderBatchService({
      storeRepo,
      productRepo,
      promotionRepo,
      batchRepo,
    }),
    promotionService: createPromotionService({
      storeRepo,
      productRepo,
      promotionRepo,
    }),
    orderService: createOrderService({
      storeRepo,
      productRepo,
      batchRepo,
      promotionRepo,
      customerRepo,
      orderRepo,
    }),
  };
}
