import { errorHandler, notFoundHandler } from "@niwa/api-core/errors";
import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { strictCorsMiddleware } from "./middlewares/cors";
import { dbMiddleware } from "./middlewares/db";
import { accountRoutes } from "./routes/account";
import { aclRoutes } from "./routes/acl";
import { authRoutes } from "./routes/auth";
import { ssoRoutes } from "./routes/sso";
import { wellKnownRoutes } from "./routes/well-known";
import type { AppEnv } from "./types/env";

const app = new Hono<AppEnv>()
  .use(
    "*",
    secureHeaders({
      xFrameOptions: "DENY",
      xContentTypeOptions: "nosniff",
      referrerPolicy: "no-referrer",
    })
  )
  .use("*", strictCorsMiddleware)
  .use("/api/*", dbMiddleware)
  .onError(errorHandler)
  .notFound(notFoundHandler)
  .get("/", (c) =>
    c.json({
      service: "niwa-auth-api",
      status: "ok",
    })
  )
  .route("/.well-known", wellKnownRoutes)
  .route("/api/v1/sso", ssoRoutes)
  .route("/api/v1/account", accountRoutes)
  .route("/api/v1/auth", authRoutes)
  .route("/api/v1/acl", aclRoutes);

export type AppType = typeof app;
export default app;
