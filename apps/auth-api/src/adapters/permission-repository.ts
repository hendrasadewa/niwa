import {
  createPermission,
  type Permission,
  type PermissionRepository,
} from "@niwa/oauth/domain/rbac";
import type { PermissionRepo } from "../repositories/permissions";
import type { PermissionRecord } from "../types/acl";

function toDomainPermission(row: PermissionRecord): Permission {
  return createPermission({
    id: row.id,
    appId: row.app_id,
    slug: row.slug,
    description: row.description,
  });
}

export function createDrizzlePermissionRepository(
  permissionRepo: PermissionRepo
): PermissionRepository {
  return {
    async findById(permissionId: string): Promise<Permission | null> {
      const row = await permissionRepo.findById(permissionId);
      return row ? toDomainPermission(row) : null;
    },

    async findByAppAndSlug(
      appId: string,
      slug: string
    ): Promise<Permission | null> {
      const row = await permissionRepo.findByAppAndSlug(appId, slug);
      return row ? toDomainPermission(row) : null;
    },

    async findByAppAndSlugs(
      appId: string,
      slugs: readonly string[]
    ): Promise<readonly Permission[]> {
      const rows = await permissionRepo.findByAppAndSlugs(appId, [...slugs]);
      return rows.map((row) =>
        createPermission({
          id: row.id,
          appId,
          slug: row.slug,
          description: "",
        })
      );
    },

    async save(permission: Permission): Promise<void> {
      await permissionRepo.create({
        id: permission.id,
        app_id: permission.appId,
        slug: permission.slug,
        description: permission.description,
      });
    },

    async deleteById(permissionId: string): Promise<void> {
      await permissionRepo.deleteById(permissionId);
    },
  };
}
