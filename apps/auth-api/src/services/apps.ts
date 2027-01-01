import {
  executeCreateApp,
  executeUpdateApp,
} from "@niwa/oauth/application";
import type { RegisteredApp } from "@niwa/oauth/domain/rbac";
import { createDrizzleAppRepository } from "../adapters/app-repository";
import { createDrizzleRoleRepository } from "../adapters/role-repository";
import { mapOauthDomainError } from "../errors/map-domain-error";
import type { AppRecord, AppRepo } from "../repositories/apps";
import type { PermissionRepo } from "../repositories/permissions";
import type { RoleRepo } from "../repositories/roles";
import type { AppWithRbac } from "../types/acl";
import { parseJsonStringArray } from "../utils/origin";

export type AppServiceDeps = {
  appRepo: AppRepo;
  roleRepo: RoleRepo;
  permissionRepo: PermissionRepo;
  ensureSeeded: () => Promise<void>;
};

function mapAppRecord(
  app: AppRecord,
  roles: AppWithRbac["roles"],
  permissions: AppWithRbac["permissions"]
): AppWithRbac {
  return {
    id: app.id,
    name: app.name,
    description: app.description,
    allowed_origins: parseJsonStringArray(app.allowed_origins),
    allowed_redirect_uris: parseJsonStringArray(app.allowed_redirect_uris),
    default_role_name: app.default_role_name ?? null,
    require_consent: app.require_consent,
    icon_url: app.icon_url ?? null,
    roles,
    permissions,
  };
}

function mapDomainApp(
  app: RegisteredApp,
  roles: AppWithRbac["roles"],
  permissions: AppWithRbac["permissions"]
): AppWithRbac {
  return {
    id: app.id,
    name: app.name,
    description: app.description,
    allowed_origins: [...app.allowedOrigins],
    allowed_redirect_uris: [...app.allowedRedirectUris],
    default_role_name: app.defaultRoleName,
    require_consent: app.requireConsent,
    icon_url: app.iconUrl,
    roles,
    permissions,
  };
}

export function createAppService({
  appRepo,
  roleRepo,
  permissionRepo,
  ensureSeeded,
}: AppServiceDeps) {
  return {
    // CQRS-Lite direct read
    async listApps(appId?: string): Promise<AppWithRbac[]> {
      await ensureSeeded();

      const [appRows, roleRows, permRows, permsByRoleId] = await Promise.all([
        appRepo.findAll(appId),
        roleRepo.findAll(appId),
        permissionRepo.findAll(appId),
        roleRepo.listPermissionSlugsByRoleIds(),
      ]);

      return appRows.map((app) =>
        mapAppRecord(
          app,
          roleRows
            .filter((r) => r.app_id === app.id)
            .map((r) => ({
              ...r,
              permissions: permsByRoleId.get(r.id) ?? [],
            })),
          permRows.filter((p) => p.app_id === app.id)
        )
      );
    },

    async createApp(input: {
      id: string;
      name: string;
      description: string;
      allowed_origins?: string[];
      allowed_redirect_uris?: string[];
      default_role_name?: string | null;
      require_consent?: boolean;
      icon_url?: string | null;
    }): Promise<AppWithRbac> {
      await ensureSeeded();

      try {
        const { app, defaultRoles } = await executeCreateApp(
          {
            id: input.id,
            name: input.name,
            description: input.description,
            allowedOrigins: input.allowed_origins,
            allowedRedirectUris: input.allowed_redirect_uris,
            defaultRoleName: input.default_role_name,
            requireConsent: input.require_consent,
            iconUrl: input.icon_url,
          },
          {
            appRepo: createDrizzleAppRepository(appRepo),
            roleRepo: createDrizzleRoleRepository(roleRepo),
          }
        );

        return mapDomainApp(
          app,
          defaultRoles.map((r) => ({
            id: r.id,
            app_id: r.appId,
            name: r.name,
            description: r.description,
            permissions: [],
          })),
          []
        );
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "acl" });
      }
    },

    async updateApp(
      appId: string,
      input: {
        name?: string;
        description?: string;
        allowed_origins?: string[];
        allowed_redirect_uris?: string[];
        default_role_name?: string | null;
        require_consent?: boolean;
        icon_url?: string | null;
      }
    ): Promise<AppWithRbac> {
      await ensureSeeded();

      let updated: RegisteredApp;
      try {
        updated = await executeUpdateApp(
          {
            appId,
            name: input.name,
            description: input.description,
            allowedOrigins: input.allowed_origins,
            allowedRedirectUris: input.allowed_redirect_uris,
            defaultRoleName: input.default_role_name,
            requireConsent: input.require_consent,
            iconUrl: input.icon_url,
          },
          { appRepo: createDrizzleAppRepository(appRepo) }
        );
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "acl" });
      }

      const [roleRows, permRows, permsByRoleId] = await Promise.all([
        roleRepo.findAll(appId),
        permissionRepo.findAll(appId),
        roleRepo.listPermissionSlugsByRoleIds(),
      ]);

      return mapDomainApp(
        updated,
        roleRows.map((r) => ({
          ...r,
          permissions: permsByRoleId.get(r.id) ?? [],
        })),
        permRows
      );
    },
  };
}

export type AppService = ReturnType<typeof createAppService>;
