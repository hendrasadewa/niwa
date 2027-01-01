import { Hono } from "hono";
import type { AppEnv } from "../../types/env";
import {
  CreateProductSchema,
  CreateProductVariantSchema,
  UpdateProductPriceSchema,
  UpdateProductSchema,
  UpdateProductVariantSchema,
  validate,
} from "../../validators";
import { getAdminServices } from "./services";

export const adminProductRoutes = new Hono<AppEnv>();

// --- Product Tags & Store-wide Audit Logs ---
adminProductRoutes.get("/stores/:storeId/product-tags", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const { productService } = getAdminServices(c);
  const tags = await productService.listStoreTags(storeId, user);
  return c.json({ tags });
});

adminProductRoutes.get("/stores/:storeId/product-audit-logs", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const action = c.req.query("action") || undefined;
  const productId = c.req.query("productId") || undefined;
  const { productService } = getAdminServices(c);
  const audit_logs = await productService.listStoreAuditLogs(storeId, user, {
    action,
    productId,
  });
  return c.json({ audit_logs });
});

// --- Products, Variants & Historical Price Audit Log ---
adminProductRoutes.get("/stores/:storeId/products", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const type = c.req.query("type") || undefined;
  const productTypeId = c.req.query("productTypeId") || undefined;
  const tag = c.req.query("tag") || undefined;
  const q = c.req.query("q") || undefined;
  const { productService } = getAdminServices(c);
  const products = await productService.listAdminByStore(storeId, user, {
    type,
    productTypeId,
    tag,
    q,
  });
  return c.json({ products });
});

adminProductRoutes.get("/stores/:storeId/products/:productId", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const productId = c.req.param("productId");
  const { productService } = getAdminServices(c);
  const product = await productService.getAdminById(storeId, productId, user);
  return c.json({ product });
});

adminProductRoutes.post(
  "/stores/:storeId/products",
  validate("json", CreateProductSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const body = c.req.valid("json");
    const { productService } = getAdminServices(c);
    const product = await productService.createProduct(storeId, user, body);
    return c.json({ product }, 201);
  }
);

adminProductRoutes.patch(
  "/stores/:storeId/products/:productId",
  validate("json", UpdateProductSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const body = c.req.valid("json");
    const { productService } = getAdminServices(c);
    const product = await productService.updateProduct(
      storeId,
      productId,
      user,
      body
    );
    return c.json({ product });
  }
);

adminProductRoutes.delete("/stores/:storeId/products/:productId", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const productId = c.req.param("productId");
  const { productService } = getAdminServices(c);
  await productService.deleteProduct(storeId, productId, user);
  return c.json({ deleted: true });
});

adminProductRoutes.get(
  "/stores/:storeId/products/:productId/audit-logs",
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const { productService } = getAdminServices(c);
    const audit_logs = await productService.listProductAuditLogs(
      storeId,
      productId,
      user
    );
    return c.json({ audit_logs });
  }
);

adminProductRoutes.post(
  "/stores/:storeId/products/:productId/variants",
  validate("json", CreateProductVariantSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const body = c.req.valid("json");
    const { productService } = getAdminServices(c);
    const variant = await productService.createVariant(
      storeId,
      productId,
      user,
      body
    );
    return c.json({ variant }, 201);
  }
);

adminProductRoutes.patch(
  "/stores/:storeId/products/:productId/variants/:variantId",
  validate("json", UpdateProductVariantSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const variantId = c.req.param("variantId");
    const body = c.req.valid("json");
    const { productService } = getAdminServices(c);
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

adminProductRoutes.delete(
  "/stores/:storeId/products/:productId/variants/:variantId",
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const variantId = c.req.param("variantId");
    const { productService } = getAdminServices(c);
    await productService.deleteVariant(storeId, productId, variantId, user);
    return c.json({ deleted: true });
  }
);

adminProductRoutes.get(
  "/stores/:storeId/products/:productId/variants/:variantId/prices",
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const variantId = c.req.param("variantId");
    const { productService } = getAdminServices(c);
    const prices = await productService.listVariantPriceHistory(
      storeId,
      productId,
      variantId,
      user
    );
    return c.json({ prices });
  }
);

adminProductRoutes.post(
  "/stores/:storeId/products/:productId/variants/:variantId/prices",
  validate("json", UpdateProductPriceSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const variantId = c.req.param("variantId");
    const body = c.req.valid("json");
    const { productService } = getAdminServices(c);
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

adminProductRoutes.get(
  "/stores/:storeId/products/:productId/prices",
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const { productService } = getAdminServices(c);
    const prices = await productService.listPriceHistory(
      storeId,
      productId,
      user
    );
    return c.json({ prices });
  }
);

adminProductRoutes.post(
  "/stores/:storeId/products/:productId/prices",
  validate("json", UpdateProductPriceSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const productId = c.req.param("productId");
    const body = c.req.valid("json");
    const { productService } = getAdminServices(c);
    const price = await productService.rotateProductPrice(
      storeId,
      productId,
      user,
      body
    );
    return c.json({ price }, 201);
  }
);
