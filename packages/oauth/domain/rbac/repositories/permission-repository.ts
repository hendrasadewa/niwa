import type { Permission } from "../entities/permission.ts";

export interface PermissionRepository {
  findById(permissionId: string): Promise<Permission | null>;
  findByAppAndSlug(appId: string, slug: string): Promise<Permission | null>;
  findByAppAndSlugs(
    appId: string,
    slugs: readonly string[]
  ): Promise<readonly Permission[]>;
  save(permission: Permission): Promise<void>;
  deleteById(permissionId: string): Promise<void>;
}
