import { Hono } from "hono";
import type { AppEnv } from "../../types/env";
import { validate } from "../../validators";
import {
  appFilterQuerySchema,
  createRoleSchema,
  roleIdParamSchema,
  updateRolePermissionsSchema,
} from "../../validators/acl";
import { getRoleService } from "../services";

export const aclRolesRoutes = new Hono<AppEnv>()
  // GET /api/v1/acl/roles
  .get("/", validate("query", appFilterQuerySchema), async (c) => {
    const { app_id } = c.req.valid("query");
    const roles = await getRoleService(c).listRoles(app_id);
    return c.json({ roles });
  })
  // POST /api/v1/acl/roles
  .post("/", validate("json", createRoleSchema), async (c) => {
    const body = c.req.valid("json");
    const role = await getRoleService(c).createRole(body);
    return c.json({ role }, 201);
  })
  // PUT /api/v1/acl/roles/:roleId/permissions
  .put(
    "/:roleId/permissions",
    validate("param", roleIdParamSchema),
    validate("json", updateRolePermissionsSchema),
    async (c) => {
      const { roleId } = c.req.valid("param");
      const { permission_slugs } = c.req.valid("json");
      const role = await getRoleService(c).updateRolePermissions({
        roleId,
        permission_slugs,
      });
      return c.json({ role });
    }
  )
  // DELETE /api/v1/acl/roles/:roleId
  .delete("/:roleId", validate("param", roleIdParamSchema), async (c) => {
    const { roleId } = c.req.valid("param");
    const { id } = await getRoleService(c).deleteRole(roleId);
    return c.json({
      message: "Role deleted successfully",
      id,
    });
  });
