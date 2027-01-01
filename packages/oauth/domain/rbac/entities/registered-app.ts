export interface RegisteredApp {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly allowedOrigins: readonly string[];
  readonly allowedRedirectUris: readonly string[];
  readonly defaultRoleName: string | null;
  readonly requireConsent: boolean;
  readonly iconUrl: string | null;
}

export interface CreateRegisteredAppInput {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly allowedOrigins?: readonly string[];
  readonly allowedRedirectUris?: readonly string[];
  readonly defaultRoleName?: string | null;
  readonly requireConsent?: boolean;
  readonly iconUrl?: string | null;
}

export interface UpdateRegisteredAppInput {
  readonly name?: string;
  readonly description?: string;
  readonly allowedOrigins?: readonly string[];
  readonly allowedRedirectUris?: readonly string[];
  readonly defaultRoleName?: string | null;
  readonly requireConsent?: boolean;
  readonly iconUrl?: string | null;
}

export function createRegisteredApp(
  input: CreateRegisteredAppInput
): RegisteredApp {
  return Object.freeze({
    id: input.id,
    name: input.name,
    description: input.description,
    allowedOrigins: Object.freeze([...(input.allowedOrigins ?? [])]),
    allowedRedirectUris: Object.freeze([...(input.allowedRedirectUris ?? [])]),
    defaultRoleName:
      input.defaultRoleName !== undefined ? input.defaultRoleName : "member",
    requireConsent: input.requireConsent ?? true,
    iconUrl: input.iconUrl ?? null,
  });
}

export function updateRegisteredApp(
  app: RegisteredApp,
  input: UpdateRegisteredAppInput
): RegisteredApp {
  return Object.freeze({
    ...app,
    name: input.name !== undefined ? input.name : app.name,
    description:
      input.description !== undefined ? input.description : app.description,
    allowedOrigins:
      input.allowedOrigins !== undefined
        ? Object.freeze([...input.allowedOrigins])
        : app.allowedOrigins,
    allowedRedirectUris:
      input.allowedRedirectUris !== undefined
        ? Object.freeze([...input.allowedRedirectUris])
        : app.allowedRedirectUris,
    defaultRoleName:
      input.defaultRoleName !== undefined
        ? input.defaultRoleName
        : app.defaultRoleName,
    requireConsent:
      input.requireConsent !== undefined
        ? input.requireConsent
        : app.requireConsent,
    iconUrl: input.iconUrl !== undefined ? input.iconUrl : app.iconUrl,
  });
}
