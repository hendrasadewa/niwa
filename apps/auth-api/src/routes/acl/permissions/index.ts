import { Hono } from "hono";
import type { AppEnv } from "../../../types/env";
import { validate } from "../../../validators";
import {
  appFilterQuerySchema,
  createPermissionSchema,
} from "../../../validators/acl";
import { getPermissionService } from "../../services";
import { aclPermissionByIdRoutes } from "./[permissionId]";

export const aclPermissionsRoutes = new Hono<AppEnv>()
  // GET /api/v1/acl/permissions
  .get("/", validate("query", appFilterQuerySchema), async (c) => {
    const { app_id } = c.req.valid("query");
    const permissions = await getPermissionService(c).listPermissions(app_id);
    return c.json({ permissions });
  })
  // POST /api/v1/acl/permissions
  .post("/", validate("json", createPermissionSchema), async (c) => {
    const body = c.req.valid("json");
    const permission = await getPermissionService(c).createPermission(body);
    return c.json({ permission }, 201);
  })
  .route("/:permissionId", aclPermissionByIdRoutes);
