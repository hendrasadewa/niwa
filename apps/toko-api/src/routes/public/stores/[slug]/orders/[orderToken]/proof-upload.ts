import { Hono } from "hono";
import { TokoErrors } from "../../../../../../errors";
import type { AppEnv } from "../../../../../../types/env";
import { uploadImageToR2 } from "../../../../../media";
import { getPublicServices } from "../../../../services";

export const publicOrderProofUploadRoutes = new Hono<AppEnv>();

publicOrderProofUploadRoutes.post("/", async (c) => {
  const slug = c.req.param("slug")!;
  const orderToken = c.req.param("orderToken")!;
  const { orderService } = getPublicServices(c);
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
});
