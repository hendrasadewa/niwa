import { Hono } from "hono";
import type { AppEnv } from "../../../types/env";
import { validate } from "../../../validators";
import {
  appFilterQuerySchema,
  createAppSchema,
} from "../../../validators/acl";
import { getAppService } from "../../services";
import { aclAppByIdRoutes } from "./[appId]";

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
  .route("/:appId", aclAppByIdRoutes);
