import { Hono } from "hono";
import type { AppEnv } from "../../../types/env";
import { buildClearSessionCookie } from "../../../utils/cookie";
import { validate } from "../../../validators";
import { sessionIdParamSchema } from "../../../validators/sso";
import { getAccountService } from "../../services";

export const accountSessionByIdRoutes = new Hono<AppEnv>()
  // DELETE /api/v1/account/sessions/:id
  .delete("/", validate("param", sessionIdParamSchema), async (c) => {
    const user = c.get("user")!;
    const currentSession = c.get("idpSession");
    const { id } = c.req.valid("param");
    await getAccountService(c).revokeSession(user.id, id);

    if (currentSession && currentSession.id === id) {
      c.header("Set-Cookie", buildClearSessionCookie(c.req.url));
    }

    return c.json({ message: "Session revoked" });
  });
