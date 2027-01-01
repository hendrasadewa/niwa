import { Hono } from "hono";
import type { AppEnv } from "../../../../types/env";
import { validate } from "../../../../validators";
import { appIdParamSchema, updateAppSchema } from "../../../../validators/acl";
import { getAppService } from "../../../services";

export const aclAppByIdRoutes = new Hono<AppEnv>()
  // PUT /api/v1/acl/apps/:appId
  .put(
    "/",
    validate("param", appIdParamSchema),
    validate("json", updateAppSchema),
    async (c) => {
      const { appId } = c.req.valid("param");
      const body = c.req.valid("json");
      const app = await getAppService(c).updateApp(appId, body);
      return c.json({ app });
    }
  );
