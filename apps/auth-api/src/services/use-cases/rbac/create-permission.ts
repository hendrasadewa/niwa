import {
  createPermission,
  RbacDomainError,
  type AppRepository,
  type Permission,
  type PermissionRepository,
} from "@niwa/oauth/domain/rbac";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface CreatePermissionCommand {
  readonly appId: string;
  readonly slug: string;
  readonly description: string;
}

export interface CreatePermissionDeps {
  readonly appRepo: AppRepository;
  readonly permissionRepo: PermissionRepository;
}

export async function executeCreatePermission(
  command: CreatePermissionCommand,
  deps: CreatePermissionDeps
): Promise<Permission> {
  const app = await deps.appRepo.findById(command.appId);
  if (!app) {
    throw new ApplicationError(
      "APP_NOT_FOUND",
      `App '${command.appId}' not found`,
      { appId: command.appId }
    );
  }

  const existing = await deps.permissionRepo.findByAppAndSlug(
    command.appId,
    command.slug
  );
  if (existing) {
    throw new RbacDomainError(
      "PERMISSION_ALREADY_EXISTS",
      `Permission '${command.slug}' already exists for app '${command.appId}'`,
      { appId: command.appId, permissionSlug: command.slug }
    );
  }

  const permission = createPermission(command);
  await deps.permissionRepo.save(permission);
  return permission;
}
