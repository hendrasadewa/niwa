import { Hono } from "hono";
import type { AppEnv } from "../../types/env";
import {
  CreateCatalogProductTypeSchema,
  UpdateCatalogProductTypeSchema,
  validate,
} from "../../validators";
import { getAdminServices } from "./services";

export const adminProductTypeRoutes = new Hono<AppEnv>();

adminProductTypeRoutes.get("/stores/:storeId/product-types", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const { productTypeService } = getAdminServices(c);
  const product_types = await productTypeService.listAdminForStore(
    storeId,
    user
  );
  return c.json({ product_types });
});

adminProductTypeRoutes.post(
  "/stores/:storeId/product-types",
  validate("json", CreateCatalogProductTypeSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const body = c.req.valid("json");
    const { productTypeService } = getAdminServices(c);
    const product_type = await productTypeService.createCustomType(
      storeId,
      user,
      body
    );
    return c.json({ product_type }, 201);
  }
);

adminProductTypeRoutes.patch(
  "/stores/:storeId/product-types/:typeId",
  validate("json", UpdateCatalogProductTypeSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const typeId = c.req.param("typeId");
    const body = c.req.valid("json");
    const { productTypeService } = getAdminServices(c);
    const product_type = await productTypeService.updateCustomType(
      storeId,
      typeId,
      user,
      body
    );
    return c.json({ product_type });
  }
);

adminProductTypeRoutes.delete(
  "/stores/:storeId/product-types/:typeId",
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const typeId = c.req.param("typeId");
    const { productTypeService } = getAdminServices(c);
    await productTypeService.deleteCustomType(storeId, typeId, user);
    return c.json({ deleted: true });
  }
);
