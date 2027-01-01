import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import {
  CreateCatalogProductTypeSchema,
  UpdateCatalogProductTypeSchema,
  validate,
} from "../../../../validators";
import { requireParam } from "../../../params";
import { getProductTypeService } from "../../../services";

export const storeProductTypesRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const product_types = await getProductTypeService(c).listAdminForStore(
      storeId,
      user
    );
    return c.json({ product_types });
  })
  .post("/", validate("json", CreateCatalogProductTypeSchema), async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const body = c.req.valid("json");
    const product_type = await getProductTypeService(c).createCustomType(
      storeId,
      user,
      body
    );
    return c.json({ product_type }, 201);
  })
  .patch(
    "/:typeId",
    validate("json", UpdateCatalogProductTypeSchema),
    async (c) => {
      const user = c.get("user")!;
      const storeId = requireParam(c, "storeId");
      const typeId = c.req.param("typeId");
      const body = c.req.valid("json");
      const product_type = await getProductTypeService(c).updateCustomType(
        storeId,
        typeId,
        user,
        body
      );
      return c.json({ product_type });
    }
  )
  .delete("/:typeId", async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const typeId = c.req.param("typeId");
    await getProductTypeService(c).deleteCustomType(storeId, typeId, user);
    return c.json({ deleted: true });
  });
