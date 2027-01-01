import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { validate } from "../../../../validators";
import {
  roleIdParamSchema,
  updateRolePermissionsSchema,
} from "../../../../validators/acl";
import { getRoleService } from "../../../services";

export const aclRoleByIdRoutes = new Hono<AppEnv>()
  // PUT /api/v1/acl/roles/:roleId/permissions
  .put(
    "/permissions",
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
  .delete("/", validate("param", roleIdParamSchema), async (c) => {
    const { roleId } = c.req.valid("param");
    const { id } = await getRoleService(c).deleteRole(roleId);
    return c.json({
      message: "Role deleted successfully",
      id,
    });
  });
