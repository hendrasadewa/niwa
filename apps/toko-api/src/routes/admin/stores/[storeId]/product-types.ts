import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import {
  CreateCatalogProductTypeSchema,
  UpdateCatalogProductTypeSchema,
  validate,
} from "../../../../validators";
import { getAdminServices } from "../../services";

export const storeProductTypesRoutes = new Hono<AppEnv>();

storeProductTypesRoutes.get("/", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
  const { productTypeService } = getAdminServices(c);
  const product_types = await productTypeService.listAdminForStore(
    storeId,
    user
  );
  return c.json({ product_types });
});

storeProductTypesRoutes.post(
  "/",
  validate("json", CreateCatalogProductTypeSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId")!;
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

storeProductTypesRoutes.patch(
  "/:typeId",
  validate("json", UpdateCatalogProductTypeSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId")!;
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

storeProductTypesRoutes.delete("/:typeId", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
  const typeId = c.req.param("typeId");
  const { productTypeService } = getAdminServices(c);
  await productTypeService.deleteCustomType(storeId, typeId, user);
  return c.json({ deleted: true });
});
