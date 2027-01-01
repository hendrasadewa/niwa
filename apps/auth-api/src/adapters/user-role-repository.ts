import type {
  UserRoleAssignment,
  UserRoleRepository,
} from "@niwa/oauth/domain/rbac";
import type { RoleRepo } from "../repositories/roles";

export function createDrizzleUserRoleRepository(
  roleRepo: RoleRepo
): UserRoleRepository {
  return {
    async assignRoles(
      assignments: readonly UserRoleAssignment[]
    ): Promise<void> {
      await roleRepo.assignUserAppRoles(
        assignments.map((a) => ({
          user_id: a.userId,
          app_id: a.appId,
          role_id: a.roleId,
        }))
      );
    },

    async revokeRole(
      userId: string,
      appId: string,
      roleId: string
    ): Promise<void> {
      await roleRepo.revokeUserAppRole(userId, appId, roleId);
    },

    async replaceAppRoles(
      userId: string,
      appId: string,
      roleIds: readonly string[]
    ): Promise<void> {
      await roleRepo.replaceUserAppRoles(userId, appId, [...roleIds]);
    },

    async getUserAppRolesAndPermissions(userId: string) {
      const { app_roles, app_permissions } =
        await roleRepo.getUserAppRolesAndPermissions(userId);
      return {
        appRoles: app_roles,
        appPermissions: app_permissions,
      };
    },
  };
}
