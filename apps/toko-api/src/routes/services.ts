import type { Context } from "hono";
import { createCustomerRepo } from "../repositories/customer";
import { createOrderRepo } from "../repositories/order";
import { createPreorderBatchRepo } from "../repositories/preorder-batch";
import { createProductRepo } from "../repositories/product";
import { createProductAuditRepo } from "../repositories/product-audit";
import { createProductTypeRepo } from "../repositories/product-type";
import { createPromotionRepo } from "../repositories/promotion";
import { createShipmentRepo } from "../repositories/shipment";
import { createStoreRepo } from "../repositories/store";
import { createOrderService } from "../services/order";
import { createPreorderBatchService } from "../services/preorder-batch";
import { createProductService } from "../services/product";
import { createProductTypeService } from "../services/product-type";
import { createPromotionService } from "../services/promotion";
import { createShipmentService } from "../services/shipment";
import { createStoreService } from "../services/store";
import type { AppEnv } from "../types/env";

export function getStoreService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createStoreService({ storeRepo: createStoreRepo(db) });
}

export function getProductTypeService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createProductTypeService({
    storeRepo: createStoreRepo(db),
    productTypeRepo: createProductTypeRepo(db),
  });
}

export function getProductService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createProductService({
    storeRepo: createStoreRepo(db),
    productRepo: createProductRepo(db),
    productTypeRepo: createProductTypeRepo(db),
    productAuditRepo: createProductAuditRepo(db),
    promotionRepo: createPromotionRepo(db),
  });
}

export function getPreorderBatchService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createPreorderBatchService({
    storeRepo: createStoreRepo(db),
    productRepo: createProductRepo(db),
    promotionRepo: createPromotionRepo(db),
    batchRepo: createPreorderBatchRepo(db),
  });
}

export function getPromotionService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createPromotionService({
    storeRepo: createStoreRepo(db),
    productRepo: createProductRepo(db),
    promotionRepo: createPromotionRepo(db),
  });
}

export function getOrderService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createOrderService({
    storeRepo: createStoreRepo(db),
    productRepo: createProductRepo(db),
    batchRepo: createPreorderBatchRepo(db),
    promotionRepo: createPromotionRepo(db),
    customerRepo: createCustomerRepo(db),
    orderRepo: createOrderRepo(db),
  });
}

export function getShipmentService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createShipmentService({
    storeRepo: createStoreRepo(db),
    orderRepo: createOrderRepo(db),
    shipmentRepo: createShipmentRepo(db),
  });
}
