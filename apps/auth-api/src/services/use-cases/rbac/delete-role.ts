import {
  assertDeletableRole,
  type RoleRepository,
} from "@niwa/oauth/domain/rbac";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface DeleteRoleCommand {
  readonly roleId: string;
}

export interface DeleteRoleDeps {
  readonly roleRepo: RoleRepository;
}

export async function executeDeleteRole(
  command: DeleteRoleCommand,
  deps: DeleteRoleDeps
): Promise<{ id: string }> {
  const existing = await deps.roleRepo.findById(command.roleId);
  if (!existing) {
    throw new ApplicationError("ROLE_NOT_FOUND", "Role not found");
  }

  assertDeletableRole(existing);
  await deps.roleRepo.deleteById(existing.id);

  return { id: existing.id };
}
