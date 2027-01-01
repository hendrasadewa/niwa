import {
  createRole,
  type Role,
  type RoleRepository,
} from "@niwa/oauth/domain/rbac";
import type { RoleRecord, RoleRepo } from "../repositories/roles";

function toDomainRole(row: RoleRecord): Role {
  return createRole({
    id: row.id,
    appId: row.app_id,
    name: row.name,
    description: row.description,
  });
}

export function createDrizzleRoleRepository(
  roleRepo: RoleRepo
): RoleRepository {
  return {
    async findById(roleId: string): Promise<Role | null> {
      const row = await roleRepo.findById(roleId);
      return row ? toDomainRole(row) : null;
    },

    async findByAppAndName(appId: string, name: string): Promise<Role | null> {
      const row = await roleRepo.findByAppAndName(appId, name);
      return row ? toDomainRole(row) : null;
    },

    async findByAppAndNames(
      appId: string,
      names: readonly string[]
    ): Promise<readonly Role[]> {
      const rows = await roleRepo.findByAppAndNames(appId, [...names]);
      return rows.map((row) =>
        createRole({
          id: row.id,
          appId,
          name: row.name,
          description: "",
        })
      );
    },

    async save(role: Role): Promise<void> {
      await roleRepo.create({
        id: role.id,
        app_id: role.appId,
        name: role.name,
        description: role.description,
      });
      if (role.permissionIds.length > 0) {
        await roleRepo.attachPermissions(role.id, [...role.permissionIds]);
      }
    },

    async saveManyIgnoreConflicts(roles: readonly Role[]): Promise<void> {
      await roleRepo.createManyIgnoreConflicts(
        roles.map((r) => ({
          id: r.id,
          app_id: r.appId,
          name: r.name,
          description: r.description,
        }))
      );
    },

    async replacePermissions(
      roleId: string,
      permissionIds: readonly string[]
    ): Promise<void> {
      await roleRepo.replaceRolePermissions(roleId, [...permissionIds]);
    },

    async deleteById(roleId: string): Promise<void> {
      await roleRepo.deleteById(roleId);
    },
  };
}
