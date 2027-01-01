import { Hono } from "hono";
import type { AppEnv } from "../../../types/env";
import { validate } from "../../../validators";
import {
  appFilterQuerySchema,
  createRoleSchema,
} from "../../../validators/acl";
import { getRoleService } from "../../services";
import { aclRoleByIdRoutes } from "./[roleId]";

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
  .route("/:roleId", aclRoleByIdRoutes);
