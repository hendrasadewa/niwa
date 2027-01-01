import type { Role } from "../entities/role.ts";

export interface RoleRepository {
  findById(roleId: string): Promise<Role | null>;
  findByAppAndName(appId: string, name: string): Promise<Role | null>;
  findByAppAndNames(
    appId: string,
    names: readonly string[]
  ): Promise<readonly Role[]>;
  save(role: Role): Promise<void>;
  saveManyIgnoreConflicts(roles: readonly Role[]): Promise<void>;
  replacePermissions(
    roleId: string,
    permissionIds: readonly string[]
  ): Promise<void>;
  deleteById(roleId: string): Promise<void>;
}
