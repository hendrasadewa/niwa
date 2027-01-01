import {
  updateRegisteredApp,
  type AppRepository,
  type RegisteredApp,
} from "@niwa/oauth/domain/rbac";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface UpdateAppCommand {
  readonly appId: string;
  readonly name?: string;
  readonly description?: string;
  readonly allowedOrigins?: readonly string[];
  readonly allowedRedirectUris?: readonly string[];
  readonly defaultRoleName?: string | null;
  readonly requireConsent?: boolean;
  readonly iconUrl?: string | null;
}

export interface UpdateAppDeps {
  readonly appRepo: AppRepository;
}

export async function executeUpdateApp(
  command: UpdateAppCommand,
  deps: UpdateAppDeps
): Promise<RegisteredApp> {
  const existing = await deps.appRepo.findById(command.appId);
  if (!existing) {
    throw new ApplicationError(
      "APP_NOT_FOUND",
      `App '${command.appId}' not found`,
      { appId: command.appId }
    );
  }

  const updated = updateRegisteredApp(existing, command);
  await deps.appRepo.save(updated);
  return updated;
}
