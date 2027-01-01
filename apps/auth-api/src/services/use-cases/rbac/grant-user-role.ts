import {
  assertCanGrantRole,
  RbacDomainError,
  type RoleRepository,
  type UserRoleRepository,
} from "@niwa/oauth/domain/rbac";
import type { AppPermissionMap, AppRoleMap } from "@niwa/oauth/domain/shared";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface UserExistenceLookup {
  findById(
    userId: string
  ): Promise<{ readonly id: string; readonly isActive: boolean } | null>;
}

export interface GrantUserRoleCommand {
  readonly targetUserId: string;
  readonly appId: string;
  readonly roleName: string;
  readonly callerAppRoles?: AppRoleMap;
  readonly requireActiveTarget?: boolean;
  readonly enforceCallerAdminCheck?: boolean;
}

export interface GrantUserRoleDeps {
  readonly userLookup: UserExistenceLookup;
  readonly roleRepo: RoleRepository;
  readonly userRoleRepo: UserRoleRepository;
}

export interface GrantUserRoleResult {
  readonly userId: string;
  readonly appRoles: AppRoleMap;
  readonly appPermissions: AppPermissionMap;
}

export async function executeGrantUserRole(
  command: GrantUserRoleCommand,
  deps: GrantUserRoleDeps
): Promise<GrantUserRoleResult> {
  if (command.enforceCallerAdminCheck) {
    assertCanGrantRole(command.callerAppRoles ?? {}, command.appId);
  }

  const targetUser = await deps.userLookup.findById(command.targetUserId);
  if (!targetUser || (command.requireActiveTarget && !targetUser.isActive)) {
    throw new ApplicationError(
      command.requireActiveTarget ? "TARGET_USER_NOT_FOUND" : "USER_NOT_FOUND",
      command.requireActiveTarget
        ? "Target user not found or inactive"
        : "User not found"
    );
  }

  const role = await deps.roleRepo.findByAppAndName(
    command.appId,
    command.roleName
  );
  if (!role) {
    throw new RbacDomainError(
      "ROLE_NOT_FOUND_FOR_APP",
      `Role '${command.roleName}' does not exist for app '${command.appId}'`,
      { appId: command.appId, roleName: command.roleName }
    );
  }

  await deps.userRoleRepo.assignRoles([
    {
      userId: targetUser.id,
      appId: role.appId,
      roleId: role.id,
    },
  ]);

  const { appRoles, appPermissions } =
    await deps.userRoleRepo.getUserAppRolesAndPermissions(targetUser.id);

  return {
    userId: targetUser.id,
    appRoles,
    appPermissions,
  };
}
