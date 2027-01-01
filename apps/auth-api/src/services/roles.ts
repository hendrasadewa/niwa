import {
  executeCreateRole,
  executeDeleteRole,
  executeUpdateRolePermissions,
} from "@niwa/oauth/application";
import { createDrizzleAppRepository } from "../adapters/app-repository";
import { createDrizzlePermissionRepository } from "../adapters/permission-repository";
import { createDrizzleRoleRepository } from "../adapters/role-repository";
import { mapOauthDomainError } from "../errors/map-domain-error";
import type { AppRepo } from "../repositories/apps";
import type { PermissionRepo } from "../repositories/permissions";
import type { RoleRepo } from "../repositories/roles";
import type { RoleWithPermissions } from "../types/acl";

export type RoleServiceDeps = {
  appRepo: AppRepo;
  roleRepo: RoleRepo;
  permissionRepo: PermissionRepo;
  ensureSeeded: () => Promise<void>;
};

export function createRoleService({
  appRepo,
  roleRepo,
  permissionRepo,
  ensureSeeded,
}: RoleServiceDeps) {
  return {
    // CQRS-Lite direct read
    async listRoles(appId?: string): Promise<RoleWithPermissions[]> {
      await ensureSeeded();

      const roleRows = await roleRepo.findAll(appId);
      const roleIds = roleRows.map((r) => r.id);
      const permsByRole = await roleRepo.listPermissionSlugsByRoleIds(roleIds);

      return roleRows.map((r) => ({
        ...r,
        permissions: permsByRole.get(r.id) ?? [],
      }));
    },

    async createRole(input: {
      app_id: string;
      name: string;
      description: string;
      permission_slugs?: string[];
    }): Promise<RoleWithPermissions> {
      await ensureSeeded();

      try {
        const { role, permissionSlugs } = await executeCreateRole(
          {
            appId: input.app_id,
            name: input.name,
            description: input.description,
            permissionSlugs: input.permission_slugs,
          },
          {
            appRepo: createDrizzleAppRepository(appRepo),
            roleRepo: createDrizzleRoleRepository(roleRepo),
            permissionRepo: createDrizzlePermissionRepository(permissionRepo),
          }
        );

        return {
          id: role.id,
          app_id: role.appId,
          name: role.name,
          description: role.description,
          permissions: [...permissionSlugs],
        };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "acl" });
      }
    },

    async updateRolePermissions(input: {
      roleId: string;
      permission_slugs: string[];
    }): Promise<RoleWithPermissions> {
      await ensureSeeded();

      try {
        const { role, permissionSlugs } = await executeUpdateRolePermissions(
          {
            roleId: input.roleId,
            permissionSlugs: input.permission_slugs,
          },
          {
            roleRepo: createDrizzleRoleRepository(roleRepo),
            permissionRepo: createDrizzlePermissionRepository(permissionRepo),
          }
        );

        return {
          id: role.id,
          app_id: role.appId,
          name: role.name,
          description: role.description,
          permissions: [...permissionSlugs],
        };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "acl" });
      }
    },

    async deleteRole(roleId: string): Promise<{ id: string }> {
      try {
        return await executeDeleteRole(
          { roleId },
          { roleRepo: createDrizzleRoleRepository(roleRepo) }
        );
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "acl" });
      }
    },
  };
}

export type RoleService = ReturnType<typeof createRoleService>;
