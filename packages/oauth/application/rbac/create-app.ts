import {
  buildDefaultRolesForApp,
  createRegisteredApp,
  RbacDomainError,
  type AppRepository,
  type RegisteredApp,
  type Role,
  type RoleRepository,
} from "../../domain/rbac/index.ts";

export interface CreateAppCommand {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly allowedOrigins?: readonly string[];
  readonly allowedRedirectUris?: readonly string[];
  readonly defaultRoleName?: string | null;
  readonly requireConsent?: boolean;
  readonly iconUrl?: string | null;
}

export interface CreateAppDeps {
  readonly appRepo: AppRepository;
  readonly roleRepo: RoleRepository;
}

export interface CreateAppResult {
  readonly app: RegisteredApp;
  readonly defaultRoles: readonly Role[];
}

export async function executeCreateApp(
  command: CreateAppCommand,
  deps: CreateAppDeps
): Promise<CreateAppResult> {
  const existing = await deps.appRepo.findById(command.id);
  if (existing) {
    throw new RbacDomainError(
      "APP_ALREADY_EXISTS",
      `App '${command.id}' already exists`,
      { appId: command.id }
    );
  }

  const app = createRegisteredApp(command);
  await deps.appRepo.save(app);

  const defaultRoles = buildDefaultRolesForApp(app.id, app.name);
  await deps.roleRepo.saveManyIgnoreConflicts(defaultRoles);

  return { app, defaultRoles };
}
