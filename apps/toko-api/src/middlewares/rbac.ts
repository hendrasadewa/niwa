import { createRbacMiddlewares } from "@niwa/api-core/middlewares";
import type { RoleName } from "../types/auth";
import type { AppEnv } from "../types/env";

export const { requireRole, requirePermission } = createRbacMiddlewares<
  AppEnv,
  RoleName
>({
  adminRole: "admin",
  getUser: (c) => c.get("user"),
});
