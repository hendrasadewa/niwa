import { errorHandler, notFoundHandler } from "@niwa/api-core/errors";
import { createOriginCorsMiddleware } from "@niwa/api-core/middlewares";
import { Hono } from "hono";
import { dbMiddleware } from "./middlewares/db";
import { publicRoutes } from "./routes/public";
import { studioRoutes } from "./routes/studio";
import type { AppEnv } from "./types/env";

const app = new Hono<AppEnv>()
  .use(
    "*",
    createOriginCorsMiddleware<AppEnv>({
      defaultAllowedOrigins: ["https://blog.hendrasadewa.com"],
    })
  )
  .use("/api/*", dbMiddleware)
  .onError(errorHandler)
  .notFound(notFoundHandler)
  .get("/", (c) =>
    c.json({
      service: "blog-api",
      status: "ok",
    })
  )
  .route("/api/v1/public", publicRoutes)
  .route("/api/v1/studio", studioRoutes);

export type AppType = typeof app;
export default app;
