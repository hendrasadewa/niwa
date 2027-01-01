import { Hono, type Context } from "hono";
import {
  ensureProductVariantsBackfilled,
  ensureSystemProductTypesSeeded,
} from "../db/seed";
import { TokoErrors } from "../errors";
import { authMiddleware } from "../middlewares/auth";
import { requireRole } from "../middlewares/rbac";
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
import {
  CreateCatalogProductTypeSchema,
  CreatePreorderBatchSchema,
  CreateProductSchema,
  CreateProductVariantSchema,
  CreatePromotionSchema,
  CreateShipmentSchema,
  CreateStoreSchema,
  ManualOrderSchema,
  UpdateCatalogProductTypeSchema,
  UpdateOrderStatusSchema,
  UpdatePreorderBatchSchema,
  UpdateProductPriceSchema,
  UpdateProductSchema,
  UpdateProductVariantSchema,
  UpdatePromotionSchema,
  UpdateShipmentSchema,
  UpdateStoreSchema,
  VerifyPaymentSchema,
  validate,
} from "../validators";
import { uploadImageToR2 } from "./media";

function getServices(c: Context<AppEnv>) {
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

export const adminRoutes = new Hono<AppEnv>();

adminRoutes.use("*", authMiddleware);
adminRoutes.use("*", requireRole("seller"));
adminRoutes.use("*", async (c, next) => {
  await ensureSystemProductTypesSeeded(c.get("db"));
  await ensureProductVariantsBackfilled(c.get("db"));
  await next();
});

// --- Stores ---
adminRoutes.post("/stores", validate("json", CreateStoreSchema), async (c) => {
  const user = c.get("user")!;
  const body = c.req.valid("json");
  const { storeService } = getServices(c);
  const store = await storeService.createStore(user, body);
  return c.json({ store }, 201);
});

adminRoutes.patch(
  "/stores/:storeId",
  validate("json", UpdateStoreSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const body = c.req.valid("json");
    const { storeService } = getServices(c);
    const store = await storeService.updateStore(storeId, user, body);
    return c.json({ store });
  }
);

adminRoutes.post("/stores/:storeId/upload", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const { storeService } = getServices(c);
  await storeService.assertStoreOwner(storeId, user);

  const formData = await c.req.formData();
  const file = formData.get("file");
  const rawFolder = String(formData.get("folder") ?? "assets");
  const folder = ["banners", "logos", "products", "qris", "assets"].includes(
    rawFolder
  )
    ? rawFolder
    : "assets";

  if (!(file instanceof File)) {
    throw TokoErrors.invalidUpload("Missing image file in form field 'file'");
  }

  const publicBaseUrl =
    c.env.TOKO_API_PUBLIC_URL || new URL(c.req.url).origin;
  const url = await uploadImageToR2({
    bucket: c.env.BUCKET,
    folder,
    file,
    publicBaseUrl,
  });
  return c.json({ url }, 201);
});

// --- Product Types (Seeded + Store Owner Custom) ---
adminRoutes.get("/stores/:storeId/product-types", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const { productTypeService } = getServices(c);
  const product_types = await productTypeService.listAdminForStore(
    storeId,
    user
  );
  return c.json({ product_types });
});

adminRoutes.post(
  "/stores/:storeId/product-types",
  validate("json", CreateCatalogProductTypeSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const body = c.req.valid("json");
    const { productTypeService } = getServices(c);
    const product_type = await productTypeService.createCustomType(
      storeId,
      user,
      body
    );
    return c.json({ product_type }, 201);
  }
);

adminRoutes.patch(
  "/stores/:storeId/product-types/:typeId",
  validate("json", UpdateCatalogProductTypeSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const typeId = c.req.param("typeId");
    const body = c.req.valid("json");
    const { productTypeService } = getServices(c);
    const product_type = await productTypeService.updateCustomType(
      storeId,
      typeId,
      user,
      body
    );
    return c.json({ product_type });
  }
);

adminRoutes.delete("/stores/:storeId/product-types/:typeId", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const typeId = c.req.param("typeId");
  const { productTypeService } = getServices(c);
  await productTypeService.deleteCustomType(storeId, typeId, user);
  return c.json({ deleted: true });
});

// --- Product Tags & Store-wide Audit Logs ---
adminRoutes.get("/stores/:storeId/product-tags", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const { productService } = getServices(c);
  const tags = await productService.listStoreTags(storeId, user);
  return c.json({ tags });
});

