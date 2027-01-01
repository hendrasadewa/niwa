import {
  createRole,
  RbacDomainError,
  type AppRepository,
  type PermissionRepository,
  type Role,
  type RoleRepository,
} from "@niwa/oauth/domain/rbac";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface CreateRoleCommand {
  readonly appId: string;
  readonly name: string;
  readonly description: string;
  readonly permissionSlugs?: readonly string[];
}

export interface CreateRoleDeps {
  readonly appRepo: AppRepository;
  readonly roleRepo: RoleRepository;
  readonly permissionRepo: PermissionRepository;
}

export interface CreateRoleResult {
  readonly role: Role;
  readonly permissionSlugs: readonly string[];
}

export async function executeCreateRole(
  command: CreateRoleCommand,
  deps: CreateRoleDeps
): Promise<CreateRoleResult> {
  const app = await deps.appRepo.findById(command.appId);
  if (!app) {
    throw new ApplicationError(
      "APP_NOT_FOUND",
      `App '${command.appId}' not found`,
      { appId: command.appId }
    );
  }

  const existing = await deps.roleRepo.findByAppAndName(
    command.appId,
    command.name
  );
  if (existing) {
    throw new RbacDomainError(
      "ROLE_ALREADY_EXISTS",
      `Role '${command.name}' already exists for app '${command.appId}'`,
      { appId: command.appId, roleName: command.name }
    );
  }

  const uniqueSlugs = Array.from(new Set(command.permissionSlugs ?? []));
  let matchedPermissions: readonly { id: string; slug: string }[] = [];

  if (uniqueSlugs.length > 0) {
    matchedPermissions = await deps.permissionRepo.findByAppAndSlugs(
      command.appId,
      uniqueSlugs
    );
    if (matchedPermissions.length !== uniqueSlugs.length) {
      const found = new Set(matchedPermissions.map((p) => p.slug));
      const missing = uniqueSlugs.filter((s) => !found.has(s));
      throw new RbacDomainError(
        "UNKNOWN_PERMISSION_SLUGS",
        `Unknown permission slug(s) for app '${command.appId}': ${missing.join(", ")}`,
        { appId: command.appId, missing }
      );
    }
  }

  const role = createRole({
    appId: command.appId,
    name: command.name,
    description: command.description,
    permissionIds: matchedPermissions.map((p) => p.id),
  });

  await deps.roleRepo.save(role);

  return {
    role,
    permissionSlugs: matchedPermissions.map((p) => p.slug),
  };
}
