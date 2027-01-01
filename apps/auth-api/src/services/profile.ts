import {
  executeGrantUserRole,
  executeRevokeUserRole,
  executeUpdateProfile,
} from "@niwa/oauth/application";
import { systemClock } from "../adapters/infra-ports";
import { createDrizzleRoleRepository } from "../adapters/role-repository";
import { createDrizzleUserRepository } from "../adapters/user-repository";
import { createDrizzleUserRoleRepository } from "../adapters/user-role-repository";
import { mapOauthDomainError } from "../errors/map-domain-error";
import type { RoleRepo } from "../repositories/roles";
import type { UserRepo } from "../repositories/users";
import type { AuthUserResponse } from "../types/auth";
import { signNiwaToken, type JwtSigningConfig } from "../utils/jwt";
import { toAuthUserResponseFromRecord } from "./mappers/user";

export type ProfileServiceConfig = {
  jwtSigning: JwtSigningConfig;
  accessTokenTtl: number;
};

export type ProfileServiceDeps = {
  userRepo: UserRepo;
  roleRepo: RoleRepo;
  ensureSeeded: () => Promise<void>;
  config: ProfileServiceConfig;
};

export function createProfileService({
  userRepo,
  roleRepo,
  ensureSeeded,
  config,
}: ProfileServiceDeps) {
  const domainUserRepo = createDrizzleUserRepository(userRepo);
  const domainRoleRepo = createDrizzleRoleRepository(roleRepo);
  const domainUserRoleRepo = createDrizzleUserRoleRepository(roleRepo);

  return {
    async updateProfile(input: {
      currentUser: AuthUserResponse;
      name?: string;
      whatsapp_number?: string;
    }): Promise<{ user: AuthUserResponse; token: string; expires_in: number }> {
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

      const updatedUser: AuthUserResponse = {
        ...input.currentUser,
        name: res.name,
        whatsapp_number: res.whatsappNumber,
        app_roles: res.appRoles,
        app_permissions: res.appPermissions,
        updated_at: res.updatedAt,
      };

      const token = await signNiwaToken(updatedUser, config.jwtSigning, {
        ttlSeconds: config.accessTokenTtl,
      });

      return {
        user: updatedUser,
        token,
        expires_in: config.accessTokenTtl,
      };
    },

    async grantRole(input: {
      caller: AuthUserResponse;
      app_id: string;
      role: string;
      user_id?: string;
    }): Promise<{ user: AuthUserResponse; token: string; expires_in: number }> {
      await ensureSeeded();

      const targetUserId = input.user_id ?? input.caller.id;
      let granted;
      try {
        granted = await executeGrantUserRole(
          {
            targetUserId,
            appId: input.app_id,
            roleName: input.role,
            callerAppRoles: input.caller.app_roles,
            requireActiveTarget: true,
            enforceCallerAdminCheck: true,
          },
          {
            userLookup: domainUserRepo,
            roleRepo: domainRoleRepo,
            userRoleRepo: domainUserRoleRepo,
          }
        );
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "auth" });
      }

      const targetRecord = await userRepo.findById(targetUserId);
      const updatedUser = toAuthUserResponseFromRecord(
        targetRecord!,
        granted.appRoles,
        granted.appPermissions
      );

      const token = await signNiwaToken(updatedUser, config.jwtSigning, {
        ttlSeconds: config.accessTokenTtl,
      });

      return {
        user: updatedUser,
        token,
        expires_in: config.accessTokenTtl,
      };
    },

    async revokeRole(input: {
      caller: AuthUserResponse;
      app_id: string;
      role: string;
      user_id: string;
    }): Promise<{ user: AuthUserResponse }> {
      await ensureSeeded();

      let revoked;
      try {
        revoked = await executeRevokeUserRole(
          {
            callerId: input.caller.id,
            callerAppRoles: input.caller.app_roles,
            targetUserId: input.user_id,
            appId: input.app_id,
            roleName: input.role,
            enforceCallerAdminCheck: true,
          },
          {
            userLookup: domainUserRepo,
            roleRepo: domainRoleRepo,
            userRoleRepo: domainUserRoleRepo,
          }
        );
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "auth" });
      }

      const targetRecord = await userRepo.findById(input.user_id);
      return {
        user: toAuthUserResponseFromRecord(
          targetRecord!,
          revoked.appRoles,
          revoked.appPermissions
        ),
      };
    },
  };
}

export type ProfileService = ReturnType<typeof createProfileService>;
