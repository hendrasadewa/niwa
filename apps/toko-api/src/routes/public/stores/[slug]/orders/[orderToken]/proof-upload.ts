import { Hono } from "hono";
import { TokoErrors } from "../../../../../../errors";
import type { AppEnv } from "../../../../../../types/env";
import { uploadImageToR2 } from "../../../../../media";
import { requireParam } from "../../../../../params";
import { getOrderService } from "../../../../../services";

export const publicOrderProofUploadRoutes = new Hono<AppEnv>().post(
  "/",
  async (c) => {
    const slug = requireParam(c, "slug");
    const orderToken = requireParam(c, "orderToken");
    // Validate order token exists before accepting upload
    await getOrderService(c).getPublicOrderByToken(slug, orderToken);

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
