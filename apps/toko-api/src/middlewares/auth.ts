import { AppError } from "@niwa/api-core/errors";
import { createMiddleware } from "hono/factory";
import { AuthErrors } from "../errors/auth";
import type { AuthUser, NiwaJwtPayload, RoleName } from "../types/auth";
import type { AppEnv } from "../types/env";
import { TOKO_APP_ID } from "../utils/id";
import { verifyNiwaToken } from "../utils/jwt";

export const authMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const authHeader = c.req.header("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw AuthErrors.missingAuthHeader();
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    throw AuthErrors.missingBearerToken();
  }

  let verified: NiwaJwtPayload;
  try {
    verified = await verifyNiwaToken(token, {
      authApi: c.env.AUTH_API,
      authApiUrl: c.env.AUTH_API_URL,
      issuer: c.env.JWT_ISSUER,
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw AuthErrors.invalidOrExpiredJwt();
  }

  if (
    !verified ||
    typeof verified.sub !== "string" ||
    typeof verified.email !== "string" ||
    typeof verified.name !== "string"
  ) {
    throw AuthErrors.invalidTokenPayload();
  }

  const tokoRoles = Array.isArray(verified.app_roles?.[TOKO_APP_ID])
    ? (verified.app_roles[TOKO_APP_ID] as RoleName[])
    : Array.isArray(verified.roles)
      ? (verified.roles as RoleName[])
      : [];
  const tokoPermissions = Array.isArray(verified.app_permissions?.[TOKO_APP_ID])
    ? verified.app_permissions[TOKO_APP_ID]
    : Array.isArray(verified.permissions)
      ? verified.permissions
      : [];

  const user: AuthUser = {
    id: verified.sub,
    name: verified.name,
    email: verified.email,
    whatsapp_number: verified.whatsapp_number ?? "",
    roles: tokoRoles,
    permissions: tokoPermissions,
    created_at: verified.created_at ?? verified.iat,
  };

  c.set("jwtPayload", verified);
  c.set("authToken", token);
  c.set("user", user);

  await next();
});
