import { errorHandler, notFoundHandler } from "@niwa/api-core/errors";
import { createOriginCorsMiddleware } from "@niwa/api-core/middlewares";
import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { dbMiddleware } from "./middlewares/db";
import { adminRoutes } from "./routes/admin";
import { meRoutes } from "./routes/me";
import { mediaRoutes } from "./routes/media";
import { publicRoutes } from "./routes/public";
import type { AppEnv } from "./types/env";

const app = new Hono<AppEnv>()
  .use(
    "*",
    secureHeaders({
      xFrameOptions: "DENY",
      xContentTypeOptions: "nosniff",
      referrerPolicy: "strict-origin-when-cross-origin",
      crossOriginResourcePolicy: "same-site",
    })
  )
  .use(
    "*",
    createOriginCorsMiddleware<AppEnv>({
      defaultAllowedOrigins: [
        "https://toko.hendrasadewa.com",
        "http://localhost:3005",
      ],
    })
  )
  .use("/api/*", dbMiddleware)
  .onError(errorHandler)
  .notFound(notFoundHandler)
  .get("/", (c) =>
    c.json({
      service: "toko-api",
      status: "ok",
    })
  )
  .route("/api/v1/me", meRoutes)
  .route("/api/v1/media", mediaRoutes)
  .route("/api/v1/public", publicRoutes)
  .route("/api/v1/admin", adminRoutes);

export type AppType = typeof app;
export default app;
