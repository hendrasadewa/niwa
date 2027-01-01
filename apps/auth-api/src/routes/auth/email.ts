import { Hono } from "hono";
import { csrfGuard } from "../../middlewares/csrf";
import { requireSessionOrJwtMiddleware } from "../../middlewares/session";
import type { AppEnv } from "../../types/env";
import { buildClearSessionCookie } from "../../utils/cookie";
import { validate } from "../../validators";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "../../validators/auth";
import { getEmailVerificationService } from "../services";

export const authEmailRoutes = new Hono<AppEnv>()
  // POST /api/v1/auth/email/verify
  .post("/email/verify", validate("json", verifyEmailSchema), async (c) => {
    const { token } = c.req.valid("json");
    const result = await getEmailVerificationService(c).verifyEmail(token);
    return c.json({
      message: "Email verified successfully",
      ...result,
    });
  })
  // POST /api/v1/auth/email/resend
  .post(
    "/email/resend",
    csrfGuard,
    requireSessionOrJwtMiddleware,
    async (c) => {
      const user = c.get("user")!;
      await getEmailVerificationService(c).sendVerificationEmail({
        userId: user.id,
        enforceCooldown: true,
      });
      return c.json({
        message: "Verification email sent",
      });
    }
  )
  // POST /api/v1/auth/password/forgot
  .post(
    "/password/forgot",
    validate("json", forgotPasswordSchema),
    async (c) => {
      const { email } = c.req.valid("json");
      await getEmailVerificationService(c).requestPasswordReset(email);
      return c.json({
        message:
          "If an account exists for that email, a password reset link has been sent.",
      });
    }
  )
  // POST /api/v1/auth/password/reset
  .post("/password/reset", validate("json", resetPasswordSchema), async (c) => {
    const { token, new_password } = c.req.valid("json");
    const result = await getEmailVerificationService(c).resetPassword({
      rawToken: token,
      newPassword: new_password,
    });
    c.header("Set-Cookie", buildClearSessionCookie(c.req.url));
    return c.json({
      message: "Password reset successfully. Please sign in again.",
      ...result,
    });
  });
