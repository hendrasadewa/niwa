import type { AppRoleMap } from "../../shared/index.ts";
import { RbacDomainError } from "../errors.ts";

export const PLATFORM_ADMIN_APP_ID = "auth-web";

export function isPlatformAdmin(appRoles: AppRoleMap): boolean {
  return Boolean(appRoles[PLATFORM_ADMIN_APP_ID]?.includes("admin"));
}

export function isUserAdmin(appRoles: AppRoleMap, appId?: string): boolean {
  if (isPlatformAdmin(appRoles)) {
    return true;
  }
  if (!appId) {
    return false;
  }
  return Boolean(appRoles[appId]?.includes("admin"));
}

export function assertCanGrantRole(callerAppRoles: AppRoleMap, appId: string): void {
  if (!isUserAdmin(callerAppRoles, appId)) {
    throw new RbacDomainError(
      "ADMIN_REQUIRED_FOR_GRANT",
      "Administrator privileges are required to grant admin roles or modify another user's roles",
      { appId }
    );
  }
}

export function assertCanRevokeRole(input: {
  readonly callerId: string;
  readonly callerAppRoles: AppRoleMap;
  readonly targetUserId: string;
  readonly appId: string;
  readonly roleName: string;
  readonly enforceCallerAdminCheck?: boolean;
}): void {
  if (
    input.enforceCallerAdminCheck &&
    !isUserAdmin(input.callerAppRoles, input.appId)
  ) {
    throw new RbacDomainError(
      "ADMIN_REQUIRED_FOR_REVOKE",
      "Administrator privileges are required to revoke roles",
      { appId: input.appId }
    );
  }

  if (input.targetUserId === input.callerId && input.roleName === "admin") {
    throw new RbacDomainError(
      "CANNOT_REVOKE_OWN_ADMIN",
      "You cannot revoke your own admin role",
      { appId: input.appId, roleName: input.roleName }
    );
  }
}

export function assertCanReplaceUserAppRoles(input: {
  readonly callerId: string;
  readonly callerAppRoles: AppRoleMap;
  readonly targetUserId: string;
  readonly appId: string;
  readonly nextRoleNames: readonly string[];
}): void {
  if (
    input.targetUserId === input.callerId &&
    !input.nextRoleNames.includes("admin")
  ) {
    const callerHasOtherAppAdmin = Object.entries(input.callerAppRoles).some(
      ([k, list]) => k !== input.appId && list.includes("admin")
    );
    if (!callerHasOtherAppAdmin) {
      throw new RbacDomainError(
        "CANNOT_REMOVE_LAST_ADMIN",
        "You cannot remove your last remaining admin role",
        { appId: input.appId }
      );
    }
  }
}

/**
 * Public registration never auto-elevates to `admin`. Initial platform
 * administrators must be provisioned out-of-band.
 */
export function resolvePublicRegistrationRoleNames(
  targetAppId: string,
  requestedRole?: string
): readonly string[] {
  const names = ["member"];
  if (requestedRole === "seller" && targetAppId === "toko") {
    names.push("seller");
  }
  return Object.freeze(names);
}
