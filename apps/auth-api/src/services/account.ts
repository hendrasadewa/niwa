import {
  executeChangePassword,
  executeLogoutAllSessions,
  executeRevokeAppConsent,
  executeRevokeIdpSession,
  executeUpdateProfile,
} from "@niwa/oauth/application";
import { createDrizzleConsentRepository } from "../adapters/consent-repository";
import { createDrizzleIdpSessionRepository } from "../adapters/idp-session-repository";
import { pbkdf2PasswordHasher, systemClock } from "../adapters/infra-ports";
import { createDrizzleRefreshTokenRepository } from "../adapters/refresh-token-repository";
import { createDrizzleUserRepository } from "../adapters/user-repository";
import { createDrizzleUserRoleRepository } from "../adapters/user-role-repository";
import { mapOauthDomainError } from "../errors/map-domain-error";
import type { ConsentRepo } from "../repositories/consents";
import type { IdpSessionRepo } from "../repositories/idp-sessions";
import type { RefreshTokenRepo } from "../repositories/refresh-tokens";
import type { RoleRepo } from "../repositories/roles";
import type { UserRepo } from "../repositories/users";
import type { AuthUserResponse } from "../types/auth";
import type {
  AccountSessionResponse,
  ConnectedAppResponse,
} from "../types/sso";
import { parseJsonStringArray } from "../utils/origin";

export type AccountServiceDeps = {
  userRepo: UserRepo;
  roleRepo: RoleRepo;
  idpSessionRepo: IdpSessionRepo;
  consentRepo: ConsentRepo;
  refreshTokenRepo: RefreshTokenRepo;
};

export function createAccountService({
  userRepo,
  roleRepo,
  idpSessionRepo,
  consentRepo,
  refreshTokenRepo,
}: AccountServiceDeps) {
  const domainUserRepo = createDrizzleUserRepository(userRepo);
  const domainUserRoleRepo = createDrizzleUserRoleRepository(roleRepo);
  const domainIdpSessionRepo =
    createDrizzleIdpSessionRepository(idpSessionRepo);
  const domainConsentRepo = createDrizzleConsentRepository(consentRepo);
  const domainRefreshTokenRepo =
    createDrizzleRefreshTokenRepository(refreshTokenRepo);

  return {
    async updateProfile(input: {
      currentUser: AuthUserResponse;
      name?: string;
      whatsapp_number?: string;
    }): Promise<{ user: AuthUserResponse }> {
      const res = await executeUpdateProfile(
        {
          userId: input.currentUser.id,
          currentName: input.currentUser.name,
          currentWhatsappNumber: input.currentUser.whatsapp_number,
          name: input.name,
          whatsappNumber: input.whatsapp_number,
        },
        {
          userRepo: domainUserRepo,
          userRoleRepo: domainUserRoleRepo,
          clock: systemClock,
        }
      );

      return {
        user: {
          ...input.currentUser,
          name: res.name,
          whatsapp_number: res.whatsappNumber,
          app_roles: res.appRoles,
          app_permissions: res.appPermissions,
          updated_at: res.updatedAt,
        },
      };
    },

    async changePassword(input: {
      currentUser: AuthUserResponse;
      currentPassword: string;
      newPassword: string;
      currentSessionId?: string;
      revokeOtherSessions?: boolean;
    }): Promise<{ revoked_sessions: number }> {
      try {
        const res = await executeChangePassword(
          {
            userId: input.currentUser.id,
            currentPassword: input.currentPassword,
            newPassword: input.newPassword,
            revokeOtherSessions: input.revokeOtherSessions,
            keepSessionId: input.currentSessionId,
          },
          {
            userRepo: domainUserRepo,
            refreshTokenRepo: domainRefreshTokenRepo,
            idpSessionRepo: domainIdpSessionRepo,
            passwordHasher: pbkdf2PasswordHasher,
            clock: systemClock,
          }
        );
        return { revoked_sessions: res.revokedSessions };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "auth" });
      }
    },

    // CQRS-Lite direct read
    async listSessions(
      userId: string,
      currentSessionId?: string
    ): Promise<AccountSessionResponse[]> {
      const now = systemClock.nowSeconds();
      const rows = await idpSessionRepo.listActiveByUser(userId, now);
      return rows.map((row) => ({
        id: row.id,
        user_id: row.user_id,
        amr: parseJsonStringArray(row.amr),
        ip_address: row.ip_address,
        user_agent: row.user_agent,
        last_seen_at: row.last_seen_at,
        expires_at: row.expires_at,
        created_at: row.created_at,
        is_current: Boolean(currentSessionId && row.id === currentSessionId),
      }));
    },

    async revokeSession(userId: string, sessionId: string): Promise<void> {
      try {
        await executeRevokeIdpSession(
          { userId, sessionId },
          {
            idpSessionRepo: domainIdpSessionRepo,
            clock: systemClock,
          }
        );
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "sso" });
      }
    },

    async revokeAllSessions(userId: string): Promise<number> {
      const res = await executeLogoutAllSessions(
        { userId },
        {
          refreshTokenRepo: domainRefreshTokenRepo,
          idpSessionRepo: domainIdpSessionRepo,
          clock: systemClock,
        }
      );
      return res.revokedIdpSessions;
    },

    // CQRS-Lite direct read
    async listConnectedApps(userId: string): Promise<ConnectedAppResponse[]> {
      const [consents, { app_roles }] = await Promise.all([
        consentRepo.listActiveByUser(userId),
        roleRepo.getUserAppRolesAndPermissions(userId),
      ]);

      return consents.map((c) => ({
        app_id: c.app_id,
        name: c.name,
        description: c.description,
        icon_url: c.icon_url,
        granted_scopes: parseJsonStringArray(c.granted_scopes),
        roles: app_roles[c.app_id] ?? [],
        consented_at: c.consented_at,
      }));
    },

    async revokeAppConsent(userId: string, appId: string): Promise<void> {
      try {
        await executeRevokeAppConsent(
          { userId, appId },
          {
            consentRepo: domainConsentRepo,
            clock: systemClock,
          }
        );
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "sso" });
      }
    },
  };
}

export type AccountService = ReturnType<typeof createAccountService>;
