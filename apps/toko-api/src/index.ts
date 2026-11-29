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

const app = new Hono<AppEnv>();

app.use(
  "*",
  secureHeaders({
    xFrameOptions: "DENY",
    xContentTypeOptions: "nosniff",
    referrerPolicy: "strict-origin-when-cross-origin",
    crossOriginResourcePolicy: "same-site",
  })
);
app.use(
  "*",
  createOriginCorsMiddleware<AppEnv>({
    defaultAllowedOrigins: [
      "https://toko.hendrasadewa.com",
      "http://localhost:3005",
    ],
  })
);
app.use("/api/*", dbMiddleware);

app.onError(errorHandler);
app.notFound(notFoundHandler);

app.get("/", (c) =>
  c.json({
    service: "toko-api",
    status: "ok",
  })
);

app.route("/api/v1/me", meRoutes);
app.route("/api/v1/media", mediaRoutes);
app.route("/api/v1/public", publicRoutes);
app.route("/api/v1/admin", adminRoutes);

export default app;
