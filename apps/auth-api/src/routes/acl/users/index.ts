import { Hono } from "hono";
import type { AppEnv } from "../../../types/env";
import { validate } from "../../../validators";
import { aclUsersQuerySchema } from "../../../validators/acl";
import { getUserService } from "../../services";
import { aclUserByIdRoutes } from "./[userId]";

export const aclUsersRoutes = new Hono<AppEnv>()
  // GET /api/v1/acl/users
  .get("/", validate("query", aclUsersQuerySchema), async (c) => {
    const query = c.req.valid("query");
    const result = await getUserService(c).listUsers(query);
    return c.json(result);
  })
  .route("/:userId", aclUserByIdRoutes);
