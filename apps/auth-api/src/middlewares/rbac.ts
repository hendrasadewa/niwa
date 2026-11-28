import { createMiddleware } from "hono/factory";
import { AuthErrors } from "../errors/auth";
import { CommonErrors } from "@niwa/api-core/errors";
import type { AppEnv } from "../types/env";
import { isPlatformAdmin } from "../utils/rbac";

/**
 * Middleware requiring the authenticated caller to hold the central IdP
 * platform `admin` role (`auth-web:admin`).
 */
export const requireAdmin = createMiddleware<AppEnv>(async (c, next) => {
  const user = c.get("user");
  if (!user) {
    throw CommonErrors.unauthorized();
  }

  if (!isPlatformAdmin(user)) {
    throw AuthErrors.adminRequired();
  }

  await next();
});
