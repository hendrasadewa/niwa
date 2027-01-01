import {
  assertCanRevokeRole,
  RbacDomainError,
  type RoleRepository,
  type UserRoleRepository,
} from "@niwa/oauth/domain/rbac";
import type { AppPermissionMap, AppRoleMap } from "@niwa/oauth/domain/shared";
import { ApplicationError } from "../../../errors/application-error.ts";
import type { UserExistenceLookup } from "./grant-user-role.ts";

export interface RevokeUserRoleCommand {
  readonly callerId: string;
  readonly callerAppRoles?: AppRoleMap;
  readonly targetUserId: string;
  readonly appId: string;
  readonly roleName: string;
  readonly enforceCallerAdminCheck?: boolean;
}

export interface RevokeUserRoleDeps {
  readonly userLookup: UserExistenceLookup;
  readonly roleRepo: RoleRepository;
  readonly userRoleRepo: UserRoleRepository;
}

export interface RevokeUserRoleResult {
  readonly userId: string;
  readonly appRoles: AppRoleMap;
  readonly appPermissions: AppPermissionMap;
}

export async function executeRevokeUserRole(
  command: RevokeUserRoleCommand,
  deps: RevokeUserRoleDeps
): Promise<RevokeUserRoleResult> {
  assertCanRevokeRole({
    callerId: command.callerId,
    callerAppRoles: command.callerAppRoles ?? {},
    targetUserId: command.targetUserId,
    appId: command.appId,
    roleName: command.roleName,
    enforceCallerAdminCheck: command.enforceCallerAdminCheck,
  });

  const targetUser = await deps.userLookup.findById(command.targetUserId);
  if (!targetUser) {
    throw new ApplicationError(
      command.enforceCallerAdminCheck
        ? "TARGET_USER_NOT_FOUND"
        : "USER_NOT_FOUND",
      command.enforceCallerAdminCheck
        ? "Target user not found"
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

  await deps.userRoleRepo.revokeRole(targetUser.id, role.appId, role.id);

  const { appRoles, appPermissions } =
    await deps.userRoleRepo.getUserAppRolesAndPermissions(targetUser.id);

  return {
    userId: targetUser.id,
    appRoles,
    appPermissions,
  };
}
