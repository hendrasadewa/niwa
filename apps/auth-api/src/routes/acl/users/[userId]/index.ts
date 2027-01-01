import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { validate } from "../../../../validators";
import {
  setUserAppRolesSchema,
  updateUserStatusSchema,
  userIdParamSchema,
  userRoleMutationSchema,
} from "../../../../validators/acl";
import { getUserService } from "../../../services";

export const aclUserByIdRoutes = new Hono<AppEnv>()
  // GET /api/v1/acl/users/:userId
  .get("/", validate("param", userIdParamSchema), async (c) => {
    const { userId } = c.req.valid("param");
    const user = await getUserService(c).getUser(userId);
    return c.json({ user });
  })
  // PATCH /api/v1/acl/users/:userId/status
  .patch(
    "/status",
    validate("param", userIdParamSchema),
    validate("json", updateUserStatusSchema),
    async (c) => {
      const caller = c.get("user")!;
      const { userId } = c.req.valid("param");
      const { is_active } = c.req.valid("json");
      const result = await getUserService(c).updateStatus({
        callerId: caller.id,
        userId,
        is_active,
      });
      return c.json(result);
    }
  )
  // POST /api/v1/acl/users/:userId/roles
  .post(
    "/roles",
    validate("param", userIdParamSchema),
    validate("json", userRoleMutationSchema),
    async (c) => {
      const { userId } = c.req.valid("param");
      const { app_id, role } = c.req.valid("json");
      const user = await getUserService(c).grantRole({ userId, app_id, role });
      return c.json({ user });
    }
  )
  // DELETE /api/v1/acl/users/:userId/roles
  .delete(
    "/roles",
    validate("param", userIdParamSchema),
    validate("json", userRoleMutationSchema),
    async (c) => {
      const caller = c.get("user")!;
      const { userId } = c.req.valid("param");
      const { app_id, role } = c.req.valid("json");
      const user = await getUserService(c).revokeRole({
        callerId: caller.id,
        userId,
        app_id,
        role,
      });
      return c.json({ user });
    }
  )
  // PUT /api/v1/acl/users/:userId/roles
  .put(
    "/roles",
    validate("param", userIdParamSchema),
    validate("json", setUserAppRolesSchema),
    async (c) => {
      const caller = c.get("user")!;
      const { userId } = c.req.valid("param");
      const { app_id, roles } = c.req.valid("json");
      const user = await getUserService(c).setAppRoles({
        caller,
        userId,
        app_id,
        roles,
      });
      return c.json({ user });
    }
  );
