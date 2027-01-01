import { Hono } from "hono";
import type { AppEnv } from "../../types/env";
import { validate } from "../../validators";
import {
  appFilterQuerySchema,
  appIdParamSchema,
  createAppSchema,
  updateAppSchema,
} from "../../validators/acl";
import { getAppService } from "../services";

export const aclAppsRoutes = new Hono<AppEnv>()
  // GET /api/v1/acl/apps
  .get("/", validate("query", appFilterQuerySchema), async (c) => {
    const { app_id } = c.req.valid("query");
    const apps = await getAppService(c).listApps(app_id);
    return c.json({ apps });
  })
  // POST /api/v1/acl/apps
  .post("/", validate("json", createAppSchema), async (c) => {
    const body = c.req.valid("json");
    const app = await getAppService(c).createApp(body);
    return c.json({ app }, 201);
  })
  // PUT /api/v1/acl/apps/:appId
  .put(
    "/:appId",
    validate("param", appIdParamSchema),
    validate("json", updateAppSchema),
    async (c) => {
      const { appId } = c.req.valid("param");
      const body = c.req.valid("json");
      const app = await getAppService(c).updateApp(appId, body);
      return c.json({ app });
    }
  );
