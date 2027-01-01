import {
  executeCreatePermission,
  executeDeletePermission,
} from "@niwa/oauth/application";
import { createDrizzleAppRepository } from "../adapters/app-repository";
import { createDrizzlePermissionRepository } from "../adapters/permission-repository";
import { mapOauthDomainError } from "../errors/map-domain-error";
import type { AppRepo } from "../repositories/apps";
import type { PermissionRepo } from "../repositories/permissions";
import type { PermissionRecord } from "../types/acl";

export type PermissionServiceDeps = {
  appRepo: AppRepo;
  permissionRepo: PermissionRepo;
  ensureSeeded: () => Promise<void>;
};

export function createPermissionService({
  appRepo,
  permissionRepo,
  ensureSeeded,
}: PermissionServiceDeps) {
  return {
    // CQRS-Lite direct read
    async listPermissions(appId?: string): Promise<PermissionRecord[]> {
      await ensureSeeded();
      return permissionRepo.findAll(appId);
    },

    async createPermission(input: {
      app_id: string;
      slug: string;
      description: string;
    }): Promise<PermissionRecord> {
      await ensureSeeded();

      try {
        const perm = await executeCreatePermission(
          {
            appId: input.app_id,
            slug: input.slug,
            description: input.description,
          },
          {
            appRepo: createDrizzleAppRepository(appRepo),
            permissionRepo: createDrizzlePermissionRepository(permissionRepo),
          }
        );

        return {
          id: perm.id,
          app_id: perm.appId,
          slug: perm.slug,
          description: perm.description,
        };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "acl" });
      }
    },

    async deletePermission(permissionId: string): Promise<{ id: string }> {
      try {
        return await executeDeletePermission(
          { permissionId },
          { permissionRepo: createDrizzlePermissionRepository(permissionRepo) }
        );
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "acl" });
      }
    },
  };
}

export type PermissionService = ReturnType<typeof createPermissionService>;
