import {
  assertCanReplaceUserAppRoles,
  RbacDomainError,
  type AppRepository,
  type RoleRepository,
  type UserRoleRepository,
} from "@niwa/oauth/domain/rbac";
import type { AppPermissionMap, AppRoleMap } from "@niwa/oauth/domain/shared";
import { ApplicationError } from "../../../errors/application-error.ts";
import type { UserExistenceLookup } from "./grant-user-role.ts";

export interface SetUserAppRolesCommand {
  readonly callerId: string;
  readonly callerAppRoles: AppRoleMap;
  readonly targetUserId: string;
  readonly appId: string;
  readonly roles: readonly string[];
}

export interface SetUserAppRolesDeps {
  readonly userLookup: UserExistenceLookup;
  readonly appRepo: AppRepository;
  readonly roleRepo: RoleRepository;
  readonly userRoleRepo: UserRoleRepository;
}

export interface SetUserAppRolesResult {
  readonly userId: string;
  readonly appRoles: AppRoleMap;
  readonly appPermissions: AppPermissionMap;
}

export async function executeSetUserAppRoles(
  command: SetUserAppRolesCommand,
  deps: SetUserAppRolesDeps
): Promise<SetUserAppRolesResult> {
  const uniqueRoleNames = Array.from(new Set(command.roles));

  assertCanReplaceUserAppRoles({
    callerId: command.callerId,
    callerAppRoles: command.callerAppRoles,
    targetUserId: command.targetUserId,
    appId: command.appId,
    nextRoleNames: uniqueRoleNames,
  });

  const targetUser = await deps.userLookup.findById(command.targetUserId);
  if (!targetUser) {
    throw new ApplicationError("USER_NOT_FOUND", "User not found");
  }

  const app = await deps.appRepo.findById(command.appId);
  if (!app) {
    throw new ApplicationError(
      "APP_NOT_FOUND",
      `App '${command.appId}' not found`,
      { appId: command.appId }
    );
  }

  let matchedRoles: readonly { id: string; name: string }[] = [];
  if (uniqueRoleNames.length > 0) {
    matchedRoles = await deps.roleRepo.findByAppAndNames(
      command.appId,
      uniqueRoleNames
    );
    if (matchedRoles.length !== uniqueRoleNames.length) {
      const found = new Set(matchedRoles.map((r) => r.name));
      const missing = uniqueRoleNames.filter((n) => !found.has(n));
      throw new RbacDomainError(
        "UNKNOWN_ROLE_NAMES",
        `Unknown role(s) for app '${command.appId}': ${missing.join(", ")}`,
        { appId: command.appId, missing }
      );
    }
  }

  await deps.userRoleRepo.replaceAppRoles(
    targetUser.id,
    command.appId,
    matchedRoles.map((r) => r.id)
  );

  const { appRoles, appPermissions } =
    await deps.userRoleRepo.getUserAppRolesAndPermissions(targetUser.id);

  return {
    userId: targetUser.id,
    appRoles,
    appPermissions,
  };
}
