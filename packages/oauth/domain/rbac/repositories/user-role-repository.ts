import type { AppPermissionMap, AppRoleMap } from "../../shared/index.ts";

export interface UserRoleAssignment {
  readonly userId: string;
  readonly appId: string;
  readonly roleId: string;
}

export interface UserRoleRepository {
  assignRoles(assignments: readonly UserRoleAssignment[]): Promise<void>;
  revokeRole(userId: string, appId: string, roleId: string): Promise<void>;
  replaceAppRoles(
    userId: string,
    appId: string,
    roleIds: readonly string[]
  ): Promise<void>;
  getUserAppRolesAndPermissions(userId: string): Promise<{
    appRoles: AppRoleMap;
    appPermissions: AppPermissionMap;
  }>;
}
