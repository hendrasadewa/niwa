import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { validate } from "../../../../validators";
import { permissionIdParamSchema } from "../../../../validators/acl";
import { getPermissionService } from "../../../services";

export const aclPermissionByIdRoutes = new Hono<AppEnv>()
  // DELETE /api/v1/acl/permissions/:permissionId
  .delete("/", validate("param", permissionIdParamSchema), async (c) => {
    const { permissionId } = c.req.valid("param");
    const { id } = await getPermissionService(c).deletePermission(permissionId);
    return c.json({
      message: "Permission deleted successfully",
      id,
    });
  });
