import { Hono } from "hono";
import { csrfGuard, requireAuthWebOrigin } from "../../middlewares/csrf";
import {
  optionalSessionMiddleware,
  requireSessionMiddleware,
} from "../../middlewares/session";
import type { AppEnv } from "../../types/env";
import { buildClearSessionCookie } from "../../utils/cookie";
import { validate } from "../../validators";
import { ssoConsentSchema, ssoTokenSchema } from "../../validators/sso";
import { getSsoService } from "../services";

export const ssoRoutes = new Hono<AppEnv>()
  // All SSO endpoints are cookie-authenticated POST routes protected by CSRF guard
  .use("*", csrfGuard)
  // POST /api/v1/sso/token
  .post(
    "/token",
    optionalSessionMiddleware,
    validate("json", ssoTokenSchema),
    async (c) => {
      const { app_id, redirect_uri } = c.req.valid("json");
      const result = await getSsoService(c).exchangeToken({
        session: c.get("idpSession"),
        user: c.get("user"),
        appId: app_id,
        redirectUri: redirect_uri,
      });
      return c.json(result);
    }
  )
  // POST /api/v1/sso/consent
  .post(
    "/consent",
    requireAuthWebOrigin,
    requireSessionMiddleware,
    validate("json", ssoConsentSchema),
    async (c) => {
      const user = c.get("user")!;
      const { app_id, decision, redirect_uri } = c.req.valid("json");
      const result = await getSsoService(c).submitConsent({
        user,
        appId: app_id,
        decision,
        redirectUri: redirect_uri,
      });
      return c.json(result);
    }
  )
  // POST /api/v1/sso/logout
  .post("/logout", optionalSessionMiddleware, async (c) => {
    const session = c.get("idpSession");
    await getSsoService(c).logoutSession(session?.id);
    c.header("Set-Cookie", buildClearSessionCookie(c.req.url));
    return c.json({ message: "Logged out successfully" });
  });
