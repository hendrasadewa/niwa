import { Hono } from "hono";
import type { AppEnv } from "../../types/env";
import { buildSessionSetCookie } from "../../utils/cookie";
import { validate } from "../../validators";
import {
  passkeyLoginOptionsSchema,
  passkeyLoginVerifySchema,
} from "../../validators/auth";
import { getPasskeyService, getSsoService } from "../services";

export const authPasskeyRoutes = new Hono<AppEnv>()
  // POST /api/v1/auth/passkeys/login/options
  .post(
    "/passkeys/login/options",
    validate("json", passkeyLoginOptionsSchema),
    async (c) => {
      const { email } = c.req.valid("json");
      const result = await getPasskeyService(c).startLogin(email);
      return c.json(result);
    }
  )
  // POST /api/v1/auth/passkeys/login/verify
  .post(
    "/passkeys/login/verify",
    validate("json", passkeyLoginVerifySchema),
    async (c) => {
      const { challenge_id, response } = c.req.valid("json");
      const { user } = await getPasskeyService(c).verifyLogin({
        challengeId: challenge_id,
        response,
      });

      const issuedSession = await getSsoService(c).issueSessionForUser({
        userId: user.id,
        amr: ["webauthn"],
        ipAddress: c.req.header("CF-Connecting-IP") ?? null,
        userAgent: c.req.header("User-Agent"),
      });
      c.header(
        "Set-Cookie",
        buildSessionSetCookie({
          requestUrl: c.req.url,
          value: issuedSession.rawToken,
          maxAgeSeconds: issuedSession.maxAge,
        })
      );

      return c.json({ user });
    }
  );
