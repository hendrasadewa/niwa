import { Hono } from "hono";
import { TokoErrors } from "../../../../errors";
import type { AppEnv } from "../../../../types/env";
import { uploadImageToR2 } from "../../../media";
import { getAdminServices } from "../../services";

export const storeUploadRoutes = new Hono<AppEnv>();

storeUploadRoutes.post("/", async (c) => {
  const user = c.get("user")!;
  const storeId = c.req.param("storeId")!;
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
