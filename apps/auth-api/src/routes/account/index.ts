import { Hono } from "hono";
import { csrfGuard } from "../../middlewares/csrf";
import { requireSessionOrJwtMiddleware } from "../../middlewares/session";
import type { AppEnv } from "../../types/env";
import { buildClearSessionCookie } from "../../utils/cookie";
import { validate } from "../../validators";
import {
  changePasswordSchema,
  passkeyRegisterVerifySchema,
  updateUserSchema,
} from "../../validators/auth";
import { getAccountService, getPasskeyService } from "../services";
import { accountAppByIdRoutes } from "./apps/[appId]";
import { accountPasskeyByIdRoutes } from "./passkeys/[id]";
import { accountSessionByIdRoutes } from "./sessions/[id]";

export const accountRoutes = new Hono<AppEnv>()
  // Protect mutating routes against CSRF and require an active session or ES256 JWT
  .use("*", csrfGuard, requireSessionOrJwtMiddleware)
  // GET /api/v1/account/me
  .get("/me", (c) => {
    const user = c.get("user")!;
    return c.json({ user });
  })
  // PUT /api/v1/account/me
  .put("/me", validate("json", updateUserSchema), async (c) => {
    const currentUser = c.get("user")!;
    const updates = c.req.valid("json");
    const result = await getAccountService(c).updateProfile({
      currentUser,
      ...updates,
    });
    return c.json(result);
  })
  // PUT /api/v1/account/password
  .put("/password", validate("json", changePasswordSchema), async (c) => {
    const currentUser = c.get("user")!;
    const currentSession = c.get("idpSession");
    const { current_password, new_password, revoke_other_sessions } =
      c.req.valid("json");
    const result = await getAccountService(c).changePassword({
      currentUser,
      currentPassword: current_password,
      newPassword: new_password,
      currentSessionId: currentSession?.id,
      revokeOtherSessions: revoke_other_sessions,
    });
    return c.json({
      message: "Password updated successfully",
      ...result,
    });
  })
  // GET /api/v1/account/sessions
  .get("/sessions", async (c) => {
    const user = c.get("user")!;
    const currentSession = c.get("idpSession");
    const sessions = await getAccountService(c).listSessions(
      user.id,
      currentSession?.id
    );
    return c.json({ sessions });
  })
  // POST /api/v1/account/sessions/revoke-all
  .post("/sessions/revoke-all", async (c) => {
    const user = c.get("user")!;
    const revokedCount = await getAccountService(c).revokeAllSessions(user.id);
    c.header("Set-Cookie", buildClearSessionCookie(c.req.url));
    return c.json({
      message: "All sessions revoked",
      revoked_sessions: revokedCount,
    });
  })
  .route("/sessions/:id", accountSessionByIdRoutes)
  // GET /api/v1/account/apps
  .get("/apps", async (c) => {
    const user = c.get("user")!;
    const apps = await getAccountService(c).listConnectedApps(user.id);
    return c.json({ apps });
  })
  .route("/apps/:appId", accountAppByIdRoutes)
  // GET /api/v1/account/passkeys
  .get("/passkeys", async (c) => {
    const user = c.get("user")!;
    const passkeys = await getPasskeyService(c).listPasskeys(user.id);
    return c.json({ passkeys });
  })
  // POST /api/v1/account/passkeys/register/options
  .post("/passkeys/register/options", async (c) => {
    const user = c.get("user")!;
    const result = await getPasskeyService(c).startRegistration(user);
    return c.json(result);
  })
  // POST /api/v1/account/passkeys/register/verify
  .post(
    "/passkeys/register/verify",
    validate("json", passkeyRegisterVerifySchema),
    async (c) => {
      const user = c.get("user")!;
      const { challenge_id, name, response } = c.req.valid("json");
      const result = await getPasskeyService(c).verifyRegistration({
        user,
        challengeId: challenge_id,
        name,
        response,
      });
      return c.json(result, 201);
    }
  )
  .route("/passkeys/:id", accountPasskeyByIdRoutes);
