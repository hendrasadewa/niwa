import type { Context } from "hono";
import { ensureRbacSeeded } from "../db/seed";
import { createAppRepo } from "../repositories/apps";
import { createConsentRepo } from "../repositories/consents";
import { createIdpSessionRepo } from "../repositories/idp-sessions";
import { createMailerRepo } from "../repositories/mailer";
import { createPermissionRepo } from "../repositories/permissions";
import { createRefreshTokenRepo } from "../repositories/refresh-tokens";
import { createRoleRepo } from "../repositories/roles";
import { createUserRepo } from "../repositories/users";
import { createVerificationTokenRepo } from "../repositories/verification-tokens";
import { createWebAuthnRepo } from "../repositories/webauthn";
import { createAccountService } from "../services/account";
import { createAppService } from "../services/apps";
import { createAuthService } from "../services/auth";
import { createEmailVerificationService } from "../services/email-verification";
import { createPasskeyService } from "../services/passkeys";
import { createPermissionService } from "../services/permissions";
import { createProfileService } from "../services/profile";
import { createRoleService } from "../services/roles";
import { createSsoService } from "../services/sso";
import { createUserService } from "../services/users";
import type { AppEnv } from "../types/env";
import { resolveAccessTokenTtl, resolveAuthWebUrl } from "../utils/jwt";
import { resolveIdpSessionTtl, resolveRefreshTokenTtl } from "../utils/token";
import { resolveWebAuthnConfig } from "../utils/webauthn";

function getJwtSigningConfig(c: Context<AppEnv>) {
  return {
    activeKid: c.env.JWT_ACTIVE_KID,
    privateKeyJwk: c.env.JWT_PRIVATE_KEY_JWK,
    extraPublicJwks: c.env.JWT_PUBLIC_JWKS_EXTRA,
    issuer: c.env.JWT_ISSUER,
  };
}

export function getAuthService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createAuthService({
    userRepo: createUserRepo(db),
    roleRepo: createRoleRepo(db),
    refreshTokenRepo: createRefreshTokenRepo(db),
    idpSessionRepo: createIdpSessionRepo(db),
    ensureSeeded: () => ensureRbacSeeded(db),
    config: {
      jwtSigning: getJwtSigningConfig(c),
      adminEmail: c.env.ADMIN_EMAIL,
      accessTokenTtl: resolveAccessTokenTtl(c.env.ACCESS_TOKEN_TTL_SECONDS),
      refreshTokenTtl: resolveRefreshTokenTtl(c.env.REFRESH_TOKEN_TTL_SECONDS),
    },
  });
}

export function getSsoService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createSsoService({
    appRepo: createAppRepo(db),
    roleRepo: createRoleRepo(db),
    idpSessionRepo: createIdpSessionRepo(db),
    consentRepo: createConsentRepo(db),
    ensureSeeded: () => ensureRbacSeeded(db),
    config: {
      jwtSigning: getJwtSigningConfig(c),
      accessTokenTtl: resolveAccessTokenTtl(c.env.ACCESS_TOKEN_TTL_SECONDS),
      idpSessionTtl: resolveIdpSessionTtl(c.env.IDP_SESSION_TTL_SECONDS),
      authWebUrl: resolveAuthWebUrl(c.env.AUTH_WEB_URL),
    },
  });
}

export function getAccountService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createAccountService({
    userRepo: createUserRepo(db),
    roleRepo: createRoleRepo(db),
    idpSessionRepo: createIdpSessionRepo(db),
    consentRepo: createConsentRepo(db),
    refreshTokenRepo: createRefreshTokenRepo(db),
  });
}

export function getEmailVerificationService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createEmailVerificationService({
    userRepo: createUserRepo(db),
    verificationTokenRepo: createVerificationTokenRepo(db),
    idpSessionRepo: createIdpSessionRepo(db),
    refreshTokenRepo: createRefreshTokenRepo(db),
    mailer: createMailerRepo({
      resendApiKey: c.env.RESEND_API_KEY,
      emailFrom: c.env.EMAIL_FROM,
    }),
    config: {
      authWebUrl: resolveAuthWebUrl(c.env.AUTH_WEB_URL),
    },
  });
}

export function getPasskeyService(c: Context<AppEnv>) {
  const db = c.get("db");
  const authWebUrl = resolveAuthWebUrl(c.env.AUTH_WEB_URL);
  return createPasskeyService({
    userRepo: createUserRepo(db),
    roleRepo: createRoleRepo(db),
    webauthnRepo: createWebAuthnRepo(db),
    config: resolveWebAuthnConfig({
      authWebUrl,
      rpId: c.env.WEBAUTHN_RP_ID,
      origin: c.env.WEBAUTHN_ORIGIN,
      rpName: c.env.WEBAUTHN_RP_NAME,
    }),
  });
}

export function getProfileService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createProfileService({
    userRepo: createUserRepo(db),
    roleRepo: createRoleRepo(db),
    ensureSeeded: () => ensureRbacSeeded(db),
    config: {
      jwtSigning: getJwtSigningConfig(c),
      accessTokenTtl: resolveAccessTokenTtl(c.env.ACCESS_TOKEN_TTL_SECONDS),
    },
  });
}

export function getAppService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createAppService({
    appRepo: createAppRepo(db),
    roleRepo: createRoleRepo(db),
    permissionRepo: createPermissionRepo(db),
    ensureSeeded: () => ensureRbacSeeded(db),
  });
}

export function getRoleService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createRoleService({
    appRepo: createAppRepo(db),
    roleRepo: createRoleRepo(db),
    permissionRepo: createPermissionRepo(db),
    ensureSeeded: () => ensureRbacSeeded(db),
  });
}

export function getPermissionService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createPermissionService({
    appRepo: createAppRepo(db),
    permissionRepo: createPermissionRepo(db),
    ensureSeeded: () => ensureRbacSeeded(db),
  });
}

export function getUserService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createUserService({
    userRepo: createUserRepo(db),
    appRepo: createAppRepo(db),
    roleRepo: createRoleRepo(db),
    refreshTokenRepo: createRefreshTokenRepo(db),
    idpSessionRepo: createIdpSessionRepo(db),
    ensureSeeded: () => ensureRbacSeeded(db),
  });
}
