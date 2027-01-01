import { Hono } from "hono";
import { TokoErrors } from "../../../errors";
import type { AppEnv } from "../../../types/env";

export const mediaFileRoutes = new Hono<AppEnv>();

mediaFileRoutes.get("/", async (c) => {
  const folder = c.req.param("folder")!;
  const filename = c.req.param("filename")!;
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
