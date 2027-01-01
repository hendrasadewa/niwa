import { Hono } from "hono";
import type { AppEnv } from "../../../types/env";
import { validate } from "../../../validators";
import { appIdParamSchema } from "../../../validators/sso";
import { getAccountService } from "../../services";

export const accountAppByIdRoutes = new Hono<AppEnv>()
  // DELETE /api/v1/account/apps/:appId
  .delete("/", validate("param", appIdParamSchema), async (c) => {
    const user = c.get("user")!;
    const { appId } = c.req.valid("param");
    await getAccountService(c).revokeAppConsent(user.id, appId);
    return c.json({ message: "App consent revoked", app_id: appId });
  });
