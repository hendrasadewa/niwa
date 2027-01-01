import { errorHandler, notFoundHandler } from "@niwa/api-core/errors";
import { createOriginCorsMiddleware } from "@niwa/api-core/middlewares";
import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { dbMiddleware } from "./middlewares/db";
import { authRoutes } from "./routes/auth";
import { booksRoutes } from "./routes/books";
import { bookshelvesRoutes } from "./routes/bookshelves";
import { invitesRoutes } from "./routes/invites";
import { librariesRoutes } from "./routes/libraries";
import { meRoutes } from "./routes/me";
import { usersRoutes } from "./routes/users";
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
      defaultAllowedOrigins: ["https://pustaka.hendrasadewa.com"],
    })
  )
  .use("/api/*", dbMiddleware)
  .onError(errorHandler)
  .notFound(notFoundHandler)
  .get("/", (c) =>
    c.json({
      service: "pustaka-api",
      status: "ok",
    })
  )
  // Auth & Users (/api/v1/auth, /api/v1/users)
  .route("/api/v1/auth", authRoutes)
  .route("/api/v1/users", usersRoutes)
  // Libraries & Invites (/api/v1/libraries, /api/v1/invites)
  .route("/api/v1/libraries", librariesRoutes)
  .route("/api/v1/invites", invitesRoutes)
  // Inventory & Cloudflare R2 Media (/api/v1/bookshelves, /api/v1/books)
  .route("/api/v1/bookshelves", bookshelvesRoutes)
  .route("/api/v1/books", booksRoutes)
  // Personal Owned Books, Reading Lists & Reading Progress (/api/v1/me)
  .route("/api/v1/me", meRoutes);

export type AppType = typeof app;
export default app;
