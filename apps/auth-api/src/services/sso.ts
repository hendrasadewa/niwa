import {
  executeExchangeSsoToken,
  executeIssueIdpSession,
  executeRevokeIdpSession,
  executeSubmitSsoConsent,
} from "@niwa/oauth/application";
import { createDrizzleAppRepository } from "../adapters/app-repository";
import { createDrizzleConsentRepository } from "../adapters/consent-repository";
import { createDrizzleIdpSessionRepository } from "../adapters/idp-session-repository";
import {
  createJwtAccessTokenSigner,
  cryptoTokenGenerator,
  sha256TokenHasher,
  systemClock,
  uuidGenerator,
} from "../adapters/infra-ports";
import { createDrizzleRoleRepository } from "../adapters/role-repository";
import { createDrizzleUserRoleRepository } from "../adapters/user-role-repository";
import { mapOauthDomainError } from "../errors/map-domain-error";
import type { AppRepo } from "../repositories/apps";
import type { ConsentRepo } from "../repositories/consents";
import type { IdpSessionRepo } from "../repositories/idp-sessions";
import type { RoleRepo } from "../repositories/roles";
import type { AuthUserResponse } from "../types/auth";
import type {
  IdpSessionInfo,
  SsoConsentResponse,
  SsoTokenResponse,
} from "../types/sso";
import type { JwtSigningConfig } from "../utils/jwt";

export type SsoServiceConfig = {
  jwtSigning: JwtSigningConfig;
  accessTokenTtl: number;
  idpSessionTtl: number;
  authWebUrl: string;
};

export type SsoServiceDeps = {
  appRepo: AppRepo;
  roleRepo: RoleRepo;
  idpSessionRepo: IdpSessionRepo;
  consentRepo: ConsentRepo;
  ensureSeeded: () => Promise<void>;
  config: SsoServiceConfig;
};

export function createSsoService({
  appRepo,
  roleRepo,
  idpSessionRepo,
  consentRepo,
  ensureSeeded,
  config,
}: SsoServiceDeps) {
  const domainAppRepo = createDrizzleAppRepository(appRepo);
  const domainRoleRepo = createDrizzleRoleRepository(roleRepo);
  const domainUserRoleRepo = createDrizzleUserRoleRepository(roleRepo);
  const domainIdpSessionRepo =
    createDrizzleIdpSessionRepository(idpSessionRepo);
  const domainConsentRepo = createDrizzleConsentRepository(consentRepo);
  const tokenSigner = createJwtAccessTokenSigner(config.jwtSigning);

  return {
    async issueSessionForUser(input: {
      userId: string;
      amr?: string[];
      ipAddress?: string | null;
      userAgent?: string | null;
    }): Promise<{
      session: IdpSessionInfo;
      rawToken: string;
      maxAge: number;
    }> {
      const res = await executeIssueIdpSession(
        {
          userId: input.userId,
          amr: input.amr,
          ipAddress: input.ipAddress,
          userAgent: input.userAgent,
          idpSessionTtl: config.idpSessionTtl,
        },
        {
          idpSessionRepo: domainIdpSessionRepo,
          tokenGenerator: cryptoTokenGenerator,
          tokenHasher: sha256TokenHasher,
          ids: uuidGenerator,
          clock: systemClock,
        }
      );

      return {
        session: {
          id: res.session.id,
          user_id: res.session.userId,
          amr: [...res.session.amr],
          ip_address: res.session.ipAddress,
          user_agent: res.session.userAgent,
          last_seen_at: res.session.lastSeenAt,
          expires_at: res.session.expiresAt,
          created_at: res.session.createdAt,
        },
        rawToken: res.rawToken,
        maxAge: res.maxAge,
      };
    },

    async exchangeToken(input: {
      session?: IdpSessionInfo;
      user?: AuthUserResponse;
      appId: string;
      redirectUri?: string;
    }): Promise<SsoTokenResponse> {
      await ensureSeeded();

      try {
        const res = await executeExchangeSsoToken(
          {
            appId: input.appId,
            redirectUri: input.redirectUri,
            session: input.session
              ? { id: input.session.id, amr: input.session.amr }
              : undefined,
            subject: input.user
              ? {
                  id: input.user.id,
                  email: input.user.email,
                  name: input.user.name,
                  whatsappNumber: input.user.whatsapp_number,
                  isActive: input.user.is_active,
                  emailVerifiedAt: input.user.email_verified_at,
                  appRoles: input.user.app_roles,
                  appPermissions: input.user.app_permissions,
                  createdAt: input.user.created_at,
                  updatedAt: input.user.updated_at,
                }
              : undefined,
            accessTokenTtl: config.accessTokenTtl,
            authWebUrl: config.authWebUrl,
          },
          {
            appRepo: domainAppRepo,
            consentRepo: domainConsentRepo,
            tokenSigner,
          }
        );

        if (res.status === "unauthenticated") {
          return { status: "unauthenticated" };
        }

        if (res.status === "consent_required") {
          return {
            status: "consent_required",
            app: {
              id: res.app.id,
              name: res.app.name,
              description: res.app.description,
              icon_url: res.app.iconUrl,
              default_role_name: res.app.defaultRoleName,
              require_consent: res.app.requireConsent,
            },
            consent_url: res.consentUrl,
          };
        }

        return {
          status: "authenticated",
          token: res.token,
          expires_in: res.expiresIn,
          user: input.user!,
        };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "sso" });
      }
    },

    async submitConsent(input: {
      user: AuthUserResponse;
      appId: string;
      decision: "approve" | "deny";
      redirectUri?: string;
    }): Promise<SsoConsentResponse> {
      await ensureSeeded();

      try {
        const res = await executeSubmitSsoConsent(
          {
            userId: input.user.id,
            appId: input.appId,
            decision: input.decision,
            redirectUri: input.redirectUri,
          },
          {
            appRepo: domainAppRepo,
            roleRepo: domainRoleRepo,
            userRoleRepo: domainUserRoleRepo,
            consentRepo: domainConsentRepo,
            clock: systemClock,
          }
        );

        return {
          approved: res.approved,
          app_id: res.appId,
          ...(res.redirectUri ? { redirect_uri: res.redirectUri } : {}),
        };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "sso" });
      }
    },

    async logoutSession(sessionId?: string): Promise<void> {
      await executeRevokeIdpSession(
        { sessionId },
        {
          idpSessionRepo: domainIdpSessionRepo,
          clock: systemClock,
        }
      );
    },
  };
}

export type SsoService = ReturnType<typeof createSsoService>;