adminRoutes.get("/stores/:storeId/product-audit-logs", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const action = c.req.query("action") || undefined;
  const productId = c.req.query("productId") || undefined;
  const { productService } = getServices(c);
  const audit_logs = await productService.listStoreAuditLogs(storeId, user, {
    action,
    productId,
  });
  return c.json({ audit_logs });
});

// --- Products, Variants & Historical Price Audit Log ---
adminRoutes.get("/stores/:storeId/products", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const type = c.req.query("type") || undefined;
  const productTypeId = c.req.query("productTypeId") || undefined;
  const tag = c.req.query("tag") || undefined;
  const q = c.req.query("q") || undefined;
  const { productService } = getServices(c);
  const products = await productService.listAdminByStore(storeId, user, {
    type,
    productTypeId,
    tag,
    q,
  });
  return c.json({ products });
});

adminRoutes.get("/stores/:storeId/products/:productId", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const productId = c.req.param("productId");
  const { productService } = getServices(c);
  const product = await productService.getAdminById(storeId, productId, user);
  return c.json({ product });
});

adminRoutes.post(
  "/stores/:storeId/products",
  validate("json", CreateProductSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const body = c.req.valid("json");
    const { productService } = getServices(c);
    const product = await productService.createProduct(storeId, user, body);
    return c.json({ product }, 201);
  }
);

adminRoutes.patch(
  "/stores/:storeId/products/:productId",
  validate("json", UpdateProductSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const body = c.req.valid("json");
    const { productService } = getServices(c);
    const product = await productService.updateProduct(
      storeId,
      productId,
      user,
      body
    );
    return c.json({ product });
  }
);

adminRoutes.delete("/stores/:storeId/products/:productId", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const productId = c.req.param("productId");
  const { productService } = getServices(c);
  await productService.deleteProduct(storeId, productId, user);
  return c.json({ deleted: true });
});

adminRoutes.get("/stores/:storeId/products/:productId/audit-logs", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const productId = c.req.param("productId");
  const { productService } = getServices(c);
  const audit_logs = await productService.listProductAuditLogs(
    storeId,
    productId,
    user
  );
  return c.json({ audit_logs });
});

adminRoutes.post(
  "/stores/:storeId/products/:productId/variants",
  validate("json", CreateProductVariantSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const body = c.req.valid("json");
    const { productService } = getServices(c);
    const variant = await productService.createVariant(
      storeId,
      productId,
      user,
      body
    );
    return c.json({ variant }, 201);
  }
);

adminRoutes.patch(
  "/stores/:storeId/products/:productId/variants/:variantId",
  validate("json", UpdateProductVariantSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const variantId = c.req.param("variantId");
    const body = c.req.valid("json");
    const { productService } = getServices(c);
    const variant = await productService.updateVariant(
      storeId,
      productId,
      variantId,
      user,
      body
    );
    return c.json({ variant });
  }
);

adminRoutes.delete(
  "/stores/:storeId/products/:productId/variants/:variantId",
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const variantId = c.req.param("variantId");
    const { productService } = getServices(c);
    await productService.deleteVariant(storeId, productId, variantId, user);
    return c.json({ deleted: true });
  }
);

adminRoutes.get(
  "/stores/:storeId/products/:productId/variants/:variantId/prices",
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const variantId = c.req.param("variantId");
    const { productService } = getServices(c);
    const prices = await productService.listVariantPriceHistory(
      storeId,
      productId,
      variantId,
      user
    );
    return c.json({ prices });
  }
);

adminRoutes.post(
  "/stores/:storeId/products/:productId/variants/:variantId/prices",
  validate("json", UpdateProductPriceSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const variantId = c.req.param("variantId");
    const body = c.req.valid("json");
    const { productService } = getServices(c);
    const price = await productService.rotateVariantPrice(
      storeId,
      productId,
      variantId,
      user,
      body
    );
    return c.json({ price }, 201);
  }
);

adminRoutes.get("/stores/:storeId/products/:productId/prices", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const productId = c.req.param("productId");
  const { productService } = getServices(c);
  const prices = await productService.listPriceHistory(storeId, productId, user);
  return c.json({ prices });
});

adminRoutes.post(
  "/stores/:storeId/products/:productId/prices",
  validate("json", UpdateProductPriceSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const body = c.req.valid("json");
    const { productService } = getServices(c);
    const price = await productService.rotateProductPrice(
      storeId,
      productId,
      user,
      body
    );
    return c.json({ price }, 201);
  }
);

// --- Pre-order Batches ---
adminRoutes.get("/stores/:storeId/preorders", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const { batchService } = getServices(c);
  const batches = await batchService.listAdminByStore(storeId, user);
  return c.json({ batches });
});

