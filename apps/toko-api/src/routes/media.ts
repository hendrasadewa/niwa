import { Hono } from "hono";
import { TokoErrors } from "../errors";
import type { AppEnv } from "../types/env";
import { generateId } from "../utils/id";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/avif",
  "image/gif",
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export async function uploadImageToR2(params: {
  bucket: R2Bucket;
  folder: string;
  file: File;
  publicBaseUrl: string;
}): Promise<string> {
  const contentType = params.file.type || "application/octet-stream";
  if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
    throw TokoErrors.invalidUpload(
      "Only WebP, JPEG, PNG, AVIF, and GIF images are supported"
    );
  }
  if (params.file.size > MAX_UPLOAD_BYTES) {
    throw TokoErrors.invalidUpload("Image must be smaller than 5 MB");
  }

  const extMap: Record<string, string> = {
    "image/webp": "webp",
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/avif": "avif",
    "image/gif": "gif",
  };
  const ext = extMap[contentType] ?? "webp";
  const filename = `${generateId("img")}.${ext}`;
  const key = `${params.folder}/${filename}`;

  const buffer = await params.file.arrayBuffer();
  await params.bucket.put(key, buffer, {
    httpMetadata: { contentType },
  });

  const base = params.publicBaseUrl.replace(/\/+$/, "");
  return `${base}/api/v1/media/${key}`;
}

export const mediaRoutes = new Hono<AppEnv>();

mediaRoutes.get("/:folder/:filename", async (c) => {
  const folder = c.req.param("folder");
  const filename = c.req.param("filename");
  if (!/^[a-z0-9_-]+$/i.test(folder) || !/^[a-z0-9._-]+$/i.test(filename)) {
    throw TokoErrors.mediaNotFound();
  }

  const key = `${folder}/${filename}`;
  const obj = await c.env.BUCKET.get(key);
  if (!obj) {
    throw TokoErrors.mediaNotFound();
  }

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("etag", obj.httpEtag);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  return new Response(obj.body, { headers });
});
