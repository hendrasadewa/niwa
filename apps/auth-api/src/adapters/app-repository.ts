import {
  createRegisteredApp,
  type AppRepository,
  type RegisteredApp,
} from "@niwa/oauth/domain/rbac";
import type { AppRecord, AppRepo } from "../repositories/apps";
import { parseJsonStringArray } from "../utils/origin";

function toDomainApp(row: AppRecord): RegisteredApp {
  return createRegisteredApp({
    id: row.id,
    name: row.name,
    description: row.description,
    allowedOrigins: parseJsonStringArray(row.allowed_origins),
    allowedRedirectUris: parseJsonStringArray(row.allowed_redirect_uris),
    defaultRoleName: row.default_role_name ?? null,
    requireConsent: row.require_consent,
    iconUrl: row.icon_url ?? null,
  });
}

export function createDrizzleAppRepository(appRepo: AppRepo): AppRepository {
  return {
    async findById(appId: string): Promise<RegisteredApp | null> {
      const row = await appRepo.findById(appId);
      return row ? toDomainApp(row) : null;
    },

    async save(app: RegisteredApp): Promise<void> {
      const existing = await appRepo.findById(app.id);
      const record = {
        name: app.name,
        description: app.description,
        allowed_origins: JSON.stringify(app.allowedOrigins),
        allowed_redirect_uris: JSON.stringify(app.allowedRedirectUris),
        default_role_name: app.defaultRoleName,
        require_consent: app.requireConsent,
        icon_url: app.iconUrl,
      };
      if (existing) {
        await appRepo.update(app.id, record);
      } else {
        await appRepo.create({ id: app.id, ...record });
      }
    },
  };
}
