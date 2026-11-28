import type { AuthUserResponse } from "../types/auth";

export const PLATFORM_ADMIN_APP_ID = "auth-web";

/**
 * Returns true if the user holds the global Identity Provider platform admin role
 * (`auth-web:admin`).
 */
export function isPlatformAdmin(
  user: Pick<AuthUserResponse, "app_roles">
): boolean {
  return Boolean(user.app_roles[PLATFORM_ADMIN_APP_ID]?.includes("admin"));
}

/**
 * Returns true if the user is a platform admin or holds the `admin` role for
 * the specifically requested `appId`. Never falls through to unrelated apps.
 */
export function isUserAdmin(
  user: Pick<AuthUserResponse, "app_roles">,
  appId?: string
): boolean {
  if (isPlatformAdmin(user)) {
    return true;
  }
  if (!appId) {
    return false;
  }
  return Boolean(user.app_roles[appId]?.includes("admin"));
}
