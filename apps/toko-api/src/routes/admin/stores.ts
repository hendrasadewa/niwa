import { Hono } from "hono";
import { TokoErrors } from "../../errors";
import type { AppEnv } from "../../types/env";
import {
  CreateStoreSchema,
  UpdateStoreSchema,
  validate,
} from "../../validators";
import { uploadImageToR2 } from "../media";
import { getAdminServices } from "./services";

export const adminStoreRoutes = new Hono<AppEnv>();

adminStoreRoutes.post(
  "/stores",
  validate("json", CreateStoreSchema),
  async (c) => {
    const user = c.get("user")!;
    const body = c.req.valid("json");
    const { storeService } = getAdminServices(c);
    const store = await storeService.createStore(user, body);
    return c.json({ store }, 201);
  }
);

adminStoreRoutes.patch(
  "/stores/:storeId",
  validate("json", UpdateStoreSchema),
  async (c) => {
    const user = c.get("user")!;
    const storeId = c.req.param("storeId");
    const body = c.req.valid("json");
    const { storeService } = getAdminServices(c);
    const store = await storeService.updateStore(storeId, user, body);
    return c.json({ store });
  }
);

adminStoreRoutes.post("/stores/:storeId/upload", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId");
  const { storeService } = getAdminServices(c);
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
