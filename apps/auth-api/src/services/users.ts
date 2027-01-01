import {
  executeGrantUserRole,
  executeRevokeUserRole,
  executeSetUserAppRoles,
  executeUpdateUserStatus,
} from "@niwa/oauth/application";
import { createDrizzleAppRepository } from "../adapters/app-repository";
import { createDrizzleIdpSessionRepository } from "../adapters/idp-session-repository";
import { systemClock } from "../adapters/infra-ports";
import { createDrizzleRefreshTokenRepository } from "../adapters/refresh-token-repository";
import { createDrizzleRoleRepository } from "../adapters/role-repository";
import { createDrizzleUserRepository } from "../adapters/user-repository";
import { createDrizzleUserRoleRepository } from "../adapters/user-role-repository";
import { AclErrors } from "../errors/acl";
import { mapOauthDomainError } from "../errors/map-domain-error";
import type { AppRepo } from "../repositories/apps";
import type { IdpSessionRepo } from "../repositories/idp-sessions";
import type { RefreshTokenRepo } from "../repositories/refresh-tokens";
import type { RoleRepo } from "../repositories/roles";
import type { UserRecord, UserRepo } from "../repositories/users";
import type { AuthUserResponse, UserWithSessionCount } from "../types/auth";
import {
  toAuthUserResponseFromDomain,
  toAuthUserResponseFromRecord,
} from "./mappers/user";

export type UserServiceDeps = {
  userRepo: UserRepo;
  appRepo: AppRepo;
  roleRepo: RoleRepo;
  refreshTokenRepo: RefreshTokenRepo;
  idpSessionRepo?: IdpSessionRepo;
  ensureSeeded: () => Promise<void>;
};

export function createUserService({
  userRepo,
  appRepo,
  roleRepo,
  refreshTokenRepo,
  idpSessionRepo,
  ensureSeeded,
}: UserServiceDeps) {
  const domainUserRepo = createDrizzleUserRepository(userRepo);
  const domainAppRepo = createDrizzleAppRepository(appRepo);
  const domainRoleRepo = createDrizzleRoleRepository(roleRepo);
  const domainUserRoleRepo = createDrizzleUserRoleRepository(roleRepo);
  const domainRefreshTokenRepo =
    createDrizzleRefreshTokenRepository(refreshTokenRepo);
  const domainIdpSessionRepo = idpSessionRepo
    ? createDrizzleIdpSessionRepository(idpSessionRepo)
    : undefined;

  async function hydrateUser(record: UserRecord): Promise<AuthUserResponse> {
    const { app_roles, app_permissions } =
      await roleRepo.getUserAppRolesAndPermissions(record.id);
    return toAuthUserResponseFromRecord(record, app_roles, app_permissions, {
      maskPii: true,
    });
  }

  return {
    // CQRS-Lite direct read
    async listUsers(filters: {
      search?: string;
      app_id?: string;
      role?: string;
      is_active?: boolean;
    }): Promise<{ total: number; users: AuthUserResponse[] }> {
      await ensureSeeded();

      const userRows = await userRepo.listFiltered({
        search: filters.search,
        isActive: filters.is_active,
      });

      const enriched = await Promise.all(userRows.map(hydrateUser));

      const filtered = enriched.filter((u) => {
        if (filters.app_id && filters.role) {
          return Boolean(u.app_roles[filters.app_id]?.includes(filters.role));
        }
        if (filters.app_id) {
          return Boolean(
            u.app_roles[filters.app_id] &&
              u.app_roles[filters.app_id]!.length > 0
          );
        }
        if (filters.role) {
          return Object.values(u.app_roles).some((list) =>
            list.includes(filters.role!)
          );
        }
        return true;
      });

      return {
        total: filtered.length,
        users: filtered,
      };
    },

    // CQRS-Lite direct read
    async getUser(userId: string): Promise<UserWithSessionCount> {
      const userRecord = await userRepo.findById(userId);
      if (!userRecord) {
        throw AclErrors.userNotFound();
      }

      const now = systemClock.nowSeconds();
      const [hydrated, activeSessionsCount] = await Promise.all([
        hydrateUser(userRecord),
        refreshTokenRepo.countActiveByUser(userRecord.id, now),
      ]);

      return {
        ...hydrated,
        active_sessions_count: activeSessionsCount,
      };
    },

    async updateStatus(input: {
      callerId: string;
      userId: string;
      is_active: boolean;
    }): Promise<{ user: AuthUserResponse; revoked_sessions: number }> {
      try {
        const res = await executeUpdateUserStatus(
          {
            callerId: input.callerId,
            userId: input.userId,
            isActive: input.is_active,
          },
          {
            userRepo: domainUserRepo,
            refreshTokenRepo: domainRefreshTokenRepo,
            idpSessionRepo: domainIdpSessionRepo,
            clock: systemClock,
          }
        );

        const { app_roles, app_permissions } =
          await roleRepo.getUserAppRolesAndPermissions(res.user.id);

        return {
          user: toAuthUserResponseFromDomain(
            res.user,
            app_roles,
            app_permissions,
            { maskPii: true }
          ),
          revoked_sessions: res.revokedSessions,
        };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "acl" });
      }
    },

    async grantRole(input: {
      userId: string;
      app_id: string;
      role: string;
    }): Promise<AuthUserResponse> {
      await ensureSeeded();

      try {
        const granted = await executeGrantUserRole(
          {
            targetUserId: input.userId,
            appId: input.app_id,
            roleName: input.role,
          },
          {
            userLookup: domainUserRepo,
            roleRepo: domainRoleRepo,
            userRoleRepo: domainUserRoleRepo,
          }
        );

        const record = await userRepo.findById(input.userId);
        return toAuthUserResponseFromRecord(
          record!,
          granted.appRoles,
          granted.appPermissions,
          { maskPii: true }
        );
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "acl" });
      }
    },

    async revokeRole(input: {
      callerId: string;
      userId: string;
      app_id: string;
      role: string;
    }): Promise<AuthUserResponse> {
      await ensureSeeded();

      try {
        const revoked = await executeRevokeUserRole(
          {
            callerId: input.callerId,
            targetUserId: input.userId,
            appId: input.app_id,
            roleName: input.role,
          },
          {
            userLookup: domainUserRepo,
            roleRepo: domainRoleRepo,
            userRoleRepo: domainUserRoleRepo,
          }
        );

        const record = await userRepo.findById(input.userId);
        return toAuthUserResponseFromRecord(
          record!,
          revoked.appRoles,
          revoked.appPermissions,
          { maskPii: true }
        );
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "acl" });
      }
    },

    async setAppRoles(input: {
      caller: AuthUserResponse;
      userId: string;
      app_id: string;
      roles: string[];
    }): Promise<AuthUserResponse> {
      await ensureSeeded();

      try {
        const updated = await executeSetUserAppRoles(
          {
            callerId: input.caller.id,
            callerAppRoles: input.caller.app_roles,
            targetUserId: input.userId,
            appId: input.app_id,
            roles: input.roles,
          },
          {
            userLookup: domainUserRepo,
            appRepo: domainAppRepo,
            roleRepo: domainRoleRepo,
            userRoleRepo: domainUserRoleRepo,
          }
        );

        const record = await userRepo.findById(input.userId);
        return toAuthUserResponseFromRecord(
          record!,
          updated.appRoles,
          updated.appPermissions,
          { maskPii: true }
        );
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "acl" });
      }
    },
  };
}

export type UserService = ReturnType<typeof createUserService>;
