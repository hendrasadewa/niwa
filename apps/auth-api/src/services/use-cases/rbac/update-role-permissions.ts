import {
  RbacDomainError,
  replaceRolePermissions,
  type PermissionRepository,
  type Role,
  type RoleRepository,
} from "@niwa/oauth/domain/rbac";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface UpdateRolePermissionsCommand {
  readonly roleId: string;
  readonly permissionSlugs: readonly string[];
}

export interface UpdateRolePermissionsDeps {
  readonly roleRepo: RoleRepository;
  readonly permissionRepo: PermissionRepository;
}

export interface UpdateRolePermissionsResult {
  readonly role: Role;
  readonly permissionSlugs: readonly string[];
}

export async function executeUpdateRolePermissions(
  command: UpdateRolePermissionsCommand,
  deps: UpdateRolePermissionsDeps
): Promise<UpdateRolePermissionsResult> {
  const existing = await deps.roleRepo.findById(command.roleId);
  if (!existing) {
    throw new ApplicationError("ROLE_NOT_FOUND", "Role not found");
  }

  const uniqueSlugs = Array.from(new Set(command.permissionSlugs));
  let matchedPermissions: readonly { id: string; slug: string }[] = [];

  if (uniqueSlugs.length > 0) {
    matchedPermissions = await deps.permissionRepo.findByAppAndSlugs(
      existing.appId,
      uniqueSlugs
    );
    if (matchedPermissions.length !== uniqueSlugs.length) {
      const found = new Set(matchedPermissions.map((p) => p.slug));
      const missing = uniqueSlugs.filter((s) => !found.has(s));
      throw new RbacDomainError(
        "UNKNOWN_PERMISSION_SLUGS",
        `Unknown permission slug(s) for app '${existing.appId}': ${missing.join(", ")}`,
        { appId: existing.appId, missing }
      );
    }
  }

  const updated = replaceRolePermissions(
    existing,
    matchedPermissions.map((p) => p.id)
  );
  await deps.roleRepo.replacePermissions(updated.id, updated.permissionIds);

  return {
    role: updated,
    permissionSlugs: matchedPermissions.map((p) => p.slug),
  };
}
