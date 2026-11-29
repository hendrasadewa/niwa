import { Hono, type Context } from "hono";
import { ensureDemoSeeded } from "../db/seed";
import { TokoErrors } from "../errors";
import { createCustomerRepo } from "../repositories/customer";
import { createOrderRepo } from "../repositories/order";
import { createPreorderBatchRepo } from "../repositories/preorder-batch";
import { createProductRepo } from "../repositories/product";
import { createProductAuditRepo } from "../repositories/product-audit";
import { createProductTypeRepo } from "../repositories/product-type";
import { createPromotionRepo } from "../repositories/promotion";
import { createStoreRepo } from "../repositories/store";
import { createOrderService } from "../services/order";
import { createPreorderBatchService } from "../services/preorder-batch";
import { createProductService } from "../services/product";
import { createProductTypeService } from "../services/product-type";
import { createPromotionService } from "../services/promotion";
import { createStoreService } from "../services/store";
import type { AppEnv } from "../types/env";
import {
  PreorderCheckoutSchema,
  ReadyStockCheckoutSchema,
  SubmitPaymentProofSchema,
  ValidateVoucherSchema,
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

  return {
    storeService: createStoreService({ storeRepo }),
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

export const publicRoutes = new Hono<AppEnv>();

// Ensure demo portfolio stores exist on local/fresh D1 instances
publicRoutes.use("*", async (c, next) => {
  await ensureDemoSeeded(c.get("db"));
  await next();
});

publicRoutes.get("/stores", async (c) => {
  const { storeService } = getServices(c);
  const stores = await storeService.listPublicStores();
  return c.json({ stores });
});

publicRoutes.get("/stores/:slug", async (c) => {
  const slug = c.req.param("slug");
  const {
    storeService,
    productService,
    productTypeService,
    batchService,
    promotionService,
  } = getServices(c);

  const store = await storeService.getBySlug(slug);
  const [
    readyStockProducts,
    preorderBatches,
    activePromos,
    productTypes,
    tags,
  ] = await Promise.all([
    productService.listPublicByStore(store.id, { type: "ready_stock" }),
    batchService.listPublicOpenByStore(store.id),
    promotionService.listPublicActiveByStore(store.id),
    productTypeService.listPublicForStore(store.id),
    productService.listPublicStoreTags(store.id),
  ]);

  return c.json({
    store,
    ready_stock_products: readyStockProducts,
    preorder_batches: preorderBatches,
    active_promos: activePromos,
    product_types: productTypes,
    tags,
  });
});

publicRoutes.get("/stores/:slug/products", async (c) => {
  const slug = c.req.param("slug");
  const type = c.req.query("type") || undefined;
  const productTypeId = c.req.query("productTypeId") || undefined;
  const tag = c.req.query("tag") || undefined;
  const q = c.req.query("q") || undefined;
  const { storeService, productService } = getServices(c);
  const store = await storeService.getBySlug(slug);
  const products = await productService.listPublicByStore(store.id, {
    type,
    productTypeId,
    tag,
    q,
  });
  return c.json({ products });
});

publicRoutes.get("/stores/:slug/products/:productSlug", async (c) => {
  const slug = c.req.param("slug");
  const productSlug = c.req.param("productSlug");
  const { storeService, productService, batchService } = getServices(c);

  const store = await storeService.getBySlug(slug);
  const product = await productService.getPublicBySlug(store.id, productSlug);
  const preorderBatches =
    product.type === "preorder"
      ? await batchService.listPublicByProduct(store.id, product.id)
      : [];

  return c.json({
    store,
    product,
    preorder_batches: preorderBatches,
  });
});

publicRoutes.post(
  "/stores/:slug/vouchers/validate",
  validate("json", ValidateVoucherSchema),
  async (c) => {
    const slug = c.req.param("slug");
    const body = c.req.valid("json");
    const { storeService, promotionService } = getServices(c);
    const store = await storeService.getBySlug(slug);
    const result = await promotionService.validateVoucher(store.id, body);
    return c.json(result);
  }
);

publicRoutes.post(
  "/stores/:slug/checkout/ready-stock",
  validate("json", ReadyStockCheckoutSchema),
  async (c) => {
    const slug = c.req.param("slug");
    const body = c.req.valid("json");
    const { orderService } = getServices(c);
    const order = await orderService.checkoutReadyStock(slug, body);
    return c.json({ order }, 201);
  }
);

publicRoutes.post(
  "/stores/:slug/checkout/preorder",
  validate("json", PreorderCheckoutSchema),
  async (c) => {
    const slug = c.req.param("slug");
    const body = c.req.valid("json");
    const { orderService } = getServices(c);
    const order = await orderService.checkoutPreorder(slug, body);
    return c.json({ order }, 201);
  }
);

publicRoutes.get("/stores/:slug/orders/:orderToken", async (c) => {
  const slug = c.req.param("slug");
  const orderToken = c.req.param("orderToken");
  const { storeService, orderService } = getServices(c);
  const [store, order] = await Promise.all([
    storeService.getBySlug(slug),
    orderService.getPublicOrderByToken(slug, orderToken),
  ]);
  return c.json({ store, order });
});

publicRoutes.post(
  "/stores/:slug/orders/:orderToken/proof-upload",
  async (c) => {
    const slug = c.req.param("slug");
    const orderToken = c.req.param("orderToken");
    const { orderService } = getServices(c);
    // Validate order token exists before accepting upload
    await orderService.getPublicOrderByToken(slug, orderToken);

    const formData = await c.req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw TokoErrors.invalidUpload("Missing image file in form field 'file'");
    }

    const publicBaseUrl =
      c.env.TOKO_API_PUBLIC_URL || new URL(c.req.url).origin;
    const url = await uploadImageToR2({
      bucket: c.env.BUCKET,
      folder: "proofs",
      file,
      publicBaseUrl,
    });
    return c.json({ url }, 201);
  }
);

publicRoutes.post(
  "/stores/:slug/orders/:orderToken/payments",
  validate("json", SubmitPaymentProofSchema),
  async (c) => {
    const slug = c.req.param("slug");
    const orderToken = c.req.param("orderToken");
    const body = c.req.valid("json");
    const { orderService } = getServices(c);
    const order = await orderService.submitPublicPaymentProof(
      slug,
      orderToken,
      body
    );
    return c.json({ order }, 201);
  }
);
