import {
  executeChangePassword,
  executeLoginWithPassword,
  executeLogoutAllSessions,
  executeLogoutRefreshToken,
  executeRefreshSession,
  executeRegisterUser,
} from "@niwa/oauth/application";
import { createRefreshToken } from "@niwa/oauth/domain/sessions";
import { createDrizzleIdpSessionRepository } from "../adapters/idp-session-repository";
import {
  createJwtAccessTokenSigner,
  cryptoTokenGenerator,
  pbkdf2PasswordHasher,
  sha256TokenHasher,
  systemClock,
  uuidGenerator,
} from "../adapters/infra-ports";
import { createDrizzleRefreshTokenRepository } from "../adapters/refresh-token-repository";
import { createDrizzleRoleRepository } from "../adapters/role-repository";
import { createDrizzleUserRepository } from "../adapters/user-repository";
import { createDrizzleUserRoleRepository } from "../adapters/user-role-repository";
import { mapOauthDomainError } from "../errors/map-domain-error";
import type { IdpSessionRepo } from "../repositories/idp-sessions";
import type { RefreshTokenRepo } from "../repositories/refresh-tokens";
import type { RoleRepo } from "../repositories/roles";
import type { UserRepo } from "../repositories/users";
import type {
  ActiveSessionResponse,
  AuthTokenResponse,
  AuthUserResponse,
} from "../types/auth";
import { signNiwaToken, type JwtSigningConfig } from "../utils/jwt";
import { toAuthUserResponseFromDomain } from "./mappers/user";

export type AuthServiceConfig = {
  jwtSigning: JwtSigningConfig;
  adminEmail?: string;
  accessTokenTtl: number;
  refreshTokenTtl: number;
};

export type AuthServiceDeps = {
  userRepo: UserRepo;
  roleRepo: RoleRepo;
  refreshTokenRepo: RefreshTokenRepo;
  idpSessionRepo?: IdpSessionRepo;
  ensureSeeded: () => Promise<void>;
  config: AuthServiceConfig;
};

