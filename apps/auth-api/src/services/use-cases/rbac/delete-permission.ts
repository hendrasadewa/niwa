import type { PermissionRepository } from "@niwa/oauth/domain/rbac";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface DeletePermissionCommand {
  readonly permissionId: string;
}

export interface DeletePermissionDeps {
  readonly permissionRepo: PermissionRepository;
}

export async function executeDeletePermission(
  command: DeletePermissionCommand,
  deps: DeletePermissionDeps
): Promise<{ id: string }> {
  const existing = await deps.permissionRepo.findById(command.permissionId);
  if (!existing) {
    throw new ApplicationError("PERMISSION_NOT_FOUND", "Permission not found");
  }

  await deps.permissionRepo.deleteById(existing.id);
  return { id: existing.id };
}
