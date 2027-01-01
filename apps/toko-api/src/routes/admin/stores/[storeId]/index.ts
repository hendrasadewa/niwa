import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { UpdateStoreSchema, validate } from "../../../../validators";
import { getAdminServices } from "../../services";
import { storeOrdersRoutes } from "./orders";
import { storePaymentsRoutes } from "./payments";
import { storePreordersRoutes } from "./preorders";
import { storeProductAuditLogsRoutes } from "./product-audit-logs";
import { storeProductTagsRoutes } from "./product-tags";
import { storeProductTypesRoutes } from "./product-types";
import { storeProductsRoutes } from "./products";
import { storePromotionsRoutes } from "./promotions";
import { storeSalesReportRoutes } from "./reports/sales";
import { storeShipmentsRoutes } from "./shipments";
import { storeUploadRoutes } from "./upload";

export const storeByIdRoutes = new Hono<AppEnv>();

storeByIdRoutes.patch("/", validate("json", UpdateStoreSchema), async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
  const body = c.req.valid("json");
  const { storeService } = getAdminServices(c);
  const store = await storeService.updateStore(storeId, user, body);
  return c.json({ store });
});

storeByIdRoutes.route("/upload", storeUploadRoutes);
storeByIdRoutes.route("/product-types", storeProductTypesRoutes);
storeByIdRoutes.route("/product-tags", storeProductTagsRoutes);
storeByIdRoutes.route("/product-audit-logs", storeProductAuditLogsRoutes);
storeByIdRoutes.route("/products", storeProductsRoutes);
storeByIdRoutes.route("/preorders", storePreordersRoutes);
storeByIdRoutes.route("/promotions", storePromotionsRoutes);
storeByIdRoutes.route("/orders", storeOrdersRoutes);
storeByIdRoutes.route("/shipments", storeShipmentsRoutes);
storeByIdRoutes.route("/payments", storePaymentsRoutes);
storeByIdRoutes.route("/reports/sales", storeSalesReportRoutes);
