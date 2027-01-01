import { Hono } from "hono";
import { authMiddleware } from "../../middlewares/auth";
import { createRateLimitMiddleware } from "../../middlewares/rate-limit";
import type { AppEnv } from "../../types/env";
import {
  buildClearSessionCookie,
  buildSessionSetCookie,
} from "../../utils/cookie";
import { validate } from "../../validators";
import {
  changePasswordSchema,
  loginSchema,
  logoutSchema,
  refreshTokenSchema,
  registerSchema,
} from "../../validators/auth";
import {
  getAuthService,
  getEmailVerificationService,
  getSsoService,
} from "../services";

const authRateLimit = createRateLimitMiddleware({
  bucket: "auth-core",
  maxRequests: 20,
  windowMs: 60_000,
});

export const authCoreRoutes = new Hono<AppEnv>()
  // POST /api/v1/auth/register
  .post(
    "/register",
    authRateLimit,
    validate("json", registerSchema),
    async (c) => {
      const body = c.req.valid("json");
      const userAgent = c.req.header("User-Agent");
      const result = await getAuthService(c).register({
        ...body,
        userAgent,
      });

      const issuedSession = await getSsoService(c).issueSessionForUser({
        userId: result.user.id,
        amr: ["pwd"],
        ipAddress: c.req.header("CF-Connecting-IP") ?? null,
        userAgent,
      });
      c.header(
        "Set-Cookie",
        buildSessionSetCookie({
          requestUrl: c.req.url,
          value: issuedSession.rawToken,
          maxAgeSeconds: issuedSession.maxAge,
        })
      );

      // Best-effort verification email on registration (user can also resend from /account)
      try {
        await getEmailVerificationService(c).sendVerificationEmail({
          userId: result.user.id,
          enforceCooldown: false,
        });
      } catch (err) {
        console.error("[niwa-auth:register-verification-email-failed]", err);
      }

      return c.json(result, 201);
    }
  )
  // POST /api/v1/auth/login
  .post("/login", authRateLimit, validate("json", loginSchema), async (c) => {
    const body = c.req.valid("json");
    const userAgent = c.req.header("User-Agent");
    const result = await getAuthService(c).login({
      ...body,
      userAgent,
    });

    const issuedSession = await getSsoService(c).issueSessionForUser({
      userId: result.user.id,
      amr: ["pwd"],
      ipAddress: c.req.header("CF-Connecting-IP") ?? null,
      userAgent,
    });
    c.header(
      "Set-Cookie",
      buildSessionSetCookie({
        requestUrl: c.req.url,
        value: issuedSession.rawToken,
        maxAgeSeconds: issuedSession.maxAge,
      })
    );

    return c.json(result);
  })
  // POST /api/v1/auth/refresh
  .post(
    "/refresh",
    authRateLimit,
    validate("json", refreshTokenSchema),
    async (c) => {
      const { refresh_token } = c.req.valid("json");
      const result = await getAuthService(c).refresh({
        refreshToken: refresh_token,
        userAgent: c.req.header("User-Agent"),
      });
      return c.json(result);
    }
  )
  // POST /api/v1/auth/logout
  .post("/logout", validate("json", logoutSchema), async (c) => {
    const { refresh_token } = c.req.valid("json");
    await getAuthService(c).logout(refresh_token);
    c.header("Set-Cookie", buildClearSessionCookie(c.req.url));
    return c.json({ message: "Logged out successfully" });
  })
  // POST /api/v1/auth/logout-all
  .post("/logout-all", authMiddleware, async (c) => {
    const user = c.get("user")!;
    const revokedCount = await getAuthService(c).logoutAll(user.id);
    c.header("Set-Cookie", buildClearSessionCookie(c.req.url));
    return c.json({
      message: "Logged out from all sessions",
      revoked_sessions: revokedCount,
    });
  })
  // GET /api/v1/auth/sessions
  .get("/sessions", authMiddleware, async (c) => {
    const user = c.get("user")!;
    const sessions = await getAuthService(c).listSessions(user.id);
    return c.json({ sessions });
  })
  // PUT /api/v1/auth/password
  .put(
    "/password",
    authMiddleware,
    validate("json", changePasswordSchema),
    async (c) => {
      const currentUser = c.get("user")!;
      const { current_password, new_password, revoke_other_sessions } =
        c.req.valid("json");
      const result = await getAuthService(c).changePassword({
        currentUser,
        currentPassword: current_password,
        newPassword: new_password,
        revokeOtherSessions: revoke_other_sessions,
        userAgent: c.req.header("User-Agent"),
      });
      return c.json({
        message: "Password updated successfully",
        ...result,
      });
    }
  );