export function createAuthService({
  userRepo,
  roleRepo,
  refreshTokenRepo,
  idpSessionRepo,
  ensureSeeded,
  config,
}: AuthServiceDeps) {
  const domainUserRepo = createDrizzleUserRepository(userRepo);
  const domainRoleRepo = createDrizzleRoleRepository(roleRepo);
  const domainUserRoleRepo = createDrizzleUserRoleRepository(roleRepo);
  const domainRefreshTokenRepo =
    createDrizzleRefreshTokenRepository(refreshTokenRepo);
  const domainIdpSessionRepo = idpSessionRepo
    ? createDrizzleIdpSessionRepository(idpSessionRepo)
    : undefined;
  const tokenSigner = createJwtAccessTokenSigner(config.jwtSigning);

  return {
    async register(input: {
      email: string;
      password: string;
      name: string;
      whatsapp_number?: string;
      app_id?: string;
      role?: string;
      userAgent?: string | null;
    }): Promise<AuthTokenResponse> {
      await ensureSeeded();

      try {
        const res = await executeRegisterUser(
          {
            email: input.email,
            password: input.password,
            name: input.name,
            whatsappNumber: input.whatsapp_number,
            appId: input.app_id,
            role: input.role,
            userAgent: input.userAgent,
            accessTokenTtl: config.accessTokenTtl,
            refreshTokenTtl: config.refreshTokenTtl,
          },
          {
            userRepo: domainUserRepo,
            roleRepo: domainRoleRepo,
            userRoleRepo: domainUserRoleRepo,
            refreshTokenRepo: domainRefreshTokenRepo,
            passwordHasher: pbkdf2PasswordHasher,
            tokenGenerator: cryptoTokenGenerator,
            tokenHasher: sha256TokenHasher,
            tokenSigner,
            ids: uuidGenerator,
            clock: systemClock,
          }
        );

        return {
          user: toAuthUserResponseFromDomain(
            res.user,
            res.appRoles,
            res.appPermissions
          ),
          token: res.accessToken,
          refresh_token: res.refreshToken,
          expires_in: res.expiresIn,
        };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "auth" });
      }
    },

    async login(input: {
      email: string;
      password: string;
      userAgent?: string | null;
    }): Promise<AuthTokenResponse> {
      await ensureSeeded();

      try {
        const res = await executeLoginWithPassword(
          {
            email: input.email,
            password: input.password,
            userAgent: input.userAgent,
            accessTokenTtl: config.accessTokenTtl,
            refreshTokenTtl: config.refreshTokenTtl,
          },
          {
            userRepo: domainUserRepo,
            userRoleRepo: domainUserRoleRepo,
            refreshTokenRepo: domainRefreshTokenRepo,
            passwordHasher: pbkdf2PasswordHasher,
            tokenGenerator: cryptoTokenGenerator,
            tokenHasher: sha256TokenHasher,
            tokenSigner,
            ids: uuidGenerator,
            clock: systemClock,
          }
        );

        return {
          user: toAuthUserResponseFromDomain(
            res.user,
            res.appRoles,
            res.appPermissions
          ),
          token: res.accessToken,
          refresh_token: res.refreshToken,
          expires_in: res.expiresIn,
        };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "auth" });
      }
    },

    async refresh(input: {
      refreshToken: string;
      userAgent?: string | null;
    }): Promise<AuthTokenResponse> {
      try {
        const res = await executeRefreshSession(
          {
            refreshToken: input.refreshToken,
            userAgent: input.userAgent,
            accessTokenTtl: config.accessTokenTtl,
            refreshTokenTtl: config.refreshTokenTtl,
          },
          {
            userRepo: domainUserRepo,
            userRoleRepo: domainUserRoleRepo,
            refreshTokenRepo: domainRefreshTokenRepo,
            tokenGenerator: cryptoTokenGenerator,
            tokenHasher: sha256TokenHasher,
            tokenSigner,
            ids: uuidGenerator,
            clock: systemClock,
          }
        );

        return {
          user: toAuthUserResponseFromDomain(
            res.user,
            res.appRoles,
            res.appPermissions
          ),
          token: res.accessToken,
          refresh_token: res.refreshToken,
          expires_in: res.expiresIn,
        };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "auth" });
      }
    },

    async logout(refreshToken?: string): Promise<void> {
      await executeLogoutRefreshToken(
        { refreshToken },
        {
          refreshTokenRepo: domainRefreshTokenRepo,
          tokenHasher: sha256TokenHasher,
          clock: systemClock,
        }
      );
    },

    async logoutAll(userId: string): Promise<number> {
      const res = await executeLogoutAllSessions(
        { userId },
        {
          refreshTokenRepo: domainRefreshTokenRepo,
          idpSessionRepo: domainIdpSessionRepo,
          clock: systemClock,
        }
      );
      return res.totalRevoked;
    },

    // CQRS-Lite direct read
    async listSessions(userId: string): Promise<ActiveSessionResponse[]> {
      const now = systemClock.nowSeconds();
      return refreshTokenRepo.listActiveByUser(userId, now);
    },

    async changePassword(input: {
      currentUser: AuthUserResponse;
      currentPassword: string;
      newPassword: string;
      revokeOtherSessions?: boolean;
      userAgent?: string | null;
    }): Promise<AuthTokenResponse> {
      let updatedAt: number;
      try {
        const res = await executeChangePassword(
          {
            userId: input.currentUser.id,
            currentPassword: input.currentPassword,
            newPassword: input.newPassword,
            revokeOtherSessions: input.revokeOtherSessions,
          },
          {
            userRepo: domainUserRepo,
            refreshTokenRepo: domainRefreshTokenRepo,
            idpSessionRepo: domainIdpSessionRepo,
            passwordHasher: pbkdf2PasswordHasher,
            clock: systemClock,
          }
        );
        updatedAt = res.updatedAt;
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "auth" });
      }

      const { app_roles, app_permissions } =
        await roleRepo.getUserAppRolesAndPermissions(input.currentUser.id);

      const updatedUser: AuthUserResponse = {
        ...input.currentUser,
        app_roles,
        app_permissions,
        updated_at: updatedAt,
      };

      const token = await signNiwaToken(updatedUser, config.jwtSigning, {
        ttlSeconds: config.accessTokenTtl,
      });

      const now = systemClock.nowSeconds();
      const rawRefreshToken = cryptoTokenGenerator.generateRefreshToken();
      const refreshHash = await sha256TokenHasher.hash(rawRefreshToken);
      await domainRefreshTokenRepo.create(
        createRefreshToken({
          id: uuidGenerator.nextId(),
          userId: input.currentUser.id,
          familyId: uuidGenerator.nextId(),
          tokenHash: refreshHash,
          expiresAt: now + config.refreshTokenTtl,
          userAgent: input.userAgent,
          createdAt: now,
        })
      );

      return {
        user: updatedUser,
        token,
        refresh_token: rawRefreshToken,
        expires_in: config.accessTokenTtl,
      };
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