adminRoutes.post(
  "/stores/:storeId/preorders",
  validate("json", CreatePreorderBatchSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const body = c.req.valid("json");
    const { batchService } = getServices(c);
    const batch = await batchService.createBatch(storeId, user, body);
    return c.json({ batch }, 201);
  }
);

adminRoutes.patch(
  "/stores/:storeId/preorders/:batchId",
  validate("json", UpdatePreorderBatchSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const batchId = c.req.param("batchId");
    const body = c.req.valid("json");
    const { batchService } = getServices(c);
    const batch = await batchService.updateBatch(storeId, batchId, user, body);
    return c.json({ batch });
  }
);

adminRoutes.delete("/stores/:storeId/preorders/:batchId", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const batchId = c.req.param("batchId");
  const { batchService } = getServices(c);
  await batchService.deleteBatch(storeId, batchId, user);
  return c.json({ deleted: true });
});

// --- Promotions ---
adminRoutes.get("/stores/:storeId/promotions", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const { promotionService } = getServices(c);
  const promotions = await promotionService.listAdminByStore(storeId, user);
  return c.json({ promotions });
});

adminRoutes.post(
  "/stores/:storeId/promotions",
  validate("json", CreatePromotionSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const body = c.req.valid("json");
    const { promotionService } = getServices(c);
    const promotion = await promotionService.createPromotion(
      storeId,
      user,
      body
    );
    return c.json({ promotion }, 201);
  }
);

adminRoutes.patch(
  "/stores/:storeId/promotions/:promoId",
  validate("json", UpdatePromotionSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const promoId = c.req.param("promoId");
    const body = c.req.valid("json");
    const { promotionService } = getServices(c);
    const promotion = await promotionService.updatePromotion(
      storeId,
      promoId,
      user,
      body
    );
    return c.json({ promotion });
  }
);

adminRoutes.delete("/stores/:storeId/promotions/:promoId", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const promoId = c.req.param("promoId");
  const { promotionService } = getServices(c);
  await promotionService.deletePromotion(storeId, promoId, user);
  return c.json({ deleted: true });
});

// --- Orders, Payment Verification & Offline Entry ---
adminRoutes.get("/stores/:storeId/orders", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const status = c.req.query("status");
  const { orderService } = getServices(c);
  const orders = await orderService.listAdminOrders(
    storeId,
    user,
    status ? { status } : undefined
  );
  return c.json({ orders });
});

adminRoutes.post(
  "/stores/:storeId/orders",
  validate("json", ManualOrderSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const body = c.req.valid("json");
    const { orderService } = getServices(c);
    const order = await orderService.createManualOrder(storeId, user, body);
    return c.json({ order }, 201);
  }
);

adminRoutes.patch(
  "/stores/:storeId/orders/:orderId/status",
  validate("json", UpdateOrderStatusSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const orderId = c.req.param("orderId");
    const body = c.req.valid("json");
    const { orderService } = getServices(c);
    const order = await orderService.updateOrderStatus(
      storeId,
      orderId,
      user,
      body.status,
      {
        trackingNumber: body.tracking_number,
        courier: body.courier,
      }
    );
    return c.json({ order });
  }
);

adminRoutes.post(
  "/stores/:storeId/orders/:orderId/shipments",
  validate("json", CreateShipmentSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const orderId = c.req.param("orderId");
    const body = c.req.valid("json");
    const { shipmentService } = getServices(c);
    const order = await shipmentService.createShipment(
      storeId,
      orderId,
      user,
      body
    );
    return c.json({ order }, 201);
  }
);

adminRoutes.patch(
  "/stores/:storeId/shipments/:shipmentId",
  validate("json", UpdateShipmentSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const shipmentId = c.req.param("shipmentId");
    const body = c.req.valid("json");
    const { shipmentService } = getServices(c);
    const order = await shipmentService.updateShipment(
      storeId,
      shipmentId,
      user,
      body
    );
    return c.json({ order });
  }
);

adminRoutes.post(
  "/stores/:storeId/payments/:paymentId/verify",
  validate("json", VerifyPaymentSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const paymentId = c.req.param("paymentId");
    const body = c.req.valid("json");
    const { orderService } = getServices(c);
    const order = await orderService.verifyPayment(
      storeId,
      paymentId,
      user,
      body
    );
    return c.json({ order });
  }
);

// --- Sales & Margin Reporting ---
adminRoutes.get("/stores/:storeId/reports/sales", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const { orderService } = getServices(c);
  const report = await orderService.getSalesReport(storeId, user);
  return c.json({ report });
});
