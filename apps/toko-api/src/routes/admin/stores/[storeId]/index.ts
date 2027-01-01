import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { UpdateStoreSchema, validate } from "../../../../validators";
import { requireParam } from "../../../params";
import { getStoreService } from "../../../services";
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

export const storeByIdRoutes = new Hono<AppEnv>()
  .patch("/", validate("json", UpdateStoreSchema), async (c) => {
    const user = c.get("user")!;
    const storeId = requireParam(c, "storeId");
    const body = c.req.valid("json");
    const store = await getStoreService(c).updateStore(storeId, user, body);
    return c.json({ store });
  })
  .route("/upload", storeUploadRoutes)
  .route("/product-types", storeProductTypesRoutes)
  .route("/product-tags", storeProductTagsRoutes)
  .route("/product-audit-logs", storeProductAuditLogsRoutes)
  .route("/products", storeProductsRoutes)
  .route("/preorders", storePreordersRoutes)
  .route("/promotions", storePromotionsRoutes)
  .route("/orders", storeOrdersRoutes)
  .route("/shipments", storeShipmentsRoutes)
  .route("/payments", storePaymentsRoutes)
  .route("/reports/sales", storeSalesReportRoutes);
